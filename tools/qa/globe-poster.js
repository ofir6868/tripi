#!/usr/bin/env node
// The /plan globe's poster: the planet exactly as the live globe first draws it (relief
// only, no route, the camera it starts from), as a picture with a see-through sky, so a
// phone shows the globe with the page's first paint while the map library and its tiles
// are still on their way (js/plan-magic.js swaps the live map in over it, unseen).
//
// It is drawn by the page's own map — /plan itself, with its own style — not a copy of
// it: the map is caught as it is made, the imagery is held back (the live globe shows the
// relief first and fades the imagery in later), the spin is stopped, and the canvas is
// put at the poster's size and camera before it is read.
//
// Two sizes, each at the zoom its screens draw the globe at, so the tiles (and so the
// relief's detail) are the ones the live map will show in its place:
//   s — phones: the globe ~170 css px wide, at 2.4 device pixels per css pixel
//   l — wide screens: the globe at zoom 1.45 (~500 css px), at 1.6
// Writes <out>/globe-poster-<size>.webp (+ .png to look at) and poster.json, the zoom and
// size each was drawn at — js/plan-magic.js scales a poster by 2^(its zoom − poster zoom).
//
// Run:  node tools/qa/globe-poster.js --out poster-out [--base https://tripmaker.co.il]
const fs = require('fs');
const path = require('path');
const pw = require('playwright');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'poster-out'));
fs.mkdirSync(OUT, { recursive: true });

// where the live globe starts (plan-magic.js: HOME.lon - 8, HOME.lat - 4)
const CENTER = [34.88 - 8, 32.01 - 4];
// the globe fills this much of the picture; the rest is the atmosphere's glow
const FILL = 0.72;
const SIZES = [
  { name: 's', globeCss: 170, ratio: 2.4 },
  { name: 'l', zoom: 1.45, ratio: 1.6 },
];
const zoomFor = (dCss) => Math.log2((dCss * Math.PI * Math.cos(CENTER[1] * Math.PI / 180)) / 512);
const diameterAt = (z) => (512 * 2 ** z) / (Math.PI * Math.cos(CENTER[1] * Math.PI / 180));

(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block', locale: 'he-IL' });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('tm_analytics_optout', '1'); } catch { /* none */ }
    // catch the map as the page makes it, with a drawing buffer that can be read back
    let lib;
    Object.defineProperty(window, 'maplibregl', {
      configurable: true,
      get() { return lib; },
      set(v) {
        const M = v.Map;
        v.Map = class extends M {
          constructor(o) {
            super({ ...o, preserveDrawingBuffer: true, canvasContextAttributes: { ...(o.canvasContextAttributes || {}), preserveDrawingBuffer: true } });
            window.__posterMap = this;
          }
        };
        lib = v;
      },
    });
  });
  // the relief alone: the imagery is laid over it later, on the live globe
  await ctx.route(/server\.arcgisonline\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  await page.goto(`${BASE}/plan`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__posterMap && document.querySelector('.mg-globe.is-ready'), null, { timeout: 60000 });
  await page.waitForTimeout(3000); // the page's own first camera move is over
  const meta = { center: CENTER, fill: FILL, sizes: {} };
  for (const s of SIZES) {
    const zoom = s.zoom != null ? s.zoom : zoomFor(s.globeCss);
    const dCss = diameterAt(zoom);
    const sideCss = Math.round(dCss / FILL);
    const url = await page.evaluate(async ({ zoom, sideCss, ratio, center }) => {
      const map = window.__posterMap;
      const jump = map.constructor.prototype.jumpTo.bind(map);
      map.jumpTo = function () { return this; }; // the page's spin stops here
      map.easeTo = function () { return this; };
      map.flyTo = function () { return this; };
      const el = map.getContainer();
      el.style.cssText = `position:fixed;left:0;top:0;width:${sideCss}px;height:${sideCss}px;opacity:1;transform:none;transition:none;z-index:99`;
      map.setPixelRatio(ratio);
      map.resize();
      // setPadding goes through jumpTo, which is stopped above: the padding rides on our jump
      jump({ center, zoom, pitch: 0, bearing: 0, padding: { top: 0, bottom: 0, left: 0, right: 0 } });
      await new Promise((r) => { map.once('idle', r); map.triggerRepaint(); });
      await new Promise((r) => setTimeout(r, 400));
      await new Promise((r) => { map.once('idle', r); map.triggerRepaint(); });
      return map.getCanvas().toDataURL('image/webp', 0.86);
    }, { zoom, sideCss, ratio: s.ratio, center: CENTER });
    const buf = Buffer.from(url.split(',')[1], 'base64');
    fs.writeFileSync(path.join(OUT, `globe-poster-${s.name}.webp`), buf);
    const png = await page.evaluate(() => window.__posterMap.getCanvas().toDataURL('image/png'));
    fs.writeFileSync(path.join(OUT, `globe-poster-${s.name}.png`), Buffer.from(png.split(',')[1], 'base64'));
    meta.sizes[s.name] = { zoom: +zoom.toFixed(4), sideCss, px: Math.round(sideCss * s.ratio), bytes: buf.length };
    console.log(`poster ${s.name}: zoom ${zoom.toFixed(3)}, ${sideCss} css px, ${buf.length} bytes`);
  }
  fs.writeFileSync(path.join(OUT, 'poster.json'), JSON.stringify(meta, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
