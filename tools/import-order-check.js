// A pasted plan keeps its order inside the day: `node tools/import-order-check.js`.
//
// The day is shown by its hours and a stop with none goes last, so "landing, train,
// evening: Omoide Yokocho" was shown evening first (Dec 27 2026). routes/ai-import.js
// keepOrder gives a stop written before one with an hour an hour of its own.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'check';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://check@127.0.0.1:1/check';
const assert = require('assert');
const { keepOrder } = require('../routes/ai-import');

const S = (day, ...hours) => hours.map((h, i) => ({ action: 'add', day_number: day, title: `${day}.${i}`, time_label: h }));
const times = (ops) => keepOrder(ops).map((o) => o.time_label);

assert.deepStrictEqual(times(S(1, null, null, '19:00')), ['17:00', '18:00', '19:00'], 'the landing and the train come before the evening');
assert.deepStrictEqual(times(S(1, '09:00', null, '10:00')), ['09:00', '09:30', '10:00'], 'between two hours: between them');
assert.deepStrictEqual(times(S(1, null, null)), [null, null], 'a day with no hours stays without');
assert.deepStrictEqual(times(S(1, '09:00', null)), ['09:00', null], 'nothing below it: no hour is made up');
assert.deepStrictEqual(times(S(1, '19:00', null, '09:00')), ['19:00', null, '09:00'], 'hours that run backwards are left as written');
assert.deepStrictEqual(times([...S(1, null), ...S(2, '09:00')]), [null, '09:00'], 'one day does not lend its hours to another');
assert.deepStrictEqual(times([...S(2, '08:00'), ...S(1, null), ...S(2, null, '10:00')]), ['08:00', null, '09:00', '10:00']);
console.log('import order: a pasted day keeps its order');
process.exit(0);
