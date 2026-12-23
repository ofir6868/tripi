// Calendar view: the only view of a trip longer than 7 days, and one of the two a
// shorter trip toggles between. Three sub-views (month / week / day), and every
// stop opens its details in a modal — a bottom sheet on phones.
// ctx = { trip, state, dayDate(day) -> Date|null, weather() -> { iso: forecast } }
const TripCalendar = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const DOW = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳']; // Sunday-first, like every Hebrew calendar
  const CAT_EMOJI = {
    'אטרקציה': '🎡', 'אוכל': '🍜', 'טבע': '🌿', 'ים': '🏖️', 'תרבות': '🎭',
    'קניות': '🛍️', 'לינה': '🏨', 'נוף': '🌄', 'חיי לילה': '🌙',
  };

  // anchor = the trip day the day/week views center on; survives re-renders
  // two views (Dec 14, Ofir): the day, which is the trip's list, and the month grid.
  // The page's own switch picks between them (trip.js), so this file draws no switch.
  const view = { mode: 'day', anchor: 0, full: false };
  let lastContainer = null;
  let lastCtx = null;
  // a day's name that asks for another day ("דיסנילנד" on a day of museums): צפי's
  // proposal waits under that day's line until the traveller taps (renderDays, proposeFor)
  const props = new Map(); // day → { state: 'thinking' | 'ready' | 'applying', focus, payload, token }

  const AREA_COLORS = ['#ff964a', '#5cdec8', '#c9a7ff', '#7fb8ff', '#ff9db1', '#ffd166'];

  // every area of the trip, stable order: declared destinations first, then
  // free-text areas that only appear on stops (in first-appearance order)
  function tripAreas(ctx) {
    const names = (Array.isArray(ctx.trip.destinations) ? ctx.trip.destinations : [])
      .filter((d) => d && d.name).map((d) => d.name);
    const seen = new Set(names);
    for (const it of ctx.state.items) {
      if (it.area && !seen.has(it.area)) { seen.add(it.area); names.push(it.area); }
    }
    return names;
  }

  // the area a day belongs to, read off its non-travel stops: one clear area →
  // its name; travel-only, empty, or split between two areas → null (unmarked)
  function areaOfDay(items) {
    const areas = [...new Set(items.filter((it) => it.category !== 'נסיעה' && it.area).map((it) => it.area))];
    return areas.length === 1 ? areas[0] : null;
  }

  const chevPrev = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';  // points right = back in RTL
  const chevNext = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>'; // points left = forward in RTL
  const icExpand = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  const icShrink = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';

  // a short trip fits on one screen — no month grid, and no fullscreen on a phone,
  // where the calendar already fills the viewport and the button only steals room
  const phoneMq = window.matchMedia('(max-width: 640px)');

  // fullscreen: the calendar covers the page (own scroll), Esc brings it back
  function setFull(on) {
    view.full = on;
    view.fullEntering = on; // fade in only now — not on every re-render inside fullscreen
    document.body.classList.toggle('cal-full-open', on);
    render(lastContainer, lastCtx);
  }

  // the list view replaces the calendar's markup — drop the page lock with it
  function exitFull() {
    view.full = false;
    document.body.classList.remove('cal-full-open');
  }

  function currentTripDay(ctx) {
    if (!ctx.trip.start_date) return null;
    const diff = TRIPMAKER.tripDay(ctx.trip.start_date);
    return diff >= 1 && diff <= ctx.trip.days ? diff : null;
  }

  function itemsByDay(ctx) {
    const m = new Map();
    for (const it of ctx.state.items) {
      if (!m.has(it.day_number)) m.set(it.day_number, []);
      m.get(it.day_number).push(it);
    }
    return m;
  }

  function weatherOf(ctx, day) {
    const date = ctx.dayDate(day);
    if (!date) return null;
    return ctx.weather()[TRIPMAKER.isoDate(date)] || null;
  }

  // ---- a day's name: "יום 1 · קולוסיאום" (Ofir, Dec 15) ----
  // A name a traveller typed (trip.day_titles) wins. Then the model's name (trip.day_names,
  // lib/day-names.js) while the stop it hangs on is still on that day. Else one read off
  // the day's own stops, so a day never waits for a name and a moved stop takes its name
  // along at once; the model's name comes in over it when the page asks (trip.js).
  const NAME_SKIP = new Set(['אוכל', 'נסיעה', 'לינה']);
  const NAME_FIRST = ['אטרקציה', 'היסטוריה', 'תרבות', 'אמנות', 'נוף', 'טבע', 'ים', 'עיר'];
  function cutName(title) {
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
  function derivedName(ctx, d, items) {
    const stops = items.filter((it) => !NAME_SKIP.has(it.category));
    if (!stops.length) {
      const ride = items.find((it) => it.category === 'נסיעה');
      if (!ride) return '';
      if (d === ctx.trip.days) return 'חזרה הביתה';
      const to = ride.transit && ride.transit.to && (ride.transit.to.city || ride.transit.to.name);
      return to ? `הגעה ל${String(to).slice(0, 16)}` : 'יום של דרכים';
    }
    const rank = (it) => { const i = NAME_FIRST.indexOf(it.category); return i < 0 ? 99 : i < 2 ? 0 : 1; };
    const anchor = stops.slice().sort((a, b) => rank(a) - rank(b))[0];
    return cutName(anchor.title);
  }
  function dayName(ctx, d, items) {
    const trip = ctx.trip;
    const own = trip.day_titles && trip.day_titles[d];
    if (own) return { text: own, src: 'user' };
    const auto = trip.day_names && trip.day_names[d];
    if (auto && auto.t && items.some((it) => it.id === auto.a)) return { text: auto.t, src: 'auto' };
    return { text: derivedName(ctx, d, items), src: 'derived' };
  }
  // the days the page should ask a name for (lib/day-names.js staleDays, the same rule)
  function namesWanted(ctx) {
    const byDay = itemsByDay(ctx);
    for (let d = 1; d <= ctx.trip.days; d++) {
      const items = byDay.get(d) || [];
      if (!items.some((it) => !NAME_SKIP.has(it.category))) continue;
      if (dayName(ctx, d, items).src === 'derived') return true;
    }
    return false;
  }
  // the names came in: every name on the page that isn't a traveller's own takes its
  // new words in place, with a short fade, and nothing around it moves
  function paintNames(ctx) {
    const byDay = itemsByDay(ctx);
    document.querySelectorAll('[data-day-name]').forEach((el) => {
      const d = +el.dataset.dayName;
      const n = dayName(ctx, d, byDay.get(d) || []);
      const cur = el.tagName === 'INPUT' ? el.value : el.textContent;
      if (n.src === 'user' || cur === n.text || (el.tagName === 'INPUT' && document.activeElement === el)) return;
      if (el.tagName === 'INPUT') { el.value = n.text; el.dataset.shown = n.text; } else el.textContent = n.text;
      el.hidden = !n.text;
      if (typeof TMMotion !== 'undefined' && !TMMotion.reduced()) {
        TMMotion.run(el, [{ opacity: 0.2 }, { opacity: 1 }], { duration: TMMotion.DUR.base });
      }
    });
  }

  const stopEmoji = (it) => it.category === 'נסיעה' ? TripModals.travelIcon(it) : (CAT_EMOJI[it.category] || '📍');

  // A stop in the itinerary, drawn in the free day's recommendation row's clothes
  // (trip-dayrecs.js) — tile · time · name · category, a line of note, a quiet meta
  // row — so a planned day and a free day read as the same list. The category's emoji
  // holds the tile until trip-photos.js lays the stop's own photo over it, where there
  // is one we can vouch for; the golden border is what says "this one is in the trip"
  // next to a pick that isn't yet. Both the list and the day view
  // draw it; `opts` is what differs between them.
  const icMap = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  // ---- a day's header, the same in the list and in the day view (2026-12-14) ----
  // Two calm rows. The first is the day itself: its badge, its date as the title, and
  // across from them one small icon that opens the day's route in Google Maps. The
  // second is what the day holds, as quiet chips of one size and one style — the
  // weather, the cost, the hotel — data only, nothing to press. Adding a stop is not a
  // header control any more: it is a row at the end of the day's stops (addRowHtml).
  function dayHeadHtml({ cls = 'day-title', day, date, name = '', place = '', w, cost = null, cur, routeUrl, hotelLines = [], note = '' }) {
    const chips = [];
    if (place) chips.push(place);
    if (w) chips.push(`<span class="day-chip day-weather" title="${esc(GEO.weatherLabel(w.code))}${w.est ? ' · ממוצע היסטורי' : ''}">${GEO.weatherIcon(w.code)} ${w.max}°</span>`);
    if (cost) chips.push(`<span class="day-chip day-cost" title="עלות משוערת של היום (בלי לינה)">${TripModals.fmt(cost, cur)}</span>`);
    for (const l of hotelLines) chips.push(`<span class="day-chip day-hotel ${l.cls}">${l.html}</span>`);
    return `
      <div class="${cls}">
        <span class="day-badge">יום ${day}</span>
        <span class="day-text">
          <span class="day-name" data-day-name="${day}"${name ? '' : ' hidden'}>${esc(name)}</span>
          ${date ? `<span class="day-date">${date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^יום /, '')}</span>` : ''}
        </span>
        ${routeUrl ? `<a class="day-route" target="_blank" rel="noopener" href="${esc(routeUrl)}"
          aria-label="המסלול של יום ${day} בגוגל מפות (נפתח בחלון חדש)" title="המסלול בגוגל מפות">${TRIPMAKER.routeIcon}</a>` : ''}
      </div>
      ${chips.length ? `<div class="day-info">${chips.join('')}</div>` : ''}${note}`;
  }
  // the day's last row, for whoever may edit: "+ הוספת תחנה ליום N" — it opens צפי on
  // that day (the page decides how; ctx.addStop), with the manual form one tap inside
  function addRowHtml(day) {
    return `<button type="button" class="day-add-stop day-add-row" data-day="${day}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg><span>הוספת תחנה ליום ${day}</span></button>`;
  }

  // "lunch in Agrigento" with no restaurant behind it (the build drops a name it can't find
  // on the map, and never makes one up) was a dead end: it opens the real ones around the
  // stop before it — or after, when it opens the day.
  function foodNear(ctx, it) {
    if (it.category !== 'אוכל' || it.place_query || it.lat != null) return null;
    const day = ctx.state.items.filter((x) => x.day_number === it.day_number && x !== it && x.lat != null && x.lon != null && x.category !== 'נסיעה');
    if (!day.length) return null;
    const at = (x) => String(x.time_label || '');
    const before = day.filter((x) => at(x) <= at(it)).sort((a, b) => at(b).localeCompare(at(a)))[0];
    const by = before || day.sort((a, b) => at(a).localeCompare(at(b)))[0];
    return `https://www.google.com/maps/search/restaurants/@${+by.lat},${+by.lon},16z`;
  }

  function stopCardHtml(ctx, it, { cls = '', attrs = '', votes = '', del = false, area = false } = {}) {
    const travel = it.category === 'נסיעה';
    // a ride and a hotel never get a stop photo (routes/photos.js), so their tile holds no room for one
    const hasMap = !!(it.place_query || (it.lat != null && it.lon != null));
    const near = foodNear(ctx, it);
    const meta = [
      costChip(ctx, it, 'sc-cost'),
      area && it.area ? `<span class="sc-area">${esc(it.area)}</span>` : '',
      votes,
    ].join('');
    // a leg with its details (web/src/trip/transit.jsx) reads as its route: "TLV → BKK ·
    // LY 81", landing at 14:30 — one line, the way a boarding pass says it
    const tr = it.transit;
    const endName = (e) => (e ? e.code || e.name || '' : '');
    const route = tr && (endName(tr.from) || endName(tr.to))
      ? `${endName(tr.from) || '…'} → ${endName(tr.to) || '…'}` : '';
    const name = route ? `${route}${tr.number ? ` · ${tr.number}` : ''}` : it.title;
    const time = (tr && tr.dep) || it.time_label;
    // a leg's chip is its whole span, "06:10–09:20" (+1 when it lands the next day), set
    // left-to-right on its own so the dash never flips in a Hebrew line
    const span = tr && tr.dep && tr.arr
      ? `<span class="sc-time sc-span" dir="ltr" title="המראה–נחיתה">${esc(tr.dep)}–${esc(tr.arr)}${tr.arr_days ? `<sup>+${tr.arr_days}</sup>` : ''}</span>` : '';
    const lands = '';
    const tix = tr && tr.tickets && tr.tickets.length ? '<span class="sc-tix" title="יש כרטיס שמור" aria-label="יש כרטיס שמור"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-3a3 3 0 0 0 0-6V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/></svg></span>' : '';
    return `
      <div class="stop-card ${cls}${travel ? ' travel' : ''}${tr ? ' leg' : ''}${travel && /^\s*(נחיתה|הגעה|landing|arriv)/i.test(it.title || '') ? ' arrive' : ''}" ${attrs}
        role="button" tabindex="0" title="לחיצה לפרטי התחנה">
        <span class="sc-media" aria-hidden="true"${travel || it.category === 'לינה' ? '' : ` data-photo-stop="${it.id}"`}><i class="sc-emoji">${stopEmoji(it)}</i></span>
        <span class="sc-body">
          <span class="sc-top">
            ${span || (time ? `<span class="sc-time">${esc(time)}</span>` : '')}
            <span class="sc-name"${route ? ` dir="ltr" title="${esc(it.title)}"` : ''}>${esc(name)}</span>${lands}${tix}
            ${it.category ? `<span class="sc-cat">${esc(it.category)}</span>` : ''}
          </span>
          ${it.note ? `<span class="sc-note">${esc(it.note)}</span>` : ''}
          <span class="sc-meta">
            ${meta}
            ${hasMap ? `<a class="sc-map" target="_blank" rel="noopener" title="נפתח בגוגל מפות, בחלון חדש"
              href="${esc(TRIPMAKER.mapsSearchUrl(it.place_query || `${it.lat},${it.lon}`, it.google_place_id))}">${icMap} מפה</a>`
    : near ? `<a class="sc-map" target="_blank" rel="noopener" title="נפתח בגוגל מפות, בחלון חדש" href="${esc(near)}">${icMap} מסעדות ליד</a>` : ''}
          </span>
        </span>
        ${del ? `<button type="button" class="item-del" data-id="${it.id}" title="מחיקת תחנה" aria-label="מחיקת תחנה">✕</button>` : ''}
      </div>`;
  }

  function render(container, ctx) {
    lastContainer = container;
    lastCtx = ctx;
    if (dayHeld && view.mode === 'days' && container.contains(dayHeld)) { heldRedraw = () => render(lastContainer, lastCtx); return; }
    if (!view.anchor) view.anchor = currentTripDay(ctx) || 1;
    view.anchor = Math.min(Math.max(view.anchor, 1), ctx.trip.days);
    if (view.mode !== 'month' && view.mode !== 'days') view.mode = 'day';
    const showFull = !phoneMq.matches;
    if (!showFull && view.full) { view.full = false; document.body.classList.remove('cal-full-open'); }

    // the same day painted again (a stop added, deleted, put back, moved by the rain
    // button, reordered): its cards glide from where they were (js/motion.js). And the
    // day strip keeps its scroll, so a tap on a chip doesn't jump it back to the start.
    const sig = `${view.mode}:${view.anchor}`;
    const sameDay = view.mode === 'day' && render.sig === sig && container.querySelector('.cal-day-list');
    const before = sameDay && typeof TMMotion !== 'undefined'
      ? TMMotion.snapshot(container, '.cal-devt[data-item]', (el) => el.dataset.item) : null;
    const rainBefore = sameDay ? (container.querySelector('.rain-line')?.textContent || '') : null;
    const prevStrip = container.querySelector('.cal-day-strip');
    view.stripScroll = prevStrip ? prevStrip.scrollLeft : null;
    view.prevDay = render.sig?.startsWith('day:') ? +render.sig.slice(4) : null;
    render.sig = sig;

    container.innerHTML = `
      <div class="cal-wrap${view.full ? ' cal-full' : ''}${view.fullEntering ? ' cal-full-in' : ''}">
        <div class="cal-toolbar">
          ${view.mode === 'month' ? `<div class="cal-title">${calTitle(ctx)}</div>` : ''}
          ${showFull ? `<button type="button" class="cal-fs-btn" aria-pressed="${view.full}"
            title="${view.full ? 'יציאה ממסך מלא (Esc)' : 'הגדלה למסך מלא'}"
            aria-label="${view.full ? 'יציאה ממסך מלא' : 'הגדלה למסך מלא'}">
            ${view.full ? icShrink : icExpand}
            <span>${view.full ? 'יציאה ממסך מלא' : 'מסך מלא'}</span>
          </button>` : ''}
        </div>
        <div class="cal-body"></div>
      </div>`;
    view.fullEntering = false;
    if (showFull) container.querySelector('.cal-fs-btn').onclick = () => setFull(!view.full);
    // rotating a phone into landscape (or back) re-decides whether fullscreen exists
    render.wasPhone = phoneMq.matches;
    if (!render.resizeBound) {
      render.resizeBound = true;
      window.addEventListener('resize', () => {
        if (lastContainer && phoneMq.matches !== render.wasPhone) render(lastContainer, lastCtx);
      });
    }
    // one listener for the page: Esc closes fullscreen, unless a stop modal is open on top
    if (!render.escBound) {
      render.escBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !view.full) return;
        if (document.getElementById('stop-modal')?.classList.contains('open')) return;
        setFull(false);
      });
    }

    const body = container.querySelector('.cal-body');
    if (view.mode === 'month') renderMonth(body, ctx);
    else if (view.mode === 'days') renderDays(body, ctx);
    else renderDay(body, ctx);
    if (before) {
      const list = body.querySelector('.cal-day-list');
      TMMotion.play(body, '.cal-devt[data-item]', (el) => el.dataset.item, before, { ghostHost: list });
      // the rain line that just turned into "הועבר ליום 3 · ביטול" (or back) says so softly
      const rain = body.querySelector('.rain-line');
      if (rain && rainBefore != null && rain.textContent !== rainBefore) {
        TMMotion.run(rain, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: TMMotion.DUR.base });
      }
    }
  }

  function calTitle(ctx) {
    const first = ctx.dayDate(1);
    if (!first) return `${ctx.trip.days} ימים`;
    const last = ctx.dayDate(ctx.trip.days);
    const mf = (dt) => dt.toLocaleDateString('he-IL', { month: 'long' });
    return first.getMonth() === last.getMonth()
      ? `${mf(first)} ${first.getFullYear()}`
      : `${mf(first)} – ${mf(last)} ${last.getFullYear()}`;
  }

  // ---------- month: the whole trip as one continuous week grid ----------

  function renderMonth(body, ctx) {
    const { trip } = ctx;
    const byDay = itemsByDay(ctx);
    const hasDates = !!trip.start_date;
    const today = currentTripDay(ctx);
    const areas = tripAreas(ctx);
    const multiArea = areas.length > 1;
    const areaColor = (name) => AREA_COLORS[areas.indexOf(name) % AREA_COLORS.length];
    const cells = [];
    for (let d = 1; d <= trip.days; d++) {
      const date = ctx.dayDate(d);
      const w = weatherOf(ctx, d);
      const items = byDay.get(d) || [];
      const area = multiArea ? areaOfDay(items) : null;
      const styles = [];
      // align day 1 to its real weekday (grid column 1 = the right edge = Sunday)
      if (d === 1 && hasDates) styles.push(`grid-column-start:${date.getDay() + 1}`);
      if (area) styles.push(`--area-c:${areaColor(area)}`);
      const dateLabel = !date ? '' : (d === 1 || date.getDate() === 1)
        ? date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })
        : date.getDate();
      cells.push(`
        <div class="cal-cell${d === today ? ' today' : ''}${items.length ? '' : ' free'}${area ? ' has-area' : ''}"
          data-day="${d}" role="button" tabindex="0" aria-label="יום ${d}${area ? ` · ${esc(area)}` : ''}"
          ${styles.length ? ` style="${styles.join(';')}"` : ''}>
          <span class="cc-head">
            <span class="cc-num">${d}</span>
            ${date ? `<span class="cc-date">${dateLabel}</span>` : '<span class="cc-date"></span>'}
            ${w ? `<span class="cc-weather" title="${GEO.weatherLabel(w.code)}">${GEO.weatherIcon(w.code)}</span>` : ''}
          </span>
          ${area ? `<span class="cc-area">${esc(area)}</span>` : ''}
          <span class="cc-evts">
            ${items.slice(0, 3).map((it) => `
              <span class="cal-evt${it.category === 'נסיעה' ? ' travel' : ''}" data-item="${it.id}" title="${esc(it.title)}">
                ${it.time_label ? `<b>${esc(it.time_label)}</b> ` : ''}${esc(it.title)}
              </span>`).join('')}
            ${items.length > 3 ? `<span class="cc-more">+${items.length - 3} עוד</span>` : ''}
          </span>
          <span class="cc-dots" aria-hidden="true">
            ${items.slice(0, 4).map((it) => `<i${it.category === 'נסיעה' ? ' class="travel"' : ''}></i>`).join('')}${items.length > 4 ? '<em>+</em>' : ''}
          </span>
        </div>`);
    }
    body.innerHTML = `
      ${multiArea ? `<div class="cal-legend">${areas.map((a) =>
        `<span class="cl-item"><i style="background:${areaColor(a)}"></i>${esc(a)}</span>`).join('')}</div>` : ''}
      ${hasDates ? `<div class="cal-dow-row" aria-hidden="true">${DOW.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
      <div class="cal-grid">${cells.join('')}</div>
      <div class="cal-hint">לחיצה על יום פותחת את התצוגה היומית שלו</div>`;

    body.querySelectorAll('.cal-cell').forEach((c) => {
      const open = (e) => {
        const evt = e.target.closest('.cal-evt');
        if (evt) { openStop(ctx, +evt.dataset.item); return; }
        view.mode = 'day';
        view.anchor = +c.dataset.day;
        ctx.onMode?.('day'); // the page's switch follows (trip.js)
        render(lastContainer, ctx);
      };
      c.onclick = open;
      c.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } };
    });
  }

  // ---------- all the days: the trip at a glance, one line a day (Ofir, Dec 15) ----------
  // The day view works stop by stop; this is the same plan one level up, for its shape:
  // "יום 3 · ה׳ 16.1 · המדרגות הספרדיות · 4 תחנות". A name is edited where it stands
  // (saved when the field is left; empty takes it back to the trip's own name), a day is
  // dragged by its grip to another place (its stops, costs and name go with it, the dates
  // stay; 5s to undo), and the line itself opens in place to show the day's stops.
  const icGrip = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>';
  const icWarn = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>';
  const icOk = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const icPen = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
  const icCopy = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const icSpark = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.5l-1.8-5L5 9.7l5.2-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/></svg>';
  function stopsText(items) {
    const n = items.filter((it) => it.category !== 'נסיעה').length;
    return n === 0 ? 'יום פנוי' : n === 1 ? 'תחנה אחת' : `${n} תחנות`;
  }
  const shortDate = (dt) => (dt ? `${DOW[dt.getDay()]} ${dt.getDate()}.${dt.getMonth() + 1}` : '');

  // ---- the day's picture: its most telling stop (Ofir, Dec 16: "תמונה שמתארת טוב את
  // היום כולו, כנראה התמונה של התחנה הכי משמעותית ביום") ----
  // Every stop of the day is a candidate with a score, lower is better; trip-photos.js
  // takes the best one that has a photo (a picture "להמחשה" counts 60 worse, so a real
  // photo of another sight beats an illustration of the named one, and still beats a
  // real photo of lunch). In order: the stop the traveller named the day after, the stop
  // the model's name for the day rests on (trip.day_names[d].a), then what the stop is:
  // a view, a sight, a landmark first, food last. A ride and a hotel never have a photo.
  const PHOTO_RANK = { 'נוף': 0, 'טבע': 0, 'אטרקציה': 0, 'היסטוריה': 0, 'תרבות': 1, 'אמנות': 1, 'ים': 1, 'עיר': 1, 'חיי לילה': 2, 'קניות': 2, 'אוכל': 3 };
  const bare = (s) => String(s || '').replace(/["'׳״`]/g, '').replace(/\s+/g, ' ').trim();
  function dayPhotoCandidates(ctx, d, items) {
    const stops = items.filter((it) => it.category !== 'נסיעה' && it.category !== 'לינה');
    const own = bare(ctx.trip.day_titles && ctx.trip.day_titles[d]);
    const auto = ctx.trip.day_names && ctx.trip.day_names[d];
    return stops.map((it, i) => {
      let s = (PHOTO_RANK[it.category] ?? 2) * 10 + i * 0.1;
      const t = bare(it.title), cut = bare(cutName(it.title));
      if (own.length >= 3 && (t.includes(own) || (cut.length >= 3 && own.includes(cut)))) s -= 50;
      if (auto && auto.a === it.id) s -= 40;
      return `${it.id}:${Math.round(s * 10) / 10}`;
    }).join(',');
  }
  // the tile when no photo comes: the day's sign on its own colour (the map's colour for
  // that day) — the main stop's kind, the ride of a travel day, a palm for a free day
  function dayEmoji(items) {
    const stops = items.filter((it) => it.category !== 'נסיעה' && it.category !== 'לינה');
    if (stops.length) {
      const best = stops.slice().sort((a, b) => (PHOTO_RANK[a.category] ?? 2) - (PHOTO_RANK[b.category] ?? 2))[0];
      return CAT_EMOJI[best.category] || '📍';
    }
    const ride = items.find((it) => it.category === 'נסיעה');
    return ride ? stopEmoji(ride) : '🌴';
  }

  const daySpan = (a, b) => (a === b ? `יום ${a}` : `ימים ${a}–${b}`);
  // the same at the head of one day: "🇱🇦 לאוס · לואנג פרבאנג", or the town alone at home
  function placeChip(where, d) {
    const x = where.days[d];
    if (!x) return '';
    const words = [where.many ? x.country : '', x.city].filter(Boolean).join(' · ');
    return words ? `<span class="day-chip day-place">${where.many ? `${COUNTRIES.flagHtml(x.cc)} ` : ''}${esc(words)}</span>` : '';
  }
  // the town of a day in a list, "צ'יאנג מאי ← לואנג פרבאנג" on the day that crosses a border
  function placeWords(where, d) {
    const x = where.days[d];
    if (!x) return '';
    const to = x.city || (x.from ? x.country : '');
    return x.from && x.from !== to ? `${x.from} ← ${to}` : to;
  }
  // a day in the hand, from the finger's touch on its grip to the drop: a redraw then (the
  // trip's data landing, a teammate's change) would take the row from under the finger and
  // the move would be lost, so render() waits with it for the drop
  let dayHeld = null, heldRedraw = null;
  function holdDay(row) { dayHeld = row; }
  function dropDay() {
    dayHeld = null;
    const redraw = heldRedraw;
    heldRedraw = null;
    return redraw;
  }
  function renderDays(body, ctx) {
    const { trip } = ctx;
    const byDay = itemsByDay(ctx);
    const today = currentTripDay(ctx);
    const edit = !!ctx.canEdit;
    // a redraw (a name that landed, a day rebuilt, an undo) keeps the day under the eye
    // where it was: without it the page jumped to the list's end after "לעדכן את היום"
    let keep = null;
    const before = body.querySelectorAll('.dv-row');
    for (const r of before) {
      const t = r.getBoundingClientRect().top;
      if (t >= 70) { keep = { d: r.dataset.day, t }; break; }
    }
    // a redraw while a name is being typed (the trip's data landing, a teammate's change)
    // used to throw the typed words away with no sign at all: "לפעמים משנים שם וזה פשוט
    // לא עושה כלום" (Ofir, Dec 15). The field comes back as it was, focus and caret too.
    const typing = document.activeElement && body.contains(document.activeElement) && document.activeElement.matches('input.dv-name')
      ? { d: document.activeElement.dataset.dayName, v: document.activeElement.value, shown: document.activeElement.dataset.shown,
          a: document.activeElement.selectionStart, b: document.activeElement.selectionEnd }
      : null;
    // Where each day is (Ofir, Dec 23: "בכל הימים אי אפשר לדעת מה באיזה מדינה"): on a trip
    // through several countries the days sit under their country, whose heading stays on the
    // screen while its days pass, and a row's quiet line opens with the town. A trip in one
    // country has no headings, and one that sleeps in one town has no town either.
    const where = TripBases.where(ctx.state);
    const rowsHtml = Array.from({ length: trip.days }, (_, i) => i + 1).map((d) => {
          const items = byDay.get(d) || [];
          const n = dayName(ctx, d, items);
          const at = placeWords(where, d);
          // a day of two towns has no room for the count as well: which towns is what it is about
          const meta = [shortDate(ctx.dayDate(d)), at.includes('←') ? '' : stopsText(items)].filter(Boolean).join(' · ');
          const color = typeof TripMap !== 'undefined' && TripMap.dayColor ? TripMap.dayColor(d) : '#ff964a';
          return `
          <div class="dv-row${d === today ? ' now' : ''}" role="listitem" data-day="${d}">
            ${edit ? `<button type="button" class="dv-grip" aria-label="גרירת יום ${d} למקום אחר (לחיצה ארוכה)">${icGrip}</button>` : ''}
            <span class="dv-media" aria-hidden="true" style="--day:${color}" data-day-stops="${dayPhotoCandidates(ctx, d, items)}"><i class="dv-emoji">${dayEmoji(items)}</i><b class="dv-num">${d}</b></span>
            <span class="dv-main">
              ${edit
                ? `<label class="dv-namebox"><input class="dv-name" data-day-name="${d}" value="${esc(n.text)}" data-shown="${esc(n.text)}" placeholder="שם ליום ${d}"
                    maxlength="40" enterkeyhint="done" autocomplete="off" aria-label="השם של יום ${d}"><span class="dv-pen" aria-hidden="true">${icPen}</span><span class="dv-ok" aria-hidden="true">${icOk}</span></label>`
                : `<span class="dv-name" data-day-name="${d}">${esc(n.text || `יום ${d}`)}</span>`}
              <span class="dv-meta">${at && at !== n.text ? `<b class="dv-city">${esc(at)}</b> · ` : ''}${esc(meta)}</span>
            </span>
            <button type="button" class="dv-open" aria-expanded="false" aria-label="התחנות של יום ${d}">${chevDown}</button>
            ${edit ? propHtml(d) : ''}
          </div>`;
    });
    const runs = where.many ? where.days.map((x, d) => (x && x.starts ? { cc: x.cc, country: x.country, from: d, to: x.to } : null)).filter(Boolean) : [];
    body.innerHTML = `
      <div class="dv-list${runs.length ? ' has-lands' : ''}"${runs.length ? '' : ' role="list"'}>
        ${runs.length ? runs.map((r) => `
        <section class="dv-land" aria-label="${esc(r.country)}">
          <h3 class="dv-land-head"><span class="dv-land-flag" aria-hidden="true">${COUNTRIES.flagHtml(r.cc)}</span><b>${esc(r.country)}</b>${edit && ctx.stepStay
            ? stayHtml(r, ctx) : `<span class="dv-land-days">${daySpan(r.from, r.to)}</span>`}</h3>
          <div class="dv-land-days-list" role="list">${rowsHtml.slice(r.from - 1, r.to).join('')}</div>
        </section>`).join('') : rowsHtml.join('')}
      </div>
      ${edit ? `<p class="dv-note">${icSpark}<span>אפשר לשנות את המסלול מכאן: כתבו ליום שם חדש, למשל מקום שרוצים להגיע אליו, וצפי יציע איך לבנות אותו.</span></p>` : ''}
      <button type="button" class="dv-copy">${icCopy}להעתיק את הימים כטקסט</button>`;
    if (typing) {
      const inp = body.querySelector(`input.dv-name[data-day-name="${typing.d}"]`);
      if (inp) {
        inp.value = typing.v; inp.dataset.shown = typing.shown;
        inp.focus({ preventScroll: true });
        try { inp.setSelectionRange(typing.a, typing.b); } catch { /* not a text field */ }
      }
    }
    // the day that was open stays open through a redraw (a stop edited in its
    // sheet, a name saved), opened before the page is held in place, so it is measured open
    if (daysOpen && daysOpen <= trip.days) {
      const r = body.querySelector(`.dv-row[data-day="${daysOpen}"]`);
      if (r) expandDay(r, daysOpen, ctx, false);
    } else daysOpen = null;
    if (keep) {
      const r = body.querySelector(`.dv-row[data-day="${keep.d}"]`);
      if (r) { const dy = r.getBoundingClientRect().top - keep.t; if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: 'instant' }); } // the page's own scroll glides, and a second redraw would measure it half way
    }
    body.querySelectorAll('.dv-stay').forEach((box) => {
      const run = runs.find((r) => r.from === +box.dataset.from);
      box.querySelectorAll('.dv-stay-btn').forEach((b) => b.addEventListener('click', () => {
        ctx.stepStay({ from: run.from, has: run.to - run.from + 1, country: run.country }, +b.dataset.step);
      }));
    });
    if (newDay) {
      const r = body.querySelector(`.dv-row[data-day="${newDay}"]`);
      newDay = null;
      if (r && !calmMotion() && r.animate) r.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    body.querySelector('.dv-copy')?.addEventListener('click', async () => {
      try {
        await TRIPMAKER.copy(daysText(ctx));
        TRIPMAKER.track?.('days_text_copied', { trip_id: ctx.trip.id, days: ctx.trip.days, from: 'days_view' });
        toast('הימים הועתקו כטקסט ✓');
      } catch { toast('ההעתקה לא הצליחה'); }
    });

    body.querySelectorAll('.dv-row').forEach((row) => {
      const d = +row.dataset.day;
      row.addEventListener('click', (e) => {
        if (e.target.closest('.dv-namebox, .dv-grip, .dv-prop, .dv-more') || row.classList.contains('dv-dragging')) return;
        // a tap that only meant to leave a name being typed (the keyboard was up) closes it
        if (Date.now() - (renderDays.blurAt || 0) < 350) return;
        toggleDay(row, d, ctx);
      });
      const input = row.querySelector('input.dv-name');
      if (input) {
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
          if (e.key === 'Escape') { input.value = input.dataset.shown; input.blur(); }
        });
        input.addEventListener('blur', async () => {
          renderDays.blurAt = Date.now();
          const v = input.value.replace(/\s+/g, ' ').trim();
          if (v === input.dataset.shown) return;
          const own = trip.day_titles && trip.day_titles[d];
          if (!v && !own) { input.value = input.dataset.shown; return; }
          const prev = input.dataset.shown;
          const box = input.closest('.dv-namebox');
          box?.classList.add('saving');
          try {
            await ctx.saveDayTitle?.(d, v);
          } catch (err) {
            box?.classList.remove('saving');
            input.value = input.dataset.shown;
            toast((err && err.message) ? `השם לא נשמר. ${err.message}` : 'השם לא נשמר. נסו שוב');
            return;
          }
          // the field on the page now (a redraw may have put a new one in its place)
          const cur = body.isConnected && body.querySelector(`input.dv-name[data-day-name="${d}"]`) || input;
          const n = dayName(ctx, d, byDay.get(d) || []);
          if (document.activeElement !== cur) cur.value = n.text;
          cur.dataset.shown = n.text;
          const okBox = cur.closest('.dv-namebox');
          box?.classList.remove('saving');
          if (okBox) {
            okBox.classList.add('saved');
            clearTimeout(okBox._t);
            okBox._t = setTimeout(() => okBox.classList.remove('saved'), 1600);
          }
          const stored = (ctx.trip.day_titles || {})[d];
          if (stored && ctx.judgeDayTitle) proposeFor(d, stored, prev, ctx);
          else if (props.delete(d)) paintProp(d, ctx);
        });
      }
      bindProp(row, d, ctx);
    });
    if (edit) dragDays(body, ctx);
    // each day's picture (trip-photos.js): in the same pass when this browser already has the answer
    if (typeof TripPhotos !== 'undefined') TripPhotos.apply(body, ctx.trip.share_code);
  }

  // ---------- a day opened in place: its stops, one picture each (Ofir, Dec 16) ----------
  // "המעבר לדף ביום הספציפי בלחיצה הוא חד מידי וקשה לחזור אחורה" — a tap on a day no
  // longer leaves the list. The card opens where it stands, like a row in an iPhone list,
  // and shows the day's stops as a strip of pictures in their order; the card that was
  // open closes (one open day at a time, so the list keeps its shape). A picture opens
  // that stop in its own sheet over the list — a swipe down and the list is where it was.
  // The whole day (its map, its order, adding a stop) is one deliberate tap further, at
  // the end of the card, with its back button.
  let daysOpen = null; // the day open in place, kept across redraws
  // how many days the country gets, on its heading: − and + around the count. The day that
  // is added or folded is lib/trip-days.js's to choose
  const stayWords = (n) => (n === 1 ? 'יום אחד' : `${n} ימים`);
  function stayHtml(r, ctx) {
    const has = r.to - r.from + 1;
    const n = ctx.stayDays(r.from, has);
    return `<span class="dv-stay" role="group" aria-label="כמה ימים ב${esc(r.country)}" data-from="${r.from}" data-has="${has}">
            <button type="button" class="dv-stay-btn" data-step="-1" aria-label="יום אחד פחות ב${esc(r.country)}"${n <= 1 ? ' disabled' : ''}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
            <span class="dv-stay-n" aria-live="polite">${stayWords(n)}</span>
            <button type="button" class="dv-stay-btn" data-step="1" aria-label="יום אחד יותר ב${esc(r.country)}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button>
          </span>`;
  }
  // the count under the finger, before the days themselves have moved
  function paintStays() {
    lastContainer?.querySelectorAll('.dv-stay').forEach((box) => {
      const n = lastCtx.stayDays(+box.dataset.from, +box.dataset.has);
      box.querySelector('.dv-stay-n').textContent = stayWords(n);
      box.querySelector('[data-step="-1"]').disabled = n <= 1;
    });
  }
  // the days were counted again: the one that stood open may be another one now
  let newDay = null;
  function daysChanged(day) { daysOpen = null; newDay = day || null; }
  const chevDown = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function dayStopsHtml(ctx, d, items) {
    const tile = (it) => {
      const photo = it.category !== 'נסיעה' && it.category !== 'לינה';
      return `
        <button type="button" class="dv-stop" role="listitem" data-item="${it.id}">
          <span class="sc-media" aria-hidden="true"${photo ? ` data-photo-stop="${it.id}"` : ''}><i class="sc-emoji">${stopEmoji(it)}</i></span>
          <span class="dv-stop-t">${it.time_label ? `<b>${esc(it.time_label)}</b> ` : ''}${esc(it.title)}</span>
        </button>`;
    };
    return `
      <div class="dv-more">
        ${items.length
          ? `<div class="dv-strip" role="list" aria-label="התחנות של יום ${d}">${items.map(tile).join('')}</div>`
          : '<p class="dv-empty">עוד אין תחנות ביום הזה</p>'}
        <button type="button" class="dv-full">${items.length ? 'לכל היום' : 'להוספת תחנות ליום'}${chevNext}</button>
      </div>`;
  }
  const calmMotion = () => typeof TMMotion !== 'undefined' && TMMotion.reduced();
  function expandDay(row, d, ctx, animate = true) {
    daysOpen = d;
    row.classList.add('open');
    row.querySelector('.dv-open')?.setAttribute('aria-expanded', 'true');
    row.querySelector('.dv-more')?.remove();
    const items = itemsByDay(ctx).get(d) || [];
    row.insertAdjacentHTML('beforeend', dayStopsHtml(ctx, d, items));
    const more = row.querySelector('.dv-more');
    more.querySelectorAll('.dv-stop').forEach((b) => b.addEventListener('click', () => openStop(ctx, +b.dataset.item)));
    more.querySelector('.dv-full').addEventListener('click', () => openFromList(d));
    if (typeof TripPhotos !== 'undefined') TripPhotos.apply(more, ctx.trip.share_code);
    if (!animate || calmMotion() || !more.animate) return;
    const h = more.getBoundingClientRect().height;
    more.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }],
      { duration: 340, easing: 'cubic-bezier(.22, .9, .3, 1)' });
    [...more.querySelectorAll('.dv-stop')].slice(0, 6).forEach((t, i) => t.animate(
      [{ opacity: 0, transform: 'translateX(-14px) scale(.96)' }, { opacity: 1, transform: 'none' }],
      { duration: 300, delay: 50 + i * 35, easing: 'cubic-bezier(.22, .9, .3, 1)', fill: 'backwards' }));
    // the opened card fits on the screen: what it opened below the fold comes up into view
    // (the bottom bar covers the last ~100px)
    setTimeout(() => {
      if (!row.isConnected) return;
      const b = row.getBoundingClientRect();
      const over = b.bottom - (window.innerHeight - 104);
      if (over > 0) window.scrollBy({ top: Math.min(over, b.top - 80), behavior: 'smooth' });
    }, 200);
  }
  function collapseDay(row, animate = true) {
    row.classList.remove('open');
    row.querySelector('.dv-open')?.setAttribute('aria-expanded', 'false');
    const more = row.querySelector('.dv-more');
    if (!more) return;
    const r = more.getBoundingClientRect();
    // a card scrolled away above the screen closes at once, and the page keeps still
    if (r.bottom <= 0) { more.remove(); window.scrollBy({ top: -r.height, behavior: 'instant' }); return; }
    if (!animate || calmMotion() || !more.animate) { more.remove(); return; }
    more.classList.add('closing');
    const a = more.animate([{ height: `${r.height}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
      { duration: 240, easing: 'cubic-bezier(.4, 0, .2, 1)' });
    const done = () => more.remove();
    a.onfinish = done;
    setTimeout(done, 400);
  }
  function toggleDay(row, d, ctx) {
    const was = row.closest('.dv-list').querySelector('.dv-row.open');
    if (was === row) { collapseDay(row); daysOpen = null; return; }
    if (was) collapseDay(was);
    expandDay(row, d, ctx);
  }

  // ---------- a day opened from "כל הימים", and the way back to it ----------
  // Ofir, Dec 16: a tap that meant to rename sometimes opened the day, "ובגלל שאי אפשר
  // לחזור אחורה זה לא אינטואיטיבי" — the way back was the switch at the top of the list,
  // scrolled away. Now a day opened from the list is a step, the way an iPhone list opens
  // a row: a "כל הימים" back button above the day, the phone's own back (the edge swipe,
  // Android's back) does the same, and the list comes back where it was left.
  let fromList = null; // { y, d } while the day on screen was opened from the list
  function openFromList(d) {
    fromList = { y: window.scrollY, d };
    try { history.pushState({ ...(history.state || {}), tmDaysBack: true }, ''); } catch { /* no history: the button still works */ }
    view.mode = 'day';
    view.anchor = d;
    lastCtx?.onMode?.('day');
    render(lastContainer, lastCtx);
    // the day starts at its top: the long list left the page scrolled far below it
    const top = lastContainer.getBoundingClientRect().top + window.scrollY - 96;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  }
  function backToList(viaHistory) {
    if (!fromList) return;
    if (!viaHistory && history.state && history.state.tmDaysBack) { history.back(); return; } // popstate comes back here
    const was = fromList;
    fromList = null;
    view.mode = 'days';
    lastCtx?.onMode?.('days');
    render(lastContainer, lastCtx);
    window.scrollTo({ top: was.y, behavior: 'instant' });
    const row = lastContainer.querySelector(`.dv-row[data-day="${was.d}"]`);
    if (row && typeof TMMotion !== 'undefined' && !TMMotion.reduced()) {
      TMMotion.run(row, [{ boxShadow: '0 0 0 2px rgb(var(--accent-rgb) / .55)' }, { boxShadow: '0 0 0 2px rgb(var(--accent-rgb) / 0)' }], { duration: 900 });
    }
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', () => {
      if (!fromList || (history.state && history.state.tmDaysBack)) return; // a sheet closing over the day
      backToList(true);
    });
  }
  // the page's switch took the traveller elsewhere (another view, the list itself): the
  // step is over, and its history entry with it, so a later back leaves nothing behind
  function dropStep() {
    if (!fromList) return;
    fromList = null;
    if (history.state && history.state.tmDaysBack) history.back();
  }

  // ---------- a name that asks for another day ----------
  // Ofir, Dec 15: "אם שיניתי שם של יום לדיסנילנד ... שזה יעדכן את היום ... אם שיניתי שם
  // אבל המשמעות נשארה ... אין מה לעשות שינויים". The name is saved at once; the server
  // reads it against the day's stops, and only a name about something else brings צפי's
  // proposal up under the line. Nothing on the day moves until "לעדכן את היום".
  async function proposeFor(d, title, prev, ctx) {
    const token = {};
    if (props.delete(d)) paintProp(d, ctx);
    props.set(d, { state: 'judging', token });
    // a quick answer shows nothing but the ✓; a slow one shows that צפי is reading it
    const slow = setTimeout(() => {
      const p = props.get(d);
      if (p && p.token === token && p.state === 'judging') { p.state = 'reading'; paintProp(d, ctx); }
    }, 450);
    let j = null;
    try { j = await ctx.judgeDayTitle(d, title, prev); } catch { j = null; }
    clearTimeout(slow);
    if (props.get(d)?.token !== token) return;
    if (!j || !j.changes || (ctx.trip.day_titles || {})[d] !== title) { props.delete(d); paintProp(d, ctx); return; }
    if (j.far) {
      // "טוקיו רבתי · צפון האלפים היפניים" → "טוקיו": the place, not the whole line
      const dest = String(ctx.trip.destination || '').split(/[·,•|/(]/)[0].replace(/\s*רבתי\s*$/, '').trim();
      props.set(d, { state: 'far', focus: j.focus, where: j.where || '', dest, token });
      paintProp(d, ctx);
      return;
    }
    props.set(d, { state: 'thinking', focus: j.focus, token });
    paintProp(d, ctx);
    let p = null, why = '';
    try { p = await ctx.proposeDay(j.ask); } catch (err) { why = (err && err.message) || ''; }
    if (props.get(d)?.token !== token) return;
    if (!p) {
      props.delete(d);
      paintProp(d, ctx);
      toast(why ? `השם נשמר. ${why}` : `השם נשמר. צפי לא מצא מה לשנות ביום ${d}`);
      return;
    }
    // a stop צפי adds that is already on another day reads as a soft warning, beside
    // whatever the judge saw about the rest of the route (Ofir, Dec 15: "יציע עדיין את
    // התכנון שלו אבל יציג אזהרה רכה שזה אולי לא מתאים לשאר המסלול")
    const warns = j.warn ? [j.warn] : [];
    const key = (x) => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const byDay = itemsByDay(ctx);
    for (const c of (p.changes || [])) {
      const nn = c.kind === 'update' && (c.changes || []).find((x) => /^שם: /.test(x));
      const added = c.kind === 'add' ? c.title : nn ? nn.replace(/^שם: /, '') : '';
      const k = key(added);
      if (!k || k.length < 3) continue;
      for (const [od, its] of byDay) {
        if (od === d) continue;
        if (its.some((it) => { const ik = key(it.title); return ik && (ik === k || (ik.length > 5 && (ik.includes(k) || k.includes(ik)))); })) {
          warns.push(`${added} כבר ביום ${od}`);
          break;
        }
      }
    }
    props.set(d, { state: 'ready', focus: j.focus, onDay: j.on_day || 0, warns: [...new Set(warns)].slice(0, 2), payload: p, token });
    paintProp(d, ctx);
  }

  const toast = (t) => { if (typeof TripPages !== 'undefined') TripPages.toast(t); };
  const few = (list) => list.length > 5 ? `${list.slice(0, 4).join(', ')} ועוד ${list.length - 4}` : list.join(', ');

  function propHtml(d) {
    const p = props.get(d);
    if (!p || p.state === 'judging') return '';
    const focus = esc(p.focus || '');
    if (p.state === 'reading') {
      return `<div class="dv-prop busy" role="status"><span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span>צפי קורא את השם…</div>`;
    }
    if (p.state === 'far') {
      const dest = esc(String(p.dest || '').trim());
      return `<div class="dv-prop" role="group" aria-label="יום ${d}">
        <div class="dv-prop-q">${focus} רחוק מ${dest || 'היעד של הטיול'}${p.where ? `. הוא ב${esc(p.where)}` : ''}</div>
        <div class="dv-prop-acts"><button type="button" class="btn btn-ghost dv-prop-no">רק השם</button></div>
      </div>`;
    }
    if (p.state === 'thinking') {
      return `<div class="dv-prop busy" role="status"><span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span>צפי מכין את יום ${d} סביב ${focus}…</div>`;
    }
    const ch = (p.payload && p.payload.changes) || [];
    // a stop that צפי turns into another (the museum becoming "טוקיו דיסנילנד") reads as
    // what comes in and what goes out, not as "משתנה מוזיאון…" (QA walk, Dec 15)
    const renamed = (c) => c.kind === 'update' && (c.changes || []).find((x) => /^שם: /.test(x));
    const ins = [], outs = [], other = [];
    for (const c of ch) {
      const nn = renamed(c);
      if (c.kind === 'add') ins.push(c.title);
      else if (c.kind === 'delete') outs.push(c.title);
      else if (nn) { ins.push(nn.replace(/^שם: /, '')); outs.push(c.title); }
      else other.push(c.title);
    }
    [ins, outs, other].forEach((l) => { for (let i = l.length - 1; i >= 0; i--) if (!l[i]) l.splice(i, 1); });
    const sum = [
      ins.length ? `<span><b>נכנס</b> ${esc(few(ins))}</span>` : '',
      outs.length ? `<span><b>יוצא</b> ${esc(few(outs))}</span>` : '',
      other.length ? `<span><b>משתנה</b> ${esc(few(other))}</span>` : '',
    ].join('');
    const acts = p.state === 'applying'
      ? `<div class="dv-prop-acts busy"><span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span>מעדכנים את היום…</div>`
      : `<div class="dv-prop-acts">
          <button type="button" class="btn btn-amber dv-prop-go">לעדכן את היום</button>
          <button type="button" class="btn btn-ghost dv-prop-no">רק השם</button>
        </div>`;
    const q = p.onDay ? `לחלק את ${focus} בין יום ${p.onDay} ליום ${d}?` : `לבנות את יום ${d} סביב ${focus}?`;
    const warn = (p.warns || []).map((w) => `<div class="dv-prop-warn">${icWarn}<span>${esc(w)}</span></div>`).join('');
    return `<div class="dv-prop" role="group" aria-label="הצעה ליום ${d}">
      <div class="dv-prop-q">${q}</div>
      ${sum ? `<div class="dv-prop-sum">${sum}</div>` : ''}
      ${warn}
      ${acts}
    </div>`;
  }

  function paintProp(d, ctx) {
    if (view.mode !== 'days' || !lastContainer) return;
    const row = lastContainer.querySelector(`.dv-row[data-day="${d}"]`);
    if (!row) return;
    row.querySelector('.dv-prop')?.remove();
    const html = propHtml(d);
    if (html) {
      row.insertAdjacentHTML('beforeend', html);
      const el = row.querySelector('.dv-prop');
      // the bottom bar and the צפי button float over the page's last 170px
      const r = el.getBoundingClientRect();
      const room = window.innerHeight - 170;
      if (r.bottom > room) window.scrollBy({ top: r.bottom - room + 12, behavior: 'smooth' });
      if (typeof TMMotion !== 'undefined' && TMMotion.run) TMMotion.run(el, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    }
    bindProp(row, d, ctx);
  }

  function bindProp(row, d, ctx) {
    const go = row.querySelector('.dv-prop-go');
    const no = row.querySelector('.dv-prop-no');
    no?.addEventListener('click', () => {
      props.delete(d);
      paintProp(d, ctx);
      if (typeof TRIPMAKER !== 'undefined') TRIPMAKER.track?.('day_title_rebuild_skip', { trip_id: ctx.trip.id, day: d });
    });
    go?.addEventListener('click', async () => {
      const p = props.get(d);
      if (!p || p.state !== 'ready') return;
      p.state = 'applying';
      paintProp(d, ctx);
      try {
        await ctx.applyDayPlan(d, p.focus, p.payload);
        props.delete(d);
        paintProp(d, ctx);
      } catch (err) {
        if (props.get(d) === p) { p.state = 'ready'; paintProp(d, ctx); }
        toast((err && err.message) || 'העדכון לא הצליח — נסו שוב');
      }
    });
  }

  // a day by its grip: the line follows the finger, the others make room, and the new
  // order is saved on release (trip.js reorderDays, with its undo).
  // Ofir, Dec 16: "הגרירה קורת בגלילה ללא רצון ומחליפה" — the grip sat on the right
  // edge, where a right thumb scrolls, and took the finger on contact (touch-action:
  // none, the drag on pointerdown), so a scroll that began on it moved a day. On touch
  // the day is lifted only by a still hold, the way an iPhone list reorders; a finger
  // that moves first is a scroll, and the page scrolls (touch-action: pan-y). Once lifted,
  // the page's scroll is held off by the grip's own touchmove (cancelable, since the grip
  // had the listener when the touch began). A mouse still drags at once.
  const HOLD_MS = 260, DRIFT_PX = 8;
  function dragDays(body, ctx) {
    const list = body.querySelector('.dv-list');
    list.querySelectorAll('.dv-grip').forEach((grip) => {
      let lifted = false;
      grip.addEventListener('touchmove', (ev) => { if (lifted && ev.cancelable) ev.preventDefault(); }, { passive: false });
      grip.addEventListener('contextmenu', (ev) => ev.preventDefault());
      grip.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const row = grip.closest('.dv-row');
        if (e.pointerType === 'mouse') { e.preventDefault(); begin(e.clientY, e.pointerId); return; }
        holdDay(row);
        const x0 = e.clientX, y0 = e.clientY;
        // a busy phone fires this late, with the finger's own moves still waiting in line behind
        // it: a scroll then lifted the day. Late → one more moment, for those moves to be heard
        const t0 = performance.now();
        let timer = setTimeout(() => {
          const lift = () => { off(); begin(y0, e.pointerId); };
          if (performance.now() - t0 > HOLD_MS + 60) timer = setTimeout(lift, 90); else lift();
        }, HOLD_MS);
        const drift = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > DRIFT_PX) quit(); };
        const quit = () => { clearTimeout(timer); off(); dropDay()?.(); };
        function off() {
          grip.removeEventListener('pointermove', drift);
          grip.removeEventListener('pointerup', quit);
          grip.removeEventListener('pointercancel', quit);
        }
        grip.addEventListener('pointermove', drift);
        grip.addEventListener('pointerup', quit);
        grip.addEventListener('pointercancel', quit);

        function begin(yStart, pointerId) {
          // the rows move one step each: an open day closes first, so all steps are one size
          list.querySelectorAll('.dv-row.open').forEach((r) => collapseDay(r, false));
          daysOpen = null;
          const rows = [...list.querySelectorAll('.dv-row')];
          const from = rows.indexOf(row);
          if (from < 0) { dropDay()?.(); return; }
          const rects = rows.map((r) => r.getBoundingClientRect());
          // a row's own height and the gap after it: what the others move by when it passes them
          const step = rects[from].height + 8;
          const mids = rects.map((r) => r.top + r.height / 2);
          // a country's heading goes up with the first of its days, never left lying over it
          const heads = rows.map((r) => (r.previousElementSibling ? null : r.closest('.dv-land')?.querySelector('.dv-land-head') || null));
          let to = from;
          lifted = true;
          holdDay(row);
          try { grip.setPointerCapture(pointerId); } catch { /* the finger already left */ }
          row.classList.add('dv-dragging');
          document.body.classList.add('dragging');
          try { navigator.vibrate?.(8); } catch { /* not on this phone */ }
          rows.forEach((r) => { if (r !== row) r.style.transition = 'transform .18s ease'; });
          heads.forEach((h) => { if (h) h.style.transition = 'transform .18s ease'; });
          const move = (ev) => {
            const dy = Math.max(rects[0].top - rects[from].top, Math.min(rects[rows.length - 1].top - rects[from].top, ev.clientY - yStart));
            row.style.transform = `translateY(${dy}px) scale(1.02)`;
            // past the middle of a row is past the row: a country's heading between two days
            // makes some steps longer than others
            to = from;
            while (to < rows.length - 1 && mids[from] + dy > mids[to + 1] - step / 2) to++;
            while (to > 0 && mids[from] + dy < mids[to - 1] + step / 2) to--;
            rows.forEach((r, i) => {
              if (r === row) return;
              const shift = from < to && i > from && i <= to ? -step : from > to && i < from && i >= to ? step : 0;
              r.style.transform = shift ? `translateY(${shift}px)` : '';
              if (heads[i]) heads[i].style.transform = shift < 0 ? `translateY(${shift}px)` : '';
            });
          };
          const up = (ev) => {
            lifted = false;
            const redraw = dropDay();
            grip.removeEventListener('pointermove', move);
            grip.removeEventListener('pointerup', up);
            grip.removeEventListener('pointercancel', up);
            document.body.classList.remove('dragging');
            rows.concat(heads.filter(Boolean)).forEach((r) => { r.style.transform = ''; r.style.transition = ''; });
            setTimeout(() => row.classList.remove('dv-dragging'), 0);
            if (to === from || ev.type === 'pointercancel') { redraw?.(); return; }
            props.clear(); // a proposal hangs on a day number that is about to change
            const order = rows.map((r) => +r.dataset.day);
            const [moved] = order.splice(from, 1);
            order.splice(to, 0, moved);
            redraw?.();
            ctx.reorderDays?.(order);
          };
          row.style.transform = 'scale(1.02)';
          grip.addEventListener('pointermove', move);
          grip.addEventListener('pointerup', up);
          grip.addEventListener('pointercancel', up);
        }
      });
    });
  }

  // the trip as text, one line a day, the way it's kept in a notes app:
  // "יום 1 · ה׳ 14.1 · קולוסיאום ופורום"
  function daysText(ctx) {
    const byDay = itemsByDay(ctx);
    const head = ctx.trip.title || '';
    const where = TripBases.where(ctx.state);
    const lines = Array.from({ length: ctx.trip.days }, (_, i) => i + 1).map((d) => {
      const items = byDay.get(d) || [];
      const n = dayName(ctx, d, items).text;
      const at = placeWords(where, d);
      const land = where.many && where.days[d].starts ? `${d > 1 ? '\n' : ''}${where.days[d].country} (${daySpan(d, where.days[d].to)})\n` : '';
      return land + [`יום ${d}`, shortDate(ctx.dayDate(d)), at && !(n || '').includes(at) ? at : '', n || stopsText(items)].filter(Boolean).join(' · ');
    });
    return (head ? `${head}\n\n` : '') + lines.join('\n');
  }

  // ---------- swipe: a trip is a run of days, and a thumb moves along it ----------
  //
  // On phones people swiped across the trip page again and again and nothing happened —
  // 123 dead swipes from 7 people in one September week, nearly all on /trip. The day and
  // week views now follow the thumb. RTL: the next day sits to the LEFT (the strip counts
  // right to left), so a finger moving right pulls it in. A slow or long touch is not a
  // swipe — that is the long-press that picks a stop up to drag it (trip-arrange.js), and
  // the day strip and the photo strips scroll sideways on their own, so a swipe starting
  // there is theirs.
  //
  // The day under the thumb follows it sideways (the head and the stops; the strip stays
  // put), and lets go into the next day past a third of the way or on a flick, or springs
  // back. At the first or last day it gives a little and comes back. Under reduced motion
  // it is the old flick: nothing moves until the finger lifts.
  const SWIPE_MIN_PX = 60;
  const SWIPE_MAX_MS = 600;
  function attachSwipe(el, onSwipe, canGo) {
    if (!phoneMq.matches) return;
    const M = typeof TMMotion !== 'undefined' && !TMMotion.reduced() ? TMMotion : null;
    const movers = () => el.querySelectorAll(':scope > .cal-day-head, :scope > .cal-day-list, :scope > .night-card');
    let x0 = 0, y0 = 0, t0 = 0, tracking = false, axis = null, dx = 0, samples = [];
    const busy = () => document.body.classList.contains('dragging') || document.body.classList.contains('arrange-mode');
    const place = (x) => movers().forEach((m) => { m.style.transform = x ? `translateX(${x}px)` : ''; });
    el.addEventListener('touchstart', (e) => {
      tracking = e.touches.length === 1
        && !e.target.closest('.cal-day-strip, .rec-strip, .night-card, input, textarea, select')
        && !inSideScroller(e.target, el);
      axis = null; dx = 0;
      if (!tracking) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
      samples = [{ x: x0, t: performance.now() }];
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!tracking || !M) return;
      if (busy()) { tracking = false; place(0); return; }
      const t = e.touches[0];
      const mx = t.clientX - x0, my = t.clientY - y0;
      if (!axis) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y';
        if (axis === 'y') { tracking = false; return; }
        x0 = t.clientX; // from here, so the day doesn't jump by the dead zone
        // the finger is the day's now: a stop under it must not turn this into a long press
        if (typeof TripArrange !== 'undefined') TripArrange.cancelPress?.();
      }
      if (e.cancelable) e.preventDefault(); // the day moves, not the page
      dx = t.clientX - x0;
      // RTL: a finger moving right (+) brings in the NEXT day
      const step = dx > 0 ? 1 : -1;
      const shown = canGo(step) ? dx : dx * 0.3; // the end of the trip gives, and holds
      place(shown);
      samples.push({ x: t.clientX, t: performance.now() });
      if (samples.length > 6) samples.shift();
    }, { passive: false });
    el.addEventListener('touchcancel', () => { if (tracking && axis === 'x') place(0); tracking = false; }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      if (busy()) { place(0); return; }
      const t = e.changedTouches[0];
      if (!M) {
        const fx = t.clientX - x0, fy = t.clientY - y0;
        if (Date.now() - t0 > SWIPE_MAX_MS || Math.abs(fx) < SWIPE_MIN_PX || Math.abs(fx) < Math.abs(fy) * 1.6) return;
        const step = fx > 0 ? 1 : -1;
        if (canGo(step)) onSwipe(step);
        return;
      }
      if (axis !== 'x') return;
      const a = samples[0], b = samples[samples.length - 1];
      const v = b && a && b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0; // px per ms
      const step = dx > 0 ? 1 : -1;
      const w = el.getBoundingClientRect().width || innerWidth;
      const go = canGo(step) && (Math.abs(dx) > w / 3 || (Math.abs(v) > 0.35 && Math.sign(v) === step && Math.abs(dx) > 24));
      const shown = canGo(step) ? dx : dx * 0.3;
      place(0);
      if (go) {
        M.slideOut(movers(), step, shown).then(() => onSwipe(step));
      } else {
        movers().forEach((m) => M.run(m, [{ transform: `translateX(${shown}px)` }, { transform: 'translateX(0)' }],
          { duration: M.DUR.release, easing: M.EASE.spring }));
      }
    }, { passive: true });
  }
  // a row of photos or chips that scrolls sideways on its own takes the swipe itself
  function inSideScroller(node, root) {
    for (let n = node; n && n !== root && n.nodeType === 1; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2) {
        const ox = getComputedStyle(n).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }
  // the day that came in slides from the side it lives on: a swipe or a tap on a later
  // day brings it from the left (RTL), an earlier one from the right
  function slideIn(body) {
    const dir = view.swiped;
    view.swiped = 0;
    if (!dir || typeof TMMotion === 'undefined') return;
    TMMotion.slideIn(body.querySelectorAll(':scope > .cal-day-head, :scope > .cal-day-list, :scope > .night-card'), dir);
  }

  // The strip glides the chosen day to its middle. Its own little animation, not
  // scrollBy({ behavior: 'smooth' }): iPhone Safari ran that smooth scroll on an RTL row
  // past its ends and dropped it halfway, so a quick run of swipes left the row off to
  // one side, days 1-2 out of sight while day 2 was the one on screen (Ofir, Dec 15:
  // "משהו קורה לימים כשמחליקים ... עושים גליץ׳"). Here the target is worked out once,
  // held inside the row's real range (RTL runs 0 → -max, LTR 0 → max), and a finger on
  // the row stops the glide where it is.
  function centreChip(strip, chip, from, glide) {
    const max = strip.scrollWidth - strip.clientWidth;
    if (from != null) strip.scrollLeft = from;
    if (max <= 1) { strip.scrollLeft = 0; return; }
    const rtl = getComputedStyle(strip).direction === 'rtl';
    const a = chip.getBoundingClientRect(), st = strip.getBoundingClientRect();
    const lo = rtl ? -max : 0, hi = rtl ? 0 : max;
    const start = Math.min(hi, Math.max(lo, strip.scrollLeft));
    const target = Math.min(hi, Math.max(lo, start + (a.left + a.width / 2) - (st.left + st.width / 2)));
    if (!glide || Math.abs(target - start) < 2) { strip.scrollLeft = target; return; }
    strip.scrollLeft = start;
    const t0 = performance.now(), dur = 280;
    let stop = false;
    const halt = () => { stop = true; };
    strip.addEventListener('touchstart', halt, { once: true, passive: true });
    strip.addEventListener('wheel', halt, { once: true, passive: true });
    const step = (now) => {
      if (stop || !strip.isConnected) return;
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      strip.scrollLeft = start + (target - start) * e;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- day: scrollable day strip + the full stop list of one day ----------

  function renderDay(body, ctx) {
    const { trip } = ctx;
    const d = view.anchor;
    const byDay = itemsByDay(ctx);
    const today = currentTripDay(ctx);
    const date = ctx.dayDate(d);
    const w = weatherOf(ctx, d);
    const items = byDay.get(d) || [];
    const cur = TripModals.curOf(ctx.state);
    const dayCost = ctx.canEdit && TripModals.plannedByDay(ctx.state)[d];
    const hotelLines = TripModals.dayHotelLines(ctx.state, d);
    const routeUrl = TRIPMAKER.mapsRouteUrl(items);
    const d1 = ctx.dayDate(1), dN = ctx.dayDate(trip.days);
    const spansMonths = !!(d1 && dN && (d1.getMonth() !== dN.getMonth() || d1.getFullYear() !== dN.getFullYear()));
    // the day's own place, once, at its head; a stop repeats its area only on a day that has two
    const where = TripBases.where(ctx.state);
    const here = placeChip(where, d);

    body.innerHTML = `
      ${fromList ? `<button type="button" class="cal-back">${chevPrev}<span>כל הימים</span></button>` : ''}
      <div class="cal-day-strip">
        ${Array.from({ length: trip.days }, (_, i) => i + 1).map((n) => {
          const dt = ctx.dayDate(n);
          // the month shows only where it changes, and only on a trip that crosses one
          const prev = n > 1 && ctx.dayDate(n - 1);
          const mon = dt && spansMonths && (n === 1 || (prev && prev.getMonth() !== dt.getMonth()))
            ? dt.toLocaleDateString('he-IL', { month: 'short' }) : '';
          // and the flag where the trip enters a country, on one that goes through several
          const land = where.many && where.days[n].starts ? where.days[n] : null;
          return `
          <button type="button" class="cds-btn${n === d ? ' active' : ''}${n === today ? ' now' : ''}${mon ? ' has-mon' : ''}" data-day="${n}"${land ? ` aria-label="יום ${n} · ${esc(land.country)}"` : ''}>
            ${land ? `<span class="cds-land" aria-hidden="true">${COUNTRIES.flagHtml(land.cc)}</span>` : where.many ? '<span class="cds-land" aria-hidden="true"></span>' : ''}
            ${mon ? `<span class="cds-mon">${mon}</span>` : ''}
            ${dt ? `<span class="cds-dow">${DOW[dt.getDay()]}</span>` : ''}
            <span class="cds-num">${n}</span>
          </button>`;
        }).join('')}
      </div>
      ${dayHeadHtml({ cls: 'cal-day-head', day: d, date, name: dayName(ctx, d, items).text, place: here, w, cost: dayCost, cur, routeUrl, hotelLines, note: typeof TripRain !== 'undefined' ? TripRain.lineHtml(ctx, d) : '' })}
      <div class="cal-day-list tm-route" style="--day:${typeof TripMap !== 'undefined' && TripMap.dayColor ? TripMap.dayColor(d) : '#ff964a'}">
        ${items.map((it) => stopCardHtml(ctx, it, {
          cls: 'cal-devt',
          attrs: `data-item="${it.id}"${it.category === 'נסיעה' && TripModals.travelIcon ? ` data-ticon="${TripModals.travelIcon(it)}"` : ''}`,
          // the day view is the trip's list now: the votes to cast, the delete, the area
          votes: ctx.votes?.html(it) || '', del: ctx.canEdit, area: !!ctx.multiDest?.() && !(here && areaOfDay(items)),
        })).join('')}
        ${ctx.canEdit ? addRowHtml(d) : ''}
        ${ctx.canEdit ? TripDayRecs.blockHtml(d) : (items.length ? '' : '<div class="empty-day" style="border-radius:var(--radius-sm)">יום פנוי — זמן לאלתורים 🌴</div>')}
      </div>
      ${TripModals.nightCardHtml(ctx.state, d, { suggest: items.length > 0 })}`;

    body.querySelector('.cal-back')?.addEventListener('click', () => backToList(false));
    // night d is the night after day d — the day view ends where the day ends
    TripModals.mountNightCards(ctx, body);
    TripPhotos.apply(body, ctx.trip.share_code); // photos over the tiles, never blocking the render

    // the active day centred in its strip — the STRIP scrolls, never the page. This was
    // scrollIntoView({ block: 'nearest' }), which also scrolled the whole page down to the
    // strip whenever it sat below the fold: an owner opening their trip (the save card and
    // the checklist push the days down) landed 250–340px in, the globe and the title gone
    // under the header, a second or two after the page drew (QA walk, 2026-12-15; R11).
    const activeDay = body.querySelector('.cds-btn.active');
    const strip = activeDay?.closest('.cal-day-strip');
    const moving = typeof TMMotion !== 'undefined' && !TMMotion.reduced();
    if (activeDay && strip) centreChip(strip, activeDay, view.stripScroll, view.stripScroll != null && moving);
    // the chosen day's highlight lands with a small spring when the day changed
    if (activeDay && moving && view.prevDay && view.prevDay !== d) {
      TMMotion.run(activeDay, [{ scale: '0.86' }, { scale: '1' }], { duration: TMMotion.DUR.release, easing: TMMotion.EASE.spring });
    }
    body.querySelectorAll('.cds-btn').forEach((b) => {
      b.onclick = () => {
        const n = +b.dataset.day;
        if (n === view.anchor) return;
        view.swiped = Math.sign(n - view.anchor);
        view.anchor = n;
        render(lastContainer, ctx);
      };
    });
    slideIn(body);
    attachSwipe(body, (step) => {
      const next = d + step;
      if (next < 1 || next > trip.days) return;
      view.anchor = next;
      view.swiped = step;
      render(lastContainer, ctx);
    }, (step) => d + step >= 1 && d + step <= trip.days);
    // the closed-door marks, over the day's stops (public/js/trip-hours.js)
    TripHours.apply(body, ctx.state.trip.share_code);
    // the road between them, and the stops it puts out of reach (public/js/trip-travel.js)
    TripTravel.apply(body, { items: ctx.state.items, canEdit: ctx.canEdit, saveItem: ctx.saveItem });

    // what a delay on each flight is worth, once its day has come (flight-rights.js)
    if (window.FlightRights) FlightRights.apply(body, { trip: ctx.state.trip, items: ctx.state.items });
    body.querySelectorAll('.cal-devt .vote-btn').forEach((b) => {
      b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        try { await ctx.votes.cast(+b.dataset.id, +b.dataset.v); ctx.refresh?.(); }
        catch (err) { alert(err.message); b.disabled = false; }
      };
    });
    // the ✕ takes the stop out at once; the undo at the bottom puts it back (trip.js softDelete)
    const removeStop = (it) => (ctx.softDelete || ctx.deleteItem)(it);
    body.querySelectorAll('.cal-devt .item-del').forEach((b) => {
      b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        try { await removeStop(ctx.state.items.find((x) => x.id === +b.dataset.id)); }
        catch (err) { alert(err.message); b.disabled = false; }
      };
    });
    body.querySelectorAll('.cal-devt').forEach((b) => {
      b.onclick = (e) => {
        if (e.target.closest('a, .item-del, .stop-votes, .flight-rights')) return;
        openStop(ctx, +b.dataset.item);
      };
      b.onkeydown = (e) => {
        if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openStop(ctx, +b.dataset.item); }
      };
    });
    const addBtn = body.querySelector('.day-add-row');
    if (addBtn) addBtn.onclick = () => (ctx.addStop ? ctx.addStop(d) : openNewStop(ctx, d));
    // long-press a stop → jiggle & live drag within the day; a strip chip still
    // takes a plain drop — it's the only other-day surface this view has
    if (ctx.canEdit && ctx.arrangeCommit) TripArrange.attach(body, {
      canEdit: true,
      cards: '.cal-devt',
      idOf: (el) => +el.dataset.item,
      containers: '.cal-day-list',
      dayOf: () => d,
      commit: ctx.arrangeCommit,
      dayTargets: [{ selector: '.cds-btn', getDay: (el) => +el.dataset.day }],
      moveToDay: ctx.moveItemToDay,
      deleteStop: (id) => removeStop(ctx.state.items.find((x) => x.id === id)),
      rerender: () => render(lastContainer, lastCtx),
    });
  }

  // ---------- stop details modal (bottom sheet on phones) ----------
  // Two faces of the same sheet: the details, and — for participants — a form over
  // every field of the stop. Tapping any detail opens the form focused on it, so
  // "fix the time" is one tap, not a hunt through a settings screen.

  const CATS = ['אטרקציה', 'אוכל', 'טבע', 'ים', 'תרבות', 'קניות', 'לינה', 'נוף', 'חיי לילה', 'נסיעה'];
  const icPencil = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const icTrash = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';
  const icX = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
  const icUsers = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
  const icLock = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';

  function costChip(ctx, it, cls, extra = '') {
    if (!ctx.canEdit) return '';
    const info = TripModals.itemCostInfo(ctx.state, it);
    if (!info) return '';
    const personal = info.scope === 'personal';
    return `<span class="${cls}${personal ? ' personal' : ''}"${extra} title="${personal ? 'תקציב אישי — רק אצלכם' : 'תקציב משותף'}">${personal ? '🔒 ' : ''}${TripModals.fmt(info.amount, TripModals.curOf(ctx.state))}</span>`;
  }

  // `dirty` = the form has unsaved keystrokes; a stray backdrop tap then asks first
  const sheet = { dirty: false };

  // On a phone the sheet opened out of the card that was tapped, and it closes back into
  // it (or, when that card is off screen or leaving, drops away down): js/motion.js.
  // how.from = where a finger let go of it, when a pull down is what closes it.
  const M = () => (typeof TMMotion !== 'undefined' && !TMMotion.reduced() && phoneMq.matches ? TMMotion : null);
  function stopCardOnPage(wrap) {
    const o = wrap.tmOrigin;
    if (o && o.isConnected) return o;
    return wrap.tmItem ? document.querySelector(`.cal-devt[data-item="${wrap.tmItem}"], .item-card[data-item-id="${wrap.tmItem}"]`) : null;
  }
  function closeStop(force, how = {}) {
    const wrap = document.getElementById('stop-modal');
    if (!wrap || !wrap.classList.contains('open') || wrap.tmClosing) return;
    if (sheet.dirty && !force && !confirm('יש שינויים שלא נשמרו. לסגור בכל זאת?')) return;
    sheet.dirty = false;
    const modal = wrap.querySelector('.modal-stop');
    const token = {};
    wrap.tmClosing = token;
    const finish = () => {
      if (wrap.tmClosing !== token) return; // opened again on the way out
      wrap.tmClosing = null;
      wrap.classList.remove('open');
      modal.style.animation = '';
    };
    const m = M();
    if (!m) { finish(); return; }
    const out = how.from != null || how.drop
      ? m.dropSheet(modal, how.from, wrap)
      : m.collapse(stopCardOnPage(wrap), modal, wrap);
    out.then(finish);
  }
  // the sheet is (re)opening: a close still on its way out is called off
  function showSheet(wrap, origin, itemId, fill) {
    const modal = wrap.querySelector('.modal-stop');
    const wasOpen = wrap.classList.contains('open') && !wrap.tmClosing;
    if (wrap.tmClosing) {
      wrap.tmClosing = null;
      [modal, wrap].forEach((el) => el.getAnimations?.().forEach((a) => a.cancel()));
    }
    wrap.tmOrigin = origin || null;
    wrap.tmItem = itemId || null;
    if (wasOpen) { wrap.classList.add('open'); fill?.(); return; }
    modal.style.animation = '';
    wrap.classList.add('open');
    fill?.(); // filled while shown (focus() is a no-op on a hidden form), measured after
    const m = M();
    if (m) m.expandFrom(origin, modal, wrap);
  }

  function stopSheet() {
    let wrap = document.getElementById('stop-modal');
    if (wrap) return wrap;
    wrap = document.createElement('div');
    wrap.id = 'stop-modal';
    wrap.className = 'modal-backdrop sheet';
    wrap.innerHTML = `
      <div class="modal glass modal-stop">
        <div class="sheet-grab" aria-hidden="true"></div>
        <button class="modal-close" aria-label="סגירה">✕</button>
        <div class="sm-body"></div>
      </div>`;
    document.body.appendChild(wrap);
    // a pull down from the grab bar (or from the top of the sheet) closes it, iOS-style;
    // unsaved edits ask first, and a "no" springs it back
    if (typeof TMMotion !== 'undefined') {
      TMMotion.sheetDrag(wrap.querySelector('.modal-stop'), {
        handle: '.sheet-grab',
        onDismiss: ({ from }) => {
          if (!phoneMq.matches) return false;
          if (sheet.dirty && !confirm('יש שינויים שלא נשמרו. לסגור בכל זאת?')) return false;
          closeStop(true, { from });
          return true;
        },
      });
    }
    wrap.querySelector('.modal-close').onclick = () => closeStop();
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeStop(); });
    // Esc closes the sheet before the fullscreen calendar behind it (which checks
    // for an open sheet and stands down)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('open')) closeStop();
    });
    return wrap;
  }

  function openStop(ctx, itemId, asStop) {
    const it = ctx.state.items.find((x) => x.id === itemId);
    if (!it) return;
    TRIPMAKER.track?.('stop_open', { code: ctx.trip.share_code, day: it.day_number });
    // a flight, a train, a bus or a ferry opens its own sheet: two ends, a clock at each,
    // a seat and a ticket (web/src/trip/transit.jsx) — "עריכה כתחנה" there comes back here
    if (!asStop && typeof TripTransit !== 'undefined' && TripTransit.isLeg(it)) {
      TripTransit.open({ ...ctx, openAsStop: (leg) => openStop(ctx, leg.id, true) }, it);
      if (ctx.canEdit && typeof TripMoments !== 'undefined') TripMoments.onLeg(TripTransit.legFor(ctx.state.items, it), document.querySelector('.modal-transit'), TripTransit.close);
      return;
    }
    // the card that was tapped, if one was: the sheet grows out of it
    const origin = typeof TMMotion !== 'undefined' ? TMMotion.origin('.cal-devt, .cal-evt, .item-card, .map-stop, .dv-stop') : null;
    const wrap = stopSheet();
    sheet.dirty = false;
    renderStopView(ctx, it);
    showSheet(wrap, origin, it.id);
  }

  // a new stop is the same form over a blank draft — one screen to learn, not two
  function openNewStop(ctx, day) {
    const draft = {
      id: null, day_number: day, time_label: null, title: '', category: null,
      area: ctx.defaultArea ? ctx.defaultArea(day) : null,
      note: null, place_query: null, lat: null, lon: null, cost: null,
    };
    const origin = typeof TMMotion !== 'undefined' ? TMMotion.origin('.day-add-row, .day-add-stop') : null;
    const wrap = stopSheet();
    sheet.dirty = false;
    showSheet(wrap, origin, null, () => renderStopEdit(ctx, draft, null, true));
  }

  // The hours the place keeps on THIS stop's day, when we hold them. Shown for open and
  // shut alike: on the sheet there is room to say the useful thing, and "פתוח 09:00–18:00"
  // is worth more to someone deciding when to go than a card with no line at all. Absent
  // entirely when nothing is known — a line that says "we don't know" is not information.
  function hoursLineHtml(it) {
    const info = typeof TripHours === 'undefined' ? null : TripHours.get(it.id);
    if (!info) return '';
    const windows = (info.windows || []).join(', ');
    const shut = info.verdict === 'closed';
    const label = shut
      ? (windows ? `סגור בשעה הזו · פתוח היום ${windows}` : 'סגור ביום הזה')
      : `פתוח היום ${windows || ''}`.trim();
    const why = [];
    if (info.tag) why.push(`שעות הפתיחה: ${info.tag}`);
    why.push(info.source === 'google' ? 'לפי גוגל' : 'לפי OpenStreetMap');
    if (info.ignoresHolidays) why.push('לא כולל חגים');
    why.push('שווה לאמת לפני שיוצאים');
    return `<div class="item-hours${shut ? ' shut' : ''}" title="${esc(why.join(' · '))}">
      <span class="ih-icon">${shut ? '🚪' : '🕒'}</span><span>${esc(label)}</span></div>`;
  }

  // "Warn me if the weather here turns extreme" — per traveller, per stop. The server checks
  // the forecast once a day and asks the AI only when it crosses rough thresholds
  // (lib/weather-watch.js); the push goes to whoever turned this on, nobody else.
  const WW_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>';
  const wwDesc = (ctx) => (ctx.trip.start_date
    ? 'נבדוק את התחזית פעם ביום ונתריע רק על חום, קור או סערה קיצוניים שדורשים היערכות'
    : 'כשיהיו תאריכים לטיול, נבדוק את התחזית פעם ביום ונתריע רק על מזג אוויר קיצוני');
  function weatherWatchHtml(ctx, it) {
    if (!it.id || !ctx.weatherWatch || !ctx.weatherWatch.on()) return '';
    return `<label class="pm-setting stop-ww" for="stop-ww-toggle">
      <span class="pm-setting-ic">${WW_ICON}</span>
      <span class="pm-setting-text">
        <span class="pm-setting-title">מעקב מזג אוויר קיצוני</span>
        <span class="pm-setting-desc" id="stop-ww-desc">${esc(wwDesc(ctx))}</span>
      </span>
      <span class="pm-switch">
        <input type="checkbox" id="stop-ww-toggle"${ctx.weatherWatch.has(it.id) ? ' checked' : ''}>
        <span class="pm-switch-track" aria-hidden="true"><span class="pm-switch-knob"></span></span>
      </span>
    </label>`;
  }
  function wireWeatherWatch(ctx, it, body) {
    const box = body.querySelector('#stop-ww-toggle');
    if (!box) return;
    const desc = body.querySelector('#stop-ww-desc');
    box.onchange = async () => {
      const on = box.checked;
      box.disabled = true;
      try {
        // a watch that cannot reach the phone is a promise we would break: turning it on
        // turns notifications on too, or says why it can't
        if (on && typeof TRIPMAKER_PUSH !== 'undefined') {
          const st = await TRIPMAKER_PUSH.state();
          if (st === 'off') await TRIPMAKER_PUSH.enable();
          else if (st === 'blocked') throw new Error('ההתראות חסומות בדפדפן — אפשר להפעיל אותן בהגדרות האתר');
          else if (st === 'unavailable') {
            throw new Error(TRIPMAKER_PUSH.needsInstall
              ? 'באייפון צריך קודם להוסיף את TRIP MAKER למסך הבית — ואז אפשר להפעיל התראות'
              : 'ההתראות לא זמינות במכשיר הזה');
          }
        }
        await ctx.weatherWatch.set(it.id, on);
        desc.textContent = on ? 'פועל — נתריע כאן אם התחזית תהיה קיצונית' : wwDesc(ctx);
      } catch (err) {
        box.checked = !on;
        desc.textContent = err.message || 'לא הצלחנו לשמור — נסו שוב';
      }
      box.disabled = false;
    };
  }

  function renderStopView(ctx, it) {
    const wrap = stopSheet();
    const date = ctx.dayDate(it.day_number);
    const cur = TripModals.curOf(ctx.state);
    const hasMap = !!(it.place_query || (it.lat != null && it.lon != null));
    // a located stop gets the trip map's own tiles and pin (trip-map.js, no third
    // party iframe); a stop known by name alone still needs Google to find it
    const miniMap = it.lat != null && it.lon != null && typeof TripMap !== 'undefined' && TripMap.available();
    // in view mode every detail doubles as a shortcut into the field that holds it
    const tap = (field) => ctx.canEdit ? ` data-edit=".se-${field}"` : '';
    const body = wrap.querySelector('.sm-body');
    // the stop's own photo (trip-photos.js) leads the photo strip below — one row of
    // photos, not a header and a strip — and carries its credit into the lightbox
    const photo = TripPhotos.get(it.id);
    body.innerHTML = `
      <div class="sm-day"${tap('day')}>יום ${it.day_number}${date ? ` · ${date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })}` : ''}</div>
      <h2 class="sm-title"${tap('title')}>${stopEmoji(it)} ${esc(it.title)}</h2>
      <div class="sm-chips">
        ${it.time_label ? `<span class="item-time"${tap('time')}>${esc(it.time_label)}</span>` : ''}
        ${it.category ? `<span class="item-cat"${tap('cat')}>${esc(it.category)}</span>` : ''}
        ${costChip(ctx, it, 'item-cost', tap('cost'))}
        ${it.area ? `<span class="item-area"${tap('area')}>📍 ${esc(it.area)}</span>` : ''}
      </div>
      ${ctx.votes?.on() ? `<div class="sm-votes">${ctx.votes.html(it)}<span class="sm-votes-hint">מה כולם חושבים על התחנה הזו?</span></div>` : ''}
      ${it.note ? `<div class="item-note"${tap('note')}>${esc(it.note)}</div>` : ''}
      ${it.place_query ? `<div class="item-more-place"${tap('place')}><span class="imp-pin">📍</span><span class="imp-text">${esc(it.place_query)}</span></div>` : ''}
      ${hoursLineHtml(it)}
      ${ctx.canEdit && typeof TripMoments !== 'undefined' ? TripMoments.stopRow(it) : ''}
      ${weatherWatchHtml(ctx, it)}
      ${miniMap ? '<div class="item-mini-map" id="stop-mini-map" role="img" aria-label="מפת התחנה"></div>'
        : hasMap ? `<iframe class="item-mini-map" loading="lazy" title="מפת התחנה" src="${TRIPMAKER.mapsEmbedUrlExact(it)}"></iframe>` : ''}
      ${it.place_query || photo ? '<div class="stop-gallery"></div>' : ''}
      ${hasMap ? `<a class="btn btn-ghost sm-maps" target="_blank" rel="noopener"
        href="${esc(TRIPMAKER.mapsSearchUrl(it.place_query || `${it.lat},${it.lon}`, it.google_place_id))}">פתיחה בגוגל מפות ›</a>`
        : foodNear(ctx, it) ? `<a class="btn btn-ghost sm-maps" target="_blank" rel="noopener" href="${esc(foodNear(ctx, it))}">מסעדות ליד ›</a>` : ''}
      ${ctx.canEdit && it.category === 'לינה' && ctx.stopToHotel && ctx.trip.days >= 2 ? `
        <div class="sm-lodge">
          <p>מלון הוא לא תחנה: בדף המלונות יש לו לילות, מחיר והצעות קרובות, והמסלול והמפה מציגים אותו כנקודת הלינה בסוף היום.</p>
          <button type="button" class="btn btn-ghost sm-to-hotel">🏨 <span>העברה לדף המלונות</span></button>
        </div>` : ''}
      ${ctx.canEdit ? `<button type="button" class="btn btn-amber sm-edit">${icPencil}<span>עריכת התחנה</span></button>` : ''}`;

    if (miniMap) TripMap.mini(body.querySelector('#stop-mini-map'), it);
    const toHotel = body.querySelector('.sm-to-hotel');
    if (toHotel) {
      toHotel.onclick = async () => {
        if (toHotel.disabled) return;
        toHotel.disabled = true;
        try {
          await ctx.stopToHotel(it, () => closeStop(true));
        } catch (err) {
          toHotel.disabled = false;
          alert(err.message);
        }
      };
    }
    wireWeatherWatch(ctx, it, body);
    if (typeof TripMoments !== 'undefined') TripMoments.wireStop(it, body, (then) => { closeStop(true); setTimeout(then, 260); });

    const gal = body.querySelector('.stop-gallery');
    if (gal) {
      GEO.renderGallery(gal, it.place_query, {
        lead: photo ? { thumb: photo.url, full: photo.large || photo.url, credit: photo.credit, link: photo.link } : null,
      });
    }

    // a vote repaints the sheet in place and the calendar behind it (tallies)
    body.querySelectorAll('.vote-btn').forEach((b) => {
      b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        try {
          await ctx.votes.cast(+b.dataset.id, +b.dataset.v);
          ctx.refresh();
          renderStopView(ctx, it);
        } catch (err) { alert(err.message); b.disabled = false; }
      };
    });

    if (ctx.canEdit) {
      body.querySelector('.sm-edit').onclick = () => renderStopEdit(ctx, it);
      body.querySelectorAll('[data-edit]').forEach((el) => {
        el.classList.add('sm-tap');
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('title', 'לחיצה לעריכה');
        const go = () => renderStopEdit(ctx, it, el.dataset.edit);
        el.onclick = go;
        el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      });
    }
    wrap.querySelector('.modal-stop').scrollTop = 0;
  }

  // A hand-added stop's category, picked by the model from its title and place
  // (POST …/classify-stop). Quiet by design: a slow model, an error or no answer is a
  // null category and a generic tile, never a stop that failed to be added. The server
  // gives up at 6s; the page stops waiting a little after, whatever the network does.
  async function classifyStop(ctx, title, place) {
    try {
      const r = await Promise.race([
        TRIPMAKER.api(`/api/trips/code/${ctx.trip.share_code}/classify-stop`, {
          method: 'POST', body: JSON.stringify({ title, place }),
        }),
        new Promise((resolve) => setTimeout(() => resolve(null), 7000)),
      ]);
      return r && CATS.includes(r.category) ? r.category : null;
    } catch {
      return null;
    }
  }

  // focusSel = the field the user tapped to get here, so the caret lands on it.
  // isNew = the draft of a stop that doesn't exist yet (same form, POST instead of PATCH)
  function renderStopEdit(ctx, it, focusSel, isNew) {
    const wrap = stopSheet();
    const body = wrap.querySelector('.sm-body');
    const areas = [...new Set([...tripAreas(ctx), it.area].filter(Boolean))];
    const cats = CATS.includes(it.category) || !it.category ? CATS : [it.category, ...CATS];
    // an AI-free-text hour ("אחה״צ") would be swallowed by a time picker — that stop
    // keeps a plain text box
    const timePicker = !it.time_label || !!TripPages.hm(it.time_label);
    const existingCost = it.id ? TripModals.itemCostInfo(ctx.state, it) : null;
    const costValue = existingCost ? existingCost.amount : '';
    let costScope = existingCost && existingCost.scope === 'personal' ? 'personal' : 'shared';

    // Adding asks four things — what, where, when, what it costs and whose budget. The day
    // is the one whose header was tapped, the area that day's default, and the category is
    // the model's to pick while the add button waits (classify-stop). Editing keeps every
    // field: that is where a traveller goes to change the rest.
    const timeField = `
        <div class="field"><label for="se-time">שעה <small>(לא חובה)</small></label>
          <div class="se-time-wrap${it.time_label ? ' has-time' : ''}">
            ${timePicker
              ? TripPages.timeHtml(it.time_label, 'id="se-time" class="se-time"')
              : `<input id="se-time" class="se-time" type="text" maxlength="20" value="${esc(it.time_label || '')}" placeholder="למשל 09:00" autocomplete="off">`}
            <button type="button" class="se-time-clear" aria-label="ללא שעה" title="ללא שעה">${icX}</button>
          </div></div>`;
    const titleField = `
        <div class="field span-2"><label for="se-title">מה עושים? *</label>
          <input id="se-title" class="se-title" type="text" maxlength="120"
            placeholder="למשל: ארוחת ערב על הגג" value="${esc(it.title)}"></div>`;
    const costFields = `
        <div class="field"><label for="se-cost">${isNew ? 'תקציב משוער' : 'עלות משוערת'}</label>
          <input id="se-cost" class="se-cost" type="number" min="0" placeholder="למשל 80"
            value="${costValue}"></div>
        <div class="field span-2 se-scope-field"${costValue ? '' : ' hidden'}>
          <label>העלות נכנסת ל</label>
          <div class="seg seg-sm seg-quiet se-cost-scope" role="radiogroup" aria-label="תקציב משותף או אישי">
            <button type="button" data-v="shared">${icUsers}<span>משותף</span></button>
            <button type="button" data-v="personal">${icLock}<span>אישי</span></button>
          </div>
        </div>`;
    const placeField = `
        <div class="field span-2"><label for="se-place">מיקום</label>
          <input id="se-place" class="se-place" type="text" maxlength="120" autocomplete="off"
            placeholder="הקלידו ובחרו מהרשימה…" value="${esc(it.place_query || '')}"></div>`;
    const dayDate = ctx.dayDate(it.day_number);

    body.innerHTML = isNew ? `
      <div class="sm-day">תחנה חדשה · יום ${it.day_number}${dayDate ? ` · ${dayDate.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })}` : ''}</div>
      <h2 class="sm-title sm-edit-head">מה מוסיפים למסלול?</h2>
      <div class="form-grid sm-form sm-form-new">
        ${titleField}
        ${placeField}
        ${timeField}
        ${costFields}
      </div>
      <div class="form-error se-err"></div>
      <div class="sm-foot">
        <button type="button" class="btn btn-amber se-save"><span class="se-save-label">הוספה למסלול</span></button>
        <button type="button" class="btn btn-ghost se-cancel">ביטול</button>
      </div>` : `
      <h2 class="sm-title sm-edit-head">עריכת תחנה</h2>
      <div class="form-grid sm-form">
        ${titleField}
        <div class="field"><label for="se-day">יום</label>
          <select id="se-day" class="se-day">${Array.from({ length: ctx.trip.days }, (_, i) => i + 1).map((n) => {
            const dt = ctx.dayDate(n);
            return `<option value="${n}"${n === it.day_number ? ' selected' : ''}>יום ${n}${dt ? ` · ${dt.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}` : ''}</option>`;
          }).join('')}</select></div>
        ${timeField}
        ${placeField}
      </div>
      <details class="se-more"${/note|cost|area|cat/.test(focusSel || '') ? ' open' : ''}>
        <summary>${it.note || costValue ? 'הערה, עלות ועוד' : 'הוספת הערה, עלות ועוד'}</summary>
        <div class="form-grid sm-form">
        <div class="field span-2"><label for="se-note">הערה</label>
          <textarea id="se-note" class="se-note" maxlength="500" placeholder="טיפ, הזמנה, מה שווה לדעת…">${esc(it.note || '')}</textarea></div>
        ${costFields}
        <div class="field"><label for="se-cat">קטגוריה</label>
          <select id="se-cat" class="se-cat">${cats.map((c) =>
            `<option${c === it.category ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        ${areas.length ? `<div class="field"><label for="se-area">אזור</label>
          <select id="se-area" class="se-area"><option value="">ללא אזור</option>${areas.map((a) =>
            `<option${a === it.area ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>` : ''}
        </div>
      </details>
      <div class="form-error se-err"></div>
      <div class="sm-foot">
        <button type="button" class="btn btn-amber se-save">שמירה</button>
        <button type="button" class="btn btn-ghost se-cancel">ביטול</button>
        <button type="button" class="sm-del" title="מחיקת התחנה" aria-label="מחיקת התחנה">${icTrash}</button>
      </div>`;

    const placeInput = body.querySelector('.se-place');
    const err = body.querySelector('.se-err');
    const picker = GEO.attachPlaceAutocomplete(placeInput, {
      getBias: () => (ctx.bias ? ctx.bias(it) : { lat: it.lat, lon: it.lon }),
      onPick: () => { sheet.dirty = true; },
    });
    body.querySelectorAll('input, select, textarea').forEach((f) => {
      f.addEventListener('input', () => { sheet.dirty = true; });
    });
    const scopeBox = body.querySelector('.se-cost-scope');
    const syncScope = () => {
      scopeBox.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === costScope));
    };
    scopeBox.querySelectorAll('button').forEach((b) => {
      b.onclick = () => { costScope = b.dataset.v; sheet.dirty = true; syncScope(); };
    });
    syncScope();
    // whose budget is a question only once there is an amount
    body.querySelector('.se-cost').addEventListener('input', (e) => { body.querySelector('.se-scope-field').hidden = !(+e.target.value > 0); });
    // native time pickers have no empty state once a value is set — the X
    // is how a stop goes back to no hour. Save already sends null for a blank.
    // Replacing the input (not just .value = '') is what actually clears
    // type=time on iOS Safari / Chrome, which otherwise ignore an empty string.
    // Don't focus the replacement: focusing type=time opens the native picker
    // and looks like the hour is still there.
    let timeInput = body.querySelector('.se-time');
    const timeWrap = body.querySelector('.se-time-wrap');
    const syncTimeClear = () => timeWrap.classList.toggle('has-time', !!timeInput.value.trim());
    const bindTimeInput = () => {
      timeInput.required = false;
      timeInput.addEventListener('change', () => { sheet.dirty = true; syncTimeClear(); });
      timeInput.addEventListener('input', () => { sheet.dirty = true; syncTimeClear(); });
    };
    bindTimeInput();
    body.querySelector('.se-time-clear').onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const neu = document.createElement('input');
      neu.id = 'se-time';
      neu.className = 'se-time';
      neu.type = timeInput.type;
      neu.autocomplete = 'off';
      neu.value = '';
      if (timeInput.type === 'time') neu.step = '60';
      if (timeInput.type === 'text') {
        neu.maxLength = 20;
        neu.placeholder = 'למשל 09:00';
      }
      timeInput.replaceWith(neu);
      timeInput = neu;
      bindTimeInput();
      timeInput.dispatchEvent(new Event('input', { bubbles: true })); // the written hour empties with it
      sheet.dirty = true;
      syncTimeClear();
    };

    body.querySelector('.se-cancel').onclick = () => {
      if (sheet.dirty && !confirm(isNew ? 'לוותר על התחנה החדשה?' : 'לוותר על השינויים?')) return;
      sheet.dirty = false;
      // a cancelled draft has no details page to fall back to
      if (isNew) closeStop(true); else renderStopView(ctx, it);
    };

    body.querySelector('.se-save').onclick = async (e) => {
      const btn = e.currentTarget;
      if (btn.disabled) return;
      const titleInput = body.querySelector('.se-title');
      const title = titleInput.value.trim();
      if (!title) { err.textContent = 'צריך לכתוב מה עושים'; titleInput.focus(); return; }
      const place = placeInput.value.trim();
      const picked = picker.getPicked();
      // a new stop has no day, category, area or note field: the day and area come with
      // the draft, and the category is asked for below
      const day = isNew ? it.day_number : +body.querySelector('.se-day').value;
      const cost = body.querySelector('.se-cost').value;
      const amount = cost === '' ? 0 : +cost;
      const patch = {
        day_number: day,
        time_label: body.querySelector('.se-time').value.trim() || null,
        title,
        category: isNew ? null : (body.querySelector('.se-cat').value || null),
        note: isNew ? null : (body.querySelector('.se-note').value.trim() || null),
        place_query: place || null,
        cost: costScope === 'personal' || !(amount > 0) ? null : amount,
      };
      const areaSel = body.querySelector('.se-area');
      if (isNew) patch.area = it.area || null;
      else if (areaSel) patch.area = areaSel.value || null;
      // coordinates and the Google id belong to a picked place: a hand-typed edit
      // drops both rather than pointing the map at the previous spot
      if (picked) { patch.lat = picked.lat; patch.lon = picked.lon; patch.google_place_id = picked.place_id || null; }
      else if (place !== (it.place_query || '')) { patch.lat = null; patch.lon = null; patch.google_place_id = null; }
      // the day view follows a stop that was just moved or just created
      if (view.mode === 'day' && day !== view.anchor) view.anchor = day;
      btn.disabled = true;
      err.textContent = '';
      try {
        if (isNew) {
          // the button waits while the model names the category; whatever goes wrong
          // there, the stop is still added — just without one (the generic tile)
          btn.classList.add('is-busy');
          btn.querySelector('.se-save-label').textContent = 'מוסיפים…';
          patch.category = await classifyStop(ctx, title, place);
        }
        // the fresh stop's own details page is the confirmation that it landed
        // an edit sends what was changed here, never the rest: somebody else may be on this
        // stop too. The place's fields go together — a new place takes the old pin with it.
        const edit = isNew ? null : TRIPMAKER.changes(patch, it);
        if (edit && 'place_query' in edit) for (const k of ['lat', 'lon', 'google_place_id']) if (k in patch) edit[k] = patch[k];
        const saved = isNew ? await ctx.addItem(patch) : Object.keys(edit).length ? await ctx.saveItem(it, edit) : it;
        if (costScope === 'personal' && amount > 0) {
          if (!TripModals.setItemPersonalCost(ctx.state, saved, amount)) {
            try { await ctx.saveItem(saved, { cost: amount }); } catch { /* keep the stop even if restore fails */ }
            err.textContent = 'הדפדפן חוסם שמירה מקומית — אי אפשר לשייך לתקציב אישי כאן';
            btn.disabled = false;
            return;
          }
        } else {
          TripModals.clearItemPersonalCost(ctx.state, saved.id);
        }
        sheet.dirty = false;
        // personal cost lives in localStorage, written after the API save — the
        // itinerary painted without it; one more pass picks up the lock chip
        ctx.refresh?.();
        renderStopView(ctx, saved);
      } catch (ex) {
        err.textContent = ex.message;
        btn.disabled = false;
        btn.classList.remove('is-busy');
        const label = btn.querySelector('.se-save-label');
        if (label) label.textContent = 'הוספה למסלול';
      }
    };

    const delBtn = body.querySelector('.sm-del');
    if (delBtn) delBtn.onclick = async (e) => {
      if (e.currentTarget.disabled) return;
      e.currentTarget.disabled = true;
      try {
        // the sheet goes first, so the card it closes into is the one leaving the day
        closeStop(true, { drop: true });
        await (ctx.softDelete || ctx.deleteItem)(it);
      } catch (ex) {
        err.textContent = ex.message;
        e.currentTarget.disabled = false;
      }
    };

    wrap.querySelector('.modal-stop').scrollTop = 0;
    // an edit opens on the whole form: the keyboard comes when a field is tapped
    ((focusSel && body.querySelector(focusSel)) || (isNew ? body.querySelector('.se-title') : null))?.focus();
  }

  // openStop/openNewStop are shared with the list view — the stop sheet is the ONE
  // details/edit surface for a stop, whichever view it was tapped in
  // the page's switch sets the view; a leg on the overview page jumps to its stop's day
  const setMode = (m) => {
    view.mode = m === 'month' || m === 'days' ? m : 'day';
    if (view.mode !== 'day') dropStep();
  };
  function focusItem(id) {
    const it = lastCtx?.state.items.find((x) => x.id === +id);
    if (!it || !lastContainer) return;
    view.mode = 'day';
    view.anchor = it.day_number;
    lastCtx.onMode?.('day');
    render(lastContainer, lastCtx);
    openStop(lastCtx, it.id);
  }
  // the day being read, for the map: the open one, or 0 when all of them are on screen
  const dayAt = () => (view.mode === 'day' ? view.anchor || 1 : (view.mode === 'days' && daysOpen) || 0);
  // the day the map was left on; true when the day view moved to it
  function goDay(d) {
    if (view.mode !== 'day' || !lastContainer || d === view.anchor) return false;
    view.anchor = d;
    render(lastContainer, lastCtx);
    return true;
  }
  return { dayAt, goDay, daysChanged, paintStays, render, exitFull, openStop, openNewStop, stopCardHtml, dayHeadHtml, addRowHtml, setMode, focusItem, dayName, namesWanted, paintNames, daysText };
})();
