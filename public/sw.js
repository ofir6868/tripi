// TRIP MAKER service worker: cache-first for static assets, network-first for pages/API
// so fresh deploys are picked up but the last-viewed trips keep working offline.
// Two caches: the precached shell (replaced wholesale on version bump) and a
// runtime cache that is trimmed to a cap so it can't grow forever.
const VERSION = 'v270'; // the rest of a long trip is written by the server, the page only watches
const SHELL = 'tripmaker-shell-' + VERSION;
const RUNTIME = 'tripmaker-rt-' + VERSION;
const RUNTIME_MAX = 120; // entries; oldest-in goes first
// The /plan globe's own cache (Ofir, Dec 15: "שהגלובוס יטען ברוב הפעמים מיד כשאתה נכנס
// ליצירת טיול"). It is NOT named after VERSION, so it outlives the deploys that empty the
// other two: the map library (a megabyte, stamped with every deploy's commit although its
// bytes never change), the globe's poster, and the imagery and relief tiles of the whole
// planet at the few zooms the globe opens at. Pages warm it before /plan is opened
// (js/common.js). GLOBE_LIB names the vendored library: replacing the file in
// public/vendor/maplibre/ means changing it here too, or phones keep the old one.
const GLOBE_LIB = 'ml-5.24';
const GLOBE = 'tripmaker-globe-' + GLOBE_LIB;
// The pages (Dec 22: "שיהיה יותר חלק, יותר פרימיום"). The HTML of /, /my, /plan and the trip
// page is the same for everybody — who is signed in and which trip it is, the page finds
// out itself — so a copy a few minutes old is as good as a new one, and answering from it
// takes the whole round trip out of a tap. Older than PAGE_FRESH it is asked for again
// (a deploy must not hide behind it), and every use of one older than a minute refreshes it
// behind the scenes. Hebrew only: the English version is another document at the same
// address. TRIPS holds the last trips opened (trip.js keepTrip) and outlives a deploy.
const PAGES = 'tripmaker-pages-' + VERSION;
const TRIPS = 'tripmaker-trips';
const PAGE_FRESH = 10 * 60e3;
const GLOBE_MAX = 160; // tiles; the library and the posters are never trimmed
const STATIC = [
  // style.css is the shared sheet; each page adds exactly one more (see the banner
  // at the top of any of them)
  '/css/style.css', '/css/home.css', '/css/trip.css', '/css/plan.css', '/css/my.css',
  '/css/seo.css', '/css/admin.css', '/css/plan-magic.css', '/css/plan-chat.css', '/css/ds.css',
  '/js/wcag22.js', '/js/motion.js', '/js/common.js', '/js/geo.js', '/js/home.js', '/js/home-hero.js', '/js/trip.js',
  '/js/trip-pages.js', '/js/first-build.js', '/js/chat-ui.js', '/js/trip-recs.js', '/js/trip-dayrecs.js', '/js/trip-hours.js', '/js/travel-rules.js', '/js/trip-travel.js', '/js/trip-rain.js', '/js/build-swipe.js', '/js/trip-plan.js', '/js/nearby-kinds.js', '/js/trip-nearby.js', '/js/trip-photos.js', '/js/trip-docs.js', '/js/doc-classify.js', '/js/doc-text.js', '/js/moment-kinds.js', '/js/trip-moments.js', '/js/checklist-tags.js', '/js/affiliate.js', '/js/flight-rights.js', '/js/checklist-sync.js', '/js/trip-checklist.js',
  '/js/fx-currencies.js', '/js/trip-cost.js', '/js/trip-bases.js', '/js/day-titles.js', '/js/trip-modals.js', '/js/trip-arrange.js', '/js/trip-calendar.js', '/js/trip-day-photos.js', '/js/trip-map.js', '/js/map-style.js', '/js/map-rtl.js', '/js/trip-tabs.js', '/js/ui/trip.js', '/js/ui/plan.js',
  '/js/plan.js', '/js/plan-magic.js', '/js/plan-chat.js', '/js/dest-photos.js', '/js/admin.js', '/js/admin-google.js', '/js/my.js', '/js/trip-when.js',
  '/js/countries.js', '/js/airports.js', '/js/destinations.js', '/js/popular.js', '/js/datepicker.js', '/js/push.js', '/js/webmcp.js', '/js/webmcp-tools.js',
  '/js/analytics.js',
  '/vendor/leaflet/leaflet.js', '/vendor/leaflet/leaflet.css',
  // the two Hebrew faces, so an offline shell is set in its own typefaces rather
  // than the phone's fallback. The Latin subsets are left to the runtime cache:
  // together they are 37kB for the handful of Latin words on the page.
  '/fonts/rubik-var-hebrew.woff2', '/fonts/assistant-hebrew.woff2',
  '/icon.svg', '/manifest.json',
];

