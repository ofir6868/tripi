// Instagram posts for @tripmaker.co.il, rendered from the site's own content.
//
// Every slide is an HTML page in one design system ("dusk road", the site's own tokens:
// night indigo, a sunset accent, a teal for information, Rubik over Assistant) shot by
// Playwright's chromium at 540x675 CSS px and 2x, i.e. exactly 1080x1350 — Instagram's
// 4:5 portrait, the size that takes the most room in the feed.
//
// The words come from the destination guides (lib/seo-guides.js): the itinerary, the
// facts box, the "mistakes" list — text that was already checked for the guide pages.
// The photos are the guide's own free-licensed ones (Unsplash / Pexels licenses: free
// for commercial use, no attribution required), fetched by the browser at shot time.
//
// It renders and writes files. It publishes nothing: posting is a person's yes.
//
//   NODE_PATH=$(npm root -g) node tools/social/make-post.js --out social-out \
//     --post intro --post budapest:itinerary --post rome:mistakes
//
// Each post becomes <out>/<id>/01.jpg … and <out>/<id>/caption.txt, plus <out>/index.json.
// Kinds: intro | <slug>:itinerary | <slug>:mistakes | <slug>:facts, or an illustrated post
// from ai-posts.js by its id (meet-tzafi, budapest-3days, too-many-tabs); those need the
// drawing chain of ai-art.js (Cloudflare with CF_ACCOUNT_ID / CF_AI_TOKEN, then fallbacks).
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const { GUIDES } = require(path.join(ROOT, 'lib', 'seo-guides.js'));
const PHOTOS = require(path.join(ROOT, 'lib', 'seo-guide-photos.js'));
const { BY_SLUG } = require(path.join(ROOT, 'lib', 'seo.js'));
const { POSTS: AI_POSTS, MASCOT, scene } = require('./ai-posts.js');
const MONTHS = require(path.join(ROOT, 'lib', 'seo-months.js'));
const { MONTH_SCENES } = require(path.join(ROOT, 'tools', 'site-art', 'draw.js'));
const { draw } = require('./ai-art.js');
const { shoot } = require('./app-shots.js');

const W = 540, H = 675, DPR = 2;
const SITE = 'tripmaker.co.il';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '');

// ---------------------------------------------------------------------------------------
// Photos: one URL per destination, sized for a 4:5 slide (cropped by the CDN, not by us).
const sized = (src, w = 1080, h = 1350) => {
  if (!src) return null;
  if (src.includes('images.unsplash.com')) return src.split('?')[0] + `?auto=format&fit=crop&w=${w}&h=${h}&q=80`;
  if (src.includes('images.pexels.com')) return src.split('?')[0] + `?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;
  return src;
};
function photosOf(slug) {
  const g = GUIDES[slug] || {};
  const d = BY_SLUG.get(slug) || {};
  const out = [];
  const push = (src, alt) => { if (src && !out.some((p) => p.src.split('?')[0] === src.split('?')[0])) out.push({ src, alt: alt || '' }); };
  (g.sections || []).forEach((s, i) => {
    const img = s.img || (PHOTOS[slug] || {})[i];
    if (img) push(img.src, img.alt);
  });
  if (g.hero) push(g.hero, d.dest);
  (g.gallery || []).forEach((p) => push(p.src || p.img || p, p.alt));
  if (d.image) push(d.image, d.dest);
  return out.map((p) => ({ ...p, src: sized(p.src) }));
}

// ---------------------------------------------------------------------------------------
// The design system.
const FONT_DIR = 'file://' + path.join(ROOT, 'public', 'fonts') + '/';
const ICON = fs.readFileSync(path.join(ROOT, 'public', 'icon.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;

const CSS = `
@font-face { font-family: Rubik; src: url(${FONT_DIR}rubik-var-hebrew.woff2) format('woff2'); font-weight: 300 900; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; src: url(${FONT_DIR}rubik-var-latin.woff2) format('woff2'); font-weight: 300 900; }
@font-face { font-family: Assistant; src: url(${FONT_DIR}assistant-hebrew.woff2) format('woff2'); font-weight: 200 800; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Assistant; src: url(${FONT_DIR}assistant-latin.woff2) format('woff2'); font-weight: 200 800; }
:root {
  --ink0: #070811; --ink: #0c0e1c; --ink2: #15182b; --ink3: #1f233c;
  --paper: #f6f5fb; --dim: #b2b4ca; --amber: #ff964a; --amber2: #ff6840; --soft: #ffc496; --mint: #5cdec8;
  --grad: linear-gradient(135deg, #ffb45f 0%, #ff964a 45%, #ff6840 100%);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ink); }
body { font-family: Assistant, sans-serif; color: var(--paper); direction: rtl; -webkit-font-smoothing: antialiased; }
.slide { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ink); }
.photo { position: absolute; inset: 0; background-size: cover; background-position: center; filter: saturate(1.12) contrast(1.06); }
.blur { position: absolute; inset: -60px; background-size: cover; background-position: center; filter: blur(38px) saturate(1.35) brightness(.42); transform: scale(1.1); }
.glow { position: absolute; inset: 0; background:
  radial-gradient(420px 420px at 88% 8%, rgba(255,120,60,.28), transparent 70%),
  radial-gradient(380px 380px at 6% 92%, rgba(92,222,200,.16), transparent 70%); }
.grain { position: absolute; inset: 0; background-image: ${GRAIN}; opacity: .07; mix-blend-mode: overlay; pointer-events: none; }
.scrim-b { position: absolute; inset: 0; background: linear-gradient(to top, rgba(7,8,17,.96) 0%, rgba(7,8,17,.78) 30%, rgba(7,8,17,.18) 58%, rgba(7,8,17,0) 72%); }
.scrim-t { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(7,8,17,.62) 0%, rgba(7,8,17,0) 22%); }
.top { position: absolute; top: 26px; right: 28px; left: 28px; display: flex; align-items: center; justify-content: space-between; z-index: 5; }
.brand { display: flex; align-items: center; gap: 9px; font-family: Rubik; font-weight: 700; font-size: 16px; letter-spacing: .2px; }
.brand svg { width: 30px; height: 30px; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,.35); }
.dots { display: flex; gap: 5px; direction: rtl; }
.dots i { width: 6px; height: 6px; border-radius: 3px; background: rgba(246,245,251,.32); }
.dots i.on { width: 18px; background: var(--amber); }
.content { position: absolute; right: 34px; left: 34px; bottom: 40px; z-index: 4; }
.eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px 7px 14px; border-radius: 999px;
  background: rgba(246,245,251,.12); border: 1px solid rgba(246,245,251,.2); backdrop-filter: blur(10px);
  font-family: Rubik; font-weight: 600; font-size: 13.5px; color: var(--paper); }
