// Shared: auth state, header rendering, auth modal, small helpers.

// smart TVs and phones of 2019-2021 (Chrome 79 on an LG set, Dec 2026) lack this one, and the
// map library calls it: without it the page's map never draws
if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// The storage prefix moved with the rename (tripi_* → tripmaker_*). Carry over
// whatever a browser still holds so an open session keeps its login, likes and
// drafts instead of silently starting from scratch. Runs before anything reads a
// key, and is a no-op once the old keys are gone.
(() => {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith('tripi_')) continue;
      const renamed = 'tripmaker_' + key.slice('tripi_'.length);
      if (localStorage.getItem(renamed) === null) localStorage.setItem(renamed, localStorage.getItem(key));
      localStorage.removeItem(key);
    }
  } catch { /* storage blocked — nothing to carry over */ }
})();

// /plan opens ready (Dec 14): on any page that links to it, once the page itself has
// settled, the planner's scripts, sheets, Tzafi's face and the globe's library are
// fetched in the background. Their URLs carry the deploy's stamp (lib/asset-version)
// and are served immutable, so the tap on "plan a trip" finds them in the browser's
// cache and the chat is up with the page. fetch() rather than <link rel=prefetch>,
// which Safari ignores. Skipped on Save-Data and on slow connections.
(() => {
  const me = document.currentScript && document.currentScript.src;
  const v = me ? (/[?&]v=([^&]+)/.exec(me) || [])[1] : '';
  if (!v || location.pathname.startsWith('/plan')) return;
  const net = navigator.connection;
  if (net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || ''))) return;
  let warmed = false;
  const warm = () => {
    if (warmed || !document.querySelector('a[href^="/plan"], [data-href^="/plan"]')) return;
    warmed = true;
    ['/js/datepicker.js', '/js/plan.js', '/js/dest-photos.js', '/js/plan-magic.js', '/js/plan-chat.js',
      '/css/plan.css', '/css/plan-magic.css', '/css/plan-chat.css']
      // the English page asks for the mirrored sheets (lib/i18n.js), so those are the ones to warm
      .map((u) => (document.documentElement.lang === 'en' ? u.replace(/^\/css\//, '/ltr/css/') : u))
      .forEach((u) => { fetch(`${u}?v=${v}`, { priority: 'low' }).catch(() => {}); });
    fetch('/img/tzafi/friend-face-2ffff6f0.webp', { priority: 'low' }).catch(() => {});
    warmGlobe(v);
  };
  const later = () => (window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 4000 }) : setTimeout(warm, 1500));
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
  // a finger on the way to /plan doesn't wait for the page to be idle
  const soon = (e) => { if (e.target.closest && e.target.closest('a[href^="/plan"], [data-href^="/plan"]')) warm(); };
  addEventListener('pointerdown', soon, { passive: true, capture: true });
  addEventListener('mouseover', soon, { passive: true, capture: true });
})();

// The /plan globe, finished, the moment /plan opens (Ofir, Dec 15: "שהגלובוס יטען ברוב
// הפעמים מיד כשאתה נכנס ליצירת טיול"): its library, its poster (the picture of the finished
// globe that stands in while the library starts) and the imagery tiles it opens with go
// straight into the service worker's globe cache (sw.js, GLOBE), which no deploy empties
// — written from here, so they are there even before the worker controls this page.
// What is there already is not fetched again: the megabyte of library once per phone, not
// once per deploy. The tiles are the ones this phone's globe last opened with (plan-magic.js
// keeps them), or the whole planet at the zooms it opens at.
function warmGlobe(v) {
  if (!window.caches) return;
  const big = window.matchMedia('(min-width: 1000px)').matches;
  // plan-magic.js POSTERS; sw.js GLOBE
  const POSTER = big ? '/img/globe-poster-l-525f783d.webp' : '/img/globe-poster-s-c5e85073.webp';
  const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';
  let tiles = [];
  try { tiles = (localStorage.getItem(`tm_globe_tiles_${big ? 'l' : 's'}`) || '').split(',').filter((k) => /^\d\/\d+\/\d+$/.test(k)); } catch { /* no storage */ }
  if (!tiles.length) {
    const all = (z, x0 = 0, x1 = 2 ** z - 1, y0 = 0, y1 = 2 ** z - 1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push(`${z}/${y}/${x}`);
    };
    if (big) { all(2); all(3, 2, 6, 1, 5); } else { all(1); all(2); }
  }
  caches.open('tripmaker-globe-ml-5.24').then(async (cache) => {
    const keep = async (url, key, cors) => {
      if (await cache.match(key)) return;
      const res = await fetch(url, cors ? { mode: 'cors', credentials: 'omit', priority: 'low' } : { priority: 'low' });
      if (res.ok) await cache.put(key, res);
    };
    const o = location.origin;
    await Promise.all([
      keep(POSTER, o + POSTER),
      keep(`/vendor/maplibre/maplibre-gl.js?v=${v}`, o + '/vendor/maplibre/maplibre-gl.js'),
      keep(`/vendor/maplibre/maplibre-gl.css?v=${v}`, o + '/vendor/maplibre/maplibre-gl.css'),
    ].map((p) => p.catch(() => {})));
    for (let i = 0; i < tiles.length; i += 6) {
      await Promise.all(tiles.slice(i, i + 6).map((k) => keep(SAT + k, SAT + k, true).catch(() => {})));
    }
  }).catch(() => {});
}

// No pinch / double-tap zoom — in the browser and as a home-screen app.
// iOS Safari ignores user-scalable=no in the browser; blocking the gesture
// events is what actually stops a pinch there.
(() => {
  const stop = (e) => e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  document.addEventListener('gestureend', stop, { passive: false });
  document.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
})();

// Inside the iPhone app (ios/, WebScreen.swift): the planner and the full trip page are this
// site in a window of the app, which has its own tabs, sign-in, settings and reminders. So
// here the page drops what the app already does, and hands it the rest by message.
const TM_APP = (() => { try { return window.webkit?.messageHandlers?.tripmaker || null; } catch { return null; } })();
if (TM_APP) document.documentElement.classList.add('tm-app');

// the website stopped asking about the AI on Dec 28 2026: an old "לא עכשיו" holds nobody back
if (!TM_APP && !/TripMakerApp/.test(navigator.userAgent)) try { localStorage.removeItem('tm_ai_no'); } catch { /* no storage */ }

