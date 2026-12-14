// The trip page as tabs and panels — the trip page for everyone since 2026-11-04 (it was an
// admin-only preview for a day before that).
//
// The trip page is four places a traveller goes to, plus a gear, instead of one long
// scroll with a toolbar of fourteen actions.
//
//   מסלול    the itinerary itself. What used to be loose widgets above and beside it
//            (the pre-flight checklist, the weather, the map) are panels that fold to
//            one summary line, and every day folds the same way under one compact bar.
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
    wallet: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
    share: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></svg>',
    doc: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>',
    bell: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    sun: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    map: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
    globe: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/></svg>',
  };

  // ---------- panel memory ----------
  function panelMem() { try { return JSON.parse(localStorage.getItem(PANELS_KEY) || '{}') || {}; } catch { return {}; } }
  function isOpen(id, dflt) { const m = panelMem(); return id in m ? !!m[id] : dflt; }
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
  function syncTabset(set) {
    const tabs = [...set.querySelectorAll(':scope > .tt-panel')].filter((p) => getComputedStyle(p).display !== 'none');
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
    holder.innerHTML = panelHtml({ ...def, open: isOpen(def.id, def.open !== false) });
    const panel = holder.firstElementChild;
    panel.classList.add('tt-wrap');
    before.parentNode.insertBefore(panel, before);
    panel.querySelector('.tt-body').appendChild(el);
    return panel;
  }

  const click = (id) => document.getElementById(id)?.click();
  const shown = (id) => { const el = document.getElementById(id); return !!el && el.style.display !== 'none'; };
  const money = (n) => TripModals.fmt(n, TripModals.curOf(ctx.state));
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
  const initials = (name) => String(name || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('');

  // ---------- חברים ----------
  function renderFriends(slots) {
    const s = ctx.state;
    const people = s.participants || [];
    // the money: who owes whom first (the point of it), the budget only if someone set one
    const mx = TripModals.computeMoney(s);
    const cap = s.budget ? +s.budget.total || 0 : 0;
    const spent = mx.spent;
    const pct = cap ? Math.min(100, Math.round((spent / cap) * 100)) : 0;
    const tone = cap && spent > cap ? 'over' : cap && spent >= cap * 0.8 ? 'warn' : '';

    const crew = `
      <div class="tt-crew">
        ${people.map((p) => `<span class="tt-person"><span class="tt-ava">${esc(initials(p.name))}</span><span>${esc(p.name)}${p.is_owner ? ' <em>מארגן/ת</em>' : ''}</span></span>`).join('')}
      </div>
      <div class="tt-actions">
        <button type="button" class="btn btn-amber tt-btn" data-click="participants-btn">הזמנת חברים וניהול</button>
      </div>`;

    const xfers = mx.transfers.slice(0, 3);
    const moneyBody = `
      ${!mx.count
        ? `<p class="tt-note">${people.length > 1 ? 'מי ששילם על משהו לכולם מוסיף אותו כאן — ואנחנו מחשבים מי מעביר כמה למי.' : 'כשיהיו עוד אנשים בטיול, מוסיפים כאן הוצאות ומקבלים מי חייב למי.'}</p>`
        : xfers.length
          ? `<div class="tt-xfers">${xfers.map((t) => `<div class="tt-xfer"><span><b>${esc(t.from.split(' ')[0])}</b> ← <b>${esc(t.to.split(' ')[0])}</b></span><b class="tt-xfer-amt">${money(t.amount)}</b></div>`).join('')}
             ${mx.transfers.length > xfers.length ? `<p class="tt-note">ועוד ${mx.transfers.length - xfers.length}…</p>` : ''}</div>`
          : '<p class="tt-note">כולם מאוזנים 🎉 אף אחד לא חייב לאף אחד</p>'}
      ${cap ? `
        <div class="tt-meter ${tone}"><i style="width:${pct}%"></i></div>
        <div class="tt-meter-row"><span>הוצאתם <b>${money(spent)}</b></span><span>מתוך <b>${money(cap)}</b></span></div>` : ''}
      <div class="tt-actions">
        <button type="button" class="btn btn-amber tt-btn" data-click="expense-add-btn">+ הוספת הוצאה</button>
        <button type="button" class="btn btn-ghost tt-btn" data-click="budget-btn">${IC.wallet} ${mx.count ? `כל ההוצאות (${mx.count})` : 'מי חייב למי'}</button>
      </div>`;

    const code = s.trip.share_code;
    const shareBody = `
      <div class="tt-code" dir="ltr">#${esc(code)}</div>
      <div class="tt-actions">
        <button type="button" class="btn btn-amber tt-btn" data-click="wa-share">שליחה בוואטסאפ</button>
        <button type="button" class="btn btn-ghost tt-btn" data-click="copy-link">העתקת קישור</button>
      </div>`;

    slots.body.innerHTML = `<div class="tp-inner tt-page">
      ${panelHtml({ id: 'crew', ic: IC.friends, title: 'מי בטיול', sum: people.length ? `${people.length} ${people.length === 1 ? 'מטייל' : 'מטיילים'} · ${esc(people.map((p) => p.name.split(' ')[0]).join(', '))}` : 'עוד אין משתתפים', body: crew, open: isOpen('crew', true) })}
      ${panelHtml({ id: 'money', ic: IC.wallet, title: 'מי חייב למי', tone, sum: mx.transfers.length ? `${mx.transfers.length} ${mx.transfers.length === 1 ? 'העברה' : 'העברות'} לסגירה${cap ? ` · ${pct}% מהתקציב` : ''}` : mx.count ? `${money(spent)} · כולם מאוזנים${cap ? ` · ${pct}% מהתקציב` : ''}` : 'עוד אין הוצאות', body: moneyBody, open: isOpen('money', true) })}
      ${s.trip.is_draft ? '' : panelHtml({ id: 'share', ic: IC.share, title: 'שיתוף הטיול', sum: `קוד ${esc(code)} · וואטסאפ או קישור`, body: shareBody, open: isOpen('share', false) })}
    </div>`;
    wireBody(slots.body);
  }

  // ---------- תחבורה ----------
  // An empty transport list still gives one way forward: the flights from Israel to the
  // first destination on the trip's dates — searched right here (trip-flights.js), with
  // Google Flights as the way out when that sheet isn't on the page.
  const flightsOn = () => typeof TripFlights !== 'undefined';
  function flightsLink() {
    const t = ctx.state.trip;
    const dests = Array.isArray(t.destinations) ? t.destinations.filter((d) => d && d.name) : [];
    const to = dests[0]?.name || t.destination;
    if (!to) return '';
    if (flightsOn()) return `<div class="tt-actions"><button type="button" class="btn btn-amber tt-btn" data-flights>${IC.transport} חיפוש טיסות ל${esc(to)}</button></div>`;
    const from = t.start_date ? ` on ${String(t.start_date).slice(0, 10)}` : '';
    const q = encodeURIComponent(`flights from TLV to ${to}${from}`);
    return `<div class="tt-actions"><a class="btn btn-amber tt-btn" href="https://www.google.com/travel/flights?q=${q}&hl=iw&curr=ILS" target="_blank" rel="noopener">${IC.transport} חיפוש טיסות ל${esc(to)}</a></div>`;
  }
  let transportSlots = null;
  function renderTransport(slots) {
    transportSlots = slots;
    const s = ctx.state;
    const legs = s.items.filter((it) => it.category === 'נסיעה')
      .sort((a, b) => a.day_number - b.day_number || String(a.time_label || '').localeCompare(String(b.time_label || '')));
    const byDay = new Map();
    for (const it of legs) { if (!byDay.has(it.day_number)) byDay.set(it.day_number, []); byDay.get(it.day_number).push(it); }
    const legsBody = legs.length ? [...byDay].map(([day, its]) => `
        <div class="tt-legday"><span class="tt-legdate">${esc(dayLabel(day))}</span>
          ${its.map((it) => `
            <button type="button" class="tt-leg${isFlight(it) ? ' tt-flight' : ''}" data-item="${it.id}">
              <span class="tt-leg-ic">${TripModals.travelIcon(it)}</span>
              <span class="tt-leg-t"><b>${esc(it.title)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ''}${isFlight(it) ? '<em class="tt-leg-cta">מחירי טיסות ←</em>' : ''}</span>
              <span class="tt-leg-m">${it.time_label ? `<b dir="ltr">${esc(it.time_label)}</b>` : ''}${+it.cost > 0 ? `<small>${money(+it.cost)}</small>` : ''}</span>
            </button>`).join('')}
        </div>`).join('')
      : `<p class="tt-note">אין עדיין טיסות, רכבות או נסיעות במסלול. אפשר לבקש מה-AI להוסיף אותן, או להוסיף תחנה מסוג נסיעה.</p>${flightsLink()}`;
    const flights = legs.filter(isFlight).length;
    const sum = legs.length
      ? [flights ? `${flights} ${flights === 1 ? 'טיסה' : 'טיסות'}` : '', legs.length - flights ? `${legs.length - flights} נסיעות` : ''].filter(Boolean).join(' · ')
      : 'עוד ריק';

    const docsN = +(document.querySelector('#docs-btn .ab-badge')?.textContent || 0) || 0;
    const momentsSum = typeof TripMoments !== 'undefined' ? TripMoments.moreDesc() : '';
    slots.body.innerHTML = `<div class="tp-inner tt-page">
      ${panelHtml({ id: 'legs', ic: IC.transport, title: 'טיסות ונסיעות', sum, body: legsBody, open: isOpen('legs', true) })}
      ${shown('docs-btn') ? panelHtml({ id: 'tickets', ic: IC.doc, title: 'כרטיסים ומסמכים', sum: docsN ? `${docsN} מסמכים שמורים במכשיר` : 'כרטיסי טיסה, דרכון, ביטוח', body: `<p class="tt-note">כרטיסי עלייה למטוס, דרכונים, הזמנות וביטוח — נשמרים במכשיר הזה בלבד.</p><div class="tt-actions"><button type="button" class="btn btn-ghost tt-btn" data-click="docs-btn">${IC.doc} פתיחת המסמכים</button></div>`, open: isOpen('tickets', false) }) : ''}
      ${shown('moments-btn') ? panelHtml({ id: 'moments', ic: IC.bell, title: 'תזכורות', sum: esc(momentsSum), body: `<p class="tt-note">הטלפון מצלצל לפני כל טיסה, רכבת וצ׳ק-אין — והמסמך נפתח בלחיצה.</p><div class="tt-actions"><button type="button" class="btn btn-ghost tt-btn" data-click="moments-btn">${IC.bell} כל התזכורות</button></div>`, open: isOpen('moments', false) }) : ''}
    </div>`;
    wireBody(slots.body);
    // a flight opens its prices; any other leg opens its stop, on the itinerary under this page
    slots.body.querySelectorAll('.tt-leg').forEach((b) => {
      const it = s.items.find((x) => String(x.id) === b.dataset.item);
      b.onclick = () => {
        if (it && isFlight(it) && flightsOn()) { openFlights(it); return; }
        TripPages.close();
        // the itinerary is the day view now: it moves to the stop's day and opens it
        setTimeout(() => TripCalendar.focusItem(b.dataset.item), 320);
      };
    });
    slots.body.querySelector('[data-flights]')?.addEventListener('click', () => openFlights(null));
  }

  const isFlight = (it) => TripModals.travelIcon(it) === '✈️';
  function openFlights(item) {
    TripFlights.open({
      ctx: { state: ctx.state, canEdit: ctx.canEdit, saveItem: ctx.saveItem },
      item,
      onSaved: () => { if (transportSlots && transportSlots.body.isConnected) renderTransport(transportSlots); refreshSums(); },
    });
  }

  function wireBody(root) {
    wirePanels(root);
    root.querySelectorAll('[data-click]').forEach((b) => { b.onclick = () => click(b.dataset.click); });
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
    // the to-do list leads only when the trip is close; on a fresh or far-off trip the
    // first screen belongs to the route itself, and the list waits folded above it
    const start = ctx.state.trip.start_date ? new Date(String(ctx.state.trip.start_date).slice(0, 10) + 'T12:00:00') : null;
    const soon = !!start && (start - Date.now()) < 60 * 864e5;
    // the three of them are one row of tabs (Dec 14, Ofir): a tab opens its content in the
    // box joined under it, the next tab swaps it in, a second tap folds the box away
    let tabset = rail.querySelector(':scope > .tt-tabset');
    if (!tabset) {
      tabset = document.createElement('div');
      tabset.className = 'tt-tabset';
      tabset.innerHTML = '<span class="tt-track" aria-hidden="true"></span><span class="tt-pill" aria-hidden="true"></span>';
      rail.appendChild(tabset);
    }
    const slot = () => tabset.appendChild(document.createElement('i'));
    const cl = document.getElementById('checklist-widget');
    if (cl) wrapExisting(cl, { id: 'checklist', ic: IC.check, title: 'לפני הטיול', sum: typeof TripChecklist !== 'undefined' ? esc(TripChecklist.moreDesc()) : '', open: soon }, slot());
    const wx = document.getElementById('weather-card');
    // a visitor can't set the dates, so an undated trip's "set dates for a forecast" is a dead end for them
    if (wx && !ctx.privileged && !ctx.state.trip.start_date) wx.style.display = 'none';
    else if (wx) wrapExisting(wx, { id: 'weather', ic: IC.sun, title: 'מזג אוויר', sum: '', open: false }, slot());
    const map = document.querySelector('.map-card');
    if (map) wrapExisting(map, { id: 'map', ic: IC.map, title: 'מפה', sum: 'כל התחנות', open: false }, slot());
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
      // a short date and a short route label keep the bar on one line on a phone
      const dd = title.querySelector('.day-date');
      const date = dayDate(day);
      if (dd && date) dd.textContent = date.toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' });
      const route = title.querySelector('.day-route');
      if (route) route.innerHTML = `${TRIPMAKER.routeIcon}<span>ניווט</span>`;
      // the whole bar folds the day — its links and buttons keep their own taps
      title.addEventListener('click', (e) => {
        if (e.target.closest('a, button, .day-cost')) return;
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
      set('weather', weatherWords(wx) || (ctx.state.trip.start_date ? 'תחזית לכל יום' : 'אחרי קביעת תאריכים'));
    }
    // a stop the AI could not pin to one real place ("קפה בפיאצה דל פופולו") stays off the
    // map; say so, or the map's count and the planner's count disagree with no reason given
    const all = ctx.state.items.length;
    const pins = ctx.state.items.filter((it) => it.lat != null).length || all;
    const what = pins === 1 ? 'תחנה אחת' : `${pins} תחנות`;
    set('map', !pins ? 'עוד אין תחנות' : pins < all ? `${pins}/${all} על המפה` : what);
  }

  // ---------- the gear ----------
  function openSettings() {
    const rows = [
      { id: 'publish-toggle', ic: IC.globe, t: 'פרסום בגלריית הטיולים', d: () => (document.getElementById('publish-toggle')?.checked ? 'פורסם — מופיע בעמוד הבית' : 'לא מפורסם'), when: () => document.getElementById('publish-row')?.style.display !== 'none' },
      { id: 'wa-share', t: 'שיתוף בוואטסאפ', d: 'שולחים את המסלול לחברים' },
      { id: 'copy-link', ic: IC.share, t: 'העתקת קישור', d: 'קישור למסלול, להדבקה בכל מקום' },
      { id: 'checklist-btn', ic: IC.check, t: 'צ\'קליסט מלא', d: () => (typeof TripChecklist !== 'undefined' ? TripChecklist.moreDesc() : '') },
      { id: 'print-btn', t: 'PDF / הדפסה', d: 'המסלול המלא כמסמך' },
      { id: 'ics-btn', t: 'ייצוא ליומן', d: 'קובץ ICS — גוגל, אאוטלוק או אפל' },
      { id: 'clone-btn', t: 'שכפול הטיול', d: 'עותק אישי שאפשר לערוך בחופשיות' },
    ].filter((r) => (r.when ? r.when() : shown(r.id)));
    const row = (r) => {
      const svg = r.ic || document.getElementById(r.id)?.querySelector('svg')?.outerHTML || '';
      const d = typeof r.d === 'function' ? r.d() : r.d;
      return `<button type="button" class="more-row" data-for="${r.id}"><span class="mr-ic">${svg}</span>
        <span class="mr-text"><b>${esc(r.t)}</b><small>${esc(d || '')}</small></span><span class="mr-chev" aria-hidden="true">‹</span></button>`;
    };
    TripPages.sheet('tt-settings', {
      title: 'שיתוף והגדרות',
      html: `<div class="more-list">${rows.map(row).join('')}</div>`,
      onOpen: (body) => {
        body.querySelectorAll('.more-row[data-for]').forEach((r) => {
          r.onclick = () => TripPages.closeSheet(() => click(r.dataset.for));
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
        sub: 'כל הטיסות, הרכבות והנסיעות בטיול — עם הכרטיסים והתזכורות',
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
      g.onclick = openSettings;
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
