// lib/guide-trips/match.js: what /plan offers whoever says "לא עכשיו" to the AI. A place gets
// its own guide's route, a country the guides inside it, a town the guide that sleeps there,
// and a place no guide passes through gets none (the page offers an empty trip).
const assert = require('assert');
const { readyRoutes } = require('../lib/guide-trips/match');
const guideTrips = require('../lib/guide-trips');
const seo = require('../lib/seo');
const D = require('../public/js/destinations.js');

// as the planner knows a place: out of the site's own index
const pick = (...names) => readyRoutes(names.map((n) => { const h = D.search(n, 1)[0]; return { name: h ? h.name : n, country: h ? h.country : '' }; }));
const slugs = (...names) => pick(...names).map((r) => r.slug).join(',');

assert.strictEqual(slugs('פריז'), 'paris');
assert.strictEqual(slugs('צרפת'), 'paris', 'a country is answered by the city inside it');
assert.strictEqual(slugs('יפן'), 'japan');
assert.strictEqual(slugs('קיוטו'), 'japan', 'a town is answered by the route that sleeps there');
assert.strictEqual(slugs('קיוטו', 'אוסקה'), 'japan', 'two towns of one route are one route');
assert.ok(pick('הוי אן')[0].places.includes('הוי אן'), 'the card names the town they chose');
assert.strictEqual(slugs('פיליפינים'), 'philippines', 'with or without the ה');
assert.strictEqual(slugs('קמבודיה', 'נפאל', 'וייטנאם', 'טאיוואן'), 'cambodia,nepal,vietnam', 'the order they were chosen in; no guide for Taiwan');
assert.strictEqual(slugs('נאפולי'), '', 'no route goes to Naples, so none is offered');
assert.strictEqual(slugs('סקוטלנד'), '', 'London is not Scotland');
assert.ok(pick('איטליה').length === 3 && pick('איטליה', 'יוון').length === 4, 'a short list');
assert.deepStrictEqual(readyRoutes([]), []);
assert.deepStrictEqual(readyRoutes([{ name: '' }, {}]), []);

for (const d of seo.DESTINATIONS.filter((x) => guideTrips.has(x.slug))) {
  const [r] = readyRoutes([{ name: d.dest, country: d.country }]);
  assert.strictEqual(r && r.slug, d.slug, `${d.slug}: its own name does not bring it`);
  assert.ok(r.days >= 3 && r.places.length && /^https:/.test(r.photo), `${d.slug}: ${JSON.stringify(r)}`);
}
console.log(`ready routes: every guide answers its own place, and only places its route goes through`);
