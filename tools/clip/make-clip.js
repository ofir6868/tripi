// Turns a TripMaker trip into a short vertical video (1080x1920, 30fps, H.264 + silent
// audio track) ready to upload as an Instagram Reel, a TikTok or a YouTube Short:
// an opening card with the trip's name, a smooth scroll down the trip's days, and a closing
// card that sends viewers to tripmaker.co.il.
//
// It only VIEWS a trip that already exists, so it costs no AI call and writes nothing:
// no guest, no trip, no like. Analytics are switched off for the visit (the same opt-out
// key the site honours, tm_analytics_optout) and the analytics hosts are blocked too, so
// the recording never shows up as a visitor. It publishes nothing anywhere.
//
// Usually run from GitHub: Actions → make-clip → Run workflow (the phone app works too);
// the mp4 and a ready caption come back as the run's artifact. Locally:
//   NODE_PATH=$(npm root -g) node tools/clip/make-clip.js [--trip 731502|<link>] [--pick 2]
//     [--hook "משפט פתיחה"] [--base https://tripmaker.co.il] [--out clips]
// Needs Playwright's chromium and ffmpeg on the PATH. With no --trip it takes the top
// public trip from the home page (--pick 2 takes the second one, and so on), preferring
// trips of up to 7 days, which show as a list rather than a calendar.
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith('--')) {
    const [k, v] = a.slice(2).split('=');
    args[k] = v !== undefined ? v : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[++i] : '1');
  }
}
const BASE = (args.base || 'https://tripmaker.co.il').replace(/\/+$/, '');
const OUT = path.resolve(args.out || 'clips');
const PICK = Math.max(1, parseInt(args.pick || '1', 10) || 1);
const HOOK = (args.hook || '').trim();
const SITE = 'tripmaker.co.il';

// Phone-shaped page at 2x, so a screenshot is exactly 1080 wide and every 960 CSS px is
// one 1920 px frame.
const W = 540, H = 960, DPR = 2, FW = W * DPR, FH = H * DPR;
const MAX_CSS_HEIGHT = 7000; // Chromium can't hand back a much taller bitmap
const FPS = 30, INTRO_S = 2.6, OUTRO_S = 3.2, SCROLL_PX_S = 520, SCROLL_MIN_S = 6, SCROLL_MAX_S = 20;
const ANALYTICS = /posthog|i\.posthog|_vercel\/(insights|speed-insights)|vitals\.vercel|googletagmanager|google-analytics/i;

