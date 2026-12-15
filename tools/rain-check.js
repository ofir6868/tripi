// "צפוי גשם · להחליף עם יום N" (public/js/trip-rain.js) and צפי's forecast block
// (lib/trip-forecast.js): which day gets a line, which day it offers, and that a dry,
// undated or read-only trip gets nothing.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const src = fs.readFileSync(path.join(__dirname, '../public/js/trip-rain.js'), 'utf8');
const sandbox = { TRIPMAKER: { isoDate: (d) => d.toISOString().slice(0, 10) }, document: { addEventListener() {} } };
vm.createContext(sandbox);
vm.runInContext(`${src}\nthis.TripRain = TripRain;`, sandbox);
const { TripRain } = sandbox;

const start = new Date('2026-12-20T00:00:00Z');
const dayDate = (n) => new Date(start.getTime() + (n - 1) * 86400000);
const iso = (n) => dayDate(n).toISOString().slice(0, 10);
const RAIN = { code: 63, max: 12, min: 8, rain: 80 };
const DRY = { code: 1, max: 15, min: 9, rain: 5 };
function ctx({ weather, items, canEdit = true, start_date = '2026-12-20', days = 4 }) {
  return {
    trip: { start_date, days, share_code: 'x' }, canEdit, dayDate,
    weather: () => Object.fromEntries(Object.entries(weather).map(([n, w]) => [iso(+n), w])),
    state: { items }, defaultArea: () => 'רומא', arrangeCommit: async () => {},
  };
}
const park = (id, day) => ({ id, day_number: day, category: 'טבע', title: 'פארק בורגזה', time_label: '10:00' });
const museum = (id, day) => ({ id, day_number: day, category: 'תרבות', title: 'מוזיאון', time_label: '11:00' });
const flight = (id, day) => ({ id, day_number: day, category: 'נסיעה', title: 'טיסה', time_label: '08:00' });

const fountain = (id, day) => ({ id, day_number: day, category: 'אטרקציה', title: 'מזרקת טרווי', time_label: '10:00' });
let c = ctx({ weather: { 1: DRY, 2: RAIN, 3: DRY, 4: DRY }, items: [park(1, 2), museum(4, 2), museum(2, 3), fountain(3, 4)] });
let p = TripRain.plan(c, 2);
assert.strictEqual(p.kind, 'move', 'a wet day with a park moves it');
assert.strictEqual(p.to, 1, 'to the nearest dry day, the lighter of two as near (day 1 is empty)');
assert.deepStrictEqual([...p.ids], [1], 'only the outside stop moves, the museum stays');
assert.match(TripRain.lineHtml(c, 2), /להעביר את פארק בורגזה ליום 1/);
assert.strictEqual(TripRain.plan(c, 3), null, 'a dry day: nothing');
assert.ok(TripRain.outdoor(fountain(9, 1)), 'a fountain is outside');
assert.ok(!TripRain.outdoor({ id: 9, day_number: 1, category: 'אוכל', title: 'מסעדה בכיכר' }), 'a meal is not');

// a full dry day doesn't take more; the next one with room does
const many = (day, n, from) => Array.from({ length: n }, (_, i) => museum(from + i, day));
const busy1 = many(1, 6, 40); // day 1 full too
c = ctx({ weather: { 1: DRY, 2: RAIN, 3: DRY, 4: DRY }, items: [park(1, 2), ...busy1, ...many(3, 6, 10), ...many(4, 2, 20)] });
assert.strictEqual(TripRain.plan(c, 2).to, 4, 'day 3 is full, day 4 has room');

c = ctx({ weather: { 1: DRY, 2: RAIN, 3: DRY }, items: [park(1, 2), park(2, 2)], days: 3 });
assert.match(TripRain.lineHtml(c, 2), /להעביר 2 תחנות בחוץ ליום/);

c = ctx({ weather: { 1: DRY, 2: RAIN }, items: [park(1, 2), flight(2, 1)], days: 2 });
assert.strictEqual(TripRain.plan(c, 2).kind, 'indoor', 'no dry day without travel → a covered alternative');

c = ctx({ weather: { 1: DRY, 2: RAIN }, items: [museum(1, 2)], days: 2 });
assert.strictEqual(TripRain.plan(c, 2), null, 'rain over a museum day: nothing to say');

c = ctx({ weather: { 1: DRY, 2: { ...RAIN, est: true } }, items: [park(1, 2)], days: 2 });
assert.strictEqual(TripRain.plan(c, 2), null, 'historical averages are not a forecast');

c = ctx({ weather: { 1: DRY, 2: { ...RAIN, rain: 30 } }, items: [park(1, 2)], days: 2 });
assert.strictEqual(TripRain.plan(c, 2), null, 'a 30% shower is not a wet day');

c = ctx({ weather: { 1: DRY, 2: RAIN }, items: [park(1, 2)], days: 2, canEdit: false });
assert.strictEqual(TripRain.plan(c, 2), null, 'a viewer gets no line');

c = ctx({ weather: { 1: DRY, 2: RAIN }, items: [park(1, 2)], days: 2, start_date: null });
assert.strictEqual(TripRain.plan(c, 2), null, 'an undated trip gets no line');

// the server's block for צפי
const tf = require('../lib/trip-forecast');
const block = tf._test.blockOf({ days: 2 }, [
  { day: 1, area: 'רומא', f: { code: 1, desc: 'בהיר', max: 15, min: 9, rain_pct: 5 } },
  { day: 2, area: 'רומא', f: { code: 63, desc: 'גשם', max: 12, min: 8, rain_pct: 80 } },
]);
assert.match(block, /יום 2: גשם, 12°\/8°, סיכוי לגשם 80% ← יום גשום/);
assert.doesNotMatch(block.split('\n').find((l) => l.startsWith('- יום 1')), /גשום/);
assert.strictEqual(tf._test.blockOf({}, []), '', 'no forecast days → no block');
assert.strictEqual(tf.isWet({ desc: 'ממטרים', rain_pct: null }), true, 'an old cached row without a code still reads');

// the undo line names what moved
(async () => {
  const c2 = ctx({ weather: { 1: DRY, 2: RAIN, 3: DRY }, items: [park(1, 2), museum(2, 2)], days: 3 });
  c2.arrangeCommit = async (layout) => { for (const { day, ids } of layout) for (const id of ids) c2.state.items.find((x) => x.id === id).day_number = day; };
  let clicked = null;
  sandbox.document.addEventListener = (t, fn) => { clicked = fn; };
  TripRain.bind(c2);
  const line = TripRain.lineHtml(c2, 2);
  const to = +line.match(/data-to="(\d+)"/)[1];
  const btn = { disabled: false, dataset: { rain: 'move', to: String(to) }, isConnected: true, closest: (q) => (q === '.rain-act' ? btn : { dataset: { day: '2' } }) };
  await clicked({ target: btn, preventDefault() {}, stopPropagation() {} });
  assert.match(TripRain.lineHtml(c2, 2), /פארק בורגזה הועבר ליום \d/);
  console.log('rain: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
