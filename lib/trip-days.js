// How many days a country gets (Ofir, Dec 23 2026: "תאפשר לערוך את הימים של כל מדינה",
// "כאילו את הכמות ימים"). The heading of a country in "כל הימים" carries − and +, and this
// decides which day that is and moves everything behind it.
//
// The first day keeps its date; the trip ends that many days later or earlier, and what
// comes after the country keeps its place in the plan. The other reading, "take the day from
// the next country", is a + here and a − there: two taps, and the end date is back.
//
// One more day: free, at the end of the country, and before the day the traveller leaves it
// when that day ends in a ride. One day less: nothing on it is ever deleted. A free day goes
// first; when there is none, the day that is easiest to do without is folded into the day
// beside it, in the same town when there is one: its stops, costs, pictures and notes move
// there. A day that crosses a border belongs to the country it arrives in and never goes.
//
// `plan` is pure (tools/trip-days-check.js). `change` and `restore` run inside the caller's
// transaction.
'use strict';

const bases = require('../public/js/trip-bases.js');
const { MAX_TRIP_DAYS } = require('./trip-length');
const { areasCoverTrip, cleanPlanState } = require('./trips');

const TRAVEL = 'נסיעה';
const minute = (it) => { const m = /(\d{1,2}):(\d{2})/.exec(String(it.time_label || '')); return m ? +m[1] * 60 + +m[2] : null; };

// the days in one country in a row: [{ cc, from, to }]
function stays(trip, items) {
  const by = bases.countries(trip, items);
  const out = [];
  for (let d = 1; d < by.length; d++) {
    const last = out[out.length - 1];
    if (last && last.cc === by[d].cc) last.to = d; else out.push({ cc: by[d].cc, from: d, to: d, crossed: !!by[d].from });
  }
  return out;
}

const listOf = (items, d) => {
  const list = items.filter((it) => it.day_number === d);
  return list.some((it) => minute(it) != null) ? list.slice().sort((a, b) => (minute(a) ?? 1e4) - (minute(b) ?? 1e4)) : list;
};

// where a new day goes: the number it will have
function placeFor(trip, items, stay) {
  const last = listOf(items, stay.to);
  const leaves = last.length && last[last.length - 1].category === TRAVEL;
  return leaves && stay.to > stay.from ? stay.to : stay.to + 1;
}

// which day goes and into which: { day, into }, or null when the country has none to give
function dayToDrop(trip, items, hotels, stay) {
  const first = stay.crossed ? stay.from + 1 : stay.from;
  if (stay.to === stay.from || first > stay.to) return null;
  const beds = bases.compute(trip, items);
  const bed = (d) => beds.findIndex((b) => d >= b.from && d <= b.to);
  const town = (d) => { const i = bed(d); return i < 0 ? beds.length - 1 : i; };
  const near = (d) => [d - 1, d + 1].filter((x) => x >= stay.from && x <= stay.to);
  let best = null;
  for (let d = first; d <= stay.to; d++) {
    const list = listOf(items, d);
    const same = near(d).filter((x) => town(x) === town(d));
    const cost = (list.length ? 100 + list.length * 2 : 0)
      + (list.some((it) => it.category === TRAVEL) ? 60 : 0)
      + (list.length && (d === 1 || d === trip.days) ? 50 : 0)
      + (list.length && !same.length ? 40 : 0)
      + (hotels.some((h) => h.night_start === d && h.night_end === d) ? 30 : 0)
      - d / 1000;
    if (!best || cost < best.cost) best = { cost, day: d, into: same.length ? same[0] : near(d)[0] };
  }
  return best && { day: best.day, into: best.into };
}

