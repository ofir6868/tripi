// A guest: a traveller who started planning before opening an account.
//
// The sign-up wall used to stand at the moment a trip would be created — after the whole
// wizard, before anything had been built. In the thirty days before this file, thirteen
// people pressed "create", eight were shown the wall, one got past it. A wall in front
// of something nobody has seen yet is where the product loses most of the people who
// wanted it. So the wall moved: it now stands where the trip becomes real to other
// people (saving it and revealing its share code, joining someone else's trip), and
// everything before that — the wizard, the planning chat, the AI build, editing —
// works for a guest.
//
// A guest is an ordinary users row with no email and no password (is_guest = true), and
// an ordinary JWT with `guest: true` on it. That choice is what keeps the rest of the
// code unchanged: owner_id, participants, the AI quotas (lib/quota.js) and the planning
// memory all key on a user id, and a guest has one. What changes is only the two
// moments at which the guest stops being one:
//
//   sign up   → the guest row itself becomes the account: name, email and password are
//               written onto it (claimGuest). Nothing moves, nothing can be lost.
//   log in    → the guest's trips, memberships and votes move to the existing account
//               (mergeGuestInto), and the empty guest row is deleted.
//
// The same two moments exist for Google sign-in (routes/auth.js).
//
// What a guest cannot do is exactly what needs a person behind it: reveal a share code
// (routes/trips.js /publish) and redeem an invite to someone else's trip — a co-planner
// called "אורח" is nobody the others can recognise.
const { keepingMoney } = require('./people-names');
const { lockTripsOf } = require('./trip-lock');

const GUEST_NAME = 'אורח';

