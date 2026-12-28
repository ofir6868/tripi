// Scheduled pushes: a countdown a week out, a countdown the day before, and a
// morning brief on every trip day — the loop that brings a traveler back into the
// app while the trip is happening. And before any of that, a call back to a draft
// that went quiet (lib/draft-nudge.js).
//
// And the moments (lib/moments.js): the bus at 08:30, the flight, the check-in — each
// pushed once, at its own minute, with the ticket a tap away. That minute comes from
// lib/clock.js, which hands a message back exactly when it was asked to; the ticks here
// (the daily cron, /api/cron/moments, an always-on host's timer) are the net under it.
//
// Every send is idempotent — a daily one is claimed first in push_log with ON CONFLICT
// DO NOTHING, a moment by flipping its notified_at — so restarts, redeploys and
// overlapping rings can never double-ping. And nothing is claimed for a trip none of whose
// people has a device to receive on: until 2026-12-22 push_log filled with ~480 "sends",
// of which six had anyone at the other end.
//
// Whose morning: before a trip the traveller is in Israel, and the countdown goes out in
// Asia/Jerusalem's. During it, "good morning, day 3" is said at eight where day 3 is — it
// used to come with the Jerusalem tick, at three in the afternoon in Tokyo and at one at
// night in New York.
const { pool } = require('./db');
const push = require('./push');
const drafts_ = require('./draft-nudge');
const moments = require('./moments');
const { lockTrip } = require('./trip-lock');
const connectors = require('./connectors');
const clock = require('./clock');

const TICK_MS = 20 * 60 * 1000;
const MOMENTS_TICK_MS = 5 * 60 * 1000; // the net's own pace on an always-on host
const WINDOW_FROM = 8; // Jerusalem hours: sends happen 08:00–10:59
const WINDOW_TO = 11;

const jerusalemHour = () => +new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem', hour: '2-digit', hour12: false,
}).format(new Date());

// claim the (trip, kind, day) slot; only the claimer sends. `date` is the traveller's own
// calendar day for a morning brief, and today in Jerusalem for everything else
async function claim(tripId, kind, date = null) {
  const { rowCount } = await pool.query(
    `INSERT INTO push_log (trip_id, kind, sent_on)
     VALUES ($1, $2, COALESCE($3::date, (now() AT TIME ZONE 'Asia/Jerusalem')::date))
     ON CONFLICT DO NOTHING`,
    [tripId, kind, date]
  );
  return rowCount === 1;
}

// is there anyone to tell? Asked before a slot is claimed, so the log holds only sends
const reachable = async (trip) => (await push.devicesOf(await push.recipients(trip.id, trip.owner_id, null))) > 0;

// the caller claims first — a morning brief pays a DB query and a weather fetch
// to compose itself, and the ~8 later ticks inside the window must skip all of
// that, not just the send
async function sendTrip(trip, kind, copy) {
  const to = await push.recipients(trip.id, trip.owner_id, null);
  if (!to.length) return;
  const sent = await push.sendToUsers(to, {
    kind,
    title: copy.title,
    body: copy.body,
    url: `/trip/${trip.share_code}`,
    tag: `trip-${trip.share_code}`, // replaces this trip's stale pings, still buzzes
    cover: trip.cover_image || null,
    countries: push.tripCountries(trip),
  });
  console.log(`reminders: ${kind} trip ${trip.id} → ${sent} sent`);
}

// today's temperature at the destination, for the morning brief — best-effort,
// a brief without a temperature is still a brief
async function todayTemp(lat, lon) {
  if (lat == null || lon == null) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&daily=temperature_2m_max&timezone=auto&forecast_days=1',
      { signal: ctrl.signal }
    );
    if (!res.ok) return null;
    const t = (await res.json()).daily?.temperature_2m_max?.[0];
    return Number.isFinite(t) ? Math.round(t) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}

const BRIEF_HOUR = 8;
const TRIP_COLS = 'id, owner_id, title, destination, country, destinations, cover_image, share_code, days';

