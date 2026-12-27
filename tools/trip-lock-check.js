// Two saves of one trip at the same moment: both land, neither fails.
//   node tools/trip-lock-check.js                                        the code alone
//   DATABASE_URL=postgres://…@localhost/postgres node tools/trip-lock-check.js   for real
//
// On 2026-12-27 a planning chat opened twice at once answered one of the two with a
// deadlock (lib/trip-lock.js has the why). The first half runs in `npm test`: every
// transaction in the server either takes the trip's row first or is named below with the
// reason it needn't. The second half (check.yml) is the thing itself, on a Postgres of its
// own: the real routes, many requests at one trip in the same instant, and then what a
// traveller would look for. One opening, every stop there once, and a deadlock counter
// that Postgres keeps itself still at zero.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// file → why its transactions don't start from an existing trip
const NO_TRIP = {
  'routes/admin.js': 'deletes a person: trips first, then the person',
  'lib/outbox.js': 'mail', 'lib/db-restore.js': 'the whole database', 'lib/db-import.js': 'the whole database',
  'lib/rotation-backup.js': 'reads only', 'lib/guest.js': 'a person: lockTripsOf, or inTransaction itself',
};
const NEW_TRIP = /uniqueShareCode\(client\)/; // a trip nobody else knows yet
const TAKES_IT = /\bsetLength\(|tripDays\.(?:restore|change)\(/; // their own first line is lockTrip
const ONE_WRITE = /^\s*(?:const (?:row|userRow) = )?await addMessage\(/; // messages only: nothing else is asked for

const wrong = [];
for (const dir of ['routes', 'lib']) {
  for (const name of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.js'))) {
    const rel = `${dir}/${name}`;
    const lines = fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/FROM trips\b.*FOR UPDATE/.test(line) && rel !== 'lib/delete-account.js') wrong.push(`${rel}:${i + 1} takes the trip FOR UPDATE — lockTrip (lib/trip-lock.js) instead`);
      if (NO_TRIP[rel] || !/query\('BEGIN'\)/.test(line)) return;
      const next = lines.slice(i + 1, i + 8).filter((l) => l.trim() && !/^\s*\/\//.test(l));
      if (next.slice(0, 2).some((l) => /lockTrip\(/.test(l) || TAKES_IT.test(l) || NEW_TRIP.test(l)) || ONE_WRITE.test(next[0])) return;
      wrong.push(`${rel}:${i + 1} opens a transaction without taking the trip first (lib/trip-lock.js)`);
    });
  }
}
for (const w of wrong) console.log(`✗ ${w}`);

const url = process.env.DATABASE_URL || '';
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  if (!wrong.length) console.log('trip lock: every transaction on a trip takes the trip first');
  process.exit(wrong.length ? 1 : 0);
}

// ---- for real ----
const { Pool } = require('pg');
const name = `trip_lock_${Date.now().toString(36)}`;
const mine = new URL(url); mine.pathname = `/${name}`;
const admin = new Pool({ connectionString: url, max: 1 });
process.env.DATABASE_URL = mine.toString();
process.env.JWT_SECRET = 'check';
delete process.env.OPENAI_API_KEY;

const failed = [...wrong];
const must = (ok, what) => { if (!ok) { failed.push(what); console.log(`✗ ${what}`); } };

(async () => {
  await admin.query(`CREATE DATABASE ${name}`);
  const { SCHEMA } = require('../db/setup');
  const { migrate } = require('../db/migrate');
  const { pool } = require('../lib/db');
  await pool.query(SCHEMA); await migrate(pool, () => {});
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const { mergeGuestInto } = require('../lib/guest');
  const app = express();
  app.use(express.json());
  for (const r of ['plan', 'ai', 'trips']) app.use(r === 'plan' ? require('../routes/plan') : r === 'ai' ? require('../routes/ai') : require('../routes/trips'));
  const server = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); });
  const BASE = `http://localhost:${server.address().port}`;
  const q = async (sql, v) => (await pool.query(sql, v)).rows;

  let n = 0;
  const person = async (guest = false) => {
    const [u] = await q('INSERT INTO users (name, email, is_guest) VALUES ($1,$2,$3) RETURNING id', ['דנה', guest ? null : `${++n}@check.local`, guest]);
    return { id: u.id, token: jwt.sign({ id: u.id, name: 'דנה', is_admin: false, ...(guest ? { guest: true } : {}) }, 'check', { expiresIn: '1h' }) };
  };
  const call = async (who, method, p, body) => {
    const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'x-ai-ok': '1', authorization: `Bearer ${who.token}` }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const draft = async (who, plan_state, items = []) => {
    const r = await call(who, 'POST', '/api/trips', { title: 'רומא', destination: 'רומא', country: 'איטליה', days: 4, draft: true, plan_state, items, destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.5 }] });
    if (r.status !== 200) throw new Error(`no trip: ${r.status} ${JSON.stringify(r.body)}`);
    return r.body;
  };
  const statuses = (rs) => rs.map((r) => r.status).join(' ');

  // 1. the chat opened four times at once, as it was on 2026-12-27
  const intake = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? 'user' : 'ai', text: `שורה ${i}` }));
  let bad = 0; let twice = 0; let differ = 0;
  for (let round = 0; round < 12; round++) {
    const me = await person();
    const t = await draft(me, round % 2 ? { autobuild: true, intake } : {});
    const rs = await Promise.all([1, 2, 3, 4].map(() => call(me, 'GET', `/api/trips/code/${t.share_code}/plan`)));
    bad += rs.filter((r) => r.status !== 200).length;
    const rows = await q('SELECT id FROM trip_plan_messages WHERE trip_id = $1', [t.id]);
    if (rows.length !== (round % 2 ? 11 : 1)) twice++;
    if (rs.some((r) => r.status === 200 && r.body.messages.length !== rows.length)) differ++;
  }
  must(!bad, `opening one chat four times at once: ${bad} of 48 answers were errors`);
  must(!twice, `${twice} of 12 chats opened more than once: the greeting is there twice`);
  must(!differ, `${differ} of 12 chats answered with another thread than the one that was kept`);

  // 2. everything that writes to one trip, at once, for a while
  const me = await person();
  const stops = [1, 2, 3, 4].flatMap((d) => ['09:00', '12:00', '18:00'].map((h) => ({ day_number: d, time_label: h, title: `תחנה ${d} ${h}`, category: 'תרבות', cost: 20 })));
  const t = await draft(me, { stage: 'done', build: 'once', basics: true, areas: [{ area: 'רומא', from: 1, to: 2 }, { area: 'נאפולי', from: 3, to: 4 }] }, stops);
  const at = `/api/trips/code/${t.share_code}`;
  const seen = {};
  let added = 0;
  const card = async (k) => (await q(`INSERT INTO trip_plan_messages (trip_id, role, text, payload) VALUES ($1,'ai','הצעה',$2) RETURNING id`,
    [t.id, JSON.stringify({ decision: 'pending', changes: [{ title: 'תחנה' }], ops: [{ action: 'add', day_number: 1, time_label: '10:00', title: `מהכרטיס ${k}`, category: 'תרבות' }], actions: [{ kind: 'trip_update', title: `רומא ${k}` }] })]))[0].id;
  for (let round = 0; round < 15; round++) {
    const id = await card(round);
    const jobs = {
      order: ['PUT', `${at}/days/order`, { order: round % 2 ? [2, 1, 4, 3] : [4, 3, 2, 1] }],
      length: ['PUT', `${at}/length`, { days: round % 2 ? 4 : 5 }],
      areas: ['PATCH', `${at}/plan`, { areas: [{ area: 'רומא', day_from: 1, day_to: 4, from: 1, to: 4, cities: [] }] }],
      budget: ['PUT', `${at}/budget`, { total: 1000 + round, currency: 'ILS', travelers: 2 }],
      apply: ['POST', `${at}/recs/apply`, { ops: [{ action: 'add', day_number: 2, time_label: '11:00', title: `מההמלצות ${round}`, category: 'אוכל' }], actions: [{ kind: 'trip_update', title: `נאפולי ${round}` }] }],
      flights: ['POST', `${at}/plan/flights`, { skip: true }],
      accept: ['POST', `${at}/plan/decide`, { message_id: id, decision: 'accept' }],
      again: ['POST', `${at}/plan/decide`, { message_id: id, decision: 'accept' }],
    };
    const rs = await Promise.all(Object.entries(jobs).map(async ([k, j]) => [k, await call(me, ...j)]));
    for (const [k, r] of rs) (seen[k] = seen[k] || []).push(r.status);
    if (rs.some(([k, r]) => k === 'apply' && r.status === 200)) added++;
  }
  for (const [k, s] of Object.entries(seen)) must(!s.some((x) => x >= 500), `${k}, beside the others: ${s.join(' ')}`);
  const cards = await q("SELECT title, count(*)::int AS n FROM trip_items WHERE trip_id = $1 AND title LIKE 'מהכרטיס%' GROUP BY title", [t.id]);
  must(cards.length === 15 && cards.every((c) => c.n === 1), `a card accepted twice at once wrote its stop ${cards.map((c) => c.n).join(' ')} times (15 cards)`);
  const recs = await q("SELECT count(*)::int AS n FROM trip_items WHERE trip_id = $1 AND title LIKE 'מההמלצות%'", [t.id]);
  must(recs[0].n === added && added === 15, `${recs[0].n} stops of the ${added} that were answered "added"`);

  // 3. a guest signs in while their own words are being saved
  let lost = 0;
  for (let round = 0; round < 12; round++) {
    const guest = await person(true); const account = await person();
    const g = await draft(guest, { stage: 'flights', autobuild: false });
    const [said] = await Promise.all([
      call(guest, 'POST', `/api/trips/code/${g.share_code}/plan/flights`, { skip: true }),
      mergeGuestInto(pool, guest.id, account.id).catch((err) => { lost++; console.log(`  sign-in: ${err.message}`); }),
    ]);
    if (/deadlock/.test(JSON.stringify(said.body))) lost++;
    const [now] = await q('SELECT owner_id FROM trips WHERE id = $1', [g.id]);
    if (now.owner_id !== account.id) lost++;
  }
  must(!lost, `signing in while the chat saves went wrong ${lost} times of 12`);

  await new Promise((ok) => setTimeout(ok, 1200)); // the counters reach the view a moment later
  const [{ deadlocks }] = await admin.query('SELECT deadlocks::int FROM pg_stat_database WHERE datname = $1', [name]).then((r) => r.rows);
  must(!deadlocks, `Postgres counted ${deadlocks} deadlocks`);
  console.log(`  chats opened, statuses: ok ${48 - bad}/48 · ${Object.entries(seen).map(([k, s]) => `${k} ${[...new Set(s)].join('/')}`).join(' · ')}`);
  server.close();
  await pool.end();
})().catch((err) => { failed.push(err.message); console.error(err); }).finally(async () => {
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`).catch(() => {});
  if (!failed.length) console.log('trip lock: saves of one trip at the same moment all land, once each');
  process.exit(failed.length ? 1 : 0);
});