.eyebrow b { width: 7px; height: 7px; border-radius: 50%; background: var(--amber); box-shadow: 0 0 10px var(--amber); }
.mega { font-family: Rubik; font-weight: 900; font-size: 84px; line-height: .98; letter-spacing: -1.5px; margin-top: 14px; text-shadow: 0 6px 30px rgba(0,0,0,.35); }
.h1 { font-family: Rubik; font-weight: 800; font-size: 44px; line-height: 1.06; letter-spacing: -.6px; }
.h2 { font-family: Rubik; font-weight: 800; font-size: 34px; line-height: 1.1; letter-spacing: -.4px; }
.accent { background: var(--grad); -webkit-background-clip: text; background-clip: text; color: transparent; }
.h1, .h2, .mega, .lead, .fact .v { text-wrap: balance; }
.lead { font-size: 21px; line-height: 1.38; color: rgba(246,245,251,.9); margin-top: 12px; font-weight: 500; }
.small { font-size: 15px; color: var(--dim); }
.swipe { margin-top: 20px; display: inline-flex; align-items: center; gap: 10px; font-family: Rubik; font-weight: 600; font-size: 15px; color: var(--paper); }
.swipe span { display: inline-grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--grad); color: #1d0c02; font-size: 17px; font-weight: 800; letter-spacing: 1px; box-shadow: 0 6px 18px rgba(255,104,64,.45); }
.card { background: rgba(21,24,43,.72); border: 1px solid rgba(246,245,251,.1); border-radius: 22px; backdrop-filter: blur(14px);
  box-shadow: 0 1px 0 rgba(246,245,251,.06) inset, 0 18px 40px -16px rgba(0,0,0,.7); }
.pill { display: inline-block; padding: 5px 13px; border-radius: 999px; background: var(--grad); color: #1d0c02; font-family: Rubik; font-weight: 800; font-size: 14px; }
.pill.mint { background: rgba(92,222,200,.16); color: var(--mint); border: 1px solid rgba(92,222,200,.35); }
.foot { position: absolute; bottom: 18px; left: 0; right: 0; text-align: center; font-family: Rubik; font-weight: 500; font-size: 12.5px; color: rgba(178,180,202,.75); letter-spacing: .6px; z-index: 5; direction: ltr; }
.num { font-family: Rubik; font-weight: 900; }
.ltr { direction: ltr; unicode-bidi: isolate; display: inline-block; }

/* day slide */
.dayphoto { position: absolute; top: 0; left: 0; right: 0; height: 330px; background-size: cover; background-position: center; filter: saturate(1.12) contrast(1.06); }
.dayphoto::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, var(--ink) 0%, rgba(12,14,28,.35) 35%, rgba(12,14,28,0) 60%), linear-gradient(to bottom, rgba(7,8,17,.55), rgba(7,8,17,0) 30%); }
.where { position: absolute; top: 278px; right: 34px; z-index: 4; display: inline-flex; gap: 7px; align-items: center; font-size: 13.5px; font-weight: 600; color: rgba(246,245,251,.86); }
.where svg { width: 14px; height: 14px; }
.daynum { position: absolute; left: 26px; top: 214px; font-family: Rubik; font-weight: 900; font-size: 118px; line-height: 1; letter-spacing: -4px;
  color: transparent; -webkit-text-stroke: 2px rgba(255,150,74,.55); z-index: 3; direction: ltr; }
.daybody { position: absolute; top: 330px; right: 34px; left: 34px; z-index: 4; }
.daybody .h1 { margin-top: 12px; }
.daybody .lead { font-size: 20px; margin-top: 12px; }
.stops { margin-top: 18px; display: grid; gap: 0; position: relative; }
.stops::before { content: ''; position: absolute; right: 5px; top: 14px; bottom: 14px; border-right: 2px dashed rgba(255,150,74,.4); }
.stop { display: flex; align-items: center; gap: 14px; font-size: 18.5px; font-weight: 700; color: rgba(246,245,251,.94); padding: 7px 0; line-height: 1.25; }
.stop i { width: 12px; height: 12px; border-radius: 50%; background: var(--amber); flex: none; box-shadow: 0 0 0 5px rgba(255,150,74,.18); position: relative; z-index: 1; }
.big .h1 { font-size: 58px; line-height: 1.02; }
.big .stop { font-size: 23px; padding: 11px 0; }
.big .stop i { width: 14px; height: 14px; }
.big .stops::before { right: 6px; }
.big .lead { font-size: 24px; }
.track { position: absolute; bottom: 46px; right: 34px; left: 34px; display: flex; gap: 6px; z-index: 4; }
.track i { flex: 1; height: 4px; border-radius: 2px; background: rgba(246,245,251,.14); }
.track i.done { background: var(--grad); }

/* facts slide */
.facts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 22px; }
.fact { padding: 16px 16px 15px; }
.fact .k { font-size: 13.5px; color: var(--dim); font-weight: 600; }
.fact .v { font-family: Rubik; font-weight: 700; font-size: 19px; line-height: 1.22; margin-top: 6px; }
.tip { margin-top: 14px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start; border-right: 3px solid var(--mint); border-radius: 16px; }
.tip p { font-size: 16.5px; line-height: 1.4; font-weight: 500; }
.tip .tag { flex: none; font-family: Rubik; font-weight: 800; font-size: 12.5px; color: var(--mint); margin-top: 2px; }

