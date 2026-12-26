// Who woke the database.
//
// The free Neon plan is 100 CU-hours a month, and each wake costs at least five minutes of
// them whatever it was for. Neon says when the compute started and not who asked, and the
// host's own request log lasts an hour, so twice in 2026 (Nov 14, Dec 26) finding what kept
// it awake took a day of detective work. Now each wake leaves one PostHog event, `db_woke`:
// the address with its codes and numbers taken out, whether a bot, a test of ours or a
// scheduled ring asked. No person, no trip and no share code is in it.
//
// It asks only when this instance has not used the database for longer than Neon waits
// before it sleeps, and only behind an answer that did use it: one small query more while
// the compute is awake anyway.
const { pool, lastUse } = require('./db');
const { keepAlive } = require('./background');
const { capture } = require('./posthog');
const { marked } = require('./test-traffic');

const SLEEPS_AFTER_MS = 5 * 60 * 1000; // Neon's own, fixed on the free plan
const BOT = /bot|crawl|spider|slurp|index|scan|preview|externalhit|externalagent|curl|wget|python|go-http|headless/i;

// /api/trips/code/123456/items/9 → /api/trips/code/:n/items/:n; an address a bot made up is cut
const shape = (url) => (url || '/').split('?')[0].replace(/^\/trip\/[^/]+/, '/trip/:n').replace(/\/\d+(?=\/|$)/g, '/:n').slice(0, 80);

function noteWake(req, res) {
  const began = Date.now();
  if (began - lastUse() < SLEEPS_AFTER_MS) return;
  const { method, url } = req;
  const ua = String(req.headers['user-agent'] || '');
  const by = url.startsWith('/api/cron/') ? 'ring' : marked(req) ? 'test' : !ua || BOT.test(ua) ? 'bot' : 'visitor';
  keepAlive((async () => {
    await new Promise((done) => { res.once('finish', done); res.once('close', done); });
    if (lastUse() < began) return; // answered without the database
    const { rows: [db] } = await pool.query('SELECT extract(epoch FROM now() - pg_postmaster_start_time())::float8 AS up, pg_postmaster_start_time() AS at');
    if (db.up * 1000 > Date.now() - began + 1000) return; // it was up before we asked
    capture('db_woke', 'db-wake', { $process_person_profile: false, $geoip_disable: true, path: shape(url), method, by, woke_at: db.at, bot: by === 'bot' ? ua.slice(0, 120) : undefined });
  })().catch(() => { /* a note, never a failure */ }));
}

module.exports = { noteWake, _test: { shape } };
