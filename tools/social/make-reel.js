#!/usr/bin/env node
// Instagram Reels for @tripmaker.il: the live TripMaker site, filmed in a phone-sized
// browser, with big Hebrew lines on top. 1080x1920 (9:16) H.264 MP4, 30 fps, with a
// silent sound track (some players and schedulers refuse a video without one).
//
//   node tools/social/make-reel.js --out <dir> <reel id> [<reel id> …]
//
// Why Reels: a new account's carousels reach almost only its followers; Reels are the
// one free way Instagram shows a post to people who don't follow yet (Dec 12 2026).
//
// How it films: Chrome's own screencast (CDP Page.startScreencast) at device pixels.
// A phone viewport of 432x768 CSS px at 2.5x gives 1080x1920 frames. Chrome sends a
// frame only when the screen changes, each with a timestamp; ffmpeg's concat list keeps
// every frame on screen until the next one, then re-times it all to a steady 30 fps.
//
// What a reel is (tools/social/reels.js): beats, one after the other. Each beat has a
// line on screen (`say`, with `hi` drawn in the accent colour; `big` for the hook),
// things to do while it shows (`do`), and how long it stays (`ms`). A beat with `card`
// covers the screen with a full title card (the end) instead of a line.
//
// What the research said (Dec 12 2026, sources in the strategy doc): the hook is on
// screen in the first frame, over moving app, never a slow intro; about half watch
// without sound, so the words are on screen; 12 to 20 seconds; no other app's watermark.
//
// Same rules as the slides (app-shots.js): public pages only, no sign-in, nothing
// typed is ever submitted, a trip's 6-digit join code never shows, and nothing is
// posted anywhere. Publishing is a person's yes.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { galleryTrip, SITE } = require('./app-shots');
const REELS = require('./reels');

const VIEW = { width: 432, height: 768 };
const DPR = 2.5; // 432x768 → 1080x1920
const W = 1080, H = 1920;

const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

