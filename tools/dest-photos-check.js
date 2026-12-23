// A picture of a place is a picture of that place, and a day's ideas are near that day:
//   node tools/dest-photos-check.js
// Both failed together on a week in Sicily (2026-12-22): the trip opened under Rome's
// Colosseum, its beach ideas wore the Colosseum too, and day 5 in Agrigento was offered a
// morning, a beach and an evening three hours away. No network, no key, no database.
const assert = require('assert');
const P = require('../public/js/dest-photos');
const { DESTINATIONS } = require('../lib/seo');
const GUIDE = require('../lib/seo-guide-photos');
const ai = require('../routes/ai');
const recs = require('../routes/day-recs');

let failed = 0;
const check = (name, fn) => {
  try { fn(); console.log(`  ✓ ${name}`); } catch (e) { failed++; console.log(`  ✗ ${name}\n    ${e.message}`); }
};
const COLOSSEUM = P.byName['רומא'];

check('no place wears another place\'s landmark', () => {
  assert.strictEqual(P.find({ name: 'נאפולי', country: 'איטליה' }), null);
  assert.strictEqual(P.find({ name: 'קיוטו', country: 'יפן' }), null);
  assert(!P.img(P.find({ name: 'סיציליה', country: 'איטליה' }).id).includes(COLOSSEUM));
  // the country itself still has its photo, and a photo of a whole country serves its towns
  assert.strictEqual(P.find({ name: 'איטליה', country: 'איטליה' }).id, COLOSSEUM);
  assert(P.find({ name: 'קוסקו', country: 'פרו' }));
});

check('a Pexels photo in the table is one the guide itself shows', () => {
  for (const d of DESTINATIONS) {
    const id = P.byName[d.dest];
    if (!id || !id.startsWith('px:')) continue;
    // the guide's first photo, or the page's own hero (Georgia since 2026-12-23)
    assert(`${GUIDE[d.slug][0].src} ${d.image || ''}`.includes(`/photos/${id.slice(3)}/`), `${d.dest}: ${id}`);
    assert(P.img(id, 900).startsWith('https://images.pexels.com/photos/' + id.slice(3)));
  }
});

check('the cover follows the trip', () => {
  const rome = ai.COVER_ROME;
  const sicily = [{ name: 'סיציליה', country: 'איטליה' }];
  const now = ai.coverForDests(rome, sicily);
  assert(now && now.includes('4563289'), `Rome's cover on Sicily became ${now}`);
  assert.strictEqual(ai.coverForDests(now, sicily), null); // and stays
  assert.strictEqual(ai.coverForDests(now, [{ name: 'רומא', country: 'איטליה' }]), rome); // and goes back with the trip
  assert.strictEqual(ai.coverForDests(rome, [{ name: 'רומא', country: 'איטליה' }, { name: 'פירנצה', country: 'איטליה' }]), null);
});

check('a day\'s ideas stay within reach of its own stops', () => {
  const day5 = [{ place_query: 'Valley of the Temples, Agrigento, Sicily, Italy', lat: '37.2923', lon: '13.5937' },
    { place_query: 'Trattoria dei Templi, Agrigento, Sicily, Italy', lat: '37.2997', lon: '13.5967' }];
  assert.deepStrictEqual(recs.townsOf(day5), ['Agrigento']);
  const cards = [{ title: 'שמורת זינגרו', lat: 38.09, lon: 12.79 }, { title: 'סקאלה דיי טורקי', lat: 37.29, lon: 13.47 }, { title: 'בלי נקודה', lat: null, lon: null }];
  assert.deepStrictEqual(recs.withinReach(cards, day5).map((c) => c.title), ['סקאלה דיי טורקי', 'בלי נקודה']);
  assert.strictEqual(recs.withinReach(cards, []).length, 3); // a free day has no pins to measure from
  // the same place under another Hebrew name is already in the trip
  const villa = { title: 'וילה רומנה דל קזאלה', place_query: 'Villa Romana del Casale, Piazza Armerina, Italy' };
  const town = { title: 'המרכז ההיסטורי', place_query: 'Centro storico di Piazza Armerina, Piazza Armerina, Italy' };
  const stops = [{ title: 'פסיפסים מרהיבים בווילה הרומית', place_query: 'Villa Romana del Casale, Piazza Armerina, Sicily, Italy' }, { title: 'ארוחה', place_query: null }];
  assert.deepStrictEqual(recs.notInTrip([villa, town], stops), [town]);
});

if (failed) process.exit(1);
