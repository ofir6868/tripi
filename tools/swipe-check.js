// The deck shown while a trip builds (lib/swipe-decks.js) and the way liked places join
// the route (public/js/build-swipe.js plan()), with no network. What it guards: every
// hand-picked place is real data (a place on the map, a known category, a line with no
// price or hour that goes stale), each destination is found by its names, and a liked
// place joins the day nearest it — never a day far from it, never twice.
process.env.DATABASE_URL = '';
const assert = require('assert');
const { DECKS, deckFor, _test: { card, countryCode } } = require('../lib/swipe-decks');
const { plan, drop } = require('../public/js/build-swipe.js');

let failed = 0;
function check(name, fn) {
  try { fn(); console.log(`  ✓ ${name}`); } catch (err) { failed++; console.log(`  ✗ ${name}\n    ${err.message}`); }
}
const CATS = new Set(['אטרקציה', 'אוכל', 'טבע', 'ים', 'תרבות', 'קניות', 'נוף', 'חיי לילה', 'היסטוריה', 'אמנות', 'עיר']);

check('every hand-picked place is whole', () => {
  for (const d of DECKS) {
    assert.ok(d.places.length >= 6, `${d.city}: only ${d.places.length} places`);
    const seen = new Set();
    for (const p of d.places) {
      assert.ok(p.t && p.en && p.line, `${d.city}: a place without a name or a line`);
      assert.ok(!seen.has(p.en), `${d.city}: ${p.en} twice`);
      seen.add(p.en);
      assert.ok(Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lon) && Math.abs(p.lon) <= 180, `${p.en}: no place on the map`);
      assert.ok(CATS.has(p.cat), `${p.en}: category ${p.cat}`);
      assert.ok(!/[₪$€£]|\d{1,2}:\d{2}|שעות פתיחה|מחיר/.test(p.line), `${p.en}: a line that goes stale (${p.line})`);
      if (p.photo) assert.ok(/^https:\/\/images\.pexels\.com\//.test(p.photo.url), `${p.en}: photo from elsewhere`);
    }
  }
});

check('a destination is found by any of its names, and no name opens two decks', () => {
  assert.strictEqual(deckFor('רומא').city, 'Rome');
  assert.strictEqual(deckFor('Rome').city, 'Rome');
  assert.strictEqual(deckFor('  פריז ').city, 'Paris');
  assert.strictEqual(deckFor('קזחסטן'), null);
  const names = new Map();
  for (const d of DECKS) for (const n of d.names) {
    const k = n.trim().toLowerCase();
    assert.ok(!names.has(k), `"${n}" opens both ${names.get(k)} and ${d.city}`);
    names.set(k, d.city);
  }
});

check('a card carries what the page and the route need', () => {
  const c = card({ t: 'הקולוסיאום', en: 'Colosseum', lat: 41.89, lon: 12.49, cat: 'היסטוריה', line: 'x', photo: { url: 'https://a/b.jpg', large: 'https://a/c.jpg', credit: 'Wikimedia Commons' } }, 'Rome');
  assert.deepStrictEqual(c, { t: 'הקולוסיאום', q: 'Colosseum, Rome', lat: 41.89, lon: 12.49, cat: 'היסטוריה', line: 'x', img: 'https://a/c.jpg', credit: 'Wikimedia Commons' });
});

// a Rome route: day 1 in the centre, day 2 at the Vatican
const ITEMS = [
  { day_number: 1, title: 'הקולוסיאום', lat: 41.8902, lon: 12.4922 },
  { day_number: 1, title: 'ארוחת צהריים', lat: 41.8950, lon: 12.4870 },
  { day_number: 2, title: 'מוזיאוני הוותיקן', lat: 41.9065, lon: 12.4536 },
];
const L = (t, lat, lon) => ({ t, q: `${t}, Rome`, lat, lon, cat: 'אטרקציה', line: 'שורה' });