const TRIPMAKER = {
  token: localStorage.getItem('tripmaker_token'),
  user: JSON.parse(localStorage.getItem('tripmaker_user') || 'null'),

  saveAuth(token, user) {
    this.token = token; this.user = user;
    localStorage.setItem('tripmaker_token', token);
    localStorage.setItem('tripmaker_user', JSON.stringify(user));
    if (TM_APP) TM_APP.postMessage({ token, user }); // a guest made here is the app's guest too
    this.claimReferral();
  },
  // A guest is a user with no account behind it (lib/guest.js): a row and a token, minted
  // the first time this browser creates a trip, so the wizard, the planning chat and the
  // itinerary all work before anyone signs up. `user` is set for a guest — every
  // "who owns this" check keeps working — and `account()` is what the two doors that
  // need a person (saving/sharing a trip, joining someone else's) ask instead.
  isGuest() { return !!(this.user && this.user.is_guest); },
  account() { return !!(this.user && !this.user.is_guest); },
  // who they are on the trip that is open: on another device of its maker's, the maker (trip.js)
  tripMe: null,
  me() { return this.tripMe || (this.user ? this.user.id : null); },
  // The traveller's trips as last seen, kept on this device (Dec 15: "קצת קשה להגיע
  // לטיולים שלי"). Two pages need them before any request returns: the header decides
  // whether it has a "הטיולים שלי" button, and the home page draws the trips on top in
  // the first paint instead of sliding them in over the pitch once the answer arrives.
  // null = never seen on this device (a fresh sign-in): callers assume "has trips",
  // because a token almost always means at least one (a guest is minted by making one).
  // Only what the home cards draw is kept, and it is dropped on sign-out.
  cachedTrips() {
    if (!this.token) return [];
    try { const v = JSON.parse(localStorage.getItem('tripmaker_trips') || 'null'); return Array.isArray(v) ? v : null; }
    catch { return null; }
  },
  noteTrips(list) {
    if (!Array.isArray(list)) return;
    const keep = ['id', 'share_code', 'title', 'destination', 'country', 'emoji', 'cover_image', 'start_date', 'end_date', 'days', 'is_draft', 'is_mine', 'elsewhere', 'abroad'];
    const slim = list.map((t) => {
      const o = Object.fromEntries(keep.map((k) => [k, t[k] ?? null]));
      const dests = Array.isArray(t.destinations) ? t.destinations.filter((d) => d) : [];
      // the flags' countries, and whether the trip's hero opens on the globe (more than
      // ~3.5° from home, trip-hero-globe.js abroad): page-shell.js draws the hero from here
      o.destinations = dests.map((d) => ({ name: d.name || null, cc: d.cc || null }));
      if (o.abroad == null) o.abroad = dests.some((d) => d.lat != null && d.lon != null && Math.hypot(d.lat - 32.01, (d.lon - 34.88) * 0.85) >= 3.5);
      return o;
    });
    const had = this.cachedTrips();
    try { localStorage.setItem('tripmaker_trips', JSON.stringify(slim)); } catch { /* full or blocked: the next visit asks again */ }
    // the header's button follows a change between "none" and "some"
    const before = had === null ? true : had.length > 0;
    if (before !== slim.length > 0) document.dispatchEvent(new Event('tm:trips'));
  },
  // The trips somebody is most likely to open next, read before they are asked for: right
  // after the list itself arrived (the database is awake then, and this is one small read
  // each) and only those this phone has no copy of. They go where the trip page keeps its
  // own last copy (trip.js keepTrip), so even a first opening is drawn at once and only
  // corrected by the server. A draft is never kept: its page may still be building it.
  readAhead(list) {
    if (!Array.isArray(list) || !window.caches || !this.token) return;
    const net = navigator.connection;
    if (net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || ''))) return;
    const today = new Date().toLocaleDateString('en-CA');
    const last = (t) => String(t.end_date || t.start_date || '').slice(0, 10);
    const rank = (t) => (!last(t) ? 1 : last(t) >= today ? 0 : 2); // ahead or under way, undated, behind
    const next = list.filter((t) => t && !t.is_draft && t.share_code)
      .sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? -1 : 1) * String(a.start_date || '').localeCompare(String(b.start_date || ''))).slice(0, 3);
    const token = this.token;
    setTimeout(async () => {
      try {
        const cache = await caches.open('tripmaker-trips');
        for (const t of next) {
          const key = '/kept/' + t.share_code;
          const k = await cache.match(key).then((r) => (r ? r.json() : null)).catch(() => null);
          if (k && k.who === this.who() && Date.now() - k.at < 13 * 864e5) continue;
          if (document.visibilityState !== 'visible' || this.token !== token) return;
          const d = await this.api('/api/trips/code/' + encodeURIComponent(t.share_code));
          if (d && d.trip && !d.trip.is_draft && this.token === token) await cache.put(key, new Response(JSON.stringify({ at: Date.now(), who: this.who(), data: d }), { headers: { 'Content-Type': 'application/json' } }));
        }
      } catch { /* the trip opens from the network, as before */ }
    }, 900);
  },
  hasTrips() { const c = this.cachedTrips(); return !!this.user && (c === null || c.length > 0); },
  // someone to own the trip about to be created: the signed-in user, the guest this
  // browser already is, or a guest minted right now. Rejects only when even that
  // fails, and the caller falls back to the sign-up it used to open.
  // One at a time: two presses a second apart used to mint two guests, and the second one's
  // sign-in replaced the first's, so the trip just made opened as a stranger's (Dec 27 2026).
  // And one at a time in the whole browser: two windows of it, pressed together, each minted
  // a guest of its own, and the storage they share kept the second one only.
  _identity: null,
  ensureIdentity() {
    if (!this._identity) {
      const alone = (fn) => (!this.user && navigator.locks && navigator.locks.request ? navigator.locks.request('tm-guest', fn) : fn());
      this._identity = alone(async () => {
        if (!this.user) { // the other window's, made while this one waited
          try {
            const [token, user] = [localStorage.getItem('tripmaker_token'), JSON.parse(localStorage.getItem('tripmaker_user') || 'null')];
            if (token && user) { this.token = token; this.user = user; renderHeader(); }
          } catch { /* no storage: this window is on its own */ }
        }
        if (!this.user && window.__tmBack) await window.__tmBack.then(takeBack); // the one they were, before a new one
        if (this.user) return this.user;
        const data = await this.api('/api/auth/guest', { method: 'POST' });
        this.saveAuth(data.token, data.user);
        renderHeader();
        return this.user;
      }).finally(() => { this._identity = null; });
    }
    return this._identity;
  },
  // run `fn` with someone to own what it makes: the signed-in user, this browser's
  // guest, or a guest minted now. Copying a trip is not one of the two doors that need
  // a person (PLAYBOOK §1), so it no longer opens the sign-up first; only when even a
  // guest can't be minted does the old register-then-continue path come back.
  withIdentity(fn, reason) {
    if (this.user) return fn();
    this.ensureIdentity().then(() => fn(), () => openAuthModal(fn, 'register', reason));
  },
  // A route that is already written, opened as a trip of theirs: a guide's ('guides', slug) or
  // a published trip's ('itineraries', id). One request, no AI (routes/guide-trips.js); it
  // lands on the days. Rejects when no trip came, and the caller has somewhere else to go.
  async openReadyTrip(kind, id, from) {
    await this.ensureIdentity();
    const t = await this.api(`/api/${kind}/${id}/trip`, { method: 'POST' });
    const guide = kind === 'guides';
    const seen = { [guide ? 'guide' : 'itinerary']: id, from, days: t.days, ai_declined: this.aiDeclined() };
    this.trackNow(guide ? 'guide_trip_opened' : 'itinerary_trip_opened', { ...seen, code: t.share_code, stops: t.stops || null, existing: t.existing, path: location.pathname });
    if (!t.existing) this.trackNow('trip_created', { ...seen, path: guide ? 'guide' : 'itinerary', share_code: t.share_code });
    try { sessionStorage.setItem('tm_land_route', t.share_code); } catch { /* lands at the top */ }
    location.href = `/trip/${t.share_code}`;
  },
  // a friend's ?ref= link, kept from whichever page it landed on and handed to the
  // server on the first sign-in after it. The server accepts it only for a brand-new
  // account, so calling this after a plain login is harmless — and the code is dropped
  // either way, so it is never claimed twice
  claimReferral() {
    let ref = null;
    try { ref = localStorage.getItem('tripmaker_ref'); } catch { /* no storage */ }
    if (!ref || !this.token) return;
    try { localStorage.removeItem('tripmaker_ref'); } catch { /* no storage */ }
    this.api('/api/me/referral/claim', { method: 'POST', body: JSON.stringify({ ref }) }).catch(() => {});
  },
  // the cached user is whatever login returned, possibly months ago — re-read it so
  // an admin promotion (or rename) shows up without forcing a logout/login round
  async refreshUser() {
    if (!this.token) return false;
    try {
      const me = await this.api('/api/me');
      this.noteAi(me.ai_ok);
      const changed = !this.user || this.user.is_admin !== me.is_admin || this.user.name !== me.name
        || !!this.user.is_guest !== !!me.is_guest;
      this.takeToken(me);
      this.user = me;
      localStorage.setItem('tripmaker_user', JSON.stringify(me));
      return changed;
    } catch {
      return false; // offline, or an expired token — api() has already dealt with that one
    }
  },
  // the server hands a fresh token to whoever comes back (routes/auth.js /api/me)
  takeToken(me) {
    if (!me || !me.token) return;
    this.token = me.token;
    localStorage.setItem('tripmaker_token', me.token);
    delete me.token;
  },
  // The same person's newer sign-in, here or left by another tab of this browser: take it.
  // Never somebody else's: what was asked as one person is not sent again as another. → taken?
  newerToken(old) {
    const whose = (t) => { try { return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).id || null; } catch { return null; } };
    const now = this.token === old ? localStorage.getItem('tripmaker_token') : this.token;
    if (!now || now === old || !whose(old) || whose(now) !== whose(old)) return false;
    this.token = now;
    return true;
  },
  // The sign-in ran out (a month without a visit), or the password was changed elsewhere. It used to stay on the phone as a dead
  // key: the header still said "signed in", the person's own trip opened as a stranger's,
  // and every button answered "ההתחברות פגה" with nowhere to log in. Now the dead key goes
  // and, on the pages that are about their own trips, the login opens and then goes on.
  signInAgain() {
    if (!this.token) return;
    const was = this.user;
    this.token = null; this.user = null;
    localStorage.removeItem('tripmaker_token');
    localStorage.removeItem('tripmaker_user');
    renderHeader();
    if (!was || was.is_guest || !/^\/(trip\/|my|plan|friends|admin)/.test(location.pathname)) return;
    openAuthModal(() => location.reload(), 'login', 'expired');
    const wrap = document.getElementById('auth-modal');
    if (!wrap) return;
    wrap.querySelector('#auth-title').textContent = 'מתחברים שוב';
    wrap.querySelector('#auth-sub').textContent = 'אחרי הכניסה הכול כאן, כמו שהשארתם.';
    if (was.email) wrap.querySelector('#auth-email').value = was.email;
  },
  logout() {
    // this phone stops ringing for the person who left it; the browser's own permission stays,
    // so whoever signs in here next is handed the notifications again (push.js sync)
    const quiet = Promise.race([Promise.all([this.token ? this.muteHere(this.token) : null, this.leaveHere()]), new Promise((r) => setTimeout(r, 1500))]);
    this.token = null; this.user = null;
    localStorage.removeItem('tripmaker_token');
    localStorage.removeItem('tripmaker_user');
    localStorage.removeItem('tripmaker_trips');
    window.TMShell?.drop();
    Promise.all([quiet, window.TMMotion?.forgetTrips?.()]).catch(() => {}).then(() => { location.href = '/'; });
  },
  // ---- the AI (lib/ai-consent.js) ----
  // On the website nobody is asked: the AI is on, unless they switched it off in the settings
  // (ai_ok false on the person). Inside the iPhone app the first tap that needs the model
  // opens a short sheet: who gets the text, and what is sent. The yes is kept on the device
  // and, once there is somebody, on them.
  asksAi: !!TM_APP || /TripMakerApp/.test(navigator.userAgent),
  aiOk() {
    if (!this.asksAi) return !(this.user && this.user.ai_ok === false);
    try { return localStorage.getItem('tm_ai_ok') === '1'; } catch { return !!this._aiOk; }
  },
  noteAi(ok) {
    if (ok !== true && ok !== false) return;
    if (!this.asksAi) {
      if (this.user) { this.user.ai_ok = ok; try { localStorage.setItem('tripmaker_user', JSON.stringify(this.user)); } catch { /* this visit only */ } }
      return;
    }
    this._aiOk = ok;
    try { if (ok) { localStorage.setItem('tm_ai_ok', '1'); localStorage.removeItem('tm_ai_no'); } else localStorage.removeItem('tm_ai_ok'); } catch { /* this visit only */ }
  },
  // No AI for them: switched off in the settings or, in the app, a "לא עכשיו" with no yes
  // since (`within`: in the last so many ms). What a page would ask the AI for by itself then does not ask at all, and it offers the way
  // that needs no AI first. A button that names the AI still opens the sheet: their own tap.
  aiDeclined(within = Infinity) {
    if (this.aiOk()) return false;
    if (!this.asksAi) return true;
    let at = this._aiNo;
    try { at = Math.max(at, +localStorage.getItem('tm_ai_no') || 0); } catch { /* this visit only */ }
    return at > 0 && Date.now() - at < within;
  },
  // → true once they said yes (at once when they already have). `tap`: they pressed an AI
  // button. Reading along in a chat is not a tap: after a "not now" it stays quiet.
  _aiAsk: null, _aiNo: 0,
  askAi({ tap = true } = {}) {
    if (this.aiOk()) return Promise.resolve(true);
    if (!this.asksAi) {
      if (tap) window.TripPages?.toast?.('ה-AI כבוי אצלכם. אפשר להדליק אותו בהגדרות', 'err');
      return Promise.resolve(false);
    }
    if (this._aiAsk) return this._aiAsk;
    if (!tap && this.aiDeclined()) return Promise.resolve(false);
    (this.trackNow || this.track)?.call(this, 'ai_permission_shown', { page: location.pathname.split('/')[1] || 'home' });
    this._aiAsk = tmSheet({
      id: 'ai-ask',
      title: 'לתכנן עם AI?',
      body: `<p class="modal-sub">מה שתכתבו, פרטי הטיול וקבצים שתצרפו לצ'אט יישלחו ל-⁠OpenAI, שמפעילה את ה-AI. <a href="/privacy" target="_blank" rel="noopener">מדיניות הפרטיות</a></p>`,
      yes: 'מאשרים וממשיכים', no: 'לא עכשיו',
    }).then(async (ok) => {
      // the page may move on in the same breath, so neither waits for a batch
      (this.trackNow || this.track)?.call(this, ok ? 'ai_permission_accepted' : 'ai_permission_declined', { page: location.pathname.split('/')[1] || 'home' });
      this._aiNo = ok ? 0 : Date.now();
      if (!ok) try { localStorage.setItem('tm_ai_no', String(this._aiNo)); } catch { /* this visit only */ }
      if (ok) {
        this.noteAi(true);
        if (this.token) await this.api('/api/me/ai', { method: 'POST', body: JSON.stringify({ ok: true }) }).catch(() => { /* the header says it too */ });
      }
      return ok;
    }).finally(() => { this._aiAsk = null; });
    return this._aiAsk;
  },
  // everything this browser holds about the person who just deleted themselves
  async forgetDevice() {
    const lang = localStorage.getItem('tm_lang');
    await Promise.race([Promise.all([this.token ? this.muteHere(this.token) : null, this.leaveHere()]), new Promise((r) => setTimeout(r, 1500))]);
    this.token = null; this.user = null;
    try { localStorage.clear(); sessionStorage.clear(); if (lang) localStorage.setItem('tm_lang', lang); } catch { /* blocked */ }
    try { window.posthog?.reset?.(); } catch { /* no analytics here */ }
    try { indexedDB.deleteDatabase('tripmaker-docs'); } catch { /* none */ }
    if (window.caches) await caches.keys().then((ks) => Promise.all(ks.filter((k) => /^tripmaker-(trips|pages)/.test(k)).map((k) => caches.delete(k)))).catch(() => {});
  },
  // people whose gallery trips this reader asked not to see (routes/reports.js)
  hiddenPeople() { try { const v = JSON.parse(localStorage.getItem('tm_hidden_people') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } },
  hidePerson(id) {
    if (!id) return;
    try { localStorage.setItem('tm_hidden_people', JSON.stringify([...new Set([...this.hiddenPeople(), +id])].slice(-200))); } catch { /* full */ }
    paintHiddenPeople();
  },
  // the server's own word of who this browser is (lib/way-back.js) goes with the sign-in. The
  // mark is wiped here first: without it no page asks, even if the request never arrives
  async leaveHere() {
    try {
      document.cookie = 'tm_back=; path=/; max-age=0';
      await fetch('/api/auth/leave', { method: 'POST', keepalive: true });
    } catch { /* no signal: the mark is gone */ }
  },
  // the field a sheet opens on, once it has settled — unless the finger was quicker and is
  // already in another one: on a slow phone the late focus took what was being typed with it,
  // and an expense was saved without its name (found 2026-12-26 by tools/qa/promises)
  focusFirst(field, box, ms = 60) {
    setTimeout(() => {
      const at = document.activeElement;
      if (field && !(at && at !== field && box.contains(at) && at.matches('input, textarea, select'))) field.focus();
    }, ms);
  },
  // The live globes (/plan, a trip's hero) are drawn by the graphics card, and their pictures
  // of the same place stand in where there is none. On Dec 24-28 2026 two visitors on
  // computers met answers of 4 to 10 seconds to a click on /plan: the processor was drawing
  // the globe, and the page waited for it. A browser with no WebGL2 is there too: the map
  // library's code for older ones does not compile on it.
  // (tools/qa/walk.js looks at the globes on a machine like that: it asks for them anyway)
  _weakGl: null,
  weakGl() {
    if (this._weakGl !== null) return this._weakGl;
    try {
      if (localStorage.getItem('tm_globe') === 'always') return (this._weakGl = false);
    } catch { /* no storage */ }
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      const x = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const card = gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
      this._weakGl = !gl || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { this._weakGl = false; }
    return this._weakGl;
  },
  // And a card that is there and cannot keep up. Give it every animation frame's time while
  // the globe is up: → true once the page stood still for 3 of the last 10 seconds.
  frameWatch() {
    let last = 0; let held = [];
    document.addEventListener('visibilitychange', () => { last = 0; held = []; });
    let always = false;
    try { always = localStorage.getItem('tm_globe') === 'always'; } catch { /* no storage */ }
    return (ts) => {
      const gap = last ? ts - last : 0;
      last = ts;
      if (gap < 250 || always) return false;
      held = held.filter((h) => ts - h.ts < 10000);
      held.push({ ts, gap });
      return held.length > 1 && held.reduce((n, h) => n + h.gap, 0) > 3000;
    };
  },
  async muteHere(token) {
    try {
      localStorage.removeItem('tm_push_synced');
      const reg = await navigator.serviceWorker?.getRegistration();
      const sub = reg && await reg.pushManager?.getSubscription();
      if (sub) await fetch('/api/push/unsubscribe', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ endpoint: sub.endpoint }) });
    } catch { /* no push here, or no signal: the server drops the row when it goes stale */ }
  },
  // A trip's dates are days, not instants. The database writes them "2027-03-10T00:00:00.000Z",
  // and read as an instant that is still March 9 anywhere west of London: in New York the
  // whole trip stood a day early, and saving its dates moved them for good (found 2026-12-23).
  // So every answer of the server gets them as midnight here, the day everybody means.
  async readJson(res) {
    return JSON.parse((await res.text()).replace(/"(start_date|end_date)":"(\d{4}-\d{2}-\d{2})(?:T00:00:00\.000Z)?"/g, '"$1":"$2T00:00:00"'));
  },
  // which day of the trip today is, by the calendar here: 1 on the first day, 0 and less
  // before it. Counted between midnights — "24 hours since the start" said yesterday until
  // two in the morning, and a clock change made it say so for longer.
  tripDay(start) {
    const mid = (v) => { const d = new Date(v); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
    return start ? Math.round((mid(Date.now()) - mid(start)) / 864e5) + 1 : null;
  },
  // whose copy of a trip this phone kept: the person, not the token, which is renewed
  who() { return this.user && this.user.id ? 'u' + this.user.id : (this.token || '').slice(-12); },
  // What a form changed, against what it was opened on. Sending the whole form wrote back
  // the fields nobody touched as they stood when the page was opened, so a note added by one
  // traveller undid the hour another had just moved. `groups`: fields that go together.
  changes(next, was, groups = []) {
    const norm = (v) => {
      if (v === undefined || v === null || v === '') return null;
      if (typeof v === 'object') return JSON.stringify(v);
      const t = /^(\d{1,2}:\d{2}):\d{2}$/.exec(String(v));
      if (t) return t[1].padStart(5, '0');
      return typeof v === 'number' || /^-?\d+(\.\d+)?$/.test(String(v)) ? String(+v) : String(v);
    };
    const hit = new Set(Object.keys(next).filter((k) => norm(next[k]) !== norm(was[k])));
    for (const g of groups) if (g.some((k) => hit.has(k))) g.forEach((k) => { if (k in next) hit.add(k); });
    return Object.fromEntries(Object.entries(next).filter(([k]) => hit.has(k)));
  },
  async api(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    const sent = this.token;
    if (sent) headers.Authorization = 'Bearer ' + sent;
    if (this.asksAi && this.aiOk()) headers['X-AI-OK'] = '1';
    const res = await fetch(path, { ...opts, headers }).catch((e) => {
      if (e && e.name === 'AbortError') throw e;
      // the browser's own words ("Failed to fetch", "Load failed") used to reach the screen
      throw Object.assign(new Error('אין חיבור לרשת. נסו שוב כשתהיה קליטה'), { offline: true, cause: e });
    });
    const data = await this.readJson(res).catch(() => ({}));
    if (res.status === 401 && data.expired && sent) {
      // the password was changed in another tab, or while this was on its way: the same
      // person's newer sign-in is here already, and dropping it would sign this browser out
      if (!opts._renewed && this.newerToken(sent)) return this.api(path, { ...opts, _renewed: true });
      if (sent === this.token) this.signInAgain();
    }
    // in the app the AI waits for a yes: ask, and send the very same request again. What the page does
    // by itself, without a tap (the days' short names, a category guess), never opens the
    // sheet: it goes without, as it does when the AI is down.
    if (res.status === 428 && data.ai_ok === false && !this.asksAi) throw Object.assign(new Error(data.error), { status: 428, aiOff: true });
    if (res.status === 428 && data.ai_ok === false && !opts._asked) {
      this.noteAi(false);
      const quiet = opts.quiet || /\/(day-names|day-titles\/judge|classify-stop)$/.test(path);
      if (!quiet && await this.askAi({ tap: !/plan-chat-read$/.test(path) })) return this.api(path, { ...opts, _asked: true });
      throw Object.assign(new Error('בלי אישור ל-AI אפשר להמשיך לתכנן ידנית'), { status: 428, aiOff: true });
    }
    // a platform error page (502/504 from the proxy, a body the parser refused) carries
    // no JSON — say the status, so the message points at the server and not at the app
    if (!res.ok) {
      const err = new Error(data.error || `השרת לא ענה כראוי (שגיאה ${res.status})`);
      err.status = res.status;
      // no JSON of ours: the answer came from a hop in between (Cloudflare's 524 after
      // 100 s, a proxy's 502), not from the route — which may still be finishing
      err.relayed = !data.error;
      err.unreal = Array.isArray(data.unreal) && data.unreal.length ? data.unreal : null; // names that are no place (lib/real-place.js)
      err.quota = data.quota || null; // an AI meter saying "not today" — the chats show a gentler card for it
      err.building = !!data.building; // another page is building this very trip
      err.guest = !!data.guest;       // a door only an account can pass — the page opens the sign-up, not an error
      err.until = data.until || null; // a paid source closed until this instant — the page can name the hour
      throw err;
    }
    // the change was saved, and the trip no longer fits the gallery (routes/reports.js galleryGuard)
    if (data && data.left_gallery) dispatchEvent(new CustomEvent('tm:left-gallery', { detail: data.left_gallery }));
    return data;
  },
  // the WhatsApp glyph every share button wears (the trip page inlines the same path)
  waIcon: '<svg class="wa-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>',
  esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  },
  // overlays that are torn down on dismiss (admin, the publish celebration) have
  // to wait for the slide-off or the panel vanishes in place. classList.remove
  // ('open') is enough for reused shells — the CSS transition is the close.
  closeOverlay(el, { remove = false } = {}) {
    if (!el) return;
    const gone = () => { if (remove && el.parentNode) el.remove(); };
    if (!el.classList.contains('open')) { gone(); return; }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener('transitionend', onEnd);
      gone();
    };
    const onEnd = (e) => { if (e.propertyName === 'transform') finish(); };
    el.addEventListener('transitionend', onEnd);
    el.classList.remove('open');
    setTimeout(finish, 520);
  },
  // "היעד, המדינה" לכותרת — בלי לומר את אותה מדינה פעמיים. טיול רב-מדינתי מחזיק
  // destination="תאילנד · לאוס · ויטנאם" ולצידו country="תאילנד, לאוס, ויטנאם"
  // (שתי העמודות נפרדות בכוונה: country מזין חיפוש, דגלים ותמונות), וההדבקה
  // הנאיבית של השתיים הדפיסה את אותה רשימה פעמיים. מוסיפים רק מדינה שהיעד
  // עצמו לא כבר אמר.
  destLine(trip, sep = ', ') {
    const dest = String(trip?.destination ?? '').trim();
    const named = dest.split(/[·,]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
    const low = dest.toLowerCase();
    const extra = String(trip?.country ?? '').split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((c) => !named.includes(c.toLowerCase()) && !low.includes(c.toLowerCase()));
    if (!dest) return extra.join(', '); // יעד ריק (טיוטה ישנה) — המדינה לבדה, בלי פסיק מוביל
    return dest + (extra.length ? sep + extra.join(', ') : '');
  },
  // with a stored place_id the link opens THE place, not whatever a text search
  // happens to rank first — the id wins whenever a stop carries one
  mapsSearchUrl(q, placeId) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q)
      + (placeId ? '&query_place_id=' + encodeURIComponent(placeId) : '');
  },
  // fire-and-forget product event — PostHog may be absent (no key, blocker, offline)
  track(name, props) {
    try { window.posthog && posthog.capture && posthog.capture(name, props); } catch { /* analytics never breaks UX */ }
  },
  // Same, for an event whose very next act is to leave the page — a trip created
  // (which navigates to /trip/CODE), a wall passed, an OAuth redirect, a tab
  // closing. The normal transport batches, and a batch that has not flushed when
  // the document unloads is simply lost: the funnel's most important steps are
  // exactly the ones that end in navigation, so they would be the ones missing.
  // sendBeacon survives unload by design.
  trackNow(name, props) {
    try {
      if (window.posthog && posthog.capture) posthog.capture(name, props, { transport: 'sendBeacon' });
    } catch { /* analytics never breaks UX */ }
  },
  // the calendar day a Date falls on *here* — never toISOString(), which east of
  // UTC rolls local midnight back a day and pairs every itinerary day with the
  // previous day's forecast
  isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },
  routeIcon: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6"/></svg>',
  externalIcon: '<svg class="ic ic-ext" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  // a day's stops as one Google Maps directions route — the official URL scheme,
  // no API key. Caps at 11 points (origin + 9 waypoints + destination), Google's limit.
  mapsRouteUrl(items) {
    const pts = items
      .filter((it) => it.place_query || (it.lat != null && it.lon != null))
      .map((it) => (it.lat != null && it.lon != null ? `${it.lat},${it.lon}` : it.place_query))
      .slice(0, 11);
    if (pts.length < 2) return null;
    const enc = encodeURIComponent;
    return 'https://www.google.com/maps/dir/?api=1&hl=he'
      + `&origin=${enc(pts[0])}&destination=${enc(pts[pts.length - 1])}`
      + (pts.length > 2 ? `&waypoints=${enc(pts.slice(1, -1).join('|'))}` : '');
  },
  // clipboard with an execCommand fallback for browsers that block the async API
  async copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  },
  // arrow-key highlight for autocomplete dropdowns
  acMove(list, dir) {
    const items = [...list.querySelectorAll('.autocomplete-item')];
    if (!items.length) return;
    let idx = items.findIndex((i) => i.classList.contains('active'));
    idx = (idx + dir + items.length) % items.length;
    items.forEach((i) => i.classList.remove('active'));
    items[idx].classList.add('active');
    items[idx].scrollIntoView({ block: 'nearest' });
  },
  // caption: the photo's credit, when its source asks for one (a stop's verified photo)
  openLightbox(url, { caption = '', link = '' } = {}) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    // folded to a small "i" under the photo; a tap opens the line itself
    const cap = caption
      ? `<p class="lightbox-cap"><span class="credit-i" role="button" tabindex="0" aria-label="קרדיט לתמונה">i</span><span class="lightbox-cap-text">${link && /^https:\/\//.test(link)
        ? `<a href="${TRIPMAKER.esc(link)}" target="_blank" rel="noopener">📷 ${TRIPMAKER.esc(caption)}</a>`
        : `📷 ${TRIPMAKER.esc(caption)}`}</span></p>`
      : '';
    box.innerHTML = `<img src="${String(url).replace(/"/g, '')}" alt="">${cap}`;
    // the credit link opens its page; anywhere else closes the photo
    box.querySelector('.lightbox-cap')?.addEventListener('click', (e) => e.stopPropagation());
    box.onclick = () => box.remove();
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { box.remove(); document.removeEventListener('keydown', esc); }
    });
    document.body.appendChild(box);
  },
  mapsEmbedUrl(q) {
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&hl=he&z=12&output=embed';
  },
  // exact pin: coordinates when we have them, otherwise a zoomed place search
  mapsEmbedUrlExact(it) {
    if (it.lat != null && it.lon != null) {
      return `https://maps.google.com/maps?q=${it.lat},${it.lon}&hl=he&z=16&output=embed`;
    }
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(it.place_query || '') + '&hl=he&z=15&output=embed';
  },
};

