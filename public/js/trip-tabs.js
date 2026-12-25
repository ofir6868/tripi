// The trip page as tabs and panels — the trip page for everyone since 2026-11-04 (it was an
// admin-only preview for a day before that).
//
// The trip page is four places a traveller goes to, plus a gear, instead of one long
// scroll with a toolbar of fourteen actions.
//
//   מסלול    the itinerary itself. What used to be loose widgets above and beside it
//            (the pre-flight checklist, the weather) are panels that fold to one summary
//            line, the map is a view on the switch over the days (trip-map.js), and every day folds the same way under one compact bar.
//   חברים    who is coming, the money between them — who owes whom, Splitwise-style,
//            with an optional budget — and the invite. Money lives with the people it is split
//            between, not in a tab of its own.
//   מלונות   the hotels page, unchanged — it already is a page of panels.
//   תחבורה   every flight, train and drive in the trip in one list, with the tickets
//            (documents) and the reminders that ring before them.
//   ✨       the AI keeps its tab (המלצות / תכנון), so it is never more than a tap away.
//
// חברים, מלונות and תחבורה are for the trip's people; a gallery visitor's dock is the
// itinerary and the AI. The gear in the hero holds what is set once or done rarely:
// sharing, publishing to the gallery, export (PDF, calendar) and copying the trip.
// "עוד" is gone: everything it held now has a place.
//
// Nothing here owns data or logic. The tabs are TripPages pages like every other one
// (same history, same back gesture, same dock), and every action clicks the button
// trip.js already wires — exactly as the "עוד" sheet does — so permissions, sign-up
// walls and the modals behind them behave as they do on the classic page. If this file
// fails to load, the page is the classic one: the toolbar and "עוד" are still there.
const TripTabs = (() => {
  try { localStorage.removeItem('tm_trip_tabs'); } catch { /* the old preview switch means nothing now */ }
  const PANELS_KEY = 'tm_tt_panels';   // { panelId: true|false } — folded or open
  const esc = (s) => TRIPMAKER.esc(s);
  let ctx = null;
  let active = false;

  // the days the strip shows → "קר" / "קריר" / "נעים" / "חם" / "חם מאוד", by the average
  // high, and "וגשום" when rain is in most of them; mostly snow is "קר ומושלג". Read off
  // the strip itself, so a forecast and a typical-weather estimate read the same way.
  function weatherWords(row) {
    const days = [...row.querySelectorAll('.weather-day')].map((d) => {
      const hi = parseInt(d.querySelector('.wd-temp')?.firstChild?.textContent, 10);
      return Number.isFinite(hi) ? { hi, what: d.getAttribute('title') || '' } : null;
    }).filter(Boolean);
    if (!days.length) return '';
    const share = (re) => days.filter((d) => re.test(d.what)).length / days.length;
    if (share(/שלג/) >= 0.34) return 'קר ומושלג';
    const hi = days.reduce((a, d) => a + d.hi, 0) / days.length;
    const feel = hi < 8 ? 'קר' : hi < 16 ? 'קריר' : hi < 24 ? 'נעים' : hi <= 30 ? 'חם' : 'חם מאוד';
    return share(/גשום|טפטוף|ממטרים|סופות/) >= 0.4 ? `${feel} וגשום` : feel;
  }

  const IC = {
    friends: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    transport: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
    more: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>',
    gear: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    chev: '<svg class="ic tt-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    out: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    share: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    sun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    globe: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/></svg>',
  };

  // ---------- panel memory ----------
  function panelMem() { try { return JSON.parse(localStorage.getItem(PANELS_KEY) || '{}') || {}; } catch { return {}; } }
  function remember(id, on) {
    const m = panelMem(); m[id] = !!on;
    try { localStorage.setItem(PANELS_KEY, JSON.stringify(m)); } catch { /* this visit only */ }
  }

  // A panel: a glass card whose head is one button — icon, title, the line that says
  // what is inside, and a chevron. Folded, the summary line is the whole panel.
  function panelHtml({ id, ic, title, sum = '', body = '', open = true, tone = '' }) {
    return `
      <section class="tt-panel glass${tone ? ' tt-' + tone : ''}${open ? ' is-open' : ''}" data-panel="${id}">
        <button type="button" class="tt-head" aria-expanded="${open}">
          <span class="tt-ic">${ic}</span>
          <span class="tt-titles"><b>${title}</b><small class="tt-sum">${sum}</small></span>
          ${IC.chev}
        </button>
        <div class="tt-body">${body}</div>
      </section>`;
  }
  function wirePanels(root) {
    root.querySelectorAll('.tt-panel > .tt-head').forEach((h) => {
      if (h.dataset.wired) return;
      h.dataset.wired = '1';
      h.addEventListener('click', () => {
        const p = h.parentElement;
        const on = !p.classList.contains('is-open');
        const set = p.parentElement.classList.contains('tt-tabset') ? p.parentElement : null;
        // in the tab row one tab is open at a time; the box under it grows or shrinks
        // to its new content instead of jumping (a second tap on the open tab folds it)
        const from = set ? set.getBoundingClientRect().height : 0;
        if (set) {
          set.querySelectorAll(':scope > .tt-panel.is-open').forEach((o) => {
            if (o === p) return;
            o.classList.remove('is-open');
            o.querySelector('.tt-head').setAttribute('aria-expanded', false);
            remember(o.dataset.panel, false);
          });
        }
        p.classList.toggle('is-open', on);
        h.setAttribute('aria-expanded', on);
        remember(p.dataset.panel, on);
        if (set) { syncTabset(set); glide(set, from); }
      });
    });
  }
  // the tab row: which tab is open, so the box under it joins that tab's corner
  // the segmented control: how many tabs show, which one the pill sits under, and the
  // side the new content comes in from (the way the pill travelled)
  //
  // Before there are dates the row has nothing to say (Dec 2026: nearly every new trip is
  // undated, and both tabs said "after you set dates"), so the route starts higher. The
  // checklist stays a tap away in ⋯, and a list already started keeps its tab.
  function syncTabset(set) {
    const dated = !!ctx.state.trip.start_date;
    const list = typeof TripChecklist !== 'undefined' ? TripChecklist.summary() : null;
    if (dated && typeof TripChecklist !== 'undefined') TripChecklist.headline();
    const begun = !!list && (list.done > 0 || list.total > 3); // three core items come with every trip
    set.querySelectorAll(':scope > .tt-panel').forEach((p) => {
      p.style.display = dated || (p.dataset.panel === 'checklist' && begun) ? '' : 'none';
    });
    const tabs = [...set.querySelectorAll(':scope > .tt-panel')].filter((p) => getComputedStyle(p).display !== 'none');
    set.hidden = !tabs.length; // a visitor to an undated trip has neither tab
    set.style.setProperty('--tabs', Math.max(tabs.length, 1));
    // each head gets its own column: the track spans row 1, so auto-placement would push the heads into new columns
    tabs.forEach((p, k) => { const h = p.querySelector(':scope > .tt-head'); if (h) h.style.gridColumn = String(k + 1); });
    const i = tabs.findIndex((p) => p.classList.contains('is-open'));
    const was = set.dataset.i === undefined ? i : +set.dataset.i;
    set.dataset.sel = i < 0 ? '' : 'on';
    if (i >= 0) {
      // RTL: a tab further along sits to the left, so its content slides in from the left
      if (was >= 0 && was !== i) set.style.setProperty('--dir', i > was ? -1 : 1);
      set.style.setProperty('--i', i);
      set.dataset.i = i;
    }
  }
  function glide(set, from) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = set.getBoundingClientRect().height;
    if (Math.abs(to - from) < 2) return;
    set.style.height = from + 'px';
    set.style.overflow = 'hidden';
    set.getBoundingClientRect(); // the start height lands before the move
    set.style.transition = 'height .3s cubic-bezier(.2,.7,.2,1)';
    set.style.height = to + 'px';
    let t = 0;
    const done = () => { clearTimeout(t); set.style.height = ''; set.style.overflow = ''; set.style.transition = ''; set.removeEventListener('transitionend', done); };
    set.addEventListener('transitionend', done);
    t = setTimeout(done, 450);
  }

  // an existing element of the page, moved into a panel (its owner keeps painting it)
  function wrapExisting(el, def, before) {
    if (!el || el.closest('.tt-panel')) return null;
    const holder = document.createElement('div');
    // always folded on arrival: one tap on the map used to be remembered for every trip on
    // this phone, and the route then started a screen lower for good (2026-12-22)
    holder.innerHTML = panelHtml({ ...def, open: false });
    const panel = holder.firstElementChild;
    panel.classList.add('tt-wrap');
    before.parentNode.insertBefore(panel, before);
    panel.querySelector('.tt-body').appendChild(el);
    return panel;
  }

  const click = (id) => document.getElementById(id)?.click();
  const shown = (id) => { const el = document.getElementById(id); return !!el && el.style.display !== 'none'; };
  const dayDate = (day) => {
    const s = ctx.state.trip.start_date;
    if (!s) return null;
    const d = new Date(String(s).slice(0, 10) + 'T12:00:00');
    d.setDate(d.getDate() + day - 1);
    return d;
  };
  const dayLabel = (day) => {
    const d = dayDate(day);
    return `יום ${day}${d ? ' · ' + d.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' }) : ''}`;
  };

  // ---------- חברים · תחבורה ----------
  // Both pages are components now (web/src/trip, built to js/ui/trip.js): a picture of
  // the trip's state, drawn again whenever the page opens or the state behind it moves.
  // What they need from here is what only this file knows — the day labels and the way
  // into the flights sheet and the itinerary under the page.
  function renderFriends(slots) {
    TripUI.friends(slots.body, { state: ctx.state });
  }

  const flightsOn = () => typeof TripFlights !== 'undefined';
  let transportSlots = null;
  function renderTransport(slots) {
    transportSlots = slots;
    TripUI.transport(slots.body, {
      state: ctx.state,
      dayLabel,
      flightsOn,
      openFlights,
      openRoute,
      addItem: ctx.canEdit ? ctx.addItem : null,
      openStop: (it) => {
        TripPages.close();
        // the itinerary is the day view now: it moves to the stop's day and opens it
        setTimeout(() => TripCalendar.focusItem(it.id), 320);
      },
    });
  }

  function openFlights(item) {
    TripFlights.open({
      ctx: { state: ctx.state, canEdit: ctx.canEdit, saveItem: ctx.saveItem },
      item,
      onSaved: () => { if (transportSlots && transportSlots.body.isConnected) renderTransport(transportSlots); refreshSums(); },
    });
  }

  // a leg the trip doesn't have yet (the flight home, a flight between two cities): the
  // flights sheet on that route and day, and "שמירה בטיול" adds it to the itinerary
  function openRoute(route) {
    TripFlights.open({
      ctx: { state: ctx.state, canEdit: ctx.canEdit, saveItem: ctx.saveItem, addItem: ctx.addItem },
      route,
      onSaved: () => { if (transportSlots && transportSlots.body.isConnected) renderTransport(transportSlots); refreshSums(); },
    });
  }

  // ---------- מוכנים לטיול ----------
  // How much of the trip is closed and the one thing to close next (js/ui trip ready). For
  // the people planning it, before it starts: a draft's first screen belongs to saving it,
  // a visitor has nothing to book, and once the trip is under way the in-trip screen leads.
  function readyWanted() {
    const t = ctx.state.trip;
    if (!ctx.canEdit || t.is_draft || typeof TripUI === 'undefined' || !TripUI.ready) return false;
    if (!t.start_date) return true;
    const s = new Date(String(t.start_date).slice(0, 10) + 'T00:00:00');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return s > today;
  }
  function daysLeftWord() {
    const t = ctx.state.trip;
    if (!t.start_date) return '';
    const s = new Date(String(t.start_date).slice(0, 10) + 'T00:00:00');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const n = Math.round((s - today) / 864e5);
    return n === 1 ? 'יוצאים מחר' : `עוד ${n} ימים לטיול`;
  }
  // the card's button: the place in the app where that thing gets closed
  function goReady(n) {
    const st = ctx.state;
    const part = n.part;
    if (n.kind === 'dates' || part === 'dates') { ctx.openDates?.(); return; }
    if (n.kind === 'stay') { ctx.openHotels?.({ focusNight: n.night }); return; }
    if (part === 'stay') { const r = TripModals.uncoveredRuns(st)[0]; ctx.openHotels?.(r ? { focusNight: r.from } : {}); return; }
    if (n.kind === 'flight') {
      if (!flightsOn()) { TripPages.open('transport'); return; }
      if (n.leg) openFlights(n.leg); else openRoute({ ...n.route, src: 'ready' });
      return;
    }
    if (part === 'flights') {
      const r = n.r; const f = r.out && !r.out.closed ? r.out : r.back && !r.back.closed ? r.back : null;
      if (f && flightsOn()) {
        const leg = f.rows.find((it) => !TripTransit.isArrival(it));
        if (leg) openFlights(leg);
        else openRoute(f === r.out ? { from: 'תל אביב', to: f.to, day: 1, src: 'ready' } : { from: f.from, to: 'תל אביב', day: f.day, src: 'ready' });
      } else TripPages.open('transport');
      return;
    }
    if (n.kind === 'move' && n.move.far && flightsOn()) { openRoute({ from: n.move.from, to: n.move.to, day: n.move.day, src: 'ready' }); return; }
    if (n.kind === 'move' || part === 'moves') {
      remember('moves', true);
      TripPages.open('transport');
      setTimeout(() => document.querySelector('.tt-panel[data-panel="moves"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 360);
      return;
    }
    if (n.kind === 'list' || part === 'list') { click('checklist-btn'); return; }
    if (part === 'route') {
      const days = document.getElementById('tt-foldbar') || document.getElementById('days-container');
      if (days) window.scrollTo({ top: Math.max(0, days.getBoundingClientRect().top + window.scrollY - 96), behavior: 'smooth' });
    }
  }
  function paintReady() {
    const el = document.getElementById('tt-ready');
    if (!el) return;
    const on = readyWanted();
    el.hidden = !on;
    document.body.classList.toggle('tt-ready-on', on);
    if (on) TripUI.ready(el, { state: ctx.state, go: goReady, daysLeft: daysLeftWord() });
  }

  // ---------- מסלול: the widgets become panels, the days fold ----------
  function panelizeItinerary() {
    const main = document.querySelector('#trip-layout > main');
    const days = document.getElementById('days-container');
    if (!main || !days) return;
    let rail = document.getElementById('tt-rail');
    if (!rail) {
      rail = document.createElement('div');
      rail.id = 'tt-rail';
      rail.className = 'tt-rail';
      const toggle = document.getElementById('view-toggle');
      main.insertBefore(rail, toggle || days);
    }
    // the draft's save card first — on a draft it is the one thing to do here
    const draft = document.getElementById('draft-card');
    if (draft && !draft.closest('.tt-rail')) rail.appendChild(draft);
    // ...and sending it is asked where the route has been read, under the days: the first
    // screen used to hold three invites (the card, the hero chip, the sheet) before day 1
    const send = document.getElementById('draft-share-btn');
    if (send && send.closest('.draft-card')) days.after(send);
    // the two of them are one row of tabs (Dec 14, Ofir): a tab opens its content in the
    // box joined under it, the next tab swaps it in, a second tap folds the box away
    let tabset = rail.querySelector(':scope > .tt-tabset');
    if (!tabset) {
      tabset = document.createElement('div');
      tabset.className = 'tt-tabset';
      tabset.innerHTML = '<span class="tt-track" aria-hidden="true"></span><span class="tt-pill" aria-hidden="true"></span>';
      rail.appendChild(tabset);
    }
    let readyEl = document.getElementById('tt-ready');
    if (!readyEl) {
      readyEl = document.createElement('div');
      readyEl.id = 'tt-ready';
      readyEl.hidden = true;
      rail.insertBefore(readyEl, tabset);
    }
    const slot = () => tabset.appendChild(document.createElement('i'));
    const cl = document.getElementById('checklist-widget');
    if (cl) wrapExisting(cl, { id: 'checklist', ic: IC.check, title: 'לפני הטיול', sum: typeof TripChecklist !== 'undefined' ? esc(TripChecklist.moreDesc()) : '' }, slot());
    const wx = document.getElementById('weather-card');
    if (wx) wrapExisting(wx, { id: 'weather', ic: IC.sun, title: 'מזג אוויר', sum: '' }, slot());
    rail.querySelectorAll('.tt-rail > i, .tt-tabset > i').forEach((i) => i.remove());
    // a tab is a small icon beside its name, the count under it
    tabset.querySelectorAll(':scope > .tt-panel > .tt-head').forEach((h) => {
      const b = h.querySelector('.tt-titles b');
      const svg = h.querySelector('.tt-ic .ic');
      if (b && svg && !b.querySelector('.ic')) b.prepend(svg.cloneNode(true));
    });
    // one tab open at most, whatever the memory of the old folds says
    let seen = false;
    tabset.querySelectorAll(':scope > .tt-panel').forEach((p) => {
      if (p.classList.contains('is-open') && seen) { p.classList.remove('is-open'); p.querySelector('.tt-head').setAttribute('aria-expanded', false); }
      if (p.classList.contains('is-open')) seen = true;
    });
    // the rest of the side column (the share ticket lives in חברים now)
    const nudge = document.getElementById('nudge-slot');
    if (nudge) main.appendChild(nudge);
    wirePanels(rail);
    refreshSums();
    syncTabset(tabset);

    // the days: a chevron on each header, and the stops fold under it
    let foldBar = document.getElementById('tt-foldbar');
    if (!foldBar) {
      foldBar = document.createElement('div');
      foldBar.id = 'tt-foldbar';
      foldBar.className = 'tt-foldbar';
      foldBar.innerHTML = '<button type="button" class="tt-foldall"></button>';
      days.parentNode.insertBefore(foldBar, days);
      // the list / calendar switch rides the same row, small, instead of a bar of its own
      const vt = document.getElementById('view-toggle');
      if (vt) foldBar.prepend(vt);
      foldBar.querySelector('button').onclick = () => {
        const all = [...days.querySelectorAll('.day-block')];
        const anyOpen = all.some((b) => !b.classList.contains('tt-folded'));
        all.forEach((b) => setDayFolded(b, anyOpen));
        syncFoldAll();
      };
    }
    decorateDays();
    new MutationObserver(() => { decorateDays(); refreshSums(); }).observe(days, { childList: true });
  }

  // { day: true|false } per trip. A day nobody folded or opened follows the classic
  // page's rule for a long list — the first two days open, the rest folded — so the
  // page still ends near the top, but every day keeps its header and its one line.
  const foldKey = () => `tm_tt_days_${ctx.state.trip.share_code}`;
  function foldMem() { try { const m = JSON.parse(localStorage.getItem(foldKey()) || '{}'); return m && !Array.isArray(m) ? m : {}; } catch { return {}; } }
  const isFolded = (mem, day, total) => (day in mem ? !!mem[day] : total > 2 && day > 2);
  function setDayFolded(block, on) {
    block.classList.toggle('tt-folded', on);
    block.querySelector('.tt-dayfold')?.setAttribute('aria-expanded', !on);
    const mem = foldMem();
    mem[+block.dataset.day] = !!on;
    try { localStorage.setItem(foldKey(), JSON.stringify(mem)); } catch { /* this visit only */ }
  }
  function syncFoldAll() {
    const btn = document.querySelector('#tt-foldbar .tt-foldall');
    const days = document.getElementById('days-container');
    if (!btn || !days) return;
    const blocks = [...days.querySelectorAll('.day-block')];
    btn.hidden = !blocks.length; // the calendar has no days to fold
    btn.textContent = blocks.some((b) => !b.classList.contains('tt-folded')) ? 'כיווץ כל הימים' : 'פתיחת כל הימים';
  }
  function decorateDays() {
    const days = document.getElementById('days-container');
    const mem = foldMem();
    // the classic page's 3-day teaser (fade + "לכל המסלול") gives way to the folds
    days.querySelectorAll('.day-folded, .day-fade').forEach((el) => el.classList.remove('day-folded', 'day-fade'));
    days.querySelector(':scope > .show-rest-btn')?.remove();
    const total = days.querySelectorAll('.day-block[data-day]').length;
    days.querySelectorAll('.day-block[data-day]').forEach((block) => {
      const title = block.querySelector('.day-title');
      if (!title || title.querySelector('.tt-dayfold')) return;
      const day = +block.dataset.day;
      const stops = ctx.state.items.filter((it) => it.day_number === day);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tt-dayfold';
      btn.setAttribute('aria-label', `קיפול יום ${day}`);
      btn.innerHTML = IC.chev;
      title.appendChild(btn);
      // the whole bar folds the day — its links and buttons keep their own taps
      title.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) return;
        setDayFolded(block, !block.classList.contains('tt-folded')); syncFoldAll();
      });
      const sum = document.createElement('div');
      sum.className = 'tt-daysum';
      sum.textContent = stops.length
        ? `${stops.length} ${stops.length === 1 ? 'תחנה' : 'תחנות'} · ${stops.slice(0, 3).map((s) => s.title.split(/[—–-]/)[0].trim()).join(' · ')}${stops.length > 3 ? '…' : ''}`
        : 'יום פנוי';
      title.appendChild(sum); // inside the bar: a folded day is one card
      btn.onclick = (e) => { e.stopPropagation(); setDayFolded(block, !block.classList.contains('tt-folded')); syncFoldAll(); };
      const f = isFolded(mem, day, total);
      block.classList.toggle('tt-folded', f);
      btn.setAttribute('aria-expanded', !f);
    });
    syncFoldAll();
  }

  function refreshSums() {
    const set = (id, txt) => { const el = document.querySelector(`.tt-panel[data-panel="${id}"] .tt-sum`); if (el && txt != null) el.textContent = txt; };
    // the tab's line is short: the count once there is a list, a few words before it
    if (typeof TripChecklist !== 'undefined') { const d = TripChecklist.moreDesc(); set('checklist', /בוצעו/.test(d) ? d : 'מה לסדר לפני היציאה'); }
    const ts = document.querySelector('.tt-tabset');
    if (ts) syncTabset(ts); // a tab can appear or go (the checklist loads late)
    const wx = document.getElementById('weather-row');
    if (wx) {
      // a tab holds one short line: a word or two on what the trip's weather is like
      // ("קריר", "חם וגשום"), or what the forecast waits for
      set('weather', weatherWords(wx) || 'תחזית לכל יום');
    }
    paintReady();
  }

  // ---------- the gear ----------
  // Sharing leads with its two buttons; what almost nobody opens (PDF, calendar, a copy of
  // the trip) is one level down, so the sheet is three rows instead of seven (Dec 24 2026).
  function openSettings(page) {
    const railList = () => { const p = document.querySelector('.tt-panel[data-panel="checklist"]'); return !!p && getComputedStyle(p).display !== 'none'; }; // the panel is display: contents, it has no box to measure
    const out = [
      { id: 'print-btn', t: 'PDF / הדפסה', d: 'המסלול המלא כמסמך' },
      { id: 'ics-btn', t: 'ייצוא ליומן', d: 'קובץ ICS — גוגל, אאוטלוק או אפל' },
      // a visitor has the copy button on the dock itself
      { id: 'clone-btn', t: 'שכפול הטיול', d: 'עותק אישי שאפשר לערוך בחופשיות', when: () => ctx.privileged && shown('clone-btn') },
    ].filter((r) => (r.when ? r.when() : shown(r.id)));
    const main = [
      { id: 'publish-toggle', ic: IC.globe, t: 'פרסום בגלריית הטיולים', d: () => (document.getElementById('publish-toggle')?.checked ? 'פורסם — מופיע בעמוד הבית' : 'לא מפורסם'), when: () => document.getElementById('publish-row')?.style.display !== 'none' },
      { id: 'checklist-btn', ic: IC.check, t: 'צ\'קליסט מלא', d: () => (typeof TripChecklist !== 'undefined' ? TripChecklist.moreDesc() : ''), when: () => shown('checklist-btn') && !railList() },
    ].filter((r) => r.when());
    if (out.length > 1) main.push({ sub: 'export', ic: IC.out, t: 'ייצוא והעתקה', d: out.map((r) => ({ 'print-btn': 'PDF', 'ics-btn': 'יומן', 'clone-btn': 'עותק של הטיול' }[r.id])).join(' · ') });
    else main.push(...out);
    const row = (r) => {
      const svg = r.ic || document.getElementById(r.id)?.querySelector('svg')?.outerHTML || '';
      const d = typeof r.d === 'function' ? r.d() : r.d;
      return `<button type="button" class="more-row" ${r.sub ? `data-sub="${r.sub}"` : `data-for="${r.id}"`}><span class="mr-ic">${svg}</span>
        <span class="mr-text"><b>${esc(r.t)}</b><small>${esc(d || '')}</small></span><span class="mr-chev" aria-hidden="true">‹</span></button>`;
    };
    const share = `<div class="tt-share">
        <button type="button" class="btn btn-amber" data-share="wa-share">${TRIPMAKER.waIcon}<span>וואטסאפ</span></button>
        <button type="button" class="btn btn-ghost" data-share="copy-link">${IC.share}<span>העתקת קישור</span></button>
      </div>`;
    const inner = page === 'export';
    TRIPMAKER.track?.('trip_menu_open', { page: inner ? 'export' : 'main' });
    TripPages.sheet('tt-settings', {
      title: inner ? 'ייצוא והעתקה' : 'שיתוף והגדרות',
      html: inner
        ? `<button type="button" class="more-back" data-back>› חזרה</button><div class="more-list">${out.map(row).join('')}</div>`
        : `${share}<div class="more-list">${main.map(row).join('')}</div>`,
      onOpen: (body) => {
        body.querySelectorAll('.more-row[data-for]').forEach((r) => {
          r.onclick = () => TripPages.closeSheet(() => click(r.dataset.for));
        });
        body.querySelectorAll('.more-row[data-sub]').forEach((r) => { r.onclick = () => openSettings(r.dataset.sub); });
        body.querySelector('[data-back]')?.addEventListener('click', () => openSettings());
        // pressed inside the tap itself: a browser opens WhatsApp, or writes to the
        // clipboard, only straight from a finger. The copy answers on its own button.
        body.querySelectorAll('[data-share]').forEach((b) => {
          b.onclick = () => {
            click(b.dataset.share);
            if (b.dataset.share !== 'copy-link') { TripPages.closeSheet(); return; }
            b.querySelector('span').textContent = 'הקישור הועתק ✓';
          };
        });
      },
    });
  }

  // ---------- turning it on ----------
  function tabButton(id, page, ic, label) {
    let b = document.getElementById(id);
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.className = 'action-btn tab-btn tt-tab';
    b.dataset.page = page;
    b.innerHTML = `<span class="ab-ic">${ic}</span><span class="ab-label">${label}</span>`;
    b.onclick = () => TripPages.open(page);
    return b;
  }

  // the dock — again whenever the page swaps trips: a visitor who copies the trip they
  // were reading becomes its owner, and the owner's tabs arrive with it
  function buildDock() {
    const row = document.getElementById('action-row');
    const it = document.getElementById('itinerary-btn');
    const recs = document.getElementById('recs-btn');
    const hotels = document.getElementById('hotels-btn');
    const privileged = ctx.privileged;
    // the dock: מסלול · חברים · מלונות · תחבורה · ✨ — in that order, right to left
    const order = [it];
    if (privileged) {
      TripPages.register('friends', {
        title: '👥 חברים',
        sub: 'מי נוסע, ומי חייב למי',
        render: renderFriends,
      });
      TripPages.register('transport', {
        title: '✈️ תחבורה',
        sub: 'טיסות, רכבות ונסיעות, עם הכרטיסים',
        render: renderTransport,
      });
      order.push(tabButton('tt-friends-btn', 'friends', IC.friends, 'חברים'));
      if (hotels && hotels.style.display !== 'none') {
        hotels.classList.add('tab-btn');
        hotels.dataset.page = 'hotels';
        order.push(hotels);
      }
      order.push(tabButton('tt-transport-btn', 'transport', IC.transport, 'תחבורה'));
    }
    order.push(recs);
    // a visitor's dock is the itinerary and the AI — and copying the trip, the one thing
    // a gallery visitor came to do, rides there too instead of behind the gear
    const clone = document.getElementById('clone-btn');
    if (!privileged && clone && clone.style.display !== 'none') { clone.classList.add('tt-tab', 'tt-act'); order.push(clone); }
    for (const b of order.reverse()) if (b) row.prepend(b);
  }

  function turnOn() {
    document.body.classList.add('tt-on');
    buildDock();

    // the trip's actions (name, dates, share, delete…): a quiet "⋯" on the breadcrumb's
    // row, across from it, so it never sits on the title — it is not app settings, so
    // not a gear
    const hero = document.querySelector('.trip-hero-inner');
    if (hero && !document.getElementById('tt-gear')) {
      const g = document.createElement('button');
      g.type = 'button';
      g.id = 'tt-gear';
      g.className = 'tt-gear';
      g.setAttribute('aria-label', 'פעולות לטיול: שיתוף והגדרות');
      g.title = 'שיתוף והגדרות';
      g.innerHTML = IC.more;
      g.onclick = () => openSettings();
      hero.appendChild(g);
    }
    panelizeItinerary();
    // a reload on #friends / #transport lands back on it
    if (['#friends', '#transport'].includes(location.hash)) TripPages.openFromHash();
  }

  // trip.js calls this once the dock is wired (and again when the page swaps trips)
  function init(c) {
    ctx = c;
    if (!active) { active = true; turnOn(); } else { buildDock(); refreshSums(); }
  }

  // the map's count, again — the page places stops after it first drew (trip.js)
  return { init, on: () => active, refresh: () => { if (active) refreshSums(); } };
})();