async function createGuest(pool) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, is_guest) VALUES ($1, NULL, NULL, true)
     RETURNING id, name, email, is_admin, is_guest`,
    [GUEST_NAME]
  );
  return rows[0];
}

// The guest row becomes the account. Only a row that is still a guest can be claimed —
// a token that outlived its claim (two tabs, two sign-ups) finds nothing and the caller
// falls back to an ordinary registration. A taken email surfaces as 23505, the same way
// it does on a plain register.
async function claimGuest(pool, guestId, { name, email, passwordHash = null, googleSub = null, appleSub = null }) {
  // "אורח" gets a name, and what they paid or owe on their trips goes with it (lib/people-names.js)
  return inTransaction(pool, (client) => keepingMoney(client, [guestId], async () => {
    const { rows } = await client.query(
      `UPDATE users SET name = $1, email = lower($2), password_hash = $3, google_sub = $4, apple_sub = $6, is_guest = false
        WHERE id = $5 AND is_guest
        RETURNING id, name, email, is_admin`,
      [name, email, passwordHash, googleSub, guestId, appleSub]
    );
    return rows[0] || null;
  }));
}

async function inTransaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Everything the guest did becomes the account's, and the guest row goes. Row by row,
// because each table has its own idea of a duplicate: a trip has one owner and simply
// moves; a membership or a vote the account already holds is kept as the account's and
// the guest's copy is dropped with the row; a day's AI usage is added to the account's,
// so logging in is not a way to a second daily quota.
async function mergeGuestInto(pool, guestId, userId) {
  if (!guestId || !userId || guestId === userId) return false;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // the trips before the person, as every save does: a chat turn that is writing the
    // guest's own message holds the trip and is about to ask for the guest's row
    await lockTripsOf(client, guestId);
    const { rows } = await client.query('SELECT 1 FROM users WHERE id = $1 AND is_guest FOR UPDATE', [guestId]);
    if (!rows[0]) { await client.query('ROLLBACK'); return false; }
    await keepingMoney(client, [guestId, userId], () => moveGuest(client, guestId, userId), { from: guestId, to: userId });
    await client.query('COMMIT');
    return true;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Every table that names a person. A new one belongs here too: deleting the guest row takes
// with it whatever still points at it (tools/guest-merge-check.js reads the schema and says so).
async function moveGuest(client, guestId, userId) {
  await client.query('UPDATE trips SET owner_id = $2 WHERE owner_id = $1', [guestId, userId]);
  await client.query(
    `INSERT INTO trip_participants (trip_id, user_id, joined_at)
     SELECT trip_id, $2, joined_at FROM trip_participants WHERE user_id = $1
     ON CONFLICT DO NOTHING`, [guestId, userId]);
  // a membership in a trip the account now owns is redundant — the owner is a
  // participant implicitly, and /api/my-trips would list the trip twice otherwise
  await client.query(
    'DELETE FROM trip_participants WHERE user_id = $1 AND trip_id IN (SELECT id FROM trips WHERE owner_id = $1)', [userId]);
  // the trips this guest opened by their maker's own link (lib/own-link.js)
  await client.query(
    `INSERT INTO trip_own_devices (trip_id, user_id, added_at)
     SELECT trip_id, $2, added_at FROM trip_own_devices WHERE user_id = $1
     ON CONFLICT DO NOTHING`, [guestId, userId]);
  await client.query(
    `DELETE FROM trip_own_devices d WHERE user_id = $1 AND (trip_id IN (SELECT id FROM trips WHERE owner_id = $1)
       OR EXISTS (SELECT 1 FROM trip_participants p WHERE p.trip_id = d.trip_id AND p.user_id = $1))`, [userId]);
  await client.query(
    `INSERT INTO trip_stop_votes (item_id, user_id, vote)
     SELECT item_id, $2, vote FROM trip_stop_votes WHERE user_id = $1
     ON CONFLICT DO NOTHING`, [guestId, userId]);
  await client.query('UPDATE trip_plan_messages SET user_id = $2 WHERE user_id = $1', [guestId, userId]);
  await client.query('UPDATE support_messages SET user_id = $2 WHERE user_id = $1', [guestId, userId]);
  await client.query('UPDATE trip_expense_settlements SET settled_by = $2 WHERE settled_by = $1', [guestId, userId]);
  await client.query(
    `INSERT INTO ai_usage (user_id, meter, day, count)
     SELECT $2, meter, day, count FROM ai_usage WHERE user_id = $1
     ON CONFLICT (user_id, meter, day) DO UPDATE SET count = ai_usage.count + EXCLUDED.count`, [guestId, userId]);
  // push_subscriptions: an endpoint is one browser, and the browser that held the guest
  // is the one logging in — the subscription follows it
  await client.query('UPDATE push_subscriptions SET user_id = $2 WHERE user_id = $1', [guestId, userId])
    .catch((err) => { if (err.code !== '42P01') throw err; }); // table exists only after migration 10
  // the guest's own checklist items, what they ticked, the stops they asked to be warned
  // about, their day pictures and their Google switches: all of these used to go down with
  // the guest row, or stay behind without a name
  for (const col of ['owner_id', 'assignee_id', 'done_by', 'created_by']) {
    await client.query(`UPDATE trip_checklist_items SET ${col} = $2 WHERE ${col} = $1`, [guestId, userId]);
  }
  await client.query(
    `INSERT INTO trip_checklist_ticks (item_id, user_id, done_at)
     SELECT item_id, $2, done_at FROM trip_checklist_ticks WHERE user_id = $1
     ON CONFLICT DO NOTHING`, [guestId, userId]);
  await client.query(
    `INSERT INTO weather_watches (user_id, item_id, checked_on, alerted, created_at)
     SELECT $2, item_id, checked_on, alerted, created_at FROM weather_watches WHERE user_id = $1
     ON CONFLICT DO NOTHING`, [guestId, userId]);
  await client.query('UPDATE trip_day_photos SET owner_id = $2 WHERE owner_id = $1', [guestId, userId]);
  await client.query('UPDATE trip_moments SET created_by = $2 WHERE created_by = $1', [guestId, userId]);
  await client.query(
    `UPDATE user_connectors SET user_id = $2 WHERE user_id = $1
      AND NOT EXISTS (SELECT 1 FROM user_connectors o WHERE o.user_id = $2 AND o.provider = user_connectors.provider)`, [guestId, userId]);
  await client.query('UPDATE users SET referred_by = $2 WHERE referred_by = $1 AND id <> $2', [guestId, userId]);
  // what the account said about the AI stands; what the guest said counts only if it said nothing
  await client.query(
    `UPDATE users u SET ai_ok = g.ai_ok, ai_ok_at = g.ai_ok_at FROM users g
      WHERE u.id = $2 AND g.id = $1 AND u.ai_ok IS NULL`, [guestId, userId]);
  await client.query('DELETE FROM users WHERE id = $1 AND is_guest', [guestId]);
}

module.exports = { GUEST_NAME, createGuest, claimGuest, mergeGuestInto, inTransaction };