// "Good morning, day N", at eight on the clock of the place itself. The daily tick finds
// the next eight o'clock there and asks for it back; when it is morning there right now
// (a trip in Israel, or in Greece) it simply sends. Day 1 is the exception: that morning is
// spent at home before the flight, so it goes with the Jerusalem tick — eight o'clock in
// Tokyo that day is one at night here.
async function morningBrief(trip) {
  const zones = await moments.zonesForTrip(trip);
  const tz = zones.base || 'Asia/Jerusalem';
  const now = moments.utcToZoned(new Date(), tz);
  const today = now.slice(0, 10);
  const hour = +now.slice(11, 13);
  const start = trip.start;
  if (+trip.day_offset === 0) await briefAt(trip.id, start);
  if (hour >= BRIEF_HOUR && hour < WINDOW_TO && today > start) return briefAt(trip.id, today);
  const date = hour < BRIEF_HOUR ? today : new Date(Date.parse(`${today}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
  if (date <= start || !tripDayOn(trip, date)) return null;
  const at = moments.zonedToUtc(`${date}T0${BRIEF_HOUR}:00`, tz);
  return clock.ringAt(at, { type: 'brief', trip: trip.id, date }, `brief-${trip.id}-${date}`);
}

// 1-based, or null when the date is not one of the trip's
function tripDayOn(trip, date) {
  if (!trip.start) return null;
  const n = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${trip.start}T00:00:00Z`)) / 86400000) + 1;
  return n >= 1 && n <= Math.max(+trip.days || 1, 1) ? n : null;
}

async function briefAt(tripId, date) {
  // read again: between the ask and the morning the trip may have moved, or gone
  const { rows } = await pool.query(
    `SELECT ${TRIP_COLS}, to_char(start_date, 'YYYY-MM-DD') AS start FROM trips WHERE id = $1 AND NOT is_draft`, [tripId]);
  const trip = rows[0];
  const tripDay = trip && tripDayOn(trip, date);
  if (!tripDay || !(await reachable(trip))) return 'nobody';
  if (!(await claim(trip.id, 'remind-daily', date))) return 'gone';
  await sendBrief(trip, tripDay);
  return 'sent';
}

async function sendBrief(trip, tripDay) {
  const { rows: items } = await pool.query(
    `SELECT time_label, title, lat, lon FROM trip_items
     WHERE trip_id = $1 AND day_number = $2
     ORDER BY time_label NULLS LAST, sort_order, id`,
    [trip.id, tripDay]
  );
  const where = trip.country || trip.destination;
  let body;
  if (items.length) {
    const first = items.find((it) => it.lat != null) || {};
    const temp = await todayTemp(first.lat, first.lon);
    body = items.slice(0, 3)
      .map((it) => `${it.time_label ? it.time_label + ' ' : ''}${it.title}`)
      .join(' · ')
      + (items.length > 3 ? ` · ועוד ${items.length - 3}` : '')
      + (temp != null ? ` · ${temp}°` : '');
  } else {
    body = 'יום פתוח במסלול — הזדמנות מצוינת להרפתקה ספונטנית';
  }
  await sendTrip(trip, 'remind-daily', {
    title: `בוקר טוב! יום ${tripDay} בטיול ל${where}`,
    body,
  });
}

// a draft that went quiet gets called back twice at most: after two days and after a
// week (lib/draft-nudge.js). The push opens the route when there is one, and the planning chat
// when the draft never got that far.
const DRAFT_NUDGES = [[2, 'draft-2d'], [7, 'draft-7d']];
async function draftNudges() {
  for (const [age, kind] of DRAFT_NUDGES) {
    const drafts = await drafts_.quietDrafts(age, kind);
    for (const d of drafts) {
      try {
        if (!(await reachable(d)) || !(await claim(d.id, kind))) continue;
        const to = await push.recipients(d.id, d.owner_id, null);
        const copy = drafts_.nudgeCopy(d);
        const sent = await push.sendToUsers(to, {
          kind,
          title: copy.title,
          body: copy.body,
          url: `/trip/${d.share_code}${copy.path}`,
          tag: `trip-${d.share_code}`,
          cover: d.cover_image || null,
          countries: push.tripCountries(d),
        });
        console.log(`reminders: ${kind} draft ${d.id} → ${sent} sent`);
      } catch (err) {
        console.error(`reminders: ${kind} draft ${d.id} failed:`, err.message);
      }
    }
  }
}

// ---------- the moments ----------

