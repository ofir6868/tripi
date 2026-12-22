// Our tests spend no Google quota, and travellers still do (lib/test-traffic.js). No
// network and no database (`npm test`).
const assert = require('assert');
const http = require('http');
delete process.env.DATABASE_URL;
process.env.GOOGLE_PLACES_API_KEY = 'test-key';
const express = require('express');
const jwt = require('jsonwebtoken');
const T = require('../lib/test-traffic');
const { meter, cacheSet } = require('../lib/api-budget');
const { verifyPlace } = require('../lib/places');

const realFetch = global.fetch;
const asked = { google: 0, nominatim: 0 };
const PRADO = { lat: 40.4138, lon: -3.6921 };
global.fetch = async (url, init) => {
  const u = String(url);
  if (u.startsWith('http://127.0.0.1')) return realFetch(url, init);
  if (u.includes('photon.komoot.io')) return { ok: false, status: 403, json: async () => ({}) }; // as it is from our host
  if (u.includes('nominatim')) {
    asked.nominatim++;
    return { ok: true, status: 200, json: async () => [{ lat: String(PRADO.lat), lon: String(PRADO.lon), name: 'Museo del Prado',
      osm_type: 'way', osm_id: 1, address: { city: 'Madrid', country: 'Spain', country_code: 'es' }, namedetails: { 'name:en': 'Prado Museum' } }] };
  }
  if (u.includes('places.googleapis.com')) {
    asked.google++;
    return new Response(JSON.stringify({ places: [{ id: 'g1', displayName: { text: 'Prado Museum' }, formattedAddress: 'Madrid, Spain',
      location: { latitude: PRADO.lat, longitude: PRADO.lon }, addressComponents: [{ types: ['country'], shortText: 'ES' }] }] }), { status: 200 });
  }
  throw new Error('unexpected fetch ' + u);
};

(async () => {
  const Q = 'Prado Museum, Madrid, Spain';

  // a test's build: no Google call, and the place still gets its pin, from the free road
  const t = await T.run(() => verifyPlace(Q, { nominatimWaitMs: 5000 }));
  assert.strictEqual(asked.google, 0, 'a test asks Google nothing');
  assert.strictEqual(t.verdict, 'ok');
  assert.strictEqual(t.best.source, 'nominatim');

  // the traveller after it, same place, same process: Google is asked, and answers. The
  // test's own answer must not have been remembered in its place
  const v = await verifyPlace(Q, { nominatimWaitMs: 5000 });
  assert.strictEqual(asked.google, 1, 'a traveller still gets Google');
  assert.strictEqual(v.best.source, 'google');
  assert.strictEqual(v.best.place_id, 'g1');

  // what was already bought is served to a test too: it costs nothing
  await cacheSet('place_search.v1', 'Sofia Museum, Madrid, Spain', [{ id: 'g2', displayName: { text: 'Sofia Museum' }, formattedAddress: 'Madrid, Spain', location: { latitude: 40.4, longitude: -3.7 } }]);
  const c = await T.run(() => verifyPlace('Sofia Museum, Madrid, Spain', { nominatimWaitMs: 0 }));
  assert.strictEqual(c.best && c.best.source, 'google', 'a cached answer is served');
  assert.strictEqual(asked.google, 1, 'without a new call');

  // every Google meter, and only Google's: the flight and hotel providers have their own
  for (const m of ['place_search', 'place_photo', 'place_photo_ref', 'place_hours', 'places_details', 'places_autocomplete', 'nearby_search', 'nearby_kosher']) {
    assert.strictEqual(await T.run(() => meter(m).claim()), false, `${m} is closed to a test`);
    assert.strictEqual(await meter(m).claim(), true, `${m} is open to a traveller`);
  }
  assert.strictEqual(await T.run(() => meter('liteapi_hotels').claim()), true, 'LiteAPI is not Google');

  // who counts as a test, over HTTP, through a parsed body and into background work
  const app = express();
  app.use(express.json());
  app.use(T.middleware);
  app.post('/', async (_req, res) => {
    const later = new Promise((r) => setTimeout(() => r(T.isTest()), 20));
    await new Promise((r) => setImmediate(r));
    res.json({ now: T.isTest(), later: await later });
  });
  const srv = http.createServer(app).listen(0);
  await new Promise((r) => srv.once('listening', r));
  const ask = async (headers) => (await realFetch(`http://127.0.0.1:${srv.address().port}/`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: '{"a":1}' })).json();
  const token = (claims) => ({ authorization: 'Bearer ' + jwt.sign(claims, 's') });
  assert.deepStrictEqual(await ask({ [T.HEADER]: '1' }), { now: true, later: true }, 'the header');
  assert.deepStrictEqual(await ask(token({ id: 1, guest: true, test: true })), { now: true, later: true }, 'a test guest’s token');
  assert.deepStrictEqual(await ask(token({ id: 1, guest: true })), { now: false, later: false }, 'an ordinary guest is a traveller');
  assert.deepStrictEqual(await ask({}), { now: false, later: false }, 'and so is a visitor with no token');
  assert.deepStrictEqual(await ask({ authorization: 'Bearer nonsense' }), { now: false, later: false }, 'a broken token is nobody');
  srv.close();

  console.log('test-traffic: tests stay off Google and still get pins; travellers are unaffected');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
