#!/usr/bin/env node
// Phone-width screenshots of the same TripMaker screens in two builds, for before/after
// pictures. Run by .github/workflows/before-after.yml: it starts the old build and the
// current one side by side (real server for public pages, tools/preview for the demo
// trip, so no database is touched) and this script takes the same frames from each.
//   node shoot.js <out dir>
// env: BEFORE_APP, AFTER_APP, BEFORE_PREVIEW, AFTER_PREVIEW (base URLs), SITE (live)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || 'out';
const VIEW = { width: 430, height: 932 };

const FRAMES = [
  { name: 'home', app: '/' },
  { name: 'home-2', app: '/', scroll: 1 },
  { name: 'plan', app: '/plan' },
  { name: 'guide', app: '/destinations/rome' },
  { name: 'guide-2', app: '/destinations/rome', scroll: 1 },
  { name: 'trip', preview: '/trip/731502' },
  { name: 'trip-2', preview: '/trip/731502', scroll: 1 },
];

async function shot(ctx, url, scroll, file) {
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch((e) => console.log('  goto:', e.message.split('\n')[0]));
  await page.waitForTimeout(2500);
  if (scroll) { await page.evaluate((v) => window.scrollTo(0, v * innerHeight * 0.92), scroll); await page.waitForTimeout(1800); }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  console.log('  ', file, errs.length ? `(page errors: ${errs.length})` : '');
  await page.close();
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: VIEW, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'he-IL' });
  for (const side of ['before', 'after']) {
    const app = process.env[side.toUpperCase() + '_APP'];
    const prev = process.env[side.toUpperCase() + '_PREVIEW'];
    for (const f of FRAMES) {
      const url = f.app ? app + f.app : prev + f.preview;
      await shot(ctx, url, f.scroll, path.join(OUT, side, f.name + '.png'));
    }
  }
  // the itinerary page is new: no "before" exists, so only the live one is taken
  const SITE = process.env.SITE || 'https://tripmaker.co.il';
  try {
    const html = await (await fetch(SITE + '/itineraries')).text();
    const ids = [...html.matchAll(/href="\/itineraries\/(\d+)"/g)].map((m) => m[1]);
    await shot(ctx, SITE + '/itineraries', 0, path.join(OUT, 'after', 'itineraries.png'));
    if (ids[0]) {
      await shot(ctx, `${SITE}/itineraries/${ids[0]}`, 0, path.join(OUT, 'after', 'itinerary.png'));
      await shot(ctx, `${SITE}/itineraries/${ids[0]}`, 1, path.join(OUT, 'after', 'itinerary-2.png'));
    }
  } catch (e) { console.log('live itineraries:', e.message); }
  await b.close();
})();
