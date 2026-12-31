const express = require('express');
const { unrealPlaces, notFoundText } = require('../lib/real-place');
const { spendOne } = require('../lib/ai-ip-cap');
const { MAX_TRIP_DAYS, clampDays, setLength } = require('../lib/trip-length');
const tripDays = require('../lib/trip-days');
const { lockTrip } = require('../lib/trip-lock');
const arrivalFit = require('../lib/arrival-fit');
const { keepAlive } = require('../lib/background');
const { pool, readTogether, lit } = require('../lib/db');
const { authRequired, authOptional, isAdmin } = require('../lib/auth');
const { tripNames } = require('../lib/people-names');
const { inTransaction } = require('../lib/guest');
const { setBudget, NoRate } = require('../lib/trip-currency');
const {
  uniqueShareCode, tripFields, newInviteToken, isParticipant, tripWithEditAuth,
  viewerSafeItems, viewerSafeHotels, numOrNull, moneyOrNull, cleanDestinations, cleanPlanState,
  isJunkStopTitle, JUNK_STOP_ERROR, areasCoverTrip,
} = require('../lib/trips');
const ownLink = require('../lib/own-link');
const { copyStops, copyHotels } = require('../lib/copy-trip');
const { rateLimiter, codeMissLimit, codeMiss, CODE_MISS_ERROR } = require('../lib/rate-limit');
const { notifyTripAsync } = require('../lib/push');
const { verifyPlaces } = require('../lib/places');
const buildProgress = require('../lib/build-progress');
const draftNudge = require('../lib/draft-nudge');
const planActions = require('../lib/plan-actions');
const fx = require('../lib/fx');
const FX = require('../public/js/fx-currencies');

