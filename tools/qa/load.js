#!/usr/bin/env node
// How long a trip link takes to show the trip, on a phone, the first time.
//
// The walk (walk.js) photographs the first seconds; this one times them. A friend who
// taps a shared link opens /trip/<code> with nothing cached — no service worker, no
// stamped scripts in the browser, no "brand seen" flag — so every run here is a fresh
// context. Ready = the loader is gone (or fading) and the hero carries the trip's name.
//
// Per run it also reads the page's own resource timings, so a slow run says where the
// time went: the HTML, the scripts (how many, when the last one landed), and the trip's
// data (when the page asked for it — which is when the page's code started — and when it
// came back).
//
// Chromium runs throttled like Lighthouse's phone (4× CPU, 150 ms, 1.6 Mb/s down) through
// CDP. WebKit has no throttling hook in Playwright, so its numbers are the runner's own
// speed — compare WebKit with WebKit, before with after.
//
// Run:  node tools/qa/load.js --out load-out [--engine chromium|webkit] [--runs 5]
//                            [--base https://tripmaker.co.il] [--trip 731502] [--film]
const fs = require('fs');
const localAssets = require('./local-assets');
const path = require('path');
const pw = require('playwright');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'load-out'));
const ENGINE = opt('engine', 'chromium');
const RUNS = Math.max(1, +opt('runs', '5'));
const TRIP = opt('trip', '731502'); // רומא בארבעה ימים, a curated public trip
const FILM = args.includes('--film');

const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const PHONE = {
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: ENGINE === 'chromium', hasTouch: true,
  userAgent: IPHONE_UA, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

// the page is ready when the loader has left (or started to) and the title is the trip's
const READY = () => {
  const l = document.getElementById('trip-loader');
  const gone = !l || l.classList.contains('done');
  const t = document.getElementById('trip-title');
  return gone && !!t && !t.querySelector('.skl') && t.textContent.trim().length > 0;
};

async function throttle(page) {
  if (ENGINE !== 'chromium') return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
}

async function once(browser, i, film) {
  const ctx = await browser.newContext({ ...PHONE, ...localAssets.contextOptions() });
  await localAssets.install(ctx, BASE); // LOCAL_ASSETS=1: this checkout's page and scripts (local-assets.js)
  // the site's own analytics opt-out, so these loads never count as visitors
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* none */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
  await throttle(page);
  const url = `${BASE}/trip/${TRIP}`;
  const shots = [];
  let stop = false;
  const filming = film ? (async () => {
    const t0 = Date.now();
    for (const at of [250, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 8000]) {
      const wait = at - (Date.now() - t0);
      if (wait > 0) await sleep(wait);
      if (stop) break;
      const file = path.join(OUT, `film-${String(at).padStart(5, '0')}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 70, scale: 'css' }).catch(() => {});
      shots.push({ at, file: path.basename(file) });
    }
  })() : null;
  await page.goto(url, { waitUntil: 'commit', timeout: 60000 });
  let ready = null;
  try {
    await page.waitForFunction(READY, null, { polling: 50, timeout: 30000 });
    ready = await page.evaluate(() => Math.round(performance.now()));
  } catch { /* not ready within 30 s: recorded as null */ }
  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const res = performance.getEntriesByType('resource');
    const js = res.filter((r) => /\/js\/.*\.js/.test(r.name) && r.initiatorType === 'script');
    const data = res.find((r) => /\/api\/trips\/code\/\d+(\?|$)/.test(r.name));
    const fcp = (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime;
    const r = (v) => (v == null ? null : Math.round(v));
    return {
      html: r(nav.responseEnd), domContentLoaded: r(nav.domContentLoadedEventEnd), fcp: r(fcp),
      scripts: js.length, lastScript: r(Math.max(0, ...js.map((x) => x.responseEnd))),
      dataAsked: r(data && data.startTime), dataBack: r(data && data.responseEnd),
    };
  });
  stop = true;
  if (filming) await filming;
  await ctx.close();
  return { run: i, ready, ...timing, errors, shots };
}

(async () => {
  const browser = await pw[ENGINE].launch();
  const runs = [];
  // one warm-up the numbers skip: it wakes the function and the database, which the
  // first visitor of the morning pays for, not every visitor
  await once(browser, 0, false).catch(() => null);
  for (let i = 1; i <= RUNS; i++) {
    const r = await once(browser, i, FILM && i === 1);
    runs.push(r);
    console.log(`${ENGINE} run ${i}: ready ${r.ready} ms · html ${r.html} · ${r.scripts} scripts, last ${r.lastScript} · data asked ${r.dataAsked}, back ${r.dataBack}${r.errors.length ? ` · ${r.errors.length} errors` : ''}`);
  }
  await browser.close();
  const med = (k) => {
    const v = runs.map((r) => r[k]).filter((x) => x != null).sort((a, b) => a - b);
    return v.length ? v[Math.floor(v.length / 2)] : null;
  };
  const summary = {
    engine: ENGINE, base: BASE, trip: TRIP, throttled: ENGINE === 'chromium', at: new Date().toISOString(),
    median: Object.fromEntries(['ready', 'html', 'fcp', 'lastScript', 'dataAsked', 'dataBack', 'scripts'].map((k) => [k, med(k)])),
    runs,
  };
  fs.writeFileSync(path.join(OUT, 'load.json'), JSON.stringify(summary, null, 2));
  console.log(`${ENGINE} median: ${JSON.stringify(summary.median)}`);
  if (runs.some((r) => r.errors.length)) { console.log('page errors:', runs.flatMap((r) => r.errors)); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
