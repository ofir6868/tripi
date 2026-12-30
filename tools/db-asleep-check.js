// What a crawler or a bot reads leaves the database asleep (api/index.js, lib/public-trips.js),
// and a change to a published trip still reaches the public pages. No network and no database
// (`npm test`): the pool is counted, and the platform's cache is a Map.
const assert = require('assert');
const http = require('http');
delete process.env.DATABASE_URL;
delete process.env.POSTHOG_KEY;

const { pool } = require('../lib/db');
const TRIPS = [
  { id: 7, owner_id: 3, title: 'רומא בארבעה ימים', destination: 'רומא', country: 'איטליה', description: 'בקצב רגוע', cover_image: null, days: 4, emoji: '🍝', likes: 2, share_code: '111222', lastmod: '2026-12-01', stops: 5, items: [[1, '09:00', 'הקולוסיאום', 'מרכז'], [1, '12:00', 'הפורום', null], [2, null, 'הוותיקן', null], [3, null, 'טרסטוורה', null], [4, null, 'וילה בורגזה', null]] },
  { id: 9, owner_id: 4, title: 'טיול דק', destination: 'רומא', country: 'איטליה', description: null, cover_image: null, days: 1, emoji: null, likes: 0, share_code: '333444', lastmod: '2026-12-02', stops: 1, items: [[1, null, 'תחנה', null]] },
];
let db = TRIPS;
let asked = [];
pool.query = async (q) => {
  const text = typeof q === 'string' ? q : q.text;
  asked.push(text.replace(/\s+/g, ' ').slice(0, 90));
  if (/schema_stamp/.test(text)) return { rows: [{}] };
  if (/FROM trips t WHERE t\.is_public = true AND NOT t\.is_draft/.test(text)) return { rows: JSON.parse(JSON.stringify(db)) };
  return { rows: [], rowCount: 0 };
};
pool.connect = async () => { asked.push('connect'); throw new Error('no database here'); };

const kept = new Map();
let waiting = [];
const CONTEXT = Symbol.for('@vercel/request-context');
globalThis[CONTEXT] = { get: () => ({
  waitUntil: (p) => waiting.push(p),
  cache: { get: async (k) => (kept.has(k) ? kept.get(k) : null), set: async (k, v) => { kept.set(k, v); } },
}) };

const handler = require('../api/index.js');
const publicTrips = require('../lib/public-trips');
const seo = require('../lib/seo');
const months = require('../lib/seo-months');
const holidays = require('../lib/seo-holidays');

