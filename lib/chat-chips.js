// The chips under צפי's newest message: the likeliest next thing the traveller would
// type, one tap away. Two sources, one rule.
//
// - The model's own, in the same JSON as its answer (routes/plan.js turnPrompt — no
//   extra call). cleanChips() holds them to what a chip is: a whole message that works
//   when sent as it is, short enough for one line on a phone, Hebrew, no emoji soup,
//   no "לשנות משהו" that only leads to a question back, no two that say the same.
// - editChips(): the moments the model is not asked — the build has just landed, or a
//   finished trip opens its chat — get edits worked out from the trip itself: its
//   busiest day, its hotel, its longest stretch. Specific to this trip, never onboarding
//   (Ofir, Dec 15: "תשפר את ההצעות בצ׳יפים של הצ׳אט").

const MAX_CHIPS = 3;
// past this a chip wraps or scrolls off a phone's row before it is read
const MAX_LEN = 28;
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu;
// chips that answer nothing: tapping one only earns a question back
// a chip that keeps everything as it is changes nothing — the traveller just doesn't tap
const NOOP = /^(להשאיר|תשאיר|להישאר|נשאיר|השאירו)\s.*(כך|ככה|כמו שהוא|כמו שהיא|כמו שזה)$|^(להשאיר|תשאיר|להישאר עם|השאירו) (את )?(המסלול|הכול|הכל)$/u;
const EMPTY = /^(לשנות משהו|רוצה לשנות|לשנות|משהו אחר|אחר|עוד|עוד משהו|שאלה אחרת|לא תודה|לא|אולי|תודה|אוקיי?|סבבה)$/;
// the ones the page paints itself (public/js/trip-plan.js) — never twice in a row
const PAGE_OWN = /השלים את שאר הימים|לבנות את השבוע הבא|עדכון הטיסות/;

const norm = (s) => s.replace(/[\s.,!?׳'"״־–—-]+/g, '').toLowerCase();

function cleanChips(raw, { max = MAX_CHIPS } = {}) {
  const out = [];
  const seen = new Set();
  for (const r of Array.isArray(raw) ? raw : []) {
    const s = String(r || '').replace(EMOJI, '').replace(/\s+/g, ' ').trim()
      .replace(/^["'״׳]+|["'״׳]+$/g, '').trim();
    if (!s || s.length > MAX_LEN) continue;
    if (EMPTY.test(s.replace(/[.!]+$/, '')) || NOOP.test(s.replace(/[.!]+$/, ''))) continue;
    if (PAGE_OWN.test(s)) continue;
    const k = norm(s);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

// a short place name for a chip: "Chiang Mai, Thailand" → "Chiang Mai"; a long one is left out
function shortName(s) {
  const n = String(s || '').split(/[,(·]/)[0].trim();
  return n && n.length <= 14 ? n : '';
}

const isTransit = (it) => it.category === 'נסיעה' || it.category === 'לינה';

// edits for a built trip, from what is in it. `items` are trip_items rows, `hotels`
// trip_hotels rows, `areas` the plan state's split ({ area, from, to, cities }).
function editChips({ trip, items = [], hotels = [], areas = [] } = {}) {
  const days = Math.max(1, trip && trip.days ? trip.days : 1);
  const stops = items.filter((it) => !isTransit(it));
  const per = new Array(days + 1).fill(0);
  for (const it of stops) if (it.day_number >= 1 && it.day_number <= days) per[it.day_number]++;
  const out = [];

  // the day that will tire them: five stops or more, the busiest one
  let heavy = 0;
  for (let d = 1; d <= days; d++) if (per[d] >= 5 && (!heavy || per[d] > per[heavy])) heavy = d;
  if (heavy) out.push(`פחות עמוס ביום ${heavy}`);

  // where they sleep decides where they eat in the evening
  if (hotels.length) out.push('מסעדות טובות ליד המלון');
  else if (stops.length) out.push('איפה כדאי לישון?');

  // a longer trip: one more day where it is spent the longest, or a slow day in the middle
  const blocks = (areas || []).filter((a) => a && a.from && a.to);
  if (blocks.length >= 2) {
    const long = [...blocks].sort((a, b) => (b.to - b.from) - (a.to - a.from))[0];
    const name = shortName((long.cities && long.cities[0]) || long.area);
    // Hebrew joins ב to a Hebrew name, and with a hyphen to one in Latin letters
    if (name) out.push(`עוד יום ב${/^[A-Za-z]/.test(name) ? '-' : ''}${name}`);
  } else if (days >= 6) {
    // a week in one place runs long without a slower day
    out.push('יום רגוע באמצע הטיול');
  } else if (days >= 2) {
    // a short break: the evening is what's usually missing
    const nights = stops.filter((it) => it.category === 'חיי לילה').length;
    out.push(nights ? 'עוד מקום טוב לארוחת ערב' : 'מה עושים בערב?');
  }
  return cleanChips(out);
}

// a chip that only says yes to a proposal
const APPROVE = /^(מאשר|מאשרים|מאשרת|לאשר|אשרו|אשר|אישור|כן|סבבה|יאללה|סגור|מעולה)(\s|$|[,.!])/u;

module.exports = {
  APPROVE, cleanChips, editChips, MAX_CHIPS, MAX_LEN };
