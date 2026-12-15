// While Tzafi builds a trip, the wait is the destination itself: a stack of the places
// worth knowing there (routes/swipe.js), drawn by the build screen's component
// (web/src/trip/build.jsx), where the traveller marks a card ♥ or ✕. This file is what
// happens to the ♥ once the route lands (merge(), called by trip.js): each place joins
// the day whose stops sit nearest it, never one that's far from every stop, and never
// one the route already has.
(function () {
  const MAX_ADD = 5;
  const NEAR_KM = 0.25;
  const FAR_KM = 45;
  const likesKey = (code) => 'tm_swipe_likes_' + code;
  const en = () => document.documentElement.lang === 'en';
  const L = (he, english) => (en() ? english : he);

  function readLikes(code) {
    try { return JSON.parse(localStorage.getItem(likesKey(code)) || '[]') || []; } catch { return []; }
  }
  function writeLikes(code, list) {
    try {
      if (list.length) localStorage.setItem(likesKey(code), JSON.stringify(list.slice(-20)));
      else localStorage.removeItem(likesKey(code));
    } catch { /* the likes stay in this tab only */ }
  }

  const km = (a, b) => {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const has = (v) => typeof v === 'number' && isFinite(v);

  // Which day each liked place joins: the one whose stops are nearest it. A place far from
  // every stop (a day trip the route doesn't make) and one the route already has are left
  // out. Pure, so tools/swipe-check.js can hold it to that.
  function plan(likes, items, days) {
    const placed = (items || []).filter((it) => has(it.lat) && has(it.lon) && it.day_number >= 1);
    const out = [];
    const count = {};
    for (const it of items || []) count[it.day_number] = (count[it.day_number] || 0) + 1;
    for (const c of likes || []) {
      if (out.length >= MAX_ADD || !has(c.lat) || !has(c.lon)) continue;
      const title = String(c.t || '').trim();
      const dup = (items || []).some((it) => (title && String(it.title || '').includes(title))
        || (has(it.lat) && has(it.lon) && km(it, c) < NEAR_KM));
      if (dup || out.some((o) => o.title === title)) continue;
      let best = null;
      for (const it of placed) {
        if (days && it.day_number > days) continue;
        const d = km(it, c);
        if (!best || d < best.d || (d === best.d && (count[it.day_number] || 0) < (count[best.day] || 0))) best = { d, day: it.day_number };
      }
      if (!best || best.d > FAR_KM) continue;
      count[best.day] = (count[best.day] || 0) + 1;
      out.push({ day_number: best.day, title, category: c.cat || 'אטרקציה', place_query: c.q, lat: c.lat, lon: c.lon, note: c.line || null });
    }
    return out;
  }

  // On the trip page, once the route is in: the liked places go in quietly, one by one,
  // and a single line says how many joined. Runs once per trip; the likes are cleared.
  async function merge({ code, items, days, addItem, toast }) {
    const likes = readLikes(code);
    if (!likes.length || !items || !items.length) return;
    writeLikes(code, []);
    const adds = plan(likes, items, days);
    let n = 0;
    for (const a of adds) {
      try { await addItem(a); n++; } catch { break; }
    }
    if (n && toast) toast(L(`♥ ${n === 1 ? 'המקום שסימנתם נוסף' : `${n} המקומות שסימנתם נוספו`} למסלול`, `♥ ${n} place${n === 1 ? '' : 's'} you liked added to your route`), 'ok');
    if (n) TRIPMAKER.track?.('plan_swipe_merged', { code, added: n, liked: likes.length });
  }

  const api = { merge, plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.BuildSwipe = api;
})();
