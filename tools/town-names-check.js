// lib/town-names.js with no network: which of Wikidata's answers is the town, and that the
// site's own list answers without asking anyone.
const assert = require('assert');
const { townName, _test: { pick, plain } } = require('../lib/town-names');

const links = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`w${i}`, { title: 'x' }]));
const ent = (en, he, n, extra = {}) => ({ labels: { en: { value: en }, ...(he ? { he: { value: he } } : {}) }, sitelinks: links(n), ...extra });

(async () => {
  // the city, not its province or its football club
  assert.strictEqual(pick('Agrigento', [ent('Province of Agrigento', 'אגריג׳נטו (נפה)', 60), ent('Agrigento', 'אגריג׳נטו', 110), ent('Agrigento', 'מועדון אגריג׳נטו', 9)]).he, 'אגריג׳נטו');
  // accents and the local spelling are the same town; a bracket after the name goes
  assert.strictEqual(pick('Cefalu', [ent('Cefalù', 'צ׳פאלו', 70)]).he, 'צ׳פאלו');
  assert.strictEqual(pick('Siracusa', [ent('Syracuse', 'סירקוזה (איטליה)', 120, { aliases: { it: [{ value: 'Siracusa' }] } })]).he, 'סירקוזה');
  // no Hebrew name at all, or somewhere else's name, is no answer
  assert.strictEqual(pick('Porticello', [ent('Porticello', null, 5)]).he, null);
  assert.strictEqual(pick('Noto', [ent('Noto Marina', 'נוטו מרינה', 5)]), null);
  // the station with the town's name as an alias, and a namesake far away, lose to the town
  const pin = (lat, lon) => ({ claims: { P625: [{ mainsnak: { datavalue: { value: { latitude: lat, longitude: lon } } } }] } });
  const near = pick('Cefalu', [ent('Cefalù railway station', null, 4, { aliases: { it: [{ value: 'Cefalù' }] }, ...pin(38.03, 14.02) }),
    ent('Cefalù', 'צ׳פאלו', 70, pin(38.04, 14.02)), ent('Cefalù', 'בשיקגו', 90, pin(41.8, -87.6)), ent('Cefalù', 'ציור', 99)], { lat: 38.04, lon: 14.02 });
  assert.strictEqual(near.he, 'צ׳פאלו');
  assert.strictEqual(plain("L'Aquila"), 'l aquila');

  // the site's own places need no request (fetch would throw here)
  const real = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('asked the network'); };
  assert.strictEqual(await townName('Palermo', 38.1, 13.4), 'פלרמו');
  assert.strictEqual(await townName('', 38.1, 13.4), null);
  // a source that didn't answer is "ask again", never "no such name"
  globalThis.fetch = async () => { throw new Error('down'); };
  assert.strictEqual(await townName('Agrigento', 37.3, 13.6), false);
  globalThis.fetch = real;
  console.log('town-names: the town and not its province, our own list first, a silence is not an answer');
})().catch((e) => { console.error(e.message); process.exit(1); });
