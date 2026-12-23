#!/usr/bin/env node
// The /plan globe on a phone: how soon it shows, whether it is ever out of shape, and
// whether it holds still while the page scrolls. (Ofir, Dec 15: "נטען לאט, מופיע בהתחלה
// קצת דחוס וקצת גליצי בירידה ועליה".)
//
// Per run, a fresh context (nothing cached, no service worker):
//   - shown:   ms from navigation until a globe stands on screen at ≥90% opacity — the
//              poster (if the page has one) or the live map, whichever is first;
//   - live:    ms until the live map itself is at ≥90% opacity;
//   - squash:  the worst mismatch between the canvas's drawing buffer and its box on
//              screen, and between the canvas box and its container (1.00 = in shape);
//   - scroll:  the page scrolled down and back up the way Safari does it — the toolbar
//              folds away on the way down (the viewport grows) and comes back on the way
//              up — counting what the globe did meanwhile: canvas resizes, camera moves
//              started (easeTo/flyTo/jumpTo with a zoom), and how far its box moved.
// One run per engine is filmed: frames of the first seconds and of the scroll.
//
// Run:  node tools/qa/globe.js --out globe-out [--engine chromium|webkit] [--runs 3]
//                             [--base https://tripmaker.co.il]
const fs = require('fs');
const path = require('path');
const pw = require('playwright');
const localAssets = require('./local-assets');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'globe-out'));
const ENGINE = opt('engine', 'chromium');
const RUNS = Math.max(1, +opt('runs', '3'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

// Safari on a 6.1" iPhone: the page's box with the toolbars out, and with them folded away
const BARS = { width: 390, height: 664 };
const FOLDED = { width: 390, height: 750 };
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const PHONE = {
  viewport: BARS, deviceScaleFactor: 3, isMobile: ENGINE === 'chromium', hasTouch: true,
  userAgent: IPHONE_UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark',
};
const LAUNCH = ENGINE === 'chromium'
  ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }
  : {};

// in the page before its own scripts: count what the map is asked to do
function probe() {
  const g = (window.__globeQA = { resizes: 0, moves: [], canvasSizes: [] });
  const wrap = () => {
    if (!window.maplibregl || window.maplibregl.__qa) return !!(window.maplibregl && window.maplibregl.__qa);
    window.maplibregl.__qa = true;
    const P = window.maplibregl.Map.prototype;
    for (const name of ['easeTo', 'flyTo']) {
      const f = P[name];
      P[name] = function (o, ...rest) { g.moves.push({ at: Math.round(performance.now()), name, zoom: o && o.zoom != null ? +o.zoom.toFixed(2) : null }); return f.call(this, o, ...rest); };
    }
    const jt = P.jumpTo;
    P.jumpTo = function (o, ...rest) { if (o && o.zoom != null) g.moves.push({ at: Math.round(performance.now()), name: 'jumpTo', zoom: +o.zoom.toFixed(2) }); return jt.call(this, o, ...rest); };
    const rs = P.resize;
    P.resize = function (...a) { g.resizes++; return rs.apply(this, a); };
    return true;
  };
  const t = setInterval(() => { if (wrap()) clearInterval(t); }, 5);
  setTimeout(() => clearInterval(t), 30000);
  try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* none */ }
}

// what the page shows right now
function look() {
  const el = document.querySelector('.mg-globe');
  const cv = el && el.querySelector('canvas');
  const poster = document.querySelector('.mg-poster');
  const op = (e) => (e ? +getComputedStyle(e).opacity : 0);
  const out = { t: Math.round(performance.now()), y: Math.round(window.scrollY), vh: window.innerHeight };
  out.flat = !!document.querySelector('.mg-stage.is-flat');
  out.liveOp = el && el.classList.contains('is-ready') ? op(el) : 0;
  out.posterOp = poster && (poster.tagName !== 'IMG' || poster.complete) ? op(poster) : 0;
  if (cv) {
    const r = cv.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    out.canvas = { w: cv.width, h: cv.height, cssW: Math.round(r.width), cssH: Math.round(r.height) };
    out.box = { top: Math.round(box.top), h: Math.round(box.height) };
    out.squash = +(((cv.width / cv.height) / (r.width / r.height))).toFixed(3);
    out.fit = +((cv.clientHeight || 1) / (el.clientHeight || 1)).toFixed(3);
  }
  const g = window.__globeQA || {};
  out.resizes = g.resizes || 0;
  out.moves = (g.moves || []).length;
  return out;
}

async function throttle(page) {
  if (ENGINE !== 'chromium') return;
  // the network of a phone on 4G; the CPU is left alone — the runner draws WebGL in
  // software, and slowing that down would time the runner, not the page
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
}