const { cleanTransit, retimed } = require('../lib/transit');
const moments = require('../lib/moments');
// an hour is kept as HH:MM: "09:00:00" loses its seconds, a word ("בערב") stays a word
const hour = (v) => (v ? String(v).trim().replace(/^(\d{1,2}:\d{2}):\d{2}(\.\d+)?$/, '$1').slice(0, 40) || null : null);
// a trip's emoji: 1–8 code points, none of them ASCII (so no <, >, quotes or &)
function cleanTripEmoji(v) {
  if (typeof v !== 'string') return null;
  const cps = [...v.trim()];
  if (!cps.length || cps.length > 8 || cps.some((c) => c.codePointAt(0) < 0x80)) return null;
  return cps.join('');
}
// a cover photo: an https address, nothing that ends an attribute or a CSS url()
function cleanCoverUrl(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^https:\/\/[^\s"'<>()\\]{1,1000}$/.test(s) ? s : null;
}

const router = express.Router();

// the 6-digit share code is the only thing protecting unpublished trips, so codes
// must not be enumerable. Only *missed* lookups count — typos are rare and page
// loads of real trips never touch the counter, but a scanner burns out in seconds.


router.get('/api/trips/suggested', async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${tripFields} FROM trips WHERE is_public = true AND NOT is_draft ORDER BY likes DESC, id LIMIT 16`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.get('/api/trips/search', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json([]);
    if (/^\d{6}$/.test(q)) {
      await codeMissLimit.prime(req.ip);
      if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
      const { rows } = await pool.query(`SELECT ${tripFields} FROM trips WHERE share_code = $1`, [q]);
      if (!rows.length) codeMiss(req);
      return res.json(rows);
    }
    const { rows } = await pool.query(
      `SELECT ${tripFields} FROM trips
       WHERE is_public = true AND NOT is_draft AND (title ILIKE $1 OR destination ILIKE $1 OR country ILIKE $1)
       ORDER BY id LIMIT 12`,
      [`%${q}%`]
    );
    // public trips only, the same for everyone: the edge keeps each answer for a few
    // minutes, so the home search answers as you type instead of waiting on the database
    res.set('Cache-Control', 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.get('/api/trips/code/:code', authOptional, async (req, res) => {
  try {
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    // Everything the page needs, in one round trip (lib/db.js readTogether): asked one
    // after another — the guess count, the trip, admin?, participant?, then eight lists —
    // a cold instance spent over a second on the distance alone. What a viewer may not see
    // is read beside the rest and dropped below, before anything leaves the server.
    const code = lit(req.params.code);
    const T = `(SELECT id FROM trips WHERE share_code = ${code})`;
    const uid = req.user && Number.isSafeInteger(Number(req.user.id)) ? Number(req.user.id) : null;
    const guesses = codeMissLimit.primeWith(req.ip);
    const got = await readTogether({
      ...(guesses ? { guesses: guesses.sql } : {}),
      trip: `SELECT ${tripFields}, invite_token, plan_state FROM trips WHERE share_code = ${code}`,
      items: `SELECT * FROM trip_items WHERE trip_id = ${T} ORDER BY day_number, time_label NULLS LAST, sort_order, id`,
      hotels: `SELECT * FROM trip_hotels WHERE trip_id = ${T} ORDER BY night_start, id`,
      ...(uid == null ? {} : {
        me: `SELECT is_admin, EXISTS (SELECT 1 FROM trip_participants WHERE trip_id = ${T} AND user_id = ${uid}) AS joined, EXISTS (SELECT 1 FROM trip_own_devices WHERE trip_id = ${T} AND user_id = ${uid}) AS device FROM users WHERE id = ${uid}`,
        budget: `SELECT total, currency, travelers FROM trip_budgets WHERE trip_id = ${T}`,
        expenses: `SELECT ${EXPENSE_COLS} FROM trip_expenses WHERE trip_id = ${T} ORDER BY created_at DESC, id DESC`,
        participants: `SELECT u.id, u.name, (u.id = COALESCE(t.owner_id, -1)) AS is_owner,
            (SELECT p.joined_at FROM trip_participants p WHERE p.trip_id = t.id AND p.user_id = u.id) AS joined_at
          FROM trips t JOIN users u ON u.id = t.owner_id OR u.id IN (SELECT user_id FROM trip_participants WHERE trip_id = t.id)
          WHERE t.share_code = ${code}
          ORDER BY (u.id = COALESCE(t.owner_id, -1)) DESC, u.name`,
        // the maker's other devices (lib/own-link.js), for the maker alone
        devices: `SELECT user_id AS id, added_at FROM trip_own_devices WHERE trip_id = ${T} ORDER BY added_at`,
        settlements: `SELECT id, expense_id, debtor_key, debtor_name, created_at FROM trip_expense_settlements WHERE trip_id = ${T}`,
        // the moments (lib/moments.js) ride along for participants, so the sheet a push
        // opens has them even when the page came back from the service worker's cache
        moments: `SELECT * FROM trip_moments WHERE trip_id = ${T} AND status <> 'gone' ORDER BY starts_at, id`,
        // the stops this traveller asked to be warned about (lib/weather-watch.js) — theirs
        // alone, so it is per person, not per trip
        watched: `SELECT w.item_id FROM weather_watches w JOIN trip_items i ON i.id = w.item_id
          WHERE w.user_id = ${uid} AND i.trip_id = ${T}`,
      }),
    });
    if (guesses) {
      guesses.take(got.guesses);
      if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    }
    const trip = got.trip[0];
    if (!trip) {
      codeMiss(req);
      return res.status(404).json({ error: 'לא נמצא טיול עם הקוד הזה' });
    }
    const me = (got.me && got.me[0]) || {};
    // the maker, here or on another device of theirs (lib/own-link.js)
    const device = !!me.device && !me.joined;
    const isOwner = !!(req.user && req.user.id === trip.owner_id) || device;
    const admin = req.adminChecked = !!me.is_admin;
    // edit rights: owner, admin, or a trip participant — unlocks prices/notes/expenses
    const canEdit = isOwner || admin || !!me.joined;
    if (canEdit && !trip.invite_token) {
      // trips that predate invite links get one the first time a participant loads them
      trip.invite_token = newInviteToken();
      await pool.query('UPDATE trips SET invite_token = $1 WHERE id = $2', [trip.invite_token, trip.id]);
    }
    // a build under way, as far as it got (lib/build-progress.js): every page that has the
    // trip open shows the days coming in, and not an empty trip
    const building = buildProgress.view(trip.plan_state);
    if (trip.plan_state) delete trip.plan_state.progress;
    if (!canEdit) {
      delete trip.invite_token; // the invite link is only revealed to participants
      delete trip.plan_state; // and so is the planning chat's memory — it holds what they told the AI
    }
    const forEditors = (name) => ({ rows: canEdit ? got[name] || [] : [] });
    const items = { rows: got.items }, hotels = { rows: got.hotels };
    const budget = forEditors('budget'), expenses = forEditors('expenses'), participants = forEditors('participants');
    const names = tripNames(participants.rows); // two דנה on one trip are told apart (lib/people-names.js)
    const settlements = forEditors('settlements'), momentRows = forEditors('moments');
    const weatherWatch = forEditors('watched').rows.map((r) => r.item_id);
    // a participant opening the trip is a clock too: a moment whose window is open and
    // whose push nobody sent yet (the clock could not be reached) goes out now —
    // to everyone on the trip, in the background, never delaying this answer
    if (momentRows.rows.some((m) => m.status === 'active' && !m.notified_at && new Date(m.starts_at).getTime() - m.lead_minutes * 60000 <= Date.now())) {
      keepAlive(require('../lib/reminders').momentsTick().catch((err) => console.error('moments tick (page load) failed:', err.message)));
    }
    // a destination saved without a point gets one from the country or from its own
    // pinned stops (lib/dest-points.js) — free, no geocoder, stored once, and never
    // the reason this page fails to load
    if (Array.isArray(trip.destinations) && trip.destinations.some((d) => d && (d.lat == null || d.lon == null))) {
      trip.destinations = await require('../lib/dest-points').storeDestPoints(pool, trip, items.rows)
        .catch((err) => { console.warn('dest-points: not stored —', err.message); return trip.destinations; });
    }
    // the Hebrew names of the towns the route sleeps in, those already known
    // (lib/town-names.js): the hotels page then opens on them
    const towns = await require('../lib/town-names').tripTowns(trip, items.rows).catch(() => ({}));
    // privacy split: viewers (gallery + share-code) see the itinerary and hotel
    // names, never money, notes, expenses or the budget — those are for
    // participants (and the owner / admin). Documents and photos never leave
    // the device, so they are not in this payload at all.
    res.json({
      trip,
      items: canEdit ? items.rows : viewerSafeItems(items.rows),
      isOwner, canEdit, isAdmin: admin,
      // who the asker is on this trip: on another device of the maker's, the maker
      me: device && trip.owner_id ? trip.owner_id : uid,
      devices: isOwner ? got.devices.filter((d) => d.id !== uid) : [],
      hotels: canEdit ? hotels.rows : viewerSafeHotels(hotels.rows),
      budget: canEdit ? (budget.rows[0] || null) : null,
      expenses: canEdit ? expenses.rows : [],
      settlements: canEdit ? settlements.rows : [],
      participants: participants.rows.map(({ joined_at, ...p }) => ({ ...p, name: names.get(p.id) })),
      moments: canEdit ? momentRows.rows : [],
      weatherWatch,
      towns,
      building,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- map backfill: coordinates for the stops that never got any ----
// The day map draws stored lat/lon. Verification only started keeping the coordinates
// it pays for on 2026-08-18, so nearly every stop written before that has a
// place_query and no pin — and a build whose geocoder was having a bad minute leaves
// the same hole. The trip page asks for a batch per load; whatever the geocoder can
// place is written back, so the work happens once per stop and the map fills in.
// Anyone who can open the trip may ask: it only resolves a place name the page
// already shows, and it can't touch anything else on the row.
const LOCATE_BATCH = 25; // ~15s at the geocoder's polite pace — one page-load's worth
const LOCATE_MAX_KM = 80; // clears a day-trip's outskirts, catches a same-name place elsewhere

// Photon and Overpass both refuse Render's datacenter IPs (measured 2026-08-19: the
// same eight Eilat stops that geocode from a laptop come back empty from the server),
// so the page geocodes its own stops from the browser — where the place picker has
// always reached Photon — and posts the coordinates here. Only someone who may edit
// the trip may write them, and only over a stop that has none: a pin is cosmetic, but
// a stranger who knows the share code shouldn't get to move one.
async function saveLocatedCoords(req, res) {
  const trip = await tripWithEditAuth(req, res);
  if (!trip) return;
  const coords = (Array.isArray(req.body.coords) ? req.body.coords : [])
    .map((c) => ({ id: parseInt(c && c.id, 10), lat: numOrNull(c && c.lat), lon: numOrNull(c && c.lon) }))
    .filter((c) => Number.isInteger(c.id) && c.lat != null && c.lon != null &&
      Math.abs(c.lat) <= 90 && Math.abs(c.lon) <= 180)
    .slice(0, 200);
  if (!coords.length) return res.json({ saved: 0 });
  const { rowCount } = await pool.query(
    `UPDATE trip_items AS i SET lat = v.lat, lon = v.lon
       FROM unnest($1::int[], $2::float8[], $3::float8[]) AS v(id, lat, lon)
      WHERE i.id = v.id AND i.trip_id = $4 AND i.lat IS NULL`,
    [coords.map((c) => c.id), coords.map((c) => c.lat), coords.map((c) => c.lon), trip.id]
  );
  // deliberately no pingEdit: filling in a pin is not an itinerary change anyone
  // needs a push notification about
  res.json({ saved: rowCount });
}

router.post('/api/trips/code/:code/locate', authOptional, async (req, res) => {
  try {
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    if (req.body && Array.isArray(req.body.coords)) return await saveLocatedCoords(req, res);
    const { rows } = await pool.query('SELECT id, destinations FROM trips WHERE share_code = $1', [req.params.code]);
    if (!rows[0]) {
      codeMiss(req); // same enumeration guard the page load itself gets
      return res.status(404).json({ error: 'לא נמצא טיול עם הקוד הזה' });
    }
    const tripId = rows[0].id;
    // the same ceiling the page applies to its own lookups: a geocoder hit further than
    // this from every area of the trip is the right name in the wrong city — "Benny
    // HaDayag, Eilat" answers with a Rishon LeZion branch 250km up the coast
    const areas = (Array.isArray(rows[0].destinations) ? rows[0].destinations : [])
      .filter((d) => d && d.lat != null && d.lon != null);
    const nearAnArea = (c) => !areas.length || areas.some((d) =>
      Math.hypot((c.lat - d.lat) * 111, (c.lon - d.lon) * 111 * Math.cos(d.lat * Math.PI / 180)) <= LOCATE_MAX_KM);
    // the page walks the unlocated stops with `skip` — stops this call fails to place
    // stay NULL, and without the offset the next batch would ask about them again
    const skip = Math.max(parseInt(req.body && req.body.skip, 10) || 0, 0);
    const { rows: todo } = await pool.query(
      `SELECT id, place_query FROM trip_items
        WHERE trip_id = $1 AND lat IS NULL AND place_query IS NOT NULL
        ORDER BY day_number, sort_order, id
        OFFSET $2`, [tripId, skip]
    );
    const batch = todo.slice(0, LOCATE_BATCH);
    if (!batch.length) return res.json({ located: [], attempted: 0, remaining: 0 });

    const results = await verifyPlaces([...new Set(batch.map((r) => r.place_query))]);
    const located = [];
    for (const r of batch) {
      const v = results.get(r.place_query);
      if (v && v.verdict === 'ok' && v.best && v.best.lat != null && nearAnArea(v.best)) {
        located.push({ id: r.id, lat: v.best.lat, lon: v.best.lon });
      }
    }
    if (located.length) {
      // one statement for the batch — a round trip per stop is what made creation slow
      await pool.query(
        `UPDATE trip_items AS i SET lat = v.lat, lon = v.lon
           FROM unnest($1::int[], $2::float8[], $3::float8[]) AS v(id, lat, lon)
          WHERE i.id = v.id AND i.trip_id = $4`,
        [located.map((l) => l.id), located.map((l) => l.lat), located.map((l) => l.lon), tripId]
      );
    }
    res.json({ located, attempted: batch.length, remaining: todo.length - batch.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- calendar export: the itinerary as an .ics file ----
// Timed stops become floating (no-timezone) events — "09:00" means 09:00 wherever
// the traveler wakes up, which is exactly right for a trip abroad. Unclocked stops
// become all-day events, plus one all-day banner spanning the whole trip.
const icsEscape = (s) => String(s)
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')
  // every line-break flavor becomes a literal \n — a bare CR smuggled into a title
  // would otherwise split the content line and inject ICS properties of its own
  .replace(/\r\n?|\n/g, '\\n')
  .replace(/[\x00-\x1f]/g, '');
// RFC 5545 folding: content lines SHOULD stay within 75 octets — fold on character
// boundaries (never mid-UTF-8; Hebrew is 2 bytes a letter) with CRLF + space
function icsFold(line) {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch, 'utf8') > 73) { out.push(cur); cur = ' ' + ch; } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n');
}
const icsDate = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

router.get('/api/trips/code/:code/calendar.ics', authOptional, async (req, res) => {
  try {
    if (codeMissLimit.blocked(req.ip)) return res.status(429).json({ error: CODE_MISS_ERROR });
    const { rows } = await pool.query(`SELECT ${tripFields} FROM trips WHERE share_code = $1`, [req.params.code]);
    if (!rows[0]) {
      codeMiss(req);
      return res.status(404).json({ error: 'לא נמצא טיול עם הקוד הזה' });
    }
    const trip = rows[0];
    if (!trip.start_date) return res.status(400).json({ error: 'לטיול אין תאריך התחלה — קובעים תאריך ואפשר לייצא ליומן' });
    // ?only=trip — one all-day banner with the link back to the trip and nothing else:
    // a guest's way to find the route again without filling a calendar with every stop
    const bannerOnly = req.query.only === 'trip';
    const { rows: items } = bannerOnly ? { rows: [] } : await pool.query(
      'SELECT * FROM trip_items WHERE trip_id = $1 ORDER BY day_number, time_label NULLS LAST, sort_order, id', [trip.id]
    );

    const start = new Date(trip.start_date);
    const dayOf = (n) => { const d = new Date(start); d.setDate(d.getDate() + n - 1); return d; };
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); // UTC basic format
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TRIP MAKER//trip planner//HE',
      'CALSCALE:GREGORIAN',
      `X-WR-CALNAME:${icsEscape(trip.title)}`,
    ];
    const pageUrl = `${req.protocol}://${req.get('host')}/trip/${trip.share_code}`;

    // the whole trip as one all-day banner (DTEND is exclusive)
    const after = new Date(start); after.setDate(after.getDate() + Math.max(trip.days, 1));
    lines.push(
      'BEGIN:VEVENT',
      `UID:trip${trip.id}@tripmaker`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(start)}`,
      `DTEND;VALUE=DATE:${icsDate(after)}`,
      `SUMMARY:${icsEscape(`${trip.emoji || '🧳'} ${trip.title}`)}`,
      `DESCRIPTION:${icsEscape(pageUrl)}`,
      'END:VEVENT'
    );

    for (const it of items) {
      const d = dayOf(it.day_number);
      const time = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(String(it.time_label || '').trim());
      lines.push('BEGIN:VEVENT', `UID:trip${trip.id}-item${it.id}@tripmaker`, `DTSTAMP:${stamp}`);
      if (time) {
        const hh = time[1].padStart(2, '0');
        // stops have no stored duration — an hour marks the slot. DTEND must be
        // strictly after DTSTART, so a 23:xx stop rolls its end into the next day.
        const endD = new Date(d);
        if (+time[1] === 23) endD.setDate(endD.getDate() + 1);
        lines.push(
          `DTSTART:${icsDate(d)}T${hh}${time[2]}00`,
          `DTEND:${icsDate(endD)}T${String((+time[1] + 1) % 24).padStart(2, '0')}${time[2]}00`
        );
      } else {
        const next = new Date(d); next.setDate(next.getDate() + 1);
        lines.push(`DTSTART;VALUE=DATE:${icsDate(d)}`, `DTEND;VALUE=DATE:${icsDate(next)}`);
      }
      lines.push(`SUMMARY:${icsEscape(it.title)}`);
      if (it.note) lines.push(`DESCRIPTION:${icsEscape(it.note)}`);
      if (it.place_query) lines.push(`LOCATION:${icsEscape(it.place_query)}`);
      if (it.lat != null && it.lon != null) lines.push(`GEO:${it.lat};${it.lon}`);
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');

    res.set('Content-Type', 'text/calendar; charset=utf-8');
    // the banner opens straight in the phone's calendar; the full export is a file to keep
    res.set('Content-Disposition', `${bannerOnly ? 'inline' : 'attachment'}; filename="tripmaker-${trip.share_code}.ics"`);
    res.send(lines.map(icsFold).join('\r\n') + '\r\n');
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- collaborative editing (trip participants) ----

// The two doors a guest cannot pass (lib/guest.js): becoming a co-planner on someone
// else's trip, and revealing a trip's share code. Both put a person in front of other
// people, and "אורח" is nobody they can recognise. The answer carries `guest: true` so
// the page opens the sign-up — which keeps everything the guest planned — rather than
// showing an error.
function accountRequired(req, res) {
  if (!req.user || !req.user.guest) return true;
  res.status(401).json({ error: 'כדי להמשיך צריך חשבון — ההרשמה שומרת את כל מה שתכננתם', guest: true });
  return false;
}

// redeem an invite link: a logged-in user with the current token becomes a participant
router.post('/api/trips/code/:code/join', authRequired, async (req, res) => {
  try {
    if (!accountRequired(req, res)) return;
    const { rows } = await pool.query(
      'SELECT id, owner_id, invite_token FROM trips WHERE share_code = $1', [req.params.code]
    );
    const trip = rows[0];
    if (!trip) return res.status(404).json({ error: 'הטיול לא נמצא' });
    const token = String((req.body || {}).token || '');
    if (!token || !trip.invite_token || token !== trip.invite_token) {
      return res.status(403).json({ error: 'קישור ההזמנה כבר לא בתוקף — בקשו מהמארגנים קישור חדש' });
    }
    // the maker on another device is on the trip already, and not as a second person
    if (req.user.id !== trip.owner_id && !(await pool.query('SELECT 1 FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2', [trip.id, req.user.id])).rows[0]) {
      const { rowCount } = await pool.query(
        'INSERT INTO trip_participants (trip_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [trip.id, req.user.id]
      );
      // only a genuinely new participant is news — reopening an invite link you
      // already redeemed must not re-ping everyone
      if (rowCount) {
        notifyTripAsync(trip.id, { actorId: req.user.id, actorName: req.user.name, kind: 'join' });
      }
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// remove a participant (or yourself — leaving the trip); the owner can't be removed
router.delete('/api/trips/code/:code/participants/:userId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const uid = parseInt(req.params.userId, 10);
    if (uid === trip.owner_id) return res.status(400).json({ error: 'אי אפשר להסיר את מארגן הטיול' });
    await pool.query('DELETE FROM trip_participants WHERE trip_id = $1 AND user_id = $2', [trip.id, uid]);
    if (trip.mine) {
      const { rowCount: device } = await pool.query('DELETE FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2', [trip.id, uid]);
      // and the link that let it in, or it would walk in again
      if (device) await pool.query('DELETE FROM trip_own_keys WHERE trip_id = $1', [trip.id]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// a fresh invite token invalidates every previously shared link
router.post('/api/trips/code/:code/invite/regenerate', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const token = newInviteToken();
    await pool.query('UPDATE trips SET invite_token = $1 WHERE id = $2', [token, trip.id]);
    res.json({ invite_token: token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// the "finish planning" ceremony: one-way draft → published. The share code was
// minted at creation — publishing only reveals it (and the share surfaces) in the UI.
router.post('/api/trips/code/:code/publish', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    if (!accountRequired(req, res)) return;
    // saved on another device of a guest's: the trip gets the name it was just given
    if (trip.mine) await ownLink.settle(pool, trip, req.user.id);
    const { rows } = await pool.query(
      `UPDATE trips SET is_draft = false WHERE id = $1 RETURNING ${tripFields}`, [trip.id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// every itinerary change tells the other co-planners the same thing ("come see
// what moved"), so they share one throttled notification — lib/push collapses a
// burst of edits into a single ping per person per trip
const pingEdit = (req, trip) =>
  notifyTripAsync(trip.id, { actorId: req.user.id, actorName: req.user.name, kind: 'edit' });

router.post('/api/trips/code/:code/items', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const it = req.body || {};
    if (!it.title || !String(it.title).trim()) return res.status(400).json({ error: 'חסרה כותרת לתחנה' });
    if (isJunkStopTitle(it.title)) return res.status(400).json({ error: JUNK_STOP_ERROR });
    const { rows } = await pool.query(
      `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id, cost, transit, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, COALESCE((SELECT MAX(sort_order)+1 FROM trip_items WHERE trip_id=$1), 0))
       RETURNING *`,
      [trip.id, Math.min(Math.max(parseInt(it.day_number, 10) || 1, 1), trip.days),
       hour(it.time_label), String(it.title).slice(0, 200).trim(), it.note || null,
       it.place_query || null, it.category || null, it.area ? String(it.area).slice(0, 80) : null,
       numOrNull(it.lat), numOrNull(it.lon),
       it.google_place_id ? String(it.google_place_id).slice(0, 300) : null,
       it.osm_type ? String(it.osm_type).slice(0, 10) : null,
       it.osm_id ? String(it.osm_id).slice(0, 20) : null,
       moneyOrNull(it.cost), cleanTransit(it.transit)]
    );
    const moved = rows[0].category === 'נסיעה'
      ? await arrivalFit.fitTrip(pool, trip.id, arrivalFit.daysOf(rows[0])).catch((e) => { console.error('arrival fit:', e.message); return []; })
      : [];
    pingEdit(req, trip);
    res.json(moved.length ? { ...rows[0], moved_stops: moved } : rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.patch('/api/trips/code/:code/items/:itemId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    // partial update: only the keys present in the body are touched
    const body = req.body || {};
    const sets = [];
    const vals = [];
    const add = (col, val) => { vals.push(val); sets.push(`${col} = $${vals.length}`); };
    if ('title' in body) {
      const title = String(body.title || '').trim();
      if (!title) return res.status(400).json({ error: 'חסרה כותרת לתחנה' });
      if (isJunkStopTitle(title)) return res.status(400).json({ error: JUNK_STOP_ERROR });
      add('title', title.slice(0, 200));
    }
    if ('day_number' in body) add('day_number', Math.min(Math.max(parseInt(body.day_number, 10) || 1, 1), trip.days));
    if ('time_label' in body) add('time_label', hour(body.time_label)?.slice(0, 20) ?? null);
    if ('category' in body) add('category', body.category ? String(body.category).slice(0, 40) : null);
    if ('area' in body) add('area', body.area ? String(body.area).slice(0, 80) : null);
    if ('note' in body) add('note', body.note ? String(body.note).slice(0, 500) : null);
    if ('place_query' in body) add('place_query', body.place_query ? String(body.place_query).slice(0, 120) : null);
    if ('google_place_id' in body) add('google_place_id', body.google_place_id ? String(body.google_place_id).slice(0, 300) : null);
    // a rewritten place with no id sent along must not keep the OLD id — the maps
    // link would keep opening the place this stop no longer is
    else if ('place_query' in body) add('google_place_id', null);
    // the OSM element identity follows the place the same way: a stop repointed by hand
    // must not keep answering opening-hours questions about where it used to stand
    if ('osm_type' in body) add('osm_type', body.osm_type ? String(body.osm_type).slice(0, 10) : null);
    else if ('place_query' in body) add('osm_type', null);
    if ('osm_id' in body) add('osm_id', body.osm_id ? String(body.osm_id).slice(0, 20) : null);
    else if ('place_query' in body) add('osm_id', null);
    if ('lat' in body) add('lat', numOrNull(body.lat));
    if ('lon' in body) add('lon', numOrNull(body.lon));
    if ('cost' in body) add('cost', moneyOrNull(body.cost));
    if ('transit' in body) add('transit', cleanTransit(body.transit));
    // a flight's hour is its takeoff: an hour typed or dragged onto the row alone left the
    // card, the reminder and the landing on the old one
    else if (body.time_label) {
      const { rows: [leg] } = await pool.query('SELECT transit FROM trip_items WHERE id = $1 AND trip_id = $2 AND transit IS NOT NULL', [req.params.itemId, trip.id]);
      const next = leg && retimed(leg.transit, hour(body.time_label));
      if (next) add('transit', next);
    }
    // arrange-mode swaps trade sort_order between stops — it breaks ties among
    // same-day stops that share a time label (or have none)
    if ('sort_order' in body) add('sort_order', Math.max(parseInt(body.sort_order, 10) || 0, 0));
    if (!sets.length) return res.status(400).json({ error: 'אין מה לעדכן' });
    vals.push(req.params.itemId, trip.id);
    const { rows } = await pool.query(
      `UPDATE trip_items SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND trip_id = $${vals.length} RETURNING *`,
      vals
    );
    if (!rows[0]) return res.status(404).json({ error: 'התחנה לא נמצאה' });
    // a leg whose landing changed takes the stops it now lands after along with it
    // (lib/arrival-fit.js); the page gets them back to show what moved
    const moved = rows[0].category === 'נסיעה' && ('transit' in body || 'time_label' in body || 'day_number' in body || 'category' in body)
      ? await arrivalFit.fitTrip(pool, trip.id, arrivalFit.daysOf(rows[0])).catch((e) => { console.error('arrival fit:', e.message); return []; })
      : [];
    pingEdit(req, trip);
    res.json(moved.length ? { ...rows[0], moved_stops: moved } : rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.delete('/api/trips/code/:code/items/:itemId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    await moments.retire(pool, trip.id, { items: [parseInt(req.params.itemId, 10) || 0] });
    await pool.query('DELETE FROM trip_items WHERE id = $1 AND trip_id = $2', [req.params.itemId, trip.id]);
    pingEdit(req, trip);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- a lodging stop becomes the hotel it always was ----
// Trips built before 2026-11 carry the AI's hotels as stops ("צ'ק-אין במלון X" on day 1,
// "לינה ב-X" on day 2). Not converted behind anyone's back — a traveller may have put one
// there on purpose — but one tap on the stop's sheet moves it: every lodging stop of the
// same hotel goes, and one stay takes their nights on the hotels page (an idea, a tap
// from "booked"), where the itinerary and the map draw it as the place each day ends.
// The same rules the AI's turns pass through (lib/plan-actions.js lodgingToHotels).
router.post('/api/trips/code/:code/items/:itemId/to-hotel', authOptional, async (req, res) => {
  let client = null;
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    if (trip.days < 2) return res.status(400).json({ error: 'בטיול של יום אחד אין לילות' });
    const { rows: items } = await pool.query('SELECT * FROM trip_items WHERE trip_id = $1 ORDER BY day_number, sort_order, id', [trip.id]);
    const it = items.find((x) => x.id === +req.params.itemId);
    if (!it) return res.status(404).json({ error: 'התחנה לא נמצאה' });
    const asOp = (x) => ({
      action: 'add', category: 'לינה', title: x.title, day_number: x.day_number, place_query: x.place_query,
      lat: x.lat, lon: x.lon, note: x.note, _id: x.id,
    });
    const hotels = await planActions.loadHotels(pool, trip.id);
    // which hotel this stop is: the same rules decide whether another lodging stop is it too
    const mine = planActions.lodgingToHotels([asOp(it)], [], { trip, hotels: [], quiet: true }).actions[0];
    if (!mine) return res.status(422).json({ error: 'לא מצאתי בתחנה הזו שם של מלון — אפשר להוסיף אותו בדף המלונות ולמחוק את התחנה' });
    const key = (n) => String(n || '').trim().replace(/^(?:ה?מלון|hotel)\s+/i, '').toLowerCase();
    const same = items.filter((x) => x.id === it.id || (x.category === 'לינה' && (() => {
      const a = planActions.lodgingToHotels([asOp(x)], [], { trip, hotels: [], quiet: true }).actions[0];
      return a && key(a.name) === key(mine.name);
    })()));
    const { actions: acts } = planActions.lodgingToHotels(same.map(asOp), [], { trip, hotels });
    // a nameless "חזרה למלון" inside the stay is the same bed — it goes with it
    const span = acts[0] || mine;
    for (const x of items) {
      if (x.category !== 'לינה' || same.includes(x)) continue;
      const named = planActions.lodgingToHotels([asOp(x)], [], { trip: { days: 999 }, hotels: [], quiet: true }).actions.length;
      if (!named && x.day_number >= span.night_start && x.day_number <= span.night_end + 1) same.push(x);
    }
    client = await pool.connect();
    await client.query('BEGIN');
    await lockTrip(client, trip.id);
    let hotel = null;
    for (const a of acts) {
      const h = cleanHotel(a, trip);
      const { rows } = await client.query(
        `INSERT INTO trip_hotels (trip_id, name, night_start, night_end, status, lat, lon, note)
         VALUES ($1,$2,$3,$4,'idea',$5,$6,$7) RETURNING *`,
        [trip.id, h.name, h.night_start, h.night_end, h.lat, h.lon, h.note]
      );
      hotel = rows[0];
    }
    const ids = same.map((x) => x.id);
    await client.query('DELETE FROM trip_items WHERE trip_id = $1 AND id = ANY($2::int[])', [trip.id, ids]);
    await client.query('COMMIT');
    pingEdit(req, trip);
    res.json({ hotel, removed: ids, hotels: await planActions.loadHotels(pool, trip.id) });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  } finally {
    if (client) client.release();
  }
});

// ---- stop votes (experimental group mode: thumbs per stop, participants only) ----
// deliberately thin — no push, no presence, list-view UI only; may be reshaped later

const voteTally = (itemFilter) => `
  SELECT v.item_id,
         COUNT(*) FILTER (WHERE v.vote = 1)::int  AS up,
         COUNT(*) FILTER (WHERE v.vote = -1)::int AS down,
         COALESCE(MAX(v.vote) FILTER (WHERE v.user_id = $2), 0)::int AS my_vote
  FROM trip_stop_votes v
  JOIN trip_items i ON i.id = v.item_id
  WHERE i.trip_id = $1 ${itemFilter}
  GROUP BY v.item_id`;

router.get('/api/trips/code/:code/votes', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const { rows } = await pool.query(voteTally(''), [trip.id, trip.me]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// vote: 1 = בעד, -1 = נגד, 0 = הסרת ההצבעה; returns the stop's fresh tally
router.put('/api/trips/code/:code/items/:itemId/vote', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const vote = parseInt((req.body || {}).vote, 10);
    if (![-1, 0, 1].includes(vote)) return res.status(400).json({ error: 'הצבעה לא תקינה' });
    const itemId = parseInt(req.params.itemId, 10);
    const item = await pool.query('SELECT 1 FROM trip_items WHERE id = $1 AND trip_id = $2', [itemId, trip.id]);
    if (!item.rowCount) return res.status(404).json({ error: 'התחנה לא נמצאה' });
    if (vote === 0) {
      await pool.query('DELETE FROM trip_stop_votes WHERE item_id = $1 AND user_id = $2', [itemId, trip.me]);
    } else {
      await pool.query(
        `INSERT INTO trip_stop_votes (item_id, user_id, vote) VALUES ($1, $2, $3)
         ON CONFLICT (item_id, user_id) DO UPDATE SET vote = $3`,
        [itemId, trip.me, vote]
      );
    }
    const { rows } = await pool.query(voteTally('AND v.item_id = $3'), [trip.id, trip.me, itemId]);
    res.json(rows[0] || { item_id: itemId, up: 0, down: 0, my_vote: 0 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- trip dates ----
// A trip can be planned before anyone knows when it leaves — the wizard's date is
// optional — and without dates the itinerary has no weekdays, no forecast and no
// calendar export. The hero badge on the trip page posts here to fill them in.
// end_date is never sent: it follows from the trip's own day count, so the two
// can't drift apart, and clearing the start clears both.
// the shape alone isn't enough — 2026-02-31 parses into March and would store a
// date nobody picked, so the round trip has to come back the same string
const realDay = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
};
router.put('/api/trips/code/:code/dates', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const raw = (req.body || {}).start_date;
    const start = raw === null || raw === undefined || raw === '' ? null : String(raw).slice(0, 10);
    if (start && !realDay(start)) {
      return res.status(400).json({ error: 'תאריך לא תקין' });
    }
    const { rows } = await pool.query(
      `UPDATE trips SET start_date = $1::date,
              end_date = CASE WHEN $1::date IS NULL THEN NULL ELSE $1::date + (days - 1) END
       WHERE id = $2
       RETURNING ${tripFields}`,
      [start, trip.id]
    );
    res.json(rows[0]);
    pingEdit(req, trip); // dates move everyone's plans — the same ping an itinerary edit sends
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- trip length ----
// The trip page's "N ימים" chip changes the length in place (2026-12-16; it was the
// chat alone, up to 60 days). Longer: empty days at the end, the last leg grows to meet
// them. Shorter: nothing goes silently — a cut that would drop stops or a hotel answers
// 409 with what would go, and the page asks once before it sends `drop: true`.
router.put('/api/trips/code/:code/length', authOptional, async (req, res) => {
  let client;
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const days = parseInt(b.days, 10);
    if (!Number.isInteger(days) || days < 1 || days > MAX_TRIP_DAYS) {
      return res.status(400).json({ error: `טיול יכול להיות בין יום אחד ל-${MAX_TRIP_DAYS} ימים` });
    }
    client = await pool.connect();
    await client.query('BEGIN');
    const r = await setLength(client, trip.id, days, { drop: b.drop === true });
    if (r.conflict) {
      await client.query('ROLLBACK');
      return res.status(409).json({ conflict: r.conflict });
    }
    const { rows } = await client.query(`SELECT ${tripFields} FROM trips WHERE id = $1`, [trip.id]);
    await client.query('COMMIT');
    res.json(rows[0]);
    if (!r.same) pingEdit(req, trip);
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  } finally {
    if (client) client.release();
  }
});

// ---- how many days a country gets ----
// − and + on a country's heading in "כל הימים" (lib/trip-days.js decides which day that is).
// { from, was, days }: the stay that starts on day `from`, seen with `was` days, gets `days`.
// { back }: the undo, exactly as the first answer handed it out. The answer is the trip as it
// is now, so the page never works out for itself where a stop went.
router.put('/api/trips/code/:code/days/stay', authOptional, async (req, res) => {
  let client;
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const [from, was, days] = [b.from, b.was, b.days].map((v) => parseInt(v, 10));
    if (!b.back && !([from, was, days].every(Number.isInteger) && from >= 1 && was >= 1 && days >= 1 && days <= MAX_TRIP_DAYS)) {
      return res.status(400).json({ error: 'מספר הימים לא תקין' });
    }
    client = await pool.connect();
    await client.query('BEGIN');
    const r = b.back ? await tripDays.restore(client, trip.id, b.back) : await tripDays.change(client, trip.id, { from, was, days });
    if (r.error || r.stale) {
      await client.query('ROLLBACK');
      return res.status(r.stale ? 409 : 400).json({ stale: !!r.stale, error: r.stale ? 'המסלול השתנה בינתיים. הנה הוא כמו שהוא עכשיו' : 'לא הצלחנו לשנות את הימים' });
    }
    const all = async (sql) => (await client.query(sql, [trip.id])).rows;
    const { rows: [now] } = await client.query(`SELECT ${tripFields} FROM trips WHERE id = $1`, [trip.id]);
    const out = {
      trip: now, day: r.day || null, into: r.into || [], folded: r.folded || 0, ordered: r.ordered || 0, back: r.back || null,
      items: await all('SELECT id, day_number FROM trip_items WHERE trip_id = $1'),
      expenses: await all('SELECT id, day_number FROM trip_expenses WHERE trip_id = $1'),
      hotels: await all('SELECT id, night_start, night_end FROM trip_hotels WHERE trip_id = $1'),
    };
    await client.query('COMMIT');
    res.json(out);
    if (!r.same) pingEdit(req, trip);
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  } finally {
    if (client) client.release();
  }
});

// ---- a day's name ----
// Every day reads with a short name worked out from its own stops (public/js/
// trip-calendar.js dayName), so a stop moved to another day moves the name with it.
// A traveller may type their own over it ("פרוורי רומא"): that one is kept here and
// always wins; an empty title takes it back to the worked-out one.
router.put('/api/trips/code/:code/day-titles', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const day = parseInt(b.day, 10);
    if (!Number.isInteger(day) || day < 1 || day > (trip.days || 0)) return res.status(400).json({ error: 'יום לא תקין' });
    const title = String(b.title == null ? '' : b.title).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    const { rows } = await pool.query(
      title
        ? `UPDATE trips SET day_titles = COALESCE(day_titles, '{}'::jsonb) || jsonb_build_object($2::text, $3::text)
           WHERE id = $1 RETURNING day_titles`
        : `UPDATE trips SET day_titles = NULLIF(COALESCE(day_titles, '{}'::jsonb) - $2::text, '{}'::jsonb)
           WHERE id = $1 RETURNING day_titles`,
      title ? [trip.id, String(day), title] : [trip.id, String(day)]
    );
    res.json({ day_titles: (rows[0] && rows[0].day_titles) || {} });
    pingEdit(req, trip);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// a typed name read for what it means (lib/day-names.js judge): { changes:false } when it
// still describes the day's stops, or { changes:true, focus, ask } — the words the page
// hands צפי for a day built around it. Nothing is written here.
router.post('/api/trips/code/:code/day-titles/judge', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const day = parseInt(b.day, 10);
    if (!Number.isInteger(day) || day < 1 || day > (trip.days || 0)) return res.status(400).json({ error: 'יום לא תקין' });
    const title = String(b.title || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const prev = String(b.prev || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!process.env.OPENAI_API_KEY) return res.json({ changes: false });
    res.json(await require('../lib/day-names').judge(trip, day, title, prev));
  } catch (err) {
    console.error('day-title judge', err.message);
    res.json({ changes: false });
  }
});

// the model's short names for the days that have none, or whose stop has left them
// (lib/day-names.js). Asked by the page after it has drawn; any viewer may ask, since
// the names are for reading, and the library holds a trip to one call per 45 seconds.
router.post('/api/trips/code/:code/day-names', authOptional, async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${tripFields} FROM trips WHERE share_code = $1`, [req.params.code]);
    const trip = rows[0];
    if (!trip) return res.status(404).json({ error: 'הטיול לא נמצא' });
    const r = await require('../lib/day-names').fill(trip);
    res.json({ day_names: r.day_names || {}, named: r.named || 0 });
  } catch (err) {
    console.error('day-names', err.message);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- the order of the days ----
// The days view (trip-calendar.js renderDays) drags a whole day to another place: its
// stops, its expenses, its free-day picks and its name go with it; the dates, the
// hotels' nights and the day's own photos stay where they are, because those belong
// to the calendar, not to the plan. order[i] = the day that becomes day i+1.
router.put('/api/trips/code/:code/days/order', authOptional, async (req, res) => {
  let client = null;
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const n = trip.days || 0;
    const order = Array.isArray((req.body || {}).order) ? req.body.order.map((x) => parseInt(x, 10)) : [];
    const ok = order.length === n && new Set(order).size === n && order.every((d) => Number.isInteger(d) && d >= 1 && d <= n);
    if (!ok) return res.status(400).json({ error: 'סדר הימים לא תקין' });
    const pairs = order.map((from, i) => [from, i + 1]).filter(([from, to]) => from !== to);
    if (!pairs.length) return res.json({ ok: true, moved: 0 });
    const froms = pairs.map((p) => p[0]);
    const tos = pairs.map((p) => p[1]);
    client = await pool.connect();
    await client.query('BEGIN');
    await lockTrip(client, trip.id);
    // through an offset, so a swap never meets the (trip, day) key of the day it swaps with
    const remap = async (table) => {
      await client.query(
        `UPDATE ${table} t SET day_number = m.to_day + 100000
         FROM unnest($2::int[], $3::int[]) AS m(from_day, to_day)
         WHERE t.trip_id = $1 AND t.day_number = m.from_day`, [trip.id, froms, tos]);
      await client.query(`UPDATE ${table} SET day_number = day_number - 100000 WHERE trip_id = $1 AND day_number > 100000`, [trip.id]);
    };
    await remap('trip_items');
    await remap('trip_expenses');
    await remap('trip_day_recs');
    const { rows } = await client.query("SELECT day_titles, day_names, plan_state->'areas' AS areas FROM trips WHERE id = $1", [trip.id]);
    const move = (old) => {
      const out = {};
      order.forEach((from, i) => { if (old && old[from]) out[i + 1] = old[from]; });
      return Object.keys(out).length ? out : null;
    };
    const titles = move(rows[0] && rows[0].day_titles);
    const names = move(rows[0] && rows[0].day_names);
    await client.query('UPDATE trips SET day_titles = $2, day_names = $3 WHERE id = $1', [trip.id, titles, names]);
    // and each day keeps the area it is in: the split is what the free-day picks read
    const split = rows[0] && rows[0].areas;
    if (areasCoverTrip(split, n)) {
      const moved = [];
      order.forEach((from, i) => {
        const a = split.find((x) => from >= x.from && from <= x.to);
        const last = moved[moved.length - 1];
        if (last && last.area === a.area) last.to = i + 1;
        else moved.push({ ...a, from: i + 1, to: i + 1 });
      });
      if (moved.length <= 12) await client.query("UPDATE trips SET plan_state = jsonb_set(plan_state, '{areas}', $2::jsonb) WHERE id = $1", [trip.id, JSON.stringify(moved)]);
    }
    await client.query('COMMIT');
    res.json({ ok: true, moved: pairs.length, day_titles: titles || {}, day_names: names || {} });
    pingEdit(req, trip);
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  } finally {
    if (client) client.release();
  }
});