// ---------- header ----------
// nav icons (lucide strokes, not emoji): currentColor keeps them in step with
// each button's hover and state tints
const NAV_ICON = {
  gear: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  map: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>',
  trips: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M8 11v5M16 11v5"/></svg>',
  plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
  more: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/></svg>',
  user: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  login: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>',
  logout: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  settings: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  a11y: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/></svg>',
};

// The way back to Hebrew, on English pages only. A Hebrew page shows no language
// control at all (Ofir, Dec 11: English must be invisible to Israelis); English is
// chosen in the account settings or by arriving at an /en address.
function langSwitch() {
  if (document.documentElement.lang !== 'en') return '';
  return `<button type="button" class="tm-lang" data-no-i18n lang="he"
    aria-label="עברית" onclick="window.tmSetLang && tmSetLang('he')">עב</button>`;
}

function renderHeader() {
  const before = document.querySelector('.site-header'); // drawn already: by an earlier call, or with the page (page-shell.js)
  document.getElementById('nav-menu-panel')?.remove(); // panel lives on body for real backdrop blur
  let el = document.createElement('header');
  el.className = 'site-header glass';
  const menuItems = [];
  // the accessibility drawer (wcag22.js) opens from here wherever its floating button
  // is hidden: the trip page first (it covered the dock and the stop cards), and since
  // Dec 16 home, /plan, /my and every guide too, where on a phone it sat over the text,
  // the destination cards and the sticky build button. Admin pages keep the FAB.
  // (wcag22.js runs before this file.)
  const a11yInMenu = !!(window.WCAG22 && window.WCAG22.hasFab === false);
  const a11yItem = a11yInMenu
    ? `<button type="button" class="nav-menu-item" id="nav-a11y">${NAV_ICON.a11y}<span>נגישות</span></button>`
    : '';
  if (TRIPMAKER.isGuest()) {
    // a guest has trips but no account: the trips are reachable, and the way to keep
    // them is one row down. No "יציאה" — leaving a guest is losing the trips
    menuItems.push(
      TRIPMAKER.hasTrips() ? '' : `<a class="nav-menu-item" href="/my">${NAV_ICON.map}<span>הטיולים שלי</span></a>`,
      `<button type="button" class="nav-menu-item" id="nav-login">${NAV_ICON.login}<span>הרשמה / התחברות</span></button>`,
      `<button type="button" class="nav-menu-item" id="nav-settings">${NAV_ICON.settings}<span>הגדרות</span></button>`,
      a11yItem,
    );
  } else if (TRIPMAKER.user) {
    if (TRIPMAKER.user.is_admin) {
      menuItems.push(`<a class="nav-menu-item nav-menu-admin" href="/admin">${NAV_ICON.gear}<span>ניהול</span></a>`);
    }
    menuItems.push(
      TRIPMAKER.hasTrips() ? '' : `<a class="nav-menu-item" href="/my">${NAV_ICON.map}<span class="ph-mask">הטיולים של ${TRIPMAKER.esc(TRIPMAKER.user.name.split(' ')[0])}</span></a>`,
      `<button type="button" class="nav-menu-item" id="nav-settings">${NAV_ICON.settings}<span>הגדרות</span></button>`,
      a11yItem,
      `<button type="button" class="nav-menu-item nav-menu-logout" id="nav-logout">${NAV_ICON.logout}<span>יציאה</span></button>`,
    );
  } else {
    menuItems.push(
      `<button type="button" class="nav-menu-item" id="nav-login">${NAV_ICON.login}<span>התחברות</span></button>`,
      a11yItem,
    );
  }
  // "הטיולים שלי" on every page, one tap away (Dec 15: Ofir found his trips only behind
  // the account menu and a third tab in the home search box). Shown to anyone signed in
  // (a guest too — a guest's trips are exactly what they come back for) unless this
  // device has seen that there are none. On a phone it takes the label and "טיול חדש"
  // shrinks to its "+": a returning traveller opens a trip far more often than a new one,
  // and the logo, both and the account button fit a 375px screen only that way. Quiet
  // like the rest of the header: the page's own next step keeps the one orange.
  const onMy = location.pathname === '/my' || location.pathname === '/en/my';
  const tripsBtn = TRIPMAKER.hasTrips()
    ? `<a class="btn btn-ghost nav-trips${onMy ? ' is-here' : ''}" href="/my"${onMy ? ' aria-current="page"' : ''}>${NAV_ICON.trips}<span>הטיולים שלי</span></a>`
    : '';
  const userName = TRIPMAKER.account()
    ? ''
    : `<span class="logo-he">מתכנן הטיולים שלך</span>`;
  el.innerHTML = `
    <a class="logo" href="/">
      <span class="logo-word" dir="ltr" role="img" aria-label="TRIP MAKER"><b class="lw-trip" aria-hidden="true">TRIP</b><b class="lw-maker" aria-hidden="true">MAKER</b></span>
      <svg class="header-compass" viewBox="0 0 512 512" aria-hidden="true">
        <circle class="header-compass-ring" cx="256" cy="256" r="150" fill="none"
          stroke="rgba(245,239,227,.35)" stroke-width="18" stroke-linecap="round"
          stroke-dasharray="942" transform="rotate(-90 256 256)"/>
        <path class="header-compass-cross" d="M116 256 L256 216 L396 256 L256 296 Z"
          fill="rgba(92,222,200,.85)"/>
        <g class="header-compass-needle">
          <path d="M256 116 L296 256 L256 396 L216 256 Z" fill="url(#header-compass-amber)"/>
        </g>
        <circle class="header-compass-hub" cx="256" cy="256" r="27" fill="#0c0e1c"
          stroke="#ff964a" stroke-width="10"/>
        <defs>
          <linearGradient id="header-compass-amber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#ff964a"/>
            <stop offset="1" stop-color="#ff6840"/>
          </linearGradient>
        </defs>
      </svg>
      ${userName}
    </a>
    <nav class="nav-actions">
      ${langSwitch()}
      <div class="nav-menu">
        <button type="button" class="btn btn-ghost nav-menu-btn" id="nav-menu-btn"
          aria-haspopup="menu" aria-expanded="false" aria-controls="nav-menu-panel" title="תפריט">
          ${NAV_ICON.user}<span class="sr-only">תפריט</span>
        </button>
      </div>
      <a class="btn btn-amber nav-new" href="/plan" aria-label="טיול חדש" title="טיול חדש">${NAV_ICON.plus}<span class="nav-label">טיול חדש</span></a>
      ${tripsBtn}
    </nav>`;
  el.classList.toggle('has-trips', !!tripsBtn);
  // the same header as the one standing keeps standing: replacing it blinked the glass
  // behind it on every page, and again when /api/me answered
  const look = el.outerHTML;
  if (before && before.outerHTML === look) el = before;
  else if (before) before.replaceWith(el);
  else document.body.prepend(el);
  window.TMShell?.save('head', look);

  const panel = document.createElement('div');
  panel.className = 'nav-menu-panel glass';
  panel.id = 'nav-menu-panel';
  panel.setAttribute('role', 'menu');
  panel.hidden = true;
  panel.innerHTML = menuItems.join('');
  document.body.appendChild(panel);

  const menu = el.querySelector('.nav-menu');
  const btn = el.querySelector('#nav-menu-btn');
  const placePanel = () => {
    const r = btn.getBoundingClientRect();
    const gap = 10;
    const edge = 14;
    panel.style.top = `${Math.round(r.bottom + gap)}px`;
    panel.style.right = 'auto';
    // desktop: align under the user button; phones: keep the left-corner dock
    if (window.matchMedia('(max-width: 640px)').matches) {
      panel.style.left = `${edge}px`;
      return;
    }
    panel.style.left = `${Math.round(r.left)}px`;
    requestAnimationFrame(() => {
      const pr = panel.getBoundingClientRect();
      if (pr.right > window.innerWidth - edge) {
        panel.style.left = `${Math.max(edge, Math.round(window.innerWidth - edge - pr.width))}px`;
      }
      if (pr.left < edge) panel.style.left = `${edge}px`;
    });
  };
  const setOpen = (open) => {
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.classList.toggle('open', open);
    if (open) placePanel();
  };
  // abort previous document listeners when the header re-renders (refreshUser)
  if (renderHeader._ac) renderHeader._ac.abort();
  renderHeader._ac = new AbortController();
  const { signal } = renderHeader._ac;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(panel.hidden);
  }, { signal });
  panel.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => setOpen(false), { signal });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  }, { signal });
  window.addEventListener('resize', () => { if (!panel.hidden) placePanel(); }, { signal });
  window.addEventListener('scroll', () => { if (!panel.hidden) placePanel(); }, { signal, capture: true });
  panel.querySelector('#nav-logout')?.addEventListener('click', () => TRIPMAKER.logout());
  panel.querySelector('#nav-login')?.addEventListener('click', () => {
    setOpen(false);
    openAuthModal(null, TRIPMAKER.isGuest() ? 'register' : 'login', 'navbar');
  });
  panel.querySelector('#nav-settings')?.addEventListener('click', () => {
    setOpen(false);
    openSettingsModal();
  });
  panel.querySelector('#nav-a11y')?.addEventListener('click', () => {
    setOpen(false);
    window.WCAG22.open();
  });
}

