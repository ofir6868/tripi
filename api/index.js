// The whole app behind one function.
//
// Vercel has no always-on process to hand a port to: it routes a request into a function,
// runs it, and freezes the instance until the next one. vercel.json sends *every* path
// here — pages, assets and API alike — so the Express app keeps answering exactly the
// routes it answered on Render, in the same order, with nothing serving files behind its
// back. (The tempting alternative, letting Vercel serve public/ statically and rewriting
// only the misses, quietly steals '/' and robots.txt from routes/pages.js and routes/seo.js:
// a static file always wins over a rewrite, so the home page would arrive unstamped and
// without its SEO markup.)
const { app, boot } = require('../server');
const { reportOnce } = require('../lib/background');
const { noteWake } = require('../lib/db-wake');

// Who waits for the database, and so wakes it: only what reads it. The free Neon compute is
// billed for at least five minutes on every wake.
//
// Outside /api/ that is two addresses: a shared trip's page and the button that opens a
// published trip. This used to be the other way round, a list of the pages that need no
// database with everything else waiting for it. A page nobody added to the list woke it
// (/split, /routes/…), and so did every address that does not exist: bots try /backup, /old,
// /wp, /2023 around the clock, and each on a cold instance cost five minutes of compute to
// answer 404. The guides, /itineraries and the sitemap show published trips, and read them
// from a copy (lib/public-trips.js); when that copy is missing their own query wakes it.
//
// In /api/ everything waits except the answers that come from the environment alone
// (routes/push.js, routes/auth.js, routes/analytics.js) or from the repo alone
// (routes/guide-trips.js), and the health check, which asks the
// database only with ?db=1 (routes/health.js).
const API_NO_DB = new Set(['/api/analytics/config', '/api/push/key', '/api/auth/providers', '/api/guides/ready']);
const needsDb = (req) => {
  const [p, q = ''] = (req.url || '/').split('?');
  const read = req.method === 'GET' || req.method === 'HEAD';
  if (!p.startsWith('/api/')) return read && /^\/(?:trip\/[^/]+|itineraries\/\d+\/open)\/?$/.test(p);
  if (read && p === '/api/health') return /(^|&)db=1(&|$)/.test(q);
  return !(read && API_NO_DB.has(p));
};

module.exports = async (req, res) => {
  // One cold start, one boot — and only once a request needs the database. boot() starts
  // the work on its first call and hands every later caller the same promise, so the
  // instance waits for it once, not once per request. It never rejects — a database that
  // is down is logged and answered honestly by /api/health?db=1.
  reportOnce(); // once per instance: does this host keep background work alive?
  noteWake(req, res); // was the database asleep until this request? (lib/db-wake.js)
  if (needsDb(req)) await boot();
  app(req, res);
};
module.exports.needsDb = needsDb; // tools/db-asleep-check.js
