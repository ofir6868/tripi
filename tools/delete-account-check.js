// Deleting an account takes the person's own and nobody else's:
//   DATABASE_URL=postgres://…/throwaway node tools/delete-account-check.js
// Needs a database of its own (it refuses one that is not on this machine), so it is run by
// hand and not by npm test. It makes people and trips, lets one of them leave, and compares
// every row that belongs to the others before and after. The AI permission is checked on
// the way, since it lives on the same row.
const assert = require('assert');
const url = process.env.DATABASE_URL || '';
if (!/@?(localhost|127\.0\.0\.1)[:/]/.test(url)) { console.error('a throwaway database on this machine, please'); process.exit(1); }
const { pool } = require('../lib/db');
const { migrate } = require('../db/migrate');
const { setup } = require('../db/setup');
const { preview, deleteAccount } = require('../lib/delete-account');
const { mergeGuestInto } = require('../lib/guest');
const consent = require('../lib/ai-consent');

const q = async (sql, v) => (await pool.query(sql, v)).rows;
const one = async (sql, v) => (await q(sql, v))[0];
const tag = Date.now().toString(36);
let n = 0;
const user = async (name, extra = {}) => (await one(
  'INSERT INTO users (name, email, password_hash, is_guest) VALUES ($1,$2,$3,$4) RETURNING id',
  [name, extra.guest ? null : `${tag}-${++n}@check.local`, extra.guest ? null : 'x', !!extra.guest])).id;
const trip = async (owner, title) => (await one(
  `INSERT INTO trips (owner_id, title, destination, country, days, share_code, is_draft) VALUES ($1,$2,'רומא','איטליה',3,$3,false) RETURNING id`,
  [owner, title, String(100000 + Math.floor(Math.random() * 899999))])).id;
const join = (t, u, ago) => q(`INSERT INTO trip_participants (trip_id, user_id, joined_at) VALUES ($1,$2, now() - $3::interval)`, [t, u, ago]);
const stop = async (t, title, transit = null) => (await one('INSERT INTO trip_items (trip_id, day_number, title, transit) VALUES ($1,1,$2,$3) RETURNING id', [t, title, transit && JSON.stringify(transit)])).id;
const file = async (t, u, name) => (await one(`INSERT INTO trip_files (trip_id, name, type, size, sha, data, created_by) VALUES ($1,$2,'application/pdf',1,$3,'x',$4) RETURNING id`, [t, name, name + t, u])).id;
const spend = async (t, by, among, to = null) => (await one(`INSERT INTO trip_expenses (trip_id, title, amount, paid_by, paid_to, split_among) VALUES ($1,'ארוחה',90,$2,$3,$4) RETURNING id`, [t, by, to, among && JSON.stringify(among)])).id;

