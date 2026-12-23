// Two people in one planning chat: `node tools/plan-state-check.js`.
//
// A turn keeps the planning state it read while the model thinks. Saved whole, the slower
// turn wrote the older state back over what the other person's turn, or the flights card,
// had saved meanwhile (2026-12-23). routes/plan.js mergeState writes only what the turn
// itself changed.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'check';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://check@127.0.0.1:1/check';
const assert = require('assert');
const { mergeState } = require('../routes/plan');

const was = { stage: 'days', facts: ['אוהבים ים'], areas: [{ area: 'רומא', from: 1, to: 4 }], autobuild: true };

// my turn learned a fact; theirs confirmed the flights and learned another
const mine = { ...was, facts: ['אוהבים ים', 'צמחוניים'] };
const theirs = { ...was, facts: ['אוהבים ים', 'עם תינוק'], flights: { legs: [], confirmed: true, items: [7] } };
let out = mergeState(was, mine, theirs);
assert.deepStrictEqual(out.facts, ['אוהבים ים', 'עם תינוק', 'צמחוניים'], 'both facts stay');
assert.deepStrictEqual(out.flights, theirs.flights, 'the other turn’s flights stay');

// what this turn changed wins, what it dropped is gone, the rest is as it is now
out = mergeState(was, { ...was, stage: 'done', facts: [], autobuild: undefined }, { ...was, areas: [{ area: 'נאפולי', from: 1, to: 4 }] });
assert.strictEqual(out.stage, 'done');
assert.deepStrictEqual(out.facts, []);
assert(!('autobuild' in out));
assert.strictEqual(out.areas[0].area, 'נאפולי');
console.log('plan state: a slow turn keeps what the other one saved');
process.exit(0);
