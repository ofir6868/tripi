// A place we already bought from Google answers for the same place in other words, and for
// no other place (lib/place-alias.js, lib/places.js). The wordings are real ones from the
// cache of 2026-12-22. No network and no database (`npm test`).
const assert = require('assert');
delete process.env.DATABASE_URL;
process.env.GOOGLE_PLACES_API_KEY = 'test-key';
const A = require('../lib/place-alias');

const same = (a, b, address, told = a.split(',')[0]) => {
  const keys = A.filingKeys(b, told);
  return A.keysOf(a).some((k) => keys.includes(k)) && A.areaAgrees(a, b, address);
};
// [question, the question that bought the place, the place's address, its name at Google]
const YES = [
  ['Meiji Jingu Shrine, Shibuya City, Tokyo, Japan', 'Meiji Jingu, Tokyo, Japan', '1-1 Yoyogikamizonocho, Shibuya, Tokyo 151-8557, Japan', 'Meiji Jingu'],
  ['Mercato di Testaccio, Rome, Italy', 'Mercato Testaccio, Rome, Italy', 'Via Aldo Manuzio, 66b, 00153 Roma RM, Italy', 'Mercato Testaccio'],
  ['Mercado de Bazurto, Cartagena, Colombia', 'Bazurto Market, Cartagena, Colombia', 'Cartagena, Colombia', 'Mercado de Bazurto'],
  ['Wat Xieng Thong, Luang Prabang, Laos', 'Wat Xiengthong, Luang Prabang, Laos', 'Khem Khong, Luang Prabang, Laos', 'Wat Xiengthong'],
  ['John-Suwan Viewpoint, Koh Tao, Surat Thani, Thailand', 'John-Suwan Viewpoint, Ko Tao, Surat Thani, Thailand', 'Ko Tao, Surat Thani, Thailand', 'John-Suwan Viewpoint'],
  ['Hacienda Junin, Medellin, Colombia', 'Hacienda Junín, Medellín, Colombia', 'Medellín, Colombia', 'Hacienda Junín'],
  ["St. Peter's Basilica, Vatican City", "St. Peter's Basilica, Vatican City, Italy", 'Piazza San Pietro, 00120 Città del Vaticano, Vatican City', 'Saint Peter’s Basilica'],
  ['Takeshita Street, Harajuku, Tokyo, Japan', 'Takeshita Street, Tokyo, Japan', '1 Chome Jingumae, Shibuya, Tokyo, Japan', 'Takeshita Street'], // a sight: the neighbourhood is not in its address
  ['Marble Mountains, Da Nang, Vietnam', 'Ngu Hanh Son (Marble Mountains), Da Nang, Vietnam', 'Da Nang, Vietnam', 'The Marble Mountains'], // by the name Google gave
];
for (const [q, was, addr, told] of YES) assert(same(q, was, addr, told), `should reuse: ${q}  ←  ${was}`);
const NO = [
  ['Osaka Castle Park, Osaka, Japan', 'Osaka Castle, Osaka, Japan', '1-1 Osakajo, Chuo Ward, Osaka, Japan', 'Osaka Castle'], // another place with a longer name
  ['Ichiran, Shinjuku, Tokyo, Japan', 'Ichiran, Shibuya, Tokyo, Japan', '1-22-7 Jinnan, Shibuya, Tokyo, Japan', 'Ichiran'], // a chain's other branch
  ['Cafe Jesus Martin, Filandia, Quindio, Colombia', 'Café Jesús Martín, Salento, Quindío, Colombia', 'Salento, Quindío, Colombia', 'Café Jesús Martín'],
  // two islands, and the address of one names them both
  ['Mae Haad Beach, Ko Pha-ngan, Surat Thani, Thailand', 'Mae Haad Beach, Koh Tao, Surat Thani, Thailand', 'Ko Tao, Ko Pha-ngan District, Surat Thani 84360, Thailand', 'Mae Haad Beach'],
  ['Night Market, Ao Nang, Krabi, Thailand', 'Night Market, Krabi Town, Krabi, Thailand', 'Krabi Town, Krabi, Thailand', 'Night Market'],
  ['National Museum, Brno, Czechia', 'National Museum, Prague, Czechia', 'Václavské nám. 68, 110 00 Praha 1, Czechia', 'National Museum'],
  ['Notre-Dame, Montreal, Canada', 'Notre-Dame, Paris, France', 'Paris, France', 'Notre-Dame'],
  ['Old Church, Italy', 'Old Church, Rome, Italy', 'Rome, Italy', 'Old Church'], // no city to hold it to
  ['Sigiriya to Kandy, Sri Lanka', 'Sigiriya, Sri Lanka', 'Sigiriya, Sri Lanka', 'Sigiriya'], // a journey
  // Google answered with something beside the place: that pin is not passed on
  ['Railay Viewpoint, Railay, Krabi, Thailand', 'Railay Viewpoint, Krabi, Thailand', 'Ao Nang, Krabi, Thailand', 'Railay Viewpoint Resort'],
  ['Silk Street Market, Chaoyang District, Beijing, China', 'Silk Street Market, Beijing, China', 'Chao Yang Qu, Beijing, China', 'Silk Street Car Park'],
  ['Gonoura Port, Iki, Nagasaki, Japan', 'Gonoura Port, Iki, Japan', 'Iki, Nagasaki, Japan', 'Gonoura Bridge'],
];
for (const [q, was, addr, told] of NO) assert(!same(q, was, addr, told), `should ask again: ${q}  ←  ${was}`);
assert.deepStrictEqual(A.keysOf('春水堂 cafe, Taipei, Taiwan'), [], 'a name we cannot read has no key');