(async () => {
  await setup(pool, () => {}); await migrate(pool, () => {});
  const [dana, dana2, roni, other] = [await user('דנה'), await user('דנה'), await user('רוני'), await user('אחר')];
  // alone: goes whole · shared: passes to dana2 (joined first), not roni · joined: roni's, dana is a guest on it
  const [alone, shared, joined, strange] = [await trip(dana, 'לבד'), await trip(dana, 'ביחד'), await trip(roni, 'של רוני'), await trip(other, 'זר')];
  await join(shared, roni, '1 day'); await join(shared, dana2, '9 days'); await join(joined, dana, '2 days');
  const f1 = await file(shared, dana, 'כרטיס של דנה.pdf'); const f2 = await file(shared, roni, 'כרטיס של רוני.pdf');
  await file(strange, other, 'זר.pdf');
  const leg = await stop(shared, 'טיסה', { mode: 'flight', number: 'LY381', tickets: [{ name: 'a', size: 1, file: f1 }, { name: 'b', size: 1, file: f2 }] });
  const leg2 = await stop(shared, 'רכבת', { mode: 'train', tickets: [{ name: 'a', size: 1, file: f1 }] });
  const st = await stop(strange, 'קולוסיאום');
  const e1 = await spend(shared, 'דנה', ['דנה', 'דנה (2)', 'רוני']); const e2 = await spend(shared, 'דנה (2)', null, 'דנה');
  const e3 = await spend(joined, 'רוני', ['רוני', 'דנה']); const e4 = await spend(strange, 'דנה', ['דנה', 'אחר']);
  for (const [name, key] of [['דנה', 'דנה'], ['דנה (2)', 'דנה (2)']]) await q('INSERT INTO trip_expense_settlements (trip_id, expense_id, debtor_name, debtor_key, settled_by) VALUES ($1,$2,$3,$4,$5)', [shared, e1, name, key, dana]);
  for (const [t, u, text] of [[shared, dana, 'שלי'], [shared, roni, 'של רוני'], [shared, null, 'תשובה'], [strange, other, 'זר']]) await q(`INSERT INTO trip_plan_messages (trip_id, user_id, role, text) VALUES ($1,$2,$3,$4)`, [t, u, u ? 'user' : 'ai', text]);
  for (const u of [dana, roni]) {
    await q('INSERT INTO trip_stop_votes (item_id, user_id, vote) VALUES ($1,$2,1)', [leg, u]);
    await q('INSERT INTO trip_checklist_items (trip_id, section, title, scope, owner_id, created_by) VALUES ($1,$2,$3,$4,$5,$5)', [shared, 'א', 'פרטי ' + u, 'personal', u]);
    await q('INSERT INTO weather_watches (user_id, item_id) VALUES ($1,$2)', [u, leg]);
  }
  await q(`INSERT INTO trip_checklist_items (trip_id, section, title, scope, created_by, assignee_id) VALUES ($1,'א','משותף','shared',$2,$2)`, [shared, dana]);
  await q(`INSERT INTO trip_moments (trip_id, title, starts_at, created_by) VALUES ($1,'צ׳ק-אין',now(),$2)`, [shared, dana]);

  // everything on the stranger's trip and every other person's own row, as it stands
  const others = async () => JSON.stringify([
    await q('SELECT * FROM users WHERE id = ANY($1) ORDER BY id', [[dana2, roni, other]]),
    await q('SELECT * FROM trips WHERE id = ANY($1) ORDER BY id', [[joined, strange]]),
    await q('SELECT * FROM trip_items WHERE trip_id = $1', [strange]), await q('SELECT id, name, created_by FROM trip_files WHERE trip_id = $1 OR created_by = $2 ORDER BY id', [strange, roni]),
    await q('SELECT * FROM trip_expenses WHERE id = $1', [e4]), await q('SELECT * FROM trip_plan_messages WHERE user_id = ANY($1) OR user_id IS NULL AND trip_id = ANY($2) ORDER BY id', [[roni, other], [shared, strange]]),
    await q('SELECT * FROM trip_stop_votes WHERE user_id = $1', [roni]), await q('SELECT * FROM weather_watches WHERE user_id = $1', [roni]), await q('SELECT * FROM trip_checklist_items WHERE owner_id = $1', [roni]),
    (await one('SELECT count(*)::int AS n FROM trips WHERE id <> ALL($1)', [[alone]])).n, (await one('SELECT count(*)::int AS n FROM users WHERE id <> $1', [dana])).n,
  ]);
  const before = await others();

  const p = await preview(dana);
  assert.deepStrictEqual([p.trips, p.passed, p.joined], [1, [{ title: 'ביחד', to: 'דנה' }], 1]);
  assert.strictEqual(await others(), before, 'looking changes nothing');
  assert.deepStrictEqual(await deleteAccount(dana), { trips_deleted: 1, trips_passed: 1 });
  assert.strictEqual(await others(), before, 'the others are exactly as they were');

  assert.ok(!(await one('SELECT 1 FROM users WHERE id = $1', [dana])) && !(await one('SELECT 1 FROM trips WHERE id = $1', [alone])));
  assert.strictEqual((await one('SELECT owner_id FROM trips WHERE id = $1', [shared])).owner_id, dana2, 'the longest on the trip gets it');
  assert.deepStrictEqual((await q('SELECT user_id FROM trip_participants WHERE trip_id = ANY($1)', [[shared, joined]])).map((r) => r.user_id), [roni]);
  // no column anywhere still names them
  for (const c of await q(`SELECT conrelid::regclass::text AS t, a.attname AS c FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1] WHERE k.contype = 'f' AND k.confrelid = 'users'::regclass`)) {
    assert.ok(!(await one(`SELECT 1 FROM ${c.t} WHERE ${c.c} = $1`, [dana])), `${c.t}.${c.c}`);
  }
  assert.ok(!(await one('SELECT 1 FROM trip_files WHERE created_by = $1', [dana])));
  const tr = async (id) => (await one('SELECT transit FROM trip_items WHERE id = $1', [id])).transit;
  assert.deepStrictEqual([(await tr(leg)).tickets.map((x) => x.file), (await tr(leg)).number, (await tr(leg2)).tickets], [[f2], 'LY381', undefined]);
  // the money: same sums, "דנה (2)" is the only דנה now, and nobody's debt merged into another's
  const ex = async (id) => { const e = await one('SELECT paid_by, paid_to, split_among, amount::float AS a FROM trip_expenses WHERE id = $1', [id]); return [e.paid_by, e.paid_to, e.split_among, e.a]; };
  assert.deepStrictEqual(await ex(e1), ['משתתף שעזב', null, ['משתתף שעזב', 'דנה', 'רוני'], 90]);
  assert.deepStrictEqual(await ex(e2), ['דנה', 'משתתף שעזב', null, 90]);
  assert.deepStrictEqual(await ex(e3), ['רוני', null, ['רוני', 'משתתף שעזב'], 90]);
  assert.deepStrictEqual((await q('SELECT debtor_name FROM trip_expense_settlements WHERE expense_id = $1 ORDER BY 1', [e1])).map((r) => r.debtor_name).sort(), ['דנה', 'משתתף שעזב']);
  assert.strictEqual((await q('SELECT 1 FROM trip_plan_messages WHERE trip_id = $1', [shared])).length, 2);
  // a second one leaves the same trip, and is a different "somebody who left"
  await deleteAccount(roni);
  assert.deepStrictEqual((await ex(e1))[2], ['משתתף שעזב', 'דנה', 'משתתף שעזב (2)']);
  assert.strictEqual(await deleteAccount(dana), null, 'twice is harmless');

  // the AI permission: nobody → the device's word; a person → their own, once given
  const on = (agent) => (h) => new Promise((ok) => consent.middleware({ path: '/api/x', headers: { 'user-agent': agent, ...h } }, {}, async () => ok(await consent.allowed())));
  const jwt = require('jsonwebtoken'); const { JWT_SECRET } = require('../lib/auth');
  const bearer = (id) => ({ authorization: 'Bearer ' + jwt.sign({ id, name: 'x' }, JWT_SECRET) });
  const ask = on('TripMakerApp/1'); // the iPhone app asks before anything is sent
  const web = on('Mozilla/5.0 (iPhone) Safari/604.1'); // the website does not ask
  assert.deepStrictEqual([await web({}), await web(bearer(other)), await web({ ...bearer(other), 'x-ai-ok': '1' })], [true, true, true]);
  assert.strictEqual(await ask(bearer(other)), false, 'using the AI on the website is no yes for the app');
  assert.deepStrictEqual([await ask({}), await ask({ 'x-ai-ok': '1' }), await ask(bearer(other))], [false, true, false]);
  assert.strictEqual(await ask({ ...bearer(other), 'x-ai-ok': '1' }), true);
  assert.strictEqual(await ask(bearer(other)), true, 'remembered on the person');
  await consent.save(other, false);
  assert.strictEqual(await ask({ ...bearer(other), 'x-ai-ok': '1' }), false, 'taken back beats an old device');
  assert.strictEqual(await web(bearer(other)), false, 'switched off in the settings holds on the website too');
  assert.strictEqual(await consent.allowed(), true, 'no request: the job asks askedOf itself');
  const g = await user('אורח', { guest: true }); await consent.save(g, true);
  await mergeGuestInto(pool, g, dana2);
  assert.strictEqual(await consent.askedOf(dana2), true, 'a guest who signs in is not asked again');

  await q('DELETE FROM trips WHERE id = ANY($1)', [[shared, strange]]); await q('DELETE FROM users WHERE id = ANY($1)', [[dana2, other]]);
  console.log('delete account: the person is gone, the others are untouched, and in the app the AI waits for a yes');
  await pool.end();
})().catch((err) => { console.error(err); process.exit(1); });