// ---------- click-to-copy ----------
// any element marked .copyable copies data-copy (or its own text) — delegated once,
// so codes rendered later by trip.js / plan.js / my.html work without extra wiring
document.addEventListener('click', async (e) => {
  const el = e.target.closest('.copyable');
  if (!el) return;
  e.preventDefault();   // codes often sit inside a card <a> — copy instead of navigating
  e.stopPropagation();
  const ok = await TRIPMAKER.copy(el.dataset.copy || el.textContent.trim());
  el.classList.remove('copied', 'copy-failed');
  void el.offsetWidth; // restart the bubble even on a rapid second click
  el.classList.add(ok ? 'copied' : 'copy-failed');
  setTimeout(() => el.classList.remove('copied', 'copy-failed'), 1500);
});

// ---------- auth modal ----------
let authMode = 'login';
let authOnSuccess = null;

function renderAuthModal() {
  if (document.getElementById('auth-modal')) return;
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop auth-backdrop';
  wrap.id = 'auth-modal';
  // On a phone this is a sheet from the bottom, thumb-high, and Google — one tap,
  // no keyboard — comes before the form whenever the server offers it. The two
  // modes are tabs at the top rather than a link under the legal text, so "I
  // already have an account" is visible before anyone types into the wrong form.
  const eye = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="M4 4l16 16"/></svg>';
  wrap.innerHTML = `
    <div class="modal glass auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div class="auth-grab" aria-hidden="true"></div>
      <button class="modal-close" aria-label="סגירה">✕</button>
      <div class="auth-tabs" role="tablist" aria-label="סוג הכניסה">
        <button type="button" role="tab" class="auth-tab" data-mode="login" id="auth-tab-login">התחברות</button>
        <button type="button" role="tab" class="auth-tab" data-mode="register" id="auth-tab-register">הרשמה</button>
        <span class="auth-tab-ink" aria-hidden="true"></span>
      </div>
      <h2 id="auth-title">ברוכים השבים</h2>
      <p class="modal-sub" id="auth-sub">מתחברים וממשיכים לתכנן</p>
      <ul class="auth-perks" id="auth-perks" hidden>
        <li><span aria-hidden="true">📱</span>הטיולים שלכם בכל מכשיר</li>
        <li><span aria-hidden="true">👥</span>מתכננים יחד עם חברים</li>
        <li><span aria-hidden="true">✨</span>חינם, בלי כרטיס אשראי</li>
      </ul>
      <div class="auth-google-wrap" id="auth-google-wrap" hidden>
        <a class="btn btn-google" id="auth-google" href="/api/auth/google">
          <svg class="google-g" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          <span id="auth-google-label">המשך עם Google</span>
        </a>
        <!-- Apple's own drawing of its button, from Apple, once the keys exist (lib/apple.js) -->
        <a class="auth-apple" id="auth-apple" href="/api/auth/apple" hidden><img alt="המשך עם Apple" width="350" height="50"></a>
        <div class="auth-divider"><span>או עם אימייל</span></div>
      </div>
      <form id="auth-form" class="ph-no-capture" novalidate>
        <div class="field" id="auth-name-field" hidden>
          <label for="auth-name">איך לקרוא לכם?</label>
          <input id="auth-name" type="text" autocomplete="name" enterkeyhint="next" placeholder="למשל: דנה לוי" maxlength="80">
        </div>
        <div class="field">
          <label for="auth-email">אימייל</label>
          <input id="auth-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="next" required placeholder="you@example.com" dir="ltr">
        </div>
        <div class="field auth-pass-field">
          <label for="auth-password">סיסמה</label>
          <div class="auth-pass">
            <input id="auth-password" type="password" autocomplete="current-password" enterkeyhint="go" required minlength="6" placeholder="לפחות 6 תווים" dir="ltr">
            <button type="button" class="auth-eye" id="auth-eye" aria-label="הצגת הסיסמה" aria-pressed="false">${eye}</button>
          </div>
        </div>
        <button type="button" class="auth-forgot" id="auth-forgot">שכחתי סיסמה</button>
        <div class="form-error" id="auth-error" role="alert"></div>
        <button class="btn btn-amber btn-lg auth-submit" type="submit" id="auth-submit"><span class="auth-spin" aria-hidden="true"></span><span id="auth-submit-label">התחברות</span></button>
      </form>
      <a class="btn btn-amber btn-lg auth-submit" id="auth-write" hidden>כתיבת מייל</a>
      <button type="button" class="auth-code-door auth-back" id="auth-back">חזרה להתחברות</button>
      <p class="auth-legal">בהרשמה ובהתחברות אתם מאשרים את <a href="/terms" target="_blank" rel="noopener">תנאי השימוש</a> ואת <a href="/privacy" target="_blank" rel="noopener">מדיניות הפרטיות</a>. מסירת הפרטים אינה חובה על פי חוק, אך בלעדיהם לא ניתן לפתוח חשבון.</p>
    </div>`;
  document.body.appendChild(wrap);

  const pass = wrap.querySelector('#auth-password');
  const eyeBtn = wrap.querySelector('#auth-eye');
  eyeBtn.onclick = () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    eyeBtn.setAttribute('aria-pressed', String(show));
    eyeBtn.setAttribute('aria-label', show ? 'הסתרת הסיסמה' : 'הצגת הסיסמה');
    pass.focus({ preventScroll: true });
  };

  // which ways in the server offers, asked once (routes/auth.js /api/auth/providers)
  let doors = {};
  const asked = fetch('/api/auth/providers').then((r) => r.json()).then((p) => { doors = p; return p; });
  const emailIn = wrap.querySelector('#auth-email');
  // A forgotten password: a link by mail once the server can send one. Until then a Gmail
  // address needs none of that, since Google opens the account that has the same address.
  const viaGoogle = () => !doors.reset && !!doors.google && /@(gmail|googlemail)\.com$/i.test(emailIn.value.trim());
  const forgotLabel = () => { if (authMode === 'forgot') wrap.querySelector('#auth-submit-label').textContent = doors.reset ? 'שליחת קישור' : viaGoogle() ? 'המשך עם Google' : 'להמשיך'; };
  emailIn.addEventListener('input', forgotLabel);
  wrap.querySelector('#auth-forgot').onclick = () => { setMode('forgot'); if (!emailIn.value) emailIn.focus({ preventScroll: true }); };
  wrap.querySelector('#auth-back').onclick = () => setMode('login');

  const setMode = (mode) => {
    authMode = mode;
    const reg = mode === 'register';
    delete wrap.querySelector('.auth-modal').dataset.sent;
    wrap.querySelector('#auth-write').hidden = true;
    wrap.querySelector('.auth-modal').dataset.mode = mode;
    wrap.querySelectorAll('.auth-tab').forEach((t) => {
      const on = t.dataset.mode === mode;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    wrap.querySelector('#auth-name-field').hidden = !reg;
    wrap.querySelector('#auth-perks').hidden = !reg;
    wrap.querySelector('#auth-title').textContent = reg ? 'נעים להכיר!' : 'ברוכים השבים';
    // a guest is told what the account is for: whatever they planned stays theirs,
    // on the same row (sign-up) or moved into the account they already have (login)
    wrap.querySelector('#auth-sub').textContent = TRIPMAKER.isGuest()
      ? (reg ? 'חשבון חינם — והטיול שתכננתם נשאר שלכם, בכל מכשיר' : 'מתחברים — והטיול שתכננתם כאן עובר לחשבון שלכם')
      : (reg ? 'חשבון חינם — 20 שניות ואתם בפנים' : 'מתחברים וממשיכים לתכנן');
    wrap.querySelector('#auth-submit-label').textContent = reg ? 'יוצרים חשבון' : 'התחברות';
    wrap.querySelector('#auth-google-label').textContent = reg ? 'הרשמה עם Google' : 'המשך עם Google';
    // a password manager offers a saved password on login and a fresh one on sign-up
    // only if the field says which it is
    pass.autocomplete = reg ? 'new-password' : 'current-password';
    wrap.querySelector('#auth-error').textContent = '';
    // switching to login means they already had an account — a different story
    // from a stranger meeting the wall, so the outcome carries the final mode
    if (authWall) authWall.mode = mode;
    if (mode !== 'forgot') return;
    wrap.querySelector('#auth-title').textContent = 'שכחתם סיסמה?';
    wrap.querySelector('#auth-sub').textContent = '';
    forgotLabel();
    asked.then(forgotLabel, () => {});
  };
  wrap.querySelectorAll('.auth-tab').forEach((t) => { t.onclick = () => setMode(t.dataset.mode); });

  // three ways out, one outcome: they met the wall and turned around
  const dismiss = (how) => {
    wrap.classList.remove('open');
    const savingGuest = authWall?.reason === 'publish_trip' && TRIPMAKER.isGuest();
    authWallOutcome('signup_wall_dismissed', { how });
    // a guest who tapped "שמירת הטיול" and closed the wall left in 1–9 seconds (Dec 2026,
    // 3 of 4 never came back): closing it read as "not saved". It is — in this browser.
    // TripPages is a top-level const on the trip page, not a window property
    if (savingGuest && typeof TripPages !== 'undefined') TripPages.toast('הטיול שמור בדפדפן הזה. אפשר לפתוח חשבון מתי שתרצו', 'ok', 5000);
  };
  wrap.querySelector('.modal-close').onclick = () => dismiss('close');
  wrap.addEventListener('click', (e) => { if (e.target === wrap) dismiss('backdrop'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) dismiss('escape'); });
  // leaving the page with the wall still open is abandonment too — and the
  // commonest shape of it. pagehide fires where unload does not (bfcache, iOS).
  window.addEventListener('pagehide', () => authWallOutcome('signup_wall_dismissed', { how: 'left_page' }));

  // only show Google when the server has credentials configured
  const toGoogle = (hint = '') => {
    // a deliberate redirect, not an abandonment — resolve the open before the
    // navigation lets pagehide record it as one
    authWallOutcome('signup_wall_google', hint ? { forgot: true } : {});
    const next = location.pathname + location.search;
    // a guest's token rides the query string: this is a navigation, not a fetch, and
    // the callback folds the guest into whoever Google says this is (routes/auth.js)
    const guest = TRIPMAKER.isGuest() && TRIPMAKER.token ? '&guest=' + encodeURIComponent(TRIPMAKER.token) : '';
    location.href = '/api/auth/google?next=' + encodeURIComponent(next) + guest + (hint ? '&hint=' + encodeURIComponent(hint) : '');
  };
  asked.then((p) => {
    // whoever signed up on the iPhone with Apple has no password to type here (routes/auth.js)
    if (p.appleApp) {
      const door = document.createElement('button');
      door.type = 'button'; door.className = 'auth-code-door'; door.textContent = 'כניסה עם קוד מהאפליקציה';
      wrap.querySelector('#auth-form').after(door);
      door.addEventListener('click', () => signInWithCode(() => {
        authWallOutcome('signup_wall_passed', { method: 'app_code' });
        wrap.classList.remove('open');
        if (authOnSuccess) { const cb = authOnSuccess; authOnSuccess = null; cb(); } else location.reload();
      }));
    }
    if (!p.google) return;
    const wrapEl = wrap.querySelector('#auth-google-wrap');
    const link = wrap.querySelector('#auth-google');
    wrapEl.hidden = false;
    link.addEventListener('click', (e) => {
      e.preventDefault();
      toGoogle();
    });
    if (!p.apple) return;
    const apple = wrap.querySelector('#auth-apple');
    apple.hidden = false;
    apple.firstElementChild.src = `https://appleid.cdn-apple.com/appleid/button?type=continue&color=white&border_radius=50&width=350&height=50&scale=3&locale=${document.documentElement.lang === 'en' ? 'en_US' : 'he_IL'}`;
    apple.addEventListener('click', (e) => {
      e.preventDefault();
      authWallOutcome('signup_wall_apple', {});
      const guest = TRIPMAKER.isGuest() && TRIPMAKER.token ? '&guest=' + encodeURIComponent(TRIPMAKER.token) : '';
      location.href = '/api/auth/apple?next=' + encodeURIComponent(location.pathname + location.search) + guest;
    });
  }).catch(() => {});

  wrap.querySelector('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = wrap.querySelector('#auth-submit');
    if (submitBtn.disabled) return; // double-submit → one account, not two attempts
    const errEl = wrap.querySelector('#auth-error');
    errEl.textContent = '';
    const email = wrap.querySelector('#auth-email').value.trim();
    const password = wrap.querySelector('#auth-password').value;
    const name = wrap.querySelector('#auth-name').value;
    // said here, in words, before a round trip — the browser's own bubbles are
    // English on half the phones that open this
    const bad = (msg, id) => { errEl.textContent = msg; wrap.querySelector(id).focus(); shake(); };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('נראה שחסר משהו באימייל', '#auth-email');
    if (authMode === 'forgot') {
      submitBtn.disabled = true;
      submitBtn.classList.add('busy');
      try {
        await asked.catch(() => { throw new Error('אין חיבור. נסו שוב'); });
        if (viaGoogle()) return toGoogle(email);
        if (!doors.reset) {
          const write = wrap.querySelector('#auth-write');
          write.href = `mailto:${doors.help}?subject=${encodeURIComponent('שכחתי סיסמה')}`;
          write.hidden = false;
          wrap.querySelector('.auth-modal').dataset.sent = '1';
          wrap.querySelector('#auth-sub').textContent = `כותבים ל-${doors.help} ונחזיר אתכם לחשבון`;
          return;
        }
        await TRIPMAKER.api('/api/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) });
        TRIPMAKER.track('password_reset_asked', {});
        wrap.querySelector('.auth-modal').dataset.sent = '1';
        wrap.querySelector('#auth-title').textContent = 'בדקו את המייל';
        wrap.querySelector('#auth-sub').textContent = `אם יש חשבון עם ${email}, הקישור בדרך אליו`;
      } catch (err) {
        errEl.textContent = err.message;
        shake();
      } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('busy');
      }
      return;
    }
    if (password.length < 6) return bad('הסיסמה צריכה לפחות 6 תווים', '#auth-password');
    submitBtn.disabled = true;
    submitBtn.classList.add('busy');
    try {
      const path = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body = authMode === 'register' ? { name, email, password } : { email, password };
      const data = await TRIPMAKER.api(path, { method: 'POST', body: JSON.stringify(body) });
      TRIPMAKER.saveAuth(data.token, data.user);
      authWallOutcome('signup_wall_passed', { method: authMode });
      wrap.classList.remove('open');
      if (authOnSuccess) { const cb = authOnSuccess; authOnSuccess = null; cb(); }
      else location.reload();
    } catch (err) {
      errEl.textContent = err.message;
      shake();
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove('busy');
    }
  });
  const shake = () => {
    const m = wrap.querySelector('.auth-modal');
    m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake');
  };

  window.setAuthMode = setMode;
}

