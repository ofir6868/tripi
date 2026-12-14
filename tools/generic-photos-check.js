// lib/generic-photos.js with no network: which stops get a picture of their activity, and
// which keep their emoji. A stock picture on a named sight would stand in for the sight.
process.env.DATABASE_URL = '';
const assert = require('assert');
const { kindOf, _test: { KINDS, mealByHour } } = require('../lib/generic-photos');

let failed = 0;
function check(name, fn) {
  try { fn(); console.log(`  ✓ ${name}`); } catch (err) { failed++; console.log(`  ✗ ${name}\n    ${err.message}`); }
}

check('an activity gets the picture of what it is', () => {
  const cases = {
    'רכיבה לאורך הטיילת': 'cycling', 'סיבוב אופניים בפארק': 'cycling', 'שייט בשקיעה על הבוספורוס': 'boat',
    'ארוחת ערב בטרסטוורה': 'dinner', 'ארוחת בוקר בבית קפה': 'breakfast', 'שוק לילה': 'streetfood',
    'בטן גב בחוף': 'beach', 'בר קוקטיילים על הגג': 'nightlife', 'שיטוט בסמטאות': 'walk',
    'פיקניק בפארק': 'park', 'שנורקלינג בשונית': 'snorkel', 'קיאקים במפרץ': 'kayak', 'מסלול הליכה ביער': 'hike',
    'פיצה בסגנון רומאי': 'pizza', 'גלידה בטרסטוורה': 'gelato',
  };
  for (const [t, k] of Object.entries(cases)) assert.strictEqual(kindOf({ title: t }), k, t);
});

check('a named sight, a hotel or a plain place keeps its emoji', () => {
  for (const t of ['סיור במוזיאון הלובר', 'הקתדרלה של סביליה', 'רכיבה על גמלים במדבר', 'זמן חופשי במלון', 'ברצלונה', 'מגדל אייפל']) {
    assert.strictEqual(kindOf({ title: t, category: 'אטרקציה' }), null, t);
  }
  assert.strictEqual(kindOf({ title: 'כנסיית סנטה מריה', category: 'ים' }), null);
});

check('a meal with no words of its own goes by the hour', () => {
  assert.strictEqual(mealByHour('08:30'), 'breakfast');
  assert.strictEqual(mealByHour('13:15'), 'lunch');
  assert.strictEqual(mealByHour('20:00'), 'dinner');
  assert.strictEqual(kindOf({ title: 'אצל ג׳ובאני', category: 'אוכל', time: '12:30' }), 'lunch');
  assert.strictEqual(kindOf({ title: 'חוף הים', category: 'ים' }), 'beach');
});

check('no photo stands for two kinds', () => {
  const seen = new Map();
  for (const [k, , ids] of KINDS) for (const id of ids) {
    assert.ok(Number.isInteger(id) && id > 0, `${k}: ${id}`);
    assert.ok(!seen.has(id), `${id} is both ${seen.get(id)} and ${k}`);
    seen.set(id, k);
  }
});

// every stop gets a picture: seven lunches over a week, a sight with no photo of its own
(async () => {
  global.fetch = async () => ({ ok: true }); // every Pexels id answers as .jpeg
  const { genericPhotos } = require('../lib/generic-photos');
  const week = Array.from({ length: 7 }, (_, d) => ({ id: d + 1, title: 'ארוחת צהריים', category: 'אוכל', time: '13:00', day: d + 1 }));
  const city = [{ url: 'rome1.jpg', large: 'rome1L.jpg' }, { url: 'rome2.jpg', large: 'rome2L.jpg' }];
  const out = await genericPhotos([...week,
    { id: 20, title: 'ארוחת צהריים', category: 'אוכל', time: '12:00', day: 1 },
    { id: 21, title: 'בזיליקת סנטה מריה', category: 'היסטוריה', day: 1 },
    { id: 22, title: 'קפלה קטנה', category: 'היסטוריה', day: 1 },
  ], { city });
  for (let id = 1; id <= 7; id++) assert.ok(out[id] && out[id].generic, `lunch on day ${id}`);
  assert.notStrictEqual(out[1].url, out[20].url, 'two lunches on one day');
  assert.strictEqual(out[21].url, 'rome1.jpg');
  assert.ok(out[22] && out[22].url !== 'rome1.jpg', 'second sight of the day');
  // no destination photo: a named place keeps its emoji (a stock European street stood in
  // for a theme park in Incheon), an activity still gets its activity picture
  const none = await genericPhotos([{ id: 1, title: 'אקסטרים בפארק וולמי', category: 'אטרקציה', day: 1 },
    { id: 2, title: 'רכיבה לאורך הטיילת', category: 'טבע', day: 1 }]);
  assert.ok(!none[1], 'a named place with no destination photo: no stock scene');
  assert.ok(none[2] && none[2].generic, 'an activity: its picture');
  console.log('  ✓ every stop gets a picture, none twice in a day');
})().catch((err) => { failed++; console.log(`  ✗ every stop gets a picture\n    ${err.message}`); }).finally(() => {
  if (failed) { console.log(`\n${failed} generic photo check(s) failed`); process.exit(1); }
  console.log('generic photos: all checks passed');
});
