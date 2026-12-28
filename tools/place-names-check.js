// A real place that Google calls by another name keeps its pin, and a wrong one never gets
// in on the same ticket. Google's answers below are the ones it gave between Dec 24 and 27
// 2026, when twelve sights of eight travellers were saved with no place. No network: every
// outside call is answered here, the model's included.
const assert = require('assert');
delete process.env.DATABASE_URL;
process.env.GOOGLE_PLACES_API_KEY = 'test-key';
process.env.OPENAI_API_KEY = 'test-key';

const g = (id, name, lat, lon, addr, cc) => ({ id, displayName: { text: name }, location: { latitude: lat, longitude: lon },
  formattedAddress: addr, addressComponents: [{ types: ['country'], shortText: cc }] });
const GOOGLE = {
  'Ciqikou Ancient Town, Chongqing, China': [g('ciqikou', 'Ciqikou, Chongqing', 29.5794, 106.4517, 'Shapingba District, China, 400038', 'CN')],
  'Moray Archaeological Site, Maras, Peru': [g('moray', 'Zona Arqueologica Moray', -13.3299, -72.1971, 'Vía a Moray, Maras 08655, Peru', 'PE')],
  'Yangtze River Cableway, Chongqing, China': [g('rope', 'The Ropeway Of Yangtze River', 29.5577, 106.5828, 'HH5M+34J, Xin Hua Lu, Yu Zhong Qu, Chong Qing Shi, China', 'CN')],
  'Jinli Ancient Street, Chengdu, China': [
    g('jinli', '锦里', 30.6449, 104.05, '武侯祠大街 Chengdu, China', 'CN'),
    g('road', 'Jinli Road', 30.6509, 103.9541, 'Jin Li Lu, Wu Hou Qu, Cheng Du Shi, Chengdu, China', 'CN')],
  'Chocolate Museum, Cologne, Germany': [g('choc', 'Schokoladenmuseum Köln', 50.9319, 6.9645, 'Am Schokoladenmuseum 1a, 50678 Köln, Germany', 'DE')],
  'Burgas Salt Pans, Burgas, Bulgaria': [g('park', 'Parking - Burgas Saltpans', 42.5334, 27.4938, '8016 Burgas, Bulgaria', 'BG')],
};
const asked = [];
let model = () => ({ fixes: [] });
let prompt = '';
global.fetch = async (url, opts = {}) => {
  const u = String(url);
  const json = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } });
  if (u.includes('places.googleapis.com')) {
    const q = JSON.parse(opts.body).textQuery;
    asked.push(q);
    return json({ places: GOOGLE[q] || [] });
  }
  if (u.includes('api.openai.com')) {
    prompt = JSON.parse(opts.body).messages.map((m) => m.content).join('\n');
    return json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(model()) } }], usage: {} });
  }
  if (u.includes('photon.komoot.io') || u.includes('nominatim')) return { ok: false, status: 403, json: async () => ({}), text: async () => '' };
  return json({}); // Wikidata knows nothing here
};

const { verifyPlace, journeyStart, _test } = require('../lib/places');
const { repairPlaces } = require('../routes/ai');
const { googleSpare } = require('../lib/pin-sweep');

