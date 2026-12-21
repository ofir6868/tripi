// The trip chat around a flight (lib/leg-conflicts.js, lib/plan-actions.js leg_set):
// what a flight leaves no room for, and a flight proposal surviving the trip back from
// the browser on אישור. No network, no key, no database. Exits 1 on a wrong answer.
const assert = require('assert');
const L = require('../lib/leg-conflicts');
const actions = require('../lib/plan-actions');

let n = 0;
const ok = (name, fn) => { fn(); n++; console.log(`  ✓ ${name}`); };

const day7 = [
  { id: 1, day_number: 7, time_label: '09:30', title: 'שוק', category: 'אוכל' },
  { id: 2, day_number: 7, time_label: '11:00', title: 'אקרופוליס', category: 'אטרקציה' },
  { id: 3, day_number: 7, time_label: '06:00', title: 'קפה', category: 'אוכל' },
  { id: 4, day_number: 6, time_label: '10:00', title: 'מוזיאון', category: 'תרבות' },
  { id: 5, day_number: 7, time_label: null, title: 'מזכרות', category: 'קניות' },
];
const home = { kind: 'leg_set', id: null, day_number: 7, title: 'טיסה הביתה', ticket: null,
  transit: { mode: 'flight', from: { code: 'ATH', name: 'אתונה' }, to: { code: 'TLV', name: 'תל אביב' }, dep: '09:50', arr: '11:55' } };

ok('a flight home leaves no room from check-in on (Dec 21: stops from 09:30 stayed)', () => {
  const c = L.newConflicts(day7, [], [home], 7);
  assert.deepStrictEqual(c.flatMap((x) => x.stops.map((s) => s.id)).sort(), [1, 2]);
});
ok('moving the clashing stops clears it', () => {
  const ops = [{ action: 'update', id: 1, time_label: '06:15' }, { action: 'delete', id: 2 }];
  assert.strictEqual(L.newConflicts(day7, ops, [home], 7).length, 0);
});
ok('a flight out from home clashes only with what comes before landing', () => {
  const items = [
    { id: 9, day_number: 1, time_label: '06:00', title: 'טיסה', category: 'נסיעה', transit: { from: { code: 'TLV' }, to: { code: 'ATH' }, dep: '06:00', arr: '09:00' } },
    { id: 10, day_number: 1, time_label: '09:30', title: 'א', category: 'אוכל' },
    { id: 11, day_number: 1, time_label: '12:00', title: 'ב', category: 'אוכל' },
  ];
  assert.deepStrictEqual(L.findConflicts(items, 5)[0].stops.map((s) => s.id), [10]);
});
ok('a clash the trip already had is not blamed on a new proposal', () => {
  const items = [...day7, { id: 8, day_number: 7, time_label: '09:50', title: 'טיסה', category: 'נסיעה', transit: home.transit }];
  assert.strictEqual(L.newConflicts(items, [], [], 7).length, 0);
  assert.ok(L.promptBlock(items, 7).includes('#1 09:30 שוק'));
});
ok('a flight proposal survives the round trip through the browser (Dec 21: "אין שינויים לבצע")', () => {
  const raw = [{ kind: 'leg_set', leg: { id: null, day_number: 7, title: 'טיסה', mode: 'flight', from_code: 'ATH', to_code: 'TLV', from_name: null, to_name: null, dep: '09:50', arr: null, carrier: null, number: null, booking: null, seat: null, ticket: null } }];
  const once = actions.cleanActions(raw, { days: 7 }, []);
  assert.strictEqual(once.length, 1);
  assert.deepStrictEqual(actions.cleanActions(JSON.parse(JSON.stringify(once)), { days: 7 }, []), once);
});

console.log(`leg-conflicts: ${n} checks pass`);