// One moment, now: whatever rang — the clock's own message, a tick, someone opening the
// trip — ends here, and only one of them gets to send. The push is worded for how much time
// is really left and goes to everyone on the trip; its tap lands on the moment's own sheet,
// which opens the documents from the phone, so it works where the signal does not.
// → 'sent' | 'nobody' | 'late' | 'early' | 'gone'. Throws when every device failed for a
// reason that may pass, after handing the claim back — the queue then tries again.
async function deliver(id) {
  let m = await moments.withTrip(id);
  if (!m || m.status !== 'active' || m.notified_at) return 'gone';
  // the itinerary may have moved since the ring was set
  if (m.source && m.source.type === 'item' && await moments.follow(m.trip_id)) {
    m = await moments.withTrip(id);
    if (!m || m.notified_at) return 'gone';
  }
  // rung for an hour that is no longer its own: the new one has a ring of its own
  if (moments.ringTime(m) - Date.now() > 30 * 1000) { await moments.arm(m); return 'early'; }
  const left = (new Date(m.starts_at).getTime() - Date.now()) / 60000;
  if (!(await moments.claim(m.id))) return 'gone';
  if (left < -moments.lateOk(m.kind)) { await moments.settle(m.id, 0); return 'late'; }
  const to = await push.recipients(m.trip_id, m.owner_id, null);
  const copy = moments.pushCopy(m, Math.max(left, 0));
  const r = await push.fanOut(to, {
    kind: 'moment',
    title: copy.title,
    body: copy.body,
    url: `/trip/${m.share_code}#moment-${m.id}`,
    tag: `moment-${m.id}`, // its own tag: a bus and a check-in the same morning are two pings
    countries: push.tripCountries(m),
    docs: (m.docs || []).length,
  }, { urgent: true, ttl: (Math.max(left, 0) + moments.lateOk(m.kind)) * 60 });
  if (!r.sent && r.failed) {
    await moments.release(m.id);
    throw new Error(`moment ${m.id}: ${r.failed} device(s) not reached`);
  }
  await moments.settle(m.id, r.sent);
  console.log(`reminders: moment ${m.id} (${m.kind}) trip ${m.trip_id} → ${r.sent}/${r.devices} devices, ${Math.round(left)} min left, ${Math.round((Date.now() - moments.ringTime(m)) / 1000)}s after its ring time`);
  return r.sent ? 'sent' : 'nobody';
}

// the net under the clock: anything already due goes out, and whatever rings within the
// horizon is handed to the clock (again — asking twice is one ring)
async function momentsTick() {
  let sent = 0;
  if (push.enabled) {
    for (const m of await moments.dueMoments()) {
      try { if (await deliver(m.id) === 'sent') sent++; } catch (err) { console.error('reminders:', err.message); }
    }
  }
  await moments.armSoon();
  return sent;
}

// ---------- what the clock hands back ----------
async function ring(message) {
  const msg = message || {};
  if (msg.type === 'moment') return deliver(msg.id);
  if (msg.type === 'brief') return briefAt(msg.trip, msg.date);
  // not a reminder, the same clock: the morning's rounds of missing map pins
  if (msg.type === 'pins') return require('./pin-sweep').chain(msg);
  return 'unknown';
}
clock.onRing(ring);

// A week out, for every traveller on the trip who lent us their Gmail (lib/connectors.js):
// read the mail once, and PROPOSE what it holds — flights, hotels, buses — as moments the
// traveller approves in the app. Nothing is written as active here, and the push says
// "we found", never "we added". Once per trip (push_log), and only where the key to read
// exists. A proposal that already sits on the trip (same title, same hour) is not repeated.
async function proposeFromMail(trip) {
  if (!process.env.OPENAI_API_KEY || !connectors.configured()) return;
  if (!(await claim(trip.id, 'scan-7d'))) return;
  const { scanGmail } = require('../routes/moments');
  const { rows: people } = await pool.query(
    `SELECT DISTINCT u.id FROM users u
     WHERE u.id = $2 OR u.id IN (SELECT user_id FROM trip_participants WHERE trip_id = $1)`,
    [trip.id, trip.owner_id]
  );
  const { rows: have } = await pool.query('SELECT title, starts_at FROM trip_moments WHERE trip_id = $1', [trip.id]);
  const seen = new Set(have.map((h) => `${h.title}|${new Date(h.starts_at).getTime()}`));
  for (const u of people) {
    try {
      if (!(await connectors.enabledFor(u.id)).includes('gmail')) continue;
      if (!(await require('./ai-consent').askedOf(u.id))) continue; // nobody is here to ask
      const r = await scanGmail({ trip, userId: u.id, ph: { distinctId: 'user_' + u.id, traceId: `scan7d-${trip.id}` } });
      const fresh = r.proposals.filter((p) => !p.error && !seen.has(`${p.title}|${new Date(p.starts_at).getTime()}`));
      if (!fresh.length) continue;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await lockTrip(client, trip.id);
        for (const p of fresh) {
          // the attachments ride as references (message + id), so approving on the phone
          // can fetch them through the proxy — the bytes themselves never pass through here
          const docs = (p.attachments || []).map((a) => ({ name: a.name, size: a.size, message: (p.source || {}).id, attachment: a.id, mime: a.mime }));
          const m = moments.cleanMoment({ ...p, status: 'proposed', docs }, trip, { tz: p.tz });
          if (m.error) continue;
          m.stop = null; m.hotel = null; // a proposal puts nothing on the plan until it is approved
          await moments.createMoment(client, trip, m, u.id);
          seen.add(`${m.title}|${m.starts_at.getTime()}`);
        }
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      const where = trip.country || trip.destination;
      const sent = await push.sendToUsers([u.id], {
        kind: 'moment-scan',
        title: `מצאנו ${fresh.length === 1 ? 'הזמנה אחת' : `${fresh.length} הזמנות`} במייל לטיול ל${where}`,
        body: `${fresh.slice(0, 3).map((p) => p.title).join(' · ')}${fresh.length > 3 ? ' ועוד' : ''} — אישור אחד, ונזכיר לכם לפני כל אחת`,
        url: `/trip/${trip.share_code}#moments`,
        tag: `trip-${trip.share_code}-scan`,
        countries: push.tripCountries(trip),
      });
      console.log(`reminders: scan-7d trip ${trip.id} user ${u.id} → ${fresh.length} proposed, ${sent} sent`);
    } catch (err) {
      console.error(`reminders: scan-7d trip ${trip.id} user ${u.id} failed:`, err.message);
    }
  }
}

