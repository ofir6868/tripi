// The map-pin sweep on a real Postgres, with stand-ins for the geocoders:
//   DATABASE_URL=postgres://…@localhost/postgres node tools/pin-sweep-check.js
// Makes its own database beside the one it is given and drops it (.github/workflows/check.yml).
//   1. an old private trip is looked at like any other, and its finds are written
//   2. Google is asked in its last two hours only, public trips first, and stops at a refusal
//   3. every round is in the day's record
//   4. the chain hands itself on while there is work, and ends
const assert = require('assert');
const url = process.env.DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) { console.error('a Postgres on this machine, please'); process.exit(1); }
const { Pool } = require('pg');
const NAME = `pin_sweep_${Date.now().toString(36)}`;
const mine = (() => { const u = new URL(url); u.pathname = `/${NAME}`; return u.toString(); })();
process.env.GOOGLE_PLACES_API_KEY = 'x';

const google = [];
let googleSays = 200;
const town = { city: 'Lucca', state: 'Tuscany', country: 'Italy', country_code: 'it' };
global.fetch = async (u, init = {}) => {
  const s = decodeURIComponent(String(u));
  const reply = (status, body) => { const r = { ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) }; r.clone = () => r; return r; };
  if (s.includes('photon')) return reply(403, {});
  if (s.includes('nominatim')) return reply(200, s.includes('Known') ? [{ lat: '43.84', lon: '10.50', name: s.match(/Known \w+/)[0], osm_type: 'node', osm_id: 5, address: town, namedetails: {} }] : []);
  if (s.includes('places.googleapis.com')) {
    const q = JSON.parse(init.body).textQuery; google.push(q);
    if (googleSays !== 200) return reply(googleSays, { error: { message: 'Quota exceeded: SearchTextRequest per day' } });
    const name = q.split(',')[0];
    return reply(200, { places: [{ id: `g-${name}`, displayName: { text: name }, location: { latitude: 43.85, longitude: 10.51 },
      formattedAddress: 'Via Roma 1, 55100 Lucca LU, Italy', addressComponents: [{ types: ['country'], shortText: 'IT', longText: 'Italy' }, { types: ['locality'], shortText: 'Lucca', longText: 'Lucca' }] }] });
  }
  throw new Error(`unexpected fetch ${s}`);
};
// the clock the sweep reads: set per scene
const RealDate = Date;
let shift = 0;
global.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + shift); } static now() { return RealDate.now() + shift; } };
// December 15th, mid-month (the 1st gives the sweep nothing on purpose): Pacific is UTC-8
const setHourPT = (h) => { shift = RealDate.UTC(2026, 11, 15, h + 8) - RealDate.now(); };

(async () => {
  const admin = new Pool({ connectionString: url, max: 1 });
  await admin.query(`CREATE DATABASE ${NAME}`);
  process.env.DATABASE_URL = mine;
  const { pool } = require('../lib/db');
  try {
    await pool.query(require('../db/setup').SCHEMA);
    await require('../db/migrate').migrate(pool, () => {});
    const trip = async (age, pub, names) => {
      const { rows: [t] } = await pool.query(
        `INSERT INTO trips (title, destination, days, share_code, destinations, is_public, created_at)
         VALUES ('t','Lucca',2,$1,'[{"name":"Lucca","lat":43.84,"lon":10.5}]',$2, now() - ($3 || ' days')::interval) RETURNING id`,
        [String(Math.floor(1e5 + Math.random() * 9e5)), pub, String(age)]);
      for (const n of names) await pool.query('INSERT INTO trip_items (trip_id, day_number, title, place_query) VALUES ($1,1,$2,$2)', [t.id, n]);
      return t.id;
    };
    const old = await trip(120, false, ['Known Castle, Lucca, Italy', 'Osteria Zebedeo, Lucca, Italy']);
    const pub = await trip(200, true, ['Trattoria Quirina, Lucca, Italy']);
    const sweep = require('../lib/pin-sweep');
    const pinned = async (id) => (await pool.query('SELECT count(lat)::int n FROM trip_items WHERE trip_id=$1', [id])).rows[0].n;

    // 1 + 3. noon in California: the free witnesses only
    setHourPT(12);
    let out = await sweep.run();
    assert.deepStrictEqual([out.tried, out.pinned, out.waiting, out.unscanned, google.length], [3, 1, 2, 0, 0]);
    assert.strictEqual(await pinned(old), 1, 'the old private trip got its castle');
    out = await sweep.run();
    assert.strictEqual(out.tried, 0, 'nobody is asked twice in a month');

    // 2. the last hours: Google, the public trip first; a refusal stops it without marking
    setHourPT(22);
    googleSays = 429;
    out = await sweep.run();
    assert.strictEqual(out.google, 0);
    assert.deepStrictEqual(google, ['Trattoria Quirina, Lucca, Italy'], 'the public trip first, and one refusal is enough');
    require('../lib/api-budget').meter('place_search').hold = () => {};
    await require('../lib/api-budget').flushStats();
    out = await sweep.run();
    assert.strictEqual(google.length, 1, 'a day Google closed is not asked again');
    console.log('pin-sweep-check: scope, hours and refusal ok');

    // the next evening
    await pool.query('DELETE FROM api_usage_daily');
    shift += 24 * 3600e3; googleSays = 200;
    out = await sweep.run();
    assert.deepStrictEqual([out.google, out.waiting], [2, 0], JSON.stringify(out));
    assert.strictEqual(await pinned(pub), 1);

    const { rows } = await pool.query('SELECT sum(rounds)::int rounds, sum(pinned)::int pinned, sum(google_pinned)::int google, max(last_error) err FROM pin_sweep_daily');
    assert.deepStrictEqual(rows[0], { rounds: 5, pinned: 1, google: 2, err: null });

    // 4. the chain
    const clock = require('../lib/clock');
    const sent = [];
    clock.ringAt = async (_at, message, key) => { sent.push([message.round, key]); return true; };
    await trip(3, false, ['Known Tower, Lucca, Italy']);
    await sweep.startChain();
    await sweep.chain({ round: 1, day: 'd' });
    await sweep.chain({ round: 2, day: 'd' });
    assert.deepStrictEqual(sent.map((s) => s[0]), [1, 2], 'a round with work brings the next, one without ends it');
    await trip(3, false, ['Known Bridge, Lucca, Italy']);
    await sweep.chain({ round: sweep.CHAIN_ROUNDS, day: 'd' });
    assert.strictEqual(sent.length, 2, 'and it never runs past its rounds');
    console.log('pin-sweep-check: ok');
  } finally {
    await pool.end();
    await admin.query(`DROP DATABASE IF EXISTS ${NAME} WITH (FORCE)`).catch(() => {});
    await admin.end();
  }
  process.exit(0);
})().catch((err) => { console.error(err); process.exit(1); });
