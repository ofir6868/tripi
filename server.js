require('./lib/env');

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// The host terminates TLS at its own proxy — without this, req.ip (which the rate
// limiters key on) would be the proxy's address, one shared bucket for everyone.
//
// The 1 is a hop count: Express believes exactly one proxy, the platform's (Vercel's
// edge today, Render's before it — both hand us the connecting address). tripmaker.co.il
// sits behind Cloudflare's proxy (orange cloud), which adds a second hop, so on that
// path req.ip here is a Cloudflare edge — every visitor sharing one bucket, and the
// login brute-force and share-code enumeration limits silently off. clientIp, right
// below, is what makes the orange cloud safe: when the hop that reached us is a genuine
// Cloudflare address it swaps in CF-Connecting-IP, and from any other peer (the
// platform's own .vercel.app host stays directly reachable, and that header is trivial to
// forge there) it leaves req.ip alone. Do not raise the hop count instead: a trusted second hop is
// exactly what lets a direct caller pick their own address with a forged header.
app.set('trust proxy', 1);
// "X-Powered-By: Express" told every scanner which framework (and so which CVE list) to try
app.disable('x-powered-by');

// Baseline security headers on every answer (security review 2026-12-20). None of them
// restricts what a page may load or run — the pages carry inline scripts and third-party
// images, maps and analytics, so a script CSP is its own project — but each closes a
// door that cost nothing to keep open: framing by another site (clickjacking the editor
// and the admin panel), MIME sniffing of an upload, a <base> tag or a plugin smuggled in
// through markup, and full URLs (share codes, invite tokens) leaking in the Referer.
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'; base-uri 'self'; object-src 'none'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=()');
  next();
});
app.use(require('./lib/client-ip').clientIp);

// First in the chain, before anything can answer with a page: fold www., the bare http
// scheme and the onrender.com host into the one origin we want indexed. See
// lib/canonical-origin.js for what the duplicates cost us in Search Console.
app.use(require('./lib/canonical-origin').canonicalOrigin);

// Which language this request is in (Hebrew, or the English version) — read once here and
// carried to the AI calls without any route passing it along. See lib/i18n.js.
app.use(require('./lib/i18n').steerHebrew); // an /en address opened by a Hebrew reader → its Hebrew twin
app.use(require('./lib/i18n').middleware);

// One share-code guessing allowance for every door that takes a code (lib/rate-limit.js)
app.use(require('./lib/rate-limit').guardCodes);
// a daily ceiling per address on everything that calls the model (lib/ai-ip-cap.js)
app.use(require('./lib/ai-ip-cap').aiIpCap);

// 100kb (the default) is not enough for a long AI-built trip saved in one POST — a
// hundred stops with notes, a place query and a place id each — and a body over the
// limit answers as an HTML 413 the client can only call "unexpected"
// the rotation restore body is a whole-database dump, far over the 2mb page limit — give
// just that route its own ceiling, mounted before the global parser sees it
// the token is checked before the 25mb body is parsed: nobody without it gets to make
// the function read and parse a whole-database-sized request
app.use('/api/rotation', require('./routes/rotation').rotationAuth, express.json({ limit: '25mb' }));
app.use(require('./routes/rotation'));