// the notification resolves its own flags, from the same country table the UI uses —
// the server ships Hebrew country names and never a flag glyph. If the import fails
// (first run offline), notifications still fire, just with the plain brand mark.
try { importScripts('/js/countries.js'); } catch { /* flags degrade, nothing else */ }

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(STATIC)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME && k !== GLOBE && k !== PAGES && k !== TRIPS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// keep the runtime cache bounded — Cache API keys() returns insertion order,
// so dropping from the front evicts the oldest entries. Error responses are
// never cached: a stored 500 would keep resurfacing as the offline fallback.
async function putRuntime(request, response) {
  if (!response.ok) return;
  const cache = await caches.open(RUNTIME);
  await cache.put(request, response);
  const keys = await cache.keys();
  if (keys.length > RUNTIME_MAX) {
    await Promise.all(keys.slice(0, keys.length - RUNTIME_MAX).map((k) => cache.delete(k)));
  }
}

// what the globe keeps (see GLOBE): its library under the bare path, whatever deploy's
// stamp asked for it; its posters (named by their content); and the imagery's and the
// relief's tiles at the zooms the globe opens at, the whole planet being a few dozen
function globeKey(url) {
  if (url.origin === location.origin) {
    if (/^\/vendor\/maplibre\/maplibre-gl\.(js|css)$/.test(url.pathname)) return url.origin + url.pathname;
    if (/^\/img\/globe-poster-[\w-]+\.webp$/.test(url.pathname)) return url.origin + url.pathname;
    return null;
  }
  if (url.hostname === 'server.arcgisonline.com' && /\/World_Imagery\/MapServer\/tile\/[0-4]\/\d+\/\d+$/.test(url.pathname)) return url.href;
  if (url.hostname === 's3.amazonaws.com' && /^\/elevation-tiles-prod\/terrarium\/[0-2]\/\d+\/\d+\.png$/.test(url.pathname)) return url.href;
  return null;
}
async function fromGlobe(request, key) {
  const cache = await caches.open(GLOBE);
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await fetch(request);
  // an opaque answer can't be handed to the map's CORS requests later, and an error is never kept
  if (res.ok && res.type !== 'opaque') {
    await cache.put(key, res.clone());
    if (!/\/(vendor|img)\//.test(new URL(key).pathname)) {
      const keys = (await cache.keys()).filter((k) => !/\/(vendor|img)\//.test(new URL(k.url).pathname));
      if (keys.length > GLOBE_MAX) await Promise.all(keys.slice(0, keys.length - GLOBE_MAX).map((k) => cache.delete(k)));
    }
  }
  return res;
}

// which kept page answers this address: the query is the page's own business (/plan?dest=…)
// except where the server reads it (?lang=) or it must not wait in a cache (?join=)
function pageOf(url) {
  if (url.origin !== location.origin || /[?&](lang|join|google_error)=/.test(url.search)) return '';
  const p = url.pathname;
  if (p === '/' || p === '/my' || p === '/plan') return p;
  return /^\/trip\/[\w-]{3,40}$/.test(p) ? '/shell/trip' : '';
}
const ageOf = (res) => Date.now() - Number(res.headers.get('x-tm-at') || 0);
async function keepPage(key, res) {
  // the English page, a redirect or an error is not this page
  if (!res.ok || res.redirected) return null;
  const html = await res.text();
  if (!/<html lang="he"/.test(html.slice(0, 400))) return null;
  const headers = new Headers(res.headers);
  headers.set('x-tm-at', String(Date.now()));
  headers.delete('content-encoding'); headers.delete('content-length');
  await (await caches.open(PAGES)).put(key, new Response(html, { status: 200, headers }));
  return html;
}
const asking = new Map(); // a page being fetched right now is fetched once
function freshPage(key) {
  if (!asking.has(key)) {
    asking.set(key, fetch(key, { credentials: 'same-origin' }).then((res) => keepPage(key, res)).catch(() => null)
      .finally(() => asking.delete(key)));
  }
  return asking.get(key);
}
// the page's own scripts and sheets, into the browser's cache (their stamped addresses are
// immutable there): without them the page would be here and its look still on the way
let lastMove = 0; // when somebody last went to a page: the line is theirs, warming can wait
async function warmFiles(html) {
  const urls = [...new Set([...String(html).matchAll(/(?:href|src)="(\/(?:css|js)\/[^"]+\?v=[^"]+)"/g)].map((m) => m[1]))];
  const began = Date.now();
  for (let i = 0; i < urls.length; i += 4) {
    if (lastMove > began) return; // the page they went to asks for what it needs itself
    await Promise.all(urls.slice(i, i + 4).map((u) => fetch(u, { cache: 'force-cache', priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => {})));
  }
}
// a trip whose link was just tapped (js/motion.js): its data is asked for right then, and
// the page takes that same answer a moment later instead of starting to ask
const ahead = new Map(); // code → { auth, at, res }
function askAhead(code, auth) {
  const res = fetch('/api/trips/code/' + code, { headers: { Authorization: auth } }).catch(() => null);
  ahead.clear(); // one tap, one trip
  ahead.set(code, { auth, at: Date.now(), res });
  return res;
}
function takeAhead(request, url) {
  const m = !url.search && /^\/api\/trips\/code\/([\w-]+)$/.exec(url.pathname);
  const hit = m && ahead.get(m[1]);
  if (!hit) return null;
  ahead.delete(m[1]);
  return hit.auth === request.headers.get('authorization') && Date.now() - hit.at < 8000 ? hit.res : null;
}
self.addEventListener('message', (e) => {
  const m = e.data;
  if (m && m.tm === 'trip' && /^[\w-]{3,40}$/.test(m.code || '') && m.auth) { e.waitUntil(askAhead(m.code, String(m.auth))); return; }
  if (!m || m.tm !== 'warm' || !Array.isArray(m.pages)) return;
  const asked = Date.now();
  e.waitUntil((async () => {
    for (const key of m.pages.filter((k) => ['/', '/my', '/plan', '/shell/trip'].includes(k))) {
      const hit = await (await caches.open(PAGES)).match(key);
      if (hit && ageOf(hit) < (m.files ? 5 * 60e3 : PAGE_FRESH)) continue;
      if (m.files && lastMove > asked) return;
      const html = await freshPage(key);
      if (html && m.files) await warmFiles(html);
    }
  })());
});
async function openPage(e, key) {
  lastMove = Date.now();
  const cache = await caches.open(PAGES);
  let hit = await cache.match(key);
  // asked for on touch-down a moment ago and still on its way: that is the same request
  if ((!hit || ageOf(hit) >= PAGE_FRESH) && asking.has(key)) { await asking.get(key); hit = await cache.match(key); }
  if (hit && ageOf(hit) < PAGE_FRESH) {
    if (ageOf(hit) > 60e3) e.waitUntil(freshPage(key));
    return hit;
  }
  try {
    const res = await fetch(e.request);
    // a trip's own page carries its name in the title; the kept one is nobody's trip
    if (key !== '/shell/trip') e.waitUntil(keepPage(key, res.clone()));
    // kept under its address alone: what stands after a # can be a key (lib/own-link.js)
    e.waitUntil(putRuntime(e.request.url.split('#')[0], res.clone()));
    return res;
  } catch (err) {
    // offline: this very page if it was seen, else the kept copy at any age
    return (await caches.match(e.request)) || hit || Promise.reject(err);
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  const page = e.request.mode === 'navigate' ? pageOf(url) : '';
  if (page) { e.respondWith(openPage(e, page)); return; }

  const gk = globeKey(url);
  if (gk) { e.respondWith(fromGlobe(e.request, gk).catch(() => fetch(e.request))); return; }

  // external requests (images, APIs) — cache-first for the photos, and for the pinned
  // OCR / PDF engines the מסמכים page pulls from jsDelivr, so a document added at the
  // gate can still be read after the engines were fetched once. (The typefaces used to
  // be here too, from fonts.gstatic.com; they are same-origin now and precached above.)
  if (url.origin !== location.origin) {
    if (url.hostname.includes('unsplash') || url.hostname === 'cdn.jsdelivr.net') {
      e.respondWith(
        caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
          e.waitUntil(putRuntime(e.request, res.clone()));
          return res;
        }))
      );
    }
    return;
  }

  // the day's pictures live in the traveller's Google Drive and nowhere else — not in
  // our database and not on this phone (routes/day-photos.js) — so they never enter a cache
  if (/^\/api\/(day-photos|connectors\/drive)\/|^\/api\/trips\/code\/[^/]+\/day-photos/.test(url.pathname)) return;

  // The planning thread decides what the page DOES next — build, ask, wait — so an old
  // copy of it is worse than no answer: on 2026-11-30 a dropped request was answered
  // from this cache with the thread as it stood before the trip was built, and the page
  // built the trip again over the traveller's finished days. It is never cached.
  if (/^\/api\/trips\/code\/[^/]+\/plan$/.test(url.pathname)) return;
  // the same for a page asking whether the trip is being built right now (first-build.js)
  if (url.searchParams.has('live')) return;

  // same-origin: network-first, fall back to cache (keeps last-viewed pages/trips offline)
  //
  // The offline fallback ignores the query string for assets only. Pages ask for
  // /css/style.css?v=<deploy> (lib/asset-version) while STATIC precaches the bare
  // path, so an exact match would miss and an offline page would come back unstyled.
  // It stays an exact match everywhere else: /api/trips/search?q=רומא must never be
  // answered from the cached response for a different query.
  const asset = /^\/(css|js|vendor)\//.test(url.pathname);
  const early = takeAhead(e.request, url);
  e.respondWith(
    (early ? early.then((res) => (res && res.ok ? res : fetch(e.request))) : fetch(e.request)).then((res) => {
      e.waitUntil(putRuntime(e.request, res.clone()));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: asset }))
  );
});