(async () => {
  // 1. the same name in other words, with no model asked
  for (const [q, id] of [['Ciqikou Ancient Town, Chongqing, China', 'ciqikou'],
    ['Moray Archaeological Site, Maras, Peru', 'moray']]) {
    const v = await verifyPlace(q);
    assert.strictEqual(v.verdict, 'ok', q);
    assert.strictEqual(v.best.place_id, id);
  }
  const pick = (q, ...cands) => _test.pickGoogle(cands, _test.parseQuery(q));
  assert.ok(pick('Yangtze River Cableway, Yuzhong, Chongqing, China', g('r', 'The Ropeway Of Yangtze River', 1, 1, 'Yuzhong, Chongqing, China', 'CN')).good, 'a ropeway is a cableway');
  // and what must not pass on that ticket
  for (const [q, name, addr] of [
    ['Yangtze River Cableway, Chongqing, China', 'Yangtze River', 'Chongqing, China'],
    ['Jinli Ancient Street, Chengdu, China', 'Jinli Road', 'Chengdu, China'],
    ['Ancient Agora, Athens, Greece', 'Roman Agora', 'Athens, Greece'],
    ['Moray Archaeological Site, Maras, Peru', 'Moray Restaurant', 'Maras, Peru'],
    ['Rhodes Ancient Town, Rhodes, Greece', 'Rhodes', 'Rhodes, Greece'],
    ['Ciqikou Ancient Town, Chongqing, China', 'Ciqikou Station', 'Chongqing, China'],
  ]) assert.ok(!pick(q, g('x', name, 1, 1, addr, 'XX')).good, `"${name}" is not "${q}"`);

  // 2. the corrector is shown what Google found, and its "this is it" gives the pin
  const cologne = [{ name: 'קלן', country: 'גרמניה', lat: 50.9375, lon: 6.9603 }];
  const choc = () => ({ title: 'מתוק על הריין', category: 'אטרקציה', day_number: 2, time_label: '10:00', place_query: 'Chocolate Museum, Cologne, Germany' });
  let e = choc();
  model = () => ({ fixes: [{ index: 0, same: 0, place_query: null, title: null }] });
  await repairPlaces([e], { where: 'קלן', dests: cologne });
  assert.ok(prompt.includes('Schokoladenmuseum Köln'), 'the model sees the candidate');
  assert.strictEqual(e.google_place_id, 'choc');
  assert.ok(Math.abs(e.lat - 50.9319) < 1e-6);
  assert.strictEqual(e.place_query, 'Chocolate Museum, Cologne, Germany', 'the stop keeps its own query');
  assert.ok(!e.newTitle, 'and its title');
  // a second pass over the same block leaves the pin alone
  model = () => { throw new Error('asked again about a stop that has its pin'); };
  await repairPlaces([e], { where: 'קלן', dests: cologne });
  assert.strictEqual(e.google_place_id, 'choc');

  // 3. "not the same" and a number that was never on the list leave no pin
  for (const same of [null, 7, -1]) {
    e = choc();
    model = () => ({ fixes: [{ index: 0, same, place_query: null, title: 'עצירה מתוקה' }] });
    await repairPlaces([e], { where: 'קלן', dests: cologne });
    assert.ok(e.lat == null && e.place_query == null, `same=${same} pins nothing`);
  }
  // 4. a candidate outside the trip's reach is never offered
  e = choc();
  prompt = '';
  model = () => ({ fixes: [{ index: 0, same: 0, place_query: null, title: null }] });
  await repairPlaces([e], { where: 'ברלין', dests: [{ name: 'ברלין', country: 'גרמניה', lat: 52.52, lon: 13.405 }] });
  assert.ok(prompt && !prompt.includes('Schokoladenmuseum'), 'Cologne is not offered to a Berlin trip');
  assert.ok(e.lat == null, 'and cannot be chosen');
  // 5. a car park named after the sight is not offered at all
  const salt = await verifyPlace('Burgas Salt Pans, Burgas, Bulgaria');
  assert.ok(salt.verdict !== 'ok' && !salt.seen, 'the car park is not the salt pans');

  // 5b. a namesake in another city, matched on the country alone, does not stay because the
  // evening has only one other stop to be measured against
  const { strays, reanchor } = require('../lib/place-near');
  const evening = (geoFull) => [
    { day_number: 10, category: 'נסיעה', time_label: '13:00', place_query: 'Chengdu East Railway Station, Chengdu, China', lat: 30.63, lon: 104.138 },
    { day_number: 10, category: 'אטרקציה', time_label: '18:00', place_query: 'Hongyadong, Chongqing, China', lat: 29.562, lon: 106.5775, geoFull: true },
    { day_number: 10, category: 'אוכל', time_label: '20:00', place_query: 'Shancheng Laoma Hotpot, Chongqing, China', lat: 30.6595, lon: 104.0457, geoFull },
  ];
  let day = evening(false);
  await reanchor(strays(day, day), async () => null);
  assert.ok(day[2].lat == null, 'Chengdu is not Chongqing');
  assert.ok(day[0].lat != null && day[1].lat != null, 'the station and the walk stay');
  day = evening(true);
  assert.strictEqual(strays(day, day).length, 0, 'a pin whose city matched is not judged by one stop');

  // 6. a journey is asked for by where it starts
  assert.strictEqual(journeyStart('Krabi International Airport, Krabi, Thailand to Ella, Sri Lanka', true), 'Krabi International Airport, Krabi, Thailand');
  assert.strictEqual(journeyStart('Chiang Mai International Airport to Khao Lak, Thailand', true), 'Chiang Mai International Airport, Thailand');
  assert.strictEqual(journeyStart('Phuket to Ao Nang, Krabi, Thailand', true), null, 'a town is no meeting point');
  assert.strictEqual(journeyStart('Road to Hana, Maui, USA', true), undefined);
  assert.strictEqual(journeyStart('Farm to Table, Rome, Italy'), undefined, 'only a journey is a journey');
  asked.length = 0;
  e = { title: 'נסיעה לאו נאנג', category: 'נסיעה', day_number: 20, place_query: 'Phuket to Ao Nang, Krabi, Thailand' };
  await repairPlaces([e], { where: 'קראבי', dests: [] });
  assert.ok(e.place_query === null && !e.newTitle && !asked.length, 'nothing is searched, and the title stays');

  // 7. Google's leftovers: only in the last two hours of its day, never the reserve, and
  //    never past the month's pace less a full day of travellers
  const spare = (usedToday, at, usedMonth = 1000) => googleSpare({ usedToday, usedMonth, monthLimit: 4000 }, new Date(at));
  assert.strictEqual(spare(0, '2026-12-28T03:00:00Z'), 0, '19:00 Pacific: travellers first');
  assert.strictEqual(spare(50, '2026-12-28T06:30:00Z'), 60, 'the daily tick, 08:30 in Israel');
  assert.strictEqual(spare(140, '2026-12-28T06:30:00Z'), 0);
  assert.strictEqual(spare(0, '2026-12-28T06:30:00Z', 3400), 0, 'the month is on its pace: none');
  assert.strictEqual(spare(50, '2026-07-28T06:30:00Z'), 60, 'and in summer time');

  console.log('place-names-check: ok');
  process.exit(0);
})().catch((err) => { console.error(err); process.exit(1); });
