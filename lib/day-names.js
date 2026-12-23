// A short name for each day of a trip: "יום 1 · קולוסיאום", "יום 4 · פרוורי רומא"
// (Ofir, Dec 15). The stops' own titles are written to be read on a card ("עתיקות מול
// הים", "אוקיינוס של חיים"), so a name cut from the first of them is often no name at
// all; the model reads the day's places and gives the place or area the day is about.
//
// trips.day_names = { "3": { "t": "פיראוס", "a": 812 } } — `a` is the stop the name hangs
// on. While that stop is still on that day the name holds; once it has moved away (a
// drag, the rain swap, an edit by צפי) the day is named again on the next fill, and until
// then the page reads a name from the day's own stops (public/js/day-titles.js).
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
      `anchor הוא המספר בסוגריים המרובעים של התחנה שהשם הכי נשען עליה, מתוך התחנות של אותו יום. לשני ימים סמוכים שמות שונים.\n\n${lines}`,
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

// ---- a name the traveller typed, read for what it means (Ofir, Dec 15) ----
// "אם שיניתי שם של יום לדיסנילנד ... שזה יעדכן את היום. מנגד אם שיניתי שם אבל המשמעות
// נשארה או שנתתי דגש לתחנה אחרת ביום ... אין מה לעשות שינויים". So a new name is read
// against the day's own stops: a name that still describes them (other words, another
// stop put first) changes nothing; a name that is about another place asks צפי for a
// day built around it, which the traveller sees and approves before anything moves.
const norm = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}\s]+/gu, ' ')
  .replace(/\s+/g, ' ').trim();
const words = (t) => norm(t).split(' ').map((w) => w.replace(/^(ה|ב|ו|ל|מ)(?=\S{3,})/, '')).filter((w) => w.length >= 2);

// every word of the new name already on one of the day's stops, or the name it had
function namesTheDay(title, stops, prev) {
  const ws = words(title);
  if (!ws.length) return true;
  if (prev && norm(prev) === norm(title)) return true;
  const hay = stops.map((it) => words(`${it.title || ''} ${it.place_query || ''} ${it.area || ''}`).join(' ')).join(' | ');
  return ws.every((w) => hay.includes(w));
}

