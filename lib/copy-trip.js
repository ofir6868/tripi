// One trip's stops and hotels, copied into another. Two doors use it: "העתקה לעצמי" on a trip
// page (routes/trips.js clone) and "לפתוח את המסלול כטיול שלי" on a public itinerary page
// (routes/guide-trips.js). `money`: this person already had the right to see the private
// numbers; anyone else gets the route and none of them.
async function copyStops(client, to, from, { money = false } = {}) {
  // in the source's own order, so the new ids run the way the old ones did (copyDayNames)
  await client.query(
    `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id, cost, transit, sort_order)
     SELECT $1, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id,
            CASE WHEN $3 THEN cost ELSE NULL END,
            -- a leg keeps its route, hours and number (lib/transit.js); what only the
            -- trip's own people may see goes with them alone, and the ticket files stay
            -- on the trip they were attached to
            CASE WHEN $3 THEN transit - 'tickets' ELSE transit - 'tickets' - 'booking' - 'seat' - 'baggage' - 'notes' END, sort_order
     FROM trip_items WHERE trip_id = $2 ORDER BY id`,
    [to, from, !!money]
  );
}

async function copyHotels(client, to, from, { money = false } = {}) {
  await client.query(
    `INSERT INTO trip_hotels (trip_id, name, night_start, night_end, status, stars, lat, lon, price_total, link, note, photo, ref)
     SELECT $1, name, night_start, night_end, status, stars, lat, lon,
            CASE WHEN $3 THEN price_total ELSE NULL END, link,
            CASE WHEN $3 THEN note ELSE NULL END, photo, ref
     FROM trip_hotels WHERE trip_id = $2`,
    [to, from, !!money]
  );
}

// The days' short names hang on a stop's id (lib/day-names.js), so a copy that drops them
// asks the model for names the source already has. Each one moves to its stop's copy.
async function copyDayNames(client, to, from) {
  const { rows: [src] } = await client.query('SELECT day_names FROM trips WHERE id = $1', [from]);
  const names = (src && src.day_names) || {};
  if (!Object.keys(names).length) return;
  const ids = async (trip) => (await client.query('SELECT id FROM trip_items WHERE trip_id = $1 ORDER BY id', [trip])).rows.map((r) => r.id);
  const [was, now] = [await ids(from), await ids(to)];
  const out = {};
  for (const [day, n] of Object.entries(names)) {
    const at = n ? was.indexOf(n.a) : -1;
    if (at >= 0 && now[at]) out[day] = { ...n, a: now[at] };
  }
  await client.query('UPDATE trips SET day_names = $2 WHERE id = $1', [to, JSON.stringify(out)]);
}

module.exports = { copyStops, copyHotels, copyDayNames };