/* ---------------- push notifications ---------------- */
/* The icon is drawn here, per notification, rather than shipped as a static file:
   it's the brand compass with the flags of the countries this trip actually goes
   to, stacked into it. A push for Japan looks different from a push for Greece —
   which is the whole point, and it costs one OffscreenCanvas per delivery. */

const ICON_CACHE = new Map(); // country-code key → data URL, for this SW's lifetime

const INK = '#0a1512';
const AMBER = '#ffb45f';
const MINT = 'rgba(143, 216, 196, .92)';

// PNG bytes → data: URL. Notification icons can't take a Blob, and service workers
// have no URL.createObjectURL, so base64 is the only road out of the canvas.
async function canvasToDataUrl(canvas) {
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  const CHUNK = 0x8000; // apply() blows the stack on a whole 192px icon at once
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
  }
  return 'data:image/png;base64,' + btoa(bin);
}

// the compass from the splash screen, in canvas form (same 512-unit geometry)
function drawCompass(g, S, k) {
  const c = S / 2;
  const u = (v) => (v / 512) * S * k;            // a length in 512-space
  const p = (v) => c + ((v - 256) / 512) * S * k; // a coordinate in 512-space
  const poly = (pts, fill) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(p(x), p(y)) : g.moveTo(p(x), p(y))));
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  };

  g.lineWidth = u(14);
  g.strokeStyle = 'rgba(245, 239, 227, .22)';
  g.beginPath();
  g.arc(c, c, u(150), 0, Math.PI * 2);
  g.stroke();

  poly([[116, 256], [256, 216], [396, 256], [256, 296]], MINT);

  const needle = g.createLinearGradient(p(216), p(116), p(296), p(396));
  needle.addColorStop(0, AMBER);
  needle.addColorStop(1, '#e8853a');
  poly([[256, 116], [296, 256], [256, 396], [216, 256]], needle);

  g.beginPath();
  g.arc(c, c, u(26), 0, Math.PI * 2);
  g.fillStyle = INK;
  g.fill();
  g.lineWidth = u(8);
  g.strokeStyle = AMBER;
  g.stroke();
}

