#!/usr/bin/env node
// Instagram Reels for @tripmaker.co.il: the live TripMaker site, filmed in a phone-sized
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
// The magic is the real thing (Dec 12 2026, his words: "זה צריך להראות את הקסם של
// יצירת הטיול על ידי ai"): a reel can type one sentence on the home page and let the
// live AI build the trip while the camera rolls. The wait is real; it is cut out, never
// sped up (Dec 12 2026, his words: "תוריד את החלק המואץ תעשה את זה יותר smooth וקוהרנטי
// בלי קפיצות"): a beat can open a `cut` around the live wait, show a few real seconds of
// it (`keep`), and the film dissolves softly from there into what came after. Every page
// change happens inside a cut, so no white flash or loader reaches the reel, and the
// line on screen says how long the real build took. The trip that gets made is a guest test
// trip in a fresh browser, and `cleanup` deletes every trip of that browser at the end,
// whatever happened (his words Dec 11: "תרגיש חופשי ליצור טיולי בדיקה ולמחוק אותם אחכ").
// Otherwise the slides' rules (app-shots.js): no sign-in, a trip's 6-digit join code
// never shows, nothing is sent (a share button is pointed at, never pressed), and
// nothing is posted anywhere. Publishing is a person's yes.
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
  /* the home hero's own headline sits right under the reel's line: the search box speaks for it */
  .hx-title,.hero-sub,.hx-badge{visibility:hidden!important}
  /* the home search's destination dropdown flashed open over the typing (Dec 12 Japan reel): the sentence goes to the AI, the dropdown never helps a reel */
  #search-results{display:none!important}
  /* the trip's "send it to the group" sheet rises on its own while the payoff still scrolls the days: held below the screen until the share beat (op addClass rl-share), then it slides in as it would */
  body:not(.rl-share) .share-ask .sa-sheet{transform:translateY(110%)!important}
  body:not(.rl-share) .share-ask .sa-bg{opacity:0!important}
/* the chat with צפי (/plan) scrolls to its newest message, which put the site footer under
   it: 40% of the frame empty (Dec 12). Without it the chat fills the screen */
.site-footer{display:none!important}
  #rl-layer{position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:Rubik,Assistant,system-ui,sans-serif;direction:rtl}
  #rl-say{position:absolute;top:84px;left:18px;right:18px;text-align:center;opacity:0;transform:translateY(-10px);transition:opacity .28s,transform .28s}
  #rl-say.on{opacity:1;transform:none}
  #rl-say b{display:inline-block;background:rgba(14,16,38,.86);color:#fff;font-weight:800;font-size:27px;line-height:1.25;padding:10px 16px;border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.35)}
  #rl-say i{font-style:normal;color:#ff9f43}
  #rl-say .w{display:inline-block;animation:rlw .42s cubic-bezier(.2,.9,.3,1.25) both;animation-delay:calc(var(--i) * 75ms)}
  #rl-say.still .w{animation:none}
  @keyframes rlw{from{opacity:0;transform:translateY(14px) scale(.85)}to{opacity:1;transform:none}}
  #rl-ff{position:absolute;bottom:150px;left:50%;transform:translateX(-50%) scale(.8);opacity:0;transition:opacity .25s,transform .25s;
    background:rgba(14,16,38,.88);color:#fff;font-weight:800;font-size:20px;padding:8px 16px;border-radius:999px;direction:rtl;white-space:nowrap}
  #rl-ff.on{opacity:1;transform:translateX(-50%) scale(1)}
  #rl-ff span{display:inline-block;color:#ff9f43;animation:rlff .6s linear infinite}
  @keyframes rlff{50%{opacity:.35}}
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
    layer.innerHTML = '<div id="rl-say"></div><div id="rl-card"></div><div id="rl-dot"></div><div id="rl-ff"></div>';
    document.body.appendChild(layer);
    mask(document);
    new MutationObserver(() => mask(document)).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  try { localStorage.setItem('tm_trips_seen', JSON.stringify(Array(5).fill(location.pathname))); } catch (_) { /* fine */ }
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const withHi = (text, hi) => (hi && text.includes(hi) ? esc(text).replace(esc(hi), `<i>${esc(hi)}</i>`) : esc(text));