// ---------- signup-wall instrumentation ----------
// The wall is the narrowest point in the product: people finish the whole wizard
// and meet it at the moment the trip would become real. Nothing recorded it, so
// the only evidence it cost anyone was session recordings. Every open and every
// outcome is tracked here, at the one choke point all callers pass through, so
// "how many walked away" is a number instead of an impression.
//
// `reason` says which door they turned around at — without it you learn the rate
// and nothing about where to spend the fix.
let authWall = null;   // { reason, mode, at } while the modal is open

function authWallOutcome(name, extra) {
  if (!authWall) return;   // already resolved — never double-count one open
  const w = authWall;
  authWall = null;
  // every outcome either navigates (passed → the caller's callback, google →
  // redirect) or can coincide with the tab going away (left_page), so none of
  // them can wait for a batch
  TRIPMAKER.trackNow(name, {
    reason: w.reason, mode: w.mode,
    seconds: Math.round((Date.now() - w.at) / 1000),
    ...extra,
  });
}

function openAuthModal(onSuccess, mode = 'login', reason = 'unspecified') {
  if (TM_APP) {
    // the app's own sheet signs in, and answers here
    window.tmAppSignedIn = (token, user) => { TRIPMAKER.saveAuth(token, user); if (onSuccess) onSuccess(); else location.reload(); };
    TRIPMAKER.track?.('signup_wall_shown', { reason, mode, guest: TRIPMAKER.isGuest(), app: true });
    TM_APP.postMessage({ signIn: mode });
    return;
  }
  authOnSuccess = onSuccess || null;
  authWall = { reason, mode, at: Date.now() };
  TRIPMAKER.track('signup_wall_shown', { reason, mode, guest: TRIPMAKER.isGuest() });
  renderAuthModal(); // a page may ask before ours is ready: in Safari /my did, and no sheet opened (2026-12-23)
  window.setAuthMode?.(mode);
  const wrap = document.getElementById('auth-modal');
  // the guest tapped "שמירת הטיול": the sheet answers that tap instead of a generic
  // "נעים להכיר!", so it reads as the last step of saving and not as a detour
  if (reason === 'publish_trip' && mode === 'register' && TRIPMAKER.isGuest() && wrap) {
    wrap.querySelector('#auth-title').textContent = 'שומרים את הטיול';
    wrap.querySelector('#auth-sub').textContent = 'צעד אחרון: חשבון חינם, והטיול מקבל קוד שיתוף לחברים';
  }
  wrap.classList.add('open');
  // a desktop gets the cursor in the first field; a phone does not, or the
  // keyboard would cover the sheet (and the Google button) before it is read
  if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
    TRIPMAKER.focusFirst(wrap.querySelector(mode === 'register' ? '#auth-name' : '#auth-email'), wrap);
  }
}