// The trip after the change, worked out on copies: { days, order, items, hotels, folded, day }
// `order[i]` = the old day that is now day i+1, null for a new one; `goes` = old day → the
// new number of the day it is on now.
function plan({ trip, items, hotels = [] }, from, want) {
  const start = stays(trip, items).find((s) => s.from === from);
  if (!start) return null;
  let t = { ...trip };
  let its = items.map((it) => ({ ...it }));
  let hs = hotels.map((h) => ({ ...h }));
  let order = Array.from({ length: trip.days }, (_, i) => i + 1);
  const goes = new Map(order.map((d) => [d, d]));
  let day = null; // the last day added, or the one a day was folded into
  const folded = new Set();
  for (let guard = 0; guard < MAX_TRIP_DAYS; guard++) {
    const stay = stays(t, its).find((s) => s.from === from);
    const has = stay ? stay.to - stay.from + 1 : 0;
    if (!stay || has === want) break;
    if (has < want) {
      if (t.days >= MAX_TRIP_DAYS) break;
      const p = placeFor(t, its, stay);
      const up = (d) => (d >= p ? d + 1 : d);
      its.forEach((it) => { it.day_number = up(it.day_number); });
      hs.forEach((h) => { h.night_start = up(h.night_start); h.night_end = up(h.night_end); });
      for (const [k, v] of goes) goes.set(k, up(v));
      order = [...order.slice(0, p - 1), null, ...order.slice(p - 1)];
      t = { ...t, days: t.days + 1 };
      day = p;
    } else {
      const drop = dayToDrop(t, its, hs, stay);
      if (!drop) break;
      const g = drop.day;
      const on = (d) => { const x = d === g ? drop.into : d; return x > g ? x - 1 : x; };
      its.forEach((it) => { if (it.day_number === g) folded.add(it.id); it.day_number = on(it.day_number); });
      const lastNight = Math.max(t.days - 2, 1);
      hs.forEach((h) => {
        let a = h.night_start > g ? h.night_start - 1 : h.night_start;
        let b = h.night_end >= g ? h.night_end - 1 : h.night_end;
        // a bed for that night alone stays in its country, on the night of the day it joined
        if (b < a) a = b = on(g);
        h.night_start = Math.min(Math.max(a, 1), lastNight);
        h.night_end = Math.min(Math.max(b, h.night_start), lastNight);
      });
      for (const [k, v] of goes) goes.set(k, on(v));
      order = order.filter((_, i) => i !== g - 1);
      t = { ...t, days: t.days - 1 };
      day = on(g);
    }
  }
  if (t.days === trip.days) return null;
  return { days: t.days, order, goes, items: its, hotels: hs, folded: [...folded], day };
}

// a day's name goes with it; a day that is folded leaves its own to the day it joined, when
// that one has none
function moveNames(names, order, goes) {
  if (!names || typeof names !== 'object') return null;
  const out = {};
  order.forEach((old, i) => { if (old && names[old]) out[i + 1] = names[old]; });
  for (const [old, now] of goes) if (names[old] && !order.includes(old) && !out[now]) out[now] = names[old];
  return Object.keys(out).length ? out : null;
}

function moveAreas(areas, order) {
  const out = [];
  let was = null;
  order.forEach((old, i) => {
    was = (old && areas.find((a) => old >= a.from && old <= a.to)) || was || areas[0];
    const last = out[out.length - 1];
    if (last && last.area === was.area) last.to = i + 1; else out.push({ ...was, from: i + 1, to: i + 1 });
  });
  return out;
}

const READ = "SELECT id, days, start_date, destinations, day_titles, day_names, plan_state->'areas' AS areas FROM trips WHERE id = $1 FOR UPDATE";

async function writeRows(q, table, tripId, col, rows) {
  if (!rows.length) return;
  await q.query(
    `UPDATE ${table} t SET ${col} = m.v FROM unnest($2::int[], $3::int[]) AS m(id, v) WHERE t.trip_id = $1 AND t.id = m.id`,
    [tripId, rows.map((r) => r[0]), rows.map((r) => r[1])]);
}
// rows keyed by (trip, day) step aside first, so none meets the key of the day it moves to
async function writeKeyed(q, tripId, goes, gone) {
  await q.query('DELETE FROM trip_day_recs WHERE trip_id = $1 AND day_number = ANY($2::int[])', [tripId, gone]);
  const pairs = [...goes].filter(([a, b]) => a !== b && !gone.includes(a));
  if (pairs.length) {
    await q.query(
      `UPDATE trip_day_recs t SET day_number = m.b + 100000 FROM unnest($2::int[], $3::int[]) AS m(a, b)
       WHERE t.trip_id = $1 AND t.day_number = m.a`, [tripId, pairs.map((p) => p[0]), pairs.map((p) => p[1])]);
    await q.query('UPDATE trip_day_recs SET day_number = day_number - 100000 WHERE trip_id = $1 AND day_number > 100000', [tripId]);
  }
}
async function setTrip(q, tripId, { days, titles, names, areas }) {
  await q.query(
    `UPDATE trips SET days = $2, day_titles = $3, day_names = $4,
            end_date = CASE WHEN start_date IS NULL THEN NULL ELSE start_date + ($2::int - 1) END
     WHERE id = $1`, [tripId, days, titles, names]);
  if (areas) await q.query("UPDATE trips SET plan_state = jsonb_set(plan_state, '{areas}', $2::jsonb) WHERE id = $1", [tripId, JSON.stringify(areas)]);
}
// a picture is on a day once: the same one already there wins
async function movePhotos(q, tripId, rows) {
  if (!rows.length) return;
  const ids = rows.map((r) => r[0]); const to = rows.map((r) => r[1]);
  await q.query(
    `DELETE FROM trip_day_photos p USING unnest($2::int[], $3::int[]) AS m(id, v), trip_day_photos o
      LEFT JOIN unnest($2::int[], $3::int[]) AS n(id, v) ON n.id = o.id
     WHERE p.trip_id = $1 AND p.id = m.id AND o.trip_id = $1 AND o.file_id = p.file_id AND o.id < p.id AND COALESCE(n.v, o.day_number) = m.v`, [tripId, ids, to]);
  await q.query('UPDATE trip_day_photos SET day_number = day_number + 100000 WHERE trip_id = $1 AND id = ANY($2::int[])', [tripId, ids]);
  await writeRows(q, 'trip_day_photos', tripId, 'day_number', rows);
}

