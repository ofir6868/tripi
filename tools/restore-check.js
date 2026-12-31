// A backup comes back whole, on a real Postgres:
//   DATABASE_URL=postgres://…@localhost/postgres node tools/restore-check.js
// Makes its own databases beside the one it is given (it refuses a server that is not on
// this machine) and drops them. .github/workflows/check.yml runs it.
//   1. every backed up table, with a row in it, restored into an empty database: identical
//   2. a forced restore over a live database: what is in the dump goes back to it, and what
//      the dump doesn't hold (tickets, Google keys, an older dump's missing tables) stays
//   3. a table nobody decided about is reported
const assert = require('assert');
const url = process.env.DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) { console.error('a Postgres on this machine, please'); process.exit(1); }
const { Pool } = require('pg');
const { SCHEMA } = require('../db/setup');
const { migrate } = require('../db/migrate');
const { applyDump, TABLE_ORDER, ACCOUNT_GAP } = require('../lib/db-restore');
const { buildDump } = require('../lib/rotation-backup');
const { drill } = require('../lib/restore-drill');
const { importFrom, TABLES } = require('../lib/db-import');

const at = (name) => { const u = new URL(url); u.pathname = `/${name}`; return u.toString(); };
const tag = `restore_drill_${Date.now().toString(36)}`;
const NAMES = [`${tag}_live`, `${tag}_new`, `${tag}_copy`];
const admin = new Pool({ connectionString: url, max: 1 });

