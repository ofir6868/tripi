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

if (failed) { console.log(`\n${failed} generic photo check(s) failed`); process.exit(1); }
console.log('generic photos: all checks passed');
