require('./env');

const { Pool, escapeLiteral } = require('pg');

// A serverless instance serves one request at a time and is frozen between them, so pg's
// default of ten sockets there is ten connections held open per instance — against a free
// database that allows a couple of dozen in total, across however many instances the
// platform keeps warm. A small pool, given up quickly once idle, is what that host can
// afford. An always-on server keeps the defaults: there the pool is the concurrency.
//
// Small is not ONE. The first cut on Vercel set max: 1, and on 2026-09-23 the site froze:
// a route that checks a client out (`pool.connect()`, to run a transaction) and then asks
// the pool for another query — through tripWithEditAuth, isAdmin, the quota meter, a plain
// pool.query beside the transaction — waits for a connection that only it is holding. It
// waits forever; so does every request that lands on that instance after it, page loads
// included, until the platform kills them all at 300 seconds. The planning chat's first
// load is exactly such a route, and it took the rest of the site down with it.
//
// Three is the smallest count that leaves such a route room to wait on itself (the held
// client, its side query, and one more for the writes a response leaves running behind
// it — day-recs, push fan-out). And a wait for a connection now has a clock: when the pool
// is still starved after twenty seconds the query fails loudly and the route answers 500,
// which is a line in the log with the route's name on it instead of a frozen instance.
// Twenty rather than ten: within a quarter hour of the first deploy a cold start's very
// first handshake with the free Render instance ran past ten seconds once (it retried and
// came up) — a clock that fires on a slow handshake is a second outage, not a fix.
//
// Six, since 2026-12-20. "One request at a time" stopped being true when the host moved to
// concurrent instances: one instance now serves several requests at once AND the background
// work they started (the free days' picks verify every card through the place cache and the
// budget table, each its own query). Three left a page's own reads queued behind a pass's
// cache lookups until the twenty-second clock fired — "api-budget: could not claim
// place_search (timeout exceeded when trying to connect)", which is the paid rescue refused
// and a stop left unverified. The database sits behind Neon's pooler, so a few more client
// connections per instance cost it nothing.
const SERVERLESS = !!process.env.VERCEL;

// The connection string Neon hands out says sslmode=require, which pg 8 already treats as
// verify-full — and says so in a SECURITY WARNING on every cold start (2,400 of them in a
// week, the top line of the error log, burying the real ones). Naming verify-full
// outright is the same check, said once.
const quietSsl = (url) => (url ? url.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, '$1verify-full') : url);

function makePool(rawUrl) {
  const url = quietSsl(rawUrl);
  const p = new Pool({
    connectionString: url,
    ...(SERVERLESS ? { max: 6, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 20_000 } : {}),
    // a socket the far end dropped while the instance was frozen is found out by the OS,
    // not by the next query that happens to be handed it
    keepAlive: true,
    ssl: url && url.includes('render.com')
      ? { rejectUnauthorized: false }
      : (process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false),
  });
  // An idle client whose connection the server closed emits 'error' on the pool. With no
  // listener that is an uncaught exception — the whole instance, and every request on it,
  // goes down for one stale socket. pg has already thrown the client away; say so and go on.
  p.on('error', (err) => console.warn(`db: idle connection dropped (${err.code || err.message})`));
  return p;
}

// A query that never reached the database can be asked again. These are the ways a
// connection fails before a statement is sent: the pool's own clock while waiting for a
// connection, a handshake that timed out, a server that refused, a socket found dead on
// checkout. One retry turns the instance waking from a freeze — its overdue timers firing
// all at once — into a short wait instead of a failed request. Statements that may already
// have run are never retried: only a connect-phase failure, or a dropped socket on a read.
const CONNECT_FAILED = /timeout exceeded when trying to connect|Connection terminated due to connection timeout|ECONNREFUSED|ENOTFOUND|EAI_AGAIN/i;
const DROPPED = /Connection terminated unexpectedly|ECONNRESET|Client has encountered a connection error/i;
const isRead = (text) => /^\s*(SELECT|WITH\s[\s\S]*\bSELECT\b)/i.test(text) && !/\b(INSERT|UPDATE|DELETE)\b/i.test(text);
function retryable(err, args) {
  const msg = `${err && err.code || ''} ${err && err.message || ''}`;
  if (CONNECT_FAILED.test(msg)) return true;
  const text = typeof args[0] === 'string' ? args[0] : args[0] && args[0].text;
  return DROPPED.test(msg) && typeof text === 'string' && isRead(text);
}
async function queryWithRetry(args) {
  try {
    return await target.query(...args);
  } catch (err) {
    // a callback-style call manages its own errors; only the promise form is retried
    if (typeof args[args.length - 1] === 'function' || !retryable(err, args)) throw err;
    await new Promise((r) => setTimeout(r, 250));
    return target.query(...args);
  }
}

