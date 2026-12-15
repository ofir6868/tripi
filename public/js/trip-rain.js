// "צפוי גשם" on a day of the trip, and the one tap that plans around it (2026-12-15).
//
// The trip page already shows each day's forecast as a quiet chip. A chip says the
// weather; it doesn't say what to do about it. So on a dated trip that the real
// forecast reaches (never the historical averages — `est`), a day that will rain AND
// has stops outside (nature, beach, a view, a park…) gets one more quiet line under its
// header:
//   - a dry day nearby in the same area, no travel on either day, with room for them →
//     "להעביר את הפארק ליום N": only the wet day's OUTSIDE stops move, each keeping its
//     own hour. Not a whole-day swap: that only brought the dry day's outdoor stops into
//     the rain (Trevi, 2026-12-15). The line turns into "הועבר ליום N · ביטול".
//   - no such day → "חלופה מקורה": צפי opens on that day and is already asking for a
//     covered place near the day's stops.
// Nothing on a dry day, an undated trip, a far-off trip, a day with nothing outside, or
// for anyone who can't edit the trip. One accent: the action, nothing else.
//
// The same rule decides on the server what צפי hears about the weather
// (lib/trip-forecast.js), so the page and the chat never disagree about which day is wet.
const TripRain = (() => {
  const RAIN = (c) => (c >= 61 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
  const wet = (w) => !!w && !w.est && Number.isFinite(w.code) && RAIN(w.code) && (w.rain == null || w.rain >= 50);
  const OUT_CATS = new Set(['טבע', 'ים', 'נוף']);
  const OUT_WORDS = /פארק|גן |גני |גנים|חוף|תצפית|טיילת|הליכה|סיור רגלי|שייט|רכבל|אגם|מפל|מזרק|כיכר|גבעת|park|garden|beach|viewpoint|lookout|hike|trail|walk|boat|cruise|lake|waterfall|fountain|piazza|square|hill/i;
  const fixed = (it) => it.category === 'נסיעה' || it.category === 'לינה';
  // outside: a nature/beach/view stop, or any sight whose name says park, fountain, square…
  const outdoor = (it) => !fixed(it) && it.category !== 'אוכל' && (OUT_CATS.has(it.category) || OUT_WORDS.test(`${it.title || ''} ${it.place_query || ''}`));
  const MAX_STOPS = 6; // a dry day already this full doesn't take more
  const UMBRELLA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z"/><path d="M12 12v6.5a2 2 0 0 1-4 0"/></svg>';
  const UNDO_MS = 2 * 60 * 1000;

  let undo = null; // { day, other, before: [{day, ids}], until }
  let bound = null;

  const weatherOf = (ctx, d) => {
    const date = ctx.dayDate(d);
    return date ? (ctx.weather() || {})[TRIPMAKER.isoDate(date)] || null : null;
  };
  const stopsOf = (ctx, d) => ctx.state.items.filter((it) => it.day_number === d);
  const hasTravel = (ctx, d) => stopsOf(ctx, d).some((it) => it.category === 'נסיעה');
  const loadOf = (ctx, d) => stopsOf(ctx, d).filter((x) => !fixed(x)).length;
  const short = (s) => { const t = String(s || '').split(/[—–(,]/)[0].trim(); return t.length > 22 ? `${t.slice(0, 21)}…` : t; };

  // what to offer on `day`, or null for nothing
  function plan(ctx, day) {
    if (!ctx.canEdit || !ctx.trip.start_date) return null;
    if (undo && undo.day === day && Date.now() < undo.until) return { kind: 'undo', other: undo.other, done: undo.done };
    if (!wet(weatherOf(ctx, day))) return null;
    const out = stopsOf(ctx, day).filter(outdoor);
    if (!out.length) return null;
    if (!hasTravel(ctx, day) && ctx.arrangeCommit) {
      const area = ctx.defaultArea ? ctx.defaultArea(day) : null;
      // the nearest dry day with room; of two as near, the lighter one
      let best = null;
      for (let d = 1; d <= ctx.trip.days; d++) {
        if (d === day) continue;
        const w = weatherOf(ctx, d);
        if (!w || w.est || wet(w) || hasTravel(ctx, d)) continue;
        if (area && ctx.defaultArea && ctx.defaultArea(d) !== area) continue;
        const load = loadOf(ctx, d);
        if (load + out.length > MAX_STOPS) continue;
        const score = Math.abs(d - day) * 10 + load;
        if (!best || score < best.score) best = { d, score };
      }
      if (best) return { kind: 'move', to: best.d, ids: out.map((x) => x.id), what: out.length === 1 ? `את ${short(out[0].title)}` : `${out.length} תחנות בחוץ` };
    }
    return { kind: 'indoor' };
  }

  function lineHtml(ctx, day) {
    const p = plan(ctx, day);
    if (!p) return '';
    const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (p.kind === 'undo') {
      return `<div class="rain-line is-done" data-day="${day}">${UMBRELLA}<span class="rain-txt">${esc(p.done)} ליום ${p.other}</span>` +
        `<span class="rain-dot" aria-hidden="true">·</span><button type="button" class="rain-act" data-rain="undo">ביטול</button></div>`;
    }
    const act = p.kind === 'move'
      ? `<button type="button" class="rain-act" data-rain="move" data-to="${p.to}">להעביר ${esc(p.what)} ליום ${p.to}</button>`
      : '<button type="button" class="rain-act" data-rain="indoor">חלופה מקורה</button>';
    return `<div class="rain-line" data-day="${day}">${UMBRELLA}<span class="rain-txt">צפוי גשם</span><span class="rain-dot" aria-hidden="true">·</span>${act}</div>`;
  }

  // stops sorted by their hour (no hour last), as ids — arrangeCommit keeps each its hour
  const byTime = (arr) => arr.slice()
    .sort((x, y) => (x.time_label ? 0 : 1) - (y.time_label ? 0 : 1) || String(x.time_label || '').localeCompare(String(y.time_label || '')))
    .map((x) => x.id);

  // the wet day's outside stops (decided again now, not from the painted line) go to b
  async function move(ctx, a, b) {
    const A = stopsOf(ctx, a), B = stopsOf(ctx, b);
    const go = A.filter(outdoor);
    if (!go.length) return;
    const before = [{ day: a, ids: byTime(A) }, { day: b, ids: byTime(B) }];
    await ctx.arrangeCommit([
      { day: a, ids: byTime(A.filter((x) => !outdoor(x))) },
      { day: b, ids: byTime([...B, ...go]) },
    ]);
    // the undo line says what moved: "פארק בורגזה הועבר ליום 3" / "2 תחנות הועברו ליום 3"
    const done = go.length === 1 ? `${short(go[0].title)} הועבר` : `${go.length} תחנות הועברו`;
    undo = { day: a, other: b, before, done, until: Date.now() + UNDO_MS };
    ctx.refresh?.(); // the line on day a turns into its undo
    TRIPMAKER.track?.('rain_move', { code: ctx.trip.share_code, from: a, to: b, stops: go.length });
  }

  async function revert(ctx) {
    const u = undo;
    undo = null;
    if (!u) return;
    await ctx.arrangeCommit(u.before);
    TRIPMAKER.track?.('rain_move_undo', { code: ctx.trip.share_code });
  }

  // one listener for both views (the list and the day view), on the page's ctx
  function bind(ctx) {
    bound = ctx;
    if (bind.on) return;
    bind.on = true;
    document.addEventListener('click', async (e) => {
      const b = e.target.closest('.rain-act');
      if (!b || !bound || b.disabled) return;
      e.preventDefault();
      e.stopPropagation();
      const day = +b.closest('.rain-line').dataset.day;
      b.disabled = true;
      try {
        if (b.dataset.rain === 'move') await move(bound, day, +b.dataset.to);
        else if (b.dataset.rain === 'undo') await revert(bound);
        else if (bound.addStop) { TRIPMAKER.track?.('rain_indoor', { code: bound.trip.share_code, day }); bound.addStop(day, { rain: true }); }
      } catch (err) {
        b.disabled = false;
        if (typeof TripPages !== 'undefined') TripPages.toast((err && err.message) || 'לא הצלחתי להעביר — נסו שוב');
      } finally {
        if (b.isConnected && b.dataset.rain === 'indoor') b.disabled = false;
      }
    }, true);
  }

  return { wet, outdoor, plan, lineHtml, bind };
})();