/* list slide */
.list { margin-top: 20px; display: grid; gap: 11px; }
.li { display: flex; gap: 14px; align-items: flex-start; padding: 13px 16px; }
.li .n { flex: none; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; background: var(--grad); color: #1d0c02; font-family: Rubik; font-weight: 900; font-size: 16px; }
.li p { font-size: 16.5px; line-height: 1.36; font-weight: 600; }
.li p em { font-style: normal; color: var(--dim); font-weight: 500; }

/* cta */
.phone { position: absolute; top: 92px; right: 50%; transform: translateX(50%) rotate(-2.5deg); width: 300px; padding: 16px; z-index: 3; }
.phone .ph-h { display: flex; justify-content: space-between; align-items: center; }
.phone .ph-t { font-family: Rubik; font-weight: 800; font-size: 18px; }
.phone .code { font-family: Rubik; font-weight: 800; font-size: 13px; color: var(--amber); direction: ltr; }
.phone .tabs { display: flex; gap: 6px; margin: 12px 0 10px; }
.phone .tabs span { font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: rgba(246,245,251,.08); color: var(--dim); }
.phone .tabs span.on { background: var(--grad); color: #1d0c02; }
.row { display: flex; gap: 10px; align-items: center; padding: 9px 0; border-top: 1px solid rgba(246,245,251,.07); }
.row .t { font-family: Rubik; font-weight: 700; font-size: 12.5px; color: var(--mint); width: 40px; direction: ltr; text-align: right; }
.row .x { font-size: 14px; font-weight: 700; flex: 1; }
.row .m { font-size: 11.5px; color: var(--dim); }
.url { display: inline-block; direction: ltr; font-family: Rubik; font-weight: 800; font-size: 26px; padding: 10px 22px; border-radius: 16px; background: var(--grad); color: #1d0c02; box-shadow: 0 10px 30px rgba(255,104,64,.4); }
.checks { display: flex; gap: 8px; justify-content: center; margin-top: 16px; flex-wrap: wrap; }
.checks span { font-size: 14px; font-weight: 700; padding: 6px 12px; border-radius: 999px; background: rgba(246,245,251,.08); border: 1px solid rgba(246,245,251,.12); }
.center { text-align: center; }
.save { margin-top: 14px; font-size: 15px; color: var(--dim); font-weight: 600; }

/* intro collage */
.collage { position: absolute; top: 78px; left: 0; right: 0; height: 240px; z-index: 2; }
.collage .c { position: absolute; width: 162px; height: 212px; border-radius: 22px; background-size: cover; background-position: center;
  box-shadow: 0 22px 50px -12px rgba(0,0,0,.8); border: 3px solid rgba(246,245,251,.9); }
.collage .c span { position: absolute; bottom: 10px; right: 10px; font-family: Rubik; font-weight: 700; font-size: 12.5px; padding: 4px 10px; border-radius: 999px; background: rgba(7,8,17,.66); backdrop-filter: blur(6px); }
.chips { display: grid; gap: 12px; margin-top: 24px; }
.chip { display: flex; align-items: center; gap: 12px; padding: 15px 18px; font-size: 19px; font-weight: 700; }
.chip svg { width: 20px; height: 20px; flex: none; }
.bigcode { font-family: Rubik; font-weight: 900; font-size: 74px; letter-spacing: 4px; direction: ltr; text-align: center; margin: 18px 0 6px; }
/* illustrated (AI art) slides */
.art { position: absolute; inset: 0; background-size: cover; background-position: center; }
.scrim-art { position: absolute; inset: 0; background: linear-gradient(to top, rgba(7,8,17,.94) 0%, rgba(7,8,17,.72) 24%, rgba(7,8,17,.2) 46%, rgba(7,8,17,0) 58%),
  linear-gradient(to bottom, rgba(7,8,17,.45) 0%, rgba(7,8,17,0) 18%); }
.art.split { bottom: auto; height: 452px; background-position: center 42%; }
.scrim-split { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(7,8,17,.45) 0%, rgba(7,8,17,0) 16%, rgba(7,8,17,0) 52%, var(--ink) 67%, var(--ink) 100%); }
.bpill { display: flex; align-items: center; gap: 8px; padding: 5px 14px 5px 6px; border-radius: 999px; background: rgba(7,8,17,.55); border: 1px solid rgba(246,245,251,.18);
  backdrop-filter: blur(10px); font-family: Rubik; font-weight: 800; font-size: 15px; direction: ltr; }
.bpill svg { width: 26px; height: 26px; border-radius: 8px; }
.hcontent { position: absolute; right: 26px; left: 26px; bottom: 34px; z-index: 4; text-align: center; }
.kick { display: inline-block; padding: 6px 16px; border-radius: 999px; background: var(--grad); color: #1d0c02; font-family: Rubik; font-weight: 900; font-size: 16px;
  box-shadow: 0 8px 24px rgba(255,104,64,.45); margin-bottom: 10px; }
.htitle { font-family: Rubik; font-weight: 900; line-height: 1.02; letter-spacing: -.8px; color: #fff; text-wrap: balance;
  -webkit-text-stroke: 9px #0b0d1a; paint-order: stroke fill; text-shadow: 0 6px 0 rgba(7,8,17,.55), 0 16px 40px rgba(0,0,0,.55); }
.htitle .hi { color: #ffbe5c; }
.hsub { display: inline-block; margin-top: 16px; padding: 10px 22px; border-radius: 999px; background: #fffaf2; color: #10132a; font-family: Rubik; font-weight: 800;
  font-size: 19px; box-shadow: 0 10px 30px rgba(0,0,0,.45), 0 0 0 3px rgba(11,13,26,.9); text-wrap: balance; }
.hlist { margin: 16px auto 0; display: grid; gap: 8px; max-width: 420px; text-align: right; }
.hlist div { display: flex; align-items: center; gap: 12px; padding: 10px 16px; border-radius: 16px; background: rgba(12,14,28,.72); border: 1px solid rgba(246,245,251,.14);
  backdrop-filter: blur(12px); font-family: Rubik; font-weight: 700; font-size: 18.5px; }
.hlist i { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-style: normal; background: var(--grad); color: #1d0c02; font-weight: 900; font-size: 14px; }
.hswipe { margin-top: 14px; font-family: Rubik; font-weight: 700; font-size: 15px; color: rgba(246,245,251,.9); }
.hswipe .sw { margin-inline-start: 6px; letter-spacing: 2px; opacity: .85; }
.hurl { display: inline-block; margin-top: 18px; direction: ltr; font-family: Rubik; font-weight: 900; font-size: 28px; padding: 12px 28px; border-radius: 18px; background: var(--grad);
  color: #1d0c02; box-shadow: 0 12px 34px rgba(255,104,64,.5), 0 0 0 3px rgba(11,13,26,.9); }
/* a slide with the real app in a phone (app-shots.js): words on top, the phone below */
.scrim-top { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(7,8,17,.9) 0%, rgba(7,8,17,.62) 26%, rgba(7,8,17,0) 48%); }
.ptop { position: absolute; top: 64px; right: 24px; left: 24px; z-index: 4; text-align: center; }
.ptop .hsub { margin-top: 12px; font-size: 17px; padding: 8px 18px; }
.iphone { position: absolute; bottom: -62px; width: 232px; height: 502px; border-radius: 40px; padding: 8px; z-index: 3;
  background: linear-gradient(145deg, #2a2d3e, #0b0d1a 40%, #1a1c2b); box-shadow: 0 34px 70px rgba(0,0,0,.62), 0 0 0 1.5px rgba(255,255,255,.16), inset 0 0 0 1px rgba(255,255,255,.08); }
.iphone.left { left: 34px; transform: rotate(-4deg); }
.iphone.right { right: 34px; transform: rotate(4deg); }
.iphone.center { left: 50%; margin-left: -116px; }
.iphone .scr { width: 100%; height: 100%; border-radius: 32px; overflow: hidden; display: flex; flex-direction: column; background: #0b0d1a; }
.iphone .sbar { flex: none; height: 30px; display: flex; align-items: center; justify-content: space-between; padding: 4px 22px 0; direction: ltr;
  font-family: Rubik; font-weight: 700; font-size: 11.5px; color: #f6f5fb; }
.iphone .sbar i { font-style: normal; letter-spacing: 1px; font-size: 10px; }
.iphone img { flex: 1; min-height: 0; width: 100%; object-fit: cover; object-position: top; display: block; }
.iphone .island { position: absolute; top: 14px; left: 50%; width: 66px; height: 19px; margin-left: -33px; background: #000; border-radius: 12px; }
.hchips { display: flex; gap: 8px; justify-content: center; margin-top: 14px; flex-wrap: wrap; }
.hchips span { font-family: Rubik; font-size: 15px; font-weight: 700; padding: 6px 14px; border-radius: 999px; background: rgba(12,14,28,.72); border: 1px solid rgba(246,245,251,.2); backdrop-filter: blur(8px); }
`;

const PIN = '<svg viewBox="0 0 24 24" fill="#ff964a"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
const SPARK = '<svg viewBox="0 0 24 24" fill="#5cdec8"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z"/></svg>';

const top = (i, n) => `<div class="top"><div class="brand">${ICON}<span>טריפ מייקר</span></div>
  <div class="dots">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div>`;
const foot = () => `<div class="foot">${SITE}</div>`;
const page = (body) => `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;
const bgPhoto = (src) => `<div class="photo" style="background-image:url('${esc(src)}')"></div>`;
const bgBlur = (src) => src ? `<div class="blur" style="background-image:url('${esc(src)}')"></div><div class="glow"></div>` : '<div class="glow"></div>';

// ---------------------------------------------------------------------------------------
// Slide templates. Each returns the inner HTML of one .slide.
const T = {
  cover({ photo, eyebrow, title, accent, lead, swipe = 'החליקו למסלול' }, i, n) {
    return `${bgPhoto(photo)}<div class="scrim-t"></div><div class="scrim-b"></div>${top(i, n)}
      <div class="content">
        <span class="eyebrow"><b></b>${esc(eyebrow)}</span>
        <div class="mega">${esc(title)}</div>
        ${accent ? `<div class="h2 accent" style="margin-top:8px">${esc(accent)}</div>` : ''}
        ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
        <div class="swipe"><span>‹ ›</span>${esc(swipe)}</div>
      </div><div class="grain"></div>`;
  },
  day({ photo, blur, where, label, title, text, stops, step, steps }, i, n) {
    const head = photo
      ? `<div class="dayphoto" style="background-image:url('${esc(photo)}')"></div>${where ? `<div class="where">${PIN}${esc(where)}</div>` : ''}`
      : bgBlur(blur);
    return `${head}${top(i, n)}
      <div class="daynum" ${photo ? '' : 'style="top:78px;font-size:150px"'}>${String(step).padStart(2, '0')}</div>
      <div class="daybody${photo ? '' : ' big'}" ${photo ? '' : 'style="top:auto;bottom:92px"'}>
        <span class="pill">${esc(label)}</span>
        <div class="h1">${esc(title)}</div>
        ${stops && stops.length ? `<div class="stops">${stops.map((s) => `<div class="stop"><i></i>${esc(s)}</div>`).join('')}</div>` : `<p class="lead">${esc(text)}</p>`}
      </div>
      <div class="track">${Array.from({ length: steps }, (_, k) => `<i class="${k < step ? 'done' : ''}"></i>`).join('')}</div>
      ${foot()}<div class="grain"></div>`;
  },
  facts({ blur, title, facts, tip }, i, n) {
    return `${bgBlur(blur)}${top(i, n)}
      <div class="content" style="top:96px;bottom:auto">
        <span class="pill mint">לפני שטסים</span>
        <div class="h1" style="margin-top:12px">${esc(title)}</div>
        <div class="facts">${facts.map(([k, v]) => `<div class="fact card"><div class="k">${esc(k)}</div><div class="v">${esc(v)}</div></div>`).join('')}</div>
        ${tip ? `<div class="tip card"><span class="tag">טיפ</span><p>${esc(tip)}</p></div>` : ''}
      </div>${foot()}<div class="grain"></div>`;
  },
  list({ blur, kicker, title, items }, i, n) {
    return `${bgBlur(blur)}${top(i, n)}
      <div class="content" style="top:96px;bottom:auto">
        <span class="pill">${esc(kicker)}</span>
        <div class="h1" style="margin-top:12px">${esc(title)}</div>
        <div class="list">${items.map((t, k) => {
          const [a, ...b] = String(t).split(/(?<=\.)\s/);
          return `<div class="li card"><span class="n">${k + 1}</span><p>${esc(a)}${b.length ? ` <em>${esc(b.join(' '))}</em>` : ''}</p></div>`;
        }).join('')}</div>
      </div>${foot()}<div class="grain"></div>`;
  },
  cta({ blur, title, accent, trip, lead }, i, n) {
    const rows = (trip.rows || []).map((r) => `<div class="row"><span class="t">${esc(r[0])}</span><span class="x">${esc(r[1])}</span><span class="m">${esc(r[2] || '')}</span></div>`).join('');
    return `${bgBlur(blur)}${top(i, n)}
      <div class="phone card">
        <div class="ph-h"><span class="ph-t">${esc(trip.name)}</span><span class="code">#${esc(trip.code || '482 913')}</span></div>
        <div class="tabs">${(trip.tabs || ['יום 1', 'יום 2', 'יום 3']).map((t, k) => `<span class="${k === 0 ? 'on' : ''}">${esc(t)}</span>`).join('')}</div>
        ${rows}
      </div>
      <div class="content center">
        <div class="h1">${esc(title)}${accent ? `<br><span class="accent">${esc(accent)}</span>` : ''}</div>
        ${lead ? `<p class="lead" style="font-size:18px">${esc(lead)}</p>` : ''}
        <div style="margin-top:18px"><span class="url">${SITE}</span></div>
        <div class="checks"><span>חינם לגמרי</span><span>בלי הרשמה</span><span>בעברית</span></div>
        <div class="save">שמרו את הפוסט לטיול הבא</div>
      </div><div class="grain"></div>`;
  },
  collage({ photos, title, accent, lead }, i, n) {
    const pos = [
      'right:44px;top:26px;transform:rotate(6deg)',
      'right:189px;top:0;transform:rotate(-2deg);z-index:2',
      'left:44px;top:30px;transform:rotate(-7deg)',
    ];
    return `<div class="glow"></div>${top(i, n)}
      <div class="collage">${photos.slice(0, 3).map((p, k) => `<div class="c" style="${pos[k]};background-image:url('${esc(p.src)}')"><span>${esc(p.label)}</span></div>`).join('')}</div>
      <div class="content">
        <span class="eyebrow"><b></b>מתכנן טיולים AI · בחינם</span>
        <div class="mega" style="font-size:64px">${title.split('\n').map(esc).join('<br>')}</div>
        <div class="mega accent" style="font-size:64px;margin-top:0">${esc(accent)}</div>
        <p class="lead">${esc(lead)}</p>
        <div class="swipe"><span>‹ ›</span>איך זה עובד</div>
      </div><div class="grain"></div>`;
  },
  chips({ blur, step, title, lead, chips }, i, n) {
    return `${bgBlur(blur)}${top(i, n)}
      <div class="daynum" style="top:72px;font-size:112px">${String(step).padStart(2, '0')}</div>
      <div class="content" style="top:196px;bottom:auto">
        <div class="h1">${esc(title)}</div>
        <p class="lead">${esc(lead)}</p>
        <div class="chips">${chips.map((c) => `<div class="chip card">${SPARK}${esc(c)}</div>`).join('')}</div>
      </div>${foot()}<div class="grain"></div>`;
  },
  plan({ blur, step, title, lead, trip }, i, n) {
    const rows = trip.rows.map((r) => `<div class="row" style="padding:12px 0"><span class="t" style="font-size:14px;width:48px">${esc(r[0])}</span><span class="x" style="font-size:17px">${esc(r[1])}</span><span class="m" style="font-size:13px">${esc(r[2] || '')}</span></div>`).join('');
    return `${bgBlur(blur)}${top(i, n)}
      <div class="daynum" style="top:72px;font-size:112px">${String(step).padStart(2, '0')}</div>
      <div class="content" style="top:196px;bottom:auto">
        <div class="h1">${esc(title)}</div>
        <p class="lead">${esc(lead)}</p>
        <div class="card" style="margin-top:20px;padding:18px 20px">
          <div class="ph-h" style="display:flex;justify-content:space-between;align-items:center"><span style="font-family:Rubik;font-weight:800;font-size:20px">${esc(trip.name)}</span><span style="font-family:Rubik;font-weight:700;font-size:13px;color:var(--dim)">${esc(trip.meta)}</span></div>
          <div style="margin-top:10px">${rows}</div>
          ${trip.money ? `<div style="margin-top:10px;font-size:14.5px;font-weight:700;color:var(--mint)">${esc(trip.money)}</div>` : ''}
        </div>
      </div>${foot()}<div class="grain"></div>`;
  },
  code({ blur, step, title, lead, code, bullets }, i, n) {
    return `${bgBlur(blur)}${top(i, n)}
      <div class="daynum" style="top:72px;font-size:112px">${String(step).padStart(2, '0')}</div>
      <div class="content" style="top:196px;bottom:auto">
        <div class="h1">${esc(title)}</div>
        <p class="lead">${esc(lead)}</p>
        <div class="card" style="margin-top:22px;padding:18px 20px 22px">
          <div class="small center" style="font-weight:700">קוד הטיול</div>
          <div class="bigcode accent">${esc(code)}</div>
        </div>
        <div class="chips" style="margin-top:14px">${bullets.map((c) => `<div class="chip card" style="font-size:17px;padding:13px 16px">${SPARK}${esc(c)}</div>`).join('')}</div>
      </div>${foot()}<div class="grain"></div>`;
  },
};

// Illustrated slides: the art fills the frame, the words sit on its darker bottom third.
const htop = (i, n) => `<div class="top"><div class="bpill">${ICON}<span>TripMaker</span></div>
  ${n > 1 ? `<div class="dots">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
const tsize = (t) => { const l = String(t).length; return l <= 10 ? 70 : l <= 16 ? 60 : l <= 24 ? 50 : 44; };
const hiTitle = (title, hi) => {
  const t = String(title), k = hi ? t.indexOf(hi) : -1;
  return k < 0 ? esc(t) : `${esc(t.slice(0, k))}<span class="hi">${esc(hi)}</span>${esc(t.slice(k + hi.length))}`;
};
Object.assign(T, {
  hero({ art, kicker, title, hi, sub, list, swipe }, i, n) {
    const size = tsize(title) - (list ? 8 : 0);
    // with a list, the picture takes the top and the list the bottom, so the list never covers צפי
    const pic = list
      ? `<div class="art split" style="background-image:url('${esc(art)}')"></div><div class="scrim-split"></div>`
      : `<div class="art" style="background-image:url('${esc(art)}')"></div><div class="scrim-art"></div>`;
    return `${pic}${htop(i, n)}
      <div class="hcontent">
        ${kicker ? `<span class="kick">${esc(kicker)}</span>` : ''}
        <div class="htitle" style="font-size:${size}px">${hiTitle(title, hi)}</div>
        ${sub ? `<div class="hsub">${esc(sub)}</div>` : ''}
        ${list ? `<div class="hlist">${list.map((x, k) => `<div><i>${k + 1}</i>${esc(x)}</div>`).join('')}</div>` : ''}
        ${swipe ? `<div class="hswipe">${esc(typeof swipe === 'string' ? swipe : 'החליקו למסלול')} <span class="sw">‹ ›</span></div>` : ''}
      </div><div class="grain"></div>`;
  },
  phone({ art, shot, kicker, title, hi, sub, side = 'left', shift, shiftY = '62%' }, i, n) {
    // shift: a picture with צפי in the middle is enlarged and slid over, so צפי stands
    // beside the phone instead of behind it
    const pos = shift ? `;background-size:138%;background-position:${side === 'left' ? '0%' : '100%'} ${shiftY}` : '';
    return `<div class="art" style="background-image:url('${esc(art)}')${pos}"></div><div class="scrim-top"></div>${htop(i, n)}
      <div class="ptop">
        ${kicker ? `<span class="kick">${esc(kicker)}</span>` : ''}
        <div class="htitle" style="font-size:${Math.min(50, tsize(title) - 6)}px">${hiTitle(title, hi)}</div>
        ${sub ? `<div class="hsub">${esc(sub)}</div>` : ''}
      </div>
      <div class="iphone ${side}"><div class="scr"><div class="sbar"><span>9:41</span><i>▮▮▮ ▰</i></div><img src="${esc(shot)}" alt=""></div><div class="island"></div></div><div class="grain"></div>`;
  },
  heroCta({ art, title, hi, chips }, i, n) {
    return `<div class="art" style="background-image:url('${esc(art)}')"></div><div class="scrim-art"></div>${htop(i, n)}
      <div class="hcontent">
        <div class="htitle" style="font-size:${tsize(title) - 4}px">${hiTitle(title, hi)}</div>
        <div class="hurl">${SITE}</div>
        ${chips ? `<div class="hchips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
      </div><div class="grain"></div>`;
  },
});

// ---------------------------------------------------------------------------------------
// Posts: which slides, from which data, and a caption to start from.
const daysOf = (g) => (g.itinerary && g.itinerary.days) || [];
const firstSentence = (s) => strip(s).split(/(?<=[.!?])\s/)[0];
const tags = (d) => ['#טיול', `#טיול${String(d.dest || '').replace(/[\s'"׳״-]/g, '')}`].join(' ');

// Words of a Hebrew phrase, with the one-letter prefixes (ב ה ו ל מ ש כ) also taken off,
// so "בפרלמנט" and "הפרלמנט" meet.
const STOP = new Set(['של', 'עם', 'על', 'אל', 'את', 'אחר', 'הצהריים', 'בוקר', 'ערב', 'יום', 'העיר', 'עיר']);
function words(s) {
  const out = new Set();
  for (const w of strip(s).replace(/[^\u0590-\u05FFa-zA-Z'׳ ]/g, ' ').split(/\s+/)) {
    if (w.length < 3 || STOP.has(w)) continue;
    out.add(w);
    if (w.length > 3 && 'בהולמשכ'.includes(w[0])) out.add(w.slice(1));
  }
  for (const w of [...out]) if (STOP.has(w)) out.delete(w);
  return out;
}
// "a, b, c, וערב בשייט" → ['a', 'b', 'c', 'ערב בשייט']: the joining ו of the last item goes
// (only there: "ואט פו" in the middle of a list is a word, not "and"). A day written as
// sentences isn't a list: null, and the slide shows the text as a paragraph.
const splitStops = (s) => {
  const t = strip(s).trim().replace(/\.$/, '');
  if (/[.!?]\s/.test(t)) return null;
  const parts = t.split(/,\s*/).map((x) => x.trim()).filter(Boolean);
  if (parts.length > 1) parts[parts.length - 1] = parts[parts.length - 1].replace(/^ו(?!ו)/, '');
  return parts.length >= 2 && parts.length <= 5 && parts.every((x) => x.length <= 44) ? parts : null;
};

function guideFacts(g, d) {
  const f = (g.facts || []).slice(0, 4);
  return f.length ? f : [['כמה ימים', d.days], ['מתי לטוס', d.season]].filter((x) => x[1]);
}
function demoTrip(d, g) {
  const days = daysOf(g);
  const first = days[0] || ['יום 1', d.dest, ''];
  const parts = (splitStops(first[2]) || [strip(first[1])]).slice(0, 4);
  const times = ['09:00', '11:30', '14:00', '17:30'];
  return {
    name: strip(g.itinerary?.h || `טיול ל${d.dest}`).replace(/^מסלול\s*/, ''),
    tabs: days.slice(0, 3).map((x) => x[0]),
    rows: parts.map((p, k) => [times[k], p]),
  };
}

function itineraryPost(slug) {
  const g = GUIDES[slug], d = BY_SLUG.get(slug);
  if (!g || !d) throw new Error(`no guide "${slug}"`);
  const ph = photosOf(slug);
  const days = daysOf(g).slice(0, 5);
  const h1 = strip(g.h1);
  const [titleLine, accent] = h1.split(/\s+—\s+/);
  const n = days.length + 3;
  const slides = [];
  slides.push(['cover', { photo: ph[0]?.src, eyebrow: `${d.country} · ${days.length > 1 ? days.length + ' ימים' : d.days}`, title: d.dest, accent: accent || '', lead: strip(g.sub) }]);
  // A day gets a photo only when the photo shows a place that day visits (by its alt
  // text); a Buda day with a photo of the baths would be a lie. The rest use the
  // blurred cover, which keeps the colours of the post without claiming a place.
  const free = ph.slice(1);
  days.forEach((day, k) => {
    const want = words(`${day[1]} ${day[2]}`);
    const hit = free.findIndex((x) => [...words(x.alt)].some((w) => want.has(w)));
    const p = hit >= 0 ? free.splice(hit, 1)[0] : null;
    const stops = splitStops(day[2]);
    slides.push(['day', {
      photo: p?.src, blur: ph[0]?.src, where: p?.alt, label: day[0], title: day[1],
      text: strip(day[2]), stops, step: k + 1, steps: days.length,
    }]);
  });
  slides.push(['facts', { blur: ph[1]?.src || ph[0]?.src, title: `${d.dest} בקצרה`, facts: guideFacts(g, d), tip: firstSentence((g.tldr || [])[0] || d.tip) }]);
  slides.push(['cta', { blur: ph[0]?.src, title: `רוצים את המסלול הזה`, accent: 'לתאריכים שלכם?', lead: 'ה-AI בונה אותו בדקה, עם מפה ושעות, ובודק מה סגור בימים שלכם.', trip: demoTrip(d, g) }]);
  const caption = [
    `${strip(g.itinerary?.h || h1)} 🗺️`,
    '',
    ...days.map((x) => `${x[0]}: ${x[1]}`),
    '',
    strip(g.itinerary?.sub || ''),
    '',
    `את המסלול המלא לתאריכים שלכם בונים בחינם ב-${SITE}`,
    'שמרו את הפוסט לטיול הבא 🔖',
    '',
    tags(d),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
  return { id: `${slug}-itinerary`, slides: slides.map((s) => [...s.slice(0, 2), n]), caption };
}

function mistakesPost(slug) {
  const g = GUIDES[slug], d = BY_SLUG.get(slug);
  const ph = photosOf(slug);
  const items = (g.mistakes || []).slice(0, 5);
  const n = 3;
  const slides = [
    ['cover', { photo: ph[0]?.src, eyebrow: `${d.country} · לפני שטסים`, title: d.dest, accent: `${items.length} טעויות שכולם עושים`, lead: 'ואיך לא ליפול בהן', swipe: 'החליקו' }],
    ['list', { blur: ph[1]?.src || ph[0]?.src, kicker: 'לא לעשות', title: `${items.length} טעויות ב${d.dest}`, items }],
    ['cta', { blur: ph[0]?.src, title: 'מסלול שכבר יודע', accent: 'את כל זה', lead: 'בונים בדקה מסלול יום-אחר-יום לתאריכים שלכם.', trip: demoTrip(d, g) }],
  ];
  const caption = [`${items.length} טעויות שכולם עושים ב${d.dest} ✋`, '', ...items.map((t, k) => `${k + 1}. ${t}`), '', `מסלול מלא ל${d.dest} בחינם: ${SITE}`, 'תייגו את מי שטס איתכם 👇', '', tags(d)].join('\n');
  return { id: `${slug}-mistakes`, slides: slides.map((s) => [...s, n]), caption };
}

function factsPost(slug) {
  const g = GUIDES[slug], d = BY_SLUG.get(slug);
  const ph = photosOf(slug);
  const tl = (g.tldr || []).slice(0, 5).map(firstSentence);
  const slides = [
    ['cover', { photo: ph[0]?.src, eyebrow: `${d.country} · עדכון ${String(g.updated || '').slice(0, 4)}`, title: d.dest, accent: 'מה חשוב לדעת לפני שטסים', lead: strip(g.sub), swipe: 'החליקו' }],
    ['facts', { blur: ph[1]?.src || ph[0]?.src, title: `${d.dest} בקצרה`, facts: guideFacts(g, d), tip: tl[0] }],
    ['list', { blur: ph[0]?.src, kicker: 'כדאי לדעת', title: 'מה השתנה ומה חשוב', items: tl.slice(1, 5) }],
    ['cta', { blur: ph[1]?.src || ph[0]?.src, title: 'מסלול מלא ל' + d.dest, accent: 'בדקה, בחינם', lead: '', trip: demoTrip(d, g) }],
  ];
  const caption = [`${d.dest}: מה חשוב לדעת לפני שטסים`, '', ...tl.map((t) => `• ${t}`), '', `המדריך המלא והמסלול: ${SITE}`, '', tags(d)].join('\n');
  return { id: `${slug}-facts`, slides: slides.map((s) => [...s, slides.length]), caption };
}

function introPost() {
  const u = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&h=800&q=80`;
  const photos = [
    { src: u('1613395877344-13d4a8e0d49e'), label: 'סנטוריני' },
    { src: u('1552832230-c0197dd311b5'), label: 'רומא' },
    { src: u('1540959733332-eab4deabeeaf'), label: 'טוקיו' },
  ];
  const blur = sized('https://images.unsplash.com/photo-1552465011-b4e21bf6e79a');
  const n = 5;
  const slides = [
    ['collage', { photos, title: 'תכננו טיול\nלכל יעד', accent: 'בדקה אחת.', lead: 'מסלול יום-אחר-יום עם מפה, אוכל ומלונות. בעברית.' }],
    ['chips', { blur, step: 1, title: 'כותבים במשפט אחד', lead: 'לאן, כמה זמן ועם מי. זה הכול.', chips: ['שבוע ביוון עם ילדים', 'סופ״ש רומנטי ברומא', 'חודש בתאילנד אחרי הצבא'] }],
    ['plan', { blur: sized(photos[1].src.split('?')[0]), step: 2, title: 'מקבלים תוכנית, לא רשימה', lead: 'שעות, מפה וזמני נסיעה בין התחנות.', trip: { name: 'סופ״ש ברומא', meta: '3 ימים · 4 חברים', rows: [['09:00', 'הקולוסיאום והפורום', '12 דק׳ הליכה'], ['12:30', 'קרבונרה בטרסטוורה', '9 דק׳ מונית'], ['16:00', 'מזרקת טרווי', '']], money: 'נועה שילמה 84€ · כל אחד 21€' } }],
    ['code', { blur: sized(photos[2].src.split('?')[0]), step: 3, title: 'שולחים לחבורה קוד אחד', lead: 'וכולם באותו טיול.', code: '482 913', bullets: ['מצביעים על מה שבא לכם', 'מי חייב למי, בכל מטבע'] }],
    ['cta', { blur: sized(photos[0].src.split('?')[0]), title: 'הטיול הבא שלכם', accent: 'מתחיל כאן', lead: '', trip: { name: 'שבוע ביוון', code: '731 502', tabs: ['יום 1', 'יום 2', 'יום 3'], rows: [['09:30', 'אקרופוליס', 'כרטיס מראש'], ['13:00', 'צהריים בפלאקה', ''], ['18:30', 'שקיעה בליקביטוס', '']] } }],
  ];
  const caption = [
    'תכננו טיול לכל יעד בדקה אחת ✈️',
    '',
    'כותבים במשפט אחד לאן ולכמה זמן, וה-AI בונה תוכנית יום אחרי יום: שעות, מפה, זמני נסיעה בין התחנות, אוכל ומלונות.',
    'אחר כך שולחים לחבורה קוד אחד, וכולם רואים את אותו מסלול, מצביעים על מה שבא להם ומחלקים הוצאות.',
    '',
    `בחינם, בלי הרשמה ובעברית: ${SITE}`,
    '',
    'לאן הטיסה הבאה שלכם? כתבו יעד ומספר ימים בתגובות 👇',
    '',
    '#טיול #תכנוןטיול',
  ].join('\n');
  return { id: 'intro', slides: slides.map((s) => [...s, n]), caption };
}

// "לאן לטוס בינואר": the month's page (lib/seo-months.js) as a carousel. One drawing of
// צפי in that month's place (the same scene as the page, upright for the feed) opens and
// closes it; between them a slide per kind of trip, on the first destination's own photo.
function monthPost(slug) {
  const m = MONTHS.MONTHS[slug];
  if (!m) throw new Error(`unknown month "${slug}" (one of: ${MONTHS.ORDER.join(', ')})`);
  const art = scene(MONTH_SCENES[slug], 70 + MONTHS.ORDER.indexOf(slug));
  const n = m.groups.length + 2;
  const name = (s) => BY_SLUG.get(s).dest;
  const slides = [['hero', { art, kicker: 'לאן לטוס החודש', title: `לאן לטוס ${m.in}?`, hi: m.in, sub: m.card, swipe: 'החליקו ליעדים' }, n]];
  m.groups.forEach((g, k) => {
    const [first, ...more] = g.dests;
    slides.push(['cover', { photo: photosOf(first)[0]?.src, eyebrow: `${m.name} · ${g.h}`, title: name(first), accent: more.length ? `וגם ${more.slice(0, 3).map(name).join(', ')}` : '', lead: firstSentence(g.p), swipe: k < m.groups.length - 1 ? 'עוד' : 'ומה עכשיו' }, n]);
  });
  slides.push(['heroCta', { art, title: `כל היעדים של ${m.name}`, hi: m.name, chips: ['חינם', 'בלי הרשמה', 'בעברית'] }, n]);
  const caption = [
    `לאן לטוס ${m.in}? ✈️`,
    '',
    m.intro,
    '',
    ...m.groups.map((g) => `${g.h}: ${g.dests.slice(0, 4).map(name).join(', ')}`),
    '',
    `כל היעדים של ${m.name}, עם מדריך ומסלול לכל אחד: ${SITE}/where-to-fly/${slug}`,
    '',
    `לאן אתם טסים ${m.in}? כתבו בתגובות 👇`,
    '',
    `#טיול #לאןלטוס #טיולבחול #${m.name}`,
  ].join('\n');
  return { id: `month-${slug}`, slides, caption };
}

function aiPost(id) {
  const p = AI_POSTS[id];
  const n = p.slides.length;
  return { id, slides: p.slides.map((x) => [x.tpl, { ...x }, n]), caption: p.caption };
}

function build(spec) {
  if (spec === 'intro') return introPost();
  if (AI_POSTS[spec]) return aiPost(spec);
  if (spec.startsWith('month:')) return monthPost(spec.slice(6));
  const [slug, kind = 'itinerary'] = spec.split(':');
  if (!GUIDES[slug]) throw new Error(`unknown destination "${slug}" (one of: ${Object.keys(GUIDES).join(', ')})`);
  return ({ itinerary: itineraryPost, mistakes: mistakesPost, facts: factsPost }[kind] || (() => { throw new Error(`unknown kind "${kind}"`); }))(slug);
}

// ---------------------------------------------------------------------------------------
async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--app-discover')) { // screens of the real app, to choose from
    const o = path.resolve(argv[argv.indexOf('--out') + 1] || 'social-out', 'app-discover');
    const { chromium } = require('playwright');
    const b = await chromium.launch();
    try { await require('./app-shots').discover(b, o); } finally { await b.close(); }
    return;
  }
  const posts = []; let out = 'social-out'; let htmlOnly = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--post') posts.push(argv[++i]);
    else if (argv[i] === '--out') out = argv[++i];
    else if (argv[i] === '--html') htmlOnly = true;
    else posts.push(...argv[i].split(/[\s,]+/).filter(Boolean));
  }
  if (!posts.length) posts.push('intro');
  out = path.resolve(out);
  fs.mkdirSync(out, { recursive: true });
  const built = posts.map(build);

  let browser = null, ctx = null;
  if (!htmlOnly) {
    const { chromium } = require('playwright');
    browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
    ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: 'he-IL' });
  }
  // Illustrations first: the mascot's master drawing, shrunk to a reference picture
  // (the model takes references up to 512px), then each slide's scene with it.
  const artDir = path.resolve(process.env.ART_DIR || path.join(out, 'art'));
  let mascotRef = null;
  for (const p of built) for (const [, data] of p.slides) {
    if (!data.art || typeof data.art !== 'object') continue;
    const spec = { ...data.art };
    if (spec.mascot) {
      if (!mascotRef) {
        const m = await draw(MASCOT, { dir: artDir });
        mascotRef = path.join(artDir, 'mascot-ref-' + path.basename(m.file).replace(/\.\w+$/, '.png'));
        if (!fs.existsSync(mascotRef)) {
          if (!ctx) throw new Error('the mascot reference needs the browser (drop --html)');
          const pg = await ctx.newPage();
          await pg.setViewportSize({ width: 240, height: 240 });
          await pg.setContent(`<body style="margin:0"><img src="data:image/${m.file.endsWith('png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(m.file).toString('base64')}" style="width:240px;height:240px;display:block"></body>`);
          await pg.screenshot({ path: mascotRef, type: 'png' }); // 240 css px at 2x = 480px
          await pg.close();
        }
        console.log(`mascot: ${path.basename(m.file)}${m.cached ? ' (kept)' : ' (drawn)'}`);
      }
      spec.refs = [mascotRef];
    }
    delete spec.mascot;
    const r = await draw(spec, { dir: artDir });
    console.log(`art: ${path.basename(r.file)}${r.cached ? ' (kept)' : ' (drawn)'}`);
    data.art = 'file://' + r.file;
  }

  // the real app, in a phone: a screen of tripmaker.co.il taken now (app-shots.js)
  const shotDir = path.join(out, 'shots');
  for (const p of built) for (const [, data] of p.slides) {
    if (!data.shot || typeof data.shot !== 'object') continue;
    if (!browser) throw new Error('app screens need the browser (drop --html)');
    const f = await shoot(browser, data.shot, shotDir);
    console.log(`app screen: ${data.shot.url} -> ${path.basename(f)}`);
    data.shot = 'file://' + f;
  }

  const index = [];
  for (const p of built) {
    const dir = path.join(out, p.id);
    fs.mkdirSync(dir, { recursive: true });
    const files = [];
    for (let k = 0; k < p.slides.length; k++) {
      const [tpl, data, n] = p.slides[k];
      const html = page(`<div class="slide">${T[tpl](data, k, n)}</div>`);
      const htmlFile = path.join(dir, `${String(k + 1).padStart(2, '0')}.html`);
      fs.writeFileSync(htmlFile, html);
      if (ctx) {
        const pg = await ctx.newPage();
        const failed = [];
        pg.on('requestfailed', (r) => failed.push(r.url()));
        pg.on('pageerror', (e) => failed.push('pageerror: ' + e.message));
        await pg.goto('file://' + htmlFile, { waitUntil: 'networkidle', timeout: 45000 });
        await pg.evaluate(() => document.fonts.ready);
        // every background photo must have arrived: a slide with a hole is not shipped
        const missing = await pg.evaluate(async () => {
          const urls = [...document.querySelectorAll('[style*="background-image"]')].map((e) => (e.style.backgroundImage.match(/url\("?(.*?)"?\)/) || [])[1]).filter(Boolean);
          const bad = [];
          await Promise.all(urls.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(); im.onerror = () => { bad.push(u); res(); }; im.src = u; })));
          return bad;
        });
        if (missing.length || failed.some((f) => !/favicon/.test(f))) throw new Error(`${p.id} slide ${k + 1}: ${[...missing, ...failed].join(', ')}`);
        const file = path.join(dir, `${String(k + 1).padStart(2, '0')}.jpg`);
        await pg.screenshot({ path: file, type: 'jpeg', quality: 92 });
        await pg.close();
        fs.unlinkSync(htmlFile);
        files.push(path.basename(file));
      } else files.push(path.basename(htmlFile));
    }
    fs.writeFileSync(path.join(dir, 'caption.txt'), p.caption + '\n');
    index.push({ id: p.id, slides: files, caption: p.caption });
    console.log(`${p.id}: ${files.length} slides`);
  }
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 2));
  if (browser) await browser.close();
}

if (require.main === module) main().catch((e) => { console.error('make-post: ' + (e.stack || e)); process.exit(1); });
module.exports = { build, photosOf };