// Runs in every page before its own scripts: the overlay layer, the touch dot, no clutter,
// join codes masked as they appear.
function pageInit() {
  const css = `
  .toast,#install-banner,.install-banner,.push-card,[data-push-card],.cookie-banner,#ask-ai-pill{display:none!important}
  #rl-layer{position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:Rubik,Assistant,system-ui,sans-serif;direction:rtl}
  #rl-say{position:absolute;top:84px;left:18px;right:18px;text-align:center;opacity:0;transform:translateY(-10px);transition:opacity .28s,transform .28s}
  #rl-say.on{opacity:1;transform:none}
  #rl-say b{display:inline-block;background:rgba(14,16,38,.86);color:#fff;font-weight:800;font-size:27px;line-height:1.25;padding:10px 16px;border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.35)}
  #rl-say i{font-style:normal;color:#ff9f43}
  #rl-say.big{top:150px}
  #rl-say.big b{font-size:40px;line-height:1.18;padding:16px 20px;border-radius:22px;background:rgba(14,16,38,.9)}
  #rl-card{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:0 34px;text-align:center;
    background:radial-gradient(120% 80% at 50% 20%,rgba(40,44,98,.92),rgba(10,12,30,.97));opacity:0;transition:opacity .35s}
  #rl-card.on{opacity:1}
  #rl-card .k{background:#ff9f43;color:#1a1033;font-weight:800;font-size:19px;padding:6px 14px;border-radius:999px}
  #rl-card .t{color:#fff;font-weight:900;font-size:44px;line-height:1.15}
  #rl-card .t i{font-style:normal;color:#ff9f43}
  #rl-card .s{color:#d7dbff;font-weight:600;font-size:22px;line-height:1.35}
  #rl-card .u{margin-top:10px;background:linear-gradient(90deg,#ff9f43,#ff6b6b);color:#1a1033;font-weight:900;font-size:28px;padding:12px 24px;border-radius:18px}
  #rl-dot{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;
    box-shadow:0 0 0 6px rgba(255,159,67,.35);opacity:0;transform:scale(.4);transition:opacity .18s,transform .18s}
  #rl-dot.on{opacity:1;transform:scale(1)}`;
  const mask = (root) => {
    for (const el of (root.querySelectorAll ? root.querySelectorAll('body *') : [])) {
      if (el.children.length || el.closest('#rl-layer')) continue;
      const t = el.textContent;
      if (/(^|\D)\d{6}(\D|$)/.test(t)) el.textContent = t.replace(/(^|\D)\d{6}(?=\D|$)/g, '$1••••••');
    }
  };
  const ready = () => {
    if (document.getElementById('rl-layer')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const layer = document.createElement('div'); layer.id = 'rl-layer';
    layer.innerHTML = '<div id="rl-say"></div><div id="rl-card"></div><div id="rl-dot"></div>';
    document.body.appendChild(layer);
    mask(document);
    new MutationObserver(() => mask(document)).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); } catch (_) { /* fine */ }
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const withHi = (text, hi) => (hi && text.includes(hi) ? esc(text).replace(esc(hi), `<i>${esc(hi)}</i>`) : esc(text));

async function show(pg, beat) {
  const say = beat.say ? `<b>${withHi(beat.say, beat.hi)}</b>` : '';
  const c = beat.card;
  const card = c ? [
    c.kicker && `<div class="k">${esc(c.kicker)}</div>`,
    `<div class="t">${withHi(c.title, c.hi)}</div>`,
    c.sub && `<div class="s">${esc(c.sub)}</div>`,
    c.url && `<div class="u">${esc(c.url)}</div>`,
  ].filter(Boolean).join('') : '';
  await pg.evaluate(({ say, card, big }) => {
    const s = document.getElementById('rl-say'), k = document.getElementById('rl-card');
    if (!s || !k) return;
    s.classList.toggle('big', !!big);
    if (card) { k.innerHTML = card; k.classList.add('on'); } else k.classList.remove('on');
    if (say) { s.innerHTML = say; s.classList.add('on'); } else s.classList.remove('on');
  }, { say, card, big: !!beat.big });
}

// smooth scroll by `by` px or to an element (`to`, `offset` px under the top), over `ms`
async function glide(pg, { by, to, offset = 0, ms = 1600 }) {
  await pg.evaluate(async ({ by, to, offset, ms }) => {
    // the site sets html{scroll-behavior:smooth}, which turns every scrollTo below into its
    // own animation and leaves the page far behind the beat
    document.documentElement.style.scrollBehavior = 'auto';
    const from = window.scrollY;
    let target = from + (by || 0);
    if (to) {
      const e = document.querySelector(to);
      if (!e) throw new Error('not on the page: ' + to);
      target = e.getBoundingClientRect().top + from - offset;
    }
    target = Math.max(0, Math.min(target, document.documentElement.scrollHeight - innerHeight));
    const t0 = performance.now();
    await new Promise((done) => {
      const step = (now) => {
        const p = Math.min(1, (now - t0) / ms);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        window.scrollTo(0, from + (target - from) * e);
        if (p < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }, { by, to, offset, ms });
}

// a visible tap: the dot lands on the element, then the click
async function tap(pg, sel) {
  const el = pg.locator(sel).first();
  await el.scrollIntoViewIfNeeded({ timeout: 10000 });
  const box = await el.boundingBox();
  if (!box) throw new Error('nothing to tap: ' + sel);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await pg.evaluate(({ x, y }) => { const d = document.getElementById('rl-dot'); if (d) { d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.add('on'); } }, { x, y });
  await pg.waitForTimeout(380);
  await el.click({ timeout: 10000 });
  await pg.evaluate(() => { const d = document.getElementById('rl-dot'); if (d) d.classList.remove('on'); }).catch(() => {});
}

async function settle(pg, ms = 900) {
  await pg.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await pg.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await pg.waitForTimeout(ms);
}

async function open(pg, url) {
  const full = url.startsWith('trip:') ? `${SITE}/itineraries/${(await galleryTrip(url.slice(5))).id}/open` : SITE + url;
  await pg.goto(full, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await settle(pg, 1500);
}

async function act(pg, a) {
  if (a.open) await open(pg, a.open);
  if (a.glide) await glide(pg, a.glide);
  if (a.tap) { await tap(pg, a.tap); await settle(pg, 700); }
  if (a.tapIf) { // a tap only where the page has it (a short trip has no day switch)
    if (await pg.locator(a.tapIf).first().isVisible().catch(() => false)) { await tap(pg, a.tapIf); await settle(pg, 700); }
    else console.log('  (skipped, not on this page: ' + a.tapIf + ')');
  }
  if (a.press) { // a button the phone layout keeps in a menu: pressed by script, no dot
    const ok = await pg.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, a.press);
    if (!ok) throw new Error('not on the page: ' + a.press);
    await settle(pg, 700);
  }
  if (a.type) { // typed slowly into a field, never submitted
    const f = pg.locator(a.type.into).first();
    await f.scrollIntoViewIfNeeded({ timeout: 10000 });
    await f.click({ timeout: 10000 });
    await f.pressSequentially(a.type.text, { delay: a.type.delay || 140 });
  }
  if (a.wait) await pg.waitForTimeout(a.wait);
}

async function film(browser, id, spec, outDir) {
  const work = path.join(outDir, '.frames-' + id);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: 'he-IL', userAgent: UA });
  await ctx.addInitScript(pageInit);
  const pg = await ctx.newPage();

  // the first page loads before filming starts, so the reel never opens on a blank screen
  await open(pg, spec.start);
  const cdp = await ctx.newCDPSession(pg);
  const frames = [];
  let filming = true;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    if (filming) {
      const f = path.join(work, `f${String(frames.length).padStart(5, '0')}.jpg`);
      fs.writeFileSync(f, Buffer.from(data, 'base64'));
      frames.push({ f, t: metadata.timestamp });
    }
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const startCast = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 }).catch(() => {});
  pg.on('framenavigated', (fr) => { if (fr === pg.mainFrame()) startCast(); }); // a new document can end the cast
  await show(pg, spec.beats[0]); // the hook is on screen from the first frame (no fade-in)
  await pg.evaluate(() => { const s = document.getElementById('rl-say'); if (s) s.style.transition = 'none'; });
  await pg.waitForTimeout(50);
  await pg.evaluate(() => { const s = document.getElementById('rl-say'); if (s) s.style.transition = ''; });
  await startCast();

  const t0 = Date.now();
  for (const [i, beat] of spec.beats.entries()) {
    const bStart = Date.now();
    await show(pg, beat);
    for (const a of beat.do || []) await act(pg, a);
    // re-show after a navigation (the new page has an empty layer)
    if ((beat.do || []).some((a) => a.open || a.tap || a.tapIf || a.press)) await show(pg, beat);
    const left = (beat.ms || 2500) - (Date.now() - bStart);
    if (left > 0) await pg.waitForTimeout(left);
    // a change on screen so the last moment of the beat is a frame of its own
    await pg.evaluate(() => { const l = document.getElementById('rl-layer'); if (l) l.style.opacity = l.style.opacity === '0.999' ? '1' : '0.999'; }).catch(() => {});
    console.log(`  beat ${i + 1}/${spec.beats.length}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await pg.waitForTimeout(250);
  filming = false;
  await cdp.send('Page.stopScreencast').catch(() => {});
  const cover = path.join(outDir, id, 'cover.jpg');
  await ctx.close();
  if (frames.length < 20) throw new Error(`only ${frames.length} frames were filmed`);

  // concat list: each frame stays until the next one; the last one holds 0.4 s
  const lines = [];
  for (let i = 0; i < frames.length; i++) {
    const d = i + 1 < frames.length ? Math.max(0.001, frames[i + 1].t - frames[i].t) : 0.4;
    lines.push(`file '${frames[i].f}'`, `duration ${d.toFixed(4)}`);
  }
  lines.push(`file '${frames[frames.length - 1].f}'`);
  const list = path.join(work, 'list.txt');
  fs.writeFileSync(list, lines.join('\n') + '\n');
  fs.mkdirSync(path.join(outDir, id), { recursive: true });
  const mp4 = path.join(outDir, id, 'reel.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', list,
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0x0e1026,fps=30,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-level', '4.1',
    '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', mp4]);
  // the cover is the hook: a frame from the middle of the first beat
  const firstMs = (spec.beats[0].ms || 2500) / 1000;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0.1, firstMs / 2)), '-i', mp4, '-frames:v', '1', '-q:v', '2', cover]);
  const secs = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim());
  fs.writeFileSync(path.join(outDir, id, 'caption.txt'), spec.caption + '\n');
  fs.rmSync(work, { recursive: true, force: true });
  console.log(`${id}: ${frames.length} frames, ${secs.toFixed(1)} s, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB`);
  if (secs < 3 || secs > 90) throw new Error(`${id}: ${secs.toFixed(1)} s is outside 3 to 90 s`);
  return { mp4, cover, secs };
}

if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2);
    const oi = args.indexOf('--out');
    const outDir = path.resolve(oi >= 0 ? args.splice(oi, 2)[1] : 'social-out');
    const ids = args.length ? args : Object.keys(REELS);
    for (const id of ids) if (!REELS[id]) throw new Error(`no reel called "${id}". Reels: ${Object.keys(REELS).join(', ')}`);
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    try {
      const failed = [];
      for (const id of ids) {
        console.log(`filming ${id}`);
        try { await film(browser, id, REELS[id], outDir); } catch (e) { failed.push(id); console.error(`make-reel ${id}: ` + (e.stack || e)); }
      }
      if (failed.length) { process.exitCode = 1; console.error('make-reel: failed: ' + failed.join(', ')); }
    } finally { await browser.close(); }
  })().catch((e) => { console.error('make-reel: ' + (e.stack || e)); process.exit(1); });
}

module.exports = { film };
