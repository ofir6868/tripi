// lib/trip-days.js with no database: which day a country gains or gives up, and where
// everything behind it goes.
//   node tools/trip-days-check.js
const assert = require('assert');
const D = require('../lib/trip-days');

const T = 'נסיעה';
let id = 0;
const at = { bkk: ['Bangkok, Thailand', 13.75, 100.5, 'תאילנד'], cnx: ['Chiang Mai, Thailand', 18.79, 98.98, 'תאילנד'], lpq: ['Luang Prabang, Laos', 19.89, 102.13, 'לאוס'], vte: ['Vientiane, Laos', 17.97, 102.62, 'לאוס'], han: ['Hanoi, Vietnam', 21.03, 105.85, 'וייטנאם'] };
const stop = (day, k, time = '10:00') => ({ id: ++id, day_number: day, time_label: time, title: `${k} ${id}`, category: 'תרבות', area: at[k][3], place_query: `Place ${id}, ${at[k][0]}`, lat: at[k][1], lon: at[k][2] });
const ride = (day, area, time = '07:00') => ({ id: ++id, day_number: day, time_label: time, title: 'טיסה', category: T, area });
const trip = (days) => ({ days, start_date: '2027-02-01', destinations: ['תאילנד', 'לאוס', 'וייטנאם'].map((name) => ({ name, country: name })) });
const spans = (t, items) => D.stays(t, items).map((s) => `${s.from}-${s.to}`).join(' ');

// Thailand 1-4 (day 4 free), Laos 5-7 (5 crosses; two towns), Vietnam 8-9 (8 crosses, 9 flies home)
const items = [stop(1, 'bkk'), stop(1, 'bkk', '15:00'), stop(2, 'bkk'), stop(3, 'cnx'),
  ride(5, 'לאוס'), stop(5, 'lpq'), stop(6, 'lpq'), stop(6, 'lpq', '14:00'), stop(7, 'vte'),
  ride(8, 'וייטנאם'), stop(8, 'han'), stop(9, 'han', '09:00'), ride(9, 'וייטנאם', '18:00')];
const hotels = [{ id: 1, night_start: 5, night_end: 6 }, { id: 2, night_start: 7, night_end: 7 }, { id: 3, night_start: 8, night_end: 8 }];
const t = trip(9);
const run = (from, want) => D.plan({ trip: t, items, hotels }, from, want);
const kept = (p) => assert.deepStrictEqual(p.items.map((i) => i.id).sort(), items.map((i) => i.id).sort(), 'a stop was lost');
const day = (p, i) => p.items.find((x) => x.id === items[i].id).day_number;
const night = (p, h) => { const x = p.hotels.find((y) => y.id === h); return `${x.night_start}-${x.night_end}`; };
assert.strictEqual(spans(t, items), '1-4 5-7 8-9');

// longer: a free day at the country's end, and what follows moves with its dates
let p = run(5, 4); kept(p);
assert.strictEqual(p.days, 10); assert.strictEqual(p.day, 8);
assert.strictEqual(spans({ ...t, days: 10 }, p.items), '1-4 5-8 9-10');
assert.deepStrictEqual([day(p, 8), day(p, 10), day(p, 12)], [7, 9, 10]);
assert.deepStrictEqual([night(p, 1), night(p, 2), night(p, 3)], ['5-6', '7-7', '9-9']);
// the last country gets it before the flight home
p = run(8, 3); kept(p);
assert.strictEqual(p.day, 9); assert.strictEqual(day(p, 12), 10); assert.strictEqual(night(p, 3), '8-8');
// a free day goes first, and nothing moves onto another day
p = run(1, 3); kept(p);
assert.strictEqual(p.folded.length, 0); assert.strictEqual(day(p, 3), 3); assert.strictEqual(day(p, 5), 4); assert.strictEqual(night(p, 1), '4-5');
// no free day: one is folded into its neighbour in the same town, never the day that crosses
p = run(5, 2); kept(p);
assert.deepStrictEqual(p.order, [1, 2, 3, 4, 5, 7, 8, 9]);
assert.deepStrictEqual([p.folded.length, day(p, 6), day(p, 7), day(p, 8)], [2, 5, 5, 6]);
assert.deepStrictEqual([night(p, 1), night(p, 2)], ['5-5', '6-6']);
// down to one: the day it arrives on holds them all, and that is the floor
p = run(5, 1); kept(p);
assert.deepStrictEqual([night(p, 1), night(p, 2), night(p, 3)], ['5-5', '5-5', '6-6']);
assert.strictEqual(spans({ ...t, days: p.days }, p.items), '1-4 5-5 6-7');
assert.deepStrictEqual(D.plan({ trip: { ...t, days: p.days }, items: p.items, hotels: p.hotels }, 5, 0), null);
assert.ok(p.hotels.every((h) => h.night_start >= 1 && h.night_end >= h.night_start && h.night_end <= p.days - 1), JSON.stringify(p.hotels));
// a few at once, both ways, come back to the same plan
p = run(1, 7);
const q = D.plan({ trip: { ...t, days: p.days }, items: p.items, hotels: p.hotels }, 1, 4);
assert.deepStrictEqual(q.items.map((i) => i.day_number), items.map((i) => i.day_number));
assert.deepStrictEqual(q.hotels, hotels);
// names and legs follow
p = run(5, 2);
assert.deepStrictEqual(D.moveNames({ 2: 'א', 6: 'מפלים', 7: 'בירה' }, p.order, p.goes), { 2: 'א', 5: 'מפלים', 6: 'בירה' });
assert.deepStrictEqual(D.moveAreas([{ area: 'א', from: 1, to: 4 }, { area: 'ב', from: 5, to: 9 }], run(1, 5).order), [{ area: 'א', from: 1, to: 5 }, { area: 'ב', from: 6, to: 10 }]);

console.log('trip-days: a country gains a free day at its end, gives up a free one first, and no stop is lost');