async function tick() {
  if (!push.enabled) return;
  // the moments first and always: they have their own clock, not the Jerusalem morning
  await momentsTick().catch((err) => console.error('reminders: moments tick failed:', err.message));
  const h = jerusalemHour();
  if (h < WINDOW_FROM || h >= WINDOW_TO) return;
  await draftNudges().catch((err) => console.error('reminders: draft nudges failed:', err.message));
  // the stops a traveller asked us to watch for extreme weather (lib/weather-watch.js) —
  // claimed per watch per day, so the ~8 ticks inside the window ask the model once
  await require('./weather-watch').tick().catch((err) => console.error('reminders: weather watch failed:', err.message));
  // one query catches every trip in the reminder window: a week before through
  // the last trip day. day_offset: -7 = a week out, -1 = tomorrow, 0.. = ongoing.
  // end_date is derived from days, not trusted — it's never recomputed on edits.
  const { rows: trips } = await pool.query(
    `SELECT ${TRIP_COLS}, to_char(start_date, 'YYYY-MM-DD') AS start,
            ((now() AT TIME ZONE 'Asia/Jerusalem')::date - start_date) AS day_offset
     FROM trips
     WHERE NOT is_draft AND start_date IS NOT NULL
       AND (now() AT TIME ZONE 'Asia/Jerusalem')::date
           BETWEEN start_date - 7 AND start_date + (GREATEST(days, 1) - 1)`
  );
  for (const trip of trips) {
    const offset = +trip.day_offset;
    const where = trip.country || trip.destination;
    try {
      if (offset === -7) {
        if (await reachable(trip) && await claim(trip.id, 'remind-7d')) {
          await sendTrip(trip, 'remind-7d', {
            title: `עוד שבוע יוצאים ל${where}!`,
            body: 'זה הזמן לסגור פינות — מסלול, מלונות, תקציב. הכול מחכה בפנים',
          });
        }
        await proposeFromMail(trip).catch((err) => console.error(`reminders: scan-7d trip ${trip.id} failed:`, err.message));
      } else if (offset === -1) {
        if (!(await reachable(trip)) || !(await claim(trip.id, 'remind-1d'))) continue;
        await sendTrip(trip, 'remind-1d', {
          title: `מחר יוצאים ל${where}!`,
          body: 'הציצו ביום הראשון של המסלול וארזו בהתאם ✈️',
        });
      } else if (offset >= 0) {
        if (await reachable(trip)) await morningBrief(trip);
      }
    } catch (err) {
      console.error(`reminders: trip ${trip.id} failed:`, err.message);
    }
  }
}

function start() {
  if (!push.enabled) return; // dev without VAPID keys: stay silent, like push itself
  tick().catch((err) => console.error('reminders tick failed:', err.message));
  setInterval(() => tick().catch((err) => console.error('reminders tick failed:', err.message)), TICK_MS).unref?.();
  setInterval(() => momentsTick().catch((err) => console.error('reminders: moments tick failed:', err.message)), MOMENTS_TICK_MS).unref?.();
}

module.exports = { start, tick, momentsTick, deliver, ring, proposeFromMail };
