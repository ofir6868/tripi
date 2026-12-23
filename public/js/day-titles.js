// A day's name as the page shows it: "יום 1 · קולוסיאום" (Ofir, Dec 15).
//
// A name a traveller typed (trip.day_titles) wins. Then the model's name (trip.day_names,
// lib/day-names.js) while the stop it hangs on is still on that day. Else one read off
// the day's own stops, so a day never waits for a name and a moved stop takes its name
// along at once; the model's name comes in over it when the page asks (trip.js).
//
// Two days in a row never share a name while either has another stop to be named by
// (Dec 23 2026: "אן באנג" on both days in Hoi An). The later day gives way first, then the
// earlier one; a typed name never does. Two days that hold nothing but the one place keep
// its name: it is true of both, and there is nothing else to call them.
const DayTitles = (() => {
  const SKIP = new Set(['אוכל', 'נסיעה', 'לינה']);
  const FIRST = ['אטרקציה', 'היסטוריה', 'תרבות', 'אמנות', 'נוף', 'טבע', 'ים', 'עיר'];

  function cut(title) {
    let t = String(title || '').trim();
    const verb = /^(מתחילים|פותחים|מסיימים|ממשיכים|יורדים|עולים|מטיילים|מטפסים|בוקר|ערב|צהריים|לילה|סיבוב|טיול|ביקור|שיטוט|טבילה|תצפית|שקיעה|זריחה|הפלגה|פסק זמן|רגע של \S+|ארוחת \S+)\s+/;
    if (verb.test(t)) {
      t = t.replace(verb, '');
      t = t.replace(/^(בין|על|אל|מול|ליד|לאורך|דרך|לשכבות)\s+/, '');
      t = t.replace(/^[בלמ](?=[\u05d0-\u05ea]{2})/, ''); // "בקולוסיאום" → "קולוסיאום"
    }
    t = t.split(/\s+(?:עם|בשעות|בשקיעה|בבוקר|בערב|בלילה|מקרוב)\s|\s*[(:,–—-]\s*/)[0].trim();
    if (t.length > 22) t = t.slice(0, 22).replace(/\s+\S*$/, '');
    return t;
  }

  const rank = (it) => { const i = FIRST.indexOf(it.category); return i < 0 ? 99 : i < 2 ? 0 : 1; };
  // the stops a day can be named by, the best first
  const anchors = (items) => items.filter((it) => !SKIP.has(it.category)).sort((a, b) => rank(a) - rank(b));

  function derived(trip, d, items) {
    const best = anchors(items)[0];
    if (best) return cut(best.title);
    const ride = items.find((it) => it.category === 'נסיעה');
    if (!ride) return '';
    if (d === trip.days) return 'חזרה הביתה';
    const to = ride.transit && ride.transit.to && (ride.transit.to.city || ride.transit.to.name);
    return to ? `הגעה ל${String(to).slice(0, 16)}` : 'יום של דרכים';
  }

  function own(trip, d, items) {
    const typed = trip.day_titles && trip.day_titles[d];
    if (typed) return { text: typed, src: 'user' };
    const auto = trip.day_names && trip.day_names[d];
    if (auto && auto.t && items.some((it) => it.id === auto.a)) return { text: auto.t, src: 'auto', on: auto.a };
    return { text: derived(trip, d, items), src: 'derived', on: (anchors(items)[0] || {}).id };
  }

  const bare = (s) => String(s || '').replace(/["'׳״`’]/g, '').replace(/\s+/g, ' ').trim();
  const words = (s) => bare(s).split(' ').filter(Boolean).map((w) => w.replace(/^[בהולמ](?=[\u05d0-\u05ea]{2})/, ''));
  // "אן באנג", "חוף אן באנג" and "בוקר באן באנג" read as one name too
  function same(a, b) {
    const x = words(a), y = words(b);
    if (!x.length || !y.length) return false;
    const [long, short] = x.length >= y.length ? [x, y] : [y, x];
    return ` ${long.join(' ')} `.includes(` ${short.join(' ')} `);
  }

  // every day's name, 1..trip.days: { text, src, on: the stop it rests on } and, for a day that gave way, `a`: the
  // stop it is named by instead (the day's picture follows it)
  function all(trip, items) {
    const by = new Map();
    for (const it of items) { if (!by.has(it.day_number)) by.set(it.day_number, []); by.get(it.day_number).push(it); }
    const on = (d) => by.get(d) || [];
    const out = {};
    for (let d = 1; d <= (trip.days || 0); d++) out[d] = own(trip, d, on(d));
    const textOf = (d) => (out[d] ? out[d].text : '');
    const other = (d) => {
      if (out[d].src === 'user' || !anchors(on(d)).length) return false;
      for (const it of anchors(on(d))) {
        if (it.id === out[d].on) continue;
        const t = cut(it.title);
        if (t.length < 2 || [textOf(d - 1), textOf(d), textOf(d + 1)].some((x) => same(x, t))) continue;
        out[d] = { text: t, src: out[d].src, on: it.id, a: it.id };
        return true;
      }
      return false;
    };
    for (let d = 2; d <= (trip.days || 0); d++) if (same(textOf(d - 1), textOf(d))) other(d) || other(d - 1);
    return out;
  }

  // one day's, for the many places that ask day by day: worked out again only when a stop
  // or a name has changed
  let key = null, kept = {};
  function of(trip, items, d) {
    const k = `${trip.id}|${trip.days}|${JSON.stringify([trip.day_titles, trip.day_names])}|${items.map((it) => `${it.id}:${it.day_number}:${it.category}:${it.title}`).join('|')}`;
    if (k !== key) { key = k; kept = all(trip, items); }
    return kept[d] || own(trip, d, items.filter((it) => it.day_number === d));
  }

  return { SKIP, cut, same, all, of };
})();

if (typeof module !== 'undefined') module.exports = DayTitles;
