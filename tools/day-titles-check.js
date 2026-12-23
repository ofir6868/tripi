// public/js/day-titles.js with no network: what each day is called, and that two days in a
// row are called different things whenever one of them has another stop to be named by.
const assert = require('assert');
const D = require('../public/js/day-titles.js');

let id = 0;
const S = (day, title, category = 'אטרקציה', o = {}) => ({ id: ++id, day_number: day, title, category, ...o });
const names = (trip, items) => { const a = D.all(trip, items); return Object.keys(a).map((d) => a[d].text); };

// the trip it was seen on: the later day has only the beach, so the earlier one gives way
{
  const items = [S(1, 'גשר יפני וסמטאות העיר העתיקה', 'היסטוריה'), S(1, 'טעימה מהשוק המרכזי', 'אוכל'), S(1, 'אחר צהריים רגוע בחוף אן באנג', 'ים'),
    S(2, 'בוקר רגוע באן באנג', 'ים'), S(2, 'ארוחת חוף בדֶק האוס', 'אוכל')];
  const trip = { days: 2, day_names: { 1: { t: 'אן באנג', a: items[2].id }, 2: { t: 'אן באנג', a: items[3].id } } };
  const a = D.all(trip, items);
  assert.strictEqual(a[2].text, 'אן באנג');
  assert.ok(!D.same(a[1].text, a[2].text) && /גשר יפני/.test(a[1].text), a[1].text);
  assert.strictEqual(a[1].a, items[0].id, 'the picture follows the name');
  assert.strictEqual(a[1].src, 'auto', 'and the page does not ask for a name again');
}
// the same sights on both days: the later one takes its second
{
  const items = [1, 2, 3].flatMap((d) => [S(d, 'וואט פו'), S(d, 'שוק צ׳אטוצ׳אק', 'תרבות')]);
  assert.deepStrictEqual(names({ days: 3 }, items), ['וואט פו', 'שוק צ׳אטוצ׳אק', 'וואט פו']);
}
// a typed name stays, whichever of the two days it is on
{
  const items = [S(1, 'בלם'), S(1, 'אלפמה', 'עיר'), S(2, 'בלם'), S(2, 'סינטרה', 'טבע')];
  assert.deepStrictEqual(names({ days: 2, day_titles: { 1: 'בלם' } }, items), ['בלם', 'סינטרה']);
  assert.deepStrictEqual(names({ days: 2, day_titles: { 2: 'בלם' } }, items), ['אלפמה', 'בלם']);
  assert.deepStrictEqual(names({ days: 2, day_titles: { 1: 'בלם', 2: 'בלם' } }, items), ['בלם', 'בלם']);
}
// one name inside the other is the same name; days apart may share; one place only, it stays
{
  assert.ok(D.same('אן באנג', 'חוף אן באנג') && !D.same('רומא', 'רומאנו') && !D.same('', ''));
  assert.deepStrictEqual(names({ days: 3 }, [S(1, 'בלם'), S(2, 'סינטרה'), S(3, 'בלם')]), ['בלם', 'סינטרה', 'בלם']);
  assert.deepStrictEqual(names({ days: 2 }, [S(1, 'קוסמוי', 'ים'), S(2, 'קוסמוי', 'ים'), S(2, 'ארוחת ערב בנמל', 'אוכל')]), ['קוסמוי', 'קוסמוי']);
}
// days with nothing to be named by are left as they were
{
  const items = [S(1, 'נסיעה', 'נסיעה', { transit: { to: { city: 'רומא' } } }), S(3, 'טיסה', 'נסיעה')];
  assert.deepStrictEqual(names({ days: 3 }, items), ['הגעה לרומא', '', 'חזרה הביתה']);
}
// asked day by day, a moved stop is seen at once
{
  const trip = { id: 7, days: 2 }, items = [S(1, 'בלם'), S(2, 'סינטרה')];
  assert.strictEqual(D.of(trip, items, 2).text, 'סינטרה');
  items[1].day_number = 1; items[0].day_number = 2;
  assert.strictEqual(D.of(trip, items, 2).text, 'בלם');
}
console.log('day-titles: days in a row are named apart, typed names stay');