async function judge(trip, day, title, prev) {
  // the whole route, not only this day (Ofir, Dec 15: a day named after another day came
  // back with nearly the same stops — "אין לו את הקונטקסט של שאר הימים")
  const { rows: all } = await pool.query(
    `SELECT id, day_number, title, category, place_query, area FROM trip_items
     WHERE trip_id = $1 ORDER BY day_number, time_label NULLS LAST, sort_order, id`, [trip.id]);
  const { rows: [names] } = await pool.query('SELECT day_titles, day_names, days FROM trips WHERE id = $1', [trip.id]);
  const titles = (names && names.day_titles) || {};
  const auto = (names && names.day_names) || {};
  const days = (names && names.days) || trip.days || 0;
  const stopsOf = (d) => all.filter((it) => it.day_number === d);
  const nameOf = (d) => titles[d] || (auto[d] && auto[d].t) || '';
  const stops = stopsOf(day);
  const t = String(title || '').trim();
  if (!t || namesTheDay(t, stops, prev)) return { changes: false };

  // the name of another day, or every word of it on another day's stops
  const nt = norm(t);
  let onDay = 0;
  for (let d = 1; d <= days && !onDay; d++) {
    if (d === day) continue;
    const other = stopsOf(d);
    if ((nameOf(d) && norm(nameOf(d)) === nt) || (other.length && namesTheDay(t, other.filter((it) => !SKIP.has(it.category)), ''))) onDay = d;
  }

  const ai = require('../routes/ai');
  const dest = [trip.destination, trip.country].filter(Boolean).join(', ');
  const line = (it) => `${it.title}${it.area ? ` [${it.area}]` : ''}`;
  const list = stops.length
    ? stops.map((it) => `- ${it.title}${it.place_query ? ` (${it.place_query})` : ''}${it.area ? ` [${it.area}]` : ''}${it.category ? ` {${it.category}}` : ''}`).join('\n')
    : '(אין תחנות ביום הזה)';
  const route = [];
  for (let d = 1; d <= days; d++) {
    if (d === day) continue;
    const ss = stopsOf(d).filter((it) => !SKIP.has(it.category)).slice(0, 7);
    route.push(`יום ${d}${nameOf(d) ? ` · ${nameOf(d)}` : ''}: ${ss.length ? ss.map(line).join(', ') : '(ריק)'}`);
  }
  const r = await ai.aiJson({
    system: 'אתה עורך מסלולי טיול. אתה מחזיר אך ורק JSON תקין לפי הסכמה.',
    user:
      `טיול ב${dest || 'יעד'}, ${days} ימים. המטייל שינה את השם של יום ${day}${prev ? ` מ"${prev}"` : ''} ל"${t}".\n` +
      `התחנות של יום ${day} עכשיו:\n${list}\n\n` +
      `שאר המסלול:\n${route.join('\n')}\n\n` +
      `האם השם החדש אומר שהיום צריך להיות אחר ממה שהוא? ` +
      `changes=false אם השם עדיין מתאר את אותו יום: ניסוח אחר, כינוי, הדגשה של תחנה אחרת מאותו יום, שם של האזור שבו היום עובר, שם כללי ("יום רגוע", "יום כיף"), או שם שלא אומר שום מקום, אזור, אטרקציה או סוג פעילות ("בדיקה", "בדיקת כותרת", "יום שני", מילים אקראיות). ` +
      `changes=true רק כשהשם הוא על מקום, אזור או סוג יום שאין ביום הזה ("דיסנילנד" ליום של מוזיאונים במרכז העיר, "טיול לפירנצה" ליום ברומא, "יום חוף" ליום של מוזיאונים).\n` +
      `כש-changes=true: focus הוא מה שהשם החדש אומר, במילים של השם עצמו, 1–3 מילים ("דיסנילנד", "פירנצה", "חוף"). אף פעם לא מקום אחר במקומו. ` +
      `on_day הוא מספר היום האחר במסלול שכבר מוקדש ל-focus או שהתחנות העיקריות שלו כבר שם, ו-0 אם אין כזה. ` +
      `in_reach=false כשהמקום שבשם לא נמצא ב${dest || 'יעד'} ולא בטווח טיול יום ממנו (למשל "דיסנילנד" בטיול לאתונה), ואז where הוא איפה הוא באמת, בעברית, מילה או שתיים ("פריז"). אחרת in_reach=true ו-where ריק. ` +
      `whole_day=true כשזה מקום שלוקח יום שלם (פארק שעשועים, טיול יום לעיר אחרת).\n` +
      `warn: משפט אחד קצר ורך בעברית, רק אם יש בעיה אמיתית בשינוי מול שאר המסלול: היום יהיה רחוק מהימים שלפניו ואחריו ויצור הלוך ושוב, יום של טיסה או הגעה שאין בו זמן ליום שלם, מקום שכבר מוקדש לו יום אחר, או סדר שלא הגיוני. אחרת מחרוזת ריקה. בלי המלצות ובלי "כדאי".`,
    schemaName: 'day_title_judge',
    maxTokens: 200,
    timeoutMs: 15000,
    schema: {
      type: 'object', additionalProperties: false, required: ['changes', 'focus', 'whole_day', 'in_reach', 'where', 'on_day', 'warn'],
      properties: {
        changes: { type: 'boolean' }, focus: { type: 'string' }, whole_day: { type: 'boolean' },
        in_reach: { type: 'boolean' }, where: { type: 'string' }, on_day: { type: 'integer' }, warn: { type: 'string' },
      },
    },
  });
  if (!r || !r.changes) return { changes: false };
  // the proposal is about the name that was typed: a focus that shares no word with it
  // (the model answering "אתונה העתיקה" for "דיסנילנד", seen Dec 15) gives way to the name
  let focus = clean(r.focus);
  const tw = words(t);
  if (!focus || !words(focus).some((w) => tw.some((x) => x.includes(w) || w.includes(x)))) focus = t;
  // a place nowhere near the trip is said plainly, and no other day is offered in its place
  if (r.in_reach === false) return { changes: true, focus, far: true, where: clean(r.where) || '' };
  const md = Number(r.on_day);
  if (!onDay && Number.isInteger(md) && md >= 1 && md <= days && md !== day) onDay = md;
  const warn = String(r.warn || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  // the ask goes to צפי's chat, which takes 300 characters and sees the whole route
  let ask;
  if (onDay) {
    ask = `יום ${day} נקרא עכשיו "${t}", ו${focus} כבר ביום ${onDay}. ` +
      `לא לשכפל את התחנות של יום ${onDay}: לחלק את ${focus} בין יום ${onDay} ליום ${day}, ` +
      `ולהוסיף ליום ${day} מקומות של ${focus} שעוד אין במסלול. להוריד מיום ${day} מה שלא מתאים. לא לגעת בשאר הימים.`;
  } else {
    ask = `לבנות מחדש את יום ${day} סביב ${focus} (השם החדש: "${t}"). ` +
      (r.whole_day
        ? `זה יום שלם: ${focus} התחנה המרכזית והיחידה, חוץ מארוחות ונסיעה. `
        : `להוריד מהיום מה שלא מתאים ולהוסיף את מה שהשם מתאר, בשעות סבירות. `) +
      `רק ${focus}, לא מקום אחר במקומו, ובלי תחנות שכבר יש בימים אחרים. לא לגעת בימים אחרים, במלונות או בטיסות.`;
  }
  return { changes: true, focus, whole_day: !!r.whole_day, on_day: onDay || 0, warn, ask: ask.slice(0, 300) };
}

module.exports = { fill, staleDays, clean, judge, namesTheDay };
