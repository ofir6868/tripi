// Photographs every variant of a sketch page at iPhone width, in Chromium and WebKit.
//   node tools/sketch/shoot.js [page.html] [outdir]
// The page lists its variants in <html data-variants="a,b,c">; each is opened as ?v=<name>.
const path = require('path');
const fs = require('fs');
const pw = require('playwright');

(async () => {
  const file = path.resolve(process.argv[2] || path.join(__dirname, 'ask-bubble.html'));
  const out = path.resolve(process.argv[3] || path.join(__dirname, 'out'));
  fs.mkdirSync(out, { recursive: true });
  const engines = (process.env.ENGINES || 'chromium,webkit').split(',');
  for (const name of engines) {
    const browser = await pw[name].launch();
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: name === 'chromium', hasTouch: true });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e.message)));
    await page.goto('file://' + file);
    const variants = (await page.evaluate(() => document.documentElement.dataset.variants || '')).split(',').filter(Boolean);
    for (const v of variants) {
      await page.goto(`file://${file}?v=${v}`);
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, `${name}-${v}.png`) });
      // the bottom third, where the bubble lives, at full size
      await page.screenshot({ path: path.join(out, `${name}-${v}-zoom.png`), clip: { x: 0, y: 844 - 230, width: 390, height: 230 } });
    }
    if (errs.length) fs.writeFileSync(path.join(out, `${name}-errors.txt`), errs.join('\n'));
    await browser.close();
  }
  console.log('shots in', out, fs.readdirSync(out).length);
})().catch((e) => { console.error(e); process.exit(1); });