// a line on screen, word by word: each word its own span, so it can pop in after the one
// before it (RTL order is the reading order). `hi` keeps its accent colour.
function kinetic(text, hi) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const his = new Set(hi ? String(hi).split(/\s+/).map((w) => w.replace(/[.,?!:]+$/, '')) : []);
  return words.map((w, i) => `<span class="w" style="--i:${i}">${his.has(w.replace(/[.,?!:]+$/, '')) || his.has(w) ? `<i>${esc(w)}</i>` : esc(w)}</span>`).join(' ');
}
const fillVars = (t, vars) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));

async function show(pg, beat, vars, still = false) {
  const sayText = fillVars(beat.say, vars);
  const say = sayText ? `<b>${kinetic(sayText, beat.hi)}</b>` : '';
  const c = beat.card;
  const card = c ? [
    c.kicker && `<div class="k">${esc(c.kicker)}</div>`,
    `<div class="t">${withHi(fillVars(c.title, vars), c.hi)}</div>`,
    c.sub && `<div class="s">${esc(fillVars(c.sub, vars))}</div>`,
    c.url && `<div class="u">${esc(c.url)}</div>`,
  ].filter(Boolean).join('') : '';
  const ff = beat.ff ? `<span>⏩</span> ${esc(beat.ff)}` : '';
  await pg.evaluate(({ say, card, big, ff, still }) => {
    const s = document.getElementById('rl-say'), k = document.getElementById('rl-card'), f = document.getElementById('rl-ff');
    if (!s || !k) return;
    s.classList.toggle('big', !!big);
    s.classList.toggle('still', !!still);
    if (card) { k.innerHTML = card; k.classList.add('on'); } else k.classList.remove('on');
    // the same line again (a re-show after a navigation) keeps its words still
    if (say) { if (s.dataset.say !== say) { s.innerHTML = say; s.dataset.say = say; } s.classList.add('on'); } else { s.classList.remove('on'); s.dataset.say = ''; }
    if (f) { if (ff) { f.innerHTML = ff; f.classList.add('on'); } else f.classList.remove('on'); }
    if (!still) document.getElementById('rl-dot')?.classList.remove('on'); // a pointer belongs to its own beat
  }, { say, card, big: !!beat.big, ff, still });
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

// a tap with no waiting on Playwright's checks: for a page whose globe never holds still,
// where those checks can take seconds a tap. Scroll, dot, click, all in the page itself.
async function quickTap(pg, sel) {
  const at = await pg.evaluate((sel) => {
    const e = document.querySelector(sel);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    // off screen: pressed where it is, with no scroll and no dot, so the picture doesn't jump
    if (r.top < 0 || r.bottom > innerHeight) return { off: true };
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const d = document.getElementById('rl-dot'); if (d) { d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.add('on'); }
    return { x, y };
  }, sel);
  if (!at) throw new Error('nothing to tap: ' + sel);
  if (!at.off) await pg.waitForTimeout(420);
  await pg.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); const d = document.getElementById('rl-dot'); if (d) d.classList.remove('on'); }, sel);
}

