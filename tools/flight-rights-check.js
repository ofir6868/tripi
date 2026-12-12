// public/js/flight-rights.js: which law a flight falls under, the amount for its distance,
// and that nothing shows before the flight's day or on a flight no law covers.
const assert = require('assert');
const F = require('../public/js/flight-rights.js');

const r = (a, b) => F.rightsFor(a, b);
// Israel, both directions; EU only "if European airline" into Europe
assert.deepStrictEqual(r('TLV', 'FCO').eu, { amount: 400, when: 'eu-airline' });
assert.strictEqual(r('TLV', 'FCO').il, 2450);
assert.strictEqual(r('FCO', 'TLV').eu.when, 'always');
assert.strictEqual(r('TLV', 'BKK').il, 3670);
assert.strictEqual(r('TLV', 'BKK').eu, null);
assert.strictEqual(r('TLV', 'ATH').il, 1530);
// inside Europe, short and long
assert.strictEqual(r('CDG', 'FCO').eu.amount, 250);
assert.strictEqual(r('CDG', 'FCO').il, null);
// Britain
assert.strictEqual(r('LHR', 'TLV').uk.amount, 520);
// no law: nothing at all
assert.strictEqual(r('BKK', 'HAN'), null);
assert.strictEqual(r('XXX', 'TLV'), null);
// the day gate
assert.strictEqual(F.dayHasCome('2026-12-10', 3, new Date(2026, 11, 12, 9)), true);
assert.strictEqual(F.dayHasCome('2026-12-10', 4, new Date(2026, 11, 12, 23)), false);
assert.strictEqual(F.dayHasCome(null, 1), false);
// segments follow the card's order: from → stops → to, leg by leg
const segs = F.segments({ legs: [
  { from: { code: 'TLV' }, stops: [{ code: 'ATH' }], to: { code: 'FCO' } },
  { from: { code: 'FCO' }, stops: [], to: { code: 'TLV' } },
] });
assert.deepStrictEqual(segs.map((s) => `${s.from.code}-${s.to.code}`), ['TLV-ATH', 'ATH-FCO', 'FCO-TLV']);
// AirHelp only where it can claim (EU/UK), never on an Israel-only flight
assert.ok(F.html(r('FCO', 'TLV')).includes('AirHelp'));
assert.ok(!F.html(r('TLV', 'BKK')).includes('AirHelp'));
assert.ok(!F.html(r('TLV', 'BKK'), 'en').includes('AirHelp'));
console.log('flight rights: laws, amounts, the day gate and the AirHelp rule hold');
