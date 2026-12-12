#!/usr/bin/env node
// Renders the motion ads in tools/social/ads.js to 1080x1920 MP4s for Instagram Reels.
//
// ads/ad.html is one timeline of CSS animations. This script opens it on the site's own
// origin (a made-up path answered from here, so the page's fonts and צפי drawings load
// from tripmaker.co.il as on the site), pauses every animation, and moves them all to
// each frame's time before the screenshot. So every frame is exact at 30 fps however
// slow the machine, and the video always runs the same length.
//
//   node tools/social/make-ad.js [--out dir] [ad ids…]     (needs playwright + ffmpeg)
//
// Out: <out>/<id>/reel.mp4, cover.jpg, caption.txt. Nothing is posted: publishing is a
// person's yes.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ADS } = require('./ads');

const ORIGIN = 'https://tripmaker.co.il';
const PAGE = ORIGIN + '/__reel-ad';
const VIEW = { width: 432, height: 768 };
const DPR = 2.5; // 1080x1920
const FPS = 30;

async function render(browser, id, ad, outDir) {
  const html = fs.readFileSync(path.join(__dirname, 'ads', 'ad.html'), 'utf8');
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, locale: 'he-IL' });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'ad-'));
  try {
    await ctx.route(PAGE, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
    // צפי's drawings come from this checkout, so a new pose is in the ad before the site deploys it
    await ctx.route(ORIGIN + '/img/tzafi/*', (r) => {
      const file = path.join(__dirname, '..', '..', 'public', 'img', 'tzafi', path.basename(new URL(r.request().url()).pathname));
      if (!fs.existsSync(file)) return r.continue();
      const type = file.endsWith('.webp') ? 'image/webp' : file.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream';
      return r.fulfill({ status: 200, contentType: type, body: fs.readFileSync(file) });
    });
    await ctx.addInitScript((data) => { window.AD = data; }, ad);
    const pg = await ctx.newPage();
    const errors = [];
    pg.on('pageerror', (e) => errors.push(String(e)));
    pg.on('requestfailed', (r) => { if (!r.url().startsWith(PAGE)) errors.push('could not load ' + r.url()); });
    await pg.goto(PAGE, { waitUntil: 'load', timeout: 60000 });
    await pg.waitForFunction(() => window.AD_READY === true, null, { timeout: 15000 });

    // every picture and font in place before the first frame
    const loaded = await pg.evaluate(async () => {
      await document.fonts.ready;
      const urls = new Set();
      document.querySelectorAll('img').forEach((i) => urls.add(i.src));
      document.querySelectorAll('*').forEach((e) => {
        const m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(e).backgroundImage || '');
        if (m) urls.add(m[1]);
      });
      const one = (u) => new Promise((ok) => {
        const im = new Image();
        const t = setTimeout(() => ok(false), 20000);
        im.onload = () => { clearTimeout(t); im.decode().then(() => ok(true), () => ok(true)); };
        im.onerror = () => { clearTimeout(t); ok(false); };
        im.src = u;
      });
      const res = await Promise.all([...urls].map(async (u) => [u, await one(u)]));
      // the Hebrew font must be the real one, not a fallback
      const rubik = document.fonts.check('900 20px Rubik', 'שלום');
      return { bad: res.filter(([, ok]) => !ok).map(([u]) => u), n: res.length, rubik };
    });
    if (loaded.bad.length) throw new Error('pictures that did not load: ' + loaded.bad.join(', '));
    if (!loaded.rubik) throw new Error('the Hebrew font did not load');
    if (errors.length) throw new Error(errors.join('\n'));

    const length = await pg.evaluate(() => {
      window.__anims = document.getAnimations();
      window.__anims.forEach((a) => a.pause());
      return window.AD_LENGTH;
    });
    const count = Math.round(length * FPS);
    console.log(`  ${loaded.n} pictures, ${length.toFixed(1)} s, ${count} frames`);
    for (let f = 0; f < count; f++) {
      const ms = (f * 1000) / FPS;
      await pg.evaluate((t) => { for (const a of window.__anims) a.currentTime = t; }, ms);
      await pg.screenshot({ path: path.join(work, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
      if (f % 120 === 0 && f) console.log(`  frame ${f}/${count}`);
    }
    if (errors.length) throw new Error(errors.join('\n'));

    const dir = path.join(outDir, id);
    fs.mkdirSync(dir, { recursive: true });
    const mp4 = path.join(dir, 'reel.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
      '-framerate', String(FPS), '-i', path.join(work, 'f%05d.jpg'),
      '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
      '-vf', 'scale=1080:1920,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-profile:v', 'high', '-level', '4.1',
      '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', mp4]);
    // the cover is the hook with everything on it
    const coverFrame = Math.min(count - 1, Math.round((ad.coverAt || 2.3) * FPS));
    fs.copyFileSync(path.join(work, `f${String(coverFrame).padStart(5, '0')}.jpg`), path.join(dir, 'cover.jpg'));
    fs.writeFileSync(path.join(dir, 'caption.txt'), ad.caption + '\n');
    const secs = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim());
    console.log(`${id}: ${secs.toFixed(1)} s, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB`);
    if (secs < 3 || secs > 90) throw new Error(`${id}: ${secs.toFixed(1)} s is outside 3 to 90 s`);
  } catch (e) {
    const pg = ctx.pages()[0];
    if (pg) await pg.screenshot({ path: path.join(outDir, `fail-${id}.png`) }).catch(() => {});
    throw e;
  } finally {
    await ctx.close();
    fs.rmSync(work, { recursive: true, force: true });
  }
}

if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2);
    const oi = args.indexOf('--out');
    const outDir = path.resolve(oi >= 0 ? args.splice(oi, 2)[1] : 'social-out');
    fs.mkdirSync(outDir, { recursive: true });
    const ids = args.length && args[0] !== 'all' ? args : Object.keys(ADS);
    for (const id of ids) if (!ADS[id]) throw new Error(`no ad called "${id}". Ads: ${Object.keys(ADS).join(', ')}`);
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const failed = [];
    try {
      for (const id of ids) {
        console.log(`rendering ${id}`);
        try { await render(browser, id, ADS[id], outDir); } catch (e) { failed.push(id); console.error(`make-ad ${id}: ` + (e.stack || e)); }
      }
    } finally { await browser.close(); }
    if (failed.length) { console.error('make-ad: failed: ' + failed.join(', ')); process.exit(1); }
  })().catch((e) => { console.error('make-ad: ' + (e.stack || e)); process.exit(1); });
}

module.exports = { render };