const die = (msg) => { console.error('make-clip: ' + msg); process.exit(1); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function pickTrip(ctx) {
  if (args.trip) {
    const m = String(args.trip).match(/(\d{6})/);
    if (!m) die('--trip needs a 6-digit trip code or a trip link');
    // Look the trip up the way the home search does, to learn whether its owner made it public.
    const r = await ctx.request.get(`${BASE}/api/trips/search?q=${m[1]}`).catch(() => null);
    const found = r && r.ok() ? (await r.json().catch(() => []))[0] : null;
    return { ...(found || {}), share_code: m[1] };
  }
  const r = await ctx.request.get(`${BASE}/api/trips/suggested`);
  if (!r.ok()) die(`couldn't read the home page's trips (${r.status()})`);
  const trips = (await r.json()).filter((t) => t && t.share_code);
  if (!trips.length) die('the home page has no public trips to pick from; pass --trip');
  const short = trips.filter((t) => +t.days >= 2 && +t.days <= 7);
  const pool = short.length >= PICK ? short : trips;
  return pool[Math.min(PICK, pool.length) - 1];
}

function card(kind, t) {
  const bg = t.cover ? `linear-gradient(180deg,rgba(8,18,32,.55),rgba(8,18,32,.88)),${t.cover} center/cover` : 'linear-gradient(160deg,#0f2a44,#123a52 55%,#1d5a63)';
  const body = kind === 'intro'
    ? `<div class="hook">${esc(HOOK || 'המסלול המלא, יום אחרי יום')}</div>
       <div class="title">${esc(t.title)}</div>
       ${t.days ? `<div class="sub">${t.days} ימים${t.destination ? ` · ${esc(t.destination)}` : ''}</div>` : ''}`
    : `<div class="hook">רוצים מסלול כזה?</div>
       <div class="title">בונים אותו חינם</div>
       <div class="site">${SITE}</div>
       <div class="sub">קוד הטיול: <b dir="ltr">${esc(t.share_code)}</b></div>`;
  return `<div id="clip-card" dir="rtl" style="position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;
    justify-content:center;align-items:center;gap:22px;padding:56px 40px;text-align:center;color:#fff;background:${bg};
    font-family:var(--font-display, 'Assistant', sans-serif)">
    <style>
      #clip-card .hook{font-size:30px;font-weight:700;color:#ffc46b;letter-spacing:.2px}
      #clip-card .title{font-size:58px;font-weight:800;line-height:1.12;text-wrap:balance}
      #clip-card .sub{font-size:26px;opacity:.92;font-family:var(--font-body, 'Assistant', sans-serif)}
      #clip-card .site{font-size:40px;font-weight:800;direction:ltr;background:#ffb45f;color:#10233a;padding:10px 26px;border-radius:18px}
    </style>${body}</div>`;
}

function ffmpeg(argv) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...argv], { stdio: 'inherit' });
  if (r.error) die('ffmpeg is not installed or not on the PATH');
  if (r.status !== 0) die('ffmpeg failed');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true,
    locale: 'he-IL', timezoneId: 'Asia/Jerusalem',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 TripMakerClip',
  });
  await ctx.addInitScript(() => { try { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tm_ai_ok', '1'); } catch { /* storage off */ } });
  await ctx.route('**/*', (route) => (ANALYTICS.test(route.request().url()) ? route.abort() : route.continue()));

  const picked = await pickTrip(ctx);
  const code = picked.share_code;
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.warn('page error:', e.message));
  const resp = await page.goto(`${BASE}/trip/${code}`, { waitUntil: 'domcontentloaded' });
  if (!resp || resp.status() >= 400) die(`trip ${code} didn't open (${resp ? resp.status() : 'no answer'})`);
  await page.waitForSelector('#days-container .item-card:not(.skl-stop), #days-container .day-block', { timeout: 30000 })
    .catch(() => die(`trip ${code} opened but its days never showed`));
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // Walk down once so lazy pictures and maps load, then back to the top.
  const fullH = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < Math.min(fullH, MAX_CSS_HEIGHT + 960); y += 480) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(250);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);

  // Anything pinned to the screen (the action bar, toasts, prompts) would sit in the middle
  // of a full-page picture, so it goes; then measure what to film: the top down to the end
  // of the days.
  const meta = await page.evaluate(() => {
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).position === 'fixed') el.style.setProperty('visibility', 'hidden', 'important');
    }
    const days = document.getElementById('days-container');
    const bottom = days ? days.getBoundingClientRect().bottom + window.scrollY : document.documentElement.scrollHeight;
    const cover = document.getElementById('trip-cover');
    const bgImg = cover ? getComputedStyle(cover).backgroundImage : '';
    return {
      title: (document.getElementById('trip-title') || {}).textContent || document.title,
      days: document.querySelectorAll('#days-container .day-block').length,
      bottom: Math.ceil(bottom + 24),
      cover: /^url\(/.test(bgImg) ? bgImg : '',
    };
  });
  const trip = { ...picked, ...meta, title: (meta.title || picked.title || '').replace(/\s+/g, ' ').trim(), days: picked.days || meta.days };
  const filmH = Math.max(H, Math.min(meta.bottom, MAX_CSS_HEIGHT));

  const work = fs.mkdtempSync(path.join(OUT, '.work-'));
  const tall = path.join(work, 'tall.png'), intro = path.join(work, 'intro.png'), outro = path.join(work, 'outro.png');
  await page.screenshot({ path: tall, fullPage: true, clip: { x: 0, y: 0, width: W, height: filmH } });

  for (const [kind, file] of [['intro', intro], ['outro', outro]]) {
    await page.evaluate((html) => {
      const old = document.getElementById('clip-card');
      if (old) old.remove();
      document.body.insertAdjacentHTML('beforeend', html);
      window.scrollTo(0, 0);
    }, card(kind, trip));
    await page.waitForTimeout(kind === 'intro' && trip.cover ? 900 : 300);
    await page.screenshot({ path: file });
  }
  await browser.close();

  // Scroll speed is fixed so text stays readable; a long trip is cut at SCROLL_MAX_S.
  const travel = filmH * DPR - FH;
  const scrollS = Math.min(SCROLL_MAX_S, Math.max(SCROLL_MIN_S, travel / (SCROLL_PX_S * DPR) + 1));
  const speed = travel > 0 ? travel / Math.max(1, scrollS - 1) : 0;
  const total = INTRO_S + scrollS + OUTRO_S;
  const mp4 = path.join(OUT, `tripmaker-${code}.mp4`);
  const fit = `scale=${FW}:${FH}:force_original_aspect_ratio=decrease,pad=${FW}:${FH}:(ow-iw)/2:(oh-ih)/2:color=0x0f2a44,setsar=1,fps=${FPS},format=yuv420p`;
  ffmpeg([
    '-loop', '1', '-framerate', String(FPS), '-t', String(INTRO_S), '-i', intro,
    '-loop', '1', '-framerate', String(FPS), '-t', String(scrollS), '-i', tall,
    '-loop', '1', '-framerate', String(FPS), '-t', String(OUTRO_S), '-i', outro,
    '-f', 'lavfi', '-t', String(total), '-i', 'anullsrc=r=44100:cl=stereo',
    '-filter_complex',
    `[0:v]${fit},fade=t=in:st=0:d=0.35[a];` +
    // hold the top for half a second, glide down at an even pace, stop at the end of the days
    `[1:v]crop=w=${FW}:h=${FH}:x=0:y='min(max(0,t-0.5)*${speed.toFixed(2)},ih-${FH})',${fit}[b];` +
    `[2:v]${fit},fade=t=out:st=${(OUTRO_S - 0.4).toFixed(2)}:d=0.4[c];` +
    '[a][b][c]concat=n=3:v=1:a=0[v]',
    '-map', '[v]', '-map', '3:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-r', String(FPS), '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart', mp4,
  ]);
  fs.copyFileSync(intro, path.join(OUT, `tripmaker-${code}-cover.png`));
  fs.rmSync(work, { recursive: true, force: true });

  // A ready caption with a tagged link, so a visit from the clip shows up in analytics.
  const link = `https://${SITE}/trip/${code}?utm_source=social&utm_medium=video&utm_campaign=trip_clip`;
  const caption = [
    `${trip.title}${trip.days ? ` · ${trip.days} ימים` : ''}`,
    '',
    'המסלול המלא, יום אחרי יום, פתוח לכולם. רוצים כזה לטיול שלכם? בונים אותו חינם ב-TripMaker.',
    '',
    `הקישור למסלול: ${link}`,
    '',
    '#טיול #טיולים #תכנוןטיול #מסלולטיול #טיולבחול',
  ].join('\n');
  fs.writeFileSync(path.join(OUT, `tripmaker-${code}-caption.txt`), caption + '\n');
  // Someone else's trip that isn't public may only be shared with its owner's consent.
  const notPublic = trip.is_public !== true;
  console.log(JSON.stringify({ video: mp4, code, title: trip.title, seconds: +total.toFixed(1), public: !notPublic }));
  if (notPublic) console.warn(`make-clip: trip ${code} is not marked public — post it only if it's yours or its owner agreed`);
})().catch((e) => die(e && e.stack ? e.stack : String(e)));
