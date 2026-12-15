// The checklist's answers arriving out of order (public/js/checklist-sync.js). Dec 15 2026
// the owner ticked two of the headline items in a row and one came back as if never
// ticked: the first tick's answer — the list before the second tick — reached the page
// after the second's. Here a fake server answers on command, in any order, and the list
// on screen must always be what was done, never an older list.
const assert = require('assert');
const ChecklistSync = require('../public/js/checklist-sync.js');

let failed = 0;
async function check(name, fn) {
  try { await fn(); console.log(`  ✓ ${name}`); } catch (err) { failed++; console.log(`  ✗ ${name}\n    ${err.message}`); }
}
const tick = () => new Promise((r) => setImmediate(r));
async function settle() { for (let i = 0; i < 20; i++) await tick(); }

// a server whose answers wait until the test lets them go
function fakeServer(items) {
  const db = { items: items.map((it) => ({ ...it })) };
  const snap = () => ({ meta: { status: 'ready' }, items: db.items.map((it) => ({ ...it })) });
  const held = [];
  // a request runs its change at once (the server got it) and holds its answer
  const req = (change) => () => new Promise((resolve, reject) => {
    if (change === 'fail') { held.push({ go: () => reject(new Error('השינוי לא נשמר')) }); return; }
    if (change) change(db);
    const answer = snap(); // the list as it stood when this request was answered
    held.push({ go: () => resolve(answer) });
  });
  // a request answered from the list as it stands later (a read that is slow on the server)
  const lateRead = () => () => new Promise((resolve) => held.push({ go: () => resolve(snap()) }));
  return { db, snap, req, lateRead, held };
}
const doneIds = (d) => d.items.filter((it) => it.done).map((it) => it.id).sort();

const ITEMS = [
  { id: 1, key: 'esim', scope: 'personal', done: false },
  { id: 2, key: 'insurance', scope: 'personal', done: false },
  { id: 3, key: 'top', scope: 'personal', done: false },
  { id: 4, key: null, scope: 'shared', done: false },
];

(async () => {
  await check('two ticks whose answers arrive in reverse order: both stay ticked', async () => {
    const srv = fakeServer(ITEMS);
    let shown = null;
    const s = ChecklistSync.create({ apply: (d) => { shown = d; }, refetch: srv.req() });
    s.seed(srv.snap());
    const setDone = (id) => (db) => { db.items.find((it) => it.id === id).done = true; };
    const a = s.write(srv.req(setDone(1)), ChecklistSync.setDone([1], true, { id: 9, name: 'אני' }));
    const b = s.write(srv.req(setDone(2)), ChecklistSync.setDone([2], true, { id: 9, name: 'אני' }));
    assert.deepStrictEqual(doneIds(shown), [1, 2], 'both ticks show at once');
    await settle();
    // writes go one at a time: the second has not left while the first is out
    assert.strictEqual(srv.held.length, 1, 'the second tick waited for the first');
    srv.held.shift().go();
    await a;
    assert.deepStrictEqual(doneIds(shown), [1, 2], 'the first answer (only item 1 done) did not untick item 2');
    await settle();
    srv.held.shift().go();
    await b;
    assert.deepStrictEqual(doneIds(shown), [1, 2]);
    assert.deepStrictEqual(doneIds(srv.snap()), [1, 2], 'and the server has both');
  });

  await check('a poll that left before a tick and answers after it does not undo the tick', async () => {
    const srv = fakeServer(ITEMS);
    let shown = null;
    const s = ChecklistSync.create({ apply: (d) => { shown = d; }, refetch: srv.lateRead() });
    s.seed(srv.snap());
    const poll = s.read(srv.req()); // answers with the list before the tick
    const w = s.write(srv.req((db) => { db.items[0].done = true; }), ChecklistSync.setDone([1], true, { id: 9 }));
    await settle();
    srv.held[1].go(); // the tick answers first
    await w;
    srv.held[0].go(); // then the old poll
    await poll;
    assert.deepStrictEqual(doneIds(shown), [1], 'the old poll was not painted');
    await settle();
    // the dropped answer reads the list again — and that read is painted
    assert.strictEqual(srv.held.length, 3, 'one fresh read went out');
    srv.held[2].go();
    await settle();
    assert.deepStrictEqual(doneIds(shown), [1]);
  });

  await check('the model\'s pick answering after a tick still lands, and the tick stays', async () => {
    const srv = fakeServer(ITEMS.filter((it) => it.key !== 'top'));
    let shown = null;
    const s = ChecklistSync.create({ apply: (d) => { shown = d; }, refetch: srv.lateRead() });
    s.seed(srv.snap());
    // the pick is written early on the server, its answer is slow
    const top = s.read(srv.req((db) => { db.items.push({ id: 3, key: 'top', scope: 'personal', done: false }); }));
    const w = s.write(srv.req((db) => { db.items[0].done = true; }), ChecklistSync.setDone([1], true, { id: 9 }));
    await settle();
    srv.held[1].go();
    await w;
    srv.held[0].go();
    await top;
    await settle();
    srv.held[2].go(); // the fresh read the late answer asked for
    await settle();
    assert.ok(shown.items.some((it) => it.key === 'top'), 'the pick is on screen');
    assert.deepStrictEqual(doneIds(shown), [1], 'and the tick too');
  });

  await check('two deletes in a row: neither item comes back', async () => {
    const srv = fakeServer(ITEMS);
    let shown = null;
    const s = ChecklistSync.create({ apply: (d) => { shown = d; } });
    s.seed(srv.snap());
    const del = (id) => (db) => { db.items = db.items.filter((it) => it.id !== id); };
    const a = s.write(srv.req(del(3)), ChecklistSync.without(3));
    const b = s.write(srv.req(del(4)), ChecklistSync.without(4));
    assert.deepStrictEqual(shown.items.map((it) => it.id), [1, 2], 'gone at once');
    await settle(); srv.held.shift().go(); await a;
    assert.deepStrictEqual(shown.items.map((it) => it.id), [1, 2], 'the first answer did not bring the second back');
    await settle(); srv.held.shift().go(); await b;
    assert.deepStrictEqual(shown.items.map((it) => it.id), [1, 2]);
  });

  await check('a tick that fails goes back to the server\'s list, and the next one still runs', async () => {
    const srv = fakeServer(ITEMS);
    let shown = null;
    const s = ChecklistSync.create({ apply: (d) => { shown = d; } });
    s.seed(srv.snap());
    const a = s.write(srv.req('fail'), ChecklistSync.setDone([1], true, { id: 9 }));
    const b = s.write(srv.req((db) => { db.items[1].done = true; }), ChecklistSync.setDone([2], true, { id: 9 }));
    await settle(); srv.held.shift().go();
    await assert.rejects(a);
    assert.deepStrictEqual(doneIds(shown), [2], 'item 1 is unticked again, item 2 still shows ticked');
    await settle(); srv.held.shift().go(); await b;
    assert.deepStrictEqual(doneIds(shown), [2]);
  });

  await check('a shared tick shows who did it, a personal one only the tick', async () => {
    const f = ChecklistSync.setDone([1, 4], true, { id: 9, name: 'אופיר' });
    const out = f(ITEMS);
    assert.strictEqual(out[3].done_by, 9);
    assert.strictEqual(out[3].done_by_name, 'אופיר');
    assert.ok(!('done_by' in out[0]));
    assert.strictEqual(ITEMS[0].done, false, 'the server\'s list itself is never changed in place');
  });

  if (failed) { console.log(`\n${failed} failed`); process.exit(1); }
  console.log('\nchecklist sync: all good');
})();