async function flagBitmap(cc) {
  const res = await fetch(`https://flagcdn.com/w80/${cc}.png`, { mode: 'cors' });
  if (!res.ok) throw new Error('flag ' + res.status);
  return createImageBitmap(await res.blob());
}

// one flag → a single chip on the trailing edge; several → an overlapping stack,
// first country on top, the way a boarding pass wallet fans out
function chipLayout(n, S) {
  const r = S * (n === 1 ? 0.2 : n === 2 ? 0.165 : 0.15);
  const step = r * 1.55;
  const right = S - r - S * 0.03;
  const y = S - r - S * 0.04;
  return { r, y, xs: Array.from({ length: n }, (_, i) => right - i * step) };
}

// importScripts' top-level `const` is a lexical binding, not a property of the
// global object — `self.COUNTRIES` is always undefined, `typeof` is the real check
const hasCountries = () => typeof COUNTRIES !== 'undefined';

async function buildIcon(countries) {
  const ccs = (Array.isArray(countries) ? countries : [])
    .map((name) => (hasCountries() ? COUNTRIES.ccByName(name) : null))
    .filter(Boolean)
    .slice(0, 3);
  const key = ccs.join(',') || '-';
  if (ICON_CACHE.has(key)) return ICON_CACHE.get(key);
  if (typeof OffscreenCanvas === 'undefined') return '/icon.svg';

  try {
    const S = 192;
    const canvas = new OffscreenCanvas(S, S);
    const g = canvas.getContext('2d');

    const bg = g.createRadialGradient(S * 0.5, S * 0.36, S * 0.05, S * 0.5, S * 0.5, S * 0.62);
    bg.addColorStop(0, '#17332c');
    bg.addColorStop(1, INK);
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    g.fillStyle = bg;
    g.fill();

    g.lineWidth = 5;
    g.strokeStyle = 'rgba(255, 180, 95, .85)';
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2);
    g.stroke();

    // flags sit low and trailing, so the compass shifts up a touch to keep clear
    drawCompass(g, S, ccs.length ? 0.72 : 0.86);

    if (ccs.length) {
      const bmps = await Promise.all(ccs.map((cc) => flagBitmap(cc).catch(() => null)));
      const ok = bmps.filter(Boolean);
      const { r, y, xs } = chipLayout(ok.length, S);
      // paint back-to-front so the first country ends up on top of the stack
      for (let i = ok.length - 1; i >= 0; i--) {
        const bmp = ok[i];
        const x = xs[i];
        g.save();
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.closePath();
        g.fillStyle = INK;
        g.fill();
        g.clip();
        const scale = Math.max((r * 2) / bmp.width, (r * 2) / bmp.height);
        g.drawImage(bmp, x - (bmp.width * scale) / 2, y - (bmp.height * scale) / 2,
          bmp.width * scale, bmp.height * scale);
        g.restore();
        g.lineWidth = S * 0.026;
        g.strokeStyle = INK;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = S * 0.009;
        g.strokeStyle = 'rgba(255, 180, 95, .8)';
        g.beginPath();
        g.arc(x, y, r + S * 0.016, 0, Math.PI * 2);
        g.stroke();
        bmp.close?.();
      }
    }

    const url = await canvasToDataUrl(canvas);
    ICON_CACHE.set(key, url);
    return url;
  } catch {
    return '/icon.svg';
  }
}

