#!/usr/bin/env node
// Screenshots of every main screen, phone and desktop, taken the same way every time —
// so two versions of the site can be laid side by side and differ only where the code did.
//
// Why: the front end is moving to components (React), one page at a time, and the rule for
// each move is "nobody can tell". That rule needs a witness that looks at every screen,
// not a person who remembers how /plan looked yesterday. The workflow
// (.github/workflows/visual.yml) runs this twice on one machine — once over main, once
// over the branch — and compare.js says which screens moved and by how many pixels.
//
// What makes two runs comparable:
//   - each version boots its own server on its own fresh database, with the same seed
//     (db/setup.js's curated trips + fixture.js on top: fixed owner, dates, share codes);
//   - the server cannot reach the internet (offline.js) and neither can the page: every
//     request that isn't to the server under test is aborted, so no weather, photo or
//     map tile can arrive for one run and not the other;
//   - the browser's clock is frozen at one moment and only moves when this script moves
//     it, Math.random is seeded, animations are stopped, and every <canvas> (the globe,
//     the maps — WebGL, which never draws the same pixel twice) is masked out.
//
// Run (needs a Postgres the script can create databases on, and `npm ci` here once):
//   node tools/visual/shoot.js --root <app dir> --out <dir> --db postgres://u:p@localhost/vis_x
//   node tools/visual/shoot.js ... --only plan       only scenes whose name contains "plan"
// Then: node tools/visual/compare.js <base dir> <head dir> <diff dir>
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { seed, OWN_TRIP, PUBLIC_TRIP } = require('./fixture');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const ROOT = path.resolve(opt('root', path.join(__dirname, '..', '..')));
const OUT = path.resolve(opt('out', path.join(__dirname, 'out')));
const DB = opt('db', process.env.DATABASE_URL);
const PORT = +opt('port', 3901);
const ONLY = opt('only', '');
const BASE = `http://localhost:${PORT}`;
if (!DB) { console.error('need --db or DATABASE_URL'); process.exit(2); }

// the moment the browser lives in: a month before the owner's trip to Rome
const NOW = new Date('2027-02-08T09:30:00+02:00');