// The exported pool delegates to a swappable target. The monthly free-tier rotation
// (tools/db-rotation-runbook.md) replaces the database instance every 30 days; with
// RENDER_API_KEY set the app re-discovers the live instance at boot even while
// DATABASE_URL still points at the deleted one, so a rotation needs no env change.
let target = makePool(process.env.DATABASE_URL);

let lastUse = 0; // when this instance last asked the database for anything (lib/db-wake.js)
const pool = {
  query: (...args) => { lastUse = Date.now(); return queryWithRetry(args); },
  // a checkout that failed before it had a connection is asked for once more, the same way
  connect: (...args) => (lastUse = Date.now(), args.length ? target.connect(...args) : target.connect().catch((err) => {
    if (!CONNECT_FAILED.test(`${err && err.code || ''} ${err && err.message || ''}`)) throw err;
    return new Promise((r) => setTimeout(r, 250)).then(() => target.connect());
  })),
  end: (...args) => target.end(...args),
  on: (...args) => target.on(...args),
};

// Several reads in one trip to the database and on one connection.
//
// The functions answer from Frankfurt (near the travellers) and the database lives in
// Virginia, so every query costs ~80 ms of distance before any work, and every extra
// connection about five of those. Eight reads side by side on a cold instance opened five
// connections for one page. Sent as one message they cost one round trip together. The
// price is that such a message carries no parameters: every value goes in through lit(),
// which quotes strings and lets a number through only as a whole number.
const lit = (v) => {
  if (v == null) return 'NULL';
  if (typeof v === 'number') {
    if (!Number.isSafeInteger(v)) throw new Error('lit: not a whole number');
    return String(v);
  }
  return escapeLiteral(v instanceof Date ? v.toISOString() : String(v));
};
// { name: 'SELECT …' } → { name: rows }
async function readTogether(reads) {
  const names = Object.keys(reads);
  const out = await pool.query(names.map((n) => reads[n]).join(';\n'));
  const list = Array.isArray(out) ? out : [out];
  return Object.fromEntries(names.map((n, i) => [n, list[i].rows]));
}

async function resolveDatabaseUrl() {
  const headers = { Authorization: `Bearer ${process.env.RENDER_API_KEY}` };
  const list = await (await fetch('https://api.render.com/v1/postgres?limit=20', { headers })).json();
  // Discovery must survive renames (tripi-db has already become tripmaker-db once):
  // prefer the known name prefixes, else fall back to the workspace's single instance.
  // Right after a rotation the expired instance is still listed — suspended, not
  // deleted, for hours — beside its replacement, and the API lists the old one first.
  // So drop anything that can't serve, and take the newest of what is left.
  const all = (Array.isArray(list) ? list : []).map((it) => it.postgres || it)
    .filter((p) => p && p.status !== 'unavailable' && p.status !== 'suspended' && p.suspended !== 'suspended')
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  const inst = all.find((p) => /^(tripi|tripmaker)-db/.test(p.name || '')) || (all.length === 1 ? all[0] : null);
  if (!inst) throw new Error('could not identify the database instance via Render API');
  const info = await (await fetch(`https://api.render.com/v1/postgres/${inst.id}/connection-info`, { headers })).json();
  if (!info.externalConnectionString) throw new Error('connection-info had no externalConnectionString');
  return info.externalConnectionString;
}

// Called once at boot, before the server starts listening. A reachable database is a
// normal boot — nothing happens. An unreachable one with RENDER_API_KEY set means a
// rotation swapped the instance under us: find the current one and reconnect.
async function ensureDatabase() {
  try {
    await pool.query('SELECT 1');
    return;
  } catch (err) {
    if (!process.env.RENDER_API_KEY) throw err;
    console.log(`database unreachable (${err.message}) — resolving the current instance via Render API`);
  }
  const url = await resolveDatabaseUrl();
  target.end().catch(() => {});
  target = makePool(url);
  await pool.query('SELECT 1');
  console.log('database resolved via Render API — connected to the current instance');
}

module.exports = { pool, ensureDatabase, readTogether, lit, lastUse: () => lastUse };