// the status-bar glyph: Android masks it to a single colour, so it's a flat
// silhouette — the compass needle alone, which stays legible at 24px
async function buildBadge() {
  if (ICON_CACHE.has('#badge')) return ICON_CACHE.get('#badge');
  if (typeof OffscreenCanvas === 'undefined') return undefined;
  try {
    const S = 96;
    const canvas = new OffscreenCanvas(S, S);
    const g = canvas.getContext('2d');
    const c = S / 2;
    const p = (v) => c + ((v - 256) / 512) * S * 0.92;
    g.lineWidth = (16 / 512) * S * 0.92;
    g.strokeStyle = '#fff';
    g.beginPath();
    g.arc(c, c, (150 / 512) * S * 0.92, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    [[256, 116], [296, 256], [256, 396], [216, 256]].forEach(([x, y], i) =>
      (i ? g.lineTo(p(x), p(y)) : g.moveTo(p(x), p(y))));
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    const url = await canvasToDataUrl(canvas);
    ICON_CACHE.set('#badge', url);
    return url;
  } catch {
    return undefined;
  }
}

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* malformed payload — show the default */ }
  const title = d.title || 'TRIP MAKER';

  e.waitUntil((async () => {
    const [icon, badge] = await Promise.all([buildIcon(d.countries), buildBadge()]);
    // flag emoji render natively on phones but degrade to bare letters ("JP") on
    // Windows — same per-platform rule the pages follow, so the glyphs are only
    // appended where they'll actually look like flags
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const flags = mobile && hasCountries()
      ? (d.countries || []).map((n) => COUNTRIES.ccByName(n)).filter(Boolean)
        .map((cc) => COUNTRIES.flagEmoji(cc)).join('')
      : '';

    const announce = d.kind === 'announce';
    // a moment (lib/moments.js) — the bus in 45 minutes — is the one push that must not
    // slide off the screen: it stays until it is tapped or swiped, and its tap opens the
    // ticket (trip-moments.js reads #moment-ID), not the itinerary
    const moment = d.kind === 'moment';
    await self.registration.showNotification(flags ? `${title} ${flags}` : title, {
      body: d.body || '',
      icon,
      badge,
      image: d.cover || undefined, // the trip cover, expanded-view hero on Android
      dir: 'rtl',
      lang: 'he',
      tag: d.tag || 'tripmaker',
      renotify: true,           // a later ping on the same trip replaces, but still buzzes
      requireInteraction: moment,
      vibrate: moment ? [60, 40, 60, 40, 120] : [28, 40, 28],
      timestamp: Date.now(),
      data: { url: d.url || '/' },
      actions: announce
        ? [
          { action: 'open', title: 'לפתיחה' },
          { action: 'dismiss', title: 'סגירה' },
        ]
        : moment
          ? [
            { action: 'open', title: d.docs ? 'לפתיחת המסמך' : 'לפרטים' },
            { action: 'dismiss', title: 'ראיתי' },
          ]
          : [
            { action: 'open', title: 'לצפייה במסלול' },
            { action: 'dismiss', title: 'אחר כך' },
          ],
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil((async () => {
    const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // an already-open tab on this trip is focused rather than duplicated — and when the
    // push points INTO the page (#moment-12), that tab is sent there first
    const target = new URL(url, self.location.origin);
    const open = clientList.find((c) => new URL(c.url).pathname === target.pathname);
    if (open) {
      if (target.hash && 'navigate' in open) { await open.navigate(url).catch(() => {}); }
      return open.focus();
    }
    const any = clientList.find((c) => 'focus' in c && 'navigate' in c);
    if (any) { await any.navigate(url); return any.focus(); }
    return self.clients.openWindow(url);
  })());
});

// browsers rotate a subscription on their own schedule; without this the user
// silently stops receiving anything and never finds out
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    try {
      const old = e.oldSubscription || await self.registration.pushManager.getSubscription();
      const key = old && old.options && old.options.applicationServerKey;
      if (!key) return;
      const fresh = await self.registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: key,
      });
      await fetch('/api/push/resubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ old: old.endpoint, subscription: fresh.toJSON() }),
      });
    } catch { /* the next page load re-subscribes anyway */ }
  })());
});
