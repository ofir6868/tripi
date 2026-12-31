// What an automatic build has so far, for whoever is looking at the trip while it runs.
//
// The route is written to the trip in one go at the end, and until Dec 31 2026 that was the
// first anyone saw of it: the page said "building" over an empty trip for the 25 to 65
// seconds a build takes, and people left, reloaded, or came back to nothing. The build knows
// much more, much sooner: which area each day is in, after a few seconds what each day is
// about, a little later its stops. So it writes those down as it goes, on the trip itself
// (plan_state.progress, beside the claim building_at that says a build is running), and
// GET /api/trips/code/:code hands them to every page that has the trip open: the tab that
// started it, the same tab after a reload, the phone, a friend's.
//
// It is a picture of work under way, never the route: the stops are not checked against the
// map yet, and nothing reads it once the build is over. It goes with the claim: a finished
// build and a failed one both clear the two together, and one that died expires with it.
const CLAIM_MS = 5 * 60e3; // the platform ends a request at 300 s
const DAYS = 40;
const STOPS = 12;
const str = (v, n) => String(v ?? '').slice(0, n).trim();

// one build's notes: `note` takes what buildItinerary just learned and saves it, one write at
// a time. A write that finds the claim gone (the build is over) changes nothing.
function track(db, tripId, claim) {
  const got = { areas: [], days: {} };
  let running = null;
  let again = false;
  const save = async () => {
    do {
      again = false;
      await db.query(
        `UPDATE trips SET plan_state = jsonb_set(plan_state, '{progress}', $2::jsonb)
          WHERE id = $1 AND (plan_state->>'building_at')::bigint = $3::bigint`, [tripId, JSON.stringify(got), claim]);
    } while (again);
  };
  // `stops` with `from`-`to`: those days as they are now, whatever was noted for them before
  return function note({ areas, days, stops, from, to }) {
    if (areas) got.areas = areas.slice(0, 30).map((a) => ({ area: str(a.area, 60), from: +a.from, to: +a.to }));
    for (const d of days || []) {
      const n = +d.day;
      if (n > 0 && (got.days[n] || Object.keys(got.days).length < DAYS)) got.days[n] = { ...got.days[n], focus: str(d.focus, 80).replace(/\s+[—–-]\s+/g, ', ') };
    }
    if (stops) for (const n of Object.keys(got.days)) if (+n >= from && +n <= to) delete got.days[n].stops;
    for (const it of stops || []) {
      const n = +it.day_number;
      if (!(n > 0) || !str(it.title, 1) || (!got.days[n] && Object.keys(got.days).length >= DAYS)) continue;
      const day = got.days[n] = got.days[n] || {};
      day.stops = day.stops || [];
      if (day.stops.length < STOPS) day.stops.push([str(it.time_label, 5), str(it.title, 120)]);
    }
    if (running) { again = true; return; }
    // the build never waits for this, and never fails over it
    running = save().catch((err) => console.warn('build progress not saved:', err.message)).finally(() => { running = null; });
  };
}

// what a page is told: null when nothing is being built. The seconds are counted here, by the
// server's clock, so a phone whose clock is off by an hour still shows the right place in time.
function view(planState, now = Date.now()) {
  const at = Number(planState && planState.building_at) || 0;
  if (!at || now - at > CLAIM_MS) return null;
  const p = (planState && planState.progress) || {};
  return {
    seconds: Math.max(0, Math.round((now - at) / 1000)),
    areas: Array.isArray(p.areas) ? p.areas : [],
    days: Object.entries(p.days || {}).map(([n, d]) => ({
      day: +n, focus: d.focus || '', stops: (d.stops || []).map(([time, title]) => ({ time, title })).sort((a, b) => a.time.localeCompare(b.time)),
    })).sort((a, b) => a.day - b.day),
  };
}

module.exports = { track, view, CLAIM_MS };
