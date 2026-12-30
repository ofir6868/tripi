// One trip, one writer at a time: the first thing a transaction that writes to a trip does
// after BEGIN is take the trip's own row.
//
// On 2026-12-27 the planning chat was opened twice at once and one of the two failed with
// "deadlock detected". Every row that belongs to a trip (a message, a stop, a hotel) holds a
// share of the trip's row through its foreign key the moment it is written. Both openings
// wrote their message first and asked for the trip afterwards, FOR UPDATE, which refuses any
// share: each waited for the other's. The same goes for two saves that reach the stops and
// the trip in opposite order (an approved card, a day moved in "כל הימים").
//
// Taken first, there is no second order to disagree with: the later one waits, and then
// reads what the earlier one left. FOR NO KEY UPDATE and not FOR UPDATE, so a plain write
// beside it (a stop added by hand, a query of the same request on another connection) is not
// held up. Whoever needs a user's row as well takes it after the trips (lib/guest.js,
// lib/delete-account.js).
//
// → the row, or null when the trip is gone. `cols` is written in the code, never by a user.
async function lockTrip(client, tripId, cols = 'id') {
  const { rows } = await client.query(`SELECT ${cols} FROM trips WHERE id = $1 FOR NO KEY UPDATE`, [tripId]);
  return rows[0] || null;
}

// every trip a person is on, in one order
async function lockTripsOf(client, userId) {
  await client.query(
    `SELECT id FROM trips WHERE owner_id = $1 OR id IN (SELECT trip_id FROM trip_participants WHERE user_id = $1)
        OR id IN (SELECT trip_id FROM trip_own_devices WHERE user_id = $1)
      ORDER BY id FOR NO KEY UPDATE`, [userId]);
}

module.exports = { lockTrip, lockTripsOf };
