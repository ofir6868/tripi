#!/usr/bin/env node
// Before/after of the /plan page's head (the globe and the card over it). "before" is
// BEFORE (default: the live site), "after" is AFTER (a local build of this branch, or the
// live site once deployed). Raw shots + one composed 2160x2700 pair. Posts nothing.
//   node shoot.js <out dir>
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || 'out';
const BEFORE = process.env.BEFORE || 'https://tripmaker.co.il';
const AFTER = process.env.AFTER || 'http://localhost:4102';
const FONT_DIR = path.join(__dirname, '..', '..', 'public', 'fonts');
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(FONT_DIR, f)).toString('base64');

const VIEWS = {
  phone: { viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  w500: { viewport: { width: 500, height: 900 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  se: { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desk: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
};

async function shot(b, base, view, dest, file) {
  const ctx = await b.newContext({ ...VIEWS[view], locale: 'he-IL' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(base + '/plan', { waitUntil: 'networkidle', timeout: 60000 }).catch((e) => console.log('  goto:', e.message.split('\n')[0]));
  await page.waitForSelector('.mg-globe.is-ready', { timeout: 20000 }).catch(() => console.log('  globe not ready'));
  await page.waitForTimeout(3500);
  if (dest) {
    try {
      await page.fill('#f-dest-search', dest);
      await page.waitForSelector('#dest-suggestions .autocomplete-item', { timeout: 15000 });
      await page.click('#dest-suggestions .autocomplete-item');
      await page.waitForTimeout(5500);
    } catch (e) { console.log('  dest:', e.message.split('\n')[0]); }
  }
  const m = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
    return { h1: r('.wizard-shell > h1'), card: r('.mg-preview'), prog: r('.mg-progress'), input: r('#f-dest-search'), win: getComputedStyle(document.querySelector('.mg-stage') || document.body).getPropertyValue('--mg-win') };
  });
  console.log('  ', file, JSON.stringify(m), errs.length ? `errors: ${errs.join(' | ')}` : '');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  await ctx.close();
}

const css = `
@font-face { font-family: Rubik; src: url(${font('rubik-var-hebrew.woff2')}) format('woff2'); font-weight: 300 900; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; src: url(${font('rubik-var-latin.woff2')}) format('woff2'); font-weight: 300 900; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1080px; height: 1350px; }
body { direction: rtl; font-family: Rubik, sans-serif; color: #f6f5fb; overflow: hidden;
  background: radial-gradient(900px 520px at 85% -8%, rgb(255 150 74 / .20), transparent 60%),
              radial-gradient(700px 500px at 0% 110%, rgb(120 110 255 / .14), transparent 60%), #0c0e1c; }
.top { height: 168px; padding: 44px 60px 0; display: flex; flex-direction: column; gap: 10px; }
.brand { font: 700 22px/1 Rubik; letter-spacing: .14em; color: rgb(246 245 251 / .55); direction: ltr; text-align: right; }
.brand b { color: #ff964a; font-weight: 700; }
h1 { font: 700 52px/1.1 Rubik; letter-spacing: -.01em; }
.row { display: flex; justify-content: center; gap: 44px; padding: 0 50px; }
.col { width: 465px; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.tag { font: 600 24px/1 Rubik; padding: 13px 24px; border-radius: 999px; }
.tag.b { background: rgb(246 245 251 / .1); color: rgb(246 245 251 / .78); border: 1px solid rgb(246 245 251 / .14); }
.tag.a { background: linear-gradient(135deg, #ff964a, #ff6840); color: #1a0f08; }
.phone { width: 465px; height: ${Math.round(465 * 932 / 430)}px; border-radius: 40px; overflow: hidden;
  border: 1.5px solid rgb(246 245 251 / .16); box-shadow: 0 30px 80px rgb(0 0 0 / .55), 0 0 0 9px rgb(246 245 251 / .04); background: #000; }
.phone img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top; }`;
const img = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const pair = (title, bi, ai, bl, al) => `<!doctype html><html lang="he"><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="top"><div class="brand">TRIP<b>MAKER</b></div><h1>${title}</h1></div>
<div class="row"><div class="col"><div class="tag b">${bl}</div><div class="phone"><img src="${img(bi)}"></div></div>
<div class="col"><div class="tag a">${al}</div><div class="phone"><img src="${img(ai)}"></div></div></div></body></html>`;

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const jobs = [['phone', ''], ['phone', 'רומא'], ['w500', ''], ['se', ''], ['desk', ''], ['desk', 'רומא']];
  for (const side of ['before', 'after']) {
    for (const [view, dest] of jobs) {
      await shot(b, side === 'before' ? BEFORE : AFTER, view, dest, path.join(OUT, 'raw', side, `${view}${dest ? '-dest' : ''}.png`));
    }
  }
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  for (const [name, title] of [['phone', 'תכנון טיול: הגלובוס'], ['phone-dest', 'תכנון טיול: יעד נבחר']]) {
    const p = await ctx.newPage();
    await p.setContent(pair(title, path.join(OUT, 'raw', 'before', name + '.png'), path.join(OUT, 'raw', 'after', name + '.png'), 'לפני · באתר עכשיו', 'אחרי · 12 בדצמבר'), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, `pair-${name}.png`) });
    await p.close();
  }
  await b.close();
})();
