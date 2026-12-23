// Trip pages + the bottom dock.
//
// On a phone the dock is a tab bar: מסלול / המלצות / מסמכים / תקציב, the draft "שמירה"
// pill while there is one, and "עוד" for everything else. Every tab but the itinerary
// opens a full-screen page over the trip; the dock stays on top of the page, so moving
// between pages is one tap and "מסלול" brings the itinerary back. The tabs share one
// history entry — the phone's back gesture closes whichever is open. A page that isn't a
// tab (reminders, the checklist, who owes whom) is laid over the one it was opened from,
// with an entry of its own: back returns there, where it was scrolled to.
// On desktop the same buttons sit in the sticky toolbar and the pages open full-screen
// with their own back button.
const TripPages = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const pages = {}; // name → { title, sub, render(slots), onClose(), el }
  let current = null;

  const ICON = {
    back: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  };

  // A page can be registered again with a fresh definition: the trip page can swap
  // itself over to another trip without a navigation (a gallery visitor copying the
  // trip they are reading), and every page's context goes with it. The element stays —
  // dropping it would blank the screen under whoever is standing on that page — and
  // `dirty` tells the next show() to paint it from the new definition rather than
  // trust what the old one left behind.
  // A page's title is its name, not a sticker: an emoji at its start is dropped here, once
  // for every page (19.12: no emoji as decoration in the interface).
  const plainTitle = (t) => String(t || '').replace(/^\s*(?:\p{Extended_Pictographic}\uFE0F?\s*)+/u, '');
  //
  // `el`: a page that brings its own element instead of the head-and-body one built below
  // (the map). `under`: the dock place it belongs to when it has no tab of its own — the map
  // is a view of the itinerary (''), so "מסלול" stays lit over it, and whatever is opened
  // from it comes back to it.
  function register(name, def) {
    def = { ...def, title: plainTitle(def.title) };
    const prev = pages[name];
    pages[name] = { ...def, el: def.el || (prev ? prev.el : null), dirty: !!(prev && prev.el) };
    if (prev && prev.el && !def.el) {
      prev.el.querySelector('.tp-title').innerHTML = def.title;
      const sub = prev.el.querySelector('.tp-sub');
      if (sub) sub.innerHTML = def.sub || '';
    }
  }

  function ensure(name) {
    const p = pages[name];
    if (p.el) return p.el;
    const el = document.createElement('section');
    el.id = `page-${name}`;
    el.className = `trip-page page-${name}`;
    el.hidden = true;
    el.setAttribute('aria-label', p.title.replace(/<[^>]+>/g, ''));
    el.innerHTML = `
      <div class="tp-head">
        <button type="button" class="bp-back tp-back" aria-label="חזרה">${ICON.back}<span>חזרה</span></button>
        <div class="tp-titles">
          <h2 class="tp-title">${p.title}</h2>
          ${p.sub ? `<p class="tp-sub">${p.sub}</p>` : ''}
        </div>
        <div class="tp-tools"></div>
      </div>
      <div class="tp-body"></div>
      <div class="tp-foot"></div>`;
    document.body.appendChild(el);
    // a page with an inner level (nearby's food list) steps back to its own top first
    el.querySelector('.tp-back').onclick = () => { if (!(pages[name].back && pages[name].back())) close(); };
    p.el = el;
    return el;
  }

  function setActive(name) {
    document.querySelectorAll('.action-bar .tab-btn[data-page]').forEach((b) => {
      const on = (b.dataset.page || '') === (name || '');
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  // paint a page (no history) — open() and popstate both land here
  function show(name) {
    if (!pages[name]) return;
    settle();
    for (const n in pages) if (pages[n].el && n !== name) pages[n].el.hidden = true;
    const el = ensure(name);
    const fresh = current !== name || pages[name].dirty;
    if (current && current !== name) pages[current].onClose?.();
    el.hidden = false;
    current = name;
    document.body.classList.add('page-open');
    setActive(pages[name].under ?? name);
    if (fresh) {
      pages[name].dirty = false;
      pages[name].render({
        page: el,
        body: el.querySelector('.tp-body'),
        foot: el.querySelector('.tp-foot'),
        tools: el.querySelector('.tp-tools'),
      });
    }
  }

  function hide() {
    if (!current) return;
    settle();
    pages[current].el.hidden = true;
    pages[current].onClose?.();
    current = null;
    document.body.classList.remove('page-open');
    setActive(null);
    // the chat that veiled the dock is gone: whether it settled the basics or the
    // traveller just left, the dock is on screen from here on
    if (!dockShown) revealDock();
    else if (sparkOwed) { sparkOwed = false; sparkle(dockEl()); }
  }

  // the budget page (trip-modals.js) is a sibling of ours with its own hash and
  // listener; it takes over the screen the same way a tab does, and leaves it the same way
  const budgetOpen = () => document.body.classList.contains('budget-open');

  // the tab on screen right now: an open page, the budget, or the itinerary ('')
  const here = () => current || (budgetOpen() ? 'budget' : '');

  // `still`: no slide — a page landed on from the address bar has no tab it came from
  // The screens whose code arrives after the itinerary (TripLate, trip.html): a tap on
  // one in the moment before it has arrived waits for it and then opens — never a page
  // drawn by code that isn't there yet, and never a tap that does nothing.
  const LATE = new Set(['plan', 'recs', 'docs', 'moments', 'nearby']);
  const lateWait = (name) => !!(window.TripLate && !TripLate.done && LATE.has(name));

  // the pages under the open one, itinerary side first — empty for a tab, or for a page
  // opened straight from the itinerary. It rides in the history entry, so it survives
  // back, forward and a sheet opened on top.
  const trail = () => (history.state && history.state.tripmakerOver) || [];
  const isTab = (name) => name === '' || dockOrder().includes(name);
  // what opening `name` from here does to the history: 'push' a clean entry over the
  // itinerary, 'stack' one over the open page, or 'swap' the open one (tab to tab)
  // a view of the itinerary (the map) is a place to come back to, not a tab to leave: even
  // a tab opened from it is laid over it
  const entryFor = (name) => (!here() ? 'push' : isTab(name) && pages[here()]?.under == null ? 'swap' : 'stack');

  // `top`: open it at its top — whoever opens it is about to point at something on it
  function open(name, { still = false, top = false } = {}) {
    if (lateWait(name)) { TripLate.start().then(() => open(name, { still, top })); return; }
    if (!pages[name]) return;
    if (current === name) { toTop(name); return; } // the tab you are on: back to its top
    const under = trail();
    const how = entryFor(name);
    if (how === 'stack' && under[under.length - 1] === name) { history.back(); return; } // it is the page right under
    const leaveBudget = () => { if (budgetOpen() && typeof TripModals !== 'undefined') TripModals.closeBudget(); };
    // a tab tapped from a page laid over another: the pile is stepped out of first, so
    // back from the tab goes to the itinerary and not into what was left behind
    if (how === 'swap' && under.length) {
      unwind(under.length, () => move(here(), name, () => {
        leaveBudget();
        history.replaceState({ tripmakerPage: name }, '', `#${name}`);
        show(name);
      }));
      return;
    }
    const go = () => {
      const state = { tripmakerPage: name };
      if (how === 'stack') {
        history.pushState({ ...state, tripmakerOver: [...under, here()] }, '', `#${name}`);
        leaveBudget();
      } else if (how === 'swap') {
        leaveBudget();
        history.replaceState(state, '', `#${name}`);
      } else {
        // a reload that kept the hash is normalized first: one clean entry per open
        if (location.hash === `#${name}`) history.replaceState(null, '', location.pathname + location.search);
        history.pushState(state, '', `#${name}`);
      }
      show(name);
    };
    if (still) go(); else move(here(), name, go, { fresh: top || how === 'stack' || !isTab(name) });
    depth = trail().length;
  }

  let landing = null; // what to do once a step out of the pile has landed
  function unwind(n, then) { landing = then; history.go(-n); }

  function close() {
    if (!current) return;
    if (history.state && history.state.tripmakerPage === current) history.back();
    else hide();
  }

  // The phone's own back swipe has already carried the page across under the finger
  // (hasUAVisualTransition): sliding it again would play the move twice. Everything that
  // moves on this popstate, the budget too, only lands.
  let carried = false;
  let depth = 0;    // how deep the last entry was, to tell back from forward
  let stepping = 0; // +1 forward, -1 back, while a popstate is handled
  window.addEventListener('popstate', (e) => {
    carried = !!e.hasUAVisualTransition;
    const now = trail().length;
    stepping = now > depth ? 1 : -1;
    depth = now;
    setTimeout(() => { carried = false; stepping = 0; }, 0);
  }, true);

  window.addEventListener('popstate', () => {
    if (landing) {
      if (trail().length) return; // a closed window's spent entry was on top (overlay-back.js steps over it)
      const then = landing; landing = null; then(); return;
    }
    const name = location.hash.slice(1);
    if (lateWait(name)) { TripLate.start().then(() => { if (location.hash.slice(1) === name && pages[name]) move(here(), name, () => show(name)); }); return; }
    if (pages[name]) { move(here(), name, () => show(name)); return; }
    // the budget page stacks on top of ours with its own hash and its own listener —
    // a page underneath stays put until the hash comes back to us or goes away entirely
    if (/^#budget/.test(location.hash)) return;
    if (current) move(current, '', hide);
  });

  // a /trip/CODE#recs link (or a reload mid-page) lands straight on that page
  function openFromHash() {
    const name = location.hash.slice(1);
    if (pages[name]) open(name, { still: true });
  }

  // ---- dock ----

  function initDock({ onItinerary } = {}) {
    document.querySelectorAll('.action-bar .tab-btn[data-page]').forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.page;
        if (!name) {
          if (!here()) { onItinerary?.(); return; }
          // however many pages are piled up, the itinerary is under all of them
          if (trail().length) history.go(-trail().length - 1);
          else if (current) close();
          else history.back(); // the budget holds the top history entry
          return;
        }
        open(name);
      };
    });
    document.getElementById('more-btn')?.addEventListener('click', () => openMore());
  }

  // ---- the dock's arrival ----
  //
  // A trip created with the AI opens on the planning chat (the wizard sends it straight
  // to #plan) with the dock veiled: at that moment the itinerary is empty and there is
  // nothing to recommend, so a tab bar is five ways out of a conversation that hasn't
  // started. The dock arrives when the chat settles the basics — a spark runs the bar's
  // length, left to right, and leaves the tabs behind it — and once it has arrived it
  // never hides again, on any page.
  //
  // The spark is only worth playing where it can be seen: on a phone the dock floats
  // OVER an open page, on desktop the page covers the toolbar entirely. So a reveal that
  // lands behind a page keeps the spark owed, and spends it when the page closes.

  let dockShown = true;
  let sparkOwed = false;
  const dockEl = () => document.getElementById('action-bar');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function veilDock() {
    const el = dockEl();
    if (!el || !dockShown) return;
    dockShown = false;
    el.classList.add('dock-veiled');
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.add('dock-veiled');
  }

  function sparkle(el) {
    if (!el) return;
    const s = document.createElement('span');
    s.className = 'dock-spark';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<i class="ds-core"></i><i class="ds-tw"></i><i class="ds-tw"></i><i class="ds-tw"></i>';
    // the run is the bar's own width, handed to a transform — the spark crosses the
    // dock without the dock (or the page under it) being laid out again
    s.style.setProperty('--run', el.offsetWidth + 'px');
    el.classList.add('dock-arriving');
    el.appendChild(s);
    setTimeout(() => { el.classList.remove('dock-arriving'); s.remove(); }, 1400);
  }

  function revealDock({ spark = false } = {}) {
    const el = dockEl();
    if (!el || dockShown) return;
    dockShown = true;
    el.classList.remove('dock-veiled');
    el.removeAttribute('aria-hidden');
    document.body.classList.remove('dock-veiled');
    if (!spark || reduced()) return;
    // phones only: elsewhere the open page is on top of the dock, so the spark waits
    if (current && !matchMedia('(max-width: 640px)').matches) { sparkOwed = true; return; }
    sparkle(el);
  }

  // ---- moving between neighbouring tabs ----
  //
  // On a phone the dock's tabs are places side by side — מסלול, then the chat, then
  // מסמכים, then תקציב, further along to the left (RTL) — so going from one to the next
  // slides, the way the row reads: the page of the tab further along travels the full
  // width on top, and the one nearer the itinerary eases a third of the way under it,
  // both in the same direction. Forward, toward the left tabs, the pages move right;
  // back, they move left. The itinerary is the first place and has no page of its own,
  // so its own parts (header, hero, the days, footer) make that layer and move together —
  // coming back to it is the itinerary easing in, not a page vanishing off a still one.
  // The bars that float over it (the ask bar, the invite banner) can't ride along: they
  // sit above every page, so they'd cross the page still on its way out. They wait for
  // it to clear and fade in.
  //
  // A page that isn't one of the tabs the dock is showing goes further in: it comes over
  // the one it was opened from the way the next tab would, and back takes it off again.
  // Desktop keeps the plain rise every page has — the open page covers the toolbar there,
  // so there is no row of tabs to read the motion against.
  //
  // Transforms only, on the two fixed layers: nothing behind them is laid out again.

  const SLIDE = { duration: 340, easing: 'cubic-bezier(.22, .9, .3, 1)', fill: 'both' };
  const slides = new Set();
  let moving = false;

  // the itinerary's layer: whatever of it is on screen
  const homeLayer = () => [...document.querySelectorAll('body > .site-header, body > .trip-hero, #trip-layout, body > .site-footer')]
    .filter((el) => getComputedStyle(el).display !== 'none');
  const homeFloats = () => [...document.querySelectorAll('#ai-ask-cta, .join-banner')]
    .filter((el) => getComputedStyle(el).display !== 'none');

  const pageEl = (name) => (name === 'budget' ? document.getElementById('budget-page') : pages[name]?.el) || null;

  // the dock's places in order, as laid out at this moment — what is folded away isn't one
  function dockOrder() {
    return [...document.querySelectorAll('#action-row > .action-btn')]
      .filter((b) => getComputedStyle(b).display !== 'none')
      .map((b) => (b.id === 'budget-btn' ? 'budget' : b.dataset.page))
      .filter((n) => n !== undefined);
  }

  // +1 toward the tabs further along, -1 back toward the itinerary, 0 for no slide
  function direction(from, to) {
    if (from === to || reduced() || !matchMedia('(max-width: 640px)').matches) return 0;
    if (typeof Element.prototype.getAnimations !== 'function') return 0; // too old a browser to slide
    const order = dockOrder();
    // the map stands just past the itinerary it is a view of, before the next tab
    const at = (n) => { const u = pages[n]?.under; return u != null ? order.indexOf(u) + 0.5 : order.indexOf(n); };
    const i = at(from), j = at(to);
    if (i >= 0 && j >= 0) return Math.sign(j - i);
    if (i < 0 && j < 0) return stepping || 1; // one inner page over another
    return j < 0 ? 1 : -1; // further in, or back out
  }

  // ---- where each page was ----
  //
  // A page is drawn again every time it opens, so its place is kept here: a tab returned
  // to, or a page uncovered by back, is where it was left. A chat opens on its last
  // message and places itself.
  const tops = {};
  const scrollerOf = (name) => {
    const el = name && pageEl(name);
    return el && !el.classList.contains('page-chat') ? el.querySelector('.tp-body') : null;
  };
  function toTop(name) {
    scrollerOf(name)?.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function putBack(name) {
    const b = scrollerOf(name);
    const want = tops[name] || 0;
    if (!b) return;
    b.scrollTop = want;
    if (want - b.scrollTop < 2 || typeof ResizeObserver !== 'function') return;
    // part of the page is still on its way: the place is taken as soon as there is room
    // for it, unless a finger has moved it meanwhile
    const ro = new ResizeObserver(() => {
      b.scrollTop = want;
      if (want - b.scrollTop < 2) stop();
    });
    const HANDS = ['pointerdown', 'wheel', 'keydown'];
    const stop = () => { ro.disconnect(); HANDS.forEach((k) => b.removeEventListener(k, stop)); clearTimeout(t); };
    const t = setTimeout(stop, 2500);
    HANDS.forEach((k) => b.addEventListener(k, stop, { passive: true }));
    for (const c of b.children) ro.observe(c);
  }

  // a slide still running ends where it was going before anything else moves — a quick
  // second tap starts from settled pages, never from two half-way layers
  function settle() { for (const s of [...slides]) s.end(); }

  // `apply` flips the pages exactly as it always did; the slide is laid over the result.
  // The budget page (trip-modals.js) moves through here too, and a move made from inside
  // another one (the budget closing as a tab opens) is part of that one.
  // `fresh`: a page opened anew starts at its top, whatever it was scrolled to last time.
  function move(from, to, apply, { fresh = false } = {}) {
    if (moving) { apply(); return; }
    settle();
    const dir = carried ? 0 : direction(from, to);
    const out = pageEl(from);
    const was = scrollerOf(from);
    if (was) tops[from] = was.scrollTop;
    if (fresh) tops[to] = 0;
    moving = true;
    try { apply(); } finally { moving = false; }
    if (to && to !== from) putBack(to);
    if (dir) slide(out, pageEl(to), dir);
    else if (carried) dropRise(pageEl(to));
  }
  // the plain rise is for pages that arrive from nowhere — cancelled, it stays off until
  // the page is next hidden and shown again
  const dropRise = (el) => el?.getAnimations?.().forEach((a) => { if (a.animationName === 'tpPageIn') a.cancel(); });

  function slide(out, inn, dir) {
    if (out === inn || !(out || inn)) return;
    const top = dir > 0 ? inn : out;
    const under = dir > 0 ? out : inn;
    // the page that left is hidden already; it stays on screen for the slide, untouchable
    if (out) { out.hidden = false; out.classList.add('tp-leaving'); }
    const layers = [out, inn].filter(Boolean);
    layers.forEach((el) => {
      el.classList.add('tp-sliding');
      dropRise(el);
    });
    const anims = [];
    if (top) {
      const z = (el) => parseInt(getComputedStyle(el).zIndex, 10) || 0;
      if (under) top.style.zIndex = String(Math.max(z(top), z(under) + 1));
      top.classList.add('tp-top');
      const off = 'translateX(-100%)';
      anims.push(top.animate(dir > 0 ? [{ transform: off }, { transform: 'none' }] : [{ transform: 'none' }, { transform: off }], SLIDE));
    }
    // no page under the top one is the itinerary: its parts move as one layer
    const underEls = under ? [under] : homeLayer();
    // in pixels, not percent: a percent is of each part's own width, and the parts would drift apart
    const off = `translateX(${Math.round(innerWidth * 0.3)}px)`;
    underEls.forEach((el) => anims.push(el.animate(dir > 0 ? [{ transform: 'none' }, { transform: off }] : [{ transform: off }, { transform: 'none' }], SLIDE)));
    if (!under && dir < 0) {
      homeFloats().forEach((el) => anims.push(el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], SLIDE)));
    }
    const s = {
      end() {
        if (!slides.delete(s)) return;
        anims.forEach((a) => a.cancel());
        layers.forEach((el) => { el.classList.remove('tp-sliding', 'tp-top'); el.style.zIndex = ''; });
        if (out) { out.classList.remove('tp-leaving'); out.hidden = true; }
      },
    };
    slides.add(s);
    anims[0].onfinish = () => s.end();
  }

  // a small count on a tab's icon (documents saved, …); 0 removes it
  function badge(name, n) {
    const btn = document.getElementById(`${name}-btn`);
    if (!btn) return;
    let b = btn.querySelector('.ab-badge');
    if (!n) { b?.remove(); return; }
    if (!b) {
      b = document.createElement('span');
      b.className = 'ab-badge';
      btn.querySelector('.ab-ic').appendChild(b);
    }
    b.textContent = n > 99 ? '99+' : String(n);
  }

  // ---- toast ----

  let toastTimer = null;
  function toast(msg, kind, ms = 2600) {
    let el = document.getElementById('tm-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tm-toast';
      el.className = 'tm-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.toggle('ok', kind === 'ok');
    el.classList.add('in');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('in'), ms);
  }

  // ---- sheets: a bottom sheet on phones, a centered card on desktop ----
  //
  // One at a time, one history entry each, so back closes the sheet and never the
  // page underneath it. The page's own state rides along in the entry.

  let openSheet = null;

  function sheet(id, { title, sub, html, onOpen, cls } = {}) {
    let wrap = document.getElementById(id);
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = id;
      wrap.className = 'tp-sheet';
      wrap.innerHTML = `
        <div class="tp-sheet-card glass" role="dialog" aria-modal="true">
          <div class="tp-sheet-grip" aria-hidden="true"></div>
          <button type="button" class="tp-sheet-close" aria-label="סגירה">✕</button>
          <div class="tp-sheet-head"><h3 class="tp-sheet-title"></h3><p class="tp-sheet-sub"></p></div>
          <div class="tp-sheet-body"></div>
        </div>`;
      document.body.appendChild(wrap);
      wrap.querySelector('.tp-sheet-close').onclick = () => closeSheet();
      wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
    }
    const card = wrap.querySelector('.tp-sheet-card');
    card.className = `tp-sheet-card glass${cls ? ' ' + cls : ''}`;
    wrap.querySelector('.tp-sheet-title').innerHTML = title || '';
    const subEl = wrap.querySelector('.tp-sheet-sub');
    subEl.innerHTML = sub || '';
    subEl.hidden = !sub;
    const body = wrap.querySelector('.tp-sheet-body');
    body.innerHTML = html || '';
    if (openSheet && openSheet !== wrap) openSheet.classList.remove('open');
    if (!wrap.classList.contains('open')) {
      wrap.classList.add('open');
      const state = { ...(history.state || {}), tripmakerSheet: id };
      if (openSheet) history.replaceState(state, '', location.href);
      else history.pushState(state, '', location.href);
    }
    openSheet = wrap;
    card.scrollTop = 0;
    onOpen?.(body, wrap);
    return wrap;
  }

  function hideSheet() {
    if (!openSheet) return;
    openSheet.classList.remove('open');
    openSheet = null;
  }

  // `then` runs once the sheet is really gone — after the history entry it holds has
  // been popped, so whatever `then` opens next can push its own entry safely
  function closeSheet(then) {
    const w = openSheet;
    if (!w) { then?.(); return; }
    if (history.state && history.state.tripmakerSheet === w.id) {
      if (then) window.addEventListener('popstate', () => setTimeout(then, 0), { once: true });
      history.back();
    } else {
      hideSheet();
      then?.();
    }
  }

  window.addEventListener('popstate', () => {
    if (openSheet && !(history.state && history.state.tripmakerSheet === openSheet.id)) hideSheet();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openSheet) closeSheet();
  });

  // ---- "עוד": the secondary actions, one tap away on a phone ----
  //
  // The rows mirror the toolbar buttons that are hidden on phones — each row clicks
  // its button, so every action keeps the exact wiring (and visibility rules) trip.js
  // gives it. A row only shows while its button is offered *and* the dock isn't already
  // showing it: the budget tab, say, sits in the dock until the draft's save pill needs
  // the room, and then it lives here instead.
  //
  // Twelve rows in one column read as a junk drawer. The ones travellers actually reach
  // for from here (by the clicks on this sheet: hotels, participants, who owes whom,
  // and the budget when it's folded) stand on their own at the top, in that order; the
  // rest wait one tap deeper, in a category row that opens in place — the trip's tools,
  // and taking it elsewhere. A category with a single offered action shows that action
  // itself rather than a folder of one, and an empty one doesn't show at all.

  const MORE_GROUPS = [
    { id: 'trip', title: 'עוד בטיול',
      ic: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36z"/></svg>' },
    { id: 'share', title: 'שיתוף וייצוא',
      ic: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></svg>' },
  ];

  const MORE_ACTIONS = [
    { id: 'hotels-btn', group: 'top', title: 'מלונות', desc: 'איפה ישנים — לילות, הזמנות ומחירים' },
    { id: 'participants-btn', group: 'top', title: () => document.getElementById('participants-label')?.textContent || 'משתתפים', desc: 'מי מתכנן איתכם, וקישור ההזמנה' },
    { id: 'settle-btn', group: 'top', title: 'מי חייב למי',
      desc: 'מי שילם על מה, ומי מעביר כמה למי' },
    { id: 'budget-btn', group: 'top', title: 'הוצאות', cls: (el) => (el.classList.contains('over') ? 'over' : el.classList.contains('warn') ? 'warn' : ''),
      desc: () => { const l = document.getElementById('budget-label')?.textContent; return l && /%$/.test(l) ? `${l} מהתקציב כבר הוצא` : 'ההוצאות המשותפות, ותקציב אם רוצים'; } },
    // first, always: what still has to happen before the flight (trip-checklist.js
    // keeps the line under it current — done/total, and how many are on fire)
    { id: 'checklist-btn', group: 'trip', title: 'צ\'קליסט לטיול',
      desc: () => (typeof TripChecklist !== 'undefined' ? TripChecklist.moreDesc() : 'eSIM, ביטוח, אישורים, הזמנות מראש ואריזה') },
    { id: 'moments-btn', group: 'trip', title: 'תזכורות',
      desc: () => (typeof TripMoments !== 'undefined' ? TripMoments.moreDesc() : 'לפני טיסה, רכבת וצ׳ק-אין') },
    { id: 'map-open-btn', group: 'trip', title: 'מפת הטיול', desc: 'כל התחנות על מפה במסך מלא — יום אחרי יום, או כל הטיול יחד' },
    { id: 'wa-share', group: 'share', title: 'שיתוף בוואטסאפ', desc: 'שולחים את המסלול לחברים' },
    { id: 'copy-link', group: 'share', title: 'העתקת קישור', desc: 'קישור למסלול, להדבקה בכל מקום' },
    { id: 'copy-days', group: 'share', title: 'העתקת המסלול כטקסט', desc: 'שורה לכל יום, להדבקה בפתקים או בהודעה' },
    { id: 'ics-btn', group: 'share', title: 'ייצוא ליומן', desc: 'קובץ ICS — גוגל קלנדר, אאוטלוק או יומן אפל' },
    { id: 'print-btn', group: 'share', title: 'PDF / הדפסה', desc: 'המסלול המלא כמסמך' },
    { id: 'clone-btn', group: 'share', title: 'שכפול הטיול', desc: 'עותק אישי שאפשר לערוך בחופשיות' },
  ];

  function isOffered(el) {
    if (!el || el.style.display === 'none') return false;
    return !el.closest('[style*="display: none"], [style*="display:none"], [hidden]');
  }
  // offered, but folded away by the dock's CSS rather than shown as a tab
  function isFolded(el) {
    return isOffered(el) && getComputedStyle(el).display === 'none';
  }

  function moreRow(a) {
    const src = document.getElementById(a.id);
    const svg = src.querySelector('svg')?.cloneNode(true);
    if (svg) svg.setAttribute('class', 'ic');
    const t = typeof a.title === 'function' ? a.title() : a.title;
    const d = typeof a.desc === 'function' ? a.desc() : a.desc;
    const extra = [src.classList.contains('liked') ? 'liked' : '', a.cls ? a.cls(src) : ''].filter(Boolean).map((c) => ' ' + c).join('');
    return `
      <button type="button" class="more-row${extra}" data-for="${a.id}">
        <span class="mr-ic">${svg ? svg.outerHTML : ''}</span>
        <span class="mr-text"><b>${esc(t)}</b><small>${esc(d)}</small></span>
        <span class="mr-chev" aria-hidden="true">‹</span>
      </button>`;
  }

  const actionTitle = (a) => (typeof a.title === 'function' ? a.title() : a.title);

  // `cat` null is the top level; a category id opens that category inside the same
  // sheet — no history entry of its own, so back (or ✕) still closes the whole sheet
  function openMore(cat = null) {
    const rows = MORE_ACTIONS.filter((a) => isFolded(document.getElementById(a.id)));
    const group = cat && MORE_GROUPS.find((g) => g.id === cat);
    let html;
    if (group) {
      html = `
        <button type="button" class="more-back" data-back>› כל הפעולות</button>
        <div class="more-list">${rows.filter((a) => a.group === cat).map(moreRow).join('')}</div>`;
    } else {
      const top = rows.filter((a) => a.group === 'top').map(moreRow);
      const cats = MORE_GROUPS.map((g) => {
        const mine = rows.filter((a) => a.group === g.id);
        if (!mine.length) return '';
        if (mine.length === 1) return moreRow(mine[0]);
        return `
          <button type="button" class="more-row more-cat" data-cat="${g.id}">
            <span class="mr-ic">${g.ic}</span>
            <span class="mr-text"><b>${esc(g.title)}</b><small>${esc(mine.map(actionTitle).join(' · '))}</small></span>
            <span class="mr-count">${mine.length}</span>
            <span class="mr-chev" aria-hidden="true">‹</span>
          </button>`;
      }).filter(Boolean);
      html = `<div class="more-list">${top.join('')}</div>`
        + (cats.length ? `<div class="more-list more-cats">${cats.join('')}</div>` : '');
    }
    sheet('more-sheet', {
      title: group ? esc(group.title) : 'עוד פעולות',
      html,
      onOpen: (body) => {
        body.querySelectorAll('.more-row[data-for]').forEach((r) => {
          r.onclick = () => closeSheet(() => document.getElementById(r.dataset.for)?.click());
        });
        body.querySelectorAll('.more-row[data-cat]').forEach((r) => {
          r.onclick = () => openMore(r.dataset.cat);
        });
        body.querySelector('[data-back]')?.addEventListener('click', () => openMore(null));
      },
    });
  }

  // hide the open page without touching history — for a sibling page taking its place
  const dismiss = () => hide();

  // a sibling page taking the open one's place AND its history entry — saving a draft
  // turns the planning chat into the recommendations chat under the same tab, and
  // back should still close the tab, not reopen the page that no longer applies
  function replace(name) {
    if (!pages[name]) return;
    history.replaceState({ tripmakerPage: name, tripmakerOver: trail() }, '', `#${name}`);
    show(name);
  }

  // The phone's camera, straight from a button: a file input with capture="environment"
  // opens the back camera instead of the gallery (Android, iOS). It is offered only on a
  // touch screen — on a laptop the same input is just a second file picker. Every shot
  // gets a name of its own: iOS calls each one "image.jpg", and three chips with the same
  // name in the chat (or three "image.jpg" in מסמכים) tell the traveller nothing.
  const canSnap = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function snap(onFile) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.setAttribute('capture', 'environment');
    input.hidden = true;
    input.onchange = () => {
      const f = input.files && input.files[0];
      input.remove();
      if (!f) return;
      const d = new Date();
      const two = (n) => String(n).padStart(2, '0');
      const ext = (f.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
      const name = `צילום ${two(d.getDate())}.${two(d.getMonth() + 1)} ${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}.${ext}`;
      let named = f;
      try { named = new File([f], name, { type: f.type || 'image/jpeg', lastModified: f.lastModified }); } catch { /* old WebView: keep its own name */ }
      onFile(named);
    };
    document.body.appendChild(input);
    input.click();
  }

  // ---- an hour, everywhere the same ----
  // "09:00" whatever the phone draws in its own time box (Safari can add seconds or AM/PM, and
  // an empty one is a blank sliver): the hour is written by us, and the phone's picker lies
  // invisible over it and takes the tap (css .tm-time). A mouse gets the browser's own box.
  const hm = (v) => { const m = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(String(v || '').trim()); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : ''; };
  const timeHtml = (value, attrs = '') => `<span class="tm-time${hm(value) ? '' : ' is-empty'}"><b aria-hidden="true">${hm(value) || '--:--'}</b><input type="time" step="60" value="${hm(value)}" autocomplete="off" ${attrs}></span>`;
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => {
    const box = e.target.closest?.('.tm-time');
    if (!box) return;
    const v = hm(e.target.value);
    box.querySelector('b').textContent = v || '--:--';
    box.classList.toggle('is-empty', !v);
  }));

  return {
    hm, timeHtml,
    register, open, close, dismiss, replace, move, trail, entryFor, activate: setActive, current: () => current,
    openFromHash, initDock, badge, toast, sheet, closeSheet, veilDock, revealDock, canSnap, snap,
  };
})();
