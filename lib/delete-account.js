// Leaving for good: a person deletes their own account and everything that is theirs
// (settings → מחיקת החשבון, routes/auth.js). App Store guideline 5.1.1(v) asks for it
// inside the app, and it is right anyway: until now it took an email to us.
//
// What goes, and what others keep:
//   · a trip nobody else is on goes whole, with everything in it
//   · a shared trip stays for the people on it, and passes to whoever has been on it the
//     longest. Its stops stay: they are the group's plan, not one person's
//   · on a trip that stays, what the person wrote to the AI and the tickets they uploaded
//     go; the money still has to add up for the others, so their name there becomes
//     "משתתף שעזב" and the sums are untouched
//   · access to their Google account is revoked at Google first, then forgotten here
//   · the rest (AI quota, votes, private checklist, day pictures, alerts, reminders'
//     subscriptions) goes with the row itself: ON DELETE CASCADE in db/setup.js, migrate.js
// tools/delete-account-check.js runs it on a throwaway database with a second person
// beside the one who leaves, and compares every row of theirs before and after.
const { pool } = require('./db');
const { inTransaction } = require('./guest');
const { leavingMoney } = require('./people-names');

// the trips a person owns: which would go with them, and who would get the others
const OWNED = `
  SELECT t.id, t.title, t.share_code, h.user_id AS heir_id, u.name AS heir_name
    FROM trips t
    LEFT JOIN LATERAL (
      SELECT p.user_id FROM trip_participants p
       WHERE p.trip_id = t.id AND p.user_id <> $1
       ORDER BY p.joined_at NULLS LAST, p.user_id LIMIT 1) h ON true
    LEFT JOIN users u ON u.id = h.user_id
   WHERE t.owner_id = $1 ORDER BY t.id`;

// what the confirmation says, in numbers and names
async function preview(userId) {
  const [{ rows: owned }, { rows: [joined] }, { rows: [me] }] = await Promise.all([
    pool.query(OWNED, [userId]),
    pool.query('SELECT count(*)::int AS n FROM trip_participants p JOIN trips t ON t.id = p.trip_id WHERE p.user_id = $1 AND t.owner_id IS DISTINCT FROM $1', [userId]),
    pool.query('SELECT (password_hash IS NOT NULL) AS has_password, is_admin FROM users WHERE id = $1', [userId]),
  ]);
  if (!me) return null;
  return {
    trips: owned.filter((t) => !t.heir_id).length,
    title: (owned.find((t) => !t.heir_id) || {}).title || null,
    passed: owned.filter((t) => t.heir_id).map((t) => ({ title: t.title, to: t.heir_name })),
    joined: joined.n,
    has_password: me.has_password,
    is_admin: me.is_admin,
  };
}

async function deleteAccount(userId) {
  // Google and Apple first, while we still hold the keys to give back
  await require('./connectors').revokeAll(userId);
  const { rows: [apple] } = await pool.query('SELECT apple_sub, apple_refresh_enc, apple_client FROM users WHERE id = $1', [userId]);
  // without the key there is nothing to give back with: the person is told to do it in
  // their own Apple settings (Apple's TN3194), and the account goes all the same
  const givenBack = apple && apple.apple_refresh_enc ? await require('./apple').revoke(require('./connectors').open(apple.apple_refresh_enc), apple.apple_client) : false;
  const appleLeft = !!(apple && apple.apple_sub && !givenBack);
  return inTransaction(pool, async (client) => {
    // hold the trips, so nobody joins one between "nobody else is on it" and its deletion;
    // before the person's own row, the order every save takes them in (lib/trip-lock.js)
    await client.query('SELECT id FROM trips WHERE owner_id = $1 OR id IN (SELECT trip_id FROM trip_participants WHERE user_id = $1) ORDER BY id FOR UPDATE', [userId]);
    const { rows: [me] } = await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    if (!me) return null;
    const { rows: owned } = await client.query(OWNED, [userId]);
    const alone = owned.filter((t) => !t.heir_id).map((t) => t.id);
    const shared = owned.filter((t) => t.heir_id);
    if (alone.length) await client.query('DELETE FROM trips WHERE id = ANY($1::int[]) AND owner_id = $2', [alone, userId]);

    await leavingMoney(client, userId, async () => {
      for (const t of shared) {
        await client.query('UPDATE trips SET owner_id = $1 WHERE id = $2 AND owner_id = $3', [t.heir_id, t.id, userId]);
        // the owner is on the trip by owning it, as everywhere else (lib/guest.js)
        await client.query('DELETE FROM trip_participants WHERE trip_id = $1 AND user_id = $2', [t.id, t.heir_id]);
      }
      await client.query('DELETE FROM trip_participants WHERE user_id = $1', [userId]);
    });

    await client.query('DELETE FROM trip_plan_messages WHERE user_id = $1', [userId]);
    const { rows: files } = await client.query('DELETE FROM trip_files WHERE created_by = $1 RETURNING id, trip_id', [userId]);
    await dropTickets(client, files);
    await client.query('DELETE FROM users WHERE id = $1', [userId]);
    await client.query('INSERT INTO gone_users (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
    return { trips_deleted: alone.length, trips_passed: shared.length, ...(appleLeft ? { apple_left: true } : {}) };
  });
}

// a leg that pointed at a deleted ticket stops pointing at it, or the others would tap a
// ticket that no longer opens
async function dropTickets(client, files) {
  if (!files.length) return;
  const gone = new Set(files.map((f) => f.id));
  const { rows } = await client.query(
    `SELECT id, transit FROM trip_items WHERE trip_id = ANY($1::int[]) AND jsonb_typeof(transit -> 'tickets') = 'array'`,
    [[...new Set(files.map((f) => f.trip_id))]]);
  for (const it of rows) {
    const keep = it.transit.tickets.filter((x) => !gone.has(x.file));
    if (keep.length === it.transit.tickets.length) continue;
    const { tickets, ...rest } = it.transit;
    await client.query('UPDATE trip_items SET transit = $1 WHERE id = $2', [JSON.stringify(keep.length ? { ...rest, tickets: keep } : rest), it.id]);
  }
}

// The analytics tool keeps its own copy of what a person did (events by user_<id>, the AI
// logs among them). Told daily (routes/cron.js); needs POSTHOG_PERSONAL_API_KEY with
// person:write, and until there is one the numbers wait in gone_users.
async function forgetInAnalytics() {
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const { rows } = await pool.query('SELECT user_id FROM gone_users WHERE analytics_at IS NULL ORDER BY gone_at LIMIT 500');
  if (!rows.length) return 0;
  if (!key) { console.warn(`delete-account: ${rows.length} deleted account(s) still in analytics, no POSTHOG_PERSONAL_API_KEY`); return 0; }
  const project = process.env.POSTHOG_PROJECT_ID || '247096';
  const host = (process.env.POSTHOG_HOST || 'https://eu.i.posthog.com').replace('.i.posthog.com', '.posthog.com');
  const ids = rows.map((r) => r.user_id);
  const res = await fetch(`${host}/api/projects/${project}/persons/bulk_delete/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ distinct_ids: ids.map((id) => `user_${id}`), delete_events: true, delete_recordings: true }),
  });
  if (!res.ok) throw new Error(`posthog bulk_delete ${res.status}`);
  await pool.query('UPDATE gone_users SET analytics_at = now() WHERE user_id = ANY($1::int[])', [ids]);
  return ids.length;
}

module.exports = { preview, deleteAccount, forgetInAnalytics };
