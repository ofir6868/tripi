// Trip page: loads a trip by its 6-digit share code from the URL (/trip/123456).
(() => {
  // not a const: the page can be handed a different trip without a navigation — a
  // gallery visitor copying the trip they are reading stays on this document, and
  // loadTripInPlace() builds it again around the copy's code.
  let code = location.pathname.split('/').pop();

  // The address bar is the one thing a back gesture keeps, so once the page has
  // swapped trips it can name a trip that is no longer on screen. The URL wins:
  // stepping out of the copy's entry is a request for the trip that entry named,
  // and the browser goes and gets it for real.
  window.addEventListener('popstate', () => {
    const inUrl = decodeURIComponent(location.pathname.split('/').pop() || '');
    if (inUrl && inUrl !== code) location.reload();
  });

  const heDate = (d) => d ? new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' }) : null;

  // the hero's "אהבתי" chip — outline while it is someone else's count, filled once
  // this browser has added to it
  const HEART_ICON = '<svg class="ic ic-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.51 4.04 3 5.5l7 7Z"/></svg>';

  // the description reads as the trip's subtitle: two lines on a phone, three on a
  // wide screen. When it runs longer, it is cut at a word so that "… הצג עוד" ends the
  // last line itself, instead of taking a row of its own under the text. The whole
  // text stays in the page for print and for screen readers (.td-full).
  function setupDescToggle() {
    const box = document.getElementById('trip-desc-text');
    if (!box) return;
    const full = box.dataset.full || box.textContent;
    box.dataset.full = full;
    const esc = TRIPMAKER.esc;
    let open = false;
    const lines = () => (window.matchMedia('(max-width: 640px)').matches ? 2 : 3);
    const draw = () => {
      box.innerHTML = '';
      const lh = parseFloat(getComputedStyle(box).lineHeight) || 22;
      const max = lh * lines() + 2;
      box.textContent = full;
      if (box.scrollHeight <= max) return; // fits: no toggle at all
      if (open) {
        box.innerHTML = `${esc(full)} <button type="button" class="trip-desc-toggle">${document.documentElement.lang === 'en' ? 'Show less' : 'הצג פחות'}</button>`;
      } else {
        const shown = document.createElement('span');
        shown.setAttribute('aria-hidden', 'true');
        shown.className = 'td-cut';
        const btn = `<button type="button" class="trip-desc-toggle" aria-expanded="false">${document.documentElement.lang === 'en' ? 'Show more' : 'הצג עוד'}</button>`;
        // the longest word-boundary cut whose "… הצג עוד" still fits the lines
        let lo = 0, hi = full.length;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          box.innerHTML = `<span>${esc(full.slice(0, mid).trimEnd())}…</span> ${btn}`;
          if (box.scrollHeight <= max) lo = mid; else hi = mid - 1;
        }
        let cut = full.slice(0, lo);
        const sp = cut.lastIndexOf(' ');
        if (sp > lo * 0.6) cut = cut.slice(0, sp);
        cut = cut.replace(/[\s,.;:–—-]+$/, '');
        shown.textContent = `${cut}…`;
        box.innerHTML = `<span class="td-full">${esc(full)}</span>`;
        box.prepend(shown);
        box.insertAdjacentHTML('beforeend', ` ${btn}`);
      }
      box.querySelector('.trip-desc-toggle').onclick = () => { open = !open; draw(); };
    };
    draw();
    if (!box.dataset.wired) {
      box.dataset.wired = '1';
      let w = window.innerWidth;
      window.addEventListener('resize', () => {
        if (window.innerWidth === w) return; // a phone's toolbar hiding is not a new width
        w = window.innerWidth;
        if (document.getElementById('trip-desc-text') === box) draw();
      });
    }
  }

  // edit rights: trip participants (owner included). A ?join=TOKEN invite link makes
  // a visitor a participant-in-waiting — the token is stashed per-trip so it survives
  // the register/login round trip, and is redeemed the moment there's a logged-in user.
  const savedInvites = JSON.parse(localStorage.getItem('tripmaker_invites') || '{}');
  const urlToken = new URLSearchParams(location.search).get('join');
  if (urlToken) {
    savedInvites[code] = urlToken;
    localStorage.setItem('tripmaker_invites', JSON.stringify(savedInvites));
    history.replaceState(null, '', location.pathname); // the token shouldn't linger in the address bar
  }
  let inviteToken = savedInvites[code] || null;

  // the free days' picks start loading here, next to the trip itself — not after the
  // itinerary has painted. It runs beside the trip's own request, so a day whose picks
  // are already made usually draws them on the first paint instead of a skeleton. Only
  // for someone who could be an editor: a plain viewer's free day says "יום פנוי" and asks the server nothing.
  // (not before the maker's own link was opened: until then this browser is a visitor)
  if (TRIPMAKER.user && !window.__tmOwn) TripDayRecs.prefetch(code);
  // the checklist's headline items ride the same window: three tiles that should be on
  // the page the moment the itinerary is, not a beat after it
  if (TRIPMAKER.user && !window.__tmOwn) TripChecklist.prefetch(code);

  // A long trip is calendar-only, for everyone, so the list-shaped placeholder in the
  // HTML is the wrong shape for it. The server marks the day count on the container for
  // exactly those trips — enough to lay the month grid out before the fetch, with no
  // guessing about who's looking.
  (function calendarPlaceholder() {
    const container = document.getElementById('days-container');
    const days = +container.dataset.sklDays;
    if (!days) return;
    const dow = container.dataset.sklDow; // weekday of day 1 — absent on trips without dates
    const areaCount = +container.dataset.sklAreas || 0; // destinations, when the trip has more than one
    const area = areaCount ? '<span class="cc-area"><span class="skl skl-cc-area"></span></span>' : '';
    // a month cell shows at most three stops, then a "+N more" line
    const cells = Array.from({ length: days }, (_, i) => `
      <div class="cal-cell skl-cell${area ? ' has-area' : ''}"${i === 0 && dow ? ` style="grid-column-start:${+dow + 1}"` : ''}>
        <span class="cc-head"><span class="skl skl-cc-num"></span></span>
        ${area}
        <span class="cc-evts">
          ${'<span class="skl skl-cc-evt"></span>'.repeat(3)}
          <span class="cc-more"><span class="skl skl-cc-more"></span></span>
        </span>
        <span class="cc-dots">${'<i></i>'.repeat(3)}</span>
      </div>`).join('');
    container.innerHTML = `
      <div class="cal-wrap">
        <div class="cal-toolbar">
          <span class="skl skl-cal-seg"></span>
          <span class="cal-title"><span class="skl skl-cal-title"></span></span>
          <span class="skl skl-cal-fs"></span>
        </div>
        <div class="cal-body">
          ${areaCount ? `<div class="cal-legend skl-legend">${
            '<span class="cl-item"><i class="skl"></i><span class="skl skl-cl-name"></span></span>'.repeat(areaCount)
          }</div>` : ''}
          ${dow ? `<div class="cal-dow-row skl-dow-row">${'<span class="skl skl-cal-dow"></span>'.repeat(7)}</div>` : ''}
          <div class="cal-grid">${cells}</div>
          <div class="cal-hint"><span class="skl skl-cal-hint"></span></div>
        </div>
      </div>`;
  })();

  let editMode = false;
  let nearbyAutoTried = false; // the in-trip screen opens by itself at most once per page load
  let canEditHeaders = null; // truthy = edit calls allowed (auth rides on the JWT)
  let printHooks = null;     // the window-level print pair of whichever trip is open
  // the AI sent the trip somewhere else while a chat was open: the trip is read again
  // once the traveller is back on the itinerary (the map, the weather and the hotels'
  // switcher are built by load(), and rebuilding them under an open chat would lose it)
  let reloadOwed = false;
  window.addEventListener('popstate', () => {
    if (!reloadOwed) return;
    setTimeout(() => {
      if (!reloadOwed || TripPages.current()) return;
      reloadOwed = false;
      loadTripInPlace(code).catch(() => location.reload());
    }, 450); // after the page's slide-out
  });

  function forgetInvite() {
    inviteToken = null;
    delete savedInvites[code];
    localStorage.setItem('tripmaker_invites', JSON.stringify(savedInvites));
  }

  // one shot per token: joined or rejected, it's no longer pending
  async function redeemInvite() {
    // a guest cannot join (lib/guest.js) — and must not burn the invite trying
    if (!inviteToken || !TRIPMAKER.account()) return false;
    try {
      await TRIPMAKER.api('/api/trips/code/' + encodeURIComponent(code) + '/join', {
        method: 'POST', body: JSON.stringify({ token: inviteToken }),
      });
      forgetInvite();
      return true;
    } catch (err) {
      // a link that is no good any more (replaced, the trip deleted) stops being offered; a
      // dropped connection or an expired sign-in must not cost them the invitation
      if (err && (err.status === 403 || err.status === 404)) forgetInvite();
      return false;
    }
  }

  // The maker opened the link they had sent themselves (lib/own-link.js; the key was taken off
  // the address by page-shell.js). The server writes this browser down as another device of
  // theirs, under whoever it already is, and the trip then loads as their own. A visitor's
  // browser gets a guest of its own. Whatever goes wrong, the trip still opens, to read.
  let ownWord = null; // what is left to say once the trip is on the screen
  async function openOwn() {
    const own = window.__tmOwn;
    if (!own || own.code !== code) return;
    window.__tmOwn = null;
    const done = () => { try { sessionStorage.removeItem('tm_own'); } catch { /* gone with the tab */ } };
    // the server may still know who this browser was, and then the page starts again as them
    if (!TRIPMAKER.user && window.__tmBack) await window.__tmBack;
    const ask = () => TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(code)}/own`, { method: 'POST', body: JSON.stringify({ key: own.key }) });
    try {
      const d = await ask().catch((err) => {
        // a guest's sign-in that no longer means anybody was just dropped (common.js): as a new one
        if (err.status === 401 && !TRIPMAKER.token && !document.querySelector('#auth-modal.open')) return ask();
        throw err;
      });
      done();
      if (d.token) { TRIPMAKER.saveAuth(d.token, d.user); renderHeader(); }
      TRIPMAKER.track?.('trip_own_link_opened', { code, maker: 'user_' + d.maker, first: d.first, same_browser: d.as === 'owner', days_since_made: d.days_since_made });
    } catch (err) {
      // a login is on its way, no signal, a server in trouble: the link is tried again with the next load
      if (err.offline || err.status === 401 || err.status >= 500 || err.status === 429) return;
      done();
      if (err.status === 409 && !TRIPMAKER.account()) ownWord = 'login';
      else if (err.status === 410) ownWord = 'over';
    }
  }
  function sayOwn() {
    const word = ownWord;
    ownWord = null;
    if (word === 'over') TripPages.toast?.('הקישור האישי כבר לא בתוקף, אז הטיול פתוח לצפייה', 'err');
    if (word !== 'login') return;
    openAuthModal(() => {
      TRIPMAKER.trackNow?.('trip_own_link_opened', { code, first: false, account: true });
      location.reload();
    }, 'login', 'own_link');
    const wrap = document.getElementById('auth-modal');
    if (!wrap) return;
    wrap.querySelector('#auth-title').textContent = 'הטיול שמור בחשבון שלכם';
    wrap.querySelector('#auth-sub').textContent = 'אחרי הכניסה הוא נפתח לעריכה גם כאן.';
  }

  // The loader leaves the moment the trip is here. It used to hold until the wordmark
  // had risen (2 s) on the first visit of a session, so a fast answer would not cut the
  // brand mark off mid-reveal — which meant a friend opening a shared link always met
  // two seconds of logo before the trip, however fast the trip came (tools/qa/load.js,
  // Dec 15: median 2.8 s on WebKit and 6.4 s on a throttled Chromium phone, most of it
  // that hold). The trip first. trip.html also starts the trip request itself, before
  // the 43 scripts below it have downloaded, and load() picks that answer up.
  const loaderT0 = Date.now();
  const loaderHold = 0;
  // the late scripts (trip.html, TripLate) begin once the itinerary has been painted:
  // a frame for the paint, then a task after it (or a second, in a tab not on screen,
  // where frames don't run). A tap that needs them sooner starts
  // them itself (TripLate.start() is one promise however many ask).
  let lateKick = null;
  const lateAfterPaint = () => lateKick || (lateKick = new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 1000); }).then(() => TripLate.start()));
  // today falls inside the trip's dates — the same test as trip-nearby.js liveDay(),
  // which is one of the late scripts and so not here yet when this has to be decided
  function tripDayNow(t) {
    if (!t || !t.start_date) return false;
    const day0 = (v) => { const d = new Date(v); d.setHours(0, 0, 0, 0); return d.getTime(); };
    const start = day0(t.start_date);
    const end = t.end_date ? day0(t.end_date) : start + Math.max((t.days || 1) - 1, 0) * 86400000;
    const today = day0(Date.now());
    return today >= start && today <= end;
  }
  // A trip the wizard just made opens straight on its build screen. Between this page's
  // first paint and that screen, the planning chat used to show for a split second
  // (Ofir, 2026-12-14: "זה פותח את דף התכנון לשבריר שניה ואז משתלט על המסך"). So when
  // the wizard left its mark, the loader stays until the build screen is on
  // (trip-plan.js calls tmCurtainOff) and then fades out over it.
  let curtain = false;
  let loaderWanted = false;
  try {
    const c = sessionStorage.getItem('tm_build_curtain');
    curtain = !!c && location.hash === '#plan' && location.pathname.replace(/\/+$/, '').endsWith('/' + c);
    if (!curtain && c) sessionStorage.removeItem('tm_build_curtain');
  } catch { /* storage off: no curtain */ }
  // The page's first paint is the build screen itself (lib/build-boot.js: an inline
  // script puts html.tm-boot on before anything draws, the same screen /plan held up
  // through the move). It lifts off when the real build screen is on under it, or when
  // no build is coming after all; the compass loader under it leaves without a show.
  window.tmCurtainOff = () => {
    const boot = document.documentElement.classList.contains('tm-boot');
    if (boot) {
      const el = document.getElementById('build-boot');
      if (el) el.classList.add('out');
      setTimeout(() => { document.documentElement.classList.remove('tm-boot'); el?.remove(); }, 380);
    }
    if (!curtain) return;
    curtain = false;
    try { sessionStorage.removeItem('tm_build_curtain'); } catch { /* gone with the tab */ }
    if (loaderWanted) {
      if (boot) document.getElementById('trip-loader')?.remove();
      else hideTripLoader();
    }
  };
  if (curtain) setTimeout(() => window.tmCurtainOff(), 20000); // never a loader for good
  function hideTripLoader() {
    if (curtain) { loaderWanted = true; return; }
    const el = document.getElementById('trip-loader');
    if (!el) return;
    setTimeout(() => {
      el.classList.add('done');
      setTimeout(() => el.remove(), 500);
    }, Math.max(0, loaderHold - (Date.now() - loaderT0)));
  }

  // One context object for the life of the page. The dock's pages (המלצות, מסמכים)
  // close over it, and a trip swapped in underneath them refills it rather than
  // replacing it — so a chat already on screen keeps talking to the trip that is now
  // open, instead of to the one it was painted for.
  const pageCtx = {};

  // ---- the same page, a different trip ----
  // Copying a gallery trip used to mean a navigation: the browser threw this page away
  // and built it again on the copy's URL, compass loader and all. Everything load()
  // draws is either rewritten wholesale on a second pass or removed here first, so the
  // page can simply be built again for another code while the traveller keeps looking
  // at the screen they were standing on.
  // ---- the trip as this phone last had it ----
  // Dec 22 ("שיהיה יותר חלק, יותר פרימיום"): opening a trip meant a compass for two to four
  // seconds, every time, for a trip that was on this very screen an hour ago. The last
  // answer of the server is kept (Cache Storage, a dozen trips, this sign-in's only) and
  // the page is drawn from it at once, working; the request trip.html already sent then
  // confirms it or corrects it in place. A draft is never drawn from a copy: its planning
  // chat decides what to do next by what the trip holds (see sw.js on the planning thread).
  const KEPT = 'tripmaker-trips';
  const keptKey = (c) => '/kept/' + c;
  // what counts as the same trip: who liked it meanwhile is not a change worth a redraw
  const gist = (d) => JSON.stringify({ ...d, trip: { ...d.trip, likes: 0 } });
  async function keepTrip(d) {
    if (!window.caches || !TRIPMAKER.token || !d || !d.trip || d.trip.is_draft) return;
    // written down now: the page goes on to change these very objects as it is edited
    const copy = JSON.stringify({ at: Date.now(), who: TRIPMAKER.who(), data: d });
    const key = keptKey(d.trip.share_code);
    try {
      const cache = await caches.open(KEPT);
      await cache.delete(key); // back in at the end: the oldest go first
      await cache.put(key, new Response(copy, { headers: { 'Content-Type': 'application/json' } }));
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - 12)).map((k) => cache.delete(k)));
    } catch { /* no room: the trip opens from the network */ }
  }
  const dropKept = (c) => { if (window.caches) caches.open(KEPT).then((x) => x.delete(keptKey(c))).catch(() => {}); };
  // Anything this page writes makes the copy old news: it goes at once, and a few seconds
  // after the last write the trip is read again and kept (the database is awake anyway).
  let touched = 0;
  let edited = false; // …by the traveller, not by the page filling in a pin or a day's name
  let hands = false;  // a finger or a key has been on this page: before that, nothing it writes is an edit
  for (const k of ['pointerdown', 'keydown']) window.addEventListener(k, () => { hands = true; }, { once: true, capture: true, passive: true });
  let recheck = 0;
  const plainFetch = window.fetch;
  window.fetch = function tripFetch(input, init) {
    const out = plainFetch.apply(this, arguments);
    try {
      const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      const url = new URL(typeof input === 'string' ? input : input.url || String(input), location.href);
      if (method !== 'GET' && url.origin === location.origin && url.pathname.startsWith('/api/') && !/^\/api\/(analytics|push|me|auth|announcements)\b|\/day-recs\//.test(url.pathname)) {
        const mine = code;
        touched = Date.now();
        if (hands && !/\/(locate|day-names)$/.test(url.pathname)) { edited = true; dropKept(mine); }
        clearTimeout(recheck);
        const again = () => {
          touched = Date.now();
          clearTimeout(recheck);
          recheck = setTimeout(async () => {
            const t = touched;
            const d = await TRIPMAKER.api('/api/trips/code/' + encodeURIComponent(mine)).catch(() => null);
            if (d && t === touched) keepTrip(d);
          }, 2000);
        };
        out.then(again, again);
      }
    } catch { /* never in the way of the request itself */ }
    return out;
  };
  // the server's answer to a page drawn from the copy: the same → nothing happens; another
  // → the trip is drawn again, now or, with something open over it, once that is closed
  let nextData = null;
  async function correct(shown, net) {
    let d = null;
    try { d = await net; } catch { return; } // no answer: the copy is what there is
    if (!d) { // refused: gone, or no longer ours to open
      dropKept(code);
      if (navigator.onLine !== false) location.reload();
      return;
    }
    if (edited) return; // what is on screen is ahead of this answer
    if (!touched) keepTrip(d);
    if (gist(d) === shown) return;
    const busy = TripPages.current() || document.body.classList.contains('budget-open') || document.querySelector('.tp-sheet.open, .modal-backdrop.open');
    if (busy) { reloadOwed = true; return; }
    nextData = d;
    const y = window.scrollY;
    await loadTripInPlace(code).catch(() => location.reload());
    window.scrollTo({ top: y, behavior: 'instant' });
  }

  // ---- the page is alive ----
  // Until the trip is drawn, a hero that came with the page (page-shell.js) stands alone:
  // the dock waits, since its tabs are not the final ones yet, and then comes up once.
  function showReady() {
    const de = document.documentElement;
    if (de.classList.contains('tm-ready')) return;
    const waited = de.classList.contains('tm-known');
    de.classList.add('tm-ready');
    if (waited && typeof TMMotion !== 'undefined') {
      TMMotion.run(document.getElementById('action-bar'), [{ transform: 'translateY(120%)' }, { transform: 'translateY(0)' }], { duration: 460, easing: 'cubic-bezier(.32,.72,0,1)' });
      TMMotion.run(document.getElementById('trip-layout'), [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'linear' });
    }
  }
  // the hero as it stands when the traveller leaves, for the first frame of the next visit
  function keepHero() {
    const t = pageCtx.trip;
    if (!window.TMShell || !t || t.share_code !== code || !document.documentElement.classList.contains('tm-ready')) return;
    const hero = document.querySelector('.trip-hero');
    TMShell.save('trip_' + code, {
      title: document.getElementById('trip-title').innerHTML,
      meta: document.getElementById('trip-meta').innerHTML,
      cover: t.cover_image || '',
      route: hero.classList.contains('has-route'),
      top: hero.style.getPropertyValue('--g-top'),
    });
  }
  window.addEventListener('pagehide', keepHero);

  async function loadTripInPlace(newCode) {
    code = newCode;
    inviteToken = savedInvites[newCode] || null;
    // The copy takes over the entry the visitor is standing on — and the one under it,
    // because closing an open page is a back gesture: left as it was, "מסלול" would
    // have walked them out of the trip they just copied and back into the one they
    // copied it from. Everything older is untouched, so a real back still leaves.
    const page = TripPages.current();
    const url = '/trip/' + newCode;
    history.replaceState(null, '', url);
    if (page) history.pushState({ tripmakerPage: page }, '', url + '#' + page);
    // the handful of things load() appends rather than rewrites — left in place they
    // would be drawn twice, and the second pass would wire only the newer one
    for (const sel of ['#ai-ask-cta', '.trip-endcap', '.join-banner', '.push-ask',
      '#dates-modal', '#length-modal', '#participants-modal']) document.querySelector(sel)?.remove();
    TripHours.invalidate();
    TripPhotos.invalidate();
    await load();
    // load() fills pageCtx only once the trip is really here; anything else means the
    // copy exists but this page never got it, and the caller must say so rather than
    // unlock a screen that is showing the wrong trip
    if (pageCtx.trip?.share_code !== newCode) throw new Error('הטיול נוצר, אבל לא הצלחנו לפתוח אותו — רעננו את הדף');
  }

  async function load() {
    await openOwn();
    // a page opened straight into the planning chat (the wizard lands here, on #plan)
    // asks for the thread now, beside the trip — on a fresh trip that request mints the
    // opening, which can take a model call, and it should not queue behind this one
    // (trip-plan.js is one of the late scripts — on #plan they were fetched with the page)
    if (location.hash === '#plan' && TRIPMAKER.token && !inviteToken) TripLate.start().then(() => TripPlan.prefetch(code));
    // an invite link + a logged-in user = redeem first, so the page arrives unlocked
    if (TRIPMAKER.account() && inviteToken) await redeemInvite();
    let data = nextData;
    let fromKept = false; // drawn from this phone's own copy: nothing to wait for
    nextData = null;
    try {
      // the request trip.html made before the scripts (see there), when it is for this
      // trip and this login; any failure of it is answered by asking again
      const early = window.__tripFirst;
      // the photos' early answer stays for trip-photos.js to take
      window.__tripFirst = early && early.photos ? { code: early.code, photos: early.photos } : null;
      if (early && early.code === code && early.token === TRIPMAKER.token && !inviteToken) {
        const net = early.res.then(async (res) => {
          const d = await TRIPMAKER.readJson(res);
          // a server in trouble is not a trip that is gone
          if (res.status >= 500) throw new Error('early trip request failed');
          return res.ok && d && d.trip ? d : null;
        });
        // whichever is here first: the answer, or this phone's own copy of the last one.
        // A landing on one of the pages behind the itinerary waits for the answer.
        const kept = early.kept && !location.hash ? early.kept : Promise.resolve(null);
        const first = await Promise.race([
          net.then((d) => ({ d }), () => ({ d: null })),
          kept.then((k) => (k && !/Z$/.test(String(k.data.trip.start_date || '')) ? { d: k.data, kept: true } : new Promise(() => {}))),
        ]);
        data = first.d;
        fromKept = !!first.kept;
        if (first.kept) correct(gist(data), net);
        else if (data) keepTrip(data);
      }
      if (!data) { data = await TRIPMAKER.api('/api/trips/code/' + encodeURIComponent(code)); keepTrip(data); }
    } catch {
      window.tmCurtainOff(); // no trip, no build: nothing to hold the screen for
      hideTripLoader();
      document.querySelector('.trip-hero').style.display = 'none';
      document.querySelector('.action-bar').style.display = 'none';
      document.getElementById('trip-layout').style.display = 'none';
      document.getElementById('not-found').style.display = '';
      return;
    }
    // A visit that lands on a screen whose code comes late (#plan, #docs, a reminder's
    // push, the return from Google) or on a trip day, when the "what's around" screen
    // opens by itself: that code is here before the first paint, so the itinerary never
    // flashes on the way to the screen the visitor was sent to. Every other visit paints
    // now and fetches it behind the itinerary (the end of this function).
    const mark = (n) => { try { performance.mark('tm:' + n); } catch { /* old browser */ } }; // read by tools/qa/pages.js
    mark(fromKept ? 'kept' : 'data');
    if (TripLate.eager || (data.canEdit && !data.trip.is_draft && tripDayNow(data.trip))) await TripLate.start();
    // the stops' photos, asked for beside the trip (trip.html): those that are here by now
    // are in the first itinerary. No longer wait than that — it was 900ms, from before a
    // card held its photo's room (trip-photos.js hold): late ones now fill it, nothing moves
    if (typeof TripPhotos !== 'undefined' && TripPhotos.ready) await TripPhotos.ready(code, 120).catch(() => {}); // a const global, not on window
    mark('photos');
    // the itinerary is the heavy part: it is drawn once the page has finished coming in
    if (window.TMShell && TMShell.landed) await TMShell.landed();
    mark('landed');
    hideTripLoader();
    // what needs the late code: in place when it is already here (the landings above,
    // and every load after the first), else as soon as it arrives — in the same order
    const lateRun = (fn) => {
      const run = () => { try { fn(); } catch (e) { console.warn('late', e); } };
      if (TripLate.done) run(); else lateAfterPaint().then(run);
    };
    const { trip, items, isOwner } = data;
    TripBases.seed(data.towns);
    const isAdmin = !!data.isAdmin; // admins edit any trip
    const canEdit = !!data.canEdit;
    let participants = data.participants || [];
    let devices = data.devices || []; // the maker's other devices (lib/own-link.js), told to the maker alone
    TRIPMAKER.tripMe = data.me || null;
    let weatherWatched = new Set(data.weatherWatch || []); // stops this traveller asked us to watch
    editMode = canEdit; // participants edit inline — there's no separate mode to enter

    // the hero's name, flags and cover — painted again when the AI renames the trip or
    // sends it somewhere else (applySide below)
    function paintHero() {
      document.title = `${trip.title} · TRIP MAKER`;
      if (trip.cover_image) {
        document.getElementById('trip-cover').style.backgroundImage = `url('${trip.cover_image.replace(/'/g, '')}')`;
      }
      // flags render per-platform (emoji mobile / SVG desktop) from the trip's
      // destination countries — never baked into the stored title text
      // The flag stands in for the trip's emoji: one country leads with its flag (the
      // right edge in RTL), several countries trail the name with their flags. The
      // trip emoji only shows when no country could be resolved to a flag.
      const ccs = [...new Set(
        (Array.isArray(trip.destinations) ? trip.destinations : [])
          .concat(trip.country ? [{ country: trip.country }] : [])
          .map((d) => d.cc || COUNTRIES.ccByName(d.country || d.name))
          .filter(Boolean)
      )];
      const tripFlags = ccs.map((cc) => COUNTRIES.flagHtml(cc)).join(' ');
      // the traveller's own words stay as written: the English page's word-by-word translator
      // made "רומא בארבעה ימים" into "רומא בארבעה days" (Dec 15 2026)
      const name = `<span data-no-i18n dir="auto">${TRIPMAKER.esc(trip.title)}</span>`;
      document.getElementById('trip-title').innerHTML =
        ccs.length === 1 ? `${tripFlags} ${name}`
          : ccs.length > 1 ? `${name} ${tripFlags}`
            : `${TRIPMAKER.esc(trip.emoji || '🧭')} ${name}`;
      const destChip = document.getElementById('dest-chip');
      if (destChip) destChip.innerHTML = `<span class="dot">●</span> ${TRIPMAKER.esc(TRIPMAKER.destLine(trip))}`;
    }
    paintHero();

    const meta = [];
    meta.push(`<span class="chip" id="dest-chip"><span class="dot">●</span> ${TRIPMAKER.esc(TRIPMAKER.destLine(trip))}</span>`);
    meta.push(`<span class="chip" id="days-chip"><span class="dot">●</span> ${trip.days} ימים</span>`);
    // the dates chip goes in between, added by renderDateChip() once edit rights are
    // known — with no dates on the trip it's a badge that sets them, not a chip
    // the code is minted at creation but only revealed once planning is finished —
    // applyDraftState() keeps this chip hidden until then
    meta.push(`<span class="chip copyable" id="code-chip" dir="ltr" title="לחיצה מעתיקה את קוד הטיול"
      data-copy="${trip.share_code}" style="letter-spacing:.2em;color:var(--amber)">#${trip.share_code}</span>`);
    // "אהבתי" is a fact about the trip before it is an action — how many people liked
    // it, right next to how many days it is. As a toolbar button it was folded into
    // "עוד" on a phone, which is where a gallery visitor's first impulse went to die.
    // syncPublicUI() below reveals it, because likes follow the publish toggle live.
    meta.push(`<button type="button" class="chip chip-like" id="like-chip" style="display:none"
      title="אהבתי את הטיול" aria-pressed="false">${HEART_ICON}<span id="like-count">0</span></button>`);
    document.getElementById('trip-meta').innerHTML = meta.join('');

    document.getElementById('trip-layout').style.display = '';
    // re-rendered when an AI edit rewrites a description the change made untrue —
    // including into or out of nothing: a trip with no description shows no block
    // at all (a placeholder would only be a gap between the hero and the itinerary)
    function renderDesc() {
      const el = document.getElementById('trip-desc');
      if (!trip.description) { el.innerHTML = ''; el.style.display = 'none'; return; }
      el.style.display = '';
      // on a phone, whoever edits the trip knows what it is: the route comes first, and its
      // description waits under the days. For a friend who was sent it, it stays the opening line.
      if (canEdit && matchMedia('(max-width: 640px)').matches) document.getElementById('days-container').after(el);
      el.innerHTML =
        `<div class="trip-desc-text" id="trip-desc-text" data-no-i18n dir="auto">${TRIPMAKER.esc(trip.description)}</div>`;
      setupDescToggle();
    }
    renderDesc();

    // itinerary grouped by day (weatherByDate is filled by loadWeather when dates align)
    // A stop deleted as the page was being left: its delete and this load are on the road
    // together, and whichever is first at the server decides what it answers. What was
    // deleted here in the last minute stays deleted (found 2026-12-26: refresh with
    // "ביטול" still up, and the stop was back).
    const GONE_KEY = `tm_gone_${trip.share_code}`;
    const goneHere = () => {
      try { return Object.fromEntries(Object.entries(JSON.parse(sessionStorage.getItem(GONE_KEY) || '{}')).filter(([, at]) => Date.now() - at < 60_000)); } catch { return {}; }
    };
    const setGone = (id, on) => {
      const all = goneHere();
      if (on) all[id] = Date.now(); else delete all[id];
      try { sessionStorage.setItem(GONE_KEY, JSON.stringify(all)); } catch { /* storage blocked */ }
    };
    const goneAtLoad = goneHere();
    let tripItems = items.filter((x) => !goneAtLoad[x.id]);
    let weatherByDate = {};
    let weatherFor = null; // where the days were when the weather was last asked for
    let weatherTimer = null;
    const weatherSpots = () => TripBases.of(state).map((b) => `${b.from}-${b.to}:${b.lat == null ? '' : `${b.lat.toFixed(1)},${b.lon.toFixed(1)}`}`).join('|') || 'none';
    let locateArmed = false; // the map's geocoding pass is set up (scheduleLocate)

    // ---- stop votes (experimental group mode): one thumbs-up/down per participant
    // per stop. Solo planners never see it — a ballot with one voter is noise. ----
    const votesOn = canEdit && participants.length > 1;
    let votesByItem = {}; // item_id → {up, down, my_vote}
    if (votesOn) {
      TRIPMAKER.api(`/api/trips/code/${trip.share_code}/votes`).then((rows) => {
        votesByItem = Object.fromEntries(rows.map((r) => [r.item_id, r]));
        if (rows.length) renderItinerary();
      }).catch(() => {});
    }

    // shared state for the hotels/budget modals (trip-modals.js) and the ambient UI
    const state = {
      trip,
      hotels: data.hotels || [],
      moments: data.moments || [], // the timed things with a push before them (trip-moments.js)
      budget: data.budget || null,
      expenses: data.expenses || [],
      settlements: data.settlements || [],
      canEdit: !!data.canEdit,
    };
    Object.defineProperty(state, 'items', { get: () => tripItems });
    Object.defineProperty(state, 'participants', { get: () => participants });
    canEditHeaders = canEdit ? {} : null;
    const container = document.getElementById('days-container');
    const tripDests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
    const multiDest = () => tripDests.length > 1;

    // same default rule as the wizard: last stop of the day, else the closest previous day's last stop
    function defaultAreaForDay(day) {
      const same = tripItems.filter((it) => it.day_number === day);
      if (same.length) return same[same.length - 1].area || tripDests[0]?.name;
      for (let d = day - 1; d >= 1; d--) {
        const prev = tripItems.filter((it) => it.day_number === d);
        if (prev.length) return prev[prev.length - 1].area || tripDests[0]?.name;
      }
      return tripDests[0]?.name;
    }

    // the town a day is spent in, in words: the bed it ends in when the route moves between
    // towns (trip-bases.js), else the day's area as before
    const townOfDay = (day) => {
      const b = TripBases.of(state).length > 1 ? TripBases.ofDay(state, day) : null;
      return b ? TripBases.label(b, defaultAreaForDay(day)) : null;
    };

    const dayDate = (day) => {
      if (!trip.start_date) return null;
      const d = new Date(trip.start_date);
      d.setDate(d.getDate() + day - 1);
      return d;
    };

    // ---- view mode: two views for every trip (Dec 14, Ofir) — "רשימה" is the day view
    // (one day at a time, a strip of days on top, a swipe to the next), the default;
    // "לוח שנה" is the month grid. The old all-days list and the week view are gone;
    // the all-days list is drawn only for print. The choice can't ride on editMode —
    // participants are always in edit mode, so that would pin them to one view. ----
    let savedViewModes = {};
    try { savedViewModes = JSON.parse(localStorage.getItem('tripmaker_view_modes') || '{}') || {}; } catch { /* a fresh start */ }
    // older saves said 'list' / 'calendar'; both open on the day now
    let viewMode = ['month', 'days'].includes(savedViewModes[trip.share_code]) ? savedViewModes[trip.share_code] : 'day';
    // a month grid earns its place only on a trip that has dates and runs past a week
    // (Ofir, Dec 15: "בטיולים קצרים לא צריך לוח שנה"); a shorter one is read whole in
    // "כל הימים", and the toggle keeps two choices. Asked again on every draw, since the
    // dates and the length can change while the page is open.
    const monthWanted = () => !!trip.start_date && (trip.days || 0) > 7;
    if (viewMode === 'month' && !monthWanted()) viewMode = 'day';
    const viewToggle = document.getElementById('view-toggle');
    // marks the chosen view on the switch (set up below; renderItinerary and onMode call it)
    let markView = () => {};
    {
      viewToggle.innerHTML = `
        <div class="seg view-seg">
          <button type="button" data-v="day">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            לפי יום
          </button>
          <button type="button" data-v="days">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="4" rx="1.5"/><rect x="3" y="10" width="18" height="4" rx="1.5"/><rect x="3" y="16" width="18" height="4" rx="1.5"/></svg>
            כל הימים
          </button>
          <button type="button" data-v="month">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg>
            לוח שנה
          </button>
          <button type="button" data-v="map">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>
            מפה
          </button>
        </div>`;
      viewToggle.style.display = '';
      // The highlight is one thumb that slides between the choices, as on an iPhone's
      // segmented control (Ofir, Dec 16: "הייתי שמח שהיה טרנזישן אמיתי כמו באייפון"). It moves
      // when the finger lands, not when it lifts, and by transform alone, so the compositor
      // carries it even while the page draws the new view; lifting off another choice, or
      // scrolling away, slides it back. Before this the active colour jumped on the tap, a
      // copy of it flew in a frame later (motion.js glidePill), and the view's copy was
      // made in that same frame — the lag he saw.
      const viewSeg = viewToggle.querySelector('.view-seg');
      const thumb = document.createElement('i');
      thumb.className = 'seg-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      viewSeg.prepend(thumb);
      viewSeg.classList.add('has-thumb');
      let thumbAnim = null, thumbAt = '';
      const segBtn = (v) => viewSeg.querySelector(`button[data-v="${v}"]`);
      function placeThumb(btn, animate) {
        if (!btn || !btn.offsetWidth) { thumb.style.opacity = '0'; thumbAt = ''; return; }
        const b = viewSeg.getBoundingClientRect();
        const t = btn.getBoundingClientRect();
        const x = t.left - b.left - viewSeg.clientLeft;
        const y = t.top - b.top - viewSeg.clientTop;
        const at = `${x}|${y}|${t.width}|${t.height}`;
        if (at === thumbAt) return;
        const from = thumb.getBoundingClientRect(); // where it shows now, mid-slide too
        const shown = !!thumbAt;
        if (thumbAnim) { thumbAnim.cancel(); thumbAnim = null; }
        thumbAt = at;
        Object.assign(thumb.style, {
          width: `${t.width}px`, height: `${t.height}px`, opacity: '1',
          transform: `translate(${x}px, ${y}px)`, borderRadius: getComputedStyle(btn).borderRadius,
        });
        if (!animate || !shown || !from.width || (typeof TMMotion !== 'undefined' && TMMotion.reduced())) return;
        thumbAnim = thumb.animate([
          // centred scale (the press shrinks it about its middle too, CSS .pressed)
          { transform: `translate(${x + from.left - t.left + (from.width - t.width) / 2}px, ${y}px) scaleX(${from.width / t.width})` },
          { transform: `translate(${x}px, ${y}px)` },
        ], { duration: 340, easing: 'cubic-bezier(.3,1.16,.5,1)' });
        thumbAnim.onfinish = () => { thumbAnim = null; };
      }
      // which choice reads as chosen, and the thumb under it
      markView = (v, animate) => {
        viewSeg.querySelectorAll('button[data-v]').forEach((x) => x.classList.toggle('active', x.dataset.v === v));
        placeThumb(segBtn(v), animate);
      };
      // a font that loads late, the month choice showing, the row moving into the fold bar:
      // the thumb follows without a slide
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => { thumbAt = ''; placeThumb(viewSeg.querySelector('button.active'), false); });
        ro.observe(viewSeg);
        viewSeg.querySelectorAll('button').forEach((x) => ro.observe(x));
      }
      // the map lies over the days as a page of its own (trip-map.js) and is not a view the
      // trip remembers: while it is up the switch says so, and on the way back the thumb
      // slides home to the view that waited under it
      const shownView = () => (TripPages.current() === 'map' ? 'map' : viewMode);
      let pressing = null;
      viewSeg.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
        thumb.classList.add('pressed');
        if (b.dataset.v === viewMode) return;
        if (b.dataset.v === 'map' && typeof TripMap !== 'undefined') TripMap.warm();
        pressing = b;
        markView(b.dataset.v, true);
      });
      const letGo = (cancel) => {
        thumb.classList.remove('pressed');
        const b = pressing;
        pressing = null;
        if (!b) return;
        // the click that follows a lift commits the choice; with none (a scroll took the
        // finger, or it slid off), the thumb goes back to what is shown
        setTimeout(() => { if (b.dataset.v !== shownView()) markView(shownView(), true); }, cancel ? 0 : 90);
      };
      viewSeg.addEventListener('pointerup', () => letGo(false));
      viewSeg.addEventListener('pointercancel', () => letGo(true));
      viewSeg.addEventListener('pointerleave', () => thumb.classList.remove('pressed'));
      // one listener on the row, not one per button: the row moves (the tabbed page
      // carries it into its fold bar) and the view must switch both ways whatever happens
      // to the buttons. The view changes first and is remembered after — a full
      // localStorage (a phone with many trips on it) used to throw before the repaint,
      // so "רשימה" did nothing once the calendar was open (Dec 14)
      // The thumb is already on its way (pointerdown above); the click commits the view,
      // and the days are drawn two frames later, behind the slide below.
      let viewSwap = 0;
      viewToggle.onclick = (e) => {
        const b = e.target.closest('button[data-v]');
        if (!b || b.dataset.v === viewMode) return;
        if (b.dataset.v === 'map') { markView('map', true); TripMap.open('switch'); return; }
        const prevView = viewMode;
        viewMode = b.dataset.v;
        markView(viewMode, true);
        savedViewModes[trip.share_code] = viewMode;
        try { localStorage.setItem('tripmaker_view_modes', JSON.stringify(savedViewModes)); } catch { /* this visit only */ }
        const mine = ++viewSwap;
        // the view slides, from the side of the segment that was tapped (Ofir, Dec 15: the
        // fade "מרגיש לא רספונסיבי"). The old view leaves on the tap's own frame, as a copy
        // that the compositor moves while the new one is drawn underneath, unseen; the new
        // one then comes in from the other side. Drawing a long trip never holds the motion.
        const order = [...viewToggle.querySelectorAll('button[data-v]')].map((x) => x.dataset.v);
        const rtl = (document.documentElement.dir || 'rtl') === 'rtl';
        const dir = Math.sign(order.indexOf(viewMode) - order.indexOf(prevView)) * (rtl ? 1 : -1);
        const moving = typeof TMMotion !== 'undefined' && !TMMotion.reduced() && dir;
        const leave = moving ? viewLeave(dir) : null;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (mine !== viewSwap) return; // a second tap already chose another view
          renderItinerary();
          dispatchEvent(new Event('scroll')); // the ask pill reads which view is up
          if (!moving) return;
          leave?.();
          TMMotion.run(container, [
            { transform: `translateX(${-dir * 36}px)`, opacity: 0 },
            { transform: 'translateX(0)', opacity: 1 },
          ], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)', interruptible: false });
          container.style.opacity = '';
        }));
      };
      // the leaving view: a copy of what is on screen, laid exactly over it, that stays
      // until the new view is drawn underneath and then slides out as the new one slides
      // in — never a blank page between the two (a slow draw used to show one, Dec 16)
      function viewLeave(dir) {
        document.querySelectorAll('.view-ghost').forEach((g) => g.remove());
        const host = container.offsetParent;
        if (!host) return;
        const g = container.cloneNode(true);
        g.removeAttribute('id');
        g.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
        g.classList.add('view-ghost');
        g.setAttribute('aria-hidden', 'true');
        g.style.cssText = `position:absolute;top:${container.offsetTop}px;left:${container.offsetLeft}px;width:${container.offsetWidth}px;margin:0;pointer-events:none;`;
        host.appendChild(g);
        container.style.opacity = '0';
        setTimeout(() => g.remove(), 1500); // never left behind
        return () => {
          if (!g.isConnected) return;
          const a = g.animate([
            { transform: 'translateX(0)', opacity: 1 },
            { transform: `translateX(${dir * 44}px)`, opacity: 0 },
          ], { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
          (a.finished || Promise.resolve()).catch(() => {}).then(() => g.remove());
        };
      }
    }

    // clocked HH:MM first (by minutes, so 9:00 beats 16:00), then a free-text
    // hour like "אחה״צ", then no hour at the bottom of the day. localeCompare on
    // `time_label || ''` used to pile the untimed ones at the top. The slot
    // tiebreak is what makes an arrange-mode swap of two unclocked stops visible.
    const timeMinutes = (t) => {
      const m = /^([01]?\d|2[0-3]):([0-5]\d)/.exec(String(t || '').trim());
      return m ? +m[1] * 60 + +m[2] : null;
    };
    const cmpTimeLabel = (a, b) => {
      const ma = timeMinutes(a), mb = timeMinutes(b);
      if (ma != null && mb != null) return ma - mb;
      if (ma != null) return -1;
      if (mb != null) return 1;
      const sa = String(a || '').trim(), sb = String(b || '').trim();
      if (sa && !sb) return -1;
      if (!sa && sb) return 1;
      return sa.localeCompare(sb);
    };
    const sortItems = () => tripItems.sort((a, b) =>
      a.day_number - b.day_number || cmpTimeLabel(a.time_label, b.time_label)
      || (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);
    // the server orders by slot only (day, sort_order, id) — run the clock-first
    // comparator once on load too, or a stop added at 15:30 yesterday renders
    // after the 17:00 one today
    sortItems();

    // the one write path for a stop: patch, fold the server's row back into the
    // item both views already hold, and repaint. Throws on failure — callers show it.
    async function saveItem(item, patch) {
      const updated = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${item.id}`, {
        method: 'PATCH', headers: canEditHeaders, body: JSON.stringify(patch),
      }).catch((err) => {
        if (err.status !== 404) throw err;
        // somebody on the trip deleted it while this page was open: it leaves the page too
        tripItems = tripItems.filter((x) => x.id !== item.id);
        renderItinerary();
        updateAmbient();
        throw Object.assign(new Error('התחנה הזו כבר נמחקה מהטיול'), { status: 404 });
      });
      const moved = landedMoves(updated);
      Object.assign(item, updated);
      sortItems();
      // a stop that changed day, hour or place is no longer described by the
      // closed-door verdict we hold for it
      TripHours.invalidate();
      TripPhotos.invalidate();
      renderItinerary();
      updateAmbient();
      noteEdit();
      landedToast(moved);
      return item;
    }

    // A leg whose landing hour was set or changed comes back with the stops the server
    // moved to after it (lib/arrival-fit.js: nobody visits the Colosseum before landing).
    // The page takes the new hours, says so once, and one tap puts them back.
    function landedMoves(updated) {
      const moved = (updated && updated.moved_stops) || [];
      if (updated) delete updated.moved_stops;
      for (const m of moved) {
        const it = tripItems.find((x) => x.id === m.id);
        if (it) it.time_label = m.time_label;
      }
      return moved;
    }
    function landedToast(moved) {
      if (!moved.length) return;
      const first = String(moved[0].title || '').trim();
      const name = first.length > 22 ? `${first.slice(0, 20).trim()}…` : first;
      const text = moved.length === 1
        ? `"${name}" זז ל־${moved[0].time_label}, אחרי הנחיתה`
        : `${moved.length} תחנות ביום ${moved[0].day} זזו לאחרי הנחיתה`;
      const undo = () => Promise.all(moved.map((m) => {
        const it = tripItems.find((x) => x.id === m.id);
        return it ? saveItem(it, { time_label: m.from }) : null;
      })).catch(() => TripPages.toast('לא הצלחתי להחזיר את השעות'));
      if (typeof TMMotion !== 'undefined') TMMotion.undoToast(text, { onUndo: undo });
      else TripPages.toast(text);
    }

    async function addItem(data) {
      const item = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items`, {
        method: 'POST', headers: canEditHeaders, body: JSON.stringify(data),
      });
      const moved = landedMoves(item);
      tripItems.push(item);
      sortItems();
      TripHours.invalidate();
      TripPhotos.invalidate();
      renderItinerary();
      updateAmbient();
      noteEdit();
      dayAddLanded();
      landedToast(moved);
      return item;
    }

    async function deleteItem(item, opts = {}) {
      await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${item.id}`, {
        method: 'DELETE', headers: canEditHeaders,
        // keepalive: a delete whose undo ran out as the page was closing still reaches the server
        ...(opts.keepalive ? { keepalive: true } : {}),
      });
      tripItems = tripItems.filter((x) => x.id !== item.id);
      TripModals.clearItemPersonalCost(state, item.id);
      renderItinerary();
      updateAmbient();
      noteEdit();
    }

    // A stop deleted by hand (its ✕, the sheet's מחיקה, the bin in arrange mode) leaves the
    // day at once and the cards close over its place; "X נמחקה · ביטול" holds the server's
    // delete back for a few seconds, and ביטול puts it back where it was. It replaces the
    // confirm() these paths asked before: undo after is quicker than a question before, and
    // the question was answered "yes" by reflex anyway. The AI's tool still deletes at once.
    const pendingGone = new Set();
    function softDelete(item) {
      if (!item) return Promise.resolve();
      // named, so "do people take out what the build put in" is a number (magic-vs-control)
      TRIPMAKER.track?.('stop_delete', { code: trip.share_code, day: item.day_number, category: item.category || null });
      if (typeof TMMotion === 'undefined') return deleteItem(item);
      pendingGone.add(item.id);
      tripItems = tripItems.filter((x) => x.id !== item.id);
      renderItinerary();
      updateAmbient();
      const name = String(item.title || 'התחנה').trim();
      const short = name.length > 26 ? `${name.slice(0, 24).trim()}…` : name;
      const putBack = () => {
        pendingGone.delete(item.id);
        setGone(item.id, false);
        if (tripItems.some((x) => x.id === item.id)) return;
        tripItems = [...tripItems, item];
        sortItems();
        renderItinerary();
        updateAmbient();
      };
      TMMotion.undoToast(`"${short}" נמחקה`, {
        onUndo: putBack,
        onExpire: () => {
          setGone(item.id, true);
          deleteItem(item, { keepalive: true })
            .then(() => pendingGone.delete(item.id))
            .catch((err) => {
              if (err?.status === 404) return; // a friend deleted it first
              putBack();
              TripPages.toast(err?.message ? `לא נמחקה: ${err.message}` : 'המחיקה לא הצליחה — התחנה חזרה למקומה');
            });
        },
      });
      return Promise.resolve();
    }

    // arrange-mode commit: the DOM order of each visible day, exactly as the drag
    // preview left it. Each day keeps its own set of hours and deals them back to
    // its stops in the new order (clocked first, same comparator as sortItems), so
    // the schedule's shape survives, only the content moves — and day+time+slot
    // sorting is guaranteed to reproduce the visual order that was committed.
    async function applyArrangement(layout) {
      const jobs = [];
      for (const { day, ids } of layout) {
        const stops = ids.map((id) => tripItems.find((it) => it.id === id)).filter(Boolean);
        // a flight leaves when it leaves: its hour is not one of those dealt around
        const fixed = (s) => !!(s.transit && s.transit.dep);
        const slots = stops.filter((s) => !fixed(s)).map((s) => s.time_label).sort(cmpTimeLabel);
        stops.forEach((s, i) => {
          const patch = {};
          if (s.day_number !== day) patch.day_number = day;
          const at = fixed(s) ? s.time_label : slots.shift();
          if (cmpTimeLabel(s.time_label, at)) patch.time_label = at;
          if (s.sort_order !== i) patch.sort_order = i;
          if (Object.keys(patch).length) jobs.push({ item: s, patch });
        });
      }
      if (!jobs.length) return;
      // all PATCHes first, ONE repaint after — painting between them would flash the
      // half-moved arrangement the drag preview has already replaced on screen
      const landed = [];
      let failed = null;
      try {
        for (const { item, patch } of jobs) {
          try {
            const updated = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${item.id}`, {
              method: 'PATCH', headers: canEditHeaders, body: JSON.stringify(patch),
            });
            landed.push(...landedMoves(updated));
            Object.assign(item, updated);
          } catch (err) {
            // a stop a friend deleted meanwhile leaves the list; the rest of the drag still counts
            if (err.status !== 404) { failed = err; break; }
            tripItems = tripItems.filter((x) => x !== item);
          }
        }
      } finally {
        sortItems();
        renderItinerary();
        updateAmbient();
        landedToast(landed);
      }
      if (failed) throw failed;
    }

    // a whole day dragged to another place in the days view: the server moves its stops,
    // costs, free-day picks and name (routes/trips.js …/days/order); the dates stay where
    // they are. Drawn at once, saved behind it, and 5s to put it back.
    async function reorderDays(order, { undo = true } = {}) {
      if (!(await ensureEditRights())) return;
      const to = new Map(order.map((from, i) => [from, i + 1]));
      const remap = (rows) => rows.forEach((r) => { if (to.has(r.day_number)) r.day_number = to.get(r.day_number); });
      const before = { items: tripItems.map((it) => [it, it.day_number]), exp: state.expenses.map((x) => [x, x.day_number]),
        titles: trip.day_titles, names: trip.day_names };
      const moveKeys = (o) => {
        if (!o) return o;
        const out = {};
        order.forEach((from, i) => { if (o[from]) out[i + 1] = o[from]; });
        return out;
      };
      remap(tripItems); remap(state.expenses);
      trip.day_titles = moveKeys(trip.day_titles); trip.day_names = moveKeys(trip.day_names);
      renderItinerary();
      try {
        const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/days/order`, {
          method: 'PUT', headers: canEditHeaders || {}, body: JSON.stringify({ order }),
        });
        trip.day_titles = r.day_titles || {}; trip.day_names = r.day_names || {};
      } catch (err) {
        before.items.forEach(([it, d]) => { it.day_number = d; });
        before.exp.forEach(([x, d]) => { x.day_number = d; });
        trip.day_titles = before.titles; trip.day_names = before.names;
        renderItinerary();
        alert(err.message || 'סדר הימים לא נשמר, אפשר לנסות שוב');
        return;
      }
      TRIPMAKER.track('days_reordered', { trip_id: trip.id, days: trip.days });
      if (!undo || typeof TMMotion === 'undefined') return;
      const moved = order.map((from, i) => [from, i + 1]).filter(([a, b]) => a !== b);
      const text = moved.length === 2 ? `יום ${moved[0][0]} ויום ${moved[1][0]} התחלפו` : 'סדר הימים השתנה';
      const back = order.map((_, i) => order.indexOf(i + 1) + 1);
      TMMotion.undoToast(text, { onUndo: () => reorderDays(back, { undo: false }) });
    }

    // − and + on a country's heading in "כל הימים" (Ofir, Dec 23: "כאילו את הכמות ימים"). The
    // number answers the finger at once; the days move when the finger rests, all the taps in
    // one go, and the server says where everything went (lib/trip-days.js).
    let stay = null; // { from, was, want, country, timer, saving, backs }
    const stayDays = (from, has) => (stay && stay.from === from ? stay.want : has);
    async function stepStay({ from, has, country }, step) {
      if (!canEditHeaders) { ensureEditRights(); return; }
      if (stay && stay.from !== from) {
        // another country's days are still on their way: they land first, and may push this one
        const first = stay;
        await saveStay();
        if (!first.backs) return;
        from = first.backs.reduce((d, b) => b.order.indexOf(d) + 1 || d, from);
      }
      if (!stay) stay = { from, was: has, want: has, country };
      const room = DATEPICKER.MAX_DAYS - trip.days;
      stay.want = Math.min(Math.max(stay.want + step, 1), stay.was + room);
      TripCalendar.paintStays();
      clearTimeout(stay.timer);
      if (!stay.saving) stay.timer = setTimeout(saveStay, 550);
    }
    function saveStay() {
      const s = stay;
      if (!s) return Promise.resolve();
      clearTimeout(s.timer);
      if (!s.saving) s.saving = moveStay(s).finally(() => { if (stay === s) stay = null; TripCalendar.paintStays(); });
      return s.saving;
    }
    async function moveStay(s) {
      let last = null;
      let folded = 0;
      let ordered = 0;
      let rounds = 0;
      // the taps that come while the days are moving go in the next round, and one line at
      // the end speaks for them all
      while (s.want !== s.was) {
        const asked = s.want;
        const r = await putStay({ from: s.from, was: s.was, days: asked });
        if (!r) break;
        s.backs = [...(s.backs || []), ...(r.back ? [r.back] : [])];
        s.was = asked;
        last = r; rounds++;
        folded += r.folded; ordered = Math.max(ordered, r.ordered);
        showStay(r);
      }
      if (!last || !s.backs.length) return;
      TRIPMAKER.track('country_days_set', { trip_id: trip.id, days: s.was, trip_days: trip.days, folded });
      if (typeof TMMotion === 'undefined') return;
      const where = rounds === 1 && last.into.length === 1 ? `ליום ${last.into[0]}` : 'לימים הסמוכים';
      const also = folded ? `${folded === 1 ? 'תחנה אחת עברה' : `${folded} תחנות עברו`} ${where}`
        : ordered ? (ordered === 1 ? 'הזמנה אחת זזה בתאריך' : `${ordered} הזמנות זזו בתאריך`)
          : trip.start_date ? `חוזרים ב-${dayDate(trip.days).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}` : '';
      TMMotion.undoToast(`${s.country}: ${s.was === 1 ? 'יום אחד' : `${s.was} ימים`}${also ? ` · ${also}` : ''}`, { ms: 8000, onUndo: async () => {
        for (const back of s.backs.slice().reverse()) {
          const r = await putStay({ back });
          if (!r) return;
          showStay(r);
        }
      } });
    }
    async function putStay(body) {
      try {
        const res = await fetch(`/api/trips/code/${trip.share_code}/days/stay`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json', ...(TRIPMAKER.token ? { Authorization: 'Bearer ' + TRIPMAKER.token } : {}), ...(canEditHeaders || {}) },
          body: JSON.stringify(body),
        });
        const r = await res.json().catch(() => ({}));
        if (res.ok) return r;
        alert(r.error || 'הימים לא נשמרו, אפשר לנסות שוב');
        if (r.stale) await loadTripInPlace(trip.share_code);
      } catch { alert('הימים לא נשמרו, אפשר לנסות שוב'); }
      return null;
    }
    // the trip as the server has it now, put on what is already on the page
    function showStay(r) {
      const at = (rows) => new Map(rows.map((x) => [x.id, x]));
      const [its, exp, hot] = [at(r.items), at(r.expenses), at(r.hotels)];
      tripItems.forEach((it) => { if (its.has(it.id)) it.day_number = its.get(it.id).day_number; });
      state.expenses.forEach((x) => { if (exp.has(x.id)) x.day_number = exp.get(x.id).day_number; });
      state.hotels.forEach((h) => { const n = hot.get(h.id); if (n) { h.night_start = n.night_start; h.night_end = n.night_end; } });
      Object.assign(trip, r.trip, { day_titles: r.trip.day_titles || {}, day_names: r.trip.day_names || {} });
      sortItems();
      TripCalendar.daysChanged(r.day);
      const chip = document.getElementById('days-chip');
      if (chip) chip.innerHTML = `<span class="dot">●</span> ${trip.days} ימים`;
      applyDates();
      updateAmbient();
    }

    async function moveStopToDay(id, day) {
      const it = tripItems.find((x) => x.id === id);
      if (!it || it.day_number === day) return;
      await saveItem(it, { day_number: day });
    }

    registerTripTools({ trip, state, canEdit, addItem, saveItem, deleteItem, items: () => tripItems });

    // one context for the calendar AND for the stop sheet the list view opens —
    // the sheet is the single details/edit surface for a stop in both views
    const calCtx = {
      trip, state, dayDate, weather: () => weatherByDate,
      canEdit: editMode,
      // a stop's own coordinates beat the trip's, so the picker searches near it
      bias: (it) => ({ lat: it?.lat ?? dests[0]?.lat, lon: it?.lon ?? dests[0]?.lon }),
      defaultArea: (day) => (multiDest() ? defaultAreaForDay(day) : tripDests[0]?.name || null),
      saveItem, addItem, deleteItem, softDelete,
      // "+ הוספת תחנה ליום N" at the end of a day: צפי, on that day (openDayAdd)
      // { rain: true }: the day's "צפוי גשם · חלופה מקורה" (trip-rain.js) — צפי already asking
      addStop: (day, o) => openDayAdd(day, o),
      // a lodging stop (the AI's, from before hotels were the hotels page's alone) moves
      // there: the server swaps every stop of that hotel for one stay, and the page opens
      // on its card (routes/trips.js …/to-hotel)
      stopToHotel: async (it, close) => {
        const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${it.id}/to-hotel`, {
          method: 'POST', headers: canEditHeaders || {},
        });
        const gone = new Set(r.removed || []);
        tripItems = tripItems.filter((x) => !gone.has(x.id));
        if (Array.isArray(r.hotels)) state.hotels = r.hotels;
        TRIPMAKER.track('lodging_stop_moved', { trip_id: trip.id, stops: gone.size });
        renderItinerary();
        updateAmbient();
        close();
        const night = r.hotel ? r.hotel.night_start : Math.min(Math.max(it.day_number, 1), trip.days - 1);
        if (night && trip.days >= 2) TripModals.openHotels(modalCtx, { focusNight: night });
      },
      // arrange mode (long-press drag) — the calendar views hand these to TripArrange
      arrangeCommit: applyArrangement, moveItemToDay: moveStopToDay,
      // the night panel rides along in the calendar's day view too, and it needs
      // the same edit/repaint hooks the modals use
      ensureEdit: () => ensureEditRights(),
      refresh: () => renderItinerary(),
      // group votes — the calendar's stop sheet casts them, its cards show the tally
      // extreme-weather watch on a stop (lib/weather-watch.js) — participants only, and
      // per person: the set is this traveller's own
      weatherWatch: {
        on: () => canEdit && !!TRIPMAKER.user,
        has: (id) => weatherWatched.has(id),
        set: async (id, on) => {
          const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${id}/weather-watch`, {
            method: 'PUT', body: JSON.stringify({ on }),
          });
          weatherWatched = new Set(r.watched || []);
        },
      },
      votes: {
        on: () => votesOn,
        html: (it) => voteHtml(it),
        tally: (it) => voteTallyHtml(it),
        cast: (id, v) => castVote(id, v),
      },
      multiDest: () => multiDest(),
      // the days view (trip-calendar.js renderDays): a day's own name, the days' order, and
      // צפי asked about one day
      saveDayTitle: async (day, title) => {
        if (!(await ensureEditRights())) throw new Error('');
        const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/day-titles`, {
          method: 'PUT', headers: canEditHeaders || {}, body: JSON.stringify({ day, title }),
        });
        trip.day_titles = r.day_titles || {};
        TRIPMAKER.track('day_title_set', { trip_id: trip.id, cleared: !title });
      },
      reorderDays: (order) => reorderDays(order),
      stepStay, stayDays,
      askDay: (day) => openDayAdd(day, { change: true }),
      // a typed name read for what it means (Ofir, Dec 15: a day renamed "דיסנילנד" should
      // become a Disneyland day; a name that only says the same day in other words changes
      // nothing). The server reads it (day-titles/judge); a name about another place is
      // handed to צפי as a change request, and the day changes only on the traveller's tap.
      judgeDayTitle: async (day, title, prev) => {
        // צפי's turn needs a signed-in editor (routes/ai.js /recs)
        if (!TRIPMAKER.user || typeof TripRecs === 'undefined') return { changes: false };
        return TRIPMAKER.api(`/api/trips/code/${trip.share_code}/day-titles/judge`, {
          method: 'POST', headers: canEditHeaders || {}, body: JSON.stringify({ day, title, prev }),
        });
      },
      proposeDay: async (ask) => {
        const r = await TripRecs.ask(ask, pageCtx, []);
        const p = r && r.payload;
        return p && ((p.ops && p.ops.length) || (p.actions && p.actions.length)) ? p : null;
      },
      applyDayPlan: async (day, focus, payload) => {
        const base = `/api/trips/code/${trip.share_code}/recs`;
        const r = await TRIPMAKER.api(`${base}/apply`, {
          method: 'POST', headers: canEditHeaders || {},
          body: JSON.stringify({ ops: payload.ops || [], actions: payload.actions || [] }),
        });
        if (r.items) pageCtx.replaceItems(r.items);
        if (r.side) pageCtx.applySide?.(r.side);
        const a = r.applied || {};
        const changed = (a.added + a.updated + a.removed + (a.actions || 0)) > 0;
        TRIPMAKER.track('day_title_rebuild', { trip_id: trip.id, day, changed });
        if (!changed) { TripPages.toast('היום כבר היה כך'); return r; }
        const back = async () => {
          try {
            const u = await TRIPMAKER.api(`${base}/undo`, {
              method: 'POST', headers: canEditHeaders || {},
              body: JSON.stringify({ undo: r.undo, undo_actions: r.undo_actions }),
            });
            if (u.items) pageCtx.replaceItems(u.items);
            if (u.side) pageCtx.applySide?.(u.side);
            TRIPMAKER.track('day_title_rebuild_undo', { trip_id: trip.id, day });
          } catch (err) { TripPages.toast((err && err.message) || 'הביטול לא הצליח — נסו שוב'); }
        };
        if (typeof TMMotion !== 'undefined') TMMotion.undoToast(`יום ${day} נבנה סביב ${focus}`, { onUndo: back });
        else TripPages.toast(`יום ${day} נבנה סביב ${focus}`, 'ok');
        return r;
      },
      // a day opened from the month grid: the page's switch moves to "לפי יום" with it
      onMode: (m) => {
        viewMode = m;
        markView(viewMode, true);
      },
    };
    // "צפוי גשם · להחליף עם יום N" under a wet day's header (trip-rain.js): one listener, both views
    if (typeof TripRain !== 'undefined') TripRain.bind(calCtx);
    // a ticket kept only on this phone (attached before tickets had a trip copy, or handed
    // to צפי in a chat) goes up for the rest of the trip's people, once the page has painted
    if (editMode && TRIPMAKER.user) {
      lateAfterPaint().then(() => window.TripTransit?.syncTickets?.(calCtx)).catch(() => {});
    }

    // the model's short name for each day (lib/day-names.js), asked once the page has
    // drawn and again after a change has left a day without one (a stop moved, the days
    // reordered); until it comes, the day reads a name off its own stops
    let namesTimer = null, namesBusy = false;
    function askDayNames() {
      clearTimeout(namesTimer);
      namesTimer = setTimeout(async () => {
        if (namesBusy || !tripItems.length || !TripCalendar.namesWanted(calCtx)) return;
        namesBusy = true;
        try {
          const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/day-names`, { method: 'POST' });
          if (r && r.day_names) { trip.day_names = r.day_names; TripCalendar.paintNames(calCtx); }
        } catch { /* the stops' own names stay */ } finally { namesBusy = false; }
      }, 1500);
    }

    let mapWaiting = null; // set while the page shows the embed instead of the trip's map

    // every existing call site funnels through here, so both views stay fresh
    function renderItinerary() {
      const monthBtn = viewToggle.querySelector('button[data-v="month"]');
      if (monthBtn) monthBtn.style.display = monthWanted() ? '' : 'none';
      if (viewMode === 'month' && !monthWanted()) viewMode = 'day';
      markView(viewMode, true);
      // the sidebar map lives outside #days-container, so this is its one repaint
      // hook — add/edit/delete/drag all pass through here (no-op before init)
      // a map hiccup must never keep the days from drawing
      // the stops of a build that finished on this page are what the map was waiting for:
      // until they landed it was a plain embed of the destination, and it stayed one
      try { if (mapWaiting) mapWaiting(); TripMap.refresh(); scheduleLocate(); } catch (e) { console.warn('map refresh', e); }
      TripCalendar.setMode(viewMode);
      TripCalendar.render(container, calCtx);
      askDayNames();
      // a stop added, moved, edited or deleted by hand arrives here exactly like one
      // the AI wrote — this is the funnel. The free days' picks are chosen around the
      // neighbouring days, so the server hears about the change from here too
      // (debounced, and a no-op when the itinerary is the same one as last time).
      TripDayRecs.sync();
      paintNextWeek();
      // the towns' Hebrew names, once; and the weather again when the route has come to
      // sleep somewhere else (a build that finished on this page, a day dragged)
      TripBases.load(state, () => { renderItinerary(); if (typeof TripTabs !== 'undefined') TripTabs.refresh(); });
      if (weatherFor && weatherFor !== weatherSpots()) {
        clearTimeout(weatherTimer);
        weatherTimer = setTimeout(() => { if (weatherFor !== weatherSpots()) loadWeather(currentDest); }, 2500);
      }
    }

    // A guest's trip lives in one browser. In the first week of the route opening before
    // any question (Nov 17-23), every stranger who got a built route was a guest, read it
    // for one to three minutes and left — none signed up, none came back, and nothing on
    // the route had told them it could be lost or offered a way to hold on to it: the
    // save card sits above the days, and the page lands below it. So the route offers it
    // where it is being read, after the first day: send it to friends (no account on
    // either side), or sign up and have it everywhere. Guests only, and gone for the session once dismissed.
    // It first offered "send it to myself on WhatsApp" (16 shows, no taps), then "add to
    // calendar" (about 15 shows in six days, no taps). Both are gone; what is left is
    // what somebody used: sending the route to friends.
    // The route goes to friends as a view link: no account on either side. Offered where
    // the builder actually is — the page lands on day 1, under the draft card.
    // The text goes out with a question, so the group answers instead of reacting with a
    // thumb; utm_content says which placement sent it, so arrivals are counted per button.
    const SHARED_KEY = 'tm_shared_' + trip.share_code;
    const markShared = () => { try { localStorage.setItem(SHARED_KEY, '1'); } catch { /* asked again later */ } };
    const shareTag = (surface) => `utm_source=trip_share&utm_content=${encodeURIComponent(surface || 'trip')}`;
    // api.whatsapp.com, not wa.me: wa.me's redirect turns every emoji into "\uFFFD" (seen Dec 12)
    const openWa = (text) => window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank', 'noopener');
    // Right after the build (and from the draft card) the maker hasn't gone over the route
    // yet, so asking the group "what do you think?" asks for a verdict on something the
    // sender hasn't read (Ofir, Dec 16). There it is an invitation to plan it together;
    // once the route is theirs (after edits, from the share panel) the question stays.
    const FRESH_SURFACES = new Set(['landing_prompt', 'draft_card']);
    const routeLine = (surface) => !canEdit ? 'שווה הצצה: המסלול המלא, יום אחרי יום 👇'
      : FRESH_SURFACES.has(surface) ? 'פתחתי לנו טיוטה לטיול, בואו נתכנן אותו ביחד 👇'
        : 'הכנתי לנו מסלול, יום אחרי יום. מה דעתכם? 👇';
    function sendRoute(surface) {
      TRIPMAKER.trackNow?.('trip_share', { via: 'whatsapp', kind: 'view', surface, code: trip.share_code, is_draft: !!trip.is_draft, role: canEdit ? 'editor' : 'viewer', guest: TRIPMAKER.isGuest() });
      markShared();
      openWa(`${trip.emoji || '🧭'} ${trip.title} · ${trip.days} ימים\n${routeLine(surface)}\n${location.origin}/trip/${trip.share_code}?${shareTag(surface)}`);
    }
    // co-planning: the invite link lets friends vote on stops and edit (they sign up on the way in)
    function sendInvite(surface) {
      if (!trip.invite_token) { sendRoute(surface); return; }
      TRIPMAKER.trackNow?.('trip_share', { via: 'whatsapp', kind: 'invite', surface, code: trip.share_code, is_draft: !!trip.is_draft, role: 'editor', guest: TRIPMAKER.isGuest() });
      markShared();
      openWa(`${trip.emoji || '🧭'} בואו לתכנן איתי את "${trip.title}"!\nנכנסים לקישור, נרשמים בשנייה, ואז מצביעים על התחנות ועורכים יחד:\n${location.origin}/trip/${trip.share_code}?join=${trip.invite_token}`);
    }
    // To themselves: the trip as theirs, on every device (lib/own-link.js). A guest's link holds
    // a key, so it goes only to them: never the friends' link, never in an event. An account
    // needs none, its link asks to sign in. The key is made while the sheet comes up, because a
    // phone opens WhatsApp only inside the tap itself.
    const selfLine = 'הקישור האישי שלי לטיול 👇';
    const ownKey = () => TRIPMAKER.api(`/api/trips/code/${trip.share_code}/own-link`, { method: 'POST' }).then((d) => d.key || '');
    function sendSelf(surface, key, late) {
      TRIPMAKER.trackNow?.('trip_sent_to_self', { surface, code: trip.share_code, days: trip.days, is_draft: !!trip.is_draft, guest: TRIPMAKER.isGuest() });
      const text = `${trip.emoji || '🧭'} ${trip.title} · ${trip.days} ימים\n${selfLine}\n${location.origin}/trip/${trip.share_code}#mine${key ? '=' + key : ''}`;
      // after a wait the browser may refuse a new window, and moving this one still opens the app
      if (late) location.href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(text);
      else openWa(text);
      sentSelf = true;
      syncDraftShare(); // it is no longer in this browser alone
    }
    let sentSelf = false; // on this page
    // One sheet for every "send it to the group" moment: the route landing, the second
    // edit. The first version (Dec 12) was a small floating card with one line of small
    // text over the route; it read like a toast, not like a question worth stopping for.
    // Now it is a real sheet: the page dims, צפי stands on top, a heading people read at
    // a glance, and the message itself as the group will get it, so "send" is not a leap.
    // For the maker the big green button sends it to themselves, and friends come second
    // (Dec 30 2026): 29 people saw this sheet in 45 days, 6 sent it to anyone, and 10 of 69
    // makers ever came back, most trips being a guest's in one browser. The friends' button is
    // the view link, nobody has to sign up; inviting them to edit stays in "חברים".
    // For a friend who edits, the group comes first, with the invite under it. "Not now" last.
    // Returns false when something else is up.
    const WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.3.6 4.5 1.8 6.4L3 29l7.2-1.9c1.8 1 3.8 1.5 5.8 1.5 7 0 12.7-5.6 12.7-12.6C28.7 8.6 23 3 16 3zm0 23.1c-1.9 0-3.7-.5-5.3-1.4l-.4-.2-4.3 1.1 1.1-4.2-.3-.4a10.4 10.4 0 0 1-1.6-5.5C5.2 9.8 10 5.1 16 5.1s10.8 4.7 10.8 10.5S21.9 26.1 16 26.1zm5.9-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.8.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 2.2.9 3 1 4.1.8.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4z"/></svg>';
    function shareSheet(surface, title, sub) {
      if (document.querySelector('.share-ask')) return false;
      if (document.body.classList.contains('page-open') || document.querySelector('.modal-backdrop.open, .ai-overlay')) return false;
      const self = isOwner;
      const invite = !self && canEdit && !!trip.invite_token;
      const key = self ? ownKey() : null;
      let ready = null; // the key, once it is here
      key?.then((k) => { ready = k; }, () => { /* asked again on the tap */ });
      const stops = tripItems.length;
      const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const prevFocus = document.activeElement;
      const el = document.createElement('div');
      el.className = 'share-ask';
      el.innerHTML = `
        <div class="sa-bg"></div>
        <div class="sa-sheet" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="sa-title">
          <button type="button" class="sa-x" aria-label="סגירה">✕</button>
          <img class="sa-tzafi" src="/img/tzafi/friend-aea7452c.webp" alt="" width="96" height="96" decoding="async">
          <h2 class="sa-title" id="sa-title">${title}</h2>
          <p class="sa-sub">${self ? 'שלחו לעצמכם, והמשיכו מכל מכשיר.' : sub}</p>
          <div class="sa-preview" aria-hidden="true">
            <div class="sa-bubble">
              <div class="sa-card">
                <span class="sa-card-emoji">${esc(trip.emoji || '🧭')}</span>
                <span class="sa-card-txt">
                  <b>${esc(trip.title)}</b>
                  <span>${trip.days} ימים${stops ? ` · ${stops} תחנות` : ''}</span>
                  <i>tripmaker.co.il</i>
                </span>
              </div>
              <span class="sa-msg">${esc(self ? selfLine : routeLine(surface))}</span>
              <span class="sa-time">✓✓</span>
            </div>
          </div>
          ${self ? `<button type="button" class="sa-send">${WA_ICON}<span>לשלוח לעצמי בוואטסאפ</span></button>
          <button type="button" class="sa-friends">לשלוח לחברים</button>`
          : `<button type="button" class="sa-send">${WA_ICON}<span>שלחו לחבורה בוואטסאפ</span></button>`}
          ${invite ? `<button type="button" class="sa-invite">
            <span class="sa-invite-ic" aria-hidden="true">👥</span>
            <span class="sa-invite-txt"><b>להזמין אותם להצביע ולערוך איתכם</b><span>נרשמים בשנייה ומצביעים על כל תחנה</span></span>
            <span class="sa-invite-go" aria-hidden="true">‹</span></button>` : ''}
          <button type="button" class="sa-later">לא עכשיו</button>
        </div>`;
      document.body.appendChild(el);
      document.body.classList.add('share-ask-up');
      requestAnimationFrame(() => { el.classList.add('in'); el.querySelector('.sa-sheet').focus({ preventScroll: true }); });
      TRIPMAKER.track?.('share_prompt_shown', { code: trip.share_code, days: trip.days, surface, invite, self });
      const onKey = (e) => { if (e.key === 'Escape') dismiss(); };
      const close = () => {
        document.removeEventListener('keydown', onKey);
        el.classList.remove('in'); document.body.classList.remove('share-ask-up');
        setTimeout(() => el.remove(), 320);
        try { prevFocus?.focus?.({ preventScroll: true }); } catch { /* focus stays where it is */ }
      };
      const dismiss = () => { TRIPMAKER.track?.('share_prompt_dismiss', { code: trip.share_code, surface }); close(); };
      document.addEventListener('keydown', onKey);
      el.querySelector('.sa-x').onclick = dismiss;
      el.querySelector('.sa-later').onclick = dismiss;
      el.querySelector('.sa-bg').onclick = dismiss;
      el.querySelector('.sa-send').onclick = async (ev) => {
        if (!self) { sendRoute(surface); close(); return; }
        if (ready !== null) { sendSelf(surface, ready); close(); return; }
        const b = ev.currentTarget;
        b.disabled = true;
        try { sendSelf(surface, await key.catch(ownKey), true); close(); } catch (err) {
          b.disabled = false;
          TripPages.toast?.(err.message || 'לא הצלחנו להכין את הקישור. נסו שוב', 'err');
        }
      };
      el.querySelector('.sa-friends')?.addEventListener('click', () => { sendRoute(surface); close(); });
      el.querySelector('.sa-invite')?.addEventListener('click', () => { sendInvite(surface + '_invite'); close(); });
      return true;
    }
    // The second change by hand is when a route becomes theirs, and the moment a group
    // has something to say about it. Asked once per trip, never after it was sent.
    let manualEdits = 0;
    let quietEdits = 0; // edits the page makes for them (the deck's ♥ and ✕ landing), not by them
    function noteEdit() {
      if (quietEdits || !canEdit || !tripItems.length || ++manualEdits !== 2) return;
      const KEY = 'tm_share_asked_edit_' + trip.share_code;
      // (nor after the sheet that greeted a fresh build: one ask per trip)
      try { if (localStorage.getItem(KEY) || localStorage.getItem('tm_share_asked_' + trip.share_code) || localStorage.getItem(SHARED_KEY)) return; } catch { return; }
      let tries = 0;
      const tryShow = () => {
        if (shareSheet('edit_nudge', 'המסלול מקבל צורה', 'רוצים לשמוע מה החבורה חושבת? שלחו להם, הם רואים הכל בלי להירשם.')) {
          try { localStorage.setItem(KEY, '1'); } catch { /* once per load then */ }
          return;
        }
        if (++tries < 30) setTimeout(tryShow, 2000); // an edit usually ends inside a modal
      };
      setTimeout(tryShow, 1500);
    }
    // The one-line "saved only in this browser" strip that sat after day 1 is gone: the
    // draft card at the top already offers the same two actions (save / send), and its
    // line now carries the warning for a guest. One invite instead of two on one screen.

    // A long trip is built a week at a time (routes/plan.js BUILD_WHOLE_MAX): the route
    // opens with its first week written and the rest of the month empty. Without a word
    // here that reads as a build that broke, and the way to the next week is two tabs
    // away in the chat — so the route itself says where it stands and offers the next
    // week in one tap. Only while the trip is still being planned, and only to an editor.
    // The rest of a long trip is built from here, without leaving the route. The first
    // version of this button opened the chat and its full-screen "building" overlay for
    // another two or three minutes; the one traveller who pressed it (Nov 26, 21 days in
    // Colombia, after waiting 178 s for the first week) left nine seconds later. So the
    // build now runs behind the page: the bar says which days are being written, the
    // days appear when they land, and it goes on to the next ones by itself until the
    // trip is whole. Leaving stops it after the days in flight, and the bar picks up
    // from wherever it stood.
    let restRun = null;   // { from, to } while a build is in flight
    const REST_STOP_KEY = 'tm_rest_stop_' + trip.share_code; // a build failed in this visit: no automatic retry
    let restNote = '';    // why it stopped, when it did not finish
    const firstEmptyDay = () => {
      const has = new Set(tripItems.map((it) => it.day_number));
      let d = 1;
      while (d <= trip.days && has.has(d)) d++;
      return d;
    };
    // Days are still owed while the build has not reached the end of a long trip. A saved
    // trip counts too (saving used to end the build for good, see routes/plan.js), but
    // there only while most of what is left is empty: a finished trip with one day
    // cleared on purpose is not an unfinished build.
    function restDue(first) {
      if (!(canEdit && trip.days > 10 && (trip.plan_state || {}).stage === 'done' && first > 1 && first <= trip.days)) return false;
      if ((trip.plan_state || {}).shape === 'outline') return false; // a frame is filled per leg, below
      if (trip.is_draft) return true;
      const has = new Set(tripItems.map((it) => it.day_number));
      let empty = 0;
      for (let d = first; d <= trip.days; d++) if (!has.has(d)) empty++;
      return empty >= Math.max(3, 0.7 * (trip.days - first + 1));
    }
    function paintNextWeek() {
      let bar = document.getElementById('next-week-bar');
      const first = firstEmptyDay();
      if (!restDue(first)) { bar?.remove(); return; }
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'next-week-bar';
        bar.className = 'next-week-bar';
        container.parentNode.insertBefore(bar, container);
      }
      bar.classList.toggle('is-building', !!restRun);
      if (restRun) {
        const span = restRun.from === restRun.to ? `יום ${restRun.from}` : `ימים ${restRun.from}–${restRun.to}`;
        bar.innerHTML = `
          <p><b>צפי בונה עכשיו את ${span}…</b> כבר בנויים ${new Set(tripItems.map((it) => it.day_number)).size} מתוך ${trip.days}. אפשר להמשיך לקרוא, הימים יופיעו כאן לבד.</p>
          <div class="nw-progress" role="progressbar" aria-label="בניית הימים הבאים"><span></span></div>`;
        return;
      }
      const left = trip.days - first + 1;
      bar.innerHTML = `
        <p><b>ימים 1–${first - 1} בנויים.</b> ${restNote ? TRIPMAKER.esc(restNote) : `נשארו עוד ${left} ימים: צפי בונה אותם ברקע, בזמן שאתם קוראים.`}</p>
        <button type="button" class="btn btn-amber" id="next-week-btn">✨ ${restNote ? 'לנסות שוב' : 'לבנות גם את שאר הימים'}</button>`;
      bar.querySelector('#next-week-btn').onclick = buildRest;
    }
    // the request can outlive the hops in front of the server (a proxy cuts at 100 s);
    // the route keeps going and writes the days, so a lost answer waits for them to show up
    async function waitForDay(day) {
      const until = Date.now() + 4 * 60 * 1000;
      while (Date.now() < until) {
        await new Promise((ok) => setTimeout(ok, 12000));
        try {
          const t = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}`);
          if ((t.items || []).some((it) => it.day_number === day)) return { items: t.items };
        } catch { /* the network may still be coming back */ }
      }
      return null;
    }
    // A trip of months is built as a frame (routes/plan.js LONG_TRIP_DAYS): legs, the move
    // between them and a few landmarks each. Each leg opens with its own line in the
    // route, and a leg's days are planned from there, when the traveller wants them —
    // a week at a time, around its landmarks, the days landing as they are written.
    const outlineLegs = () => {
      const ps = trip.plan_state || {};
      return ps.shape === 'outline' && Array.isArray(ps.areas) ? ps.areas.filter((a) => a.from <= trip.days) : [];
    };
    let legRun = null; // { from, to } of the days being planned now
    function legHeadHtml(day) {
      const leg = outlineLegs().find((a) => a.from === day);
      if (!leg) return '';
      const to = Math.min(leg.to, trip.days);
      const n = to - leg.from + 1;
      const count = new Map();
      for (const it of tripItems) count.set(it.day_number, (count.get(it.day_number) || 0) + 1);
      let open = false;
      // a leg is still a frame while any of its days is empty; planned days may be light on
      // purpose (one big trek), so the count of stops is not the test
      for (let d = leg.from; d <= to; d++) if (!count.get(d)) { open = true; break; }
      const busy = legRun && legRun.from >= leg.from && legRun.from <= to;
      const span = (a, b) => (a === b ? `יום ${a}` : `ימים ${a}–${b}`);
      const btn = !canEdit || !open ? ''
        : busy ? `<span class="leg-busy" role="status">מתכנן את ${span(legRun.from, legRun.to)}…</span>`
          : `<button type="button" class="btn btn-ghost leg-plan" data-from="${leg.from}" data-to="${to}">לתכנן את הימים</button>`;
      return `<div class="leg-head"><div class="leg-t"><b>${TRIPMAKER.esc(leg.area)}</b><span>${span(leg.from, to)} · ${n === 1 ? 'יום אחד' : `${n} ימים`}</span></div>${btn}</div>`;
    }
    async function planLeg(from, to) {
      if (legRun || restRun) return;
      const headers = await ensureEditRights();
      if (!headers) return;
      TRIPMAKER.track?.('leg_plan_tap', { code: trip.share_code, from, to, days: trip.days });
      let next = from;
      while (next <= to) {
        legRun = { from: next, to: Math.min(to, next + 6) };
        renderItinerary();
        let r = null;
        try {
          r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/plan/build`, {
            method: 'POST', body: JSON.stringify({ fill: true, range: { from: next, to } }),
          });
        } catch (err) {
          if (!(err && err.status === 409)) TripPages.toast?.((err && err.message) || 'התכנון נעצר באמצע', 'err');
          break;
        }
        if (r.state) trip.plan_state = r.state;
        const landed = r.part || legRun;
        legRun = null;
        pageCtx.replaceItems(r.items || []);
        TripPages.toast?.(`✓ ${landed.from === landed.to ? `יום ${landed.from}` : `ימים ${landed.from}–${landed.to}`} נוספו למסלול`, 'ok');
        if (!r.part || !r.part.more) break;
        next = r.part.to + 1;
      }
      legRun = null;
      renderItinerary();
    }

    // One page builds at a time. The same trip open in two tabs (or a tab that woke from
    // sleep beside a fresh one) used to run two of these loops, and the days came out
    // double; the browser's lock keeps the second page out, and the server refuses to
    // write a day twice as well (routes/plan.js).
    function buildRest(ev) {
      if (restRun) return null;
      if (navigator.locks && navigator.locks.request) {
        return navigator.locks.request('tm-rest-' + trip.share_code, { ifAvailable: true }, (lock) => {
          if (lock) return buildRestLoop(ev);
          if (ev !== 'auto') TripPages.toast?.('הימים כבר נבנים בחלון אחר של הטיול', 'ok');
          return null;
        }).catch(() => null);
      }
      return buildRestLoop(ev);
    }
    async function buildRestLoop(ev) {
      if (restRun) return;
      const auto = ev === 'auto';
      restNote = '';
      TRIPMAKER.track?.(auto ? 'rest_build_auto' : 'next_week_tap', { code: trip.share_code, from: firstEmptyDay(), days: trip.days });
      // The server writes all of it by itself, several weeks at once (routes/plan.js runRest),
      // also with this page closed; asked here, it answers each time days have landed, or
      // "still at it" (waiting) when none did for a while.
      const dayCount = () => new Set(tripItems.map((it) => it.day_number)).size;
      for (;;) {
        const from = firstEmptyDay();
        if (from > trip.days) break;
        restRun = { from, to: trip.days };
        paintNextWeek();
        const t0 = Date.now();
        const had = dayCount();
        let r = null;
        try {
          r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/plan/build`, { method: 'POST', body: JSON.stringify({ fill: true, wait: true }) });
        } catch (err) {
          if (err && (err.quota || (err.status && !err.relayed))) {
            restNote = err.quota ? `${err.message}. בינתיים אפשר להוסיף את ההמלצות שבכל יום.` : ((err && err.message) || 'הבנייה נעצרה.');
          } else {
            r = await waitForDay(from);
            if (!r) restNote = 'הבנייה נעצרה באמצע.';
          }
        }
        const seconds = Math.round((Date.now() - t0) / 1000);
        if (!r) {
          try { sessionStorage.setItem(REST_STOP_KEY, '1'); } catch { /* this load only */ }
          TRIPMAKER.track?.('rest_build_failed', { code: trip.share_code, from, seconds });
          break;
        }
        if (r.waiting) continue;
        if (r.state) trip.plan_state = r.state;
        restRun = null;
        pageCtx.replaceItems(r.items || []);
        const more = dayCount() - had;
        TRIPMAKER.track?.('rest_build', { code: trip.share_code, from, to: r.part ? r.part.to : trip.days, count: more, seconds, days: trip.days, auto });
        // a build that wrote nothing would ask for the same days forever. (It used to be the
        // first empty day that had to move: one day that came back without a stop ended a
        // three-week trip at day twelve, Dec 24 2026.)
        if (more <= 0) { restNote = 'הבנייה לא הוסיפה ימים חדשים.'; try { sessionStorage.setItem(REST_STOP_KEY, '1'); } catch { /* this load only */ } break; }
        // the days arrive under whatever is being read, so say so where the eyes are
        if (typeof TripPages !== 'undefined' && TripPages.toast) {
          TripPages.toast(firstEmptyDay() > trip.days ? `✓ כל ${trip.days} הימים בנויים` : more === 1 ? '✓ עוד יום נוסף למסלול' : `✓ עוד ${more} ימים נוספו למסלול`, 'ok');
        }
      }
      restRun = null;
      paintNextWeek();
      if (firstEmptyDay() <= trip.days) { renderItinerary(); TripDayRecs.sync({ force: true }); } // days left free after all get their ideas
    }
    const restComing = () => { // the days still empty are being written, or are about to be
      if (restRun) return true;
      if (restNote || !restDue(firstEmptyDay())) return false;
      try { return !sessionStorage.getItem(REST_STOP_KEY); } catch { return true; }
    };

    // lists longer than 2 days start folded — day 2 fades out into a reveal
    // button — so the page ends near the AI editor instead of ten screens down
    let listExpanded = false;
    function applyListCollapse() {
      const blocks = [...container.querySelectorAll('.day-block')];
      if (listExpanded || blocks.length <= 2) return;
      blocks.slice(2).forEach((b) => b.classList.add('day-folded'));
      blocks[1].classList.add('day-fade');
      // night panels sit between day blocks, not inside them — without this the
      // ones belonging to the folded days keep rendering under the fade, on
      // their own, below the last day anyone can see
      let past = false;
      for (const el of container.children) {
        if (el === blocks[1]) { past = true; continue; }
        if (past && (el.classList.contains('night-card') || el.classList.contains('night-booked'))) {
          el.classList.add('day-folded');
        }
      }
      const rest = blocks.length - 2;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'show-rest-btn';
      btn.textContent = rest === 1 ? '▾ לכל המסלול — עוד יום אחד' : `▾ לכל המסלול — עוד ${rest} ימים`;
      btn.onclick = () => { listExpanded = true; renderItinerary(); };
      container.appendChild(btn);
    }

    // lucide thumbs — stroke icons, currentColor, same convention as every control
    const VOTE_ICONS = {
      up: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
      down: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>',
    };
    const voteHtml = (it) => {
      if (!votesOn) return '';
      const v = votesByItem[it.id] || { up: 0, down: 0, my_vote: 0 };
      return `<span class="stop-votes">
        <button type="button" class="vote-btn${v.my_vote === 1 ? ' on' : ''}" data-id="${it.id}" data-v="1"
          title="בעד התחנה" aria-label="בעד התחנה">${VOTE_ICONS.up}${v.up ? `<b>${v.up}</b>` : ''}</button>
        <button type="button" class="vote-btn down${v.my_vote === -1 ? ' on' : ''}" data-id="${it.id}" data-v="-1"
          title="נגד התחנה" aria-label="נגד התחנה">${VOTE_ICONS.down}${v.down ? `<b>${v.down}</b>` : ''}</button>
      </span>`;
    };

    // read-only count for surfaces too small for buttons (calendar cards/chips)
    const voteTallyHtml = (it) => {
      if (!votesOn) return '';
      const v = votesByItem[it.id];
      if (!v || (!v.up && !v.down)) return '';
      return `<span class="vote-tally" title="הצבעות על התחנה">${v.up ? `<span class="vt-up${v.my_vote === 1 ? ' mine' : ''}">${VOTE_ICONS.up}${v.up}</span>` : ''}${v.down ? `<span class="vt-down${v.my_vote === -1 ? ' mine' : ''}">${VOTE_ICONS.down}${v.down}</span>` : ''}</span>`;
    };
    // same vote again takes it back; the server answers with the stop's fresh tally
    async function castVote(id, v) {
      const mine = (votesByItem[id] || {}).my_vote || 0;
      const next = mine === v ? 0 : v;
      votesByItem[id] = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/items/${id}/vote`, {
        method: 'PUT', headers: canEditHeaders || {}, body: JSON.stringify({ vote: next }),
      });
    }

    // ---- travel legs and the stops they put out of reach: public/js/trip-travel.js ----
    const travelCtx = () => ({ items: tripItems, canEdit: editMode, saveItem });

    function renderListView() {
      // every day is drawn, for everyone: an editor's free day carries the AI's picks
      // for it, a viewer's says it is free. A trip with no stops at all still reads as
      // one line to a viewer, not as N empty days.
      if (!tripItems.length && !editMode) {
        container.innerHTML = '<div class="empty-day glass" style="margin-top:20px;border-radius:var(--radius)">המסלול עדיין ריק. בעל הטיול עוד לא הוסיף תחנות.</div>';
        return;
      }
      const byDay = new Map();
      for (let d = 1; d <= trip.days; d++) byDay.set(d, []);
      for (const it of tripItems) {
        if (!byDay.has(it.day_number)) byDay.set(it.day_number, []);
        byDay.get(it.day_number).push(it);
      }
      const dayCosts = TripModals.plannedByDay(state);
      const cur = TripModals.curOf(state);
      container.innerHTML = [...byDay.keys()].sort((a, b) => a - b).map((day) => {
        const date = dayDate(day);
        const iso = date ? TRIPMAKER.isoDate(date) : null;
        const w = iso && weatherByDate[iso];
        const hotelLines = TripModals.dayHotelLines(state, day);
        const routeUrl = TRIPMAKER.mapsRouteUrl(byDay.get(day));
        return `${legHeadHtml(day)}
        <div class="day-block" data-day="${day}">
          ${TripCalendar.dayHeadHtml({ day, date, name: TripCalendar.dayName(calCtx, day).text, w, cost: editMode ? dayCosts[day] : null, cur, routeUrl, hotelLines, note: typeof TripRain !== 'undefined' ? TripRain.lineHtml(calCtx, day) : '' })}
          <div class="timeline tm-route" style="--day:${typeof TripMap !== 'undefined' && TripMap.dayColor ? TripMap.dayColor(day) : '#ff964a'}">
            ${byDay.get(day).map((it) => TripCalendar.stopCardHtml(calCtx, it, {
              cls: 'item-card tappable',
              attrs: `data-item-id="${it.id}"${it.category === 'נסיעה' ? ` data-ticon="${TripModals.travelIcon(it)}"` : ''}`,
              votes: voteHtml(it), del: editMode, area: multiDest(),
            })).join('')}
            ${editMode ? TripCalendar.addRowHtml(day) : ''}
            ${editMode ? TripDayRecs.blockHtml(day) : (byDay.get(day).length ? '' : '<div class="empty-day">יום פנוי</div>')}
          </div>
        </div>
        ${TripModals.nightCardHtml(state, day, { suggest: byDay.get(day).length > 0 })}`;
      }).join('');

      // night N is the night after day N, so the card lands between the two days
      // it separates — the suggestions inside load lazily as they scroll near.
      // Built inline rather than reusing modalCtx: that const is declared much
      // further down and a repaint can fire before it exists.
      TripModals.mountNightCards({
        state,
        ensureEdit: () => ensureEditRights(),
        refresh: () => renderItinerary(),
      }, container);

      // a tap anywhere on the card opens the stop sheet — the same details/edit
      // popover the calendar uses. One surface for a stop, whichever view it's in.
      // the closed-door marks, drawn over the cards once they exist — never blocking
      // the render, and a no-op when nothing is known (public/js/trip-hours.js)
      TripHours.apply(container, state.trip.share_code);
      TripPhotos.apply(container, state.trip.share_code); // same kind of pass: trip-photos.js

      container.querySelectorAll('.item-card.tappable').forEach((card) => {
        const open = (e) => {
          if (e.target.closest('.item-del') || e.target.closest('.stop-votes') || e.target.closest('.flight-rights') || e.target.closest('a')) return;
          TripCalendar.openStop(calCtx, +card.dataset.itemId);
        };
        card.addEventListener('click', open);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); }
        });
      });

      // vote taps — the repaint folds the fresh tally in
      container.querySelectorAll('.vote-btn').forEach((b) => {
        b.onclick = async () => {
          if (b.disabled) return;
          b.disabled = true;
          try {
            await castVote(+b.dataset.id, +b.dataset.v);
            renderItinerary();
          } catch (err) { alert(err.message); b.disabled = false; }
        };
      });

      if (editMode) {
        container.querySelectorAll('.item-del').forEach((b) => {
          b.onclick = () => {
            if (b.disabled) return;
            b.disabled = true;
            softDelete(tripItems.find((it) => it.id === +b.dataset.id));
          };
        });
        container.querySelectorAll('.day-add-stop').forEach((b) => {
          b.onclick = () => calCtx.addStop(+b.dataset.day);
        });
        container.querySelectorAll('.leg-plan').forEach((b) => {
          b.onclick = () => planLeg(+b.dataset.from, +b.dataset.to);
        });
      }
      applyListCollapse();
      TripTravel.apply(container, travelCtx());
      // what a delay on each flight is worth, once its day has come (flight-rights.js)
      if (window.FlightRights) FlightRights.apply(container, { trip: state.trip, items: tripItems });
      // long-press a card → jiggle & live drag; each day's timeline is a preview
      // surface, the day header still takes a plain drop (→ end of that day)
      TripArrange.attach(container, {
        canEdit: editMode,
        cards: '.item-card',
        idOf: (el) => +el.dataset.itemId,
        containers: '.day-block .timeline',
        dayOf: (el) => +(el.closest('.day-block')?.dataset.day),
        commit: applyArrangement,
        dayTargets: [{ selector: '.day-block', getDay: (el) => +el.dataset.day }],
        moveToDay: moveStopToDay,
        deleteStop: (id) => softDelete(tripItems.find((it) => it.id === id)),
        rerender: renderItinerary,
      });
    }

    // A build still being written when its screen was left (trip-plan.js exit: the button
    // "לטיול", the last card, a destination with no deck). The page opens as it stands and
    // the days come in the way a long trip's next week comes (routeBuilding, below).
    const BUILDING_KEY = 'tm_route_building_' + trip.share_code;
    let routeBuild = null;
    try {
      const m = JSON.parse(sessionStorage.getItem(BUILDING_KEY) || 'null');
      if (m && canEdit && Date.now() - m.t < 5 * 60 * 1000 && tripItems.length <= (m.count || 0)) routeBuild = m;
      else sessionStorage.removeItem(BUILDING_KEY);
    } catch { /* no mark */ }
    // The trip's first build (first-build.js). Under way: whoever opens the trip sees it being
    // built, its maker after a reload, on another device, a friend. Never started, or lost on
    // the way: its maker's page starts it. Either way nobody lands on a trip with nothing in
    // it. (#plan with no build yet is the build screen's own way in, trip-plan.js autobuild)
    const buildLost = !data.building && isOwner && canEdit && trip.is_draft && !!(trip.plan_state || {}).autobuild
      && (trip.plan_state || {}).stage !== 'done' && location.hash !== '#plan' && TRIPMAKER.aiOk();
    let firstBuild = !routeBuild && !tripItems.length && (data.building || buildLost)
      ? { why: data.building ? 'opened' : 'again' } : null;
    if (firstBuild && location.hash === '#plan') {
      history.replaceState(null, '', location.pathname + location.search);
      window.tmCurtainOff();
    }

    // a free day shows the AI's picks for it (trip-dayrecs.js) — wired before the first
    // paint so the blocks render as skeletons and fill in as the server answers
    TripDayRecs.init({
      trip, state, canEdit: editMode, addItem, rerender: renderItinerary,
      building: restComing,
      defaultArea: (day) => (multiDest() ? defaultAreaForDay(day) : (tripDests[0]?.name || trip.destination || null)),
      // a brand new trip opening on its planning chat has nothing to recommend around
      // yet: the picks wait there for the basics and start the moment they land, with
      // the areas and the flights the conversation just settled (trip-plan.js)
      // ...and the days the build is writing right now are not free: the picks wait for it
      hold: !!routeBuild || !!firstBuild || (trip.is_draft && editMode && !(trip.plan_state || {}).basics && location.hash === '#plan'),
    });
    renderItinerary();

    // ---- participants: who edits the trip, the invite link, and publishing ----
    // "privileged" = a participant, or someone holding an invite link who's one signup
    // away from becoming one. Plain viewers never see these tools.
    const privileged = canEdit || !!inviteToken;

    // signup gate for invite holders: register/login, redeem the invite, reload unlocked
    function requireSignup(mode = 'register') {
      openAuthModal(async () => {
        await redeemInvite();
        location.reload();
      }, mode, 'join_invited_trip');
    }

    // one gate for every edit-protected action (stops, hotels, budget)
    async function ensureEditRights() {
      if (canEditHeaders) return canEditHeaders;
      if (inviteToken) requireSignup();
      return null;
    }

    const participantsBtn = document.getElementById('participants-btn');
    participantsBtn.style.display = privileged ? '' : 'none';
    // the menu button and the hero chip both read the same count: a trip that already
    // has co-planners shows "N משתתפים", a solo trip keeps the invitation to add some
    const PARTICIPANTS_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/></svg>';
    function renderParticipantsLabels() {
      const many = participants.length > 1;
      document.getElementById('participants-label').textContent =
        many ? `${participants.length} משתתפים` : 'משתתפים';
      const chip = document.getElementById('participants-chip');
      // alone, the chip was one more invite before the first day; the חברים tab is the way in
      chip?.classList.toggle('is-solo', !many);
      if (chip) chip.innerHTML = `${PARTICIPANTS_ICON} ${many ? `${participants.length} משתתפים` : 'הוספת משתתפים'}`;
    }
    renderParticipantsLabels();
    participantsBtn.onclick = () => (canEdit ? openParticipants() : requireSignup());

    // ---- the dates slot in the hero row ----
    // Dates are optional in the wizard, and a trip without them is half a plan: the
    // days carry no weekday, the forecast can't line up with them, nights can't be
    // booked against real check-in dates and there's nothing to export to a calendar.
    // So when they're missing a planner gets a badge in the very slot the range will
    // occupy — setting them swaps the badge for the chip in place, nothing else moves.
    const CAL_PLUS_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="M16 19h6"/><path d="M19 16v6"/></svg>';

    function renderDateChip() {
      document.getElementById('dates-chip')?.remove();
      if (!trip.start_date && !privileged) return; // a viewer never sees the empty slot
      // a viewer's chip is plain text; a planner's is the way back into the calendar,
      // because a date typed a month ago is exactly the kind of thing that moves
      const el = document.createElement(trip.start_date && !canEdit ? 'span' : 'button');
      el.id = 'dates-chip';
      if (trip.start_date) {
        el.className = 'chip';
        const range = trip.end_date
          ? `${heDate(trip.start_date)} – ${heDate(trip.end_date)}` : heDate(trip.start_date);
        el.innerHTML = `<span class="dot">●</span> ${range}`;
        if (canEdit) {
          el.type = 'button';
          el.classList.add('chip-edit');
          el.title = 'שינוי תאריכי הטיול';
          el.onclick = () => openDates();
        }
      } else {
        el.type = 'button';
        el.className = 'chip chip-action';
        el.innerHTML = `${CAL_PLUS_ICON} קבעו תאריכים`;
        el.title = 'הטיול עדיין בלי תאריכים — לחיצה קובעת מתי יוצאים';
        el.onclick = () => (canEdit ? openDates() : requireSignup());
      }
      document.getElementById('code-chip').before(el);
      // the length is the other half of "when": the days chip, for an editor, opens the
      // one place that changes it (2026-12-16 — it was the chat alone, up to 60 days)
      const daysChip = document.getElementById('days-chip');
      if (daysChip && canEdit && !daysChip.classList.contains('chip-edit')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'days-chip';
        btn.className = 'chip chip-edit';
        btn.title = 'שינוי מספר הימים';
        btn.innerHTML = daysChip.innerHTML;
        btn.onclick = () => openLength();
        daysChip.replaceWith(btn);
      }
    }
    renderDateChip();

    let datesPicker = null;  // both built with the panel, reused every time it re-opens
    let datesHint = null;
    // The same calendar the wizard uses, with one difference that matters: there a
    // range decides how long the trip is, here the trip is already that long and its
    // stops are pinned to those days. So a click sets the departure and the return
    // paints itself in — the length is the itinerary's, not the picker's, to change.
    function openDates() {
      let wrap = document.getElementById('dates-modal');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'dates-modal';
        wrap.className = 'modal-backdrop';
        wrap.innerHTML = `
          <div class="modal glass">
            <button class="modal-close" aria-label="סגירה">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
            <h2>מתי יוצאים?</h2>
            <div class="field">
              <label>יום היציאה</label>
              <div id="dates-cal"></div>
              <div class="dest-hint" id="dates-end-hint"></div>
            </div>
            <div class="form-error" id="dates-error"></div>
            <button class="btn btn-amber btn-lg" id="dates-save" style="width:100%;justify-content:center">שמירת התאריכים</button>
          </div>`;
        document.body.appendChild(wrap);
        const hint = wrap.querySelector('#dates-end-hint');
        const err = wrap.querySelector('#dates-error');
        const close = () => wrap.classList.remove('open');
        wrap.querySelector('.modal-close').onclick = close;
        wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && wrap.classList.contains('open')) close();
        });
        // the return date in words under the calendar, so it's read rather than
        // counted off the painted band
        // ux-rules R16 and R10: no line explaining the calendar (the painted days say it),
        // and the save button waits for a day instead of answering a tap with an error
        const showRange = ({ start, end }) => {
          hint.textContent = !start ? ''
            : `${trip.days} ימים · חוזרים ב-` + DATEPICKER.parse(end)
              .toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
          const save = document.getElementById('dates-save');
          if (save) save.disabled = !start;
        };
        datesHint = showRange;
        datesPicker = DATEPICKER.create(wrap.querySelector('#dates-cal'), {
          fixedDays: () => trip.days, // the length may change while the sheet is closed
          onChange: (v) => { err.textContent = ''; showRange(v); },
        });

        const saveBtn = wrap.querySelector('#dates-save');
        saveBtn.onclick = async () => {
          err.textContent = '';
          const picked = datesPicker.value().start;
          if (!picked) { err.textContent = 'בחרו את יום היציאה בלוח'; return; }
          const headers = await ensureEditRights();
          if (!headers) return;
          saveBtn.disabled = true;
          try {
            const updated = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/dates`, {
              method: 'PUT', headers, body: JSON.stringify({ start_date: picked }),
            });
            Object.assign(trip, updated);
            TRIPMAKER.track('trip_dates_set', { trip_id: trip.id, days: trip.days });
            close();
            applyDates();
          } catch (e) { err.textContent = e.message; }
          saveBtn.disabled = false;
        };
      }
      // no past-date guard: a trip already under way, or one being written up after
      // the fact, has dates too — this is about filling them in, not about the future
      datesPicker.set(trip.start_date ? TRIPMAKER.isoDate(new Date(trip.start_date)) : null);
      datesHint(datesPicker.value());
      wrap.querySelector('#dates-error').textContent = '';
      wrap.classList.add('open');
    }

    // How long the trip is, changed in place. Longer: empty days at the end. Shorter:
    // the server answers what would go (stops, a hotel) and the button turns into the
    // one that cuts them — nothing leaves the trip without being named first.
    function openLength() {
      let wrap = document.getElementById('length-modal');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'length-modal';
        wrap.className = 'modal-backdrop';
        wrap.innerHTML = `
          <div class="modal glass">
            <button class="modal-close" aria-label="סגירה">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
            <h2>כמה ימים?</h2>
            <div class="field">
              <div class="stepper">
                <button type="button" class="step-btn" id="length-minus" aria-label="יום אחד פחות">−</button>
                <input id="length-days" type="number" min="1" max="${DATEPICKER.MAX_DAYS}" inputmode="numeric" aria-label="מספר הימים">
                <button type="button" class="step-btn" id="length-plus" aria-label="יום אחד יותר">+</button>
              </div>
              <div class="dest-hint" id="length-hint"></div>
            </div>
            <div class="form-error" id="length-error"></div>
            <button class="btn btn-amber btn-lg" id="length-save" style="width:100%;justify-content:center">שמירה</button>
          </div>`;
        document.body.appendChild(wrap);
        const box = wrap.querySelector('#length-days');
        const hint = wrap.querySelector('#length-hint');
        const err = wrap.querySelector('#length-error');
        const save = wrap.querySelector('#length-save');
        const close = () => wrap.classList.remove('open');
        wrap.querySelector('.modal-close').onclick = close;
        wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) close(); });
        let cut = false; // the server named what a shorter trip loses, and the button now cuts it
        const val = () => Math.min(Math.max(parseInt(box.value, 10) || 1, 1), DATEPICKER.MAX_DAYS);
        const reset = () => {
          cut = false;
          err.textContent = '';
          save.className = 'btn btn-amber btn-lg';
          save.textContent = 'שמירה';
          const n = val();
          hint.textContent = trip.start_date
            ? 'חוזרים ב-' + dayDate(n)
              .toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' })
            : '';
        };
        wrap._reset = reset;
        const step = (d) => { box.value = String(Math.min(Math.max(val() + d, 1), DATEPICKER.MAX_DAYS)); reset(); };
        wrap.querySelector('#length-minus').onclick = () => step(-1);
        wrap.querySelector('#length-plus').onclick = () => step(1);
        box.oninput = reset;
        box.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save.click(); } };
        save.onclick = async () => {
          const n = val();
          box.value = String(n);
          if (n === trip.days) { close(); return; }
          const headers = await ensureEditRights();
          if (!headers) return;
          save.disabled = true;
          err.textContent = '';
          try {
            const res = await fetch(`/api/trips/code/${trip.share_code}/length`, {
              method: 'PUT', headers: { 'Content-Type': 'application/json', ...(TRIPMAKER.token ? { Authorization: 'Bearer ' + TRIPMAKER.token } : {}), ...headers },
              body: JSON.stringify({ days: n, drop: cut }),
            });
            const body = await res.json().catch(() => ({}));
            if (res.status === 409 && body.conflict) {
              const c = body.conflict;
              const parts = [];
              if (c.stops) parts.push(c.stops === 1 ? 'תחנה אחת' : `${c.stops} תחנות`);
              const hotels = (c.hotels || []).length + (c.trimmed || []).length;
              if (hotels) parts.push(hotels === 1 ? 'לינה אחת' : `${hotels} לינות`);
              const from = n + 1;
              err.textContent = `בימים ${from}–${trip.days} יש ${parts.join(' ו')}. קיצור הטיול ימחק אותן.`;
              cut = true;
              save.className = 'btn btn-danger btn-lg';
              save.textContent = 'לקצר ולמחוק אותן';
            } else if (!res.ok) {
              err.textContent = body.error || 'לא הצלחנו לשמור. נסו שוב.';
            } else {
              const dropped = cut;
              const prev = trip.days;
              close();
              TRIPMAKER.track('trip_length_set', { trip_id: trip.id, days: n, prev, dropped });
              if (dropped) { await loadTripInPlace(trip.share_code); return; }
              Object.assign(trip, body);
              const chip = document.getElementById('days-chip');
              if (chip) chip.innerHTML = `<span class="dot">●</span> ${trip.days} ימים`;
              applyDates();
              updateAmbient();
            }
          } catch (e) { err.textContent = 'לא הצלחנו לשמור. נסו שוב.'; }
          save.disabled = false;
        };
      }
      wrap.querySelector('#length-days').value = String(trip.days);
      wrap._reset();
      wrap.classList.add('open');
    }

    // everything that was waiting for real dates, in one pass: the hero chip, the day
    // headers and calendar cells, the calendar export, and a forecast that can now
    // line itself up with the trip's own days
    function applyDates() {
      // day 2 is a different weekday now, and the closed-door marks were judged by the old one
      TripHours.invalidate();
      renderDateChip();
      tuneCard.datesSet?.();
      renderItinerary();
      wireIcsButton();
      if (currentDest) loadWeather(currentDest);
    }

    // hero badge next to the "X ימים" chip: pull co-planners in from the top of
    // the page — clicking opens the participants screen
    if (privileged) {
      const pChip = document.createElement('button');
      pChip.type = 'button';
      pChip.id = 'participants-chip';
      pChip.className = 'chip chip-action';
      document.getElementById('trip-meta').appendChild(pChip);
      renderParticipantsLabels();
      pChip.onclick = () => (canEdit ? openParticipants() : requireSignup());
    }

    const inviteLink = () => `${location.origin}/trip/${trip.share_code}?join=${trip.invite_token}`;

    // stroke icons for the participants modal — currentColor keeps them in step
    // with row hover, danger tints and disabled states
    const PT_ICON = {
      leave: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg>',
      remove: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    };

    function renderParticipantsList(wrap) {
      const me = TRIPMAKER.me();
      wrap.querySelector('#pt-count').textContent = participants.length;
      wrap.querySelector('#participants-list').innerHTML = participants.map((p) => {
        const self = p.id === me;
        const action = self ? 'עזיבת הטיול' : `הסרת ${p.name} מהטיול`;
        return `
        <div class="pt-row${p.is_owner ? ' owner' : ''}">
          <span class="pt-avatar">${TRIPMAKER.esc((String(p.name || '?').trim()[0] || '?').toUpperCase())}</span>
          <span class="pt-id">
            <span class="pt-name"><span class="pt-name-t">${TRIPMAKER.esc(p.name)}</span>${self ? '<span class="pt-me">אני</span>' : ''}</span>
            <span class="pt-role">${p.is_owner ? 'מארגן הטיול' : 'עורך את הטיול'}</span>
          </span>
          ${p.is_owner ? '' : `<button type="button" class="pt-remove" data-id="${p.id}"
            title="${TRIPMAKER.esc(action)}" aria-label="${TRIPMAKER.esc(action)}">${self ? PT_ICON.leave : PT_ICON.remove}</button>`}
        </div>`;
      }).join('') + devices.map((d) => `
        <div class="pt-row">
          <span class="pt-avatar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg></span>
          <span class="pt-id">
            <span class="pt-name"><span class="pt-name-t">מכשיר נוסף שלכם</span></span>
            <span class="pt-role">נפתח מהקישור האישי, ${new Date(d.added_at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}</span>
          </span>
          <button type="button" class="pt-remove" data-id="${+d.id}" data-device="1" title="הסרת המכשיר" aria-label="הסרת המכשיר">${PT_ICON.remove}</button>
        </div>`).join('');
      wrap.querySelectorAll('.pt-remove').forEach((b) => {
        b.onclick = async () => {
          const uid = +b.dataset.id;
          const self = uid === me;
          if (!confirm(b.dataset.device ? 'להסיר את המכשיר? הטיול ייפתח בו רק לצפייה, והקישור האישי ששלחתם יפסיק לעבוד' : self
            ? 'לעזוב את הטיול? אפשר תמיד לחזור עם קישור הזמנה'
            : 'להסיר את המשתתף? הוא יאבד את הרשאת העריכה')) return;
          try {
            await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/participants/${uid}`, { method: 'DELETE' });
            if (self) { location.reload(); return; }
            if (b.dataset.device) devices = devices.filter((d) => d.id !== uid);
            else participants = participants.filter((p) => p.id !== uid);
            renderParticipantsLabels();
            renderParticipantsList(wrap);
          } catch (e) { alert(e.message); }
        };
      });
    }

    let syncPushSection = null; // set when the modal is first built

    function openParticipants() {
      let wrap = document.getElementById('participants-modal');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'participants-modal';
        wrap.className = 'modal-backdrop';
        wrap.innerHTML = `
          <div class="modal glass modal-people">
            <div class="pm-head">
              <button class="modal-close" aria-label="סגירה">
                <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
              <h2>מי מתכנן את הטיול</h2>
            </div>
            <div class="pm-body">
              <section class="pm-sec">
                <div class="pm-sec-head">
                  <span class="pm-sec-title">משתתפים</span>
                  <span class="pm-count" id="pt-count"></span>
                </div>
                <div id="participants-list" class="pt-list"></div>
              </section>

              <section class="pm-sec pm-invite">
                <div class="pm-sec-head"><span class="pm-sec-title">הזמנת חברים</span></div>
                <div class="pm-actions">
                  <button type="button" class="btn btn-amber" id="invite-wa">
                    <svg class="wa-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                    שליחה בוואטסאפ</button>
                  <button type="button" class="btn btn-ghost" id="invite-copy">
                    <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                    העתקת קישור</button>
                </div>
                <div class="copy-feedback" id="invite-feedback" role="status"></div>
                <div class="pm-quiet-row">
                  <button type="button" class="pm-quiet" id="invite-regen">
                    <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
                    חידוש הקישור</button>
                </div>
              </section>

              <!-- notifications live next to the invite: the moment you send one is
                   exactly when you want to know whether anyone walked through it -->
              <section class="pm-sec pm-notif" id="push-sec" style="display:none">
                <label class="pm-setting" for="push-toggle">
                  <span class="pm-setting-ic">${PUSH_BELL}</span>
                  <span class="pm-setting-text">
                    <span class="pm-setting-title">התראות על הטיול</span>
                    <span class="pm-setting-desc" id="push-desc">שנדע לכם כשחבר מצטרף לתכנון או משנה משהו במסלול</span>
                  </span>
                  <span class="pm-switch">
                    <input type="checkbox" id="push-toggle">
                    <span class="pm-switch-track" aria-hidden="true"><span class="pm-switch-knob"></span></span>
                  </span>
                </label>
              </section>
            </div>
          </div>`;
        document.body.appendChild(wrap);
        wrap.querySelector('.modal-close').onclick = () => wrap.classList.remove('open');
        wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.classList.remove('open'); });

        const flash = (msg) => {
          const el = wrap.querySelector('#invite-feedback');
          el.textContent = msg;
          setTimeout(() => { el.textContent = ''; }, 2500);
        };
        wrap.querySelector('#invite-wa').onclick = () => sendInvite('invite_panel');
        wrap.querySelector('#invite-copy').onclick = async () => {
          await TRIPMAKER.copy(inviteLink());
          flash('קישור ההזמנה הועתק! ✓');
        };
        wrap.querySelector('#invite-regen').onclick = async (e) => {
          if (!confirm('לחדש את קישור ההזמנה? מי שקיבל את הקישור הישן ועוד לא נרשם — לא יוכל להצטרף איתו')) return;
          const btn = e.currentTarget;
          btn.disabled = true;
          try {
            const r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/invite/regenerate`, { method: 'POST' });
            trip.invite_token = r.invite_token;
            flash('נוצר קישור חדש ✓');
          } catch (err) { alert(err.message); }
          btn.disabled = false;
        };

        // the switch reflects the browser's real subscription state, not a stored
        // preference — permission can be revoked in site settings at any time
        const pushSec = wrap.querySelector('#push-sec');
        const pushToggle = wrap.querySelector('#push-toggle');
        const pushDesc = wrap.querySelector('#push-desc');
        syncPushSection = async () => {
          // a screen about people: the switch is here only once there is someone else on
          // the trip to hear about, and only when it can be switched (a greyed switch with
          // install steps under it was the loudest thing on a trip of one; weak-screens 26.12)
          const st = await TRIPMAKER_PUSH.state();
          if (participants.length < 2 || TRIPMAKER_PUSH.needsInstall || st === 'blocked' || st === 'unavailable') { pushSec.style.display = 'none'; return; }
          pushSec.style.display = '';
          pushToggle.disabled = false;
          pushToggle.checked = st === 'on';
          pushDesc.textContent = 'שנדע לכם כשחבר מצטרף לתכנון או משנה משהו במסלול';
        };
        pushToggle.onchange = async () => {
          pushToggle.disabled = true;
          try {
            if (pushToggle.checked) await TRIPMAKER_PUSH.enable();
            else await TRIPMAKER_PUSH.disable();
            localStorage.setItem('tm_push_asked', '1'); // decided here — don't ask again elsewhere
          } catch (err) {
            pushDesc.textContent = err.message;
          }
          await syncPushSection();
        };
      }
      renderParticipantsList(wrap);
      syncPushSection?.();
      wrap.classList.add('open');
    }

    // co-planners get asked once, from a card of ours, whether to be told when
    // someone joins — never a bare browser prompt on load
    if (canEdit) offerPushOptIn(document.querySelector('.action-bar'));

    // bottom banner for invite holders who aren't signed in yet: they can look
    // around freely, and one quick signup makes them a participant
    if (inviteToken && !canEdit && !TRIPMAKER.account()) {
      const banner = document.createElement('div');
      banner.className = 'join-banner glass';
      banner.innerHTML = `
        <span class="jb-text">הוזמנתם להשתתף בטיול! נרשמים במהירות — ומתכננים אותו יחד</span>
        <button type="button" class="btn btn-amber jb-cta">הרשמה מהירה</button>`;
      document.body.appendChild(banner);
      banner.querySelector('.jb-cta').onclick = () => requireSignup('register');
    }

    // ---- the handover to the smart agent ----
    // There used to be a card under the itinerary whose whole job was to say "the agent
    // is over there" — a paragraph, a button, and a second thing to scroll past on the
    // way down the trip. The ask bar below does the same handover from where the thumb
    // already is, and the dock's tab is one tap away, so the card was two ways of saying
    // the same thing and is gone. This is the handover itself, which both of them use.
    // a draft talks to the agent in תכנון; once the trip is saved that tab is המלצות —
    // same AI, same change cards, so the button follows whichever one this trip has
    // (the condition is the one the pages are registered under, further down)
    const agentPage = () => (trip.is_draft && canEdit ? 'plan' : 'recs');
    // opens the agent's chat; with `message`, that message is sent as the chat's next
    // turn the moment it can take one, so the traveller lands on a conversation already
    // under way (`from` names which control asked). The chat reads a change request
    // from the words themselves — there is no mode to set first.
    async function openAgent(message, from) {
      const page = agentPage();
      TRIPMAKER.track?.('ai_agent_open', { code: trip.share_code, page, from, with_message: !!message });
      // open first, say second: the page paints fresh on open, and only the chat that
      // is on screen may take the handover
      await TripLate.start(); // the chat's code (trip-plan.js, chat-ui.js) comes after the itinerary
      TripPages.open(page);
      if (message) (page === 'plan' ? TripPlan : TripRecs).say(message);
    }
    // ---- "+ הוספת תחנה ליום N" (2026-12-14): the row at the end of a day opens צפי on
    // that day rather than the blank form — the composer already says "תוסיף ליום N ",
    // three chips fitted to the day finish the sentence in one tap, and the form is one
    // small link away for whoever knows exactly what to add. The ask is an ordinary
    // chat turn (same quota, same messages). When a new stop lands on that day, the
    // chat closes and the page shows it, lit for a moment.
    let dayAddWatch = null; // { day, ids, until }
    function dayAddChips(day) {
      const stops = tripItems.filter((it) => it.day_number === day && it.category !== 'נסיעה' && it.category !== 'לינה');
      const last = stops[stops.length - 1];
      const city = townOfDay(day) || last?.area || (pageCtx.defaultArea ? pageCtx.defaultArea(day) : null) || '';
      const inCity = city ? ` ב${city}` : '';
      const short = (s) => { const t = String(s || '').split(/[—–(]/)[0].trim(); return t.length > 18 ? `${t.slice(0, 17)}…` : t; };
      const date = dayDate(day);
      const w = date && weatherByDate[TRIPMAKER.isoDate(date)];
      const wet = w && ((w.code >= 51 && w.code <= 67) || w.code >= 80);
      const chips = [{ label: 'מקום לאכול בערב', ask: `מקום טוב לאכול בערב${inCity}` }];
      chips.push(last
        ? { label: `משהו ליד ${short(last.title)}`, ask: `משהו שווה ליד ${last.title}` }
        : { label: 'אטרקציה מרכזית', ask: `אטרקציה מרכזית${inCity}` });
      chips.push(wet
        ? { label: 'אטרקציה בגשם', ask: `אטרקציה מקורה ליום גשום${inCity}` }
        : { label: 'פינה פחות תיירותית', ask: `פינה פחות תיירותית${inCity}` });
      return chips;
    }
    async function openDayAdd(day, { rain = false, change = false } = {}) {
      // no AI, their word: the row adds a stop, so it opens the form that adds one
      if (!rain && !change && TRIPMAKER.aiDeclined()) { TripCalendar.openNewStop(calCtx, day); return; }
      await TripLate.start(); // the sheet is a chat with צפי: chat-ui.js and trip-plan.js come after the itinerary
      // from the days view's ✦: anything about that day, not only a stop to add
      const prefix = change ? `ביום ${day} ` : `תוסיף ליום ${day} `;
      const date = dayDate(day);
      const stops = tripItems.filter((it) => it.day_number === day && it.category !== 'נסיעה');
      const city = townOfDay(day) || stops[stops.length - 1]?.area || (pageCtx.defaultArea ? pageCtx.defaultArea(day) : null) || '';
      dayAddWatch = { day, ids: new Set(tripItems.map((it) => it.id)), until: Date.now() + 15 * 60 * 1000 };
      TRIPMAKER.track?.('ai_agent_open', { code: trip.share_code, page: 'day-add', from: 'day-add' });
      const dateText = date ? date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
      // the sheet's title says the one thing it is for: adding a stop, changing the day
      // (from the days view's ✦), or a covered swap for a rainy day
      const name = TripCalendar.dayName ? TripCalendar.dayName(calCtx, day).text : '';
      const dayLabel = `יום ${day}${name ? ` · ${name}` : ''}`;
      const mode = rain ? { title: `חלופה ליום גשום · ${dayLabel}`, sub: dateText, ask: `חלופה מקורה ליום ${day}` }
        : change ? { title: dayLabel, sub: dateText ? `${dateText} · מה לשנות ביום הזה?` : 'מה לשנות ביום הזה?', ask: `מה לשנות ביום ${day}`, manualLabel: 'להוסיף תחנה ידנית' }
        : { title: `הוספת תחנה · ${dayLabel}`, sub: dateText, ask: `מה להוסיף ליום ${day}` };
      TripRecs.dayAdd(pageCtx, {
        day, city, dateText, ...mode,
        text: rain ? `${prefix}חלופה מקורה ליום גשום${city ? ` ב${city}` : ''}, קרוב לשאר התחנות של היום` : prefix,
        autoSend: rain,
        chips: change
          ? [
            { label: 'יום רגוע יותר', text: `${prefix}תוריד תחנה או שתיים, שיהיה יום רגוע יותר` },
            { label: 'להחליף תחנה', text: `${prefix}תחליף את התחנה הכי פחות מעניינת במשהו אחר באזור` },
            { label: 'להוסיף ארוחת ערב', text: `${prefix}תוסיף ארוחת ערב טובה קרוב לתחנה האחרונה` },
          ]
          : dayAddChips(day).map((c) => ({ label: c.label, text: prefix + c.ask })),
        manual: () => { dayAddWatch = null; TripCalendar.openNewStop(calCtx, day); },
      });
    }
    // called after every change to the list: a stop new to the watched day closes the
    // chat and is shown where it landed
    function dayAddLanded() {
      const wch = dayAddWatch;
      if (!wch) return;
      if (Date.now() > wch.until) { dayAddWatch = null; return; }
      const fresh = tripItems.find((it) => it.day_number === wch.day && !wch.ids.has(it.id));
      if (!fresh) return;
      dayAddWatch = null;
      TripPages.closeSheet();
      setTimeout(() => {
        const sel = `[data-item-id="${fresh.id}"], .cal-devt[data-item="${fresh.id}"]`;
        const el = [...document.querySelectorAll(sel)].find((x) => x.offsetParent !== null)
          || document.querySelector(sel);
        if (!el) return;
        const block = el.closest('.day-block.tt-folded');
        if (block) block.querySelector('.tt-dayfold')?.click();
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('stop-landed');
        setTimeout(() => el.classList.remove('stop-landed'), 2200);
      }, 420);
    }
    // ---- the ask pill: on a phone, the agent is one tap away at the bottom of the
    // trip, above the dock. "לשאול את ה-AI" means the AI's page, so the tap goes
    // straight there — the chat, its chips and its composer are where the asking
    // happens, not a second, smaller field over the itinerary.
    if (canEditHeaders) {
      const askCta = document.createElement('button');
      askCta.type = 'button';
      askCta.className = 'ai-ask-cta';
      askCta.id = 'ai-ask-cta';
      // the bubble grows out of the תכנון tab, one piece of glass with the dock (ask-shape.js;
      // Ofir, Dec 15: "שידמה בועת דיבור כזאת אבל שיהיה מחובר יפה"). ?ask=old keeps the
      // floating pill, ?ask=ear|neck|tail the other shapes tried, for comparing.
      const askKind = (new URLSearchParams(location.search).get('ask') || 'ear').toLowerCase();
      const askShaped = askKind !== 'old' && typeof AskShape !== 'undefined';
      const face = '<img class="aab-face" src="/img/tzafi/friend-face-2ffff6f0.webp" alt="" width="30" height="30" decoding="async">';
      askCta.innerHTML = askShaped
        ? `<span class="fill"></span><svg class="rim" aria-hidden="true"><defs><filter id="ask-beam-blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3"/></filter></defs><path class="dock-edge"/><path class="edge"/><path class="glow"/><path class="beam beam-blur" pathLength="100" filter="url(#ask-beam-blur)"/><path class="beam beam-tail" pathLength="100"/><path class="beam beam-head" pathLength="100"/></svg><span class="hit"></span><span class="body">${face}<span>לשאול את צפי</span></span>`
        : `${face}<span>לשאול את צפי</span>`;
      if (askShaped) askCta.classList.add('ask-shaped');
      askCta.onclick = () => openAgent(null, 'ask-pill');
      // The pill floats over whatever is under it, and on the first screen that was the
      // row of tabs (לפני הטיול · מזג אוויר) — it hid "מזג אוויר" whole (QA walk, Dec 15).
      // So it rests tucked away until the switch under that row has scrolled up past it, and
      // slides in once the itinerary is what's under the finger. One threshold, crossed
      // once each way, so it never blinks while scrolling. Starts tucked: no flash of a
      // pill over the row before the first measure.
      askCta.classList.add('is-tucked');
      // the shaped bubble lives inside the dock: one fixed box, so the two can't drift
      // apart while Safari's bars grow and shrink (Ofir, Dec 15: the ear stayed up as an
      // empty frame when the address bar came back at the page's end)
      const askDock = askShaped && innerWidth <= 640 ? document.getElementById('action-bar') : null;
      (askDock || document.body).appendChild(askCta);
      let askKey = '';
      let askRaf = 0;
      const placeAsk = () => {
        askRaf = 0;
        const row = document.getElementById('tt-foldbar') || document.querySelector('.tt-tabset');
        // in the days view the pill floating over a line hid it (Ofir's screenshot, Dec 15:
        // it covered day 6) and its open and drag handles, so it stays tucked there
        let tuck = !!document.querySelector('#view-toggle button[data-v="days"].active');
        if (!tuck && row && row.offsetParent !== null) {
          const pill = askCta.getBoundingClientRect();
          if (pill.height) {
            const pillTop = pill.top - (askCta.classList.contains('is-tucked') && !askDock ? 10 : 0);
            tuck = row.getBoundingClientRect().bottom > pillTop - 8;
          }
        }
        askCta.classList.toggle('is-tucked', tuck);
        if (askShaped && askDock) {
          const tab = document.getElementById('recs-btn');
          const bc = document.body.classList;
          const ok = tab && tab.offsetParent !== null && !bc.contains('share-ask-up')
            && !bc.contains('page-open') && !bc.contains('budget-open') && !bc.contains('cal-full-open');
          if (!ok) askCta.classList.add('is-tucked');
          // redrawn only when what it measures changed — scrolling never repaints the glass
          if (tab && tab.offsetParent !== null && getComputedStyle(askCta).display !== 'none') {
            const k = AskShape.key(askCta, askDock, tab, askKind);
            if (k !== askKey) { askKey = k; AskShape.place(askCta, askDock, tab, askKind); }
          }
        }
      };
      const askSoon = () => { if (!askRaf) askRaf = requestAnimationFrame(placeAsk); };
      addEventListener('scroll', askSoon, { passive: true });
      // a page opening over the trip, or the share card, tucks the ear: watch the body's classes
      if (askDock) new MutationObserver(askSoon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      addEventListener('resize', askSoon);
      // the row is drawn by the tabs script a beat after this; measure again as it lands
      [0, 300, 1000, 2500].forEach((ms) => setTimeout(askSoon, ms));
    }

    // ---- clone button: anyone holding the code can copy the itinerary into their
    // account. Money (budget, stop costs, hotel prices) only comes along if they
    // already had participant access — a gallery visitor gets the route, not the numbers.
    const cloneBtn = document.getElementById('clone-btn');
    // the copy itself, one call — every control that offers it goes through here, so
    // "how often does a shared trip actually get taken" is one number and not three
    async function cloneTrip(via) {
      const copy = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/clone`, { method: 'POST' });
      TRIPMAKER.track?.('trip_cloned', { from: trip.share_code, code: copy.share_code, via });
      return copy;
    }
    // `from` is whichever control was pressed — the action-bar button or the end-cap
    // CTA — so the wait shows up where the finger actually landed
    async function doClone(from) {
      if (cloneBtn.disabled) return;
      cloneBtn.disabled = true;
      const busy = from instanceof HTMLElement ? from : cloneBtn;
      const label = busy === cloneBtn ? document.getElementById('clone-label') : busy;
      const prevLabel = label.innerHTML;
      busy.disabled = true;
      label.textContent = 'משכפלים…';
      try {
        const copy = await cloneTrip(busy === cloneBtn ? 'toolbar' : 'endcap');
        location.href = '/trip/' + copy.share_code;
      } catch (e) {
        alert(e.message);
        cloneBtn.disabled = false;
        busy.disabled = false;
        label.innerHTML = prevLabel;
      }
    }
    // the copy lands in whoever this browser is — a guest if nobody signed up — so
    // "take this trip" is one tap; the sign-up waits for saving it, like any other trip
    cloneBtn.onclick = () => TRIPMAKER.withIdentity(() => doClone(), 'clone_trip');
    // "להעתיק את המסלול" on a public itinerary page (/itineraries/:id/open?copy=1) means
    // exactly that: it lands here and copies, instead of showing the trip and making the
    // visitor find the same button again
    if (new URLSearchParams(location.search).get('copy') === '1') {
      history.replaceState(null, '', location.pathname + location.hash);
      if (!canEdit && !trip.is_draft) {
        TRIPMAKER.track?.('itinerary_copy_landed', { code: trip.share_code });
        cloneBtn.onclick();
      }
    }

    // ---- אהבתי ----
    const likedTrips = JSON.parse(localStorage.getItem('tripmaker_likes') || '{}');
    const likeChip = document.getElementById('like-chip');
    const likeCount = document.getElementById('like-count');
    likeCount.textContent = trip.likes || 0;

    // likes are a gallery feature — they follow the publish toggle live. Cloning is
    // not: it's the only thing a plain viewer can *do* here, and hiding it on
    // unpublished trips (nearly all of them) left every shared link a dead end.
    function syncPublicUI() {
      likeChip.style.display = trip.is_public ? '' : 'none';
      cloneBtn.style.display = '';
    }
    // participants already own the trip — for them this is "make me a variant";
    // for a viewer it's the takeaway, so it says so
    if (!canEdit) {
      document.getElementById('clone-label').textContent = 'העתקה לעצמי';
      cloneBtn.title = 'יוצר עותק משלכם — אפשר לשנות בו הכל';
    }
    syncPublicUI();

    // ---- end-cap: the viewer finished reading the itinerary, and until now that
    // was the end of the road. This is the highest-intent spot on the page. ----
    // A trip still being planned can't be copied (half a plan is nobody's takeaway), and
    // until now that left the end-cap off: a friend who was sent a guest's fresh route
    // read it to the end and met nothing. That friend is the likeliest next planner this
    // product has, so a draft's end-cap offers the one thing they can do: build their own.
    // every road from a shared trip to a plan of one's own names the trip it came from,
    // so /plan can tell "a friend's link made this person a planner" (viewer_started_plan)
    const planHref = `/plan?utm_source=shared_trip&from=${encodeURIComponent(trip.share_code)}`;
    // one record per visit of someone looking at a trip that isn't theirs — the other
    // end of trip_share. Without it a share that is sent and a share that is opened
    // look the same, and the loop can't be measured link by link.
    let viewSent = false;
    function trackSharedView() {
      if (viewSent || privileged) return;
      viewSent = true;
      const q = new URLSearchParams(location.search);
      TRIPMAKER.track?.('shared_trip_viewed', {
        code: trip.share_code, is_draft: !!trip.is_draft, is_public: !!trip.is_public,
        days: trip.days, source: q.get('utm_source') || (document.referrer ? 'referrer' : 'direct'),
        account: TRIPMAKER.account(), guest: TRIPMAKER.isGuest(),
      });
    }
    function paintEndcap() {
      // the header's "טיול חדש" reads these at the moment of the tap (below)
      if (privileged) { delete document.body.dataset.sharedPlan; return; }
      document.body.dataset.sharedPlan = planHref;
      document.body.dataset.sharedCode = trip.share_code;
      trackSharedView();
      // "back to all the trips" leads a friend with no account to nothing of theirs: for
      // them the first line of the page says what this is and where their own starts.
      // A guest (who built a route once, no account) is in the same spot — it isn't theirs.
      const crumb = document.querySelector('.trip-hero .crumb, a.crumb');
      if (crumb && !TRIPMAKER.account() && !crumb.dataset.shared) {
        crumb.dataset.shared = '1';
        crumb.textContent = 'מסלול שנבנה בטריפ מייקר · לתכנן טיול משלי ›';
        crumb.href = planHref;
        crumb.onclick = () => TRIPMAKER.trackNow?.('shared_trip_cta', { code: trip.share_code, kind: 'top' });
      }
      // the header's "טיול חדש" is the third way out to a plan; it says where it came from too
      // (delegated: the header is re-rendered after a user refresh, so a rewritten href
      // would be lost — the address is swapped at the moment of the tap instead)
      if (!document.body.dataset.sharedNav) {
        document.body.dataset.sharedNav = '1';
        document.addEventListener('click', (ev) => {
          const a = ev.target.closest?.('.site-header a[href="/plan"]');
          const to = document.body.dataset.sharedPlan;
          if (!a || !to) return;
          a.href = to;
          TRIPMAKER.trackNow?.('shared_trip_cta', { code: document.body.dataset.sharedCode, kind: 'header' });
        }, true);
      }
      let endcap = document.querySelector('.trip-endcap');
      if (!endcap) {
        endcap = document.createElement('section');
        endcap.className = 'trip-endcap glass';
        document.getElementById('days-container').insertAdjacentElement('afterend', endcap);
      }
      if (trip.is_draft) {
        endcap.innerHTML = `
          <h3 class="te-title">רוצים מסלול כזה לטיול שלכם?</h3>
          <p class="te-sub">בוחרים יעד וכמה ימים, וה-AI בונה לכם מסלול יום אחרי יום —
            עם מפה, שעות ומקומות אמיתיים. אחר כך משנים מה שרוצים ושולחים לחברים.</p>
          <a class="btn btn-amber btn-lg te-cta" href="${planHref}">לתכנן טיול משלי</a>
          <span class="te-note">חינם · בלי הרשמה · בערך חצי דקה</span>`;
        endcap.querySelector('.te-cta').onclick = () => TRIPMAKER.trackNow?.('shared_trip_cta', { code: trip.share_code, kind: 'plan' });
        return;
      }
      endcap.innerHTML = `
        <h3 class="te-title">אהבתם את המסלול?</h3>
        <p class="te-sub">קחו אותו לעצמכם בלחיצה — התחנות, המלונות והתאריכים עוברים אליכם,
          ומשם אפשר לשנות הכל ולתכנן אותו עם מי שנוסע איתכם.</p>
        <button type="button" class="btn btn-amber btn-lg te-cta">
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          העתקת הטיול אליי
        </button>
        <span class="te-note">חינם · נשמר ב"הטיולים שלי" · אפשר לשתף הלאה</span>
        <a class="te-alt" href="${planHref}">או לבנות מסלול משלי ליעד אחר ›</a>
        ${trip.is_public ? '<button type="button" class="te-report">דיווח על הטיול</button>' : ''}`;
      const rep = endcap.querySelector('.te-report');
      if (rep) rep.onclick = () => openReport(trip);
      // neither copying nor building needs an account; this is for the friend who is
      // going somewhere else.
      endcap.querySelector('.te-alt').onclick = () => TRIPMAKER.trackNow?.('shared_trip_cta', { code: trip.share_code, kind: 'plan_alt' });
      const teCta = endcap.querySelector('.te-cta');
      teCta.onclick = () => TRIPMAKER.withIdentity(() => doClone(teCta), 'clone_trip_endcap');
    }
    paintEndcap();

    // publishing lives on the TRIPMAKER PASS card — it's a sharing decision, next to
    // the public code and the share buttons. Participants only.
    const publishRow = document.getElementById('publish-row');
    const publishToggle = document.getElementById('publish-toggle');
    publishRow.style.display = canEdit ? '' : 'none';
    publishToggle.checked = !!trip.is_public;
    publishToggle.onchange = async () => {
      publishToggle.disabled = true;
      try {
        const updated = await TRIPMAKER.api('/api/trips/' + trip.id, {
          method: 'PATCH', body: JSON.stringify({ is_public: publishToggle.checked }),
        });
        trip.is_public = updated.is_public;
        syncPublicUI();
      } catch (e) { publishToggle.checked = !publishToggle.checked; alert(e.message); }
      publishToggle.disabled = false;
    };

    addEventListener('tm:left-gallery', (e) => {
      trip.is_public = false;
      publishToggle.checked = false;
      syncPublicUI();
      TripPages.toast(e.detail, '', 7000);
    });

    const syncLiked = () => {
      const on = !!likedTrips[trip.id];
      likeChip.classList.toggle('liked', on);
      likeChip.setAttribute('aria-pressed', on ? 'true' : 'false');
      likeChip.title = on ? 'ביטול האהבתי' : 'אהבתי את הטיול';
    };
    syncLiked();
    let likeBusy = false; // rapid double-tap must not double-count
    likeChip.onclick = async () => {
      if (likeBusy) return;
      likeBusy = true;
      const undo = !!likedTrips[trip.id];
      try {
        const r = await TRIPMAKER.api(`/api/trips/${trip.id}/like`, { method: 'POST', body: JSON.stringify({ undo }) });
        likeCount.textContent = r.likes;
        if (undo) delete likedTrips[trip.id]; else likedTrips[trip.id] = 1;
        localStorage.setItem('tripmaker_likes', JSON.stringify(likedTrips));
        syncLiked();
      } catch { /* ignore */ } finally { likeBusy = false; }
    };

    // ---- hotels + budget modals + ambient budget UI ----
    const modalCtx = {
      state,
      ensureEdit: ensureEditRights,
      refresh: () => { updateAmbient(); renderItinerary(); },
    };
    const hotelsBtn = document.getElementById('hotels-btn');
    const budgetBtn = document.getElementById('budget-btn');
    const settleBtn = document.getElementById('settle-btn');
    // trip tools are for participants (and invite holders, one signup away);
    // one-day trips skip hotels either way — sleeping at home
    budgetBtn.style.display = privileged ? '' : 'none';
    hotelsBtn.style.display = privileged && trip.days >= 2 ? '' : 'none';
    // חלוקה: available to participants throughout the trip
    settleBtn.style.display = privileged ? '' : 'none';
    document.getElementById('docs-btn').style.display = privileged ? '' : 'none';
    document.getElementById('checklist-btn').style.display = privileged ? '' : 'none';
    document.getElementById('moments-btn').style.display = privileged ? '' : 'none';
    // the hotels page (#hotels) — registered up front so a reload on it lands back on it
    if (canEdit && trip.days >= 2) TripModals.initHotels(modalCtx);
    hotelsBtn.onclick = () => (canEdit ? TripModals.openHotels(modalCtx) : requireSignup());
    budgetBtn.onclick = () => (canEdit ? TripModals.openBudget(modalCtx) : requireSignup());
    // "מי חייב למי" is the money page itself; the add button (clicked from the friends
    // tab) opens it with the new-expense sheet already up
    settleBtn.onclick = () => (canEdit ? TripModals.openBudget(modalCtx) : requireSignup());
    const expenseAddBtn = document.getElementById('expense-add-btn');
    if (expenseAddBtn) expenseAddBtn.onclick = () => (canEdit ? TripModals.openBudget(modalCtx, { add: true }) : requireSignup());

    function updateAmbient() {
      // the money button doubles as the ambient alert: % of the budget already spent
      const st = TripModals.budgetButtonState(state);
      document.getElementById('budget-label').textContent = st.label;
      budgetBtn.classList.toggle('warn', st.cls === 'warn');
      budgetBtn.classList.toggle('over', st.cls === 'over');

      // hero chip: spent vs cap, tap opens the money page
      let chipEl = document.getElementById('budget-chip');
      const chipText = TripModals.heroChip(state);
      if (chipText) {
        if (!chipEl) {
          chipEl = document.createElement('span');
          chipEl.id = 'budget-chip';
          chipEl.className = 'chip budget-chip';
          // the participants chip stays last in the hero row; insertBefore(null) appends
          document.getElementById('trip-meta')
            .insertBefore(chipEl, document.getElementById('participants-chip'));
          chipEl.onclick = () => TripModals.openBudget(modalCtx);
        }
        chipEl.textContent = chipText;
      } else chipEl?.remove();

      // sidebar nudge: nights that still have no hotel (only once hotels exist)
      const nudgeSlot = document.getElementById('nudge-slot');
      let nudge = document.getElementById('nights-nudge');
      const runs = state.hotels.some((h) => h.status === 'booked') ? TripModals.uncoveredRuns(state) : [];
      if (runs.length) {
        if (!nudge) {
          nudge = document.createElement('button');
          nudge.id = 'nights-nudge';
          nudge.type = 'button';
          nudge.className = 'nights-nudge';
          nudgeSlot.appendChild(nudge);
          nudge.onclick = () => TripModals.openHotels(modalCtx);
        }
        nudge.textContent = `😴 ${runs.map((r) => r.from === r.to ? `לילה ${r.from}` : `לילות \u2066${r.from}–${r.to}\u2069`).join(', ')} עדיין בלי מלון ›`;
      } else nudge?.remove();
      // a hotel booked, a stop moved: the readiness card counts again
      if (typeof TripTabs !== 'undefined') TripTabs.refresh();
    }
    updateAmbient();

    // ---- the dock's pages: המלצות (AI chat, mocked for now) and מסמכים (on-device) ----
    // One context for both: the trip, its live items, edit rights, and the same addItem
    // the stop sheet uses — so a recommendation lands in the itinerary like any other stop
    Object.assign(pageCtx, {
      trip, state, canEdit, inviteToken, requireSignup, addItem, dayDate,
      // the live list, for whoever must know whether the trip already has a route
      items: () => tripItems,
      // the rest of a long trip is being written from the route right now
      restBusy: () => !!restRun,
      // the first build, for its screen (trip-plan.js): what the server said of it, the trip
      // page as it stands while the days are on their way, and the days themselves
      building: data.building || null,
      showBuild: (o) => { firstBuild = { why: o.why, failed: o.failed }; showFirstBuild(); toDays(); TripPages.close(); },
      landBuild: (r) => landFirstBuild(r),
      dests: tripDests.length ? tripDests.map((d) => d.name) : [trip.destination].filter(Boolean),
      defaultArea: (day) => (multiDest() ? defaultAreaForDay(day) : (tripDests[0]?.name || trip.destination || null)),
      // the planning chat writes stops server-side and hands back the whole list —
      // one swap, same repaint path as every other edit
      replaceItems: (list) => {
        // a stop whose undo is still counting down stays gone
        const gone = goneHere();
        tripItems = list.filter((x) => !pendingGone.has(x.id) && !gone[x.id]);
        sortItems();
        syncDraftShare(); // a route that has just been built can be sent at once
        // new stops, new ids: the closed-door marks and the photos are asked for again
        TripHours.invalidate();
        TripPhotos.invalidate();
        renderItinerary();
        updateAmbient();
        // the AI changed the trip: every free day's picks are made again around it
        TripDayRecs.reloadAll();
        dayAddLanded();
      },
      // the areas the chat settled, promoted to destinations: the calendar's colors and
      // the per-area editor read this list, so it changes in place
      setDestinations: (list) => {
        trip.destinations = list;
        tripDests.splice(0, tripDests.length, ...list.filter((d) => d && d.name));
        pageCtx.dests = tripDests.map((d) => d.name);
        renderItinerary();
      },
      // the AI changed the hotels, the budget frame or the dates (lib/plan-actions.js):
      // the server hands back all three as they are now, and the page swaps them in
      // the way it swaps the item list — the night panels, the budget and the date
      // chip repaint from the same state the modals edit by hand
      applySide: (side) => {
        if (!side) return;
        if (Array.isArray(side.hotels)) state.hotels = side.hotels;
        if (Array.isArray(side.moments) && typeof TripMoments !== 'undefined') TripMoments.refresh(side.moments);
        if ('budget' in side) state.budget = side.budget || null;
        const t = side.trip || {};
        // the trip's own details (lib/plan-actions.js trip_update): the name, the
        // description and the destinations repaint here. A new set of places also moves
        // the map, the weather and the hotels' switcher, which load() builds once — so
        // the page reloads the trip in place when the chat is closed, not under it.
        if (typeof t.title === 'string' && t.title && t.title !== trip.title) { trip.title = t.title; paintHero(); }
        if ('description' in t && (t.description || null) !== (trip.description || null)) { trip.description = t.description || null; renderDesc(); }
        if (Array.isArray(t.destinations) && JSON.stringify(t.destinations) !== JSON.stringify(trip.destinations || [])) {
          trip.destinations = t.destinations;
          trip.destination = t.destination || trip.destination;
          trip.country = t.country ?? trip.country;
          if (t.cover_image) trip.cover_image = t.cover_image;
          tripDests.splice(0, tripDests.length, ...t.destinations.filter((d) => d && d.name));
          pageCtx.dests = tripDests.map((d) => d.name);
          paintHero();
          reloadOwed = true;
        }
        // the AI may change the trip's length too (dates_set with an end date): the day
        // count every day loop reads is this same object, so the itinerary repaints with
        // the new days and the hero chip follows
        const daysChanged = Number.isInteger(t.days) && t.days !== trip.days;
        if (daysChanged) {
          trip.days = t.days;
          const chip = document.getElementById('days-chip');
          if (chip) chip.innerHTML = `<span class="dot">●</span> ${trip.days} ימים`;
        }
        if (daysChanged || (t.start_date !== undefined && String(t.start_date || '').slice(0, 10) !== String(trip.start_date || '').slice(0, 10))) {
          trip.start_date = t.start_date || null;
          trip.end_date = t.end_date || null;
          applyDates();
        } else {
          renderItinerary();
        }
        updateAmbient();
      },
      // המלצות is the one place where copying the trip is not the end of the visit but
      // the start of it: the visitor asked the AI something and the answer was "this
      // itinerary isn't yours to change yet". Sending them to another URL there would
      // throw away the conversation mid-sentence, so the page takes the copy on in
      // place — same screen, same chat, an itinerary they may now edit.
      cloneInPlace: async () => {
        const copy = await cloneTrip('recs_unlock');
        await loadTripInPlace(copy.share_code);
        return copy;
      },
    });
    TripPages.register('recs', {
      title: '✨ המלצות <span class="tp-beta">בטא</span>',
      sub: 'שאלו את צפי על המקומות והאזור',
      render: (slots) => TripRecs.render(slots, pageCtx),
    });
    // a draft plans in conversation; the same tab turns into המלצות the moment it's saved
    if (trip.is_draft && canEdit) {
      TripPages.register('plan', {
        title: 'תכנון עם צפי <span class="tp-beta">בטא</span>',
        sub: 'צפי בונה איתכם את הטיול בשיחה ומכניס תחנות ישר למסלול',
        render: (slots) => TripPlan.render(slots, pageCtx),
        // leaving the chat with the basics still open: the free days stop waiting for a
        // conversation the traveller is no longer having
        // (unless the days themselves are being written: nothing is free yet)
        onClose: () => { if (!firstBuild) TripDayRecs.start(); },
      });
    }
    if (privileged) {
      TripPages.register('checklist', {
        title: '✅ צ\'קליסט לטיול',
        sub: 'מה לסדר לפני היציאה',
        render: (slots) => TripChecklist.render(slots, pageCtx),
        onClose: () => pageCtx.onChecklistClose?.(),
      });
      // the widget above the itinerary: the three headline items, for anyone who can tick them
      TripChecklist.initWidget(pageCtx);
    }
    if (privileged) {
      TripPages.register('docs', {
        title: '🗂️ מסמכים',
        sub: 'כרטיסים, דרכון, הזמנות וביטוח',
        render: (slots) => TripDocs.render(slots, pageCtx),
        onClose: () => pageCtx.onDocsClose?.(),
      });
      lateRun(() => TripDocs.count(pageCtx).then((n) => TripPages.badge('docs', n)));
    }
    // the moments (trip-moments.js): the page, the sheet a push lands on (#moment-ID), and
    // the badge for proposals the Gmail scan left waiting. Participants only — a moment
    // carries booking codes. The invite holder sees the tab and meets the sign-up at it.
    if (canEdit) {
      pageCtx.reload = () => loadTripInPlace(code);
      lateRun(() => TripMoments.init(pageCtx));
    } else if (privileged) {
      TripPages.register('moments', {
        title: 'תזכורות',
        render: (slots) => { slots.body.innerHTML = '<div class="tp-inner"><div class="docs-empty glass"><h3>התזכורות של הטיול</h3><p>כדי לראות ולהוסיף תזכורות צריך להצטרף לטיול.</p></div></div>'; requireSignup(); },
      });
    }
    // the in-trip screen (trip-nearby.js): "what's good around here right now" and the
    // restaurants. Participants of a saved trip only — they are the ones travelling, and
    // the lookups behind it are paid for per question (routes/nearby.js).
    const nearbyOn = canEdit && !trip.is_draft;
    if (nearbyOn) lateRun(() => TripNearby.init(pageCtx));
    else document.getElementById('nearby-banner')?.remove();
    // the map: a view of the itinerary, so "מסלול" stays lit under it
    {
      const el = document.getElementById('page-map');
      el.querySelector('.map-back').onclick = () => TripPages.close();
      TripPages.register('map', { title: 'מפה', el, under: '', render: () => TripMap.onOpen(), onClose: () => TripMap.onClose() });
    }
    TripPages.initDock({
      onItinerary: () => {
        const top = document.getElementById('days-container').getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      },
    });
    TripPages.openFromHash();
    // the page as tabs and panels (trip-tabs.js) — without it, the classic toolbar and "עוד"
    if (typeof TripTabs !== 'undefined') {
      TripTabs.init({
        state, privileged, canEdit, saveItem, addItem,
        // the readiness card's ways to the next thing to close (js/ui trip ready)
        openHotels: canEdit && trip.days >= 2 ? (opts) => TripModals.openHotels(modalCtx, opts || {}) : null,
        openDates: canEdit ? () => document.getElementById('dates-chip')?.click() : null,
      });
    }
    showReady();
    // on a trip day the screen is the first thing the traveller sees — once per visit to
    // the page, not again when the page swaps in a copy of the trip
    if (nearbyOn && !nearbyAutoTried) { nearbyAutoTried = true; lateRun(() => TripNearby.autoOpen()); }

    // A trip that was just created lands straight in the planning chat (the wizard sends
    // it to #plan), and until that conversation settles the basics there is nothing here
    // to tab to: the itinerary is empty and there is nothing yet to recommend. So the
    // dock waits behind a veil, and the chat reveals it — with a spark running its
    // length — on the turn that settles them. routes/plan.js decides that moment
    // (plan_state.basics), trip-pages.js paints it, and it only ever happens once.
    if (TripPages.current() === 'plan' && !(trip.plan_state || {}).basics) TripPages.veilDock();

    // ---- the questions the chat on /plan left for later (plan-chat.js, 2026-12-14) ----
    // A trip built from its destination alone was never asked when, who or how much: the
    // route came first. The questions wait here, right under the days, as changes to a
    // route that already exists — dates through the calendar the hero chip opens, who
    // and budget as a message to Tzafi, who adjusts the days. Each one leaves once it is
    // answered; the ✕ puts the card away for this trip.
    // the trip's countries and length, priced per person in the three budget styles
    function tripCost() {
      if (typeof TRIPCOST === 'undefined' || typeof COUNTRIES === 'undefined') return null;
      const ccs = (Array.isArray(trip.destinations) ? trip.destinations : [])
        .concat(trip.country ? [{ country: trip.country }] : [])
        .map((d) => d.cc || COUNTRIES.ccByName(d.country || d.name));
      return TRIPCOST.estimate(ccs, trip.days);
    }
    function tuneCard() {
      document.getElementById('tune-card')?.remove();
      const ps = trip.plan_state || {};
      if (!ps.quick || !canEdit || !tripItems.length || TRIPMAKER.aiDeclined()) return; // it is צפי who tunes
      const KEY = 'tm_tune_' + trip.share_code;
      let seen = {};
      try { seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { /* asked again */ }
      if (seen.off) return;
      const notes = String(ps.notes || '');
      const ask = {
        when: !trip.start_date,
        who: !seen.who && !/^נוסעים: /m.test(notes),
        budget: !seen.budget && !/^תקציב: /m.test(notes),
      };
      if (!ask.who && !ask.budget) return; // dates alone have their own chip in the header
      const remember = (k) => { seen[k] = 1; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { /* shown again next visit */ } };
      const OPTS = {
        who: [['🧍', 'לבד', 'טיול סולו'], ['💑', 'זוג', 'אנחנו זוג'], ['👯', 'חברים', 'אנחנו חבורת חברים'],
          ['👨‍👩‍👧', 'משפחה עם ילדים', 'אנחנו משפחה עם ילדים'], ['🧑‍🤝‍🧑', 'קבוצה גדולה', 'אנחנו קבוצה גדולה']],
        budget: [['💸', 'חסכוני', 'אנחנו בתקציב חסכוני'], ['👌', 'באמצע', 'התקציב שלנו באמצע'], ['💎', 'מפנק', 'בא לנו לפנק את עצמנו']],
      };
      const el = document.createElement('section');
      el.id = 'tune-card';
      el.className = 'tune-card glass';
      el.setAttribute('aria-label', 'כיוונון המסלול');
      el.innerHTML = `
        <div class="tune-head">
          <img class="tune-tz" src="/img/tzafi/friend-face-2ffff6f0.webp" alt="" width="40" height="40" decoding="async">
          <div class="tune-txt">${ps.guide ? '<b>זה המסלול מהמדריך</b><small>ספרו לי עוד, ואני מתאים אותו לכם</small>' : '<b>בניתי את המסלול בלי לשאול כלום</b><small>ספרו לי עוד, ואני מכוונן אותו</small>'}</div>
          <button type="button" class="tune-x" aria-label="לסגור">
            <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>
        <div class="tune-chips">
          ${ask.when ? '<button type="button" class="tune-chip" data-k="when"><span aria-hidden="true">📅</span> מתי טסים?</button>' : ''}
          ${ask.who ? '<button type="button" class="tune-chip" data-k="who"><span aria-hidden="true">👥</span> מי נוסע?</button>' : ''}
          ${ask.budget ? '<button type="button" class="tune-chip" data-k="budget"><span aria-hidden="true">💰</span> מה התקציב?</button>' : ''}
        </div>
        <div class="tune-opts" hidden></div>`;
      const opts = el.querySelector('.tune-opts');
      const gone = () => { if (!el.querySelector('.tune-chip')) el.remove(); };
      el.querySelector('.tune-x').onclick = () => {
        remember('off');
        TRIPMAKER.track?.('trip_tune', { code: trip.share_code, k: 'close' });
        el.remove();
      };
      el.querySelector('.tune-chips').addEventListener('click', (e) => {
        const b = e.target.closest('.tune-chip');
        if (!b) return;
        const k = b.dataset.k;
        if (k === 'when') {
          TRIPMAKER.track?.('trip_tune', { code: trip.share_code, k });
          document.getElementById('dates-chip')?.click();
          return;
        }
        const open = b.classList.toggle('is-on');
        el.querySelectorAll('.tune-chip').forEach((x) => { if (x !== b) x.classList.remove('is-on'); });
        opts.hidden = !open;
        if (!open) return;
        // each style with what it comes to for this trip, per person on the ground: the
        // shekels are what the question is really about (js/trip-cost.js)
        const cost = k === 'budget' ? tripCost() : null;
        opts.innerHTML = OPTS[k].map(([em, label], i) => `<button type="button" class="tune-opt" data-i="${i}"><span aria-hidden="true">${em}</span> ${label}${cost ? ` <small class="tune-cost">${TRIPCOST.shekels(cost[label])}</small>` : ''}</button>`).join('')
          + (cost ? '<p class="tune-note">לאדם, בלי טיסות</p>' : '');
        opts.onclick = (ev) => {
          const o = ev.target.closest('.tune-opt');
          if (!o) return;
          const [, label, said0] = OPTS[k][+o.dataset.i];
          const said = cost ? `${said0} (בערך ${TRIPCOST.shekels(cost[label])} לאדם בלי טיסות)` : said0;
          remember(k);
          TRIPMAKER.track?.('trip_tune', { code: trip.share_code, k, v: label });
          b.remove();
          opts.hidden = true;
          gone();
          openAgent(`${said} — תתאים את המסלול בהתאם`, 'tune-' + k);
        };
      });
      // under the days, like the way to send it: the route first, then what would tune it
      document.getElementById('days-container').after(el);
      // the dates chip leaves once the calendar saved them (applyDates)
      tuneCard.datesSet = () => { el.querySelector('.tune-chip[data-k="when"]')?.remove(); gone(); };
    }
    tuneCard();

    // a build that just finished lands here marked (trip-plan.js landOnRoute): the route it
    // built is the thing to see, not the header and the checklist above it — the first
    // screen of a trip someone just made is its days
    let landRoute = false;
    try { landRoute = sessionStorage.getItem('tm_land_route') === trip.share_code; sessionStorage.removeItem('tm_land_route'); } catch { /* no mark */ }
    if (landRoute && !location.hash) {
      requestAnimationFrame(() => {
        const top = (document.getElementById('route-build-bar') || document.getElementById('tt-foldbar') || document.getElementById('days-container')).getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, top) });
      });
    }

    // the places the traveller marked ♥ in the deck while the build ran (build-swipe.js)
    // join the route once it is in — quietly, after the page has settled
    // (and the ones marked ✕ leave it, where the build put them anyway)
    const mergeSwipes = () => {
      if (!window.BuildSwipe) return;
      // what the deck put in or took out is their pick from before the route, not an edit
      // of it: it does not count toward "the route is taking shape, send it"
      const quiet = (fn) => async (x) => { quietEdits++; try { return await fn(x); } finally { quietEdits--; } };
      const go = () => BuildSwipe.merge({
        code: trip.share_code, items: tripItems, days: trip.days, addItem: quiet(addItem),
        removeItem: quiet((it) => deleteItem(it)), toast: (m, k) => TripPages.toast?.(m, k),
      });
      (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(go, { timeout: 3000 });
    };
    if (canEdit && tripItems.length) lateRun(mergeSwipes);

    // The rest of a long trip builds itself. It used to wait for a tap on the bar above
    // the days, and of five long trips the first two tapped it and the next three (18,
    // 28 and 40 days, Dec 1-3) did not: they read five days of a trip they had asked a
    // month of and left. Whoever asked for 40 days gets 40 days. It runs while the page
    // is open, a week at a time behind what is being read, and picks up where it stood on
    // the next visit (a sign-up or a closed tab used to end it for good). A build that
    // failed (quota, network) leaves the bar and its button, and does not retry by itself.
    (function autoRest() {
      if (!restDue(firstEmptyDay()) || location.hash === '#plan') return;
      try { if (sessionStorage.getItem(REST_STOP_KEY)) return; } catch { if (!landRoute) return; }
      buildRest('auto');
    })();

    // The moment a route lands is the moment it is worth showing to someone. "Send to
    // friends" has stood on the draft card and under the first day since Dec 3, and one
    // route-maker in ten used it: neither is in view when the route opens. So a few
    // seconds after a fresh build lands, the question is asked once, above the dock, in
    // the words people use for it ("who is travelling with you?"). One tap sends the
    // view link; the ✕ or any open panel puts it away, and it never returns for this trip.
    function landingShare(delay, tries = 1) {
      const KEY = 'tm_share_asked_' + trip.share_code;
      try { if (localStorage.getItem(KEY)) return; } catch { return; }
      setTimeout(() => {
        // "the route is ready" is said of a whole route: over the first five days of three weeks
        // it told the visitor that this was the trip (Dec 24 2026)
        if (restDue(firstEmptyDay())) { if (!restNote) landingShare(3000, tries); return; }
        // something else is up (a page, a sheet): a few more looks, then the route alone
        if (!shareSheet('landing_prompt', 'המסלול מוכן', 'מי נוסע איתכם? שלחו להם אותו, הם רואים הכל בלי להירשם.')) {
          if (tries < 6) landingShare(3000, tries + 1);
          return;
        }
        try { localStorage.setItem(KEY, '1'); } catch { /* asked again next build */ }
      }, delay);
    }
    // (two seconds: landing from the deck is the end they chose, and this is its moment. A
    // guide's route, or a published trip's, was read before it was opened: it lands on its
    // days with nothing over them)
    if (ownWord) lateRun(sayOwn);
    if (landRoute && canEdit && tripItems.length && !trip.plan_state?.guide && !trip.plan_state?.copy_of) landingShare(2000);

    // ---- the build that was left on its way (see routeBuild above) ----
    // The bar where the days will be, in the long trip's look; the trip read again every few
    // seconds until the route is in it (the route writes all its days in one go), then the
    // days take the bar's place, the places marked in the deck go in, and "המסלול מוכן" —
    // the moment the build screen would have ended on. No reload: whatever they opened
    // meanwhile (friends, hotels) stays open.
    function routeBuilding(m) {
      const fresh = !m.count;
      if (fresh) document.body.classList.add('route-building');
      const bar = document.createElement('div');
      bar.id = 'route-build-bar';
      bar.className = 'next-week-bar is-building';
      const span = fresh ? (m.days > 1 && m.days < trip.days ? `ימים 1–${m.days}` : 'המסלול') : 'שאר הימים';
      bar.innerHTML = `
        <p><b>צפי בונה עכשיו את ${span}…</b> הימים יופיעו כאן לבד.</p>
        <div class="nw-progress" role="progressbar" aria-label="בניית המסלול"><span></span></div>`;
      container.parentNode.insertBefore(bar, container);
      const until = m.t + 5 * 60 * 1000;
      const end = () => {
        try { sessionStorage.removeItem(BUILDING_KEY); } catch { /* gone with the tab */ }
        document.body.classList.remove('route-building');
      };
      const landed = (t) => {
        if (!bar.isConnected) return; // the timer and the wake-up check can both find the route
        end();
        bar.remove();
        if (t.trip && t.trip.plan_state) trip.plan_state = t.trip.plan_state;
        if (t.trip && t.trip.emoji) trip.emoji = t.trip.emoji;
        if (t.trip && t.trip.cover_image) trip.cover_image = t.trip.cover_image;
        pageCtx.replaceItems(t.items);
        if (t.trip && 'description' in t.trip) pageCtx.applySide({ trip: { description: t.trip.description } });
        TripDayRecs.start();
        tuneCard();
        TRIPMAKER.track?.('plan_build', {
          code: trip.share_code, fill: !!m.fill, auto: !!m.auto, count: t.items.length, days: trip.days,
          seconds: Math.round((Date.now() - m.t) / 1000), left_screen: m.why || 'tap',
        });
        mergeSwipes();
        landingShare(900);
        if (restDue(firstEmptyDay())) buildRest('auto');
      };
      const stopped = () => {
        end();
        TRIPMAKER.track?.('plan_build_lost', { code: trip.share_code, seconds: Math.round((Date.now() - m.t) / 1000), days: trip.days });
        bar.classList.remove('is-building');
        bar.innerHTML = `
          <p><b>הבנייה לא הסתיימה.</b> צפי יכול לנסות שוב מאותה נקודה.</p>
          <button type="button" class="btn btn-amber">לנסות שוב</button>`;
        bar.querySelector('button').onclick = () => { bar.remove(); TripPages.open('plan'); };
      };
      // The server is asked before the clock is: a phone set aside mid-build wakes up long
      // past the five minutes, with the route built and waiting. Giving up first told that
      // traveller "the build didn't finish" over a finished route.
      const tick = async () => {
        let t = null;
        try { t = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}`); } catch { /* the network may be coming back */ }
        if (t && Array.isArray(t.items) && t.items.length > (m.count || 0)) { landed(t); return; }
        if (Date.now() > until && t) { stopped(); return; }
        if (Date.now() > until + 60 * 1000) { stopped(); return; }
        setTimeout(tick, document.hidden ? 8000 : 3000);
      };
      // back from another app: look now, not when a slowed-down timer gets round to it
      const onBack = () => {
        if (document.hidden || !document.getElementById('route-build-bar')?.classList.contains('is-building')) return;
        TRIPMAKER.api(`/api/trips/code/${trip.share_code}`)
          .then((t) => { if (document.getElementById('route-build-bar') && Array.isArray(t.items) && t.items.length > (m.count || 0)) landed(t); })
          .catch(() => {});
      };
      document.addEventListener('visibilitychange', onBack);
      setTimeout(tick, 2000);
    }
    if (routeBuild) routeBuilding(routeBuild);

    // ---- the trip's first build, on the trip's own page ----
    // The days take their places as the server learns them: the areas, then what each day is
    // about, then its stops, and then the route itself in their stead. Nothing is loaded
    // again on the way, so whatever they opened meanwhile (friends, hotels) stays open.
    const pageTop = () => {
      const top = (document.getElementById('route-build-bar') || document.getElementById('tt-foldbar') || document.getElementById('days-container')).getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    };
    // now, and once more when the page over it has closed: going back in the history puts
    // the window where that entry left it, at the top
    const toDays = () => {
      pageTop();
      window.addEventListener('popstate', () => { setTimeout(pageTop, 0); setTimeout(pageTop, 120); }, { once: true });
    };
    function landFirstBuild(r, { why = '', seconds = 0 } = {}) {
      const waited = document.getElementById('route-build-bar');
      waited?.remove();
      firstBuild = null;
      document.body.classList.remove('route-building');
      const t = r.trip || {};
      if (r.state) trip.plan_state = r.state;
      if (t.emoji) trip.emoji = t.emoji;
      if (t.cover_image) trip.cover_image = t.cover_image;
      paintHero();
      pageCtx.replaceItems(r.items);
      if ('description' in t) pageCtx.applySide({ trip: { description: t.description } });
      // under the build screen the page was never scrolled: it opens on its days
      if (!waited) toDays();
      if (TripPages.current() === 'plan') TripPages.close(); // the build screen is over it
      TripDayRecs.start();
      if (!canEdit) return;
      tuneCard();
      if (why) TRIPMAKER.track?.('plan_build', { code: trip.share_code, fill: false, auto: true, count: r.items.length, days: trip.days, seconds, left_screen: why });
      mergeSwipes();
      landingShare(waited ? 900 : 2000);
      if (restDue(firstEmptyDay())) buildRest('auto');
    }
    function showFirstBuild() {
      const o = firstBuild;
      document.getElementById('route-build-bar')?.remove();
      document.body.classList.remove('route-stopped');
      const bar = document.createElement('div');
      bar.id = 'route-build-bar';
      bar.className = 'next-week-bar is-building first-build';
      container.parentNode.insertBefore(bar, container);
      const stopped = () => {
        firstBuild = null;
        document.body.classList.remove('route-building');
        if (!isOwner) { bar.remove(); return; }
        TripDayRecs.start();
        document.body.classList.add('route-stopped'); // one thing to press here, and it isn't "save"
        bar.className = 'next-week-bar';
        bar.innerHTML = '<p><b>הבנייה לא הסתיימה.</b></p><button type="button" class="btn btn-amber">לנסות שוב</button>';
        bar.querySelector('button').onclick = () => { firstBuild = { why: 'again' }; showFirstBuild(); };
      };
      if (o.failed) { stopped(); return; }
      document.body.classList.add('route-building');
      const run = FirstBuild.of(trip.share_code) || FirstBuild.start(trip, { ask: isOwner && canEdit, building: o.why === 'opened' ? data.building : null });
      // a trip of months is written as its areas, any other as its days (the first five of a long one)
      const legs = trip.days > 30;
      const span = trip.days > 10 && !legs ? 5 : trip.days;
      const range = (a, b) => (a === b ? `יום ${a}` : `ימים ${a}–${b}`);
      const esc = TRIPMAKER.esc;
      bar.innerHTML = `
        <p><b>צפי בונה את המסלול</b></p>
        <div class="nw-progress is-real" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="בניית המסלול"><span></span></div>
        <ol class="fb-days"></ol>`;
      const list = bar.querySelector('.fb-days');
      const line = bar.querySelector('.nw-progress');
      const seen = new Set(); // what has been drawn once does not come in again
      const inn = (k) => { if (seen.has(k)) return ''; seen.add(k); return ' fb-in'; };
      let drawn = ''; let part = 0;
      const rows = (b) => {
        const days = (b && b.days) || []; const areas = (b && b.areas) || [];
        if (legs) return (areas.length ? areas : [null, null, null]).map((a) => (a
          ? { head: range(a.from, Math.min(a.to, trip.days)), about: a.area, stops: days.filter((d) => d.day >= a.from && d.day <= a.to).flatMap((d) => d.stops.map((s) => ({ ...s, time: '' }))) }
          : { head: '', about: '', stops: [] }));
        return Array.from({ length: span }, (_, i) => {
          const d = days.find((x) => x.day === i + 1) || {};
          const a = areas.find((x) => i + 1 >= x.from && i + 1 <= x.to);
          return { head: range(i + 1, i + 1), about: d.focus || (a ? a.area : ''), stops: d.stops || [] };
        });
      };
      const paint = () => {
        const all = rows(run.progress);
        const key = JSON.stringify(all);
        if (key === drawn) return;
        drawn = key;
        const told = all.filter((r) => r.about).length / all.length;
        const written = all.filter((r) => r.stops.length).length / all.length;
        part = Math.max(part, 0.3 * told + 0.4 * written);
        list.innerHTML = all.map((r, i) => `<li class="fb-day">
          <div class="fb-h">${r.head ? `<b>${r.head}</b>` : ''}${r.about ? `<span class="fb-about${inn(i + r.about)}" data-no-i18n dir="auto">${esc(r.about)}</span>` : '<i class="fb-sk"></i>'}</div>
          ${r.stops.length ? `<ul>${r.stops.map((s, k) => `<li class="${inn(i + s.title).trim()}" style="--i:${k}">${s.time ? `<time dir="ltr">${esc(s.time)}</time>` : ''}<span data-no-i18n dir="auto">${esc(s.title)}</span></li>`).join('')}</ul>` : ''}
        </li>`).join('');
      };
      // where it is: the time builds take here, and never behind what is already on the screen
      let usual = 24;
      try { const v = +localStorage.getItem('tm_build_secs'); if (v > 8 && v < 120) usual = v; } catch { /* the usual */ }
      const move = () => {
        const x = run.seconds() / usual;
        const p = Math.min(0.97, Math.max(part, x <= 1 ? x * 0.85 : 0.85 + 0.12 * (1 - Math.exp(-(x - 1) * 1.2))));
        line.firstElementChild.style.width = `${(p * 100).toFixed(1)}%`;
        line.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      };
      paint(); move();
      const off = run.on(paint);
      const tick = setInterval(() => { if (bar.isConnected) move(); else { clearInterval(tick); off(); } }, 500);
      run.done.then(
        (r) => { if (bar.isConnected) landFirstBuild(r, { why: o.why || 'tap', seconds: run.seconds() }); },
        (err) => {
          if (!bar.isConnected) return;
          TRIPMAKER.track?.('plan_build_lost', { code: trip.share_code, seconds: run.seconds(), days: trip.days, status: (err && err.status) || 0, quota: !!(err && err.quota) });
          stopped();
          if (err && err.quota) { bar.querySelector('b').textContent = err.message; bar.querySelector('button')?.remove(); }
        },
      ).finally(() => { clearInterval(tick); off(); });
    }
    if (firstBuild) { showFirstBuild(); requestAnimationFrame(pageTop); }

    // a /trip/CODE#budget link (or a reload mid-budget) lands straight on the budget page
    if ((location.hash === '#budget' || location.hash === '#budget-settings') && canEdit) {
      TripModals.openBudget(modalCtx);
    }

    // ---- print / WhatsApp ----
    // the PDF is always the full list, whatever view is on screen — swap the
    // calendar out before the print snapshot and put it back after. These two hang off
    // the window rather than the page, so a second pass over another trip has to take
    // its predecessor's pair down: left up, they would print the trip that was here before.
    let printSwapped = false;
    if (printHooks) {
      window.removeEventListener('beforeprint', printHooks.before);
      window.removeEventListener('afterprint', printHooks.after);
    }
    printHooks = {
      before: () => {
        // print is the whole trip on paper: the all-days list, whichever view is open
        printSwapped = true;
        TripCalendar.exitFull();
        renderListView();
      },
      after: () => {
        if (!printSwapped) return;
        printSwapped = false;
        renderItinerary();
      },
    };
    window.addEventListener('beforeprint', printHooks.before);
    window.addEventListener('afterprint', printHooks.after);
    document.getElementById('print-btn').onclick = () => window.print();

    // calendar export (.ics) — needs real dates to anchor the events; visible to
    // viewers too, same as PDF (an itinerary you can read, you can put in a calendar).
    // Fetched as a blob rather than navigated to: an error answers as JSON, and a
    // navigation would strand the user on a raw error page (worse in the installed
    // PWA). Wired through a function because the dates badge calls it again the
    // moment a dateless trip gets the dates this export needs.
    const icsBtn = document.getElementById('ics-btn');
    function wireIcsButton() {
      if (!trip.start_date) return;
      icsBtn.style.display = '';
      icsBtn.onclick = async () => {
        if (icsBtn.disabled) return;
        icsBtn.disabled = true;
        TRIPMAKER.track('calendar_export', { trip_id: trip.id });
        try {
          const res = await fetch(`/api/trips/code/${trip.share_code}/calendar.ics`);
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'הייצוא ליומן נכשל — נסו שוב עוד רגע');
          }
          const url = URL.createObjectURL(await res.blob());
          const a = document.createElement('a');
          a.href = url;
          a.download = `tripmaker-${trip.share_code}.ics`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        } catch (e) { alert(e.message); }
        icsBtn.disabled = false;
      };
    }
    wireIcsButton();

    // ---- share: the invite leads ----
    // this trip is something people build together, so a participant's big button
    // hands out the invite link — one signup and the friend is a co-planner — and
    // the view-only link steps down to a quiet third row. Same order the wizard's
    // last step uses. A viewer has no invite to give, so they share what they see.
    const feedback = document.getElementById('copy-feedback');
    const flash = (msg) => { feedback.textContent = msg; setTimeout(() => { feedback.textContent = ''; }, 2200); };
    // the view link carries where it came from: WhatsApp's in-app browser sends no
    // referrer, so an untagged link lands as "direct" and the share loop can't be
    // told apart from people typing the address (the invite link is tagged by ?join=)
    const tripLink = () => `${location.origin}/trip/${trip.share_code}?utm_source=trip_share`;
    // the server backfills a token for every participant, but a share that quietly
    // links to `undefined` is worse than one that only offers the view link
    const shareInvite = canEdit && !!trip.invite_token;
    if (shareInvite) {
      document.getElementById('wa-share-label').textContent = 'הזמנה לתכנון בוואטסאפ';
      document.getElementById('copy-link-label').textContent = 'העתקת קישור הזמנה';
      document.getElementById('view-link-row').style.display = '';
      document.getElementById('copy-view-link').onclick = async () => {
        TRIPMAKER.track?.('trip_share', { via: 'copy', kind: 'view', surface: 'share_panel', code: trip.share_code, role: 'editor' });
        await TRIPMAKER.copy(tripLink());
        flash('קישור הצפייה הועתק! ✓');
      };
    }
    // every share leaves a record now: which surface, and whether it handed out
    // an invite (co-planner) or a view link. Without this, a dead share loop and
    // an unshared product look identical in the data.
    const trackShare = (via, surface) => TRIPMAKER.track?.('trip_share', {
      via, kind: shareInvite ? 'invite' : 'view', surface: surface || 'share_panel',
      code: trip.share_code, is_draft: !!trip.is_draft, role: canEdit ? 'editor' : 'viewer',
    });
    const waShare = (surface) => (shareInvite ? sendInvite(surface) : sendRoute(surface));
    document.getElementById('wa-share').onclick = () => waShare('share_panel');
    // the plan as a few lines of text, one a day, for a notes app or a message
    const copyDays = document.getElementById('copy-days');
    if (copyDays) copyDays.onclick = async () => {
      await TRIPMAKER.copy(TripCalendar.daysText(calCtx));
      TRIPMAKER.track('days_text_copied', { trip_id: trip.id, days: trip.days });
      flash('המסלול הועתק כטקסט ✓');
    };
    document.getElementById('copy-link').onclick = async () => {
      trackShare('copy');
      await TRIPMAKER.copy(shareInvite ? inviteLink() : tripLink());
      flash(shareInvite ? 'קישור ההזמנה הועתק! ✓' : 'הקישור הועתק! ✓');
    };

    // ---- draft state: the trip exists from the moment it was built; "שמירת הטיול"
    // is the ceremony that reveals the code and the sharing surfaces. One function
    // owns every toggle so publishing can transition in place, no reload. ----
    const finishBtn = document.getElementById('finish-btn');
    const draftCard = document.getElementById('draft-card');
    function syncDraftShare() {
      const canSend = !!trip.is_draft && canEdit && tripItems.length > 0;
      document.getElementById('draft-share-btn').style.display = canSend ? '' : 'none';
      document.getElementById('draft-card-sub').textContent = canSend && TRIPMAKER.isGuest() && !sentSelf && !devices.length && data.me === TRIPMAKER.user.id
        ? 'המסלול שמור רק בדפדפן הזה'
        : canSend
          ? 'בשמירה אפשר להזמין חברים'
          : 'עורכים בחופשיות — בשמירה הטיול מקבל קוד שיתוף וקישורי הזמנה לחברים';
    }
    function applyDraftState() {
      const isDraft = !!trip.is_draft;
      document.querySelector('.ticket').style.display = isDraft ? 'none' : '';
      draftCard.style.display = isDraft && canEdit ? '' : 'none';
      const showFinish = isDraft && (isOwner || isAdmin);
      finishBtn.style.display = showFinish ? '' : 'none';
      // the phone dock folds the budget tab into "עוד" while the save pill takes its room
      document.getElementById('action-bar').classList.toggle('has-finish', showFinish);
      document.getElementById('code-chip').style.display = isDraft ? 'none' : '';
      // no cloning something half-planned — the button (and the viewer end-cap
      // that fronts it) come back the moment planning is finished
      cloneBtn.style.display = isDraft ? 'none' : '';
      paintEndcap(); // a viewer's last card: copy a saved trip, or plan their own after a draft
      // a route that exists can be sent right now — the view link needs no account
      // on either side, so sharing no longer waits behind "שמירת הטיול" and its signup
      syncDraftShare();
      // the chat tab: תכנון while planning, המלצות once saved
      const planning = isDraft && canEdit;
      const chatBtn = document.getElementById('recs-btn');
      chatBtn.dataset.page = planning ? 'plan' : 'recs';
      chatBtn.querySelector('.ab-label').textContent = planning ? 'תכנון' : 'המלצות';
      chatBtn.title = planning
        ? 'תכנון — צפי בונה איתכם את הטיול בשיחה'
        : 'המלצות — שיחה עם צפי על האזור והמקומות';
      if (!planning && TripPages.current() === 'plan') TripPages.replace('recs');
      TripPages.activate(TripPages.current()); // the tab lights up under its new page name
    }
    applyDraftState();

    let publishing = false;
    async function publishTrip() {
      if (publishing) return;
      // the wall, where it now stands: the trip becomes real to other people here, and
      // a guest is asked for the account that keeps it (the server refuses too — the
      // `guest` flag on its 401 is the same door, seen from a stale page)
      if (TRIPMAKER.isGuest()) { openAuthModal(publishTrip, 'register', 'publish_trip'); return; }
      publishing = true;
      // both save buttons say what is happening for as long as it happens: the save is a
      // request away, and a button that looks untouched after a tap gets tapped again
      const saveBtns = [finishBtn, document.getElementById('draft-finish-btn')];
      saveBtns.forEach((b) => { b.disabled = true; b.classList.add('is-saving'); b.setAttribute('aria-busy', 'true'); });
      const savingLabel = finishBtn.querySelector('.ab-label');
      const labelWas = savingLabel.textContent;
      savingLabel.textContent = 'שומרים…';
      const doneSaving = () => {
        saveBtns.forEach((b) => { b.disabled = false; b.classList.remove('is-saving'); b.removeAttribute('aria-busy'); });
        savingLabel.textContent = labelWas;
      };
      try {
        const updated = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/publish`, {
          method: 'POST', headers: canEditHeaders || {},
        });
        Object.assign(trip, updated); // no invite_token in the response — the loaded one survives
        // publishing is what mints a visible share code and turns on every sharing
        // surface. Until this fires, a trip cannot be shared at all — which is why
        // "nobody shares" was never a statement about what people want.
        TRIPMAKER.track?.('trip_published', {
          code: trip.share_code, days: trip.days,
          stops: tripItems.length, has_dates: !!trip.start_date,
          minutes_since_created: trip.created_at
            ? Math.round((Date.now() - new Date(trip.created_at).getTime()) / 60000) : null,
        });
        doneSaving();
        applyDraftState();
        openCelebration();
      } catch (e) {
        doneSaving();
        if (e.guest) { publishing = false; openAuthModal(publishTrip, 'register', 'publish_trip'); return; }
        // a toast, not a browser alert: the page stays usable and the button is right there
        TripPages.toast((e && e.message) || 'השמירה לא הצליחה — נסו שוב');
      }
      publishing = false;
    }
    finishBtn.onclick = publishTrip;
    document.getElementById('draft-finish-btn').onclick = publishTrip;
    document.getElementById('draft-share-btn').onclick = () => sendRoute('draft_card');

    // the celebration: the reveal of the TRIP MAKER PASS. The ticket behind the
    // modal is already visible, so closing it lands on the updated page.
    function openCelebration() {
      const wrap = document.createElement('div');
      wrap.className = 'modal-backdrop';
      wrap.innerHTML = `
        <div class="modal glass celebrate">
          <img class="tzafi" src="/img/tzafi/friend-aea7452c.webp" alt="" width="96" height="96" decoding="async">
          <h2>הטיול מוכן לדרך!</h2>
          <p class="modal-sub">זה קוד הטיול שלכם — משתפים אותו עם מי שרוצים, ושולחים לחברים קישור הזמנה לתכנון משותף</p>
          <div class="ticket glass" style="max-width:340px;margin:0 auto">
            <div class="ticket-label">✈ TRIP MAKER PASS ✈</div>
            <div class="code copyable" data-copy="${trip.share_code}" title="לחיצה מעתיקה את קוד הטיול">${trip.share_code}</div>
            <div class="ticket-sub">${TRIPMAKER.esc(trip.title)}</div>
            <hr class="divider">
            <button class="btn btn-amber" id="cele-wa" style="width:100%;justify-content:center">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/></svg>
              ${shareInvite ? 'הזמנה לתכנון בוואטסאפ' : 'שלחו לחבורה בוואטסאפ'}</button>
            <button class="btn btn-ghost" id="cele-copy" style="width:100%;justify-content:center;margin-top:8px">
              <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              ${shareInvite ? 'העתקת קישור הזמנה' : 'העתקת קישור'}</button>
            <div class="copy-feedback" id="cele-feedback"></div>
            <a class="ig-follow ig-ticket" href="https://www.instagram.com/tripmaker.co.il/" target="_blank" rel="noopener" data-ig="celebration"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg> רעיונות לטיול הבא? עקבו אחרינו באינסטגרם</a>
          </div>
          <button class="btn btn-ghost" id="cele-close" style="margin-top:16px">לטיול ›</button>
        </div>`;
      document.body.appendChild(wrap);
      void wrap.offsetWidth;
      wrap.classList.add('open');
      const celeFlash = (msg) => {
        const f = wrap.querySelector('#cele-feedback');
        f.textContent = msg;
        setTimeout(() => { f.textContent = ''; }, 2200);
      };
      wrap.querySelector('#cele-wa').onclick = () => waShare('celebration');
      wrap.querySelector('#cele-copy').onclick = async () => {
        trackShare('copy', 'celebration');
        await TRIPMAKER.copy(shareInvite ? inviteLink() : tripLink());
        celeFlash(shareInvite ? 'קישור ההזמנה הועתק! ✓' : 'הקישור הועתק! ✓');
      };
      wrap.querySelector('#cele-close').onclick = () => TRIPMAKER.closeOverlay(wrap, { remove: true });
      wrap.addEventListener('click', (e) => { if (e.target === wrap) TRIPMAKER.closeOverlay(wrap, { remove: true }); });
    }

    // ---- destinations: map, weather, hotels (with a switcher for multi-city trips) ----
    let dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
    if (!dests.length) dests = [{ name: trip.destination, country: trip.country, lat: null, lon: null }];
    // the route on a globe at the top of the hero, once the page has settled
    window.HeroGlobe?.show(dests);

    // the stops picker, minimized into the weather card's title row: two stops fit as
    // a button group, more than two only fit as a dropdown
    const switcher = document.getElementById('wx-dest');
    if (dests.length > 1) {
      switcher.hidden = false;
      if (dests.length > 2) {
        switcher.innerHTML = `<select aria-label="תחנה בטיול">${dests
          .map((d, i) => `<option value="${i}">${TRIPMAKER.esc(d.name)}</option>`).join('')}</select>`;
        switcher.querySelector('select').onchange = (e) => showDestination(dests[+e.target.value]);
      } else {
        switcher.innerHTML = dests.map((d, i) =>
          `<button type="button" class="wx-dest-btn${i === 0 ? ' active' : ''}" data-i="${i}"
             title="${TRIPMAKER.esc(d.name)}">${TRIPMAKER.esc(d.name)}</button>`).join('');
        switcher.querySelectorAll('.wx-dest-btn').forEach((b) => {
          b.onclick = () => {
            switcher.querySelectorAll('.wx-dest-btn').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
            showDestination(dests[+b.dataset.i]);
          };
        });
      }
    }

    // Is a trip ever opened while it is happening? Nothing recorded it, so the
    // "in-trip companion" question could not be reasoned about at all — the whole
    // difference between a once-a-year planner and a daily tool. One event on
    // load, only when today actually falls inside the trip's own dates.
    (function trackInTripOpen() {
      if (!trip.start_date) return;
      const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
      const today = startOfDay(Date.now());
      const start = startOfDay(trip.start_date);
      const end = trip.end_date
        ? startOfDay(trip.end_date)
        : start + Math.max((trip.days || 1) - 1, 0) * 86400000;
      if (today < start || today > end) return;
      TRIPMAKER.track?.('trip_open_during', {
        code: trip.share_code,
        day: Math.round((today - start) / 86400000) + 1,
        days: trip.days,
        role: canEdit ? 'editor' : 'viewer',
      });
    }());

    let currentDest = dests[0];
    let tripMapReady = false;

    async function showDestination(d) {
      // resolve coordinates once if this destination has none (old or free-text trips)
      if (d.lat == null) {
        const found = await GEO.searchPlaces(d.name).catch(() => []);
        if (found[0]) { d.lat = found[0].lat; d.lon = found[0].lon; if (!d.country) d.country = found[0].country; }
      }
      currentDest = d;
      paintMap(d);
      loadWeather(d);
    }

    // the map half of showDestination, on its own so the geocode backfill below can
    // bring the map up (or repaint it) without re-running the weather fetch
    function paintMap(d) {
      const mapQuery = `${d.name}${d.country && d.country !== d.name ? ', ' + d.country : ''}`;
      document.getElementById('map-caption').textContent = `📍 ${mapQuery}`;
      // a Leaflet map with nothing to frame (unresolvable free-text destination AND
      // no located stops) is a blank canvas — the name-keyed embed still shows a map
      const anythingLocated = d.lat != null || tripItems.some((it) => it.lat != null);
      if (TripMap.available() && (tripMapReady || anythingLocated)) {
        if (!tripMapReady) {
          mapWaiting = null;
          document.querySelector('#trip-map > iframe')?.remove(); // the fallback, if it was up
          tripMapReady = TripMap.init({
            trip,
            items: () => tripItems,
            currentDest: () => currentDest,
            openStop: (id) => TripCalendar.openStop(calCtx, id),
            dayDate,
            state, canEdit: editMode, // the stop panel shows the stop's cost, as the sheet does
            // it opens on the day being read; from the all-days views, on every day at once
            dayAt: () => (trip.days > 1 ? TripCalendar.dayAt() : 1),
            // and the itinerary comes back as it was left, on the day the map was left on
            onClose: (day, picked) => {
              markView(viewMode, true);
              if (!picked || !day || !TripCalendar.goDay(day)) return;
              const top = Math.max(0, container.getBoundingClientRect().top + window.scrollY - 96);
              const toHead = () => { if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' }); };
              toHead();
              // "back" puts the page where it stood on the other day; that comes after us
              requestAnimationFrame(toHead);
            },
            // the overnight point on the map opens that night's hotel card (editors —
            // the hotels page is theirs; a viewer sees the bed and its name)
            openHotel: canEdit && trip.days >= 2 ? (night) => TripModals.openHotels(modalCtx, { focusNight: night }) : null,
          });
        } else {
          TripMap.refresh();
        }
      } else {
        // Leaflet didn't load (stale cache, blocked vendor file) or there are no
        // coordinates anywhere — the old destination embed beats a dead box
        mapWaiting = () => { if (TripMap.available() && tripItems.some((it) => it.lat != null)) paintMap(currentDest); };
        document.getElementById('trip-map').innerHTML =
          `<iframe title="מפת היעד" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
             src="${TRIPMAKER.esc(TRIPMAKER.mapsEmbedUrl(mapQuery))}"></iframe>`;
      }
    }

    // Stops built before the AI kept its verified coordinates (and any the geocoder
    // missed on build day) carry a place name and no pin — the map would open on the
    // destination alone. The server geocodes them a batch at a time and stores what it
    // resolves, so this runs once in a trip's life; the pins appear as the batches land.
    // How far a geocoder hit may sit from the area it belongs to before it's the wrong
    // place with the right name — "Benny HaDayag, Eilat" resolves to a Rishon LeZion
    // branch 250km up the coast. 80km still clears a day-trip's outskirts.
    const LOCATE_MAX_KM = 80;
    const kmApart = (a, b) => {
      const rad = Math.PI / 180;
      return Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(b.lat * rad));
    };
    const destForItem = (it) =>
      tripDests.find((d) => d.name === it.area && d.lat != null) ||
      tripDests.find((d) => d.lat != null) || (currentDest.lat != null ? currentDest : null);
    const ccOf = (name) => (typeof COUNTRIES !== 'undefined' && name ? COUNTRIES.ccByName(name) : null);

    // What a geocoder hit is checked against (2026-12): a trip whose destinations are
    // whole countries ("תאילנד · סין · יפן") keeps each one at the country's middle —
    // Bangkok is 250km from Thailand's — so the old 80km-from-the-destination rule
    // turned away every stop of a 60-day trip, and 88 of its 128 stops never reached
    // the map. Now the nearest truth wins: a hit within 80km of the stops already
    // placed that day (or the days either side) comes first; otherwise the
    // destination vouches for it — 80km from a city, or anywhere inside the country
    // when the destination is a country (the geocoder's country code has to match,
    // so a same-name place across a border is still turned away).
    function locateRule(it) {
      const placed = (d) => tripItems.filter((x) => x.day_number === d && x.lat != null && x.id !== it.id);
      let near = placed(it.day_number);
      if (!near.length) near = [it.day_number - 1, it.day_number + 1].flatMap(placed);
      const nearOk = (h) => near.some((x) => kmApart(h, x) <= LOCATE_MAX_KM);
      // the stop's own destination may carry no point (a Phuket trip's "קוסמוי" was
      // saved without one): then "nearest located destination" is the wrong island
      // 200km away and every Samui stop was turned away. Its country still vouches.
      const own = tripDests.find((d) => d.name === it.area);
      const ownCc = own && own.lat == null ? (ccOf(own.country) || ccOf(own.name)) : null;
      const dest = destForItem(it);
      const countryCc = ownCc || (dest && ccOf(dest.name));
      // a travel day moves 700km (Bangkok → Chiang Mai), so a hit away from the day's
      // other stops is still taken when the destination vouches for it — but a hit
      // next to them always wins
      const destOk = !dest ? () => false
        : countryCc ? (h) => h.cc === countryCc && kmApart(h, dest) <= 2500
          : (h) => kmApart(h, dest) <= LOCATE_MAX_KM;
      const valid = (h) => Number.isFinite(h.lat) && Number.isFinite(h.lon);
      return {
        bias: near[0] || dest,
        cc: countryCc || (dest && ccOf(dest.country)) || null,
        pick: (hits) => hits.find((h) => valid(h) && nearOk(h)) || hits.find((h) => valid(h) && destOk(h)),
      };
    }

    // Photon refuses Render's datacenter IP, so the server-side pass comes back empty
    // in production while the very same lookup answers from here — the place picker
    // has always used it from the browser. Every visitor's page places what it can,
    // and a planner's own page posts the coordinates back so it happens once; a
    // viewer's page keeps them for the visit. Photon first (fast, no pacing); for what
    // it misses, Nominatim (the OSM geocoder — one request a second, by its rules).
    // Two rounds, so a stop placed early becomes the check for the rest of its day.
    const locateTried = new Set();
    let locating = false;
    async function locateInBrowser() {
      if (locating) return;
      locating = true;
      try {
        const found = [];
        let nominatimLeft = 150; // a second apiece, so a long trip's backfill runs a couple of minutes in the background
        for (let round = 0; round < 2; round++) {
          const todo = tripItems.filter((it) => it.lat == null && it.place_query && !locateTried.has(`${round}:${it.id}`)).slice(0, 140);
          if (!todo.length) break;
          // stops whose day already has a placed neighbour go first — they have the
          // tightest check, and each one placed tightens it for the next
          todo.sort((x, y) => (tripItems.some((z) => z.day_number === y.day_number && z.lat != null) ? 1 : 0)
            - (tripItems.some((z) => z.day_number === x.day_number && z.lat != null) ? 1 : 0));
          for (const it of todo) {
            locateTried.add(`${round}:${it.id}`);
            if (it.lat != null) continue;
            const rule = locateRule(it);
            const b = rule.bias;
            // photonPois, deliberately: this pass needs coordinates on every hit in one
            // request — the Google path answers with place_ids and would cost a details
            // call per stop for nothing the verifier hasn't already stored
            let hits = round === 1 && GEO.photonDown ? []
              : await GEO.photonPois(it.place_query, b && b.lat, b && b.lon).catch(() => []);
            let hit = rule.pick(hits);
            if (!hit && (round === 1 || GEO.photonDown) && nominatimLeft > 0) {
              nominatimLeft--;
              hits = await GEO.nominatim(it.place_query, { cc: rule.cc, near: b }).catch(() => []);
              hit = rule.pick(hits);
            }
            if (!hit) continue;
            it.lat = hit.lat; it.lon = hit.lon;
            if (canEdit) found.push({ id: it.id, lat: hit.lat, lon: hit.lon });
            if (tripMapReady) TripMap.refresh(); else paintMap(currentDest); // pins land one by one
            if (typeof TripTabs !== 'undefined' && TripTabs.refresh) TripTabs.refresh(); // "40 of 128 on the map"
          }
        }
        const missed = tripItems.filter((it) => it.lat == null && it.place_query).length;
        if (missed) console.warn(`trip: ${missed} stops still have no place on the map (no geocoder hit near their day)`);
        if (!found.length) return;
        // in batches: the route takes up to a few hundred at once, but a long trip's
        // first visit is the one that sends them all
        for (let i = 0; i < found.length; i += 100) {
          try {
            await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/locate`, {
              method: 'POST', headers: canEditHeaders, body: JSON.stringify({ coords: found.slice(i, i + 100) }),
            });
          } catch { /* the map is right for this visit either way; the next load retries */ }
        }
      } finally {
        locating = false;
      }
    }
    // stops that arrive while the page is open (the AI writing the rest of the trip,
    // the planning chat) are placed too, once things settle
    let locateTimer = null;
    function scheduleLocate() {
      if (!locateArmed) return;
      clearTimeout(locateTimer);
      locateTimer = setTimeout(() => {
        if (tripItems.some((it) => it.lat == null && it.place_query && !locateTried.has(`1:${it.id}`))) locateInBrowser();
      }, 4000);
    }

    async function locateStops() {
      let skip = 0; // stops already asked about — a name the geocoder can't place stays null
      for (let round = 0; round < 8; round++) {
        if (!tripItems.some((it) => it.lat == null && it.place_query)) return;
        let r;
        try {
          r = await TRIPMAKER.api(`/api/trips/code/${trip.share_code}/locate`, {
            method: 'POST', body: JSON.stringify({ skip }),
          });
        } catch { return; } // a viewer's map is not worth an error toast
        const byId = new Map(tripItems.map((it) => [it.id, it]));
        for (const l of r.located || []) {
          const it = byId.get(l.id);
          if (it) { it.lat = l.lat; it.lon = l.lon; }
        }
        // repaint the map only — the list and calendar key their map links off
        // place_query, so nothing else changes under the user's hands mid-visit
        if ((r.located || []).length) {
          if (tripMapReady) TripMap.refresh(); else paintMap(currentDest);
        }
        skip += (r.attempted || 0) - (r.located || []).length; // the failures, kept behind us
        if (!r.remaining) return;
      }
    }

    const weatherDayHtml = (w) => `
          <div class="weather-day" title="${GEO.weatherLabel(w.code)}${w.est ? ' · ממוצע היסטורי' : ''}">
            <div class="wd-name">${new Date(w.date + 'T00:00').toLocaleDateString('he-IL', { weekday: 'short' })}</div>
            <div class="wd-icon">${GEO.weatherIcon(w.code)}</div>
            <div class="wd-temp">${w.max}°<span>${w.min}°</span></div>
          </div>`;

    // Each day's weather is the weather where that day is spent: a route that moves from
    // Bangkok to Hanoi, or from Palermo to Syracuse, used to wear its first stop's on every
    // day header (2026-12-22). One ask per place, eight places at most; a day whose place
    // isn't known, or didn't answer, takes the destination's.
    async function weatherWhereSlept(d, ask) {
      const spot = (p) => `${(+p.lat).toFixed(1)},${(+p.lon).toFixed(1)}`;
      const home = { lat: +d.lat, lon: +d.lon };
      const asks = new Map([[spot(home), home]]);
      const where = [];
      for (let n = 1; n <= trip.days; n++) {
        const b = TripBases.ofDay(state, n);
        const p = b && b.lat != null ? { lat: b.lat, lon: b.lon } : home;
        if (!asks.has(spot(p)) && asks.size < 8) asks.set(spot(p), p);
        where[n] = asks.has(spot(p)) ? spot(p) : spot(home);
      }
      const used = [...new Set([...where.filter(Boolean), spot(home)])];
      const got = new Map(await Promise.all(used.map(async (k) => {
        const rows = await ask(asks.get(k).lat, asks.get(k).lon).catch(() => []);
        return [k, new Map((rows || []).map((w) => [w.date, w]))];
      })));
      const out = [];
      for (let n = 1; n <= trip.days; n++) {
        const iso = dayDate(n) && TRIPMAKER.isoDate(dayDate(n));
        const w = iso && (got.get(where[n]).get(iso) || got.get(spot(home)).get(iso));
        if (w) out.push(w);
      }
      return out;
    }
    // with a stop chosen in the card's switcher, the strip shows that stop's own days
    // (`list`: one entry per trip day, holes included)
    function ofDest(d, list) {
      const own = dests.length > 1 ? list.filter((w, i) => w && (TripBases.ofDay(state, i + 1) || {}).area === d.name) : [];
      return own.length ? own : list.filter(Boolean);
    }

    async function loadWeather(d) {
      const card = document.getElementById('weather-card');
      const sub = document.getElementById('weather-sub');
      sub.hidden = true;
      // without dates the strip can only be "the coming week at the destination" —
      // nothing to do with this trip. applyDates() calls back once they're picked.
      if (!trip.start_date || d.lat == null) { card.style.display = 'none'; return; }
      card.style.display = '';
      weatherFor = weatherSpots();
      document.getElementById('weather-row').innerHTML = `
        <div class="weather-day">
          <span class="skl skl-wd-name"></span><span class="skl skl-wd-icon"></span><span class="skl skl-wd-temp"></span>
        </div>`.repeat(7);
      try {
        // beyond the 16-day horizon no forecast can reach the trip — say what the
        // trip's dates are TYPICALLY like there (last two years, averaged) instead
        // of showing this week's weather for a trip that starts next month
        const startD = dayDate(1);
        const daysUntil = startD
          ? Math.round((startD - new Date(new Date().setHours(0, 0, 0, 0))) / 86400000) : null;
        if (daysUntil != null && daysUntil > 15) {
          const tripDates = Array.from({ length: trip.days }, (_, i) => TRIPMAKER.isoDate(dayDate(i + 1)));
          const all = await weatherWhereSlept(d, (lat, lon) => GEO.typicalWeather(lat, lon, tripDates));
          if (all.length) {
            weatherByDate = {};
            for (const w of all) weatherByDate[w.date] = w;
            const est = ofDest(d, tripDates.map((x) => weatherByDate[x]));
            renderItinerary(); // day headers pick up the typical-weather numbers
            sub.textContent = 'טיפוסי לתאריכים האלה — ממוצע השנתיים האחרונות · תחזית אמיתית תופיע כשמתקרבים';
            sub.hidden = false;
            document.getElementById('weather-row').innerHTML = est.slice(0, 7).map(weatherDayHtml).join('');
            return;
          }
          // archive unavailable — fall through to the plain forecast strip below
        }
        // past the guard above the trip always has dates, so the window is always the
        // 16 days it takes to align the forecast per itinerary day
        const days = await weatherWhereSlept(d, (lat, lon) => GEO.forecast(lat, lon, 16));
        weatherByDate = {};
        for (const w of days) weatherByDate[w.date] = w;
        // the forecast runs from today, so it reaches this trip only while the trip is
        // near enough or under way. When none of its days are in it — the trip is over,
        // or it's far off and the archive above didn't answer — there is nothing to say
        // about its days, and the coming week at the destination isn't it.
        const tripDays = ofDest(d, Array.from({ length: trip.days }, (_, i) => dayDate(i + 1))
          .map((d2) => d2 && weatherByDate[TRIPMAKER.isoDate(d2)]));
        if (!tripDays.length) { weatherByDate = {}; card.style.display = 'none'; return; }
        renderItinerary(); // stamp each day header with its own forecast
        document.getElementById('weather-row').innerHTML = tripDays.slice(0, 7).map(weatherDayHtml).join('');
        card.style.display = '';
      } catch { card.style.display = 'none'; }
    }

    showDestination(dests[0]);
    // the server stores what it can place for anyone; the page places the rest itself
    // (and stores it only when this visitor may edit the trip)
    locateArmed = true;
    // both at once: the server's batches take a while, and each side skips a stop the
    // other has already placed
    locateInBrowser();
    if (!canEdit) locateStops();
    const ticketCode = document.getElementById('ticket-code');
    ticketCode.textContent = trip.share_code;
    ticketCode.classList.add('copyable');
    ticketCode.title = 'לחיצה מעתיקה את קוד הטיול';
    showReady();
    keepHero();
  }

  // ---------- WebMCP: the tools that only exist while a trip is open ----------
  // These go through the page's own addItem/saveItem/deleteItem rather than calling the
  // API directly, so an agent's edit lands in both views and the ambient UI exactly as a
  // human's would. A tool that wrote straight to the server would leave the open page
  // showing an itinerary that no longer exists.
  function registerTripTools(ctx) {
    if (typeof TRIPMAKER === 'undefined' || !TRIPMAKER.mcp || !TRIPMAKER.mcp.stopProps) return;
    const { register, ok, fail } = TRIPMAKER.mcp;
    const stopProps = TRIPMAKER.mcp.stopProps;
    const { trip, state, canEdit, addItem, saveItem, deleteItem, items } = ctx;

    // stop ids come from tripmaker_current_trip / tripmaker_get_trip; resolving here
    // means a stale id is a readable tool error instead of a crash
    const findStop = (id) => items().find((it) => String(it.id) === String(id));
    const readOnly = () => fail(
      'This trip is read-only for the current user. Only the owner and trip participants can edit it — a participant joins through an invite link.'
    );
    const publicStop = (it) => ({
      id: it.id,
      day_number: it.day_number,
      title: it.title,
      time_label: it.time_label || null,
      category: it.category || null,
      area: it.area || null,
      note: it.note || null,
      place_query: it.place_query || null,
      lat: it.lat ?? null,
      lon: it.lon ?? null,
      cost: canEdit ? (it.cost ?? null) : null,
    });
    // only the fields the API accepts on a stop, and only the ones actually supplied —
    // the PATCH endpoint treats a present key as an instruction to write it, so passing
    // undefined through would blank out fields the agent never mentioned
    const pickStopFields = (input) => {
      const out = {};
      for (const key of Object.keys(stopProps)) {
        if (input[key] !== undefined) out[key] = input[key];
      }
      return out;
    };

    register({
      name: 'tripmaker_current_trip',
      title: 'The trip on screen',
      description: 'The trip currently open in the browser, with every stop and its id, straight from the page state. Use this instead of tripmaker_get_trip while a trip page is open — it reflects unsaved-to-your-view edits made moments ago.',
      annotations: { readOnlyHint: true, untrustedContentHint: true },
      inputSchema: { type: 'object', properties: {} },
      execute: async () => {
        const byDay = new Map();
        for (const it of items()) {
          if (!byDay.has(it.day_number)) byDay.set(it.day_number, []);
          byDay.get(it.day_number).push(publicStop(it));
        }
        return ok({
          code: trip.share_code,
          url: location.origin + '/trip/' + trip.share_code,
          title: trip.title,
          destination: trip.destination,
          destinations: Array.isArray(trip.destinations) ? trip.destinations : [],
          days: trip.days,
          start_date: trip.start_date || null,
          end_date: trip.end_date || null,
          is_draft: !!trip.is_draft,
          can_edit: !!canEdit,
          stop_count: items().length,
          itinerary: Array.from({ length: trip.days }, (_, i) => i + 1)
            .map((day) => ({ day, stops: byDay.get(day) || [] })),
          hotels: canEdit ? (state.hotels || []) : (state.hotels || []).map((h) => ({ ...h, price_total: null, note: null })),
          budget: canEdit ? (state.budget || null) : null,
        });
      },
    });

    register({
      name: 'tripmaker_add_stop',
      title: 'Add a stop',
      description: 'Add one stop to a day of the open trip. The page repaints immediately. Adding many stops means many calls — to build a whole itinerary at once, use tripmaker_create_trip with its items array instead.',
      annotations: { readOnlyHint: false },
      inputSchema: {
        type: 'object',
        properties: stopProps,
        required: ['day_number', 'title'],
      },
      execute: async (input) => {
        if (!canEdit) return readOnly();
        if (!String(input.title || '').trim()) return fail('title is required');
        const day = parseInt(input.day_number, 10);
        if (!(day >= 1 && day <= trip.days)) return fail(`day_number must be between 1 and ${trip.days}`);
        const item = await addItem({ ...pickStopFields(input), day_number: day });
        return ok({ added: true, stop: publicStop(item) });
      },
    });

    register({
      name: 'tripmaker_update_stop',
      title: 'Edit a stop',
      description: 'Change fields on an existing stop of the open trip. Only the fields you pass are touched — everything else keeps its value. Pass day_number to move a stop to a different day.',
      annotations: { readOnlyHint: false },
      inputSchema: {
        type: 'object',
        properties: {
          stop_id: { type: 'integer', description: 'id of the stop, from tripmaker_current_trip.' },
          ...stopProps,
        },
        required: ['stop_id'],
      },
      execute: async (input) => {
        if (!canEdit) return readOnly();
        const item = findStop(input.stop_id);
        if (!item) return fail('no stop with id ' + input.stop_id + ' in this trip');
        const patch = pickStopFields(input);
        if (!Object.keys(patch).length) return fail('nothing to update — pass at least one field besides stop_id');
        if (patch.day_number !== undefined) {
          const day = parseInt(patch.day_number, 10);
          if (!(day >= 1 && day <= trip.days)) return fail(`day_number must be between 1 and ${trip.days}`);
          patch.day_number = day;
        }
        const updated = await saveItem(item, patch);
        return ok({ updated: true, stop: publicStop(updated) });
      },
    });

    register({
      name: 'tripmaker_delete_stop',
      title: 'Delete a stop',
      description: 'Remove a stop from the open trip. This cannot be undone — read the stop with tripmaker_current_trip and confirm it is the right one before calling.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: {
        type: 'object',
        properties: { stop_id: { type: 'integer', description: 'id of the stop, from tripmaker_current_trip.' } },
        required: ['stop_id'],
      },
      execute: async ({ stop_id }) => {
        if (!canEdit) return readOnly();
        const item = findStop(stop_id);
        if (!item) return fail('no stop with id ' + stop_id + ' in this trip');
        const removed = publicStop(item);
        await deleteItem(item);
        return ok({ deleted: true, stop: removed });
      },
    });
  }

  load();
})();
