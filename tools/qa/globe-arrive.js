#!/usr/bin/env node
// How soon the /plan globe is there — the real one, with its imagery — the way people
// arrive at it on a phone (Ofir, Dec 15: "שהגלובוס יטען ברוב הפעמים מיד כשאתה נכנס ליצירת
// טיול ... שלא יהיה את המורפיזם הזה ... בין שני הגלובוסים"). Three arrivals, each in a
// fresh context with the service worker on:
//   - cold:  /plan typed straight in, nothing cached;
//   - home:  the home page first, left open for a few seconds, then on to /plan;
//   - again: after that, home once more and /plan a second time.
// Per arrival, ms from that page's navigation start (recorded in the page):
//   poster  the stand-in picture is on screen;  live  the live map is on screen;
//   sat     the imagery is told to show;        satDone  every imagery tile in view is drawn;
//   lib     how long the map library took to come (0-ish = from a cache).
// `looks` counts how many different globes stood on screen before the finished one:
// 1 = it was the finished globe from its first frame.
// Run 1 of each arrival is filmed every 150 ms for the first 5 s.
//
// Run:  node tools/qa/globe-arrive.js --out globe-out [--engine chromium|webkit] [--runs 3]
const fs = require('fs');
const path = require('path');
const pw = require('playwright');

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

// in every page before its own scripts: note the moments, in this page's own clock
function probe() {
  try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* none */ }
  if (!/^\/plan\/?$/.test(location.pathname)) return;
  const a = (window.__arr = { poster: null, live: null, sat: null, satDone: null, libAt: null });
  const now = () => Math.round(performance.now());
  const watch = setInterval(() => {
    const p = document.querySelector('.mg-poster');
    if (a.poster == null && p && p.classList.contains('is-in')) a.poster = now();
    const g = document.querySelector('.mg-globe');
    if (a.live == null && g && g.classList.contains('is-ready')) a.live = now();
    if (a.libAt == null && window.maplibregl) {
      a.libAt = now();
      const P = window.maplibregl.Map.prototype;
      const sp = P.setPaintProperty;
      P.setPaintProperty = function (layer, prop, v, ...r) {
        window.__qaMap = this;
        if (layer === 'sat' && prop === 'raster-opacity' && v > 0.5 && a.sat == null) a.sat = now();
        return sp.call(this, layer, prop, v, ...r);
      };
      const al = P.addLayer;
      P.addLayer = function (l, ...r) {
        window.__qaMap = this;
        // a layer added already showing counts as shown from the start
        if (l && l.id === 'sat' && (l.paint || {})['raster-opacity'] > 0.5 && a.sat == null) a.sat = now();
        return al.call(this, l, ...r);
      };
    }
    const m = window.__qaMap;
    try { if (a.satDone == null && m && m.getSource('sat') && m.isSourceLoaded('sat') && a.sat != null) a.satDone = now(); } catch { /* not yet */ }
    if (a.satDone != null && a.live != null) clearInterval(watch);
  }, 16);
  setTimeout(() => clearInterval(watch), 20000);
}

async function throttle(page) {
  if (ENGINE !== 'chromium') return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
}

// one arrival at /plan: wait for the finished globe, film it if asked
async function arrive(page, how, film, dir) {
  const frames = [];
  const go = how === 'typed'
    ? page.goto(`${BASE}/plan`, { waitUntil: 'commit', timeout: 60000 })
    : page.evaluate(() => { location.assign('/plan'); }).catch(() => {}).then(() => page.waitForURL(/\/plan/, { waitUntil: 'commit', timeout: 60000 }));
  await go;
  const t0 = Date.now();
  if (film) fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  while (Date.now() - t0 < 12000) {
    const a = await page.evaluate(() => window.__arr || null).catch(() => null);
    if (film && Date.now() - t0 < 5000 && Date.now() - t0 >= n * 150) {
      const file = path.join(dir, `${String(n).padStart(2, '0')}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 70, scale: 'css', clip: { x: 0, y: 0, width: 390, height: 420 } }).catch(() => {});
      frames.push(path.relative(OUT, file));
      n++;
      continue;
    }
    if (a && a.satDone != null && a.live != null && (!film || Date.now() - t0 >= 5000)) break;
    await sleep(60);
  }
  const a = (await page.evaluate(() => window.__arr || null).catch(() => null)) || {};
  const lib = await page.evaluate(() => {
    const e = performance.getEntriesByType('resource').find((r) => r.name.includes('/maplibre-gl.js'));
    return e ? { ms: Math.round(e.duration), size: e.transferSize } : null;
  }).catch(() => null);
  // which globes stood on screen before the finished one: the poster, the live map
  // before its imagery, the finished one
  const looks = (a.poster != null ? 1 : 0) + (a.live != null && (a.sat == null || a.sat > a.live + 100) ? 1 : 0) + 1;
  return { ...a, lib, looks, frames };
}

async function once(browser, i) {
  const ctx = await browser.newContext({ ...PHONE });
  await ctx.addInitScript(probe);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
  await throttle(page);
  const film = i === 1;
  const out = { run: i };
  // a fresh phone typing /plan
  out.cold = await arrive(page, 'typed', film, path.join(OUT, `run${i}`, 'cold'));
  await ctx.close();

  const ctx2 = await browser.newContext({ ...PHONE });
  await ctx2.addInitScript(probe);
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
  await throttle(p2);
  await p2.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
  await sleep(6000); // the home page is read for a few seconds
  out.home = await arrive(p2, 'link', film, path.join(OUT, `run${i}`, 'home'));
  await p2.goto(`${BASE}/`, { waitUntil: 'load', timeout: 60000 });
  await sleep(2500);
  out.again = await arrive(p2, 'link', film, path.join(OUT, `run${i}`, 'again'));
  await ctx2.close();
  out.errors = errors;
  return out;
}

(async () => {
  const browser = await pw[ENGINE].launch(LAUNCH);
  const runs = [];
  for (let i = 1; i <= RUNS; i++) {
    const r = await once(browser, i);
    runs.push(r);
    for (const k of ['cold', 'home', 'again']) {
      const a = r[k];
      console.log(`${ENGINE} run ${i} ${k}: poster ${a.poster} · live ${a.live} · sat ${a.sat} · satDone ${a.satDone} · looks ${a.looks} · lib ${a.lib ? `${a.lib.ms}ms/${a.lib.size}B` : '-'}`);
    }
  }
  await browser.close();
  const med = (f) => {
    const v = runs.map(f).filter((x) => x != null).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : null;
  };
  const median = {};
  for (const k of ['cold', 'home', 'again']) {
    median[k] = {};
    for (const m of ['poster', 'live', 'sat', 'satDone', 'looks']) median[k][m] = med((r) => r[k][m]);
  }
  fs.writeFileSync(path.join(OUT, 'arrive.json'), JSON.stringify({ engine: ENGINE, base: BASE, at: new Date().toISOString(), median, runs }, null, 2));
  console.log(`${ENGINE} median: ${JSON.stringify(median)}`);
  const errs = runs.flatMap((r) => r.errors);
  if (errs.length) console.log('page errors:', errs);
})().catch((e) => { console.error(e); process.exit(1); });
