// The maker's own way back to a trip: a link they send themselves.
//
// Nearly everyone who builds a trip is a guest, so the trip opens for editing in one browser
// only, and often that is Instagram's. In 45 days 69 people made a trip and 10 of them came
// back on another day (2026-12-30). The friends' link opens the same trip to read. This one
// opens it as its maker's, on any device, with no account:
//
//   /trip/123456#mine=KEY     KEY is 32 random bytes; the database holds only its SHA-256
//
// It is a key, so:
//   · it stands after the #: a browser never sends that part. Not to us (so to no log), not to
//     WhatsApp's preview, not in a referrer. js/page-shell.js takes it off the address bar before
//     anything else on the page runs, analytics included.
//   · it opens one trip and no person. Whoever holds it is written down as another device of
//     this trip's maker (trip_own_devices) under an identity of their own: the one their browser
//     already has, trips and all, or a new guest. Nobody's sign-in is handed over.
//   · it opens nothing by being read: only the page's own request does, and it can be used again.
//   · it is a guest's. Once the maker has an account, the account is the way in: the link then
//     asks them to sign in, and none with a key in it is made any more. Devices it had already
//     opened stay, and the people screen lists them; taking one off ends the link too.
//   · a device cannot delete the trip, only leave it: a link forwarded by mistake must not cost
//     anyone their trip (routes/trips.js).
const crypto = require('crypto');
const { inTransaction, createGuest } = require('./guest');
const { keepingMoney } = require('./people-names');
const { lockTrip } = require('./trip-lock');

const KEY_SHAPE = /^[\w-]{43}$/;
const KEY_DAYS = 400; // as long as a guest's own browser is remembered (lib/way-back.js)
const KEEP = 40;      // links one trip can have out at once; the oldest goes first
const hash = (key) => crypto.createHash('sha256').update(key).digest('hex');

// → a new key for this trip, or null when its maker has an account and needs none
async function mint(pool, trip) {
  const { rows: [owner] } = await pool.query('SELECT is_guest FROM users WHERE id = $1', [trip.owner_id]);
  if (!owner || !owner.is_guest) return null;
  const key = crypto.randomBytes(32).toString('base64url');
  await pool.query('INSERT INTO trip_own_keys (key_hash, trip_id) VALUES ($1, $2)', [hash(key), trip.id]);
  await pool.query(
    `DELETE FROM trip_own_keys WHERE trip_id = $1 AND (created_at < now() - $2::int * interval '1 day'
       OR key_hash NOT IN (SELECT key_hash FROM trip_own_keys WHERE trip_id = $1 ORDER BY created_at DESC LIMIT ${KEEP}))`, [trip.id, KEY_DAYS]);
  return key;
}

// Somebody opened the link. `user` is who their browser already is, or null.
// → { as: 'owner' | 'friend' | 'device', first, user?, trip }   user: a guest made just now
//   { as: 'account', trip }  the maker has an account: sign in
//   { as: 'nobody', trip }   no such key (any more)
//   null                     no such trip
async function open(pool, code, key, user) {
  return inTransaction(pool, async (client) => {
    const { rows: [trip] } = await client.query(
      `SELECT t.id, t.owner_id, t.created_at, u.is_guest FROM trips t LEFT JOIN users u ON u.id = t.owner_id WHERE t.share_code = $1`, [code]);
    if (!trip) return null;
    if (user && user.id === trip.owner_id) return { as: 'owner', trip };
    await lockTrip(client, trip.id);
    if (user) {
      const { rows: [on] } = await client.query(
        `SELECT EXISTS (SELECT 1 FROM trip_participants WHERE trip_id = $1 AND user_id = $2) AS friend,
                EXISTS (SELECT 1 FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2) AS device`, [trip.id, user.id]);
      if (on.friend) return { as: 'friend', trip }; // edits already, and under their own name
      if (on.device) return { as: 'device', first: false, trip };
    }
    if (trip.owner_id && !trip.is_guest) return { as: 'account', trip };
    const { rows: [good] } = trip.owner_id && KEY_SHAPE.test(key || '') ? await client.query(
      `SELECT 1 FROM trip_own_keys WHERE key_hash = $1 AND trip_id = $2 AND created_at > now() - $3::int * interval '1 day'`,
      [hash(key), trip.id, KEY_DAYS]) : { rows: [] };
    if (!good) return { as: 'nobody', trip };
    const made = user ? null : await createGuest(client);
    await client.query('INSERT INTO trip_own_devices (trip_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [trip.id, (user || made).id]);
    return { as: 'device', first: true, user: made, trip };
  });
}

// "שמירת הטיול" on one of the maker's devices, with an account: a trip that has a name on it
// belongs to that name. The guest who built it stays on as a device, so the browser it was
// built in keeps opening it. Only from a guest: an account's trip never changes hands here.
async function settle(pool, trip, userId) {
  if (!trip.owner_id || trip.owner_id === userId) return false;
  const from = trip.owner_id;
  return inTransaction(pool, async (client) => {
    const now = await lockTrip(client, trip.id, 'owner_id');
    const { rows: [ok] } = await client.query(
      `SELECT 1 FROM users g, users a, trip_own_devices d
        WHERE g.id = $1 AND g.is_guest AND a.id = $2 AND NOT a.is_guest AND d.trip_id = $3 AND d.user_id = $2`, [from, userId, trip.id]);
    if (!ok || !now || now.owner_id !== from) return false;
    await keepingMoney(client, [from, userId], async () => {
      await client.query('UPDATE trips SET owner_id = $2 WHERE id = $1', [trip.id, userId]);
      await client.query('DELETE FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2', [trip.id, userId]);
      await client.query('INSERT INTO trip_own_devices (trip_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [trip.id, from]);
      // what the maker ticked, wrote for themselves and voted is read under the owner's id
      for (const col of ['owner_id', 'assignee_id', 'done_by', 'created_by']) {
        await client.query(`UPDATE trip_checklist_items SET ${col} = $3 WHERE trip_id = $1 AND ${col} = $2`, [trip.id, from, userId]);
      }
      await client.query(
        `INSERT INTO trip_checklist_ticks (item_id, user_id, done_at)
         SELECT k.item_id, $3, k.done_at FROM trip_checklist_ticks k JOIN trip_checklist_items i ON i.id = k.item_id
          WHERE i.trip_id = $1 AND k.user_id = $2 ON CONFLICT DO NOTHING`, [trip.id, from, userId]);
      await client.query(
        `INSERT INTO trip_stop_votes (item_id, user_id, vote)
         SELECT v.item_id, $3, v.vote FROM trip_stop_votes v JOIN trip_items i ON i.id = v.item_id
          WHERE i.trip_id = $1 AND v.user_id = $2 ON CONFLICT DO NOTHING`, [trip.id, from, userId]);
      await client.query('DELETE FROM trip_stop_votes WHERE user_id = $2 AND item_id IN (SELECT id FROM trip_items WHERE trip_id = $1)', [trip.id, from]);
      await client.query('DELETE FROM trip_checklist_ticks WHERE user_id = $2 AND item_id IN (SELECT id FROM trip_checklist_items WHERE trip_id = $1)', [trip.id, from]);
    }, { from, to: userId });
    return true;
  });
}

module.exports = { mint, open, settle, KEY_SHAPE };