// ---- shared budget (one row per trip) ----

const BUDGET_CURRENCIES = ['ILS', 'USD', 'EUR', 'GBP', 'JPY', 'THB', 'CHF'];
const EXPENSE_CATEGORIES = ['לינה', 'אוכל', 'נסיעות', 'אטרקציות', 'קניות', 'אחר'];
const EXPENSE_COLS = 'id, title, amount, category, day_number, paid_by, paid_to, split_among, item_id, orig_amount, orig_currency, created_at';

router.put('/api/trips/code/:code/budget', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const total = Number.isFinite(+b.total) && +b.total > 0 ? Math.min(+b.total, 999999999) : null;
    const currency = BUDGET_CURRENCIES.includes(b.currency) ? b.currency : 'ILS';
    const travelers = Math.min(Math.max(parseInt(b.travelers, 10) || 1, 1), 50);
    const r = await inTransaction(pool, async (client) => {
      await lockTrip(client, trip.id); // a second tap finds the currency already switched, and converts nothing
      return setBudget(client, trip.id, { total, currency, travelers });
    });
    if (!r.converted) return res.json(r.row);
    // another currency: every sum on the trip was converted with it (lib/trip-currency.js)
    const [e, h, i] = await Promise.all([
      pool.query(`SELECT ${EXPENSE_COLS} FROM trip_expenses WHERE trip_id = $1 ORDER BY created_at DESC, id DESC`, [trip.id]),
      pool.query('SELECT * FROM trip_hotels WHERE trip_id = $1 ORDER BY night_start, id', [trip.id]),
      pool.query('SELECT id, cost FROM trip_items WHERE trip_id = $1', [trip.id]),
    ]);
    res.json({ ...r.row, converted: { expenses: e.rows, hotels: h.rows, costs: i.rows } });
  } catch (err) {
    if (err instanceof NoRate) return res.status(502).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// resetting the budget removes only the cap — the currency stays, since every sum on the
// trip is written in it; stop estimates and the expense log stay put too
router.delete('/api/trips/code/:code/budget', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    await pool.query('UPDATE trip_budgets SET total = NULL, updated_at = now() WHERE trip_id = $1', [trip.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- hotels: night N = sleeping between day N and N+1 ----

function cleanHotel(body, trip) {
  const maxNight = Math.max(trip.days - 1, 1);
  const clampNight = (v, dflt) => Math.min(Math.max(parseInt(v, 10) || dflt, 1), maxNight);
  const start = clampNight(body.night_start, 1);
  const end = Math.max(clampNight(body.night_end, start), start);
  const link = body.link && /^https?:\/\//i.test(String(body.link).trim())
    ? String(body.link).trim().slice(0, 400) : null;
  const stars = numOrNull(body.stars);
  return {
    name: String(body.name || '').slice(0, 160).trim(),
    night_start: start,
    night_end: end,
    status: body.status === 'idea' ? 'idea' : 'booked',
    stars: stars != null && stars >= 1 ? Math.min(Math.round(stars), 5) : null,
    lat: numOrNull(body.lat),
    lon: numOrNull(body.lon),
    price_total: moneyOrNull(body.price_total, 999999999),
    link,
    note: body.note ? String(body.note).slice(0, 300) : null,
    // a stay picked from the suggestions keeps its picture and the provider's id,
    // so the hotels page shows the real place and can open its details sheet
    photo: body.photo && /^https:\/\//i.test(String(body.photo).trim()) ? String(body.photo).trim().slice(0, 600) : null,
    ref: body.ref ? String(body.ref).trim().slice(0, 64) || null : null,
  };
}

router.post('/api/trips/code/:code/hotels', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const h = cleanHotel(req.body || {}, trip);
    if (!h.name) return res.status(400).json({ error: 'חסר שם למלון' });
    const { rows } = await pool.query(
      `INSERT INTO trip_hotels (trip_id, name, night_start, night_end, status, stars, lat, lon, price_total, link, note, photo, ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [trip.id, h.name, h.night_start, h.night_end, h.status, h.stars, h.lat, h.lon, h.price_total, h.link, h.note, h.photo, h.ref]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.put('/api/trips/code/:code/hotels/:hotelId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const { rows: was } = await pool.query('SELECT * FROM trip_hotels WHERE id = $1 AND trip_id = $2', [req.params.hotelId, trip.id]);
    if (!was[0]) return res.status(404).json({ error: 'המלון לא נמצא' });
    const h = cleanHotel({ ...was[0], ...(req.body || {}) }, trip); // partial, like the expense above
    if (!h.name) return res.status(400).json({ error: 'חסר שם למלון' });
    const { rows } = await pool.query(
      `UPDATE trip_hotels SET name=$1, night_start=$2, night_end=$3, status=$4, stars=$5,
         lat=$6, lon=$7, price_total=$8, link=$9, note=$10, photo=$11, ref=$12
       WHERE id = $13 AND trip_id = $14 RETURNING *`,
      [h.name, h.night_start, h.night_end, h.status, h.stars, h.lat, h.lon, h.price_total, h.link, h.note,
       h.photo, h.ref, req.params.hotelId, trip.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'המלון לא נמצא' });
    if (h.night_start !== was[0].night_start || h.night_end !== was[0].night_end) await moments.follow(trip.id);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.delete('/api/trips/code/:code/hotels/:hotelId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    await moments.retire(pool, trip.id, { hotels: [parseInt(req.params.hotelId, 10) || 0] });
    await pool.query('DELETE FROM trip_hotels WHERE id = $1 AND trip_id = $2', [req.params.hotelId, trip.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- exchange rates: an expense typed in another currency (see lib/fx.js) ----
// GET /api/fx?from=THB&to=ILS → { rate, updated }. Only the codes the page offers
// (public/js/fx-currencies.js), so the cache stays bounded; no sign-in, the rates are public.
router.get('/api/fx', async (req, res) => {
  try {
    const out = await fx.rate(req.query.from, req.query.to);
    res.set('Cache-Control', 'public, max-age=3600');
    res.json(out);
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: 'מטבע לא מוכר' });
    console.error(`fx: ${err.message}`);
    res.status(502).json({ error: 'לא הצלחנו להביא שער עכשיו' });
  }
});

// ---- expenses: who paid, and who it is split between (the "who owes whom" page) ----
// An expense is an amount, the name of whoever paid it (picked from the participants;
// the signed-in user when none is sent), an optional description, and the names it is
// split between (null = everyone on the trip). A row with paid_to is a settle-up
// payment: paid_by handed paid_to the amount. Names, not user ids, because the old
// rows and the settle marks were always by name.

const personName = (v) => String(v || '').trim().slice(0, 160);

function cleanExpense(b, trip, user) {
  const amount = Number.isFinite(+b.amount) ? Math.round(Math.min(+b.amount, 999999999) * 100) / 100 : NaN;
  const paidBy = personName(b.paid_by) || personName(user && user.name) || null;
  const paidTo = personName(b.paid_to) || null;
  let split = null;
  if (Array.isArray(b.split_among)) {
    const seen = new Set();
    split = b.split_among.map(personName).filter((n) => {
      const k = n.toLowerCase();
      if (!n || seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 50);
    if (!split.length) split = null;
  }
  const day = parseInt(b.day_number, 10);
  // paid in another currency: what was paid, beside the converted amount; both or neither
  const origAmount = Number.isFinite(+b.orig_amount) ? Math.round(Math.min(+b.orig_amount, 999999999999) * 100) / 100 : NaN;
  const origCurrency = FX.isKnown(b.orig_currency) ? String(b.orig_currency).toUpperCase() : null;
  const orig = !paidTo && origAmount > 0 && origCurrency;
  return {
    title: String(b.title || '').slice(0, 160).trim(),
    amount,
    category: EXPENSE_CATEGORIES.includes(b.category) ? b.category : 'אחר',
    day_number: day >= 1 && day <= trip.days ? day : null,
    paid_by: paidBy,
    paid_to: paidTo,
    split_among: paidTo ? null : split,
    orig_amount: orig ? origAmount : null,
    orig_currency: orig ? origCurrency : null,
  };
}

function expenseError(e) {
  if (!(e.amount > 0)) return 'חסר סכום תקין';
  if (!e.paid_by) return 'מי שילם?';
  if (e.paid_to && e.paid_to.toLowerCase() === e.paid_by.toLowerCase()) return 'העברה צריכה שני אנשים שונים';
  return null;
}

router.post('/api/trips/code/:code/expenses', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    const e = cleanExpense(b, trip, req.user);
    const bad = expenseError(e);
    if (bad) return res.status(400).json({ error: bad });
    let itemId = parseInt(b.item_id, 10);
    if (!(itemId > 0) || e.paid_to) itemId = null;
    if (itemId) {
      const owned = await pool.query('SELECT id FROM trip_items WHERE id = $1 AND trip_id = $2', [itemId, trip.id]);
      if (!owned.rows[0]) return res.status(400).json({ error: 'התחנה לא נמצאה' });
      const existing = await pool.query(
        `SELECT ${EXPENSE_COLS} FROM trip_expenses WHERE trip_id = $1 AND item_id = $2`,
        [trip.id, itemId]
      );
      if (existing.rows[0]) return res.json(existing.rows[0]);
    }
    const { rows } = await pool.query(
      `INSERT INTO trip_expenses (trip_id, title, amount, category, day_number, paid_by, paid_to, split_among, item_id, orig_amount, orig_currency)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING ${EXPENSE_COLS}`,
      [trip.id, e.title, e.amount, e.category, e.day_number, e.paid_by, e.paid_to,
       e.split_among ? JSON.stringify(e.split_among) : null, itemId, e.orig_amount, e.orig_currency]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.put('/api/trips/code/:code/expenses/:expenseId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    // only what the form changed is sent; the rest stays as it is now, not as it was when
    // this page was opened. A friend's corrected amount used to go back to the old one
    // when somebody fixed the title from a page that had been open a while.
    const { rows: was } = await pool.query(`SELECT ${EXPENSE_COLS} FROM trip_expenses WHERE id = $1 AND trip_id = $2`, [req.params.expenseId, trip.id]);
    if (!was[0]) return res.status(404).json({ error: 'ההוצאה לא נמצאה' });
    const e = cleanExpense({ ...was[0], ...(req.body || {}) }, trip, req.user);
    const bad = expenseError(e);
    if (bad) return res.status(400).json({ error: bad });
    const { rows } = await pool.query(
      `UPDATE trip_expenses SET title = $1, amount = $2, paid_by = $3, paid_to = $4, split_among = $5,
         day_number = COALESCE($6, day_number), orig_amount = $9, orig_currency = $10
       WHERE id = $7 AND trip_id = $8 RETURNING ${EXPENSE_COLS}`,
      [e.title, e.amount, e.paid_by, e.paid_to, e.split_among ? JSON.stringify(e.split_among) : null,
       e.day_number, req.params.expenseId, trip.id, e.orig_amount, e.orig_currency]
    );
    if (!rows[0]) return res.status(404).json({ error: 'ההוצאה לא נמצאה' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.delete('/api/trips/code/:code/expenses/:expenseId', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    await pool.query('DELETE FROM trip_expenses WHERE id = $1 AND trip_id = $2', [req.params.expenseId, trip.id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- settle marks: someone paid their equal share back for a shared expense ----

function settleDebtorKey(name) {
  return String(name || '').trim().toLowerCase().slice(0, 160);
}

router.post('/api/trips/code/:code/expenses/:expenseId/settlements', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const expenseId = parseInt(req.params.expenseId, 10);
    if (!(expenseId > 0)) return res.status(400).json({ error: 'הוצאה לא תקינה' });
    const owned = await pool.query(
      'SELECT id, paid_by FROM trip_expenses WHERE id = $1 AND trip_id = $2',
      [expenseId, trip.id]
    );
    if (!owned.rows[0]) return res.status(404).json({ error: 'ההוצאה לא נמצאה' });
    const debtorName = String((req.body && req.body.debtor_name) || '').trim().slice(0, 160);
    const debtorKey = settleDebtorKey(debtorName);
    if (!debtorKey) return res.status(400).json({ error: 'חסר שם של מי ששילם' });
    if (settleDebtorKey(owned.rows[0].paid_by) === debtorKey) {
      return res.status(400).json({ error: 'מי ששילם על ההוצאה לא צריך לסמן החזר לעצמו' });
    }
    const { rows } = await pool.query(
      `INSERT INTO trip_expense_settlements (trip_id, expense_id, debtor_key, debtor_name, settled_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (expense_id, debtor_key) DO UPDATE
         SET debtor_name = EXCLUDED.debtor_name
       RETURNING id, expense_id, debtor_key, debtor_name, created_at`,
      [trip.id, expenseId, debtorKey, debtorName, req.user && req.user.id ? req.user.id : null]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.delete('/api/trips/code/:code/expenses/:expenseId/settlements', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const expenseId = parseInt(req.params.expenseId, 10);
    const debtorKey = settleDebtorKey(req.query.debtor || (req.body && req.body.debtor_name));
    if (!(expenseId > 0) || !debtorKey) return res.status(400).json({ error: 'חסרים פרטי ההחזר' });
    await pool.query(
      `DELETE FROM trip_expense_settlements
       WHERE trip_id = $1 AND expense_id = $2 AND debtor_key = $3`,
      [trip.id, expenseId, debtorKey]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// ---- clone a trip into my account ----

router.post('/api/trips/code/:code/clone', authRequired, async (req, res) => {
  // acquired inside the try: when the database is unreachable this rejects, and an
  // await outside the try would leave the request hanging until the platform gave up
  // on it with a non-JSON 5xx the client can only call "unexpected"
  let client = null;
  try {
    client = await pool.connect();
    const { rows } = await pool.query(`SELECT * FROM trips WHERE share_code = $1`, [req.params.code]);
    const src = rows[0];
    if (!src) return res.status(404).json({ error: 'הטיול לא נמצא' });
    // money (stop costs, budget, hotel prices/notes) only copies if this user
    // already had the right to see it — a gallery visitor clones the itinerary,
    // not the private numbers
    const copyMoney = src.owner_id === req.user.id
      || await isAdmin(req)
      || await isParticipant(src.id, req.user.id);
    // a trip whose days are already over copies without its dates: someone copying
    // another traveller's October route in December got a calendar in the past and a
    // checklist that was "late" by weeks. Days, stops and hotel nights keep their order;
    // the new owner sets their own dates on the copy.
    const ended = src.end_date && new Date(src.end_date) < new Date(new Date().toISOString().slice(0, 10));
    const startDate = ended ? null : src.start_date;
    const endDate = ended ? null : src.end_date;
    await client.query('BEGIN');
    const code = await uniqueShareCode(client);
    const t = await client.query(
      `INSERT INTO trips (owner_id, title, destination, country, description, cover_image, start_date, end_date, days, share_code, emoji, destinations, invite_token, day_titles)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING ${tripFields}`,
      [req.user.id, src.title, src.destination, src.country, src.description, src.cover_image,
       startDate, endDate, src.days, code, src.emoji, JSON.stringify(src.destinations || []), newInviteToken(), src.day_titles]
    );
    await copyStops(client, t.rows[0].id, src.id, { money: copyMoney });
    if (copyMoney) {
      await client.query(
        `INSERT INTO trip_budgets (trip_id, total, currency, travelers)
         SELECT $1, total, currency, travelers FROM trip_budgets WHERE trip_id = $2`,
        [t.rows[0].id, src.id]
      );
    }
    await copyHotels(client, t.rows[0].id, src.id, { money: copyMoney });
    await client.query('COMMIT');
    res.json(t.rows[0]);
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(client ? 500 : 503).json({ error: client ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

// ---- likes + publish ----

router.post('/api/trips/:id/like', async (req, res) => {
  try {
    const delta = req.body && req.body.undo ? -1 : 1;
    // likes are a gallery feature — unpublished trips don't show the button and can't be liked
    const { rows } = await pool.query(
      'UPDATE trips SET likes = GREATEST(likes + $2, 0) WHERE id = $1 AND is_public RETURNING likes',
      [req.params.id, delta]
    );
    if (!rows[0]) return res.status(404).json({ error: 'הטיול לא נמצא' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.patch('/api/trips/:id', authRequired, async (req, res) => {
  try {
    const b = req.body || {};
    const admin = await isAdmin(req);
    const sets = [];
    const vals = [];
    const add = (col, val) => { vals.push(val); sets.push(`${col} = $${vals.length}`); };
    // publishing moved to the participants screen — any participant may toggle it.
    // NOT is_draft: a trip still in planning can never enter the public gallery
    if (b.is_public !== undefined) {
      // only for whoever may publish it at all; the UPDATE below decides that for real
      const { rows: [own] } = b.is_public ? await pool.query(
        'SELECT 1 FROM trips WHERE id = $1 AND NOT is_public AND ($3::boolean OR owner_id = $2 OR EXISTS (SELECT 1 FROM trip_participants WHERE trip_id = $1 AND user_id = $2) OR EXISTS (SELECT 1 FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2))',
        [parseInt(req.params.id, 10) || 0, req.user.id, admin]) : { rows: [] };
      const no = own ? await require('./reports').galleryRefusal(parseInt(req.params.id, 10), req.user.id, { admin }) : null;
      if (no) return res.status(403).json({ error: no });
      add('is_public', !!b.is_public);
    }
    // description is writable too (the AI-edit undo restores the pre-edit text
    // through here) — same length cap the AI writer keeps
    if (b.description !== undefined) {
      add('description', b.description == null ? null : String(b.description).slice(0, 500).trim() || null);
    }
    // the planning chat promotes the areas it settled with the traveller into the
    // trip's destinations (with coordinates the browser geocoded) — same shape the
    // wizard writes at creation, same sanitizer
    if (b.destinations !== undefined) {
      const dests = cleanDestinations(b.destinations);
      if (!dests.length) return res.status(400).json({ error: 'צריך לפחות יעד אחד' });
      add('destinations', JSON.stringify(dests));
      add('destination', dests.map((d) => d.name).join(' · ').slice(0, 160));
      add('country', [...new Set(dests.map((d) => d.country).filter(Boolean))].join(', ') || null);
    }
    if (!sets.length) return res.status(400).json({ error: 'אין מה לעדכן' });
    vals.push(req.params.id, req.user.id, admin);
    const idP = vals.length - 2, userP = vals.length - 1, adminP = vals.length;
    // old.is_public rides along so the proofread below fires only on the actual
    // unpublished→published transition, not on every repeat of the same PATCH
    const { rows } = await pool.query(
      `UPDATE trips t SET ${sets.join(', ')}
       FROM (SELECT is_public AS was_public FROM trips WHERE id = $${idP}) old
       WHERE t.id = $${idP} ${b.is_public !== undefined ? 'AND NOT t.is_draft' : ''}
         AND ($${adminP} OR t.owner_id = $${userP}
           OR EXISTS (SELECT 1 FROM trip_participants p WHERE p.trip_id = $${idP} AND p.user_id = $${userP})
           OR EXISTS (SELECT 1 FROM trip_own_devices d WHERE d.trip_id = $${idP} AND d.user_id = $${userP}))
       RETURNING ${tripFields}, old.was_public`,
      vals
    );
    if (!rows[0]) return res.status(404).json({ error: 'הטיול לא נמצא' });
    const { was_public, ...tripOut } = rows[0];
    res.json(tripOut);
    // gallery gate: a trip ENTERING the public gallery gets one cheap, fail-open
    // copy-edit pass (AI descriptions occasionally leak foreign words) — after the
    // response, never blocking or failing the toggle itself
    if (b.is_public && tripOut.is_public && !was_public) {
      try { require('./ai').proofreadPublicTripCopy(tripOut, req.user.id); } catch { /* proofread is optional */ }
      // its crawlable page (/itineraries/<id>, routes/seo.js) is new: tell IndexNow, if it
      // has enough stops to be indexed at all (the same rule as the page's noindex)
      pool.query('SELECT count(*)::int AS n FROM trip_items WHERE trip_id = $1', [tripOut.id])
        .then(({ rows: c }) => {
          if (c[0].n >= require('../lib/seo').MIN_STOPS) require('../lib/indexnow').pingIndexNow([`/itineraries/${tripOut.id}`, '/itineraries']);
        })
        .catch(() => { /* best-effort */ });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.get('/api/my-trips', authRequired, async (req, res) => {
  try {
    // trips I own plus trips I joined as a participant (is_mine tells them apart); a trip I
    // made on another device is mine too, and leaves this one's list without being deleted
    const { rows } = await pool.query(
      `SELECT ${tripFields}, (owner_id = $1 OR own.trip_id IS NOT NULL) AS is_mine, (own.trip_id IS NOT NULL) AS elsewhere FROM trips
       LEFT JOIN (SELECT trip_id FROM trip_own_devices WHERE user_id = $1 AND trip_id NOT IN (SELECT trip_id FROM trip_participants WHERE user_id = $1)) own ON own.trip_id = id
       WHERE owner_id = $1 OR own.trip_id IS NOT NULL OR id IN (SELECT trip_id FROM trip_participants WHERE user_id = $1)
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// the one draft worth offering back on the homepage and in the wizard (lib/draft-nudge.js):
// the owner's most recently touched, if it is still recent enough to be a plan
router.get('/api/my-drafts/waiting', authRequired, async (req, res) => {
  try {
    const d = await draftNudge.waitingDraft(req.user.id);
    if (!d) return res.json({ draft: null });
    const copy = draftNudge.nudgeCopy(d);
    res.json({ draft: {
      share_code: d.share_code, title: d.title, destination: d.destination, cover_image: d.cover_image, emoji: d.emoji,
      days: d.days, filled_days: d.filled_days, last_active: d.last_active, headline: copy.title, line: copy.body, path: copy.path,
    } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.post('/api/trips', authRequired, async (req, res) => {
  // acquired inside the try: when the database is unreachable this rejects, and an
  // await outside the try would leave the request hanging until the platform gave up
  // on it with a non-JSON 5xx the client can only call "unexpected"
  let client = null;
  try {
    const { title, destination, country, description, days, items, destinations, draft, plan_state } = req.body || {};
    const start = (req.body || {}).start_date ? String(req.body.start_date).slice(0, 10) : null;
    if (start && !realDay(start)) return res.status(400).json({ error: 'תאריך לא תקין' });
    // emoji and cover reach other people's screens (the home search, the admin list, the
    // trip page): an emoji is up to 8 non-ASCII code points — no markup can survive that —
    // and a cover is an https address with nothing that could break out of an attribute or
    // a CSS url(). A guest wrote <img onerror> into the emoji until 2026-12-20 (never used).
    const emoji = cleanTripEmoji(req.body && req.body.emoji);
    const cover_image = cleanCoverUrl(req.body && req.body.cover_image);
    const dests = cleanDestinations(destinations);
    // destination display text: explicit field, or derived from the destinations list
    const destText = String(destination || dests.map((d) => d.name).join(' · ')).trim();
    if (!title || !destText) return res.status(400).json({ error: 'נא למלא שם טיול ויעד' });
    // a trip goes somewhere that exists (lib/real-place.js); asked before a connection is
    // taken, because the answer may come from the model or the map
    const unreal = await unrealPlaces(dests.length ? dests.map((d) => d.name) : destText.split(' · '), { mayAsk: () => spendOne(req.ip) });
    if (unreal.length) return res.status(422).json({ error: notFoundText(unreal), unreal });
    client = await pool.connect();
    const countryText = country || [...new Set(dests.map((d) => d.country).filter(Boolean))].join(', ') || null;
    await client.query('BEGIN');
    const code = await uniqueShareCode(client);
    // One press, one trip, also when the answer to the first request was lost on the way and
    // the traveller (or the page) sent it again: the same press gets the trip it already made.
    // The lock is for the two of them arriving together.
    const press = typeof (req.body || {}).press === 'string' && /^[\w-]{8,40}$/.test(req.body.press) ? req.body.press : null;
    if (press) {
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`press ${req.user.id} ${press}`]);
      const { rows: made } = await client.query(
        `SELECT ${tripFields}, invite_token FROM trips
          WHERE owner_id = $1 AND plan_state->>'press' = $2 AND created_at > now() - interval '1 day' LIMIT 1`, [req.user.id, press]);
      if (made[0]) { await client.query('ROLLBACK'); return res.json(made[0]); }
    }
    const nDays = clampDays(days);
    // the wizard's style answers ride into the draft's planning memory, so the
    // planning chat opens already knowing what these travellers came for
    const planState = plan_state ? cleanPlanState(plan_state) : null;
    const { rows } = await client.query(
      `INSERT INTO trips (owner_id, title, destination, country, description, cover_image, start_date, end_date, days, share_code, emoji, destinations, invite_token, is_draft, plan_state)
       VALUES ($1,$2,$3,$4,$5,$6,$7::date,$7::date + ($8::int - 1),$8,$9,$10,$11,$12,$13,$14) RETURNING ${tripFields}, invite_token`,
      [req.user.id, String(title).trim().slice(0, 200), destText.slice(0, 160), countryText ? String(countryText).slice(0, 200) : null,
       description ? String(description).slice(0, 4000) : null,
       // the way back follows from the length, as it does everywhere else (PUT /dates)
       cover_image || null, start, nDays, code, emoji || null,
       JSON.stringify(dests), newInviteToken(), !!draft, JSON.stringify(press ? { ...planState, press } : planState || {})]
    );
    const trip = rows[0];
    // one multi-row insert — an AI-built trip arrives with a hundred-plus stops,
    // and a round trip per stop is what made creation feel slow
    const rowsToInsert = (Array.isArray(items) ? items : [])
      .map((it, i) => ({ it, i }))
      .filter(({ it }) => it && it.title);
    if (rowsToInsert.length) {
      const vals = [];
      const tuples = rowsToInsert.map(({ it, i }) => {
        vals.push(
          trip.id, Math.min(Math.max(parseInt(it.day_number, 10) || 1, 1), nDays),
          hour(it.time_label), String(it.title).slice(0, 200),
          it.note ? String(it.note).slice(0, 4000) : null,
          it.place_query ? String(it.place_query).slice(0, 300) : null, it.category ? String(it.category).slice(0, 40) : null, it.area ? String(it.area).slice(0, 80) : null,
          numOrNull(it.lat), numOrNull(it.lon),
          it.google_place_id ? String(it.google_place_id).slice(0, 300) : null,
          it.osm_type ? String(it.osm_type).slice(0, 10) : null,
          it.osm_id ? String(it.osm_id).slice(0, 20) : null,
          moneyOrNull(it.cost), i
        );
        const base = vals.length - 15;
        return `(${Array.from({ length: 15 }, (_, k) => '$' + (base + k + 1)).join(',')})`;
      });
      await client.query(
        `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id, cost, sort_order)
         VALUES ${tuples.join(',')}`,
        vals
      );
    }
    await client.query('COMMIT');
    res.json(trip);
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    // a token whose user no longer exists — a guest row folded into an account from
    // another tab (lib/guest.js) is the one way this happens on purpose. The JWT still
    // verifies, so it is caught here, where the row is first needed
    if (err.code === '23503') return res.status(401).json({ error: 'ההתחברות התחלפה — רעננו את הדף והמשיכו' });
    console.error(err);
    res.status(client ? 500 : 503).json({ error: client ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

router.delete('/api/trips/:id', authRequired, async (req, res) => {
  try {
    const admin = await isAdmin(req);
    const { rowCount } = await pool.query(
      'DELETE FROM trips WHERE id = $1 AND ($3 OR owner_id = $2)',
      [req.params.id, req.user.id, admin]
    );
    if (!rowCount) {
      // on another device of the maker's it only leaves that device (lib/own-link.js)
      const { rowCount: left } = await pool.query('DELETE FROM trip_own_devices WHERE trip_id = $1 AND user_id = $2', [req.params.id, req.user.id]);
      return left ? res.json({ ok: true, left: true }) : res.status(404).json({ error: 'הטיול לא נמצא' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

module.exports = router;
