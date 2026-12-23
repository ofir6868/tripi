#!/usr/bin/env node
// The /plan globe at the moment a destination is picked, on a phone: the page rises to
// the globe, the camera flies in on the destination, and the page goes back down to the
// chat. (Ofir, Dec 15: "ברגע שבוחרים יעד השכבה באיכות נטענת לאט ואז יש כזה גליץ מעבר
// שכבה ומיד חזרה למטה" — the sharp imagery comes late, switches in, and the page leaves.)
//
// Per run, a fresh context on a phone's network: /plan, the globe up, then Rome is picked
// (PlanWizard.add, as a tap on its suggestion does) and every 100 ms the page is read:
//   - settled: ms from the pick until the camera has stopped, every tile of the view is in
//              and the imagery is on (the sharp view, finished);
//   - back:    ms from the pick until the page started back down to the chat;
//   - seen:    back − settled — how long the finished view was on screen before the page
//              left (negative: it left before the view was finished);
//   - imagery: when the imagery's opacity was switched on, relative to the pick, and
//              whether the camera was still flying then (a switch mid-flight);
//   - tiles:   imagery tiles answered after the pick, and how many after the camera stopped.
// One run per engine is filmed: the globe's window every 300 ms for 9 s after the pick.
//
// Run:  node tools/qa/globe-pick.js --out globe-out [--engine chromium|webkit] [--runs 3]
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

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const PHONE = {
  viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, isMobile: ENGINE === 'chromium', hasTouch: true,
  userAgent: IPHONE_UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark',
};
const LAUNCH = ENGINE === 'chromium'
  ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }
  : {};
const ROME = { name: 'רומא', country: 'איטליה', lat: 41.9028, lon: 12.4964, cc: 'IT' };

function probe() {
  try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* none */ }
  const g = (window.__pickQA = { sat: [] });
  const t = setInterval(() => {
    const L = window.maplibregl;
    if (!L || L.__pick) return;
    L.__pick = true;
    const P = L.Map.prototype;
    for (const name of ['easeTo', 'flyTo', 'jumpTo']) {
      const f = P[name];
      P[name] = function (...a) { window.__qaMap = this; return f.apply(this, a); };
    }
    const sp = P.setPaintProperty;
    P.setPaintProperty = function (layer, prop, v, ...rest) {
      if (layer === 'sat' && prop === 'raster-opacity') g.sat.push({ at: Math.round(performance.now()), v, moving: this.isMoving() });
      return sp.call(this, layer, prop, v, ...rest);
    };
    clearInterval(t);
  }, 5);
  g.asked = []; g.sent = [];
  // which imagery tiles the map asked for: its protocol handler is wrapped the moment the
  // library lands on window (the page registers it in the same tick)
  let lib;
  Object.defineProperty(window, 'maplibregl', {
    configurable: true,
    get() { return lib; },
    set(v) {
      lib = v;
      const ap = v && v.addProtocol;
      if (ap && !v.__askWrap) {
        v.__askWrap = true;
        v.addProtocol = function (name, fn) {
          return ap.call(this, name, (params, abort) => { g.asked.push([Math.round(performance.now()), params.url.split('://')[1]]); return fn(params, abort); });
        };
      }
    },
  });
  const f = window.fetch;
  window.fetch = function (u, init) {
    const url = String(u && u.url ? u.url : u);
    const m = url.match(/arcgisonline.*\/tile\/(\d+)\/(\d+)\/(\d+)/);
    if (m) g.sent.push([Math.round(performance.now()), `${m[1]}/${m[2]}/${m[3]}`, init && init.priority === 'high' ? 1 : 0]);
    return f.apply(this, arguments);
  };
  g.fine = matchMedia('(pointer: fine)').matches;
}

function read() {
  const m = window.__qaMap;
  const out = { t: Math.round(performance.now()), y: Math.round(window.scrollY) };
  if (m) {
    out.moving = m.isMoving();
    // the picture's own sources: the route's line reloads all the time as the plane flies
    out.loaded = ['sat', 'dem'].every((id) => !m.getSource(id) || m.isSourceLoaded(id));
    out.zoom = +m.getZoom().toFixed(2);
    const L = m.getLayer && m.getLayer('sat');
    out.satOp = L ? m.getPaintProperty('sat', 'raster-opacity') : null;
    out.padTop = Math.round(m.getPadding().top);
  }
  return out;
}