// ---------- settings modal ----------
function renderSettingsModal() {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.id = 'settings-modal';
  wrap.innerHTML = `
    <div class="modal glass modal-wide modal-settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div class="mw-head">
        <button class="modal-close" aria-label="סגירה">✕</button>
        <h2 id="settings-title">הגדרות</h2>
        <!-- who this is: the email is the login handle and isn't editable here (see
             routes/auth.js), so it reads as the account's name, not as a field -->
        <p class="modal-sub ph-mask" id="settings-account" dir="ltr"></p>
      </div>
      <div class="mw-body">
        <section class="settings-sec settings-account-only" aria-labelledby="settings-name-title">
          <h3 id="settings-name-title">שם מלא</h3>
          <p class="sec-sub">כך תופיעו בברכה למעלה ובפני החברים שמתכננים איתכם.</p>
          <form id="settings-name-form" class="ph-no-capture settings-form">
            <div class="settings-row">
              <div class="field">
                <label for="settings-name">שם</label>
                <input id="settings-name" type="text" autocomplete="name" required maxlength="80" placeholder="למשל: דנה לוי">
              </div>
              <button class="btn btn-amber" type="submit" id="settings-name-submit">שמירת שם</button>
            </div>
            <div class="form-error" id="settings-name-error" role="alert"></div>
            <div class="form-success" id="settings-name-success" role="status"></div>
          </form>
        </section>
        <section class="settings-sec settings-account-only" aria-labelledby="settings-pass-title">
          <h3 id="settings-pass-title">סיסמה</h3>
          <p class="sec-sub" id="settings-pass-hint">כדי לשנות סיסמה, הזינו את הסיסמה הנוכחית ולאחריה את החדשה.</p>
          <form id="settings-pass-form" class="ph-no-capture settings-form">
            <div class="field" id="settings-current-field">
              <label for="settings-current">סיסמה נוכחית</label>
              <input id="settings-current" type="password" autocomplete="current-password" placeholder="הסיסמה הנוכחית" dir="ltr" style="text-align:left">
            </div>
            <div class="settings-grid">
              <div class="field">
                <label for="settings-new">סיסמה חדשה</label>
                <input id="settings-new" type="password" autocomplete="new-password" required minlength="6" placeholder="לפחות 6 תווים" dir="ltr" style="text-align:left">
              </div>
              <div class="field">
                <label for="settings-new2">אימות סיסמה חדשה</label>
                <input id="settings-new2" type="password" autocomplete="new-password" required minlength="6" placeholder="הקלידו שוב" dir="ltr" style="text-align:left">
              </div>
            </div>
            <div class="form-error" id="settings-pass-error" role="alert"></div>
            <div class="form-success" id="settings-pass-success" role="status"></div>
            <div class="settings-actions">
              <button class="btn btn-amber" type="submit" id="settings-pass-submit">עדכון סיסמה</button>
            </div>
          </form>
        </section>
        <section class="settings-sec" aria-labelledby="settings-lang-title">
          <h3 id="settings-lang-title">שפה</h3>
          <div class="field">
            <select id="settings-lang" aria-labelledby="settings-lang-title" data-no-i18n>
              <option value="he" lang="he">עברית</option>
              <option value="en" lang="en">English</option>
            </select>
          </div>
        </section>
        <section class="settings-sec">
          <label class="settings-switch" for="settings-ai">
            <span><b>תכנון עם AI</b><small>הטקסטים נשלחים ל-OpenAI</small></span>
            <span class="adm-switch"><input type="checkbox" id="settings-ai"><span aria-hidden="true"></span></span>
          </label>
        </section>
        <section class="settings-sec">
          <button type="button" class="settings-delete" id="settings-delete">מחיקת החשבון</button>
        </section>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const langSel = wrap.querySelector('#settings-lang');
  langSel.value = document.documentElement.lang === 'en' ? 'en' : 'he';
  langSel.addEventListener('change', () => { if (window.tmSetLang) window.tmSetLang(langSel.value); });

  wrap.querySelector('.modal-close').onclick = () => wrap.classList.remove('open');
  wrap.addEventListener('click', (e) => { if (e.target === wrap) wrap.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && wrap.classList.contains('open')) wrap.classList.remove('open'); });

  const ai = wrap.querySelector('#settings-ai');
  ai.addEventListener('change', async () => {
    const ok = ai.checked;
    try {
      await TRIPMAKER.api('/api/me/ai', { method: 'POST', body: JSON.stringify({ ok }) });
      TRIPMAKER.noteAi(ok);
    } catch { ai.checked = !ok; }
  });
  wrap.querySelector('#settings-delete').onclick = () => { wrap.classList.remove('open'); openDeleteAccount(); };

  wrap.querySelector('#settings-name-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = wrap.querySelector('#settings-name-submit');
    if (submitBtn.disabled) return;
    const errEl = wrap.querySelector('#settings-name-error');
    const okEl = wrap.querySelector('#settings-name-success');
    errEl.textContent = ''; okEl.textContent = '';
    const name = wrap.querySelector('#settings-name').value.trim();
    if (!name) { errEl.textContent = 'נא למלא שם'; return; }
    submitBtn.disabled = true;
    try {
      const user = await TRIPMAKER.api('/api/me', { method: 'PATCH', body: JSON.stringify({ name }) });
      TRIPMAKER.takeToken(user);
      TRIPMAKER.user = { ...TRIPMAKER.user, ...user };
      localStorage.setItem('tripmaker_user', JSON.stringify(TRIPMAKER.user));
      renderHeader();
      okEl.textContent = 'השם עודכן בהצלחה';
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
    }
  });

  wrap.querySelector('#settings-pass-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = wrap.querySelector('#settings-pass-submit');
    if (submitBtn.disabled) return;
    const errEl = wrap.querySelector('#settings-pass-error');
    const okEl = wrap.querySelector('#settings-pass-success');
    errEl.textContent = ''; okEl.textContent = '';
    const currentPassword = wrap.querySelector('#settings-current').value;
    const newPassword = wrap.querySelector('#settings-new').value;
    const newPassword2 = wrap.querySelector('#settings-new2').value;
    const hasPassword = wrap.querySelector('#settings-current-field').style.display !== 'none';
    if (hasPassword && !currentPassword) { errEl.textContent = 'נא למלא את הסיסמה הנוכחית'; return; }
    if (newPassword.length < 6) { errEl.textContent = 'הסיסמה החדשה חייבת להכיל לפחות 6 תווים'; return; }
    if (newPassword !== newPassword2) { errEl.textContent = 'אימות הסיסמה החדשה אינו תואם'; return; }
    submitBtn.disabled = true;
    try {
      const done = await TRIPMAKER.api('/api/me/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
      TRIPMAKER.takeToken(done); // every sign-in from before is over, this browser's old one too
      wrap.querySelector('#settings-pass-form').reset();
      okEl.textContent = done.others_out ? 'הסיסמה עודכנה. במכשירים אחרים צריך להתחבר מחדש' : 'הסיסמה עודכנה בהצלחה';
      // a first password for a Google-only account — from now on a current one is required
      wrap.querySelector('#settings-current-field').style.display = '';
      wrap.querySelector('#settings-pass-hint').textContent = 'כדי לשנות סיסמה, הזינו את הסיסמה הנוכחית ולאחריה את החדשה.';
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

// ---------- one question on a sheet ----------
// A title, a line and two buttons; rises from the bottom on a phone. → true on yes, false on
// anything else (the other button, a tap outside, Escape). `onYes` may do the work while the
// sheet stands (a spinner in the button) and throw: its words show and the sheet stays.
function tmSheet({ id, title, body = '', yes, no, danger = false, onYes = null }) {
  document.getElementById(id)?.remove();
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop auth-backdrop ask-backdrop open';
    wrap.id = id;
    wrap.innerHTML = `
      <form class="modal glass auth-modal ask-sheet" role="dialog" aria-modal="true" aria-labelledby="${id}-t" novalidate>
        <div class="auth-grab" aria-hidden="true"></div>
        <h2 id="${id}-t">${TRIPMAKER.esc(title)}</h2>
        ${body}
        <div class="form-error" role="alert"></div>
        <button class="btn btn-lg auth-submit ${danger ? 'btn-danger' : 'btn-amber'}" type="submit"><span class="auth-spin" aria-hidden="true"></span><span>${TRIPMAKER.esc(yes)}</span></button>
        <button class="btn btn-ghost ask-no" type="button">${TRIPMAKER.esc(no)}</button>
      </form>`;
    const before = document.activeElement;
    let busy = false;
    const end = (ok) => {
      if (busy) return;
      removeEventListener('keydown', onKey, true);
      wrap.remove();
      try { before?.focus?.({ preventScroll: true }); } catch { /* gone */ }
      resolve(ok);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
    addEventListener('keydown', onKey, true);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) end(false); });
    wrap.querySelector('.ask-no').onclick = () => end(false);
    wrap.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      if (!onYes) return end(true);
      const btn = wrap.querySelector('.auth-submit');
      const err = wrap.querySelector('.form-error');
      busy = true; err.textContent = ''; btn?.classList.add('busy');
      try { await onYes(wrap); busy = false; end(true); } catch (x) { busy = false; btn?.classList.remove('busy'); err.textContent = x.message; }
    });
    document.body.appendChild(wrap);
    // Enter must not delete an account nobody meant to delete
    wrap.querySelector(danger || !yes ? '.ask-no' : '.auth-submit').focus({ preventScroll: true });
  });
}

// Leaving for good (lib/delete-account.js). The sheet says what goes and what stays with
// friends, in this person's own numbers, and the button says what it does.
// the code the iPhone app shows (its account screen) signs the same person in here
async function signInWithCode(then) {
  const ok = await tmSheet({
    id: 'app-code', title: 'קוד מהאפליקציה', yes: 'כניסה', no: 'ביטול',
    body: '<p class="modal-sub">באייפון: חשבון, ואז "כניסה לאתר במחשב"</p><div class="field ph-no-capture"><input id="app-code-in" type="text" dir="ltr" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" maxlength="12" aria-label="קוד מהאפליקציה" placeholder="ABCD-2345"></div>',
    onYes: async (sheet) => {
      const code = sheet.querySelector('#app-code-in').value.trim();
      if (code.replace(/[^0-9a-z]/gi, '').length !== 8) throw new Error('בקוד יש 8 תווים');
      const data = await TRIPMAKER.api('/api/auth/code/use', { method: 'POST', body: JSON.stringify({ code }) });
      TRIPMAKER.saveAuth(data.token, data.user);
    },
  });
  if (ok) then();
}

async function openDeleteAccount() {
  let p;
  try { p = await TRIPMAKER.api('/api/me/delete'); } catch (err) { window.TripPages?.toast?.(err.message, 'err'); return; }
  const guest = TRIPMAKER.isGuest();
  const esc = TRIPMAKER.esc;
  const lines = [];
  if (p.trips) lines.push(p.trips === 1 ? `<span class="ph-mask">"${esc(p.title)}" יימחק</span>` : `${p.trips} הטיולים שלכם יימחקו`);
  for (const t of p.passed.slice(0, 4)) lines.push(`<span class="ph-mask">"${esc(t.title)}" יעבור ל${esc(t.to || 'משתתף אחר')}</span>`);
  if (p.passed.length > 4) lines.push(`ועוד ${p.passed.length - 4} טיולים משותפים יעברו למשתתפים שלהם`);
  if (p.joined) lines.push(p.joined === 1 ? 'תצאו מהטיול שהצטרפתם אליו' : `תצאו מ-${p.joined} טיולים שהצטרפתם אליהם`);
  if (p.passed.length || p.joined) lines.push('בהוצאות המשותפות יופיע "משתתף שעזב" במקום השם שלכם');
  const done = await tmSheet({
    id: 'delete-account',
    title: guest ? 'למחוק את כל הנתונים?' : 'למחוק את החשבון?',
    body: `<p class="modal-sub">אי אפשר לשחזר אחרי המחיקה.</p>
      ${lines.length ? `<ul class="ask-list">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
      ${p.has_password ? `<div class="field ph-no-capture"><label for="delete-pass">סיסמה</label><input id="delete-pass" type="password" autocomplete="current-password" dir="ltr"></div>` : ''}`,
    yes: 'מחיקה לתמיד', no: 'ביטול', danger: true,
    onYes: async (wrap) => {
      const password = wrap.querySelector('#delete-pass')?.value;
      if (p.has_password && !password) throw new Error('צריך להזין את הסיסמה');
      await TRIPMAKER.api('/api/me/delete', { method: 'POST', body: JSON.stringify({ confirm: true, password }) });
    },
  });
  if (!done) return;
  await TRIPMAKER.forgetDevice();
  location.replace('/');
}

