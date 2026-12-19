// While Tzafi builds a trip, the wait is the destination itself: a stack of the places
// worth knowing there (routes/swipe.js), drawn by the build screen's component
// (web/src/trip/build.jsx), where the traveller marks a card ♥ or ✕. This file is what
// happens to the ♥ once the route lands (merge(), called by trip.js): each place joins
// the day whose stops sit nearest it, never one that's far from every stop, and never
// one the route already has. And to the ✕ (Dec 19, the deck became a step of its own):
// a place they said no to does not stay in the route the build wrote.
(function () {
  const MAX_ADD = 5;
  const NEAR_KM = 0.25;
  const FAR_KM = 45;
  const likesKey = (code) => 'tm_swipe_likes_' + code;
  const skipsKey = (code) => 'tm_swipe_skips_' + code;
  const KEEP = 2; // a day never drops below this many stops for a ✕
  const SAME_KM = 0.2;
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

  function readSkips(code) {
    try { return JSON.parse(localStorage.getItem(skipsKey(code)) || '[]') || []; } catch { return []; }
  }
  function clearSkips(code) {
    try { localStorage.removeItem(skipsKey(code)); } catch { /* gone with the tab */ }
  }

  const km = (a, b) => {
    const r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r;
    const dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  const has = (v) => typeof v === 'number' && isFinite(v);

  // the route already goes there: the name in a stop's title, or a stop on the same spot
  function inRoute(c, items) {
    const title = String(c.t || '').trim();
    return (items || []).some((it) => (title && String(it.title || '').includes(title))
      || (has(c.lat) && has(c.lon) && has(it.lat) && has(it.lon) && km(it, c) < NEAR_KM));
  }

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
      if (inRoute(c, items) || out.some((o) => o.title === title)) continue;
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

  // Which stops of the route are the places marked ✕: the same spot on the map, or the
  // place's name in the stop's title. A meal, a ride and a bed are never taken out (a
  // dinner "in Trastevere" is still dinner), nor anything they also marked ♥, and a day
  // keeps at least KEEP stops. Pure, like plan().
  function drop(skips, items, likes = []) {
    const out = [];
    const liked = new Set((likes || []).map((c) => c.q));
    const left = {};
    const fixed = (it) => ['אוכל', 'נסיעה', 'לינה'].includes(it.category);
    for (const it of items || []) if (!fixed(it)) left[it.day_number] = (left[it.day_number] || 0) + 1;
    for (const c of skips || []) {
      if (liked.has(c.q)) continue;
      const title = String(c.t || '').trim();
      for (const it of items || []) {
        if (fixed(it) || out.includes(it) || (left[it.day_number] || 0) <= KEEP) continue;
        const near = has(c.lat) && has(c.lon) && has(it.lat) && has(it.lon) && km(it, c) < SAME_KM;
        const named = title.length >= 3 && String(it.title || '').includes(title);
        if (!near && !named) continue;
        out.push(it);
        left[it.day_number]--;
      }
    }
    return out;
  }

  // On the trip page, once the route is in: the liked places go in quietly, one by one,
  // and a single line says how many joined. Runs once per trip; the likes are cleared.
  async function merge({ code, items, days, addItem, removeItem, toast }) {
    const likes = readLikes(code);
    const skips = readSkips(code);
    if ((!likes.length && !skips.length) || !items || !items.length) return;
    writeLikes(code, []);
    clearSkips(code);
    const gone = removeItem ? drop(skips, items, likes) : [];
    let out = 0;
    for (const it of gone) {
      try { await removeItem(it); out++; } catch { break; }
    }
    const rest = (items || []).filter((it) => !gone.includes(it));
    const adds = plan(likes, rest, days);
    let n = 0;
    for (const a of adds) {
      try { await addItem(a); n++; } catch { break; }
    }
    // a ♥ on a place the build already put in counts too: it is in the route, as asked
    const kept = n + likes.filter((c) => inRoute(c, rest)).length;
    const said = [
      kept ? L(kept === 1 ? 'המקום שאהבתם במסלול' : `${kept} המקומות שאהבתם במסלול`, `${kept} place${kept === 1 ? '' : 's'} you liked in your route`) : '',
      out ? L(out === 1 ? 'מקום אחד שדילגתם עליו יצא' : `${out} מקומות שדילגתם עליהם יצאו`, `${out} you skipped taken out`) : '',
    ].filter(Boolean).join(L(', ו', ', '));
    if (said && toast) toast(said, 'ok');
    if (n || out) TRIPMAKER.track?.('plan_swipe_merged', { code, added: n, liked: likes.length, removed: out, skipped: skips.length });
  }

  const api = { merge, plan, drop };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.BuildSwipe = api;
})();