app.use(express.json({ limit: '2mb' }));
// our own tests are marked, and get no new Google calls (lib/test-traffic.js)
app.use(require('./lib/test-traffic').middleware);
// nothing reaches the AI before its person said yes, once (lib/ai-consent.js)
app.use(require('./lib/ai-consent').middleware);
app.use(require('./lib/ai-consent').gate);
// CSS and JS must revalidate on every load, and the header has to say so out loud.
// express.static's default is `max-age=0` + ETag, which a browser revalidates — but
// Cloudflare's "Browser Cache TTL" setting overrides a plain max-age and hands
// visitors its own (hours-long) expiry, while HTML is not in its cached-extension
// list. The result is the one failure that looks like a bug in the code: a page
// that arrives fresh, styled by a stylesheet from the previous deploy — new markup
// with no rules for it, so a new control renders as a bare browser button.
// `no-cache` is not "don't store": it stores and revalidates, so this stays a 304
// per asset, and Cloudflare does not override it.
// index: false — the pages are served by routes/pages.js, which stamps their asset
// URLs with the deploy's version (lib/asset-version). A directory index here would
// hand out an unstamped index.html and quietly reopen the problem for the home page.
const { VERSION: ASSET_VERSION } = require('./lib/asset-version');
const IMG_DIR = path.join(__dirname, 'public', 'img') + path.sep;
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  setHeaders: (res, filePath) => {
    // Vercel's own edge keeps every file here, so the function reads each one once per region
    // and deploy instead of once per visitor. A new phone installs the service worker, which
    // takes some eighty of them, and at 10 ms of CPU each these were 70% of what the site
    // spent: 3 of the free plan's 4 hours a month were gone on Dec 27 2026. The edge starts
    // empty at every deploy, so it can never hand out the previous one's bytes, and it drops
    // this header on the way out: browsers and Cloudflare still go by Cache-Control below.
    // Not the pages: those are stamped and have a language (routes/pages.js).
    if (!/\.html$/i.test(filePath)) res.setHeader('Vercel-CDN-Cache-Control', 'max-age=31536000');
    // …unless the URL names this deploy. A stamped URL (?v=<this commit>, written into
    // every page by lib/asset-version) can only ever mean these exact bytes, so it gets
    // the font rule instead: cached for a year, never revalidated, and served by
    // Cloudflare's edge without waking a function at all. The revalidation it replaces
    // was one trip to the function per script — thirty-odd on the trip page — and on a
    // cold instance each of those waited for the database (api/index.js). A stamp from
    // another deploy (an old page still open) keeps no-cache, so it can't pin stale bytes.
    if (/\.(css|js)$/i.test(filePath)) {
      res.setHeader('Cache-Control', res.req && res.req.query && res.req.query.v === ASSET_VERSION
        ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    // The opposite rule for the fonts, and for the same reason the stylesheet needs
    // no-cache: what is in a font file never changes. A face is addressed by the
    // subset it carries (public/fonts/README.md), so replacing one means a new
    // filename, not new bytes under the old one — which is exactly the promise
    // `immutable` makes. Without this they inherit express.static's max-age=0 and
    // cost a revalidation round trip on every single page load, in front of text.
    else if (/\.woff2$/i.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    // public/img is the same bargain: everything in it is written by a tool
    // (tools/fetch-hero.js), addressed by what it contains, and replaced by adding a
    // new filename rather than new bytes under an old one. The hero photo is the
    // home page's LCP element, so this is the one directory where a revalidation
    // round trip would be felt directly.
    else if (filePath.startsWith(IMG_DIR)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  },
}));

// Routers mount at the root and keep their full paths internally, so every route
// reads exactly as it did when this was one file. This mount order reproduces the
// original registration order — keep it that way. The ordering that actually bites
// is inside routes/trips.js, where /api/trips/suggested, /search and /code/:code
// must stay ahead of /api/trips/:id or the bare :id param swallows them.
app.use(require('./lib/public-trips').watch); // the public pages' copy follows a change to a published trip
app.use(require('./routes/reports').galleryGuard); // a published trip is read again after each change
app.use(require('./routes/auth'));
app.use(require('./routes/trips'));
app.use(require('./routes/own-link'));
app.use(require('./routes/trip-files'));
app.use(require('./routes/guide-trips'));
app.use(require('./routes/admin'));
app.use(require('./routes/reports'));
app.use(require('./routes/ai'));
app.use(require('./routes/plan'));
app.use(require('./routes/ai-import'));
app.use(require('./routes/connectors'));
app.use(require('./routes/moments'));
app.use(require('./routes/day-photos'));
app.use(require('./routes/day-recs'));
app.use(require('./routes/checklist'));
app.use(require('./routes/hotels'));
app.use(require('./routes/towns'));
app.use(require('./routes/flights'));
app.use(require('./routes/places'));
app.use(require('./routes/nearby'));
app.use(require('./routes/hours'));
app.use(require('./routes/weather-watch'));
app.use(require('./routes/photos'));
app.use(require('./routes/swipe'));
app.use(require('./routes/push'));
app.use(require('./routes/analytics'));
app.use(require('./routes/health'));
app.use(require('./routes/seo'));
app.use(require('./routes/tools'));
app.use(require('./routes/cron'));
app.use(require('./routes/outbox'));
app.use(require('./routes/pages'));

// Last: an address nothing above answered. The API keeps answering in JSON; a page gets a
// Hebrew 404 page (lib/not-found.js) instead of Express's "Cannot GET".
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'לא נמצא' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(404).end();
  const { stampAssets } = require('./lib/asset-version');
  res.status(404).set('Cache-Control', 'no-store').type('html').send(stampAssets(require('./lib/not-found').renderNotFound()));
});