// until the page answers quickly again (a heavy page just opened): inside a cut, so the wait never shows
async function idle(pg, max) {
  const t0 = Date.now();
  let ok = 0;
  while (Date.now() - t0 < max && ok < 3) {
    const t = Date.now();
    await pg.evaluate(() => 0).catch(() => {});
    ok = Date.now() - t < 120 ? ok + 1 : 0;
    await pg.waitForTimeout(150);
  }
  console.log(`  page answered quickly after ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

// a visible tap: the dot lands on the element, then the click
async function tap(pg, sel) {
  const el = pg.locator(sel).first();
  // the planner's globe keeps the page busy, so Playwright's "stable" check can wait
  // forever: after a few seconds, scroll and press the element directly instead
  try { await el.scrollIntoViewIfNeeded({ timeout: 4000 }); } catch (_) {
    await el.evaluate((e) => e.scrollIntoView({ block: 'center' }), null, { timeout: 8000 });
    await pg.waitForTimeout(400);
  }
  const box = await el.boundingBox();
  if (!box) throw new Error('nothing to tap: ' + sel);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await pg.evaluate(({ x, y }) => { const d = document.getElementById('rl-dot'); if (d) { d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.add('on'); } }, { x, y });
  await pg.waitForTimeout(380);
  try { await el.click({ timeout: 4000 }); } catch (_) { await el.evaluate((e) => e.click(), null, { timeout: 8000 }); }
  await pg.evaluate(() => { const d = document.getElementById('rl-dot'); if (d) d.classList.remove('on'); }).catch(() => {});
}

async function settle(pg, ms = 900, idle = 15000) {
  // a page with a live globe never goes quiet: a tap waits a few seconds at most
  await pg.waitForLoadState('networkidle', { timeout: idle }).catch(() => {});
  await pg.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await pg.waitForTimeout(ms);
}

async function open(pg, url) {
  const full = url.startsWith('trip:') ? `${SITE}/itineraries/${(await galleryTrip(url.slice(5))).id}/open` : SITE + url;
  await pg.goto(full, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await settle(pg, 1500);
}

// the dot rests on an element and nothing is pressed (a share button: nothing is sent)
async function point(pg, sel) {
  const el = pg.locator(sel).first();
  await el.waitFor({ state: 'visible', timeout: 15000 });
  const box = await el.boundingBox();
  if (!box) throw new Error('nothing to point at: ' + sel);
  await pg.evaluate(({ x, y }) => { const d = document.getElementById('rl-dot'); if (d) { d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.add('on'); } }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
}

async function act(pg, a, vars = {}) {
  if (a.open) await open(pg, a.open);
  if (a.glide) await glide(pg, a.glide);
  // `quick`: a tap on a page that never goes quiet (the planner's globe) waits less after
  const press = a.quick ? quickTap : tap;
  const after = () => (a.quick ? pg.waitForTimeout(300) : settle(pg, 700, 3000));
  if (a.idle) await idle(pg, a.idle);
  if (a.tap) { await press(pg, a.tap); await after(); }
  if (a.tapIf) { // a tap only where the page has it (a short trip has no day switch)
    if (await pg.locator(a.tapIf).first().isVisible().catch(() => false)) {
      // a live widget can go between the look and the tap (צפי swaps his question): a miss, not a failure
      try { await press(pg, a.tapIf); await after(); } catch (e) { console.log('  (gone before the tap: ' + a.tapIf + ')'); }
    }
    else console.log('  (skipped, not on this page: ' + a.tapIf + ')');
  }
  if (a.press) { // a button the phone layout keeps in a menu: pressed by script, no dot
    const ok = await pg.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, a.press);
    if (!ok) throw new Error('not on the page: ' + a.press);
    await settle(pg, 700);
  }
  if (a.type) { // typed slowly into a field (a reel that builds a trip then presses its button)
    const f = pg.locator(a.type.into).first();
    await f.scrollIntoViewIfNeeded({ timeout: 10000 });
    await f.click({ timeout: 10000 });
    await f.pressSequentially(a.type.text, { delay: a.type.delay || 140 });
  }
  if (a.waitFor) { // the live app working: a page, an element, or an element gone
    const w = a.waitFor, t0 = Date.now(), timeout = w.timeout || 60000;
    // `reload`: the page the app moves to by itself after this (listened for first, so a
    // quick navigation is not missed)
    const loaded = w.reload ? pg.waitForEvent('load', { timeout }) : null;
    if (w.url) await pg.waitForURL(new RegExp(w.url), { timeout, waitUntil: 'domcontentloaded' });
    if (w.sel) await pg.locator(w.sel).first().waitFor({ state: 'visible', timeout: Math.max(1000, timeout - (Date.now() - t0)) });
    if (w.gone) await pg.locator(w.gone).first().waitFor({ state: 'detached', timeout: Math.max(1000, timeout - (Date.now() - t0)) });
    if (loaded) await loaded;
    if (w.as) vars[w.as] = Math.round((Date.now() - (vars[w.since] || t0)) / 1000);
    console.log(`  waited ${((Date.now() - t0) / 1000).toFixed(1)}s for ${w.url || w.sel || w.gone}`);
  }
  if (a.mark) vars[a.mark] = Date.now(); // a clock to time the live work by
  if (a.addClass) await pg.evaluate((c) => document.body.classList.add(c), a.addClass);
  if (a.point) await point(pg, a.point);
  if (a.key) await pg.keyboard.press(a.key);
  if (a.wait) await pg.waitForTimeout(a.wait);
}

async function film(browser, id, spec, outDir) {
  const work = path.join(outDir, '.frames-' + id);
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: DPR, isMobile: true, hasTouch: true, locale: 'he-IL', userAgent: UA });
  await ctx.addInitScript(pageInit);
  const pg = await ctx.newPage();
  let shot = null;
  try {
    await shoot();
  } catch (e) {
    await pg.screenshot({ path: path.join(outDir, `fail-${id}.png`) }).catch(() => {});
    throw e;
  } finally {
    if (spec.cleanup) await cleanup(pg).catch((e) => console.error(`  cleanup failed: ${e.message} — delete this browser's test trip by hand`));
    await ctx.close();
  }
  return encode();

  async function shoot() {
  // the first page loads before filming starts, so the reel never opens on a blank screen
  await open(pg, spec.start);
  const cdp = await ctx.newCDPSession(pg);
  const frames = [];
  const vars = {};
  let filming = true;
  let beatNow = 0;
  const cuts = [];
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    if (filming) {
      const f = path.join(work, `f${String(frames.length).padStart(5, '0')}.jpg`);
      fs.writeFileSync(f, Buffer.from(data, 'base64'));
      frames.push({ f, t: metadata.timestamp, beat: beatNow });
    }
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const startCast = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W, maxHeight: H, everyNthFrame: 1 }).catch(() => {});
  pg.on('framenavigated', (fr) => { if (fr === pg.mainFrame()) startCast(); }); // a new document can end the cast
  // a page the app moved to by itself (the AI done, the trip made): the line comes back, still
  pg.on('load', () => { if (filming) show(pg, spec.beats[beatNow], vars, true).catch(() => {}); });
  await show(pg, spec.beats[0], {}, true); // the hook is on screen from the first frame (no fade-in)
  await pg.evaluate(() => { const s = document.getElementById('rl-say'); if (s) s.style.transition = 'none'; });
  await pg.waitForTimeout(50);
  await pg.evaluate(() => { const s = document.getElementById('rl-say'); if (s) s.style.transition = ''; });
  await startCast();

  const t0 = Date.now();
  for (const [i, beat] of spec.beats.entries()) {
    const bStart = Date.now();
    beatNow = i;
    await show(pg, beat, vars, i === 0);
    for (const a of beat.do || []) {
      // the live wait: `cut: true` opens a cut (its frames leave the reel), `keep: s` lets the
      // next s seconds of it through (`say` pops this beat's line again as it starts),
      // `cut: false` closes it. A cut can run on into the next beat.
      if (a.cut === true) { cuts.push({ from: frames.length, to: null, wins: [] }); continue; }
      if (a.cut === false) { const c = cuts[cuts.length - 1]; if (c && c.to == null) c.to = frames.length; continue; }
      if (a.keep) {
        const c = cuts[cuts.length - 1];
        if (a.say) await pg.evaluate(() => { const s = document.getElementById('rl-say'); if (s) { s.dataset.say = ''; s.classList.remove('on'); } }).catch(() => {});
        if (c && c.to == null) c.wins.push({ from: frames.length, keep: a.keep });
        if (a.say) await show(pg, beat, vars, false);
        continue;
      }
      const url = pg.url();
      await act(pg, a, vars);
      // the layer of a new page is empty: the same line again, still
      if (pg.url() !== url || a.open || a.waitFor) await show(pg, beat, vars, true);
    }
    const left = (beat.ms || 2500) - (Date.now() - bStart);
    if (left > 0) await pg.waitForTimeout(left);
    // a change on screen so the last moment of the beat is a frame of its own
    await pg.evaluate(() => { const l = document.getElementById('rl-layer'); if (l) l.style.opacity = l.style.opacity === '0.999' ? '1' : '0.999'; }).catch(() => {});
    console.log(`  beat ${i + 1}/${spec.beats.length}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await pg.waitForTimeout(250);
  filming = false;
  await cdp.send('Page.stopScreencast').catch(() => {});
  if (frames.length < 20) throw new Error(`only ${frames.length} frames were filmed`);
  for (const c of cuts) if (c.to == null) c.to = frames.length;
  shot = { frames, vars, cuts };
  }

  function encode() {
  const { frames, cuts } = shot;
  const cover = path.join(outDir, id, 'cover.jpg');
  const XF = 0.4; // the soft dissolve where a cut was, in seconds

  // which frames stay: all but those inside a cut, save the `keep` windows of that cut
  const stay = frames.map(() => true);
  for (const c of cuts) {
    let real = 0;
    for (let i = c.from; i < c.to && i < frames.length; i++) {
      const w = c.wins.find((w) => i >= w.from && w.from < frames.length && frames[i].t - frames[w.from].t < w.keep);
      if (!w) { stay[i] = false; if (i + 1 < frames.length) real += frames[i + 1].t - frames[i].t; }
    }
    console.log(`  cut: ${real.toFixed(1)}s of waiting left out, ${c.wins.length} piece(s) of it kept`);
  }
  // runs of frames that follow one another: each is a piece of real time
  const runs = [];
  for (let i = 0; i < frames.length; i++) {
    if (!stay[i]) continue;
    if (i > 0 && stay[i - 1] && runs.length) runs[runs.length - 1].push(i); else runs.push([i]);
  }
  const runLen = (r) => r.reduce((n, i, k) => n + (k + 1 < r.length ? frames[r[k + 1]].t - frames[i].t : 1 / 30), 0);
  const pieces = runs.filter((r, k) => runLen(r) >= 0.6 || runs.length === 1 || (k === runs.length - 1 && runLen(r) > XF));
  fs.mkdirSync(path.join(outDir, id), { recursive: true });

  // each piece at its real pace, 30 fps; a frame stays until the next one
  const segs = pieces.map((r, k) => {
    const lines = [];
    r.forEach((i, n) => {
      const next = n + 1 < r.length ? frames[r[n + 1]].t : null;
      const d = next != null ? Math.max(0.001, next - frames[i].t)
        : (k === pieces.length - 1 ? 0.4 : Math.min(0.5, i + 1 < frames.length ? Math.max(1 / 30, frames[i + 1].t - frames[i].t) : 1 / 30));
      lines.push(`file '${frames[i].f}'`, `duration ${d.toFixed(4)}`);
    });
    lines.push(`file '${frames[r[r.length - 1]].f}'`);
    const list = path.join(work, `list${k}.txt`);
    fs.writeFileSync(list, lines.join('\n') + '\n');
    const out = path.join(work, `seg${k}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
      '-vf', `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0x0e1026,fps=30,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-an', out]);
    let len = probeLen(out);
    // a piece in the middle (the planner, the build) can hang on one picture while the live
    // page is busy: every hang over a second is cut down to half a second, so nothing stalls
    if (k > 0 && k < pieces.length - 1) {
      const fz = freezes(out);
      const drop = fz.map(([a, b]) => [a + 0.5, b]).filter(([a, b]) => b - a > 0.2);
      const gone = drop.reduce((n, [a, b]) => n + b - a, 0);
      if (drop.length && len - gone >= 0.9) {
        const trimmed = path.join(work, `seg${k}t.mp4`);
        const not = drop.map(([a, b]) => `between(t,${a.toFixed(3)},${b.toFixed(3)})`).join('+');
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `select='not(${not})',setpts=N/30/TB,fps=30,format=yuv420p`,
          '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-an', trimmed]);
        console.log(`  piece ${k + 1}: ${gone.toFixed(1)}s of a still page left out`);
        return { out: trimmed, len: probeLen(trimmed) };
      }
    }
    return { out, len };
  });

  // the pieces joined by a soft dissolve, so the reel never jumps
  const mp4 = path.join(outDir, id, 'reel.mp4');
  const ins = segs.flatMap((s) => ['-i', s.out]);
  const fl = segs.map((s, k) => `[${k}:v]settb=AVTB,fps=30,format=yuv420p[s${k}]`);
  let last = 's0', off = 0;
  for (let k = 1; k < segs.length; k++) {
    off += segs[k - 1].len - XF;
    fl.push(`[${last}][s${k}]xfade=transition=fade:duration=${XF}:offset=${off.toFixed(3)}[x${k}]`);
    last = `x${k}`;
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins,
    '-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-filter_complex', fl.join(';'), '-map', `[${last}]`, '-map', `${segs.length}:a`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', mp4]);
  console.log(`  ${segs.length} piece(s): ${segs.map((s) => s.len.toFixed(1)).join(' + ')} s, dissolves of ${XF}s`);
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
}

const probeLen = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());

// the spans where a video holds one picture for a second or more, [start, end] in seconds
function freezes(f) {
  const r = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-vf', 'freezedetect=n=0.003:d=1', '-map', '0:v', '-f', 'null', '-'], { encoding: 'utf8' });
  const txt = (r.stderr || '') + (r.stdout || '');
  const st = [...txt.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => +m[1]);
  const en = [...txt.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => +m[1]);
  const len = probeLen(f);
  return st.map((a, i) => [a, en[i] != null ? en[i] : len]);
}

// Every trip this fresh browser made is a test trip of this run: delete them all, then
// check that none is left. The browser is a guest of its own, so nobody else's trip is
// in its list.
async function cleanup(pg) {
  if (!pg.url().startsWith(SITE)) await pg.goto(SITE + '/my', { waitUntil: 'domcontentloaded', timeout: 45000 });
  // TRIPMAKER is a top-level const of the page, not a property of window
  await pg.waitForFunction(() => typeof TRIPMAKER !== 'undefined' && !!TRIPMAKER.api, null, { timeout: 30000 });
  const r = await pg.evaluate(async () => {
    const mine = await TRIPMAKER.api('/api/my-trips').catch(() => []);
    const list = Array.isArray(mine) ? mine : [];
    let gone = 0;
    for (const t of list) { try { await TRIPMAKER.api('/api/trips/' + t.id, { method: 'DELETE' }); gone++; } catch (_) { /* counted below */ } }
    const left = await TRIPMAKER.api('/api/my-trips').catch(() => null);
    return { found: list.length, gone, left: Array.isArray(left) ? left.length : -1 };
  });
  console.log(`  cleanup: ${r.found} test trip(s) found, ${r.gone} deleted, ${r.left} left`);
  if (r.found === 0 && r.left === -1) return; // no identity yet: this browser made no trip
  if (r.left !== 0) throw new Error(`${r.left} test trip(s) still listed`);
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
