#!/usr/bin/env node
// Pages of this checkout as an iPhone shows them, before they are live: for the pages the
// server draws by itself (guides, months, holidays), which need no database and no trip.
//   NODE_PATH=tools/visual/node_modules node tools/qa/page-shot.js --base http://localhost:3000 --out out /where-to-fly/january [more paths]
// Or push to a claude/ branch with [page: /where-to-fly/january, /holidays] in the message
// (.github/workflows/page-shot.yml): the pictures land on the branch qa-page.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { runChecks } = require('./checks');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args.splice(i, 2)[1] : dflt; };
const BASE = opt('base', 'http://localhost:3000').replace(/\/$/, '');
const OUT = path.resolve(opt('out', 'page-out'));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'he-IL', timezoneId: 'Asia/Jerusalem', colorScheme: 'dark' });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_analytics_optout', '1'); } catch { /* */ } });
  const lines = [];
  for (const p of args) {
    const page = await ctx.newPage();
    const name = p.replace(/^\//, '').replace(/[^\w-]+/g, '-') || 'home';
    const r = await page.goto(BASE + p, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 700) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); await page.waitForTimeout(150); } // lazy photos
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, `${name}-1.png`) });
    // the rest of the page, one screen at a time: a single tall picture is too small to judge
    for (let n = 2, y = 760; y < H - 200 && n <= 9; n++, y += 760) {
      await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y);
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(OUT, `${name}-${n}.png`) });
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const found = await runChecks(page, name).catch((e) => [{ rule: '', kind: 'checks', detail: e.message }]);
    lines.push(`${r.status()} ${p} · ${H}px tall${wide > 0 ? ` · ${wide}px too wide` : ''}`, ...found.map((f) => `  ${f.rule} ${f.kind}: ${f.detail}`));
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'report.txt'), `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
})();
