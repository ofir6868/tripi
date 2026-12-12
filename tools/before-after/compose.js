#!/usr/bin/env node
// Lays the raw shots from shoot.js out as before/after pictures: 1080x1350 (Instagram's
// portrait size), the old screen on the right and the new on the left, as Hebrew reads.
//   node compose.js <dir>   reads <dir>/raw/{before,after}/*.png, writes <dir>/pairs/*.png
//                           and <dir>/instagram.jpg (1080x1350, the home page pair)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const DIR = process.argv[2] || 'out';
// fonts inline: a page made with setContent can't load a font from another origin (CORS)
const FONT_DIR = path.join(__dirname, '..', '..', 'public', 'fonts');
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(FONT_DIR, f)).toString('base64');
const BEFORE = 'לפני · 11 בדצמבר';
const AFTER = 'אחרי · 12 בדצמבר';

const PAIRS = [
  ['home', 'דף הבית'],
  ['home-2', 'דף הבית, גלילה למטה'],
  ['plan', 'תכנון טיול חדש'],
  ['guide', 'מדריך יעד: רומא'],
  ['trip', 'עמוד טיול'],
  ['trip-2', 'עמוד טיול: המסלול'],
];
const SINGLES = [
  ['itinerary', 'מסלול שפורסם', 'חדש · 12 בדצמבר'],
  ['itinerary-2', 'מסלול שפורסם: הימים', 'חדש · 12 בדצמבר'],
  ['itineraries', 'מסלולים מוכנים', 'חדש · 12 בדצמבר'],
];

const img = (side, name) => {
  const f = path.join(DIR, 'raw', side, name + '.png');
  return fs.existsSync(f) ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : null;
};

const css = `
@font-face { font-family: Rubik; src: url(${font('rubik-var-hebrew.woff2')}) format('woff2'); font-weight: 300 900; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; src: url(${font('rubik-var-latin.woff2')}) format('woff2'); font-weight: 300 900; }
@font-face { font-family: Assistant; src: url(${font('assistant-hebrew.woff2')}) format('woff2'); font-weight: 200 800; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1080px; height: 1350px; }
body { direction: rtl; font-family: Assistant, sans-serif; color: #f6f5fb; overflow: hidden;
  background: radial-gradient(900px 520px at 85% -8%, rgb(255 150 74 / .20), transparent 60%),
              radial-gradient(700px 500px at 0% 110%, rgb(120 110 255 / .14), transparent 60%), #0c0e1c; }
.top { height: 168px; padding: 44px 60px 0; display: flex; flex-direction: column; gap: 10px; }
.brand { font: 700 22px/1 Rubik; letter-spacing: .14em; color: rgb(246 245 251 / .55); direction: ltr; text-align: right; }
.brand b { color: #ff964a; font-weight: 700; }
h1 { font: 700 52px/1.1 Rubik; letter-spacing: -.01em; }
h1 em { font-style: normal; background: linear-gradient(135deg, #ff964a, #ff6840); -webkit-background-clip: text; color: transparent; }
.row { display: flex; justify-content: center; gap: 44px; padding: 0 50px; }
.col { width: 465px; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.tag { font: 600 24px/1 Rubik; padding: 13px 24px; border-radius: 999px; }
.tag.b { background: rgb(246 245 251 / .1); color: rgb(246 245 251 / .78); border: 1px solid rgb(246 245 251 / .14); }
.tag.a { background: linear-gradient(135deg, #ff964a, #ff6840); color: #1a0f08; }
.phone { width: 465px; height: ${Math.round(465 * 932 / 430)}px; border-radius: 40px; overflow: hidden;
  border: 1.5px solid rgb(246 245 251 / .16); box-shadow: 0 30px 80px rgb(0 0 0 / .55), 0 0 0 9px rgb(246 245 251 / .04); background: #000; }
.phone img { width: 100%; height: 100%; display: block; object-fit: cover; object-position: top; }
.foot { position: absolute; bottom: 26px; left: 0; right: 0; text-align: center; font: 500 21px/1 Rubik; color: rgb(246 245 251 / .45); direction: ltr; }
`;

const page = (title, cols, foot) => `<!doctype html><html lang="he"><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="top"><div class="brand">TRIP<b>MAKER</b></div><h1>${title}</h1></div>
<div class="row">${cols.map((c) => `<div class="col"><div class="tag ${c.cls}">${c.label}</div><div class="phone"><img src="${c.src}"></div></div>`).join('')}</div>
${foot ? `<div class="foot">${foot}</div>` : ''}</body></html>`;

async function render(ctx, html, file, type) {
  const p = await ctx.newPage();
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  await p.screenshot(type === 'jpeg' ? { path: file, type: 'jpeg', quality: 92 } : { path: file });
  await p.close();
  console.log('  ', file);
}

(async () => {
  const b = await chromium.launch();
  const hi = await b.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 2 });
  const lo = await b.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  fs.mkdirSync(path.join(DIR, 'pairs'), { recursive: true });
  let n = 0;
  for (const [name, title] of PAIRS) {
    const bi = img('before', name), ai = img('after', name);
    if (!bi || !ai) { console.log('  skip', name); continue; }
    n += 1;
    // RTL row: the first column sits on the right, where a Hebrew reader starts
    await render(hi, page(title, [{ cls: 'b', label: BEFORE, src: bi }, { cls: 'a', label: AFTER, src: ai }]),
      path.join(DIR, 'pairs', `${String(n).padStart(2, '0')}-${name}.png`));
  }
  for (const [name, title, label] of SINGLES) {
    const ai = img('after', name);
    if (!ai) continue;
    n += 1;
    await render(hi, page(title, [{ cls: 'a', label, src: ai }]), path.join(DIR, 'pairs', `${String(n).padStart(2, '0')}-${name}.png`));
  }
  const bi = img('before', 'home'), ai = img('after', 'home');
  if (bi && ai) {
    await render(lo, page('TripMaker <em>בעיצוב חדש</em>', [{ cls: 'b', label: 'לפני', src: bi }, { cls: 'a', label: 'אחרי', src: ai }], 'tripmaker.co.il'),
      path.join(DIR, 'instagram.jpg'), 'jpeg');
  }
  await b.close();
})();