const VIEWPORTS = {
  phone: {
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
};

// ---- the scenes ----------------------------------------------------------------------
// A scene is a page, who looks at it, and optionally what they do first. A step that
// cannot be done (the button moved, the panel is hidden) is written into the manifest and
// the screenshot is still taken: the same failure on both sides is no difference, and a
// failure on one side only is exactly what the comparison is for.
const trip = (code, hash = '') => `/trip/${code}${hash}`;
const SCENES = [
  { name: 'home', path: '/' },
  { name: 'plan-1-destinations', path: '/plan' },
  { name: 'plan-1-typing', path: '/plan', steps: [typeDest] },
  // picking a destination hands over to the chat with צפי (no AI here: offline)
  { name: 'plan-2-picked', path: '/plan', steps: [typeDest, pickDest] },
  { name: 'plan-signed-in', path: '/plan', auth: true },
  { name: 'my-trips', path: '/my', auth: true },
  { name: 'trip-owner', path: trip(OWN_TRIP), auth: true },
  { name: 'trip-owner-friends', path: trip(OWN_TRIP, '#friends'), auth: true },
  { name: 'trip-owner-transport', path: trip(OWN_TRIP, '#transport'), auth: true },
  { name: 'trip-owner-hotels', path: trip(OWN_TRIP, '#hotels'), auth: true },
  { name: 'trip-owner-checklist', path: trip(OWN_TRIP, '#checklist'), auth: true },
  { name: 'trip-owner-map', path: trip(OWN_TRIP, '#map'), auth: true },
  { name: 'trip-owner-budget', path: trip(OWN_TRIP, '#budget'), auth: true },
  { name: 'trip-owner-recs', path: trip(OWN_TRIP, '#recs'), auth: true },
  { name: 'trip-owner-chat', path: trip(OWN_TRIP, '#plan'), auth: true },
  { name: 'trip-owner-docs', path: trip(OWN_TRIP, '#docs'), auth: true },
  { name: 'trip-owner-moments', path: trip(OWN_TRIP, '#moments'), auth: true },
  { name: 'trip-owner-nearby', path: trip(OWN_TRIP, '#nearby'), auth: true },
  { name: 'trip-visitor', path: trip(PUBLIC_TRIP) },
  { name: 'trip-visitor-signed-in', path: trip(PUBLIC_TRIP), auth: true },
  { name: 'destinations', path: '/destinations' },
  { name: 'destination-rome', path: '/destinations/rome' },
  { name: 'destination-barcelona', path: '/destinations/barcelona' },
  { name: 'itineraries', path: '/itineraries' },
  { name: 'where-to-fly', path: '/where-to-fly' },
  { name: 'holidays', path: '/holidays/pesach' },
  { name: 'audience-friends', path: '/friends' },
  { name: 'about', path: '/about' },
  { name: 'en-home', path: '/en' },
  { name: 'not-found', path: '/no-such-page' },
];

async function typeDest(page) {
  await page.locator('#f-dest-search').fill('רומא', { timeout: 4000 });
  await settle(page, 2);
}
async function pickDest(page) {
  await page.locator('#dest-suggestions > *').first().click({ timeout: 4000 });
  await settle(page, 2);
}
async function click(page, sel) {
  await page.locator(sel).first().click({ timeout: 4000 });
  await settle(page, 2);
}

// ---- the server under test -----------------------------------------------------------

async function startServer() {
  const env = {
    ...process.env,
    DATABASE_URL: DB, PORT: String(PORT), NODE_ENV: 'development',
    // nothing that would make the app reach out or behave per-host
    JWT_SECRET: '', VERCEL: '', RENDER: '', VERCEL_GIT_COMMIT_SHA: '', RENDER_GIT_COMMIT: '',
    POSTHOG_KEY: '', OPENAI_API_KEY: '', VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '',
    GOOGLE_MAPS_API_KEY: '', GOOGLE_PLACES_API_KEY: '', DB_BACKUP_KEY: '', IMPORT_FROM_DATABASE_URL: '',
  };
  for (const k of Object.keys(env)) if (env[k] === '') delete env[k];
  const proc = spawn(process.execPath, ['-r', path.join(__dirname, 'offline.js'), 'server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  proc.stdout.on('data', (d) => { log += d; });
  proc.stderr.on('data', (d) => { log += d; });
  const t0 = Date.now();
  while (Date.now() - t0 < 90_000) {
    if (proc.exitCode !== null) throw new Error(`server exited:\n${log.slice(-3000)}`);
    try { if ((await fetch(`${BASE}/api/health`)).ok) return { proc, log: () => log }; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  proc.kill();
  throw new Error(`server did not answer in 90s:\n${log.slice(-3000)}`);
}

// ---- the page ------------------------------------------------------------------------

// Real time for the network, fake time for the page: wait until the requests stop, then
// let the page's own timers (debounces, "build in 3 seconds", fades) run as if time had
// passed — a few rounds, since a timer that fires often starts another request.
async function settle(page, rounds = 4) {
  for (let i = 0; i < rounds; i++) {
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    await page.clock.runFor(1500).catch(() => {});
  }
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
}

const FREEZE_CSS = `
  *, *::before, *::after { caret-color: transparent !important; }
  ::-webkit-scrollbar { display: none !important; }
`;

// Math.random with a fixed seed (mulberry32), installed before any page script runs:
// shuffled tips, a random greeting and a random photo order all come out the same twice.
const SEED_RANDOM = `(() => { let a = 20270208; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;

async function shootScene(browser, scene, vpName, auth) {
  const ctx = await browser.newContext({
    ...VIEWPORTS[vpName], locale: 'he-IL', timezoneId: 'Asia/Jerusalem',
    serviceWorkers: 'block', reducedMotion: 'reduce', colorScheme: 'dark',
  });
  // only the server under test; a tile, a photo or an analytics beacon from outside
  // would arrive (or not) differently for each of the two runs
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
    return route.abort('internetdisconnected');
  });
  await ctx.addInitScript(SEED_RANDOM);
  // the day view centres its active day chip with scrollIntoView, which on a desktop also
  // pulls the window down ~150px, at a moment that varies from load to load (and again when
  // a full-page shot resizes the window). In the check the chip still centres in its strip,
  // but the window stays where it was, so both versions are shot from the same place.
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_ai_ok', '1'); } catch { /* a sandboxed frame */ } });
  await ctx.addInitScript(() => {
    const orig = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (...a) {
      const x = window.scrollX, y = window.scrollY;
      orig.apply(this, a);
      if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
    };
  });
  if (scene.auth) {
    await ctx.addInitScript(([token, user]) => {
      // also runs in sandboxed frames, where localStorage throws
      try {
        localStorage.setItem('tripmaker_token', token);
        localStorage.setItem('tripmaker_user', JSON.stringify(user));
      } catch { /* not the page itself */ }
    }, [auth.token, auth.user]);
  }
  const page = await ctx.newPage();
  await page.clock.install({ time: NOW });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 300)));
  const stepsFailed = [];
  try {
    await page.goto(BASE + scene.path, { waitUntil: 'load', timeout: 30_000 });
    await page.addStyleTag({ content: FREEZE_CSS }).catch(() => {});
    await settle(page);
    for (const [i, step] of (scene.steps || []).entries()) {
      try { await step(page); } catch (e) { stepsFailed.push(`step ${i + 1}: ${String(e.message).split('\n')[0]}`); }
    }
    await settle(page, 2);
    const file = path.join(OUT, vpName, `${scene.name}.png`);
    // the same picture twice in a row, or it is still moving (a late image, a reflow):
    // a frame caught half-way would read as a difference that isn't one
    const shot = async () => (await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })).catch(() => {}), page.screenshot({
      fullPage: true, animations: 'disabled', caret: 'hide',
      mask: [page.locator('canvas'), page.locator('video')], maskColor: '#ff00ff',
      timeout: 60_000,
    }));
    // the trip page scrolls itself on a desktop a moment after it opens (a timer, then a
    // smooth scroll), and not at the same moment on every load: let the clock run past
    // all of that, then take the page from its top, and again until two pictures agree
    await page.clock.runFor(10_000).catch(() => {});
    await page.waitForTimeout(1500);
    const scrolledTo = await page.evaluate(() => Math.round(scrollY)).catch(() => null);
    let png = await shot();
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(700);
      const again = await shot();
      if (again.equals(png)) break;
      png = again;
    }
    fs.writeFileSync(file, png);
    // where the page stood when it was shot: a difference in these explains a picture
    // that moved without the code changing it
    const at = await page.evaluate(() => ({ scrollY: Math.round(scrollY), height: document.documentElement.scrollHeight })).catch(() => null);
    return { scene: scene.name, viewport: vpName, file: path.relative(OUT, file), stepsFailed, errors, at: { ...at, scrolledTo } };
  } catch (e) {
    return { scene: scene.name, viewport: vpName, failed: String(e.message).split('\n')[0], stepsFailed, errors };
  } finally {
    await ctx.close();
  }
}

(async () => {
  fs.mkdirSync(path.join(OUT, 'phone'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'desktop'), { recursive: true });
  const server = await startServer();
  let auth;
  try {
    auth = await seed(ROOT, DB);
    const browser = await chromium.launch();
    const results = [];
    for (const scene of SCENES.filter((s) => !ONLY || s.name.includes(ONLY))) {
      for (const vp of Object.keys(VIEWPORTS)) {
        const r = await shootScene(browser, scene, vp, auth);
        results.push(r);
        console.log(`${r.failed ? '✗' : '✓'} ${vp.padEnd(7)} ${scene.name}${r.failed ? ' — ' + r.failed : ''}${r.stepsFailed.length ? ` (${r.stepsFailed.length} step(s) not done)` : ''}${r.errors.length ? ` [${r.errors.length} page error(s)]` : ''}`);
      }
    }
    await browser.close();
    fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ root: ROOT, now: NOW.toISOString(), results }, null, 2));
  } finally {
    server.proc.kill();
    fs.writeFileSync(path.join(OUT, 'server.log'), server.log());
  }
})().catch((e) => { console.error(e); process.exit(1); });