async function once(browser, i, film) {
  const ctx = await browser.newContext({ ...PHONE, serviceWorkers: 'block' });
  await localAssets.install(ctx, BASE);
  await ctx.addInitScript(probe);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
  await throttle(page);
  const dir = path.join(OUT, `run${i}`);
  if (film) fs.mkdirSync(dir, { recursive: true });
  const frames = [];
  const shot = async (tag) => {
    if (!film) return;
    const file = path.join(dir, `${String(frames.length).padStart(2, '0')}-${tag}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 72, scale: 'css' }).catch(() => {});
    frames.push({ tag, file: path.relative(OUT, file), look: await page.evaluate(look).catch(() => null) });
  };
  const samples = [];
  await page.goto(`${BASE}/plan`, { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now();
  let shown = null; let live = null; let worst = 1; let worstFit = 1;
  const filmAt = film ? [400, 800, 1200, 1600, 2000, 2500, 3000, 3500, 4000, 5000, 6500, 8000] : [];
  while (Date.now() - t0 < 14000) {
    const s = await page.evaluate(look).catch(() => null);
    if (s) {
      samples.push(s);
      if (shown == null && (s.liveOp >= 0.9 || s.posterOp >= 0.9)) shown = s.t;
      if (live == null && s.liveOp >= 0.9) live = s.t;
      if (s.squash && Math.abs(s.squash - 1) > Math.abs(worst - 1)) worst = s.squash;
      if (s.fit && Math.abs(s.fit - 1) > Math.abs(worstFit - 1)) worstFit = s.fit;
      if (s.flat) break;
    }
    while (filmAt.length && Date.now() - t0 >= filmAt[0]) await shot(`load-${filmAt.shift()}ms`);
    if (live != null && !filmAt.length && Date.now() - t0 > live + 1500) break;
    await sleep(40);
  }
  // /plan glides down to Tzafi on its own ~1.8s after the globe shows: let it, then go home
  await sleep(2500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(1200);
  const before = await page.evaluate(look);
  await shot('scroll-0-top');
  // down: the first 60px with the toolbar out, then Safari folds it away mid-scroll
  const scroll = { resizesBefore: before.resizes, movesBefore: before.moves, boxTops: [] };
  for (let k = 1; k <= 14; k++) {
    await page.evaluate(() => window.scrollBy(0, 36));
    if (k === 2) await page.setViewportSize(FOLDED);
    await sleep(34);
    const s = await page.evaluate(look);
    if (s.box) scroll.boxTops.push(s.box.top);
    if (k === 3 || k === 8) await shot(`scroll-down-${k}`);
  }
  await sleep(900);
  await shot('scroll-down-end');
  for (let k = 1; k <= 14; k++) {
    await page.evaluate(() => window.scrollBy(0, -36));
    if (k === 12) await page.setViewportSize(BARS);
    await sleep(34);
    const s = await page.evaluate(look);
    if (s.box) scroll.boxTops.push(s.box.top);
    if (k === 6 || k === 13) await shot(`scroll-up-${k}`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(900);
  await shot('scroll-up-end');
  const after = await page.evaluate(look);
  scroll.resizes = after.resizes - scroll.resizesBefore;
  scroll.moves = after.moves - scroll.movesBefore;
  scroll.boxMoved = scroll.boxTops.length ? Math.max(...scroll.boxTops) - Math.min(...scroll.boxTops) : null;
  scroll.canvasBefore = before.canvas; scroll.canvasAfter = after.canvas;
  const moves = await page.evaluate(() => (window.__globeQA || {}).moves || []);
  await ctx.close();
  return { run: i, shown, live, squash: worst, fit: worstFit, flat: samples.some((s) => s.flat), scroll, moves, errors, frames };
}

(async () => {
  const browser = await pw[ENGINE].launch(LAUNCH);
  await once(browser, 0, false).catch(() => null); // warm-up, not counted
  const runs = [];
  for (let i = 1; i <= RUNS; i++) {
    const r = await once(browser, i, i === 1);
    runs.push(r);
    console.log(`${ENGINE} run ${i}: shown ${r.shown} ms · live ${r.live} ms · squash ${r.squash} · fit ${r.fit} · scroll: ${r.scroll.resizes} resizes, ${r.scroll.moves} camera moves, box moved ${r.scroll.boxMoved}px${r.errors.length ? ` · ${r.errors.length} errors` : ''}`);
  }
  await browser.close();
  const med = (f) => {
    const v = runs.map(f).filter((x) => x != null).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : null;
  };
  const summary = {
    engine: ENGINE, base: BASE, local: localAssets.on(), at: new Date().toISOString(),
    median: { shown: med((r) => r.shown), live: med((r) => r.live), scrollResizes: med((r) => r.scroll.resizes), scrollMoves: med((r) => r.scroll.moves) },
    runs,
  };
  fs.writeFileSync(path.join(OUT, 'globe.json'), JSON.stringify(summary, null, 2));
  console.log(`${ENGINE} median: ${JSON.stringify(summary.median)}`);
  if (runs.some((r) => r.errors.length)) console.log('page errors:', runs.flatMap((r) => r.errors));
})().catch((e) => { console.error(e); process.exit(1); });