// "this does not belong here", from a reader of a published trip (routes/reports.js): one tap
// on what is wrong sends it, and then they can be rid of the person altogether.
async function openReport(trip) {
  const REASONS = [['offensive', 'תוכן פוגעני'], ['private', 'פרטים אישיים של מישהו'], ['spam', 'פרסומת או ספאם'], ['copyright', 'תוכן שהועתק'], ['other', 'משהו אחר']];
  const asked = tmSheet({
    id: 'report-trip', title: 'מה לא בסדר בטיול?', yes: '', no: 'ביטול',
    body: `<div class="ask-choices">${REASONS.map(([k, l]) => `<button type="submit" class="btn btn-ghost" data-reason="${k}">${l}</button>`).join('')}</div>`,
    onYes: async (wrap) => {
      await TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(trip.share_code)}/report`, { method: 'POST', body: JSON.stringify({ reason: wrap.dataset.reason }) });
    },
  });
  const wrap = document.getElementById('report-trip');
  wrap.querySelector('.auth-submit').remove();
  wrap.querySelectorAll('[data-reason]').forEach((b) => b.addEventListener('click', () => { wrap.dataset.reason = b.dataset.reason; }));
  if (!(await asked)) return;
  TRIPMAKER.track?.('trip_reported', { code: trip.share_code });
  const hide = trip.owner_id && await tmSheet({
    id: 'report-done', title: 'תודה, נבדוק את הטיול', body: '<p class="modal-sub">אפשר גם להפסיק לראות בגלריה טיולים מהמשתמש הזה.</p>',
    yes: 'להסתיר את המשתמש', no: 'סגירה',
  });
  if (!hide) return;
  TRIPMAKER.hidePerson(trip.owner_id);
  location.href = '/';
}

// a hidden person's trips, wherever the gallery lists them (lib/seo.js pages, home search)
function paintHiddenPeople() {
  let st = document.getElementById('tm-hidden-people');
  const ids = TRIPMAKER.hiddenPeople();
  if (!ids.length) { st?.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'tm-hidden-people'; document.head.appendChild(st); }
  st.textContent = ids.map((id) => `[data-by="${+id}"]`).join(',') + '{display:none!important}';
}
paintHiddenPeople();

async function openSettingsModal() {
  const wrap = document.getElementById('settings-modal');
  if (!wrap || !TRIPMAKER.user) return;
  wrap.querySelector('#settings-name-error').textContent = '';
  wrap.querySelector('#settings-name-success').textContent = '';
  wrap.querySelector('#settings-pass-error').textContent = '';
  wrap.querySelector('#settings-pass-success').textContent = '';
  wrap.querySelector('#settings-pass-form').reset();
  wrap.querySelector('#settings-name').value = TRIPMAKER.user.name || '';
  wrap.querySelector('#settings-account').textContent = TRIPMAKER.user.email || '';
  // a guest has no name or password to change: the language, the AI and leaving
  const guest = TRIPMAKER.isGuest();
  wrap.querySelectorAll('.settings-account-only').forEach((s) => { s.hidden = guest; });
  wrap.querySelector('#settings-delete').textContent = guest ? 'מחיקת כל הטיולים והנתונים שלי' : 'מחיקת החשבון';
  wrap.querySelector('#settings-ai').checked = TRIPMAKER.aiOk();
  wrap.classList.add('open');
  try {
    const me = await TRIPMAKER.api('/api/me');
    TRIPMAKER.takeToken(me);
    TRIPMAKER.user = me;
    localStorage.setItem('tripmaker_user', JSON.stringify(me));
    TRIPMAKER.noteAi(me.ai_ok);
    wrap.querySelector('#settings-ai').checked = TRIPMAKER.aiOk();
    wrap.querySelector('#settings-name').value = me.name || '';
    wrap.querySelector('#settings-account').textContent = me.email || '';
    const currentField = wrap.querySelector('#settings-current-field');
    const hint = wrap.querySelector('#settings-pass-hint');
    if (me.has_password === false) {
      currentField.style.display = 'none';
      hint.textContent = 'התחברתם עם Google ועדיין אין לכם סיסמה — אפשר להגדיר אחת כאן כדי להתחבר גם בלעדיו.';
      wrap.querySelector('#settings-pass-submit').textContent = 'הגדרת סיסמה';
    } else {
      currentField.style.display = '';
      hint.textContent = 'כדי לשנות סיסמה, הזינו את הסיסמה הנוכחית ולאחריה את החדשה.';
      wrap.querySelector('#settings-pass-submit').textContent = 'עדכון סיסמה';
    }
  } catch { /* stale cached user is still usable if the refresh fails */ }
}

// ---------- atmosphere + boot ----------
async function consumeGoogleAuthHash() {
  const hash = location.hash.startsWith('#') ? location.hash.slice(1) : location.hash;
  const params = new URLSearchParams(hash);
  const token = params.get('google_token');
  if (!token) return false;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    TRIPMAKER.token = token;
    localStorage.setItem('tripmaker_token', token);
    const me = await TRIPMAKER.api('/api/me');
    TRIPMAKER.saveAuth(token, me);
    return true;
  } catch {
    TRIPMAKER.token = null;
    TRIPMAKER.user = null;
    localStorage.removeItem('tripmaker_token');
    localStorage.removeItem('tripmaker_user');
    return false;
  }
}

// recognized by the server after the phone emptied our storage (page-shell.js), on a page
// that did not start again for it: from here on it is theirs
function takeBack(d) {
  if (d && d.token && !TRIPMAKER.user) { TRIPMAKER.saveAuth(d.token, d.user); TRIPMAKER.noteAi(d.user.ai_ok); renderHeader(); }
}

function showGoogleAuthError() {
  const q = new URLSearchParams(location.search);
  const err = q.get('google_error');
  if (!err) return;
  q.delete('google_error');
  const clean = q.toString();
  history.replaceState(null, '', location.pathname + (clean ? `?${clean}` : ''));
  openAuthModal(null, 'login', 'google_error');
  const errEl = document.querySelector('#auth-error');
  if (errEl) errEl.textContent = err;
}

// ?ref=CODE on any page: remember whose link brought this visitor, one-shot in the URL
(function keepReferral() {
  const q = new URLSearchParams(location.search);
  const ref = (q.get('ref') || '').trim();
  if (!ref) return;
  if (/^[A-Za-z0-9]{4,20}$/.test(ref)) { try { localStorage.setItem('tripmaker_ref', ref); } catch { /* no storage */ } }
  q.delete('ref');
  const clean = q.toString();
  history.replaceState(null, '', location.pathname + (clean ? `?${clean}` : '') + location.hash);
})();

document.addEventListener('DOMContentLoaded', async () => {
  if (!document.querySelector('.atmosphere')) { // the page brings its own (lib/page-shell.js)
    const atm = document.createElement('div');
    atm.className = 'atmosphere';
    document.body.prepend(atm);
  }
  const fromGoogle = await consumeGoogleAuthHash();
  renderHeader();
  renderAuthModal();
  renderSettingsModal();
  showGoogleAuthError();
  // /reset with no link in it, or one that ran out, sends here to ask for a new one
  if (location.hash === '#forgot') {
    history.replaceState(null, '', location.pathname + location.search);
    openAuthModal(null, 'forgot', 'forgot_password');
  }
  if (window.__tmBack) window.__tmBack.then(takeBack);
  if (!fromGoogle) {
    TRIPMAKER.refreshUser().then((changed) => { if (changed) renderHeader(); });
  }
  document.addEventListener('tm:trips', () => renderHeader());
  if ('serviceWorker' in navigator) {
    // a tab left open in Safari keeps the old version for days: look for a new one each time
    // the tab comes back, and when one takes over, reload while the tab is out of sight
    const hadController = !!navigator.serviceWorker.controller;
    let swNew = false;
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swNew) return;
      swNew = true;
      const typing = () => [...document.querySelectorAll('textarea, input[type=text], input:not([type])')]
        .some((el) => el.value && el.offsetParent !== null);
      const go = () => { if (document.visibilityState === 'hidden' && !typing()) location.reload(); };
      document.addEventListener('visibilitychange', go);
    });
  }
  // system announcements: one-shot banner for the latest published message —
  // skip the admin page so composing doesn't pop the banner in your face.
  // Only for someone who has used the app (a token, guests included): the banner speaks
  // to people with trips. Asked by every page view, it was the one database read an
  // anonymous visitor or a crawler made on the pages that otherwise need none
  // (api/index.js needsDb), and each such read woke the free Neon compute for 5 minutes.
  if (!location.pathname.startsWith('/admin') && TRIPMAKER.token) {
    checkSystemAnnouncement();
  }
});

// latest published announcement, shown once per device until a newer one ships
async function checkSystemAnnouncement() {
  try {
    // without the token: the answer is the same for everyone, and Vercel's edge keeps nothing
    // that was asked for with an Authorization header (routes/admin.js)
    const res = await fetch('/api/announcements/current');
    const ann = res.ok ? await res.json() : null;
    if (!ann || !ann.id) return;
    let seen = 0;
    try { seen = Number(localStorage.getItem('tm_announcement_seen') || 0) || 0; } catch { /* no storage */ }
    if (ann.id <= seen) return;

    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop announce-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'announce-title');
    wrap.innerHTML = `
      <div class="modal glass announce-modal">
        <button type="button" class="modal-close" aria-label="סגירה">✕</button>
        <div class="announce-eyebrow">הודעת מערכת</div>
        <h2 id="announce-title">${TRIPMAKER.esc(ann.title)}</h2>
        <p class="announce-body">${TRIPMAKER.esc(ann.body)}</p>
        <button type="button" class="btn btn-amber btn-lg announce-ok" style="width:100%;justify-content:center">הבנתי</button>
      </div>`;
    document.body.appendChild(wrap);

    const dismiss = () => {
      try { localStorage.setItem('tm_announcement_seen', String(ann.id)); } catch { /* no storage */ }
      TRIPMAKER.closeOverlay(wrap, { remove: true });
    };
    wrap.querySelector('.modal-close').onclick = dismiss;
    wrap.querySelector('.announce-ok').onclick = dismiss;
    wrap.addEventListener('click', (e) => { if (e.target === wrap) dismiss(); });
    requestAnimationFrame(() => wrap.classList.add('open'));
  } catch { /* announcements never block the page */ }
}

// ---- photo and map credits, folded to a small "i" ----
// The sources' licences ask for their credit beside the photo or map; it is kept,
// but as a round "i" (.credit-i, style.css) whose text opens on a tap. Capture
// phase, so the tap never also reaches the photo under it (next photo, lightbox).
(() => {
  const closeAll = (except) => document.querySelectorAll('.credit-i.is-open').forEach((b) => { if (b !== except) b.classList.remove('is-open'); });
  const toggle = (b) => {
    closeAll(b);
    b.classList.toggle('is-open');
    b.closest('.lightbox-cap')?.classList.toggle('is-open', b.classList.contains('is-open'));
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('.credit-i');
    if (!b) { if (!e.target.closest?.('.lightbox-cap')) closeAll(); return; }
    e.preventDefault();
    e.stopPropagation();
    toggle(b);
  }, true);
  document.addEventListener('keydown', (e) => {
    const b = e.target.closest?.('.credit-i');
    if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    toggle(b);
  }, true);
})();

// "Follow us on Instagram" (footer of every page, the share card on a trip): a click
// is an event of its own, with where it was tapped, so the funnel shows which spot
// sends people to the account. Delegated, because the footers are static HTML and
// the share card is painted before trip.js wires anything.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-ig]');
  if (a) TRIPMAKER.trackNow('instagram_click', { placement: a.dataset.ig, path: location.pathname });
});
