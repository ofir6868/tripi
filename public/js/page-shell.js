// The first lines of every page, inlined into its <head> by lib/page-shell.js (never
// loaded as a file): what has to be known before the first frame is drawn, so that moving
// from page to page looks like one app and not like four documents (Dec 22, "יותר חלק,
// יותר פרימיום"). js/motion.js holds the rest of the page-to-page code, which can wait.
//
//   moved      this document was reached from another page of ours: no entrance show
//   snapshots  what a part of a page looked like when it was last drawn (the header, the
//              trips list, a trip's hero). The first frame shows it, and the page's own
//              script replaces it a moment later with the same thing, alive. Kept for this
//              deploy, this day, this language and this sign-in only, and dropped on
//              sign-out (common.js).
//   direction  a page further in arrives from the left (RTL) over the one before it, and
//              leaves the same way; the tapped trip's card opens into the trip's hero.
//              It rides on the browser's own cross-page view transitions (style.css,
//              "from page to page"); a browser without them just changes the page.
//   recognized the phone emptied this site's storage (Safari does, after a week away), but
//              the server left word of who this browser is (lib/way-back.js): it is asked
//              before anything is drawn, so a guest finds their trips and never sees the
//              page a stranger gets.
(function () {
  var de = document.documentElement;
  var L = null, S = null;
  try { L = window.localStorage; S = window.sessionStorage; L.getItem('x'); S.getItem('x'); } catch (e) { L = S = null; }
  var get = function (s, k) { try { return s ? s.getItem(k) : null; } catch (e) { return null; } };
  var set = function (s, k, v) { try { if (s) s.setItem(k, v); } catch (e) { /* full: the page draws itself */ } };

  // ---- the maker's own link ----
  // /trip/123456#mine=KEY (lib/own-link.js) edits the trip, so the key leaves the address bar
  // here, before any other script runs, analytics included. The browser itself still remembers
  // the address the page was opened with (its own timing of the load, which a recording of the
  // visit reads: seen live 2026-12-30), so the page starts once more from the clean one. The key
  // waits in this tab alone for trip.js to hand it to the server, and is then forgotten.
  function takeOwn() {
    var m = /^#mine(?:=(.*))?$/.exec(location.hash), code = codeOf(location.pathname);
    if (!m || !code) return false;
    var own = { code: code, key: (m[1] || '').replace(/[^\w-].*$/, '') };
    window.__tmOwn = own;
    set(S, 'tm_own', JSON.stringify(own));
    history.replaceState(history.state, '', location.pathname + location.search);
    return true;
  }
  var again = takeOwn() && get(S, 'tm_own');
  if (again) {
    var blank = document.createElement('style');
    blank.textContent = 'html{background:rgb(var(--ink-rgb,12 14 28))}body{visibility:hidden}';
    document.head.appendChild(blank);
    location.reload();
  } else if (!window.__tmOwn) {
    try { var own = JSON.parse(get(S, 'tm_own') || 'null'); if (own && own.code === codeOf(location.pathname)) window.__tmOwn = own; } catch (e) { /* none */ }
  }
  // pasted into a tab that already shows the trip: the page doesn't load again by itself
  addEventListener('hashchange', function () { if (takeOwn()) location.reload(); });

  // ---- recognized ----
  // Only a browser with the server's mark and no sign-in asks; everybody else passes by.
  // The pages that are about one's own trips wait for the answer unseen and start again with
  // it; the guides stay as they are and only their header changes (common.js). Not in the
  // iPhone app, which keeps the sign-in itself, and not on the way back from Google.
  var inApp = false;
  try { inApp = !!window.webkit.messageHandlers.tripmaker; } catch (e) { /* a browser */ }
  if (L && !again && !inApp && !get(L, 'tripmaker_token') && /(?:^|;\s*)tm_back=1/.test(document.cookie) && !/google_token=/.test(location.hash)) {
    var own = /^\/(?:en\/?)?(?:my|plan|trip\/[^\/]+)?\/?$/.test(location.pathname);
    var touched = false;
    var show = function () { de.classList.remove('tm-back'); };
    if (own) {
      var hide = document.createElement('style');
      hide.textContent = 'html.tm-back{background:rgb(var(--ink-rgb,12 14 28))}html.tm-back body{visibility:hidden}';
      document.head.appendChild(hide);
      de.classList.add('tm-back');
      // no signal, or a server in no hurry: the page shows, and is left alone once it was touched
      setTimeout(show, 3500);
      addEventListener('pointerdown', function () { touched = true; }, { once: true, capture: true });
      addEventListener('keydown', function () { touched = true; }, { once: true, capture: true });
    }
    window.__tmBack = fetch('/api/auth/back', { method: 'POST', credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        // somebody signed in, or a guest was made, while we asked
        if (!d || !d.token || get(L, 'tripmaker_token')) { show(); return null; }
        set(L, 'tripmaker_token', d.token);
        set(L, 'tripmaker_user', JSON.stringify(d.user));
        if (!own || touched || get(L, 'tripmaker_token') !== d.token) { show(); return d; }
        try { S.removeItem('tm_app_open'); } catch (e) { /* the installed app opens on the trips, as ever */ }
        location.reload();
        return new Promise(function () {}); // this page is over
      })
      .catch(function () { show(); return null; });
  }

  var now = new Date();
  var who = '';
  try { who = 'u' + JSON.parse(get(L, 'tripmaker_user')).id; } catch (e) { who = (get(L, 'tripmaker_token') || '').slice(-12); }
  var stamp = ['__V__', de.lang, who, now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate()].join('|');
  var PRE = 'tm_snap_';

  function came() {
    var f = null;
    try { f = JSON.parse(get(S, 'tm_from') || 'null'); } catch (e) { /* none */ }
    return f && Date.now() - f.t < 10000 ? f : null;
  }
  // how far in a page is: home, then the lists and the guides, then planning, then a trip
  function depth(p) {
    p = p.replace(/^\/en(?=\/|$)/, '') || '/';
    return p === '/' ? 0 : /^\/trip\//.test(p) ? 3 : p === '/plan' ? 2 : 1;
  }
  function codeOf(p) { var m = /^\/trip\/([\w-]+)/.exec(p || ''); return m ? m[1] : ''; }
  function onScreen(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return r.width > 20 && r.height > 20 && Math.min(r.bottom, innerHeight) - Math.max(r.top, 60) > r.height * 0.5;
  }
  // the picture two pages share: a trip's card on the list, and its hero on the trip
  function cover(other) {
    if (codeOf(location.pathname)) {
      var clip = document.querySelector('.trip-hero .hero-clip');
      return depth(other) < 2 && !document.body.classList.contains('page-open') && !document.body.classList.contains('budget-open') && onScreen(clip) ? clip : null;
    }
    var code = codeOf(other);
    if (!code) return null;
    var hit = null;
    document.querySelectorAll('a[href*="/trip/' + code + '"]').forEach(function (a) {
      var el = a.classList.contains('my-next') || a.classList.contains('pop-tile') ? a : a.querySelector('.mt-thumb, .nt-thumb, .ht-cover');
      if (el && !hit && onScreen(el)) hit = el;
    });
    return hit;
  }

  var from = came();
  if (from) de.classList.add('tm-moved');
  // the home page keeps room for the trips of whoever has them, from the first frame
  if (depth(location.pathname) === 0 && get(L, 'tripmaker_token')) {
    try { var mineNow = JSON.parse(get(L, 'tripmaker_trips') || 'null'); if (!mineNow || mineNow.length) de.classList.add('tm-mine'); } catch (e) { /* a new visitor's page */ }
  }

  // ---- leaving ----
  var goingTo = '';
  function leave(sharing) { set(S, 'tm_from', JSON.stringify({ p: location.pathname, t: Date.now(), c: sharing ? 1 : 0 })); }
  addEventListener('pagehide', function () { var f = came(); if (!f || f.p !== location.pathname) leave(false); });
  addEventListener('pageswap', function (e) {
    var to = goingTo;
    try { to = new URL(e.activation.entry.url).pathname; } catch (x) { /* an older engine: the link that was tapped */ }
    // stepping back with no address to read: a trip goes back to the list it came from
    if (!to) to = from && depth(from.p) < depth(location.pathname) ? from.p : '';
    var el = e.viewTransition && matchMedia('(max-width: 900px)').matches ? cover(to) : null;
    leave(!!el);
    if (!el) return;
    el.style.viewTransitionName = 'tm-cover';
    // this page may be kept as it is and come back later: it comes back unnamed
    var off = function () { el.style.viewTransitionName = ''; };
    e.viewTransition.finished.then(off, off);
  });

  // ---- arriving ----
  var film = null; // the move that is on screen now
  addEventListener('pagereveal', function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    var f = came();
    var d = f ? depth(location.pathname) - depth(f.p) : 0;
    var nav = d > 0 ? 'fwd' : d < 0 ? 'back' : 'same';
    var el = f && f.c ? cover(f.p) : null;
    if (el) { nav = d > 0 ? 'in' : 'out'; el.style.viewTransitionName = 'tm-cover'; }
    de.setAttribute('data-nav', nav);
    // a finger never waits for it
    var skip = function () { try { vt.skipTransition(); } catch (x) { /* over */ } };
    addEventListener('pointerdown', skip, { once: true, capture: true });
    var over = function () {
      removeEventListener('pointerdown', skip, { capture: true });
      de.removeAttribute('data-nav');
      if (el) el.style.viewTransitionName = '';
    };
    var done = vt.finished.then(over, over);
    // by then it has all but stopped: the long soft tail needn't hold the page back
    film = Promise.race([done, vt.ready.then(function () { return new Promise(function (ok) { setTimeout(ok, 280); }); }, function () {})]);
  });

  var Shell = window.TMShell = {
    moved: !!from,
    from: from ? from.p : '',
    depth: depth,
    went: function (p) { goingTo = p; },
    // when the page has as good as landed: heavy drawing waits for it, so it never stutters the move.
    // Never longer than a move takes, counted from when the page began and not from when it was
    // asked: a browser that draws few frames never says the move is over, and a page already
    // a second old waited 650ms more for nothing (Safari, Dec 22). At once when there is none.
    landed: function () {
      return new Promise(function (ok) {
        if (!from) { ok(); return; }
        var left = Math.min(650, 900 - performance.now());
        if (left <= 0) { ok(); return; }
        setTimeout(ok, left);
        requestAnimationFrame(function () { if (film) film.then(ok); else ok(); });
      });
    },
    // the header, as it last stood: common.js wires it (or draws it anew) a moment later
    head: function () {
      var h = Shell.read('head');
      if (h == null) return;
      document.body.insertAdjacentHTML('afterbegin', h);
      var mine = document.querySelector('.site-header .nav-trips');
      var here = location.pathname === '/my';
      if (!mine) return;
      mine.classList.toggle('is-here', here);
      if (here) mine.setAttribute('aria-current', 'page'); else mine.removeAttribute('aria-current');
    },
    // what a snapshot holds, or null
    read: function (id) {
      try { var v = JSON.parse(get(L, PRE + id) || 'null'); return v && v.k === stamp ? v.h : null; } catch (e) { return null; }
    },
    save: function (id, h) { set(L, PRE + id, JSON.stringify({ k: stamp, h: h, t: Date.now() })); },
    // an element of the page gets its last look back
    put: function (id, at) {
      var h = Shell.read(id);
      var el = h == null ? null : document.getElementById(at);
      if (!el) return;
      el.innerHTML = h;
      el.setAttribute('data-snap', '');
    },
    drop: function (id) {
      try {
        Object.keys(L || {}).forEach(function (k) { if (id ? k === PRE + id : k.indexOf(PRE) === 0) L.removeItem(k); });
      } catch (e) { /* no storage */ }
    },
    // a trip's hero, drawn with the page: from the last visit to it, or from what the list
    // that was just tapped already knew (its name and its picture). Then there is nothing
    // to hide behind the compass loader, which stays for a trip this phone has never seen.
    // know() runs in <head>, so the loader never shows and the picture is there with its box,
    // even on a frame drawn before the page's first script (Chrome does that); trip() fills
    // in the words.
    know: function () {
      var code = codeOf(location.pathname);
      if (!code || /^#(plan|recs|docs|moments|nearby|moment-\d+)$/.test(location.hash)) return;
      var h = Shell.read('trip_' + code);
      if (!h) {
        var t = null;
        try { t = (JSON.parse(get(L, 'tripmaker_trips') || '[]') || []).filter(function (x) { return x && x.share_code === code; })[0]; } catch (e) { /* none */ }
        if (!t) { try { t = JSON.parse(get(S, 'tm_open') || 'null'); if (t && t.share_code !== code) t = null; } catch (e) { t = null; } }
        if (!t || !t.title) return;
        h = { name: t.title, cover: t.cover_image, route: !!t.abroad, days: t.days, dow: t.start_date ? new Date(t.start_date).getDay() : null };
      }
      Shell.known = h;
      de.classList.add('tm-known');
      if (h.cover) {
        h.bg = "url('" + String(h.cover).replace(/['\\\n<]/g, '') + "')";
        var st = document.createElement('style');
        st.textContent = '#trip-cover{background-image:' + h.bg + '}';
        document.head.appendChild(st);
      }
    },
    trip: function () {
      var h = Shell.known;
      if (!h) return;
      var hero = document.querySelector('.trip-hero');
      if (h.title) document.getElementById('trip-title').innerHTML = h.title;
      else {
        var s = document.createElement('span');
        s.className = 'th-name'; s.dir = 'auto'; s.setAttribute('data-no-i18n', ''); s.textContent = h.name;
        var box = document.getElementById('trip-title'); box.textContent = ''; box.appendChild(s);
      }
      if (h.meta) document.getElementById('trip-meta').innerHTML = h.meta;
      if (h.bg) document.getElementById('trip-cover').style.backgroundImage = h.bg;
      if (h.route) { hero.classList.add('has-route'); if (h.top) hero.style.setProperty('--g-top', h.top); }
    },
  };
  if (from) Shell.shared = !!from.c;
  Shell.know();
})();
