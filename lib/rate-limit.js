// Tiny per-IP rate limiter (fixed window).
//
// Two usage shapes:
//   limiter.middleware        — counts every request (e.g. auth attempts)
//   limiter.blocked / .hit    — count only *failures*, checked manually, so
//                               legitimate traffic is never throttled (e.g.
//                               share-code lookups: only misses count, which is
//                               exactly the enumeration pattern)
//
// In memory by default: fine for limits that only smooth out load. But the app runs on
// serverless instances, and an in-memory count is per instance and gone at every cold
// start — for the limits that stand between a guesser and a password or a private trip
// that is no limit at all (security review 2026-12-20). Those pass `durable: '<bucket>'`:
// the count also lives in the rate_hits table (db/migrate.js, migration 38), windows are
// aligned to the clock so every instance agrees on which window it is, and the first look
// at an IP in a window reads what the other instances already counted (`prime`, awaited
// by the middleware form and by `guardCodes` below for the manual form). A database that
// does not answer never blocks anyone: the memory count still applies, and the failure is
// logged — the limit degrades to what it was before, it does not take the site down.

let pool = null;
const db = () => pool || (pool = require('./db').pool);
let lastSweep = 0;

// An IPv6 visitor holds a whole /64 (2^64 addresses): keyed by the full address, each
// request could come from a fresh one and never be counted twice. Count the /64.
function norm(key) {
  const k = String(key);
  if (!k.includes(':') || /^::ffff:\d/i.test(k)) return k;
  const [head] = k.split('%');
  let parts = head.split(':');
  const gap = parts.indexOf('');
  if (gap !== -1) {
    const filled = parts.filter((p) => p !== '');
    parts = [...filled.slice(0, gap), ...Array(8 - filled.length).fill('0'), ...filled.slice(gap)];
  }
  return parts.slice(0, 4).map((p) => (p || '0').toLowerCase()).join(':') + '::/64';
}

function rateLimiter({ windowMs, max, error, durable = null }) {
  const hits = new Map(); // key → {count, resetAt, primed}

  function windowStart(now) {
    return durable ? Math.floor(now / windowMs) * windowMs : now;
  }

  function entry(rawKey) {
    const key = norm(rawKey);
    const now = Date.now();
    let e = hits.get(key);
    if (!e || now >= e.resetAt) {
      const start = windowStart(now);
      e = { count: 0, start, resetAt: start + windowMs, primed: !durable };
      hits.set(key, e);
      // opportunistic cleanup so the map tracks active windows, not every IP ever seen
      if (hits.size > 10000) {
        for (const [k, v] of hits) if (now >= v.resetAt) hits.delete(k);
      }
    }
    return e;
  }

  async function prime(key) {
    const e = entry(key);
    if (e.primed) return;
    e.primed = true;
    try {
      const { rows } = await db().query(
        'SELECT count FROM rate_hits WHERE bucket = $1 AND key = $2 AND window_start = $3',
        [durable, norm(key), new Date(e.start)]
      );
      if (rows[0]) e.count = Math.max(e.count, rows[0].count);
    } catch (err) {
      if (err.code !== '42P01') console.error(`[rate-limit] ${durable}: read failed`, err.message);
    }
  }

  // the same read, for a route that sends its reads together (lib/db.js readTogether):
  // null when this instance already knows the count, else the statement and what to do
  // with its rows
  function primeWith(key) {
    const e = entry(key);
    if (e.primed) return null;
    const { lit } = require('./db');
    return {
      sql: `SELECT count FROM rate_hits WHERE bucket = ${lit(durable)} AND key = ${lit(norm(key))} AND window_start = ${lit(new Date(e.start))}`,
      take(rows) { e.primed = true; if (rows[0]) e.count = Math.max(e.count, rows[0].count); },
    };
  }

  function hit(key) {
    const e = entry(key);
    e.count++;
    if (!durable) return;
    db().query(
      `INSERT INTO rate_hits (bucket, key, window_start, count) VALUES ($1, $2, $3, 1)
       ON CONFLICT (bucket, key, window_start) DO UPDATE SET count = rate_hits.count + 1
       RETURNING count`,
      [durable, norm(key), new Date(e.start)]
    ).then(({ rows }) => { if (rows[0]) e.count = Math.max(e.count, rows[0].count); })
      .catch((err) => { if (err.code !== '42P01') console.error(`[rate-limit] ${durable}: write failed`, err.message); });
    if (Date.now() - lastSweep > 60 * 60 * 1000) {
      lastSweep = Date.now();
      db().query(`DELETE FROM rate_hits WHERE window_start < now() - interval '1 day'`).catch(() => {});
    }
  }

  return {
    prime,
    primeWith,
    blocked: (key) => entry(key).count >= max,
    hit,
    middleware: async (req, res, next) => {
      await prime(req.ip);
      const e = entry(req.ip);
      if (e.count >= max) return res.status(429).json({ error });
      hit(req.ip);
      next();
    },
  };
}

// The share-code enumeration guard, defined once because it has to be ONE bucket: a
// second limiter in a second route file would hand a code-guesser a fresh allowance per
// endpoint, which is not a limit on guessing, only on guessing through one door. Misses
// are what it counts — walking the code space is all misses, while a traveller opening
// the trip they were sent is a hit (PLAYBOOK §5).
const codeMissLimit = rateLimiter({ windowMs: 15 * 60 * 1000, max: 20, durable: 'code-miss' });
const CODE_MISS_ERROR = 'יותר מדי קודים שגויים — נסו שוב בעוד רבע שעה';

// Every route that takes a share code goes through this, mounted once in server.js —
// until 2026-12-20 only some routes counted misses, and /trip/:code, clone, day-recs and
// the edit routes answered "no such trip" without counting, so the guard could be walked
// around. It primes the shared count, refuses a blocked IP before any route runs, and
// counts a 404 on the way out unless the route already counted it itself.
const CODE_PATH = /^\/(?:en\/)?(?:trip|api\/trips\/code)\/([^/]+)/;
async function guardCodes(req, res, next) {
  if (!CODE_PATH.test(req.path)) return next();
  // the trip itself (routes/trips.js) reads the count in the same message as the trip and
  // refuses before it answers: the page a traveller waits for pays one round trip, not two
  if (req.method === 'GET' && /^\/api\/trips\/code\/[^/]+\/?$/.test(req.path)) return next();
  await codeMissLimit.prime(req.ip);
  if (codeMissLimit.blocked(req.ip)) {
    if (req.path.startsWith('/api/')) return res.status(429).json({ error: CODE_MISS_ERROR });
    return res.status(429).type('text/plain; charset=utf-8').send(CODE_MISS_ERROR);
  }
  res.on('finish', () => {
    if (res.statusCode === 404 && !req.codeMissCounted) codeMissLimit.hit(req.ip);
  });
  next();
}
// for the routes that count their own misses: count once, not twice
function codeMiss(req) {
  req.codeMissCounted = true;
  codeMissLimit.hit(req.ip);
}

module.exports = { rateLimiter, codeMissLimit, CODE_MISS_ERROR, guardCodes, codeMiss };