// the whole road, with Google answering
const { verifyPlace, findNear } = require('../lib/places');
const PLACES = {
  'Meiji Jingu, Tokyo, Japan': ['g-meiji', 'Meiji Jingu', 'Yoyogikamizonocho, Shibuya, Tokyo, Japan', 35.6764, 139.6993, 'JP'],
  'Ichiran, Shibuya, Tokyo, Japan': ['g-ichi-1', 'Ichiran', 'Jinnan, Shibuya, Tokyo, Japan', 35.6614, 139.7008, 'JP'],
  'Ichiran, Shinjuku, Tokyo, Japan': ['g-ichi-2', 'Ichiran', 'Shinjuku City, Tokyo, Japan', 35.6909, 139.7029, 'JP'],
  'Kaneiji, Tokyo, Japan': ['g-k1', 'Kaneiji', 'Taito City, Tokyo, Japan', 35.7215, 139.7745, 'JP'],
  'Kaneiji, Taito, Tokyo, Japan': ['g-k2', 'Kaneiji', 'Taito City, Tokyo, Japan', 35.70, 139.79, 'JP'],
};
const asked = [];
global.fetch = async (url, init) => {
  if (!String(url).includes('places.googleapis.com')) return { ok: false, status: 403, json: async () => ({}) };
  const q = JSON.parse(init.body).textQuery;
  asked.push(q);
  const p = PLACES[q];
  return new Response(JSON.stringify({ places: p ? [{ id: p[0], displayName: { text: p[1] }, formattedAddress: p[2],
    location: { latitude: p[3], longitude: p[4] }, addressComponents: [{ types: ['country'], shortText: p[5] }] }] : [] }), { status: 200 });
};
(async () => {
  const ask = (q) => verifyPlace(q, { nominatimWaitMs: 0, photon: false });
  assert.strictEqual((await ask('Meiji Jingu, Tokyo, Japan')).best.place_id, 'g-meiji');
  const again = await ask('Meiji Jingu Shrine, Shibuya City, Tokyo, Japan');
  assert.strictEqual(asked.length, 1, 'the second wording asks Google nothing');
  assert.deepStrictEqual([again.verdict, again.best.place_id, again.best.cc, again.best.lat], ['ok', 'g-meiji', 'jp', 35.6764]);

  assert.strictEqual((await ask('Ichiran, Shibuya, Tokyo, Japan')).best.place_id, 'g-ichi-1');
  assert.strictEqual((await ask('Ichiran, Shinjuku, Tokyo, Japan')).best.place_id, 'g-ichi-2', 'the other branch is its own place');
  assert.strictEqual(asked.length, 3);

  // a stray pin asked for again near its day must reach Google: the reuse is what it doubts
  await findNear('Meiji Shrine Jingu, Tokyo, Japan', { lat: 35.67, lon: 139.7 }, 20);
  assert.strictEqual(asked.length, 4, 'findNear takes only the exact question');

  // two places filed under one name in one area: neither is a safe answer
  const { cacheSet, cacheFile } = require('../lib/api-budget');
  for (const q of ['Kaneiji, Tokyo, Japan', 'Kaneiji, Taito, Tokyo, Japan']) {
    const p = PLACES[q];
    await cacheSet('place_search.v1', q, [{ id: p[0], displayName: { text: p[1] }, formattedAddress: p[2], location: { latitude: p[3], longitude: p[4] } }]);
    await cacheFile('place_name.v1', A.filingKeys(q, p[1]).map((key) => ({ key, pair: [q, p[0]] })));
  }
  await ask('Kaneiji Temple, Taito, Tokyo, Japan');
  assert.strictEqual(asked.length, 5, 'an ambiguous name is asked for');

  console.log(`place-alias: ${YES.length} wordings reuse a place we hold, ${NO.length} look-alikes do not`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