check('a liked place joins the day whose stops are nearest it', () => {
  const out = plan([L('בזיליקת פטרוס הקדוש', 41.9022, 12.4539), L('מזרקת טרווי', 41.9009, 12.4833)], ITEMS, 2);
  assert.deepStrictEqual(out.map((a) => [a.title, a.day_number]), [['בזיליקת פטרוס הקדוש', 2], ['מזרקת טרווי', 1]]);
  assert.strictEqual(out[0].place_query, 'בזיליקת פטרוס הקדוש, Rome');
});

check('a place the route already has, or one far from every stop, stays out', () => {
  const out = plan([
    L('הקולוסיאום', 41.8903, 12.4923),            // already day 1 (same spot)
    L('קולוסיאום אחר', 41.8901, 12.4921),          // 20 m from a stop: the same place by another name
    L('פומפיי', 40.7489, 14.4848),                 // 200 km away: a day trip this route doesn't make
    L('מזרקת טרווי', 41.9009, 12.4833),
    L('מזרקת טרווי', 41.9009, 12.4833),            // liked twice
  ], ITEMS, 2);
  assert.deepStrictEqual(out.map((a) => a.title), ['מזרקת טרווי']);
});

check('at most five join, and nothing joins a route with no placed stops', () => {
  const many = Array.from({ length: 9 }, (_, i) => L(`מקום ${i}`, 41.895 + i * 0.004, 12.48));
  assert.strictEqual(plan(many, ITEMS, 2).length, 5);
  assert.deepStrictEqual(plan(many, [{ day_number: 1, title: 'x' }], 2), []);
});

check('the deck names each of its functions once (a shadowed name put the ready button up mid-build)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'public', 'js', 'build-swipe.js'), 'utf8');
  const names = [...src.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]);
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepStrictEqual(twice, [], 'named twice: ' + twice.join(', '));
  // the button is put up by the build's end alone, never by a call with an argument
  assert.ok(!/[^.\w]ready\([^)]/.test(src), 'ready() called with an argument');
});

check('a place marked ✕ leaves the route, but never a meal, a ♥, or a day down to its last stops', () => {
  const day = [
    { day_number: 1, title: 'הפנתיאון', category: 'היסטוריה', lat: 41.8986, lon: 12.4769 },
    { day_number: 1, title: 'שיטוט בטרסטוורה', category: 'עיר', lat: 41.8897, lon: 12.4700 },
    { day_number: 1, title: 'ארוחת ערב בטרסטוורה', category: 'אוכל', lat: 41.8890, lon: 12.4695 },
    { day_number: 1, title: 'פיאצה נבונה', category: 'עיר', lat: 41.8992, lon: 12.4731 },
    { day_number: 2, title: 'הקולוסיאום', category: 'היסטוריה', lat: 41.8902, lon: 12.4922 },
    { day_number: 2, title: 'הפורום', category: 'היסטוריה', lat: 41.8925, lon: 12.4853 },
  ];
  const out = drop([L('טרסטוורה', 41.8894, 12.4698)], day);
  assert.deepStrictEqual(out.map((it) => it.title), ['שיטוט בטרסטוורה']);
  // a ♥ on the same place wins over the ✕
  assert.deepStrictEqual(drop([L('טרסטוורה', 41.8894, 12.4698)], day, [L('טרסטוורה', 0, 0)]), []);
  // day 2 has two stops: nothing leaves it
  assert.deepStrictEqual(drop([L('הקולוסיאום', 41.8902, 12.4922)], day), []);
});

check('a whole-country destination gets the country deck, a city does not', () => {
  assert.strictEqual(countryCode({ name: 'בוליביה', country: 'בוליביה', lat: -17, lon: -65 }), 'BO');
  assert.strictEqual(countryCode({ name: "צ'ילה" }), 'CL');
  assert.strictEqual(countryCode({ name: 'לה פס', country: 'בוליביה', lat: -16.5, lon: -68.1 }), null);
  assert.strictEqual(countryCode({ name: 'גאורגיה', country: 'ארצות הברית' }), null);
});

if (failed) { console.log(`\n${failed} swipe check(s) failed`); process.exit(1); }
console.log('swipe deck: all checks passed');
