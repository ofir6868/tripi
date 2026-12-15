// Before/after pictures for the "הטיולים שלי" change (Dec 15). Runs in Actions only
// (thread-shots.yml): the mock preview of the build before (BEFORE) and after (AFTER).
// Run 2: after the 375px and Safari fixes.
const { chromium, webkit } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] || 'thread-shots-out';
const SIDES = { before: process.env.BEFORE, after: process.env.AFTER };
const USER = { id: 1, name: 'רגב כהן', email: 'demo@tripmaker.co.il', is_admin: false };

const PHONES = [
  { name: '375', width: 375, height: 812 },
  { name: '393', width: 393, height: 852 },
  { name: '430', width: 430, height: 932 },
];
// [id, path, signed in?, standalone?, widths, engine]
const SCENES = [
  ['home-in', '/', true, false, ['375', '393', '430'], 'chromium'],
  ['home-in-safari', '/', true, false, ['393'], 'webkit'],
  ['home-out', '/', false, false, ['393'], 'chromium'],
  ['app-open', '/', true, true, ['393'], 'chromium'],
  ['my', '/my', true, false, ['375'], 'chromium'],
  ['plan', '/plan', true, false, ['375'], 'chromium'],
  ['trip', '/trip/731502', true, false, ['375'], 'chromium'],
  ['menu', '/', true, false, ['393'], 'chromium'],
];

async function shoot(engine, side, base, scene, phone) {
  const [id, url, signedIn, standalone] = scene;
  const ctx = await engine.newContext({
    viewport: { width: phone.width, height: phone.height }, deviceScaleFactor: 2,
    isMobile: engine === chromium ? true : undefined, hasTouch: true, locale: 'he-IL',
    timezoneId: 'Asia/Jerusalem',
  });
  await ctx.addInitScript(({ signedIn, standalone, user }) => {
    try {
      if (signedIn && !localStorage.getItem('tripmaker_token')) {
        localStorage.setItem('tripmaker_token', 'demo');
        localStorage.setItem('tripmaker_user', JSON.stringify(user));
      }
      localStorage.setItem('tm_cookie_ok', '1');
    } catch {}
    if (standalone) {
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q)
        ? { matches: true, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} } : mm(q));
      Object.defineProperty(navigator, 'standalone', { value: true });
    }
  }, { signedIn, standalone, user: USER });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  if (signedIn && !standalone) {
    // a first visit fills the trips cache, the way a returning traveller's device has it
    await page.goto(base + '/my', { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(600);
  }
  await page.goto(base + url, { waitUntil: 'networkidle' }).catch(() => {});
  await page.waitForTimeout(1800);
  if (id === 'menu') {
    await page.click('.nav-menu-btn').catch(() => {});
    await page.waitForTimeout(500);
  }
  const file = path.join(OUT, 'raw', `${id}-${phone.name}-${side}.png`);
  await page.screenshot({ path: file });
  const landed = new URL(page.url()).pathname;
  await ctx.close();
  return { file, landed, errors };
}

(async () => {
  fs.mkdirSync(path.join(OUT, 'raw'), { recursive: true });
  const engines = { chromium: await chromium.launch(), webkit: await webkit.launch() };
  const log = [];
  for (const scene of SCENES) {
    for (const w of scene[4]) {
      const phone = PHONES.find((p) => p.name === w);
      for (const [side, base] of Object.entries(SIDES)) {
        const r = await shoot(engines[scene[5]], side, base, scene, phone);
        log.push(`${scene[0]} ${w} ${side} → ${r.landed}${r.errors.length ? ' ERRORS: ' + r.errors.join(' | ') : ''}`);
      }
    }
  }
  // side by side: before on the right (Hebrew reads right to left), after on the left
  const page = await (await engines.chromium.newContext({ deviceScaleFactor: 1 })).newPage();
  fs.mkdirSync(path.join(OUT, 'pairs'), { recursive: true });
  for (const scene of SCENES) {
    for (const w of scene[4]) {
      const b = fs.readFileSync(path.join(OUT, 'raw', `${scene[0]}-${w}-before.png`)).toString('base64');
      const a = fs.readFileSync(path.join(OUT, 'raw', `${scene[0]}-${w}-after.png`)).toString('base64');
      const phone = PHONES.find((p) => p.name === w);
      const W = phone.width * 2 * 2 + 120;
      await page.setViewportSize({ width: W, height: phone.height * 2 + 140 });
      await page.setContent(`<html dir="rtl"><body style="margin:0;background:#15172a;font-family:sans-serif;color:#fff">
        <div style="display:flex;gap:40px;padding:30px 40px;justify-content:center">
          <figure style="margin:0;text-align:center"><figcaption style="font-size:44px;font-weight:700;margin-bottom:16px;opacity:.7">לפני</figcaption><img src="data:image/png;base64,${b}" style="width:${phone.width * 2}px;border-radius:40px"></figure>
          <figure style="margin:0;text-align:center"><figcaption style="font-size:44px;font-weight:700;margin-bottom:16px;color:#ffb347">אחרי</figcaption><img src="data:image/png;base64,${a}" style="width:${phone.width * 2}px;border-radius:40px"></figure>
        </div></body></html>`);
      await page.screenshot({ path: path.join(OUT, 'pairs', `${scene[0]}-${w}.jpg`), type: 'jpeg', quality: 82, fullPage: true });
    }
  }
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
  await engines.chromium.close(); await engines.webkit.close();
})().catch((e) => { console.error(e); process.exit(1); });
