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
  // 0. Photon answers but only in English, and misses; Google is spent: Nominatim carries
  // the local name too, and vouches (the Kunsthistorisches Museum, 2026-12-22)
  {
    const realFetch = global.fetch;
    global.fetch = async (url) => {
      if (String(url).includes('photon.komoot.io')) return { ok: true, status: 200, json: async () => ({ features: [{
        properties: { name: 'Art History Museum', city: 'Vienna', country: 'Austria', countrycode: 'AT' }, geometry: { coordinates: [16.3617, 48.2037] } }] }) };
      if (String(url).includes('nominatim')) return { ok: true, status: 200, json: async () => [{
        lat: '48.2037', lon: '16.3617', name: 'Art History Museum', osm_type: 'way', osm_id: 1,
        address: { city: 'Vienna', country: 'Austria', country_code: 'at' },
        namedetails: { name: 'Kunsthistorisches Museum Wien', 'name:en': 'Art History Museum' } }] };
      return realFetch(url);
    };
    const khm = await verifyPlace('Kunsthistorisches Museum, Vienna, Austria', { nominatimWaitMs: 5000 });
    global.fetch = realFetch;
    assert.strictEqual(khm.verdict, 'ok', 'the museum keeps its pin when Photon only knows its English name');
    assert.strictEqual(khm.best.source, 'nominatim');
  }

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
  assert.ok(empty.nominatimAnswered, 'but the sweep can tell it looked');

  // 2b. a second spelling for a caller with time: the bare name with the country
  const asked = [];
  const realFetch = global.fetch;
  global.fetch = async (url) => {
    const u = decodeURIComponent(String(url));
    if (u.includes('nominatim')) {
      asked.push(u.split('q=')[1]);
      nominatimRows = u.endsWith('Wat Phra Yai, Thailand') ? [{ lat: '9.57', lon: '100.06', name: 'Wat Phra Yai',
        address: { island: 'Ko Samui', city: 'Ko Samui', country: 'Thailand', country_code: 'th' } }] : [];
    }
    return realFetch(url);
  };
  const two = await verifyPlace('Wat Phra Yai, Koh Samui, Thailand', { nominatimWaitMs: 5000, nominatimVariants: 2, photon: false });
  global.fetch = realFetch;
  assert.deepStrictEqual(asked, ['Wat Phra Yai, Koh Samui, Thailand', 'Wat Phra Yai, Thailand']);
  assert.strictEqual(two.verdict, 'ok', 'found on the second spelling');

  // 3. a same-name place in the wrong country does not vouch
  nominatimRows = [{ lat: '40.7', lon: '-74', name: 'Lumpini Park', address: { city: 'New York', country: 'United States', country_code: 'us' } }];
  const wrong = await verifyPlace('Lumpini Park, Bangkok, Thailand', { nominatimWaitMs: 5000 });
  assert.strictEqual(wrong.verdict, 'skipped', 'a namesake abroad is no pin');

  // 3b. "Tonsai Bay, Ko Phi Phi": the full ask finds nothing, the "Name, Country" ask finds
  // the resort at Railay — a country-only match is not a pin (Dec 24)
  {
    const realFetch = global.fetch;
    global.fetch = async (url) => {
      const u = decodeURIComponent(String(url));
      if (u.includes('nominatim')) {
        return { ok: true, status: 200, json: async () => (u.includes('bounded=1') ? [{
          lat: '7.7392', lon: '98.7732', name: 'Ton Sai Bay', osm_type: 'node', osm_id: 2,
          address: { island: 'Ko Phi Phi Don', county: 'Mueang Krabi District', country: 'Thailand', country_code: 'th' } }]
          : u.includes('Ko Phi Phi') ? [] : [{
          lat: '8.0186', lon: '98.8353', name: 'Tonsai Bay Resort', osm_type: 'way', osm_id: 1,
          address: { hamlet: 'Railay', county: 'Mueang Krabi District', province: 'Krabi Province', country: 'Thailand', country_code: 'th' } }]) };
      }
      return realFetch(url);
    };
    const railay = await verifyPlace('Tonsai Bay, Ko Phi Phi, Thailand', { nominatimWaitMs: 5000, photon: false });
    assert.strictEqual(railay.verdict, 'skipped', 'Railay does not pin a Phi Phi stop');
    const { findNear } = require('../lib/places');
    const near = await findNear('Tonsai Bay, Ko Phi Phi, Thailand', { lat: 7.745, lon: 98.777 }, 25, { allowGoogle: false });
    global.fetch = realFetch;
    assert.ok(near && Math.abs(near.lat - 7.7392) < 1e-6, 'near the day, inside the box, the right Ton Sai answers');
  }

  // 3c. Bangkok has a second Wat Pho, and the first answer was it (six trips, Dec 2026)
  nominatimRows = [{ lat: '13.7689', lon: '100.4271', name: 'Wat Pho', osm_type: 'way', osm_id: 376312450, address: { city: 'Bangkok', country: 'Thailand', country_code: 'th' } },
    { lat: '13.7465', lon: '100.4928', name: 'Wat Pho', osm_type: 'way', osm_id: 1, address: { city: 'Bangkok', country: 'Thailand', country_code: 'th' } }];
  const pho = await verifyPlace('Wat Pho, Bangkok, Thailand', { nominatimWaitMs: 5000 });
  assert.ok(pho.verdict === 'ok' && Math.abs(pho.best.lat - 13.7465) < 1e-6, 'the Reclining Buddha, not the temple across town');

  // 3d. the visitors center on the mainland is not the islands
  nominatimRows = [{ lat: '15.8783', lon: '108.3880', name: 'Cham Islands Visitors Center', address: { city: 'Hoi An', country: 'Vietnam', country_code: 'vn' } }];
  const cham = await verifyPlace('Cham Islands, Hoi An, Vietnam', { nominatimWaitMs: 5000 });
  assert.strictEqual(cham.verdict, 'skipped', 'no pin beats a pin 16 km off');

  // 3e. a hotel by the airport is not the airport, and a river has no one point
  nominatimRows = [{ lat: '13.7227', lon: '100.7272', name: 'Courtyard by Marriott Bangkok Suvarnabhumi Airport', address: { city: 'Bangkok', country: 'Thailand', country_code: 'th' } }];
  assert.strictEqual((await verifyPlace('Suvarnabhumi Airport, Bangkok, Thailand', { nominatimWaitMs: 5000 })).verdict, 'skipped');
  nominatimRows = [{ lat: '14.2657', lon: '100.5792', name: 'Chao Phraya River', address: { city: 'Bangkok', country: 'Thailand', country_code: 'th' } }];
  assert.strictEqual((await verifyPlace('Chao Phraya River, Bangkok, Thailand', { nominatimWaitMs: 5000 })).verdict, 'skipped');
  nominatimRows = [{ lat: '21.2188', lon: '105.8044', name: 'Noi Bai International Airport', address: { city: 'Hanoi', country: 'Vietnam', country_code: 'vn' } }];
  assert.strictEqual((await verifyPlace('Noi Bai Airport, Hanoi, Vietnam', { nominatimWaitMs: 5000 })).verdict, 'ok', 'the airport itself is');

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
  assert.ok(!plausible({ lat: 7.95, lon: 98.33, cc: 'th', contextFull: false }, { day_number: 2 }, trip), 'a namesake near the destination\'s point is still a namesake');
  assert.ok(plausible({ lat: 7.95, lon: 98.33, cc: 'th', contextFull: false }, { day_number: 2 }, { ...trip, pinned: [{ day_number: 2, lat: 7.9, lon: 98.3 }] }), 'beside the day\'s own stops it is the place');
  const athens = { dests: [], ccs: new Set(['gr']), pinned: [{ day_number: 1, lat: 37.97, lon: 23.72 }] };
  const corfu = { lat: 39.59, lon: 19.81, cc: 'gr', contextFull: true };
  assert.ok(!plausible(corfu, { day_number: 2, category: 'טבע' }, athens), 'the other Glyfada, 380 km from the day before');
  assert.ok(plausible(corfu, { day_number: 2, category: 'נסיעה' }, athens), 'a flight may land that far');
  const rome = { dests: [{ lat: 41.89, lon: 12.48 }], ccs: new Set(['it']), pinned: [1, 1, 2].map((day_number) => ({ day_number, lat: 41.899, lon: 12.475 })) };
  const ostia = { lat: 41.734, lon: 12.277, cc: 'it', contextFull: true };
  assert.ok(!plausible(ostia, { day_number: 1, category: 'אוכל' }, rome), 'the morning coffee is not the branch by the sea');
  assert.ok(plausible(ostia, { day_number: 1, category: 'היסטוריה' }, rome), 'a sight may be out of town');
  assert.ok(!plausible({ ...samui, cc: 'my' }, { day_number: 12 }, trip), 'another country is not this trip');
  assert.ok(plausible({ lat: 7.95, lon: 98.33, cc: null }, { day_number: 2 }, trip), 'near a located destination');
  trip.pinned.push({ day_number: 11, lat: 9.53, lon: 100.06 });
  assert.ok(plausible({ lat: 9.55, lon: 100.0, cc: null }, { day_number: 12 }, trip), 'near a pinned neighbour day');
  assert.ok(!plausible({ lat: 9.55, lon: 100.0, cc: null }, { day_number: 20 }, trip), 'a pin far off in the trip is no neighbour');

  // 6. destinations without a point (lib/dest-points.js): a country goes to its inland
  // point, a region to the median of its own pinned stops, the rest stays null
  const { fillDestPoints } = require('../lib/dest-points');
  const dests = [
    { name: 'פוקט', country: 'תאילנד', lat: 7.89, lon: 98.4 },
    { name: 'קוסמוי', country: 'תאילנד', lat: null, lon: null },
    { name: "צ'ילה", country: "צ'ילה", lat: null, lon: null },
    { name: 'וויאטנם', country: null, lat: null, lon: null },
  ];
  const items = [
    { area: 'קוסמוי', lat: 9.53, lon: 100.06 }, { area: 'קוסמוי', lat: 9.46, lon: 100.0 },
    { area: 'קוסמוי', lat: 9.55, lon: 100.07 }, { area: 'קוסמוי', lat: null, lon: null },
    { area: 'פוקט', lat: 7.9, lon: 98.3 },
  ];
  const filled = fillDestPoints(dests, items);
  assert.strictEqual(filled.changed, 3);
  assert.deepStrictEqual(filled.dests[0], dests[0], 'a located destination is untouched');
  assert.deepStrictEqual([filled.dests[1].lat, filled.dests[1].lon], [9.53, 100.06], 'Samui: the median of its stops');
  assert.strictEqual(filled.dests[1].country, 'תאילנד', 'nothing else on it changes');
  assert.ok(filled.dests[2].lat < -20 && filled.dests[2].lon < -60, 'Chile: inland, not at sea');
  assert.ok(filled.dests[3].lat > 8 && filled.dests[3].lon > 100, '"וויאטנם" is Vietnam, typo and all');
  const { ccOfName } = require('../lib/dest-points');
  assert.strictEqual(ccOfName('אורלנדו'), null, 'Orlando is not Ireland');
  assert.strictEqual(ccOfName('אוקינאווה'), null, 'Okinawa is not Kenya');
  const lone = fillDestPoints([{ name: 'תכנן לנו טיול בהונג קונג', country: null, lat: null, lon: null }],
    [{ area: 'קאולון', lat: 22.3, lon: 114.17 }, { area: 'האי', lat: 22.28, lon: 114.16 }]);
  assert.strictEqual(lone.changed, 1, 'a lone destination takes all the trip\'s stops');
  assert.strictEqual(fillDestPoints([{ name: 'מקום', lat: null, lon: null }, { name: 'אחר', lat: null, lon: null }],
    [{ area: 'זר', lat: 1, lon: 1 }]).changed, 0, 'with two destinations a stranger area places neither');
  assert.strictEqual(dests[1].lat, null, 'the input is not mutated');

  // a booking office named after the bay is not the bay: Google listed the natural feature
  // (address "Maya Bay, Thailand") and "Maya Bay Tours" in Tonsai village, whose address
  // alone said "Phi Phi" — and the office won (live test trip, Dec 24)
  {
    const { pickGoogle, parseQuery } = require('../lib/places')._test;
    const g = (id, name, lat, lon, addr) => ({ id, displayName: { text: name }, location: { latitude: lat, longitude: lon },
      formattedAddress: addr, addressComponents: [{ types: ['country'], shortText: 'TH' }] });
    const maya = pickGoogle([
      g('bay', 'Maya Bay', 7.6782, 98.7657, 'Maya Bay, Thailand'),
      g('office', 'Maya Bay Tours', 7.7390, 98.7732, 'Maya Bay Sleepaboard Office, Phi Phi Don, Ao Nang, Krabi 81000, Thailand'),
    ], parseQuery('Maya Bay, Phi Phi Islands, Thailand'));
    assert.strictEqual(maya.best.place_id, 'bay', 'the bay, not the tour office');
    assert.ok(maya.good);
    const hotel = pickGoogle([g('h', 'Ao Nang Beach Resort', 8.03, 98.82, 'Ao Nang, Krabi, Thailand')],
      parseQuery('Ao Nang Beach Resort, Krabi, Thailand'));
    assert.strictEqual(hotel.best.place_id, 'h', 'a resort asked for by name is still found');
    const only = pickGoogle([g('o', 'Maya Bay Tours', 7.739, 98.773, 'Phi Phi Don, Krabi, Thailand')],
      parseQuery('Maya Bay, Phi Phi Islands, Thailand'));
    assert.strictEqual(only.best.place_id, 'o', 'with nothing else it is still a fallback');
  }

  // the right name in the wrong state, both on a year-long Australia (Dec 27). "South
  // Australia" is not answered by "Australia"…
  const au = (name, lat, lon, address) => ({ lat: String(lat), lon: String(lon), name, osm_type: 'node', osm_id: 9, address: { country: 'Australia', country_code: 'au', ...address }, namedetails: { name } });
  nominatimRows = [au('Remarkable Rocks', -18.19, 146.23, { state: 'Queensland', city_district: 'Hinchinbrook' }),
    au('Remarkable Rocks', -36.05, 136.76, { state: 'South Australia', city_district: 'Flinders Chase' })];
  const rocks = await verifyPlace('Remarkable Rocks, Flinders Chase National Park, Kangaroo Island, South Australia, Australia', { nominatimWaitMs: 5000 });
  assert.strictEqual(rocks.best.lat, -36.05, 'the rocks on Kangaroo Island');
  // …and a bus stop in Brisbane is not a promenade in Victoria
  const quiet = global.fetch;
  global.fetch = async (u) => (String(u).includes('nominatim') ? { ok: true, status: 200, json: async () => (/Victoria/.test(decodeURIComponent(u)) ? []
    : [au('Lakes Entrance Dr near Foreshore Dr', -27.68, 152.91, { city: 'Brisbane', state: 'Queensland', neighbourhood: 'Lakes Entrance' })]) } : quiet(u));
  const shore = await verifyPlace('Lakes Entrance Foreshore, Lakes Entrance, Victoria, Australia', { nominatimWaitMs: 5000 });
  global.fetch = quiet;
  assert.strictEqual(shore.verdict, 'skipped', 'another state is another place');

  console.log('places-fallback-check: ok');
})().catch((e) => { console.error(e); process.exit(1); });