async function read(q, tripId) {
  const { rows: [trip] } = await q.query(READ, [tripId]);
  if (!trip) return null;
  trip.days = Math.max(parseInt(trip.days, 10) || 1, 1);
  const all = async (sql) => (await q.query(sql, [tripId])).rows;
  return {
    trip,
    items: await all('SELECT id, day_number, time_label, title, category, area, place_query, lat, lon, transit FROM trip_items WHERE trip_id = $1 ORDER BY day_number, sort_order, id'),
    hotels: await all('SELECT id, name, night_start, night_end, status FROM trip_hotels WHERE trip_id = $1 ORDER BY night_start, id'),
    expenses: await all('SELECT id, day_number FROM trip_expenses WHERE trip_id = $1 AND day_number IS NOT NULL'),
    photos: await all('SELECT id, day_number FROM trip_day_photos WHERE trip_id = $1'),
  };
}

// `was` is the count the traveller saw: when the trip has changed under them, nothing moves
async function change(q, tripId, { from, was, days: want }) {
  const T = await read(q, tripId);
  if (!T) return { error: 'not_found' };
  const stay = stays(T.trip, T.items).find((s) => s.from === from);
  if (!stay || stay.to - stay.from + 1 !== was) return { stale: true };
  const p = plan(T, from, want);
  if (!p) return { same: true };
  const day = (d) => p.goes.get(Math.min(Math.max(d, 1), T.trip.days));
  // every row, the ones that stayed too: day 5 after the change is not the day 5 of before,
  // and the undo must know which of the two a row stood on
  const stood = (rows, now) => rows.map((r) => [r.id, r.day_number, now(r)]);
  const items = stood(T.items, (r) => p.items.find((x) => x.id === r.id).day_number);
  const expenses = stood(T.expenses, (r) => day(r.day_number));
  const photos = stood(T.photos, (r) => day(r.day_number));
  const hotels = p.hotels.map((h, i) => [h.id, T.hotels[i].night_start, T.hotels[i].night_end, h.night_start, h.night_end]);
  const areas = areasCoverTrip(T.trip.areas, T.trip.days) ? moveAreas(T.trip.areas, p.order) : null;
  const pairs = (rows) => rows.filter((r) => r[1] !== r[2]).map((r) => [r[0], r[2]]);
  await writeRows(q, 'trip_items', tripId, 'day_number', pairs(items));
  await writeRows(q, 'trip_expenses', tripId, 'day_number', pairs(expenses));
  await movePhotos(q, tripId, pairs(photos));
  await writeRows(q, 'trip_hotels', tripId, 'night_start', hotels.map((h) => [h[0], h[3]]));
  await writeRows(q, 'trip_hotels', tripId, 'night_end', hotels.map((h) => [h[0], h[4]]));
  const gone = [...p.goes.keys()].filter((d) => !p.order.includes(d));
  await writeKeyed(q, tripId, p.goes, gone);
  await setTrip(q, tripId, {
    days: p.days, titles: moveNames(T.trip.day_titles, p.order, p.goes), names: moveNames(T.trip.day_names, p.order, p.goes),
    areas: areas && areas.length <= 12 ? areas : null,
  });
  // what was ordered for a date that is now another one
  const dated = !!T.trip.start_date;
  const ordered = dated ? hotels.filter(([id, a, z, a1, z1]) => (a !== a1 || z !== z1) && T.hotels.find((h) => h.id === id).status === 'booked').length
    + items.filter(([id, a, b]) => { if (a === b) return false; const t = T.items.find((x) => x.id === id).transit; return t && (t.booking || t.number); }).length : 0;
  return {
    days: p.days, day: p.days > T.trip.days ? p.day : null, folded: p.folded.length, ordered,
    into: [...new Set(p.items.filter((it) => p.folded.includes(it.id)).map((it) => it.day_number))],
    // everything `restore` needs to put it back: which row stood where, and where it went
    back: {
      days: T.trip.days, now: p.days, order: p.order, items, expenses, photos, hotels,
      titles: T.trip.day_titles || null, names: T.trip.day_names || null, areas: areas ? T.trip.areas : null,
    },
  };
}

