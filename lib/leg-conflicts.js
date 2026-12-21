// Stops a flight (or train, bus, ferry) leaves no room for.
//
// Ofir, 2026-12-21: the chat added the flight home on day 7 at 09:50 and left the
// stops from 09:30 on where they were; told "that makes no sense", it answered "I
// didn't change them, you can move them by hand". A leg decides what fits around it
// on its day, so the chat has to see that — in the trip as it is (a block in its
// prompt) and in what it is about to propose (one repair round in routes/ai.js).
//
// The window a leg takes, by its direction:
// - home (to Israel, or the trip's last day): from the airport check-in, 3h before the
//   departure, to the end of the day.
// - out from home (from Israel): from the start of the day to an hour after landing.
// - anything in between: 2h before departure to an hour after arrival (the departure
//   hour alone when the arrival is not known).
// A stop with no hour is left alone — it can't be told to clash with anything.

const HOME_CODES = new Set(['TLV', 'ETM', 'HFA', 'VDA', 'ETH']);
const HOME_NAME = /תל[\s-]?אביב|נתב"?ג|נתב״ג|ישראל|רמון|אילת|חיפה|tel[\s-]?aviv|israel|ben[\s-]?gurion/i;
const TRANSIT = 'נסיעה';
const LODGING = 'לינה';

const mins = (s) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(s || ''));
  return m ? (+m[1]) * 60 + (+m[2]) : null;
};
const hhmm = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const isHome = (end) => !!end && ((end.code && HOME_CODES.has(String(end.code).toUpperCase())) || HOME_NAME.test(end.name || ''));

// a leg → { day, from, to, label } in minutes of its day, or null when it says too little
function legWindow(leg, lastDay) {
  const t = leg.transit || {};
  const dep = mins(t.dep || leg.time_label);
  if (dep == null) return null;
  const arr = mins(t.arr);
  const overnight = (parseInt(t.arr_days, 10) || 0) > 0;
  const home = isHome(t.to) || (!t.to && leg.day_number === lastDay && /טיס|flight/i.test(leg.title || ''));
  const out = isHome(t.from);
  let from; let to;
  if (home) { from = dep - 180; to = 24 * 60; }
  else if (out) { from = 0; to = arr != null && !overnight ? arr + 60 : dep; }
  else { from = dep - 120; to = overnight ? 24 * 60 : arr != null && arr > dep ? arr + 60 : dep; }
  return { day: leg.day_number, from: Math.max(from, 0), to: Math.min(to, 24 * 60), dep, home, label: leg.title || 'הנסיעה' };
}

// conflicts in a list of stops (trip_items rows, or the same shape) →
// [{ leg, stops: [{ id, title, time_label }] }], one entry per leg that has any
function findConflicts(items, days) {
  const lastDay = parseInt(days, 10) || null;
  const legs = items.filter((it) => it.category === TRANSIT && (it.transit || /טיס|flight/i.test(it.title || '')));
  const out = [];
  for (const leg of legs) {
    const w = legWindow(leg, lastDay);
    if (!w) continue;
    const stops = items.filter((it) => it !== leg && it.day_number === w.day && it.category !== TRANSIT && it.category !== LODGING)
      .filter((it) => { const m = mins(it.time_label); return m != null && m >= w.from && m < w.to; });
    if (stops.length) out.push({ leg: { id: leg.id, title: w.label, day: w.day, dep: hhmm(w.dep), home: w.home, from: hhmm(w.from) }, stops });
  }
  return out;
}

// the trip as a proposal would leave it: ops (add/update/delete) and leg_set actions
// laid over the current stops, without writing anything
function afterProposal(items, ops = [], acts = []) {
  const byId = new Map(items.map((it) => [it.id, { ...it }]));
  let tmp = -1;
  for (const op of ops || []) {
    if (!op) continue;
    if (op.action === 'delete') byId.delete(op.id);
    else if (op.action === 'update' && byId.has(op.id)) {
      const cur = byId.get(op.id);
      for (const k of ['day_number', 'time_label', 'title', 'category']) if (op[k] != null) cur[k] = op[k];
    } else if (op.action === 'add') {
      byId.set(tmp, { id: tmp, day_number: op.day_number, time_label: op.time_label, title: op.title, category: op.category, added: true });
      tmp--;
    }
  }
  for (const a of acts || []) {
    if (!a || a.kind !== 'leg_set') continue;
    if (a.id != null && byId.has(a.id)) {
      const cur = byId.get(a.id);
      cur.transit = { ...(cur.transit || {}), ...(a.transit || {}) };
      if (a.transit && a.transit.dep) cur.time_label = a.transit.dep;
    } else if (a.id == null) {
      byId.set(tmp, { id: tmp, day_number: a.day_number, time_label: a.transit && a.transit.dep, title: a.title, category: TRANSIT, transit: a.transit, added: true });
      tmp--;
    }
  }
  return [...byId.values()];
}

// what a proposal leaves clashing that it did not already clash with before — only
// the new trouble is the proposal's to fix
function newConflicts(items, ops, acts, days) {
  const before = new Set(findConflicts(items, days).flatMap((c) => c.stops.map((s) => `${c.leg.id}:${s.id}`)));
  return findConflicts(afterProposal(items, ops, acts), days)
    .map((c) => ({ ...c, stops: c.stops.filter((s) => c.leg.id < 0 || !before.has(`${c.leg.id}:${s.id}`)) }))
    .filter((c) => c.stops.length);
}

const stopLine = (s) => `${s.id > 0 ? `#${s.id} ` : ''}${s.time_label} ${s.title}`;
const legLine = (c) => `יום ${c.leg.day}: ${c.leg.title} ב-${c.leg.dep}${c.leg.home ? ` (טיסה הביתה — צריך להיות בשדה מ-${c.leg.from} בערך)` : ''}`;

// the block the chat reads with the trip: what already does not fit
function promptBlock(items, days) {
  const cs = findConflicts(items, days);
  if (!cs.length) return '';
  return `\nבעיות במסלול כרגע (תחנות שהנסיעה לא משאירה להן זמן):\n${cs.map((c) => `- ${legLine(c)} — ואחריה/סביבה: ${c.stops.map(stopLine).join(', ')}`).join('\n')}\n` +
    'כשהמטיילים מעירים על זה, או כשהבקשה נוגעת ליום הזה — מציעים את התיקון ב-ops (update לשעה מוקדמת יותר או ליום אחר, או delete), ולא שולחים אותם לתקן לבד.\n';
}

// the note the repair round adds to the turn
function repairNote(cs) {
  return '\n\nבדיקה של ההצעה שלכם: היא משאירה תחנות שהנסיעה לא משאירה להן זמן:\n' +
    cs.map((c) => `- ${legLine(c)}: ${c.stops.map(stopLine).join(', ')}`).join('\n') +
    '\nהחזירו את אותה הצעה, ובאותו תור גם ops לתחנות האלה: update שמקדים אותן לפני החלון או מעביר אותן ליום אחר שמתאים, או delete כשאין להן מקום. ' +
    'ב-text אמרו במשפט מה קורה איתן ("הזזתי את X ל-08:00 ואת Y ליום 6"). אל תאמרו שלא שיניתם ואל תשלחו לתקן ידנית.';
}

module.exports = { findConflicts, afterProposal, newConflicts, promptBlock, repairNote, legWindow };
