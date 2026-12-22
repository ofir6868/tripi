// The schema comes up with the server.
//
// The free-tier Postgres this runs on expires after 30 days, and the replacement is an
// empty database: on 2026-09-05 the old one was suspended for billing, a new one was
// created — and every request that touched a table hung on a host that no longer
// resolved. Nothing in the app said so, and the wizard reported "unexpected error".
// So the server now brings its own schema: on boot it runs the (idempotent) setup and
// every migration, logs what it did, and seeds the suggested trips into a database
// that has none. A database that is down at boot is logged loudly and retried in the
// background; the server still listens, /api/health reports the truth, and the first
// successful run afterwards leaves the schema complete.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { pool } = require('./db');
const { setup, SCHEMA } = require('../db/setup');
const { migrate } = require('../db/migrate');
const { importFrom } = require('./db-import');
const { restoreFromEscrow } = require('./db-restore');

const RETRY_MS = 60 * 1000;
let ready = false;

// Once per version of the schema — not once per deploy, and never once per cold start.
//
// On an always-on host "every boot" meant once per deploy. On Vercel it means every cold
// start — and a function instance goes cold within minutes, several boot side by side,
// and every request that needs the database waits in api/index.js until this has finished.
// The full run is ~100 statements in a row, each a round trip to the database, and each
// ALTER TABLE … IF NOT EXISTS still takes the table's exclusive lock: 8–10 s.
//
// So a successful full run leaves a stamp in the database, and a cold start that finds its
// own stamp is done after one indexed read. The stamp used to be the deployed commit
// (Nov 3 – Dec 22 2026), which made whoever opened the site first after each release wait
// those ten seconds — and with dozens of releases a day that was often the traveller
// opening a trip. It is now what a run actually depends on: the text of the files that
// make the schema, plus ADMIN_EMAILS. Each version has its own row, so the outgoing
// deployment and the incoming one don't undo each other's while both are up. And when the
// schema does change, the build brings the database up to it before the release goes live
// (db/release.js), so nobody waits for that either.
//
// Everything else still gets the full run: a freshly rotated database (no stamp table at
// all — so restore-from-escrow and the seed still happen), an import, and any host without
// a commit id (local, where boots are rare anyway). The sweeps that were relying on "every
// boot" (migration 27's local push endpoints, invite tokens, admin promotion) run on the
// daily cron (routes/cron.js calls runFull).
const COMMIT = process.env.VERCEL_GIT_COMMIT_SHA || process.env.RENDER_GIT_COMMIT || '';
const MADE_OF = ['../db/setup.js', '../db/migrate.js', './db-restore.js', './db-import.js'];
// the schema this code expects, as a short name; '' when the files can't be read
const VERSION = (() => {
  try {
    const h = crypto.createHash('sha256');
    for (const f of MADE_OF) h.update(fs.readFileSync(path.join(__dirname, f)));
    return h.digest('hex').slice(0, 16);
  } catch { return ''; }
})();
const STAMP = COMMIT
  ? `schema:${crypto.createHash('sha256').update(`${VERSION || COMMIT}|${process.env.ADMIN_EMAILS || ''}`).digest('hex').slice(0, 32)}`
  : '';

// also the first thing a cold start says to the database: a yes means it is reachable and
// ready, in one round trip
async function alreadyStamped() {
  if (!STAMP || process.env.IMPORT_FROM_DATABASE_URL) return false;
  try {
    const { rows } = await pool.query('SELECT 1 FROM schema_stamp WHERE key = $1', [STAMP]);
    if (rows.length) ready = true;
    return rows.length > 0;
  } catch {
    return false; // no table yet: a new or rotated database — run everything
  }
}

async function stamp() {
  if (!STAMP) return;
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_stamp (key TEXT PRIMARY KEY, value TEXT NOT NULL, at TIMESTAMPTZ DEFAULT now())`);
  await pool.query(
    `INSERT INTO schema_stamp (key, value) VALUES ($1, $2)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, at = now()`, [STAMP, COMMIT]);
}

async function runOnce() {
  if (await alreadyStamped()) return;
  await runFull();
}

async function runFull() {
  const lines = [];
  const log = (l) => lines.push(l);
  // schema + migrations first, always, so the tables exist with their full column set
  // before anything reads or fills them
  await pool.query(SCHEMA);
  await migrate(pool, log);
  // recovery: a freshly rotated instance (empty, or holding only the demo seed) rebuilds
  // itself from the monthly escrow backup — see lib/db-restore.js. On a database with real
  // data this is a logged no-op, so it is safe to leave on.
  const restored = await restoreFromEscrow(pool, log);
  // no backup to restore (first ever boot, or no key): seed the demo trips as before.
  // setup() re-runs the schema (idempotent) and only seeds when there are no public trips.
  if (!restored) await setup(pool, log);
  // one-time copy from an old LIVE database instead of the escrow file — see lib/db-import.js
  if (process.env.IMPORT_FROM_DATABASE_URL) await importFrom(process.env.IMPORT_FROM_DATABASE_URL, pool, log);
  await stamp();
  ready = true;
  // the quiet path is one line; the eventful path shows every step
  const eventful = lines.filter((l) => l.startsWith('  + ') || l.startsWith('Seeding') || l.startsWith('db-import') || l.startsWith('db-restore'));
  console.log(`db-bootstrap: schema ready${eventful.length ? '\n' + lines.join('\n') : ''}`);
}

function ensureSchema() {
  return runOnce().catch((err) => {
    console.error(`db-bootstrap: database not ready (${err.code || err.message}) — retrying in ${RETRY_MS / 1000}s`);
    setTimeout(ensureSchema, RETRY_MS).unref();
  });
}

module.exports = { ensureSchema, alreadyStamped, runFull, isReady: () => ready, VERSION };