// the undo: every row goes back to where it stood, unless somebody moved it since; one that
// was added meanwhile goes with the day it was put on
async function restore(q, tripId, back) {
  const int = (v) => Number.isInteger(v) && v >= 0 && v <= 2 ** 31 - 1;
  const b = back && typeof back === 'object' ? back : {};
  const rows = (v, n) => (Array.isArray(v) ? v : []).slice(0, 5000).filter((r) => Array.isArray(r) && r.length === n && r.every(int));
  if (!int(b.days) || b.days < 1 || b.days > MAX_TRIP_DAYS || !Array.isArray(b.order)
    || b.order.length !== b.now || !b.order.every((d) => d === null || (int(d) && d >= 1 && d <= b.days))) return { error: 'bad' };
  const T = await read(q, tripId);
  if (!T) return { error: 'not_found' };
  if (T.trip.days !== b.now) return { stale: true };
  // the day each day of today becomes: a day that was added goes to the one before it
  const goes = new Map();
  b.order.forEach((old, i) => goes.set(i + 1, old || goes.get(i) || 1));
  const at = (d) => Math.min(Math.max(goes.get(d) || 1, 1), b.days);
  const put = (list, stood) => {
    const m = new Map(rows(stood, 3).map((r) => [r[0], r]));
    return list.map((r) => { const s = m.get(r.id); return [r.id, s && s[2] === r.day_number ? Math.min(Math.max(s[1], 1), b.days) : at(r.day_number)]; });
  };
  await writeRows(q, 'trip_items', tripId, 'day_number', put(T.items, b.items));
  await writeRows(q, 'trip_expenses', tripId, 'day_number', put(T.expenses, b.expenses));
  await movePhotos(q, tripId, put(T.photos, b.photos));
  const lastNight = Math.max(b.days - 1, 1);
  const stood = new Map(rows(b.hotels, 5).map((r) => [r[0], r]));
  const nights = T.hotels.map((h) => {
    const s = stood.get(h.id);
    const [a, z] = s && s[3] === h.night_start && s[4] === h.night_end ? [s[1], s[2]] : [at(h.night_start), at(h.night_end)];
    const start = Math.min(Math.max(a, 1), lastNight);
    return [h.id, start, Math.min(Math.max(z, start), lastNight)];
  });
  await writeRows(q, 'trip_hotels', tripId, 'night_start', nights.map((n) => [n[0], n[1]]));
  await writeRows(q, 'trip_hotels', tripId, 'night_end', nights.map((n) => [n[0], n[2]]));
  await writeKeyed(q, tripId, new Map([...goes].map(([a]) => [a, at(a)])), b.order.map((d, i) => (d ? 0 : i + 1)).filter(Boolean));
  const key = (k) => /^\d{1,3}$/.test(k) && +k >= 1 && +k <= b.days;
  const some = (o) => (Object.keys(o).length ? o : null);
  const titles = some(Object.fromEntries(Object.entries(b.titles || {}).filter(([k, v]) => key(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, v.slice(0, 40)])));
  const names = some(Object.fromEntries(Object.entries(b.names || {}).filter(([k, v]) => key(k) && v && typeof v.t === 'string').map(([k, v]) => [k, { t: v.t.slice(0, 60), a: int(v.a) ? v.a : 0 }])));
  const areas = b.areas ? cleanPlanState({ areas: b.areas }).areas : null;
  await setTrip(q, tripId, { days: b.days, titles, names, areas: areas && areasCoverTrip(areas, b.days) ? areas : null });
  return { days: b.days };
}

module.exports = { stays, plan, change, restore, moveNames, moveAreas };