(async () => {
  const server = http.createServer(handler).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const ask = async (path, init) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { redirect: 'manual', ...init });
    const text = await r.text();
    await Promise.all(waiting.splice(0));
    return { status: r.status, text };
  };
  const coldInstance = () => { publicTrips._test.forget(); asked = []; };

  // the first reader after the copy is gone fills it, with one query
  coldInstance();
  const first = await ask('/destinations/rome');
  assert.strictEqual(asked.filter((q) => /FROM trips|json_agg/.test(q) || /^SELECT t\.id/.test(q)).length, 1, `one read fills the copy: ${asked}`);
  assert(kept.has(publicTrips._test.KEY), 'and it is kept');
  assert(first.text.includes('/itineraries/7'), 'the guide shows the trip');

  // from here on every instance is new, as after a deploy, and nothing asks the database
  const quiet = [
    '/', '/en', '/plan', '/my', '/about', '/terms', '/privacy', '/robots.txt', '/llms.txt', '/sitemap.xml', '/split', '/days-off', '/eclipse-2027', '/holidays', '/where-to-fly',
    '/destinations', '/en/destinations', ...seo.DESTINATIONS.map((d) => `/destinations/${d.slug}`), '/en/destinations/rome',
    ...Object.keys(seo.ROUTES).map((s) => `/routes/${s}`), ...Object.values(seo.AUDIENCES).map((a) => `/${a.slug}`), `/${seo.AI_PAGE.slug}`, `/${seo.APP_PAGE.slug}`,
    ...months.ORDER.map((m) => `/where-to-fly/${m}`), ...Object.keys(holidays.HOLIDAYS).map((h) => `/holidays/${h}`),
    '/itineraries', '/itineraries/7', '/api/health', '/api/auth/providers', '/api/analytics/config', '/api/push/key', '/api/guides/ready',
  ];
  for (const p of quiet) {
    coldInstance();
    const r = await ask(p);
    assert.strictEqual(r.status, 200, `${p} → ${r.status}`);
    assert.deepStrictEqual(asked, [], `${p} woke the database: ${asked}`);
  }
  // …nor does an address that is not there, however it is asked
  for (const [p, method] of [['/backup', 'GET'], ['/WP', 'GET'], ['/2023', 'GET'], ['/wp-admin/', 'GET'], ['/.env', 'GET'], ['/itineraries/999999', 'GET'], ['/itineraries/old', 'GET'], ['/', 'POST'], ['/xmlrpc.php', 'POST']]) {
    coldInstance();
    const r = await ask(p, { method });
    assert.strictEqual(r.status, 404, `${method} ${p} → ${r.status}`);
    assert.deepStrictEqual(asked, [], `${method} ${p} woke the database: ${asked}`);
  }
  // what does need it still waits for it
  for (const u of ['/trip/111222', '/itineraries/7/open', '/api/trips/code/111222', '/api/health?db=1']) assert(handler.needsDb({ method: 'GET', url: u }), u);
  assert(handler.needsDb({ method: 'POST', url: '/api/auth/guest' }));

  // the pages say what they said: enough stops to be listed, no share code anywhere
  coldInstance();
  const [hub, page, map] = [await ask('/itineraries'), await ask('/itineraries/7'), await ask('/sitemap.xml')];
  assert(hub.text.includes('/itineraries/7') && !hub.text.includes('/itineraries/9'), 'a thin trip is not in the list');
  assert(map.text.includes('/itineraries/7</loc><lastmod>2026-12-01') && !map.text.includes('/itineraries/9<'), 'nor in the sitemap');
  assert(page.text.includes('הקולוסיאום') && page.text.includes('וילה בורגזה'), 'every stop is on the page');
  for (const x of [first, hub, page, map]) assert(!x.text.includes('111222'), 'a share code is on a public page');

  // a trip that leaves the gallery leaves the pages with it, on every instance
  const { touches } = publicTrips._test;
  assert(await touches('PATCH', '/api/trips/7', { is_public: false }));
  assert(await touches('DELETE', '/api/trips/7'));
  assert(await touches('PUT', '/api/trips/code/111222/items/5', {}), 'an edit of a published trip');
  assert(await touches('POST', '/api/admin/reports/7', { act: 'trip' }));
  assert(await touches('POST', '/api/me/delete', {}));
  assert(!await touches('PUT', '/api/trips/code/999999/items/5', {}), 'an edit of a private trip changes nothing public');
  assert(!await touches('POST', '/api/trips/7/like', {}), 'a like waits for the ring');
  db = TRIPS.slice(1);
  const express = require('express');
  const small = express();
  small.use(express.json(), publicTrips.watch);
  small.patch('/api/trips/:id', (req, res) => (req.get('x-refuse') ? res.status(403).json({}) : res.json({ ok: true })));
  const other = http.createServer(small).listen(0, '127.0.0.1');
  await new Promise((r) => other.once('listening', r));
  const patch = async (headers) => {
    await fetch(`http://127.0.0.1:${other.address().port}/api/trips/7`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', ...headers }, body: '{"is_public":false}' });
    await Promise.all(waiting.splice(0));
  };
  coldInstance(); await patch({ 'x-refuse': '1' });
  assert.deepStrictEqual(asked, [], 'a refused change reads nothing');
  await patch({});
  coldInstance();
  assert.strictEqual((await ask('/itineraries/7')).status, 404, 'its page is gone');
  assert(!(await ask('/destinations/rome')).text.includes('/itineraries/7'), 'and the guide does not link it');
  assert.deepStrictEqual(asked, [], 'from the copy');

  // the free allowance used up, or the cache away: the pages ask the database, as they used to
  kept.clear();
  globalThis[CONTEXT] = { get: () => ({ waitUntil: (p) => waiting.push(p), cache: { get: async () => { throw new Error('paused'); }, set: async () => { throw new Error('paused'); } } }) };
  const loud = console.error; console.error = () => {};
  coldInstance();
  assert.strictEqual((await ask('/itineraries')).status, 200);
  console.error = loud;
  assert(asked.length >= 1);

  // the note on who woke it carries no code
  const { shape } = require('../lib/db-wake')._test;
  assert.strictEqual(shape('/api/trips/code/123456/items/9?x=1'), '/api/trips/code/:n/items/:n');
  assert.strictEqual(shape('/trip/123456'), '/trip/:n');

  console.log(`db asleep: ${quiet.length} public addresses and the made-up ones read no database, and a change to a published trip reaches them`);
  process.exit(0);
})().catch((err) => { console.error(err); process.exit(1); });