(async () => {
  for (const n of NAMES) await admin.query(`CREATE DATABASE ${n}`);
  const live = new Pool({ connectionString: at(NAMES[0]), max: 3 });
  const copy = new Pool({ connectionString: at(NAMES[2]), max: 3 });
  const q = async (sql, v) => (await live.query(sql, v)).rows;
  const id = async (sql, v) => (await q(`${sql} RETURNING id`, v))[0].id;
  try {
    for (const db of [live, copy]) { await db.query(SCHEMA); await migrate(db, () => {}); }

    // a row or more in every table, with the values that break naive copies
    const dana = await id(`INSERT INTO users (name, email, password_hash) VALUES ('דנה "ג׳ורג׳"', 'dana@check.local', 'x')`);
    const roni = await id(`INSERT INTO users (name, is_guest, referred_by) VALUES ('רוני', true, $1)`, [dana]);
    const trip = await id(`INSERT INTO trips (owner_id, title, destination, days, share_code, destinations, plan_state, day_titles, start_date) VALUES ($1,'רומא','רומא',3,'111222','[{"name":"רומא","lat":41.893}]','{"a":[1,null,"ב"]}','["א","ב"]','2027-03-01')`, [dana]);
    const stop = await id(`INSERT INTO trip_items (trip_id, day_number, title, lat, lon, cost, transit) VALUES ($1,1,'קולוסיאום\\n''"',41.890251,12.492373,18.5,'{"mode":"train"}')`, [trip]);
    const hotel = await id(`INSERT INTO trip_hotels (trip_id, name, night_start, night_end) VALUES ($1,'מלון',1,2)`, [trip]);
    const spent = await id(`INSERT INTO trip_expenses (trip_id, title, amount, paid_by, split_among) VALUES ($1,'ארוחה',90.10,'דנה','["דנה","רוני"]')`, [trip]);
    const todo = await id(`INSERT INTO trip_checklist_items (trip_id, section, title, scope, owner_id, created_by, tags) VALUES ($1,'א','דרכון','personal',$2,$2,'["x"]')`, [trip, roni]);
    for (const [sql, v] of [
      ['INSERT INTO trip_participants (trip_id, user_id) VALUES ($1,$2)', [trip, roni]],
      [`INSERT INTO trip_own_keys (key_hash, trip_id) VALUES ('h1',$1)`, [trip]],
      ['INSERT INTO trip_own_devices (trip_id, user_id) VALUES ($1,$2)', [trip, roni]],
      ['INSERT INTO trip_budgets (trip_id, total) VALUES ($1,5000)', [trip]],
      ['INSERT INTO trip_stop_votes (item_id, user_id, vote) VALUES ($1,$2,1)', [stop, roni]],
      [`INSERT INTO trip_expense_settlements (trip_id, expense_id, debtor_key, debtor_name, settled_by) VALUES ($1,$2,'רוני','רוני',$3)`, [trip, spent, dana]],
      [`INSERT INTO trip_checklists (trip_id, status, context) VALUES ($1,'ready','{"k":1}')`, [trip]],
      ['INSERT INTO trip_checklist_ticks (item_id, user_id) VALUES ($1,$2)', [todo, roni]],
      [`INSERT INTO trip_plan_messages (trip_id, user_id, role, text, payload) VALUES ($1,$2,'user','עוד יום בטבע','{"chips":["כן"]}'), ($1,NULL,'ai','בבקשה','[1,2]')`, [trip, roni]],
      [`INSERT INTO trip_day_photos (trip_id, day_number, owner_id, file_id) VALUES ($1,1,$2,'drive-1')`, [trip, dana]],
      [`INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES ($1,'https://push.example/1','a','b')`, [dana]],
      [`INSERT INTO push_log (trip_id, kind, sent_on) VALUES ($1,'morning','2027-03-01'), ($1,'morning','2027-03-02')`, [trip]],
      [`INSERT INTO trip_moments (trip_id, title, starts_at, hotel_id, item_id, created_by) VALUES ($1,'צ׳ק-אין',now(),$2,$3,$4)`, [trip, hotel, stop, dana]],
      ['INSERT INTO weather_watches (user_id, item_id) VALUES ($1,$2)', [roni, stop]],
      [`INSERT INTO trip_reports (trip_id, reason) VALUES ($1,'בדיקה')`, [trip]],
      [`INSERT INTO support_messages (user_id, kind, text) VALUES ($1,'help','שלום')`, [roni]],
      [`INSERT INTO announcements (title, body, created_by) VALUES ('חדש','טקסט',$1)`, [dana]],
      ['INSERT INTO gone_users (user_id) VALUES (900)', []],
      [`INSERT INTO api_usage (meter, month, count) VALUES ('place_search','2026-12',7)`, []],
      [`INSERT INTO api_usage_daily (meter, day, ok) VALUES ('place_search','2026-12-25',7)`, []],
      [`INSERT INTO pin_sweep_daily (day, rounds, tried, pinned) VALUES ('2026-12-28',2,40,9)`, []],
      [`INSERT INTO trip_files (trip_id, name, type, size, sha, data, created_by) VALUES ($1,'כרטיס.pdf','application/pdf',2,'s1','\\x00ff',$2)`, [trip, dana]],
      [`INSERT INTO user_connectors (user_id, provider, access_token_enc) VALUES ($1,'google','sealed')`, [dana]],
    ]) await q(sql, v);

    const dump = JSON.parse(JSON.stringify(await buildDump(live)));
    const bare = TABLE_ORDER.filter((t) => !dump.counts[t]);
    assert.deepStrictEqual(bare, [], `this check has no row for: ${bare.join(', ')}`);
    assert.deepStrictEqual(dump.undecided, []);

    // 1. into an empty database, twice (a drill may run again on the same one)
    await assert.rejects(() => drill(null, at(NAMES[1]), async () => dump), /live server/);
    process.env.DATABASE_URL = 'postgres://x@elsewhere/live';
    for (let i = 0; i < 2; i++) {
      const out = await drill(null, at(NAMES[1]), async () => dump);
      assert(out.identical, JSON.stringify(out.tables));
    }
    console.log(`✓ ${TABLE_ORDER.length} tables, every row identical after a restore into an empty database`);

    // the next account gets a number nobody ever held; the next trip simply the next one
    const fresh = new Pool({ connectionString: at(NAMES[1]), max: 1 });
    const { rows: [u] } = await fresh.query(`INSERT INTO users (name) VALUES ('חדש') RETURNING id`);
    const { rows: [m] } = await fresh.query(`INSERT INTO trip_plan_messages (trip_id, role, text) VALUES ($1,'ai','המשך') RETURNING id`, [trip]);
    await fresh.end();
    assert(u.id > 900 + ACCOUNT_GAP && m.id === 3, `next ids: user ${u.id}, message ${m.id}`);
    console.log('✓ numbers continue, and an account number from after the backup is not handed out again');

    // 2. over a live database, from an older dump that knows no checklists
    const late = await id(`INSERT INTO users (name) VALUES ('אחרי הגיבוי')`);
    const trip2 = await id(`INSERT INTO trips (owner_id, title, destination, share_code) VALUES ($1,'חדש','חדש','333444')`, [late]);
    await q(`INSERT INTO trip_files (trip_id, name, type, size, sha, data, created_by) VALUES ($1,'אבוד.pdf','application/pdf',1,'s2','x',$2)`, [trip2, late]);
    await q(`INSERT INTO trip_checklist_items (trip_id, section, title, scope, created_by) VALUES ($1,'א','של מי שהגיע אחרי','shared',$2)`, [trip, late]);
    await q(`UPDATE trips SET title = 'נהרס' WHERE id = $1`, [trip]);
    const old = { ...dump, tables: { ...dump.tables } };
    for (const t of ['trip_checklists', 'trip_checklist_items', 'trip_checklist_ticks', 'trip_plan_messages']) delete old.tables[t];
    await applyDump(live, old, () => {});
    const [state] = await q(`SELECT (SELECT title FROM trips WHERE id = $1) AS title, (SELECT count(*)::int FROM trips) AS trips,
      (SELECT string_agg(name || ':' || encode(data, 'hex'), ',') FROM trip_files) AS files, (SELECT count(*)::int FROM user_connectors) AS keys,
      (SELECT count(*)::int FROM trip_checklist_ticks) AS ticks, (SELECT count(*)::int FROM trip_plan_messages) AS chat,
      (SELECT string_agg(title || ':' || (created_by IS NULL), ',' ORDER BY id) FROM trip_checklist_items) AS todo`, [trip]);
    assert.deepStrictEqual(state, { title: 'רומא', trips: 1, files: 'כרטיס.pdf:00ff', keys: 1, ticks: 1, chat: 2, todo: 'דרכון:false,של מי שהגיע אחרי:true' });
    await q(`INSERT INTO trip_files (trip_id, name, type, size, sha, data) VALUES ($1,'עוד.pdf','application/pdf',1,'s3','x')`, [trip]); // its serial went on
    console.log('✓ a forced restore gives back what the dump holds and leaves the rest where it was');

    // the straight copy between two databases of ours takes everything
    const counts = async (db) => { const o = {}; for (const t of TABLES) o[t] = (await db.query(`SELECT count(*)::int AS n FROM "${t}"`)).rows[0].n; return o; };
    await importFrom(at(NAMES[0]), copy, () => {});
    assert.deepStrictEqual(await counts(copy), await counts(live));
    console.log('✓ a copy from one database to the next takes every table');

    // 3.
    await q('CREATE TABLE brand_new (id INT)');
    assert.deepStrictEqual((await buildDump(live)).undecided, ['brand_new']);
    console.log('✓ a table nobody decided about is named');
  } finally {
    await live.end(); await copy.end();
    for (const n of NAMES) await admin.query(`DROP DATABASE IF EXISTS ${n} WITH (FORCE)`).catch(() => {});
    await admin.end();
    await require('../lib/db').pool.end().catch(() => {});
  }
})().catch((err) => { console.error('✗', err.stack); process.exit(1); });
