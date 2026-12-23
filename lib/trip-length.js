// How long a trip can be, and what changing its length does — one place (2026-12-16).
//
// The ceiling used to be 60 days, written out in eight places, and six of the ten people
// who chose more than a month stopped exactly at it: the classic big trip — four months,
// half a year — could not be made at all. A trip now runs up to a year. And the length is
// changed from the trip page itself (routes/trips.js PUT /length), not only by asking the
// chat, through the same rules here, so "longer" and "shorter" mean one thing everywhere.
//
// LONG_TRIP_DAYS: past a month a trip is built as a frame — its legs, the move between
// them and a few landmarks the model chooses — with each leg's days filled on request
// (routes/plan.js). Nobody reads four stops a day for half a year, and building them all
// up front would cost a whole day's builds before the traveller had seen one leg.
'use strict';

const MAX_TRIP_DAYS = 365;
const LONG_TRIP_DAYS = 30;

const clampDays = (n, dflt = 1) => Math.min(Math.max(parseInt(n, 10) || dflt, 1), MAX_TRIP_DAYS);

// the day→area split follows a new length: the last leg reaches the new end (a longer
// trip is more time in the place it ends in — the one guess that moves nothing), and a
// shorter trip cuts the leg it now ends in and drops the ones after it
function fitAreas(areas, days) {
  const list = (Array.isArray(areas) ? areas : [])
    .filter((a) => a && a.from <= days)
    .map((a) => ({ ...a, to: Math.min(a.to, days) }));
  if (list.length) list[list.length - 1].to = days;
  return list;
}

// what a trip cut to `days` would lose: the days past the end that have stops, and the
// hotels whose nights fall wholly after its last night
async function overflow(client, tripId, days) {
  const lastNight = Math.max(days - 1, 1);
  const { rows: stops } = await client.query(
    `SELECT day_number, COUNT(*)::int AS n FROM trip_items WHERE trip_id = $1 AND day_number > $2
     GROUP BY day_number ORDER BY day_number`, [tripId, days]);
  const { rows: hotels } = await client.query(
    'SELECT id, name, night_start, night_end FROM trip_hotels WHERE trip_id = $1 AND night_end > $2', [tripId, lastNight]);
  return {
    days: stops.map((r) => r.day_number),
    stops: stops.reduce((s, r) => s + r.n, 0),
    hotels: hotels.filter((h) => h.night_start > lastNight).map((h) => h.name),
    trimmed: hotels.filter((h) => h.night_start <= lastNight).map((h) => h.name),
  };
}

// the stored split, fitted to the trip's length as it is now — every path that changes
// the length calls this, or day-recs would find a split that no longer covers the trip
// (lib/trips.js areasCoverTrip) and the chat would plan legs past the last day
async function refitAreas(client, tripId, days) {
  await client.query(
    `UPDATE trips SET plan_state = jsonb_set(plan_state, '{areas}', $2::jsonb)
     WHERE id = $1 AND jsonb_typeof(plan_state->'areas') = 'array' AND jsonb_array_length(plan_state->'areas') > 0`,
    [tripId, JSON.stringify(fitAreas(await currentAreas(client, tripId), days))]);
}
async function currentAreas(client, tripId) {
  const { rows: [r] } = await client.query("SELECT plan_state->'areas' AS areas FROM trips WHERE id = $1", [tripId]);
  return r && Array.isArray(r.areas) ? r.areas : [];
}

// Sets a trip's length, keeping its first day. A trip grows with empty days at its end.
// A trip that would lose stops or a hotel refuses (returns { conflict }) unless `drop`
// says the traveller saw what goes and chose it: then the stops past the end go, a hotel
// that starts after the last night goes, and one that runs past it ends on it.
// Runs inside the caller's transaction.
async function setLength(client, tripId, days, { drop = false } = {}) {
  const { rows: [cur] } = await client.query('SELECT days FROM trips WHERE id = $1 FOR UPDATE', [tripId]);
  if (!cur) return { error: 'not_found' };
  const prev = Math.max(parseInt(cur.days, 10) || 1, 1);
  if (days === prev) return { days, same: true };
  if (days < prev) {
    const off = await overflow(client, tripId, days);
    if ((off.stops || off.hotels.length || off.trimmed.length) && !drop) return { conflict: off };
    const lastNight = Math.max(days - 1, 1);
    const ids = async (sql, n) => (await client.query(sql, [tripId, n])).rows.map((r) => r.id);
    // the reminders of what goes, go with it (required here: moments and this file meet in lib/trips.js)
    await require('./moments').retire(client, tripId, {
      items: await ids('SELECT id FROM trip_items WHERE trip_id = $1 AND day_number > $2', days),
      hotels: await ids('SELECT id FROM trip_hotels WHERE trip_id = $1 AND night_start > $2', lastNight),
    });
    await client.query('DELETE FROM trip_items WHERE trip_id = $1 AND day_number > $2', [tripId, days]);
    await client.query('DELETE FROM trip_hotels WHERE trip_id = $1 AND night_start > $2', [tripId, lastNight]);
    await dropDayNames(client, tripId, days);
    await client.query('UPDATE trip_hotels SET night_end = $2 WHERE trip_id = $1 AND night_end > $2', [tripId, lastNight]);
    await client.query('UPDATE trip_expenses SET day_number = NULL WHERE trip_id = $1 AND day_number > $2', [tripId, days]);
  }
  // the free-day picks are worked out for the days as they were
  await client.query('DELETE FROM trip_day_recs WHERE trip_id = $1', [tripId]);
  await client.query(
    `UPDATE trips SET days = $2,
            end_date = CASE WHEN start_date IS NULL THEN NULL ELSE start_date + ($2 - 1) END
     WHERE id = $1`, [tripId, days]);
  await refitAreas(client, tripId, days);
  return { days, prev };
}

// a day that is gone takes its name with it: made longer again, the trip used to show the
// deleted day's name over an empty one
async function dropDayNames(client, tripId, days) {
  for (const col of ['day_titles', 'day_names']) {
    await client.query(
      `UPDATE trips SET ${col} = (SELECT COALESCE(jsonb_object_agg(k, v), '{}'::jsonb) FROM jsonb_each(${col}) AS e(k, v) WHERE k !~ '^[0-9]+$' OR k::int <= $2)
        WHERE id = $1 AND jsonb_typeof(${col}) = 'object'`, [tripId, days]);
  }
}

module.exports = { MAX_TRIP_DAYS, LONG_TRIP_DAYS, clampDays, fitAreas, refitAreas, currentAreas, dropDayNames, overflow, setLength };