// Boot order after a database rotation (tools/db-rotation-runbook.md): first re-discover
// the live instance (DATABASE_URL may still name the deleted one), then bring the schema
// up. Nothing here is allowed to reject: a database that is down must not stop the app
// from answering — /api/health reports the truth and db-bootstrap keeps retrying.
//
// Started on first need, not when this module loads. On Vercel every cold instance loads
// this file, and most of what a cold instance is woken for never touches the database: a
// crawler on /, a script, an uptime check on /api/health. Starting the boot eagerly made
// each of those open a connection — and the free Neon database bills compute for every
// five minutes it is kept awake after a connection. On 2026-11-14 it had spent 80 of its
// 100 monthly CU-hours by the 14th: awake around the clock. api/index.js now calls boot()
// only for a request that needs the database, so a visit that doesn't, doesn't wake it.
const { ensureDatabase } = require('./lib/db');
let booting = null;
function boot() {
  if (!booting) {
    const { alreadyStamped, ensureSchema } = require('./lib/db-bootstrap');
    // the usual cold start ends at the first line: one read that says the database is
    // there and already has this schema
    booting = alreadyStamped().then((ok) => ok || ensureDatabase()
      .catch((err) => console.error(`db: could not resolve an instance at boot (${err.message}) — bootstrap will keep retrying`))
      .then(() => ensureSchema()))
      .catch((err) => console.error(`db-bootstrap: could not bring the schema up (${err.message})`));
  }
  return booting;
}

// The jobs that need a clock. Every one of them is a timer in this process, which is a
// bargain that only holds on a host that keeps the process alive between requests.
function startBackgroundJobs() {
  // trip reminder pushes (countdowns + morning briefs) — in-process, no-op without VAPID keys
  require('./lib/reminders').start();
  // in-app monthly escrow backup — no-op unless DB_BACKUP_KEY + ESCROW_GITHUB_TOKEN are set
  require('./lib/rotation-backup').start();
  // Cloudflare's published edge ranges, refreshed daily — see lib/client-ip.js
  require('./lib/client-ip').start();
  // drop paid-API answers older than the 30 days Google's terms allow us to keep them
  require('./lib/api-budget').sweep();
  // the opening-hours probe and audit, run from the host that actually has to reach the
  // sources — a free web service has no shell to run tools/ from. No-op unless BOOT_PROBE
  // is set; see lib/boot-probe.js.
  require('./lib/boot-probe').start();
  // one-off: fill osm_type/osm_id on stops verified before migration 25 existed. No-op
  // unless BACKFILL_OSM is set; Photon only, and reversible in one UPDATE.
  require('./lib/osm-backfill').start();
}

// Two hosts, two shapes, one app.
//
// Run directly — `node server.js`, locally or on any always-on host — and this is a
// server: it starts the timers above and listens on a port. Required as a module it is
// just the app, which is how Vercel takes it (api/index.js is the one function every
// request is routed into). A function instance is frozen between requests and there may
// be several of them, so a setInterval there would fire late, never, or twice over in
// parallel; on that host the schedule arrives from outside instead, as the daily call to
// /api/cron/tick in vercel.json. The Cloudflare range refresh is the one job with no
// replacement there, and needs none: lib/client-ip.js ships the published list baked in
// and only loses the freshest edge ranges, which costs coarser rate-limit buckets for
// those edges and never a hole.
if (require.main === module) {
  startBackgroundJobs();
  boot().then(() => {
    app.listen(PORT, () => console.log(`TRIP MAKER running on http://localhost:${PORT}`));
  });
}

module.exports = { app, boot };
