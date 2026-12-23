#!/usr/bin/env node
// The /plan globe's poster: the planet exactly as the live globe first draws it (its
// imagery, no route, the camera it starts from), as a picture with a see-through sky, so a
// phone shows the globe with the page's first paint while the map library and its tiles
// are still on their way (js/plan-magic.js swaps the live map in over it, unseen).
//
// It is drawn by the page's own map, in place — /plan itself at a phone's and a desktop's
// size, its own style, padding and zoom — not a copy of it: the map is caught as it is
// made, the relief is held back (the live globe is shown with its imagery drawn and sends
// for the relief only then), the spin is stopped at the starting camera, and the square around
// the globe (centred where the padding centres it) is cut out of the canvas.
//   s  — a phone (390×664), sharpened to 2.4 device pixels per css pixel
//   s2 — a taller phone (390×844), only to check the globe's size there matches s
//   l  — a desktop (1280×900), at 1.6
// Writes <out>/globe-poster-<size>.webp (+ .png to look at) and poster.json: the zoom it
// was drawn at, its side and the globe's diameter in css px — js/plan-magic.js scales a
// poster by 2^(its zoom − poster zoom).
//
// Run:  node tools/qa/globe-poster.js --out poster-out [--base https://tripmaker.co.il]
const fs = require('fs');
const path = require('path');
const pw = require('playwright');
const localAssets = require('./local-assets');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : dflt; };
const BASE = opt('base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'poster-out'));
fs.mkdirSync(OUT, { recursive: true });

// where the live globe starts (plan-magic.js: HOME.lon - 8, HOME.lat - 4)
const CENTER = [34.88 - 8, 32.01 - 4];
const SIZES = [
  { name: 's', viewport: { width: 390, height: 664 }, dpr: 3, ratio: 2.4 },
  { name: 's2', viewport: { width: 390, height: 844 }, dpr: 3, ratio: 2.4 },
  { name: 'l', viewport: { width: 1280, height: 900 }, dpr: 1, ratio: 1.6 },
];

(async () => {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const meta = { center: CENTER, sizes: {} };
  for (const s of SIZES) {
    const ctx = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: s.dpr, serviceWorkers: 'block', locale: 'he-IL' });
    await localAssets.install(ctx, BASE);
    await ctx.addInitScript(() => {
      try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* none */ }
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
    // the imagery alone: the relief is sent for once the live globe is up
    await ctx.route(/elevation-tiles-prod/, (r) => r.abort());
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('pageerror:', e.message));
    await page.goto(`${BASE}/plan`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__posterMap && document.querySelector('.mg-globe.is-ready'), null, { timeout: 60000 });
    await page.waitForTimeout(3500); // the page's own first camera move is over
    const got = await page.evaluate(async ({ ratio, center }) => {
      window.scrollTo(0, 0);
      const map = window.__posterMap;
      const jump = map.constructor.prototype.jumpTo.bind(map);
      map.jumpTo = function () { return this; }; // the page's spin stops here
      map.easeTo = function () { return this; };
      map.flyTo = function () { return this; };
      map.setPixelRatio(ratio);
      const zoom = map.getZoom();
      jump({ center, zoom, pitch: 0, bearing: 0 });
      const idle = () => new Promise((r) => { map.once('idle', r); map.triggerRepaint(); setTimeout(r, 8000); });
      if (map.getLayer('sat')) {
        map.setPaintProperty('sat', 'raster-opacity-transition', { duration: 0, delay: 0 });
        map.setPaintProperty('sat', 'raster-opacity', 0.94);
      }
      for (let i = 0; i < 100 && !(map.getSource('sat') && map.isSourceLoaded('sat')); i++) await new Promise((r) => setTimeout(r, 100));
      await idle(); await new Promise((r) => setTimeout(r, 600)); await idle();
      const el = map.getContainer();
      const W = el.clientWidth, H = el.clientHeight;
      const p = map.getPadding();
      const cx = (p.left + W - p.right) / 2, cy = (p.top + H - p.bottom) / 2;
      const gl = map.getCanvas();
      const k = gl.width / W; // device pixels per css pixel on the canvas
      const c2 = document.createElement('canvas');
      c2.width = gl.width; c2.height = gl.height;
      const x2 = c2.getContext('2d', { willReadFrequently: true });
      x2.drawImage(gl, 0, 0);
      // the globe's width along the row through its centre, and its height along the column
      const row = x2.getImageData(0, Math.round(cy * k), c2.width, 1).data;
      let a = -1, b = -1;
      for (let x = 0; x < c2.width; x++) if (row[x * 4 + 3] > 8) { if (a < 0) a = x; b = x; }
      const col = x2.getImageData(Math.round(cx * k), 0, 1, c2.height).data;
      let t = -1, u = -1;
      for (let y = 0; y < c2.height; y++) if (col[y * 4 + 3] > 8) { if (t < 0) t = y; u = y; }
      const dDev = Math.max(b - a, u - t);
      const side = Math.round(dDev * 1.1);
      const out = document.createElement('canvas');
      out.width = side; out.height = side;
      out.getContext('2d').drawImage(c2, Math.round(cx * k - side / 2), Math.round(cy * k - side / 2), side, side, 0, 0, side, side);
      return {
        zoom, W, H, padding: p, cx, cy, k,
        globeCss: +(dDev / k).toFixed(2), globeX: [a / k, b / k], globeY: [t / k, u / k], sideCss: +(side / k).toFixed(3),
        webp: out.toDataURL('image/webp', 0.84), png: out.toDataURL('image/png'),
      };
    }, { ratio: s.ratio, center: CENTER });
    const buf = Buffer.from(got.webp.split(',')[1], 'base64');
    fs.writeFileSync(path.join(OUT, `globe-poster-${s.name}.webp`), buf);
    fs.writeFileSync(path.join(OUT, `globe-poster-${s.name}.png`), Buffer.from(got.png.split(',')[1], 'base64'));
    await page.screenshot({ path: path.join(OUT, `page-${s.name}.png`) });
    delete got.webp; delete got.png;
    meta.sizes[s.name] = { ...got, zoom: +got.zoom.toFixed(4), bytes: buf.length };
    console.log(`poster ${s.name}:`, JSON.stringify(meta.sizes[s.name]));
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, 'poster.json'), JSON.stringify(meta, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