async function throttle(page) {
  if (ENGINE !== 'chromium') return;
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
  const tiles = [];
  page.on('requestfinished', (r) => { if (/arcgisonline/.test(r.url())) tiles.push(Date.now()); });
  await page.goto(`${BASE}/plan`, { waitUntil: 'commit', timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('.mg-globe.is-ready') && window.__qaMap, null, { timeout: 40000 });
  await sleep(5000); // the globe's moment, the glide down to the chat, the imagery's first tiles
  const dir = path.join(OUT, `pick${i}`);
  if (film) fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  const p0 = await page.evaluate((d) => { window.PlanWizard.add(d); return Math.round(performance.now()); }, ROME);
  const samples = [];
  let nextShot = 0; let n = 0;
  while (Date.now() - t0 < 10000) {
    const s = await page.evaluate(read).catch(() => null);
    if (s) samples.push({ ...s, t: s.t - p0 });
    if (film && Date.now() - t0 >= nextShot) {
      nextShot += 300;
      await page.screenshot({ path: path.join(dir, `${String(n++).padStart(2, '0')}-${Date.now() - t0}ms.jpg`), type: 'jpeg', quality: 70, scale: 'css', clip: { x: 0, y: 0, width: 390, height: 330 } }).catch(() => {});
    }
    await sleep(100);
  }
  const g = await page.evaluate(() => window.__pickQA);
  const stoppedAt = (samples.find((s, k) => k > 3 && s.moving === false && samples.slice(0, k).some((x) => x.moving)) || {}).t ?? null;
  const settled = (samples.find((s) => s.t > 300 && s.moving === false && s.loaded && (s.satOp == null || s.satOp >= 0.9) && stoppedAt != null && s.t >= stoppedAt) || {}).t ?? null;
  const topAt = (samples.find((s) => s.y <= 40) || {}).t ?? null;
  const back = topAt == null ? null : (samples.find((s) => s.t > topAt && s.y > 40) || {}).t ?? null;
  const satOn = (g.sat || []).map((x) => ({ at: x.at - p0, v: x.v, moving: x.moving })).filter((x) => x.at > -6000);
  const tilesAfter = tiles.filter((t) => t >= t0).map((t) => t - t0);
  const r = {
    run: i, settled, back, seen: settled != null && back != null ? back - settled : null, stoppedAt,
    imagery: satOn, tiles: tilesAfter.length, tilesAfterStop: stoppedAt == null ? null : tilesAfter.filter((t) => t > stoppedAt).length,
    lastTile: tilesAfter.length ? tilesAfter[tilesAfter.length - 1] : null, errors,
    // the camera's zoom, the page's scroll and the globe's window top, every ~100 ms
    fine: g.fine,
    p0,
    sentAll: (g.sent || []).length,
    askedAll: (g.asked || []).length,
    sentHead: (g.sent || []).slice(0, 8),
    // after the pick: tiles sent for ahead, tiles the map asked for, and how many of those
    // it had to wait for (not sent for ahead), by tile level
    sentAhead: (g.sent || []).filter((x) => x[0] >= p0 - 300 && x[2]).map((x) => `${x[0] - p0}:${x[1]}`),
    asked: (g.asked || []).filter((x) => x[0] >= p0).map((x) => `${x[0] - p0}:${x[1]}`),
    askedNotAhead: (() => {
      const ahead = new Set((g.sent || []).filter((x) => x[2]).map((x) => x[1]));
      const by = {};
      (g.asked || []).filter((x) => x[0] >= p0 && !ahead.has(x[1])).forEach((x) => { const z = x[1].split('/')[0]; by[z] = (by[z] || 0) + 1; });
      return by;
    })(),
    trace: samples.map((s) => [s.t, s.zoom, s.y, s.padTop, s.moving ? 1 : 0, s.loaded ? 1 : 0]),
  };
  console.log(`${ENGINE} pick ${i}: settled ${settled} · back ${back} · seen ${r.seen} · camera stopped ${stoppedAt} · imagery ${JSON.stringify(satOn)} · tiles ${r.tiles} (${r.tilesAfterStop} after stop, last ${r.lastTile})`);
  await ctx.close();
  return r;
}

(async () => {
  const browser = await pw[ENGINE].launch(LAUNCH);
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await once(browser, i, i === 1 || RUNS === 1));
  await browser.close();
  const med = (k) => { const v = runs.map((r) => r[k]).filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const file = path.join(OUT, 'pick.json');
  fs.writeFileSync(file, JSON.stringify({ engine: ENGINE, base: BASE, median: { settled: med('settled'), back: med('back'), seen: med('seen'), tilesAfterStop: med('tilesAfterStop') }, runs }, null, 2));
  console.log('median', JSON.stringify(JSON.parse(fs.readFileSync(file)).median));
})().catch((e) => { console.error(e); process.exit(1); });
