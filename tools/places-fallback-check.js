// lib/places.js's third witness and lib/pin-sweep.js's "is this where the trip is", with no
// network: Photon refusing this host and Google out of quota (the 2026-12-12…21 evenings)
// must still end in a pin when Nominatim knows the place — and Nominatim's "nothing" must
// never turn a real stop into a convicted one.
const assert = require('assert');
delete process.env.GOOGLE_PLACES_API_KEY; // Google "out of quota": answers nothing
delete process.env.DATABASE_URL;

const calls = [];
let nominatimRows = [];
global.fetch = async (url) => {
  calls.push(String(url));
  if (String(url).includes('photon.komoot.io')) return { ok: false, status: 403, json: async () => ({}) };
  if (String(url).includes('nominatim.openstreetmap.org')) return { ok: true, status: 200, json: async () => nominatimRows };
  throw new Error('unexpected fetch ' + url);
};

const { verifyPlace } = require('../lib/places');
const { plausible } = require('../lib/pin-sweep');

(async () => {
  // 1. Photon refuses, no Google: Nominatim vouches, with OSM id and coordinates
  nominatimRows = [{
    lat: '46.0488', lon: '14.5087', name: 'Ljubljana Castle', osm_type: 'way', osm_id: 26616591,
    address: { castle: 'Ljubljana Castle', city: 'Ljubljana', country: 'Slovenia', country_code: 'si' },
    namedetails: { name: 'Ljubljanski grad', 'name:en': 'Ljubljana Castle' },
  }];
  const v = await verifyPlace('Ljubljana Castle, Ljubljana, Slovenia', { nominatimWaitMs: 5000 });
  assert.strictEqual(v.verdict, 'ok', 'a famous castle gets its pin back');
  assert.strictEqual(v.best.source, 'nominatim');
  assert.strictEqual(v.best.cc, 'si');
  assert.strictEqual(v.best.osm_type, 'way');
  assert.ok(Math.abs(v.best.lat - 46.0488) < 1e-6 && Math.abs(v.best.lon - 14.5087) < 1e-6);
  assert.ok(v.best.contextFull, 'the city matched');
  assert.ok(calls.some((u) => u.includes('nominatim') && /User|q=Ljubljana/.test(u)));

  // 2. Nominatim answers with nothing: still 'skipped' (fail open), never 'none'
  nominatimRows = [];
  const empty = await verifyPlace('Druga Violina, Ljubljana, Slovenia', { nominatimWaitMs: 5000 });
  assert.strictEqual(empty.verdict, 'skipped', 'Nominatim cannot convict a place');

  // 3. a same-name place in the wrong country does not vouch
  nominatimRows = [{ lat: '40.7', lon: '-74', name: 'Lumpini Park', address: { city: 'New York', country: 'United States', country_code: 'us' } }];
  const wrong = await verifyPlace('Lumpini Park, Bangkok, Thailand', { nominatimWaitMs: 5000 });
  assert.strictEqual(wrong.verdict, 'skipped', 'a namesake abroad is no pin');

  // 4. a caller that will not wait gets no Nominatim call at all
  const before = calls.filter((u) => u.includes('nominatim')).length;
  const quick = await verifyPlace('Ilgwang Beach, Busan, South Korea', { nominatimWaitMs: 0 });
  assert.strictEqual(quick.verdict, 'skipped');
  assert.strictEqual(calls.filter((u) => u.includes('nominatim')).length, before, 'no wait, no call');

  // 5. the sweep's "where the trip is": a Samui stop on a Phuket trip whose Samui
  // destination has no point — its country and city vouch, not the 200km-off Phuket
  const trip = {
    dests: [{ name: 'פוקט', country: 'תאילנד', lat: 7.89, lon: 98.398 }, { name: 'קוסמוי', country: 'תאילנד', lat: null, lon: null }],
    ccs: new Set(['th']), pinned: [],
  };
  const samui = { lat: 9.512, lon: 100.013, cc: 'th', contextFull: true };
  assert.ok(plausible(samui, { day_number: 12 }, trip), 'Samui in Thailand with its city matched');
  assert.ok(!plausible({ ...samui, contextFull: false }, { day_number: 12 }, trip), 'country alone is not enough');
  assert.ok(!plausible({ ...samui, cc: 'my' }, { day_number: 12 }, trip), 'another country is not this trip');
  assert.ok(plausible({ lat: 7.95, lon: 98.33, cc: null }, { day_number: 2 }, trip), 'near a located destination');
  trip.pinned.push({ day_number: 11, lat: 9.53, lon: 100.06 });
  assert.ok(plausible({ lat: 9.55, lon: 100.0, cc: null }, { day_number: 12 }, trip), 'near a pinned neighbour day');
  assert.ok(!plausible({ lat: 9.55, lon: 100.0, cc: null }, { day_number: 20 }, trip), 'a pin far off in the trip is no neighbour');

  console.log('places-fallback-check: ok');
})().catch((e) => { console.error(e); process.exit(1); });
