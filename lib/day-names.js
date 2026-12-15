// A short name for each day of a trip: "יום 1 · קולוסיאום", "יום 4 · פרוורי רומא"
// (Ofir, Dec 15). The stops' own titles are written to be read on a card ("עתיקות מול
// הים", "אוקיינוס של חיים"), so a name cut from the first of them is often no name at
// all; the model reads the day's places and gives the place or area the day is about.
//
// trips.day_names = { "3": { "t": "פיראוס", "a": 812 } } — `a` is the stop the name hangs
// on. While that stop is still on that day the name holds; once it has moved away (a
// drag, the rain swap, an edit by צפי) the day is named again on the next fill, and until
// then the page reads a name from the day's own stops (public/js/trip-calendar.js).
// A name a traveller typed (trips.day_titles) is never touched here and always wins.
const { pool } = require('./db');

const SKIP = new Set(['אוכל', 'נסיעה', 'לינה']);
const GENERIC = /^(יום|טיול|סיור|סיבוב|ביקור|הגעה|חזרה|יום חופשי|יום טיול|טיול בעיר|יום בעיר|חוויות?|זמן חופשי)$/;
const lastFill = new Map(); // trip id → ms; one model call per trip at most every 45s

function clean(t) {
  return String(t || '').replace(/[\u0000-\u001f\u007f"״]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^יום\s*\d+\s*[-–·:]\s*/, '').slice(0, 26).trim();
}

// days whose name is missing or hangs on a stop that has left them
function staleDays(items, days, names) {
  const byDay = new Map();
  for (const it of items) {
    if (!byDay.has(it.day_number)) byDay.set(it.day_number, []);
    byDay.get(it.day_number).push(it);
  }
  const out = [];
  for (let d = 1; d <= days; d++) {
    const list = byDay.get(d) || [];
    if (!list.some((it) => !SKIP.has(it.category))) continue; // nothing to name it by
    const n = names && names[d];
    if (n && n.t && list.some((it) => it.id === n.a)) continue;
    out.push({ day: d, stops: list });
  }
  return out;
}

async function fill(trip, { force = false } = {}) {
  const { rows: items } = await pool.query(
    `SELECT id, day_number, title, category, place_query, area FROM trip_items
     WHERE trip_id = $1 ORDER BY day_number, time_label NULLS LAST, sort_order, id`, [trip.id]);
  const { rows: [row] } = await pool.query('SELECT day_names FROM trips WHERE id = $1', [trip.id]);
  const names = (row && row.day_names) || {};
  const stale = staleDays(items, trip.days || 0, force ? {} : names);
  if (!stale.length) return { day_names: names, named: 0 };
  const now = Date.now();
  if (!force && now - (lastFill.get(trip.id) || 0) < 45_000) return { day_names: names, named: 0, wait: true };
  lastFill.set(trip.id, now);

  const ai = require('../routes/ai');
  const dest = [trip.destination, trip.country].filter(Boolean).join(', ');
  const lines = stale.map(({ day, stops }) =>
    `יום ${day}: ` + stops.map((it) => `[${it.id}] ${it.title}${it.place_query ? ` (${it.place_query})` : ''}${it.category ? ` {${it.category}}` : ''}`).join(' · ')).join('\n');
  const r = await ai.aiJson({
    system: 'אתה עורך מסלולי טיול. אתה מחזיר אך ורק JSON תקין לפי הסכמה.',
    user:
      `טיול ב${dest || 'יעד'}. לכל יום ברשימה תן שם קצר שאומר על מה היום, כמו שמטיילים קוראים לו בפה: ` +
      `שם המקום המרכזי של היום או האזור שבו הוא עובר ("קולוסיאום ופורום", "הוותיקן", "בלם", "פיראוס", "נאפפליו", "פרוורי רומא").\n` +
      `כללים: 1–3 מילים, עד 22 תווים. בעברית מדוברת, בכתיב שבו מופיעים השמות בתחנות. ` +
      `שם של מקום אמיתי מהתחנות, לא תיאור ("עתיקות מול הים" לא, "פיראוס" כן). ` +
      `בלי "יום", בלי "טיול", "סיור", "ביקור", בלי אמוג'ים, בלי מירכאות. אוכל ונסיעות לא קובעים את השם, אלא אם אין שום דבר אחר. ` +
      `anchor הוא המספר בסוגריים המרובעים של התחנה שהשם הכי נשען עליה, מתוך התחנות של אותו יום.\n\n${lines}`,
    schemaName: 'day_names',
    maxTokens: 60 + stale.length * 40,
    timeoutMs: 20000,
    schema: {
      type: 'object', additionalProperties: false, required: ['days'],
      properties: {
        days: {
          type: 'array',
          items: {
            type: 'object', additionalProperties: false, required: ['day', 'name', 'anchor'],
            properties: { day: { type: 'integer' }, name: { type: 'string' }, anchor: { type: 'integer' } },
          },
        },
      },
    },
  });
  const got = {};
  for (const x of (r && Array.isArray(r.days) ? r.days : [])) {
    const s = stale.find((d) => d.day === x.day);
    if (!s) continue;
    const t = clean(x.name);
    if (!t || t.length < 2 || GENERIC.test(t)) continue;
    const anchor = s.stops.find((it) => it.id === x.anchor) || s.stops.find((it) => !SKIP.has(it.category));
    got[x.day] = { t, a: anchor.id };
  }
  if (!Object.keys(got).length) return { day_names: names, named: 0 };
  // merged in the database, so two fills (or a fill and a day swap) never undo each other
  const { rows: [after] } = await pool.query(
    `UPDATE trips SET day_names = COALESCE(day_names, '{}'::jsonb) || $2::jsonb WHERE id = $1 RETURNING day_names`,
    [trip.id, JSON.stringify(got)]);
  return { day_names: (after && after.day_names) || got, named: Object.keys(got).length };
}

module.exports = { fill, staleDays, clean };
