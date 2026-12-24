#!/usr/bin/env node
// Single-image ad posts for @tripmaker.co.il: one picture each, in feed size (1080x1350) and
// story size (1080x1920). Dec 12 2026, his words: "תעשה פוסט בסגנון הזה" (a clean product
// ad with the app in a phone) and "משהו בסגנון הזה אבל שמדגיש את היתרונות של טריפמייקר
// כמו תקציב וכו דברים מיוחדים שהai שלנו צפי יודע לעשות", then: "חשוב שזה לא יראה
// שהעתקנו מהם בדיוק תהיה יצירתי". So only the ideas are borrowed (an app ad with one
// strong line; the AI introduced with what it can do); the compositions are our own:
//
//   promo-sentence-<v>: a warm sunrise page, the line, one dark button, one big phone with
//     the real itinerary, the sentence that made it floating above as a note, and a
//     snapshot of the real route map pinned beside it. <v> = 1..3, three headlines.
//   promo-tzafi: צפי over a paper map; the features are things on that map (a luggage
//     tag, sticky notes, a passport stamp, a ticket), pinned along a dotted route.
//
// Every feature named is live on tripmaker.co.il today (checked in the code Dec 12 2026:
// the money page "מי חייב למי" with any currency in shekels, trip votes, the map, the AI
// checklist with packing, the day weather, the nearby kosher / Chabad view). No booking,
// no prices, nothing we don't do. The phone screens are the real app (app-shots.js), on a
// trip its owner published to the gallery: no sign-in, nothing written.
//
//   node tools/social/promo.js --out <dir> [ids…]      (ids: all by default)
//
// Writes <dir>/<id>/feed.jpg, story.jpg, caption.txt. It publishes nothing.
const fs = require('fs');
const path = require('path');
const { shoot } = require('./app-shots.js');

const ROOT = path.resolve(__dirname, '..', '..');
const FONT_DIR = 'file://' + path.join(ROOT, 'public', 'fonts') + '/';
const ICON = fs.readFileSync(path.join(ROOT, 'public', 'icon.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
// the drawn poses (tools/site-art/draw.js + cutout.py), the same files the site shows
const TZAFI_FILES = { hello: 'hello-7b75352f', cheer: 'cheer-403c1dbf', think: 'think-2f4f147c', map: 'map-7d7a6145',
  empty: 'empty-0942e913', lost: 'lost-bd5a52a8', oops: 'oops-57401d89', face: 'face-c01502dd' };
const TZAFI = (pose) => 'file://' + path.join(ROOT, 'public', 'img', 'tzafi', `${TZAFI_FILES[pose]}.webp`);
const SITE = 'tripmaker.co.il';
const W = 540, DPR = 2;
const SIZES = { feed: 675, story: 960 };

// the planner as a conversation with צפי (public/js/plan-chat.js, live since Dec 12 2026): a
// fresh visitor on /plan, nothing saved, and the trip is never built (no create call)
const CHAT_SAY = 'שבוע ביוון עם חברים, אוהבים אוכל וחופים';
// the first message goes in the destination box: the chat's own box waits until a place is in
const CHAT_IN = '#f-dest-search';
const CHAT_TYPED = [{ wait: 4500 }, { type: { into: CHAT_IN, text: CHAT_SAY } }, { wait: 5500 }];
const APP = {
  day: { url: 'trip:קיקלדים', steps: [{ scrollTo: '.tt-foldall', offset: 76 }] },
  map: { url: 'trip:קיקלדים', steps: [{ wait: 2500 }, { click: '#view-toggle button[data-v="map"]' }, { wait: 3500 }] },
  chatHello: { url: '/plan', steps: [{ wait: 6000 }] },
  chatTyped: { url: '/plan', steps: CHAT_TYPED },
  // "no dates yet" → צפי already caught days, who and style from the sentence, so it asks the budget
  chatBudget: { url: '/plan', steps: [...CHAT_TYPED, { click: '.pc-chips-top .pc-chip' }, { wait: 6000 }] },
  chatReview: { url: '/plan', steps: [...CHAT_TYPED, { click: '.pc-chips-top .pc-chip' }, { wait: 6000 }, { click: '.pc-chip[data-v="באמצע"]' }, { wait: 6000 }] },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BASE = `
@font-face { font-family: Rubik; src: url(${FONT_DIR}rubik-var-hebrew.woff2) format('woff2'); font-weight: 300 900; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Rubik; src: url(${FONT_DIR}rubik-var-latin.woff2) format('woff2'); font-weight: 300 900; }
@font-face { font-family: Assistant; src: url(${FONT_DIR}assistant-hebrew.woff2) format('woff2'); font-weight: 200 800; unicode-range: U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F; }
@font-face { font-family: Assistant; src: url(${FONT_DIR}assistant-latin.woff2) format('woff2'); font-weight: 200 800; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${W}px; overflow: hidden; }
body { font-family: Assistant, sans-serif; direction: rtl; -webkit-font-smoothing: antialiased; color: #1b1840; }
.page { position: relative; width: ${W}px; overflow: hidden; }
.brand { display: flex; align-items: center; justify-content: center; gap: 9px; font-family: Rubik; font-weight: 800; font-size: 19px; letter-spacing: .2px; direction: ltr; }
.brand svg { width: 32px; height: 32px; border-radius: 9px; box-shadow: 0 5px 14px rgba(40,20,60,.25); }
.grain { position: absolute; inset: 0; pointer-events: none; opacity: .06; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}"); }
`;

// a phone: a dark frame around a real screen of the app
// the screen starts under a status bar, as on a real phone, so the island never covers the app's header
const phone = (shot, cls = '') => `<div class="phone ${cls}"><div class="scr"><div class="sbar"><span>9:41</span><i>▮▮▮ ▰</i></div><div class="img" style="background-image:url('${shot}')"></div></div><i class="island"></i></div>`;
const PHONE_CSS = `
.phone { position: absolute; background: #0d0e17; border-radius: 42px; padding: 9px; box-shadow: 0 0 0 2px #2a2c3c inset, 0 30px 60px rgba(60,20,40,.35), 0 8px 18px rgba(60,20,40,.2); }
.phone .scr { width: 100%; height: 100%; border-radius: 34px; overflow: hidden; display: flex; flex-direction: column; background: #0b0d1a; }
.phone .sbar { flex: 0 0 44px; display: flex; align-items: center; justify-content: space-between; padding: 6px 38px 0; color: #fff; font: 600 13px/1 system-ui, sans-serif; direction: ltr; }
.phone .sbar i { font-style: normal; font-size: 9px; letter-spacing: 1px; opacity: .9; }
.phone .img { flex: 1; background-size: 100% auto; background-position: top center; background-repeat: no-repeat; }
.phone .island { position: absolute; top: 18px; left: 50%; width: 78px; height: 22px; margin-left: -39px; background: #0d0e17; border-radius: 12px; }
`;

// ---------------------------------------------------------------------------------------
// A: the sentence. A warm sunrise page, the line, one button, the app.
const HEADLINES = {
  1: ['כל הטיול שלכם', 'במשפט אחד'],
  2: ['כותבים משפט אחד,', 'מקבלים טיול שלם'],
  3: ['מהקבוצה בוואטסאפ', 'למסלול מוכן'],
};

function sentencePage(v, size, shots) {
  const H = SIZES[size];
  const story = size === 'story';
  const [l1, l2] = HEADLINES[v];
  // the phone sits low and big; in a story everything has more room
  const ph = story ? { w: 300, h: 640, top: 360, right: 64 } : { w: 262, h: 560, top: 300, right: 62 };
  return `<style>${BASE}${PHONE_CSS}
  .page { height: ${H}px; background:
    radial-gradient(520px 420px at 80% 105%, rgba(255,120,70,.55), transparent 70%),
    radial-gradient(460px 380px at 0% 70%, rgba(255,190,120,.55), transparent 70%),
    linear-gradient(180deg, #fff8ef 0%, #ffeedd 45%, #ffd8bd 100%); }
  .sun { position: absolute; width: 420px; height: 420px; border-radius: 50%; left: -150px; top: ${story ? 520 : 420}px;
    background: radial-gradient(circle, rgba(255,170,90,.55), rgba(255,170,90,0) 68%); }
  .route { position: absolute; inset: 0; }
  .top { position: absolute; top: ${story ? 70 : 34}px; left: 0; right: 0; text-align: center; color: #1b1840; }
  .h { margin-top: ${story ? 34 : 24}px; font-family: Rubik; line-height: 1.08; }
  .h .a { display: block; font-weight: 500; font-size: ${story ? 40 : 36}px; letter-spacing: -.4px; }
  .h .b { display: inline-block; position: relative; font-weight: 900; font-size: ${story ? 54 : 48}px; letter-spacing: -1px; margin-top: 4px; }
  .h .b::after { content: ''; position: absolute; left: -6px; right: -6px; bottom: 2px; height: 14px; z-index: -1; border-radius: 8px;
    background: linear-gradient(90deg, #ffb45f, #ff6840); opacity: .45; transform: rotate(-1deg); }
  .cta { display: inline-flex; align-items: center; gap: 12px; margin-top: ${story ? 30 : 20}px; padding: 13px 26px; border-radius: 999px;
    background: #1b1840; color: #fff; font-family: Rubik; font-weight: 800; font-size: ${story ? 23 : 21}px; box-shadow: 0 12px 26px rgba(27,24,64,.3); }
  .cta b { color: #ffb45f; font-size: 1.1em; }
  .phone { width: ${ph.w}px; height: ${ph.h}px; top: ${ph.top}px; right: ${ph.right}px; transform: rotate(4deg); }
  .note { position: absolute; top: ${ph.top - 22}px; left: 30px; width: 238px; padding: 14px 16px 15px; border-radius: 20px; background: #fff;
    box-shadow: 0 18px 40px rgba(60,20,40,.22); transform: rotate(-4deg); z-index: 4; }
  .note small { display: block; font-family: Rubik; font-weight: 700; font-size: 12.5px; color: #ff6840; letter-spacing: .3px; }
  .note p { margin-top: 5px; font-family: Rubik; font-weight: 700; font-size: 19px; line-height: 1.25; color: #1b1840; }
  .note p i { display: inline-block; width: 2px; height: 20px; background: #ff6840; vertical-align: -3px; margin-right: 2px; }
  .note .go { margin-top: 10px; display: inline-flex; gap: 6px; align-items: center; padding: 5px 11px; border-radius: 999px;
    background: linear-gradient(90deg, #ffb45f, #ff6840); color: #1d0c02; font-family: Rubik; font-weight: 800; font-size: 13px; }
  .snap { position: absolute; top: ${ph.top + (story ? 300 : 150)}px; left: 26px; width: ${story ? 214 : 196}px; padding: 8px 8px 10px; background: #fff; border-radius: 16px;
    box-shadow: 0 18px 40px rgba(60,20,40,.25); transform: rotate(-7deg); z-index: 4; }
  .snap .m { height: ${story ? 200 : 178}px; border-radius: 10px; background-size: cover; background-position: center 38%; }
  .snap span { display: block; margin-top: 8px; text-align: center; font-family: Rubik; font-weight: 800; font-size: 14px; color: #1b1840; }
  .pin { position: absolute; top: -10px; left: 50%; margin-left: -9px; width: 18px; height: 18px; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #ffb45f, #ff6840 70%); box-shadow: 0 3px 6px rgba(0,0,0,.25); }
  .foot { position: absolute; bottom: ${story ? 46 : 20}px; left: 0; right: 0; text-align: center; font-family: Rubik; font-weight: 700; font-size: 15px; color: #5b4a63; z-index: 5; }
  </style>
  <div class="page">
    <div class="sun"></div>
    <svg class="route" viewBox="0 0 ${W} ${H}"><path d="M-20 ${H * 0.46} C 120 ${H * 0.4}, 160 ${H * 0.62}, 300 ${H * 0.55} S 520 ${H * 0.4}, 580 ${H * 0.47}"
      fill="none" stroke="#ff8a50" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round" opacity=".55"/></svg>
    <div class="top">
      <div class="brand">${ICON}<span>TripMaker</span></div>
      <h1 class="h"><span class="a">${esc(l1)}</span><span class="b">${esc(l2)}</span></h1>
      <div class="cta">תכננו עכשיו בחינם <b>←</b></div>
    </div>
    <div class="note"><small>כתבתם:</small><p>שבוע באיים ביוון עם החבר׳ה<i></i></p><span class="go">✨ ה-AI בנה את כל הטיול</span></div>
    ${phone(shots.day)}
    <div class="snap"><i class="pin"></i><div class="m" style="background-image:url('${shots.map}')"></div><span>כל המסלול על מפה אחת</span></div>
    ${story ? `<div class="foot">בחינם · בעברית · בלי הרשמה · ${SITE}</div>` : ''}
    <div class="grain"></div>
  </div>`;
}

// ---------------------------------------------------------------------------------------
// B: צפי and what it does, as things pinned on a paper map along one route.
const FEATURES = [
  { kind: 'tag', icon: '💸', t: 'תקציב בלי כאב ראש', s: 'הוצאות בכל מטבע, בשקלים. ומי חייב למי, בכמה שפחות העברות' },
  { kind: 'sticky', icon: '👯', t: 'כל החבורה על אותו טיול', s: 'שולחים קישור, מוסיפים מקומות ומצביעים' },
  { kind: 'stamp', icon: '🗺️', t: 'יום אחרי יום', s: 'על מפה אחת' },
  { kind: 'ticket', icon: '🧳', t: 'מה לארוז', s: 'רשימה חכמה לפי העונה והמסלול' },
  { kind: 'stamp2', icon: '☀️', t: 'תחזית', s: 'לכל יום בטיול' },
  { kind: 'sticky2', icon: '🕍', t: 'חב״ד ובתי כנסת', s: 'ואוכל כשר, ליד המקום שבו אתם' },
];

function tzafiPage(size) {
  const H = SIZES[size];
  const story = size === 'story';
  // where each of the six sits (top/right in px, a slight turn), staggered down the map
  const y0 = story ? 330 : 236, dy = story ? 158 : 116;
  const spots = [
    { top: y0, right: 26, rot: -4 }, { top: y0 + 14, right: 292, rot: 3 },
    { top: y0 + dy, right: 40, rot: 2 }, { top: y0 + dy + 8, right: 290, rot: -3 },
    { top: y0 + dy * 2 + 4, right: 30, rot: -2 }, { top: y0 + dy * 2 + 12, right: 284, rot: 3 },
  ];
  const item = (f, i) => {
    const p = spots[i];
    return `<div class="it ${f.kind}" style="top:${p.top}px;right:${p.right}px;transform:rotate(${p.rot}deg)">
      <div class="ic">${f.icon}</div><div class="tx"><b>${esc(f.t)}</b><span>${esc(f.s)}</span></div></div>`;
  };
  // the dotted route that runs past every item, with a pin at each
  const pts = spots.map((p, i) => [W - p.right - (i % 2 ? 222 : 0) + (i % 2 ? 222 : 0) - 110, p.top + 46]);
  const d = 'M ' + pts.map(([x, y]) => `${x} ${y}`).join(' L ');
  return `<style>${BASE}
  .page { height: ${H}px; background:
    radial-gradient(500px 360px at 100% 0%, rgba(255,180,95,.5), transparent 70%),
    radial-gradient(420px 360px at 0% 100%, rgba(92,222,200,.28), transparent 70%),
    linear-gradient(180deg, #fff7ea, #fdeed9); }
  .paper { position: absolute; left: 14px; right: 14px; top: ${y0 - 30}px; bottom: ${story ? 120 : 70}px; border-radius: 18px;
    background:
      linear-gradient(90deg, transparent 33%, rgba(120,90,50,.07) 33.3%, transparent 33.8%, transparent 66.4%, rgba(120,90,50,.07) 66.7%, transparent 67.2%),
      radial-gradient(160px 110px at 22% 30%, rgba(92,190,170,.22), transparent 70%),
      radial-gradient(200px 120px at 78% 68%, rgba(92,190,170,.2), transparent 70%),
      radial-gradient(130px 90px at 60% 18%, rgba(92,190,170,.16), transparent 70%),
      #f3e6cf;
    box-shadow: 0 20px 44px rgba(90,60,30,.18), 0 0 0 1px rgba(120,90,50,.12) inset; transform: rotate(-.6deg); }
  .route { position: absolute; inset: 0; z-index: 1; }
  .head { position: absolute; top: ${story ? 70 : 30}px; right: 30px; left: 190px; z-index: 3; }
  .pill { display: inline-flex; align-items: center; gap: 7px; padding: 6px 13px; border-radius: 999px; background: #1b1840; color: #fff;
    font-family: Rubik; font-weight: 700; font-size: 13px; }
  .pill i { width: 7px; height: 7px; border-radius: 50%; background: #5cdec8; }
  .h { margin-top: 12px; font-family: Rubik; font-weight: 900; line-height: 1.02; letter-spacing: -1px; font-size: ${story ? 50 : 44}px; color: #1b1840; }
  .h em { font-style: normal; background: linear-gradient(90deg, #ff6840, #ffb45f); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .sub { margin-top: 10px; font-family: Rubik; font-weight: 500; font-size: ${story ? 19 : 17}px; line-height: 1.3; color: #4b3f58; }
  .tz { position: absolute; top: ${story ? 52 : 14}px; left: ${story ? 4 : 0}px; width: ${story ? 210 : 196}px; z-index: 4; filter: drop-shadow(0 14px 18px rgba(80,40,10,.25)); }
  .it { position: absolute; width: 226px; min-height: ${story ? 112 : 92}px; display: flex; gap: 10px; align-items: flex-start; padding: 12px 13px; z-index: 2; }
  .it .ic { font-size: ${story ? 28 : 24}px; line-height: 1; margin-top: 2px; }
  .it b { display: block; font-family: Rubik; font-weight: 800; font-size: ${story ? 18.5 : 16.5}px; line-height: 1.15; color: #1b1840; }
  .it span { display: block; margin-top: 4px; font-family: Assistant; font-weight: 700; font-size: ${story ? 15 : 13.5}px; line-height: 1.22; color: #4b3f58; }
  .tag { background: #ffb45f; border-radius: 10px 30px 30px 10px; box-shadow: 0 10px 22px rgba(120,60,10,.25); }
  .tag::before { content: ''; position: absolute; left: 12px; top: 50%; width: 11px; height: 11px; margin-top: -5px; border-radius: 50%; background: #fdeed9; box-shadow: 0 0 0 2px rgba(120,60,10,.25) inset; }
  .tag .tx { padding-left: 16px; }
  .sticky, .sticky2 { background: #fff27a; box-shadow: 0 12px 22px rgba(120,100,10,.22); }
  .sticky2 { background: #b9f0e3; }
  .sticky::after, .sticky2::after { content: ''; position: absolute; top: -9px; left: 50%; width: 70px; height: 20px; margin-left: -35px; background: rgba(255,255,255,.6); transform: rotate(-3deg); }
  .stamp, .stamp2 { background: rgba(255,255,255,.55); border: 3px dashed #1f8f7d; border-radius: 16px; }
  .stamp2 { border-color: #e2573b; }
  .stamp b, .stamp2 b { text-transform: none; }
  .ticket { background: #fff; border-radius: 12px; box-shadow: 0 12px 24px rgba(60,30,60,.2);
    -webkit-mask: radial-gradient(10px at 0 50%, transparent 98%, #000) left / 51% 100% no-repeat, radial-gradient(10px at 100% 50%, transparent 98%, #000) right / 51% 100% no-repeat; }
  .ticket .tx { border-right: 2px dashed #e3d9ea; padding-right: 10px; }
  .bar { position: absolute; bottom: ${story ? 40 : 18}px; left: 22px; right: 22px; display: flex; align-items: center; justify-content: space-between; z-index: 5; }
  .bar .brand { justify-content: flex-start; }
  .bar .u { font-family: Rubik; font-weight: 800; font-size: 15px; color: #1b1840; direction: ltr; }
  .bar .f { font-family: Rubik; font-weight: 700; font-size: 13.5px; color: #fff; background: #ff6840; padding: 6px 12px; border-radius: 999px; }
  </style>
  <div class="page">
    <div class="paper"></div>
    <svg class="route" viewBox="0 0 ${W} ${H}"><path d="${d}" fill="none" stroke="#e2573b" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round" opacity=".7"/>
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e2573b" opacity=".85"/>`).join('')}</svg>
    <div class="head">
      <span class="pill"><i></i>ה-AI של TripMaker</span>
      <h1 class="h">צפי מתכנן.<br><em>אתם רק אורזים.</em></h1>
      <p class="sub">כותבים לו משפט אחד, והוא בונה לכם את כל הטיול. ואז הוא גם:</p>
    </div>
    <img class="tz" src="${TZAFI('map')}" alt="">
    ${FEATURES.map(item).join('')}
    <div class="bar">
      <div class="brand">${ICON}<span class="u">${SITE}</span></div>
      <span class="f">בחינם · בעברית · בלי הרשמה</span>
    </div>
    <div class="grain"></div>
  </div>`;
}

const CAPTION_SENTENCE = [
  'כותבים משפט אחד, למשל "שבוע באיים ביוון עם החבר׳ה", ומקבלים טיול שלם: יום אחרי יום, על מפה, מוכן לשלוח לקבוצה ✨',
  '',
  `בחינם, בעברית, בלי הרשמה: ${SITE} (הלינק בביו)`,
  '',
  'שלחו למי שמתכנן איתכם את הטיול הבא 👇',
  '',
  '#תכנוןטיול #טיול #טיולים #מטיילים #טריפמייקר',
].join('\n');
const CAPTION_TZAFI = [
  'צפי מתכנן, אתם רק אורזים 🧳',
  '',
  'כותבים לצפי משפט אחד, והוא בונה את כל הטיול. ואז: הוצאות בכל מטבע מחושבות בשקלים, ומי חייב למי בכמה שפחות העברות. כל החבורה על אותו מסלול, עם הצבעה על מקומות. רשימת אריזה לפי העונה, תחזית לכל יום, וחב״ד ובתי כנסת ליד המקום שבו אתם.',
  '',
  `בחינם, בעברית, בלי הרשמה: ${SITE} (הלינק בביו)`,
  '',
  'תייגו את מי שתמיד אחראי על האקסל של הטיול 👇',
  '',
  '#תכנוןטיול #טיולעםחברים #טיול #מטיילים #ישראליםבעולם #טריפמייקר',
].join('\n');

// ---------------------------------------------------------------------------------------
// C: "תכירו את צפי", the chat version (Dec 12 2026, his words: "הייתי רוצה להדגיש יותר את אלמנט
// הצ׳ט והווידגטים שבו שמאפשרים בקלות להגדיר את הטיול במסגרת שיחה עם צפי"). A carousel: every
// phone is the real /plan chat at one step, and around it the same answers drawn big, so the
// point (a conversation, one tap per answer) reads at a glance. The chips copy the app's own
// options word for word (plan-chat.js WHO / PACE / BUDGET), and the "caught" tags are what
// צפי really answers to CHAT_SAY. Our warm sunrise look, not anyone else's.
const CHAT_CSS = `
.page { height: 675px; background:
  radial-gradient(520px 420px at 85% 108%, rgba(255,120,70,.5), transparent 70%),
  radial-gradient(460px 380px at -5% 75%, rgba(255,190,120,.5), transparent 70%),
  linear-gradient(180deg, #fff8ef 0%, #ffeedd 50%, #ffd8bd 100%); }
.top { position: absolute; top: 26px; left: 0; right: 0; text-align: center; z-index: 5; }
.brand { font-size: 16px; } .brand svg { width: 26px; height: 26px; border-radius: 8px; }
.h { margin: 14px 26px 0; font-family: Rubik; font-weight: 900; font-size: 38px; line-height: 1.1; letter-spacing: -.8px; color: #1b1840; }
.h em { font-style: normal; position: relative; z-index: 0; white-space: nowrap; }
.h em::after { content: ''; position: absolute; left: -5px; right: -5px; bottom: 3px; height: 13px; z-index: -1; border-radius: 8px;
  background: linear-gradient(90deg, #ffb45f, #ff6840); opacity: .5; transform: rotate(-1deg); }
.sub { margin: 8px 40px 0; font-family: Rubik; font-weight: 500; font-size: 18px; line-height: 1.3; color: #5b4a63; }
.phone { width: 236px; height: 486px; top: 168px; right: 34px; transform: rotate(3deg); z-index: 2; }
.side { position: absolute; top: 186px; left: 22px; width: 248px; z-index: 4; }
.card { background: #fff; border-radius: 18px; padding: 11px 12px 12px; box-shadow: 0 16px 34px rgba(60,20,40,.2); margin-bottom: 12px; }
.card small { display: block; font-family: Rubik; font-weight: 700; font-size: 12.5px; color: #ff6840; letter-spacing: .2px; }
.card p { margin-top: 4px; font-family: Rubik; font-weight: 700; font-size: 17px; line-height: 1.28; color: #1b1840; }
.q { display: flex; gap: 7px; align-items: center; font-family: Rubik; font-weight: 700; font-size: 14.5px; color: #1b1840; }
.q img { width: 26px; height: 26px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.chip { display: inline-flex; align-items: center; gap: 4px; padding: 6px 10px; border-radius: 999px; background: #f6efe6; border: 1.5px solid #ead9c6;
  font-family: Rubik; font-weight: 600; font-size: 13.5px; color: #1b1840; }
.chip.on { background: linear-gradient(160deg, #ffd3a8, #ffb27a); border-color: #ff7a2f; box-shadow: 0 4px 10px rgba(255,110,50,.3); }
.tag { display: inline-flex; align-items: center; gap: 5px; padding: 7px 12px; border-radius: 12px; background: #1b1840; color: #fff;
  font-family: Rubik; font-weight: 700; font-size: 15px; box-shadow: 0 8px 18px rgba(27,24,64,.25); }
.tag b { color: #ffb45f; }
.tz { position: absolute; z-index: 5; }
.say { position: absolute; z-index: 6; background: #fff; border-radius: 18px 18px 18px 4px; padding: 9px 14px; font-family: Rubik; font-weight: 700; font-size: 16px;
  color: #1b1840; box-shadow: 0 12px 26px rgba(60,20,40,.2); }
.swipe { position: absolute; bottom: 16px; left: 22px; font-family: Rubik; font-weight: 700; font-size: 14px; color: #5b4a63; z-index: 6; }
`;
const chatTop = (h, sub) => `<div class="top"><div class="brand">${ICON}<span>TripMaker</span></div><div class="h">${h}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
const chatPage = (body) => `<style>${BASE}${PHONE_CSS}${CHAT_CSS}</style><div class="page">${body}<div class="grain"></div></div>`;
const chips = (list, on = '') => `<div class="chips">${list.map(([e, l]) => `<span class="chip${l === on ? ' on' : ''}">${e} ${l}</span>`).join('')}</div>`;
const WHO = [['🧍', 'לבד'], ['💑', 'זוג'], ['👯', 'חברים'], ['👨‍👩‍👧', 'משפחה עם ילדים'], ['🧑‍🤝‍🧑', 'קבוצה גדולה']];
const PACE = [['🐢', 'רגוע ונינוח'], ['⚖️', 'מאוזן'], ['⚡', 'אינטנסיבי']];
const BUDGET = [['💸', 'חסכוני'], ['👌', 'באמצע'], ['💎', 'מפנק']];

const TZAFI_CHAT = [
  (sh) => chatPage(`${chatTop('תכירו את <em>צפי</em>', 'מתכננים טיול בשיחה, לא בטופס')}
    ${phone(sh.chatHello)}
    <img class="tz" src="${TZAFI('hello')}" alt="" style="width:236px;left:22px;bottom:34px">
    <div class="say" style="left:44px;top:236px">היי, אני צפי 👋<br><span style="font-weight:500;font-size:14px">נבנה יחד את הטיול שלכם</span></div>
    <div class="swipe">החליקו <span style="letter-spacing:2px">‹ ›</span></div>`),
  (sh) => chatPage(`${chatTop('כותבים לו <em>כמו לחבר</em>', 'משפט אחד, וצפי קולט לבד לאן, כמה ימים ועם מי')}
    ${phone(sh.chatTyped)}
    <div class="side">
      <div class="card"><small>כתבתם לצפי</small><p>״${CHAT_SAY}״</p></div>
      <div class="card"><div class="q"><img src="${TZAFI('face')}" alt="">צפי קלט:</div>
        <div class="chips" style="gap:7px;margin-top:10px">${['🇬🇷 <b>יוון</b>', '📅 7 ימים', '👯 חברים', '🍜 אוכל ומסעדות', '🏖️ חופים וים'].map((t) => `<span class="tag">${t}</span>`).join('')}</div></div>
    </div>`),
  (sh) => chatPage(`${chatTop('שאלה אחת בכל פעם,<br>תשובה <em>בלחיצה</em>', '')}
    ${phone(sh.chatBudget)}
    <div class="side" style="top:150px">
      <div class="card"><div class="q"><img src="${TZAFI('face')}" alt="">מי מצטרף לטיול?</div>${chips(WHO, 'חברים')}</div>
      <div class="card"><div class="q"><img src="${TZAFI('face')}" alt="">באיזה קצב?</div>${chips(PACE, 'מאוזן')}</div>
      <div class="card"><div class="q"><img src="${TZAFI('face')}" alt="">ואיך עם התקציב?</div>${chips(BUDGET, 'באמצע')}</div>
    </div>`),
  (sh) => chatPage(`${chatTop('צפי מסכם הכל <em>בכרטיס אחד</em>', 'משנים כל שורה בלחיצה, ואז הוא בונה את הטיול')}
    ${phone(sh.chatReview)}
    <img class="tz" src="${TZAFI('think')}" alt="" style="width:200px;left:34px;bottom:40px">
    <div class="say" style="left:30px;top:250px;width:230px">זהו, יש לי כל מה שצריך ✨<br><span style="font-weight:500;font-size:14px">מסלול שלם, יום אחרי יום</span></div>`),
  () => chatPage(`<div class="top" style="top:40px"><div class="brand">${ICON}<span>TripMaker</span></div>
      <div class="h" style="margin-top:22px;font-size:44px">ספרו לצפי<br><em>לאן בא לכם</em></div></div>
    <img class="tz" src="${TZAFI('cheer')}" alt="" style="width:300px;left:50%;margin-left:-150px;top:210px">
    <div style="position:absolute;left:0;right:0;bottom:58px;text-align:center;z-index:6">
      <div style="display:inline-block;padding:13px 28px;border-radius:999px;background:#1b1840;color:#fff;font-family:Rubik;font-weight:800;font-size:22px;box-shadow:0 12px 26px rgba(27,24,64,.3);direction:ltr">${SITE}</div>
      <div class="chips" style="justify-content:center;margin-top:14px;gap:8px">${['חינם', 'בעברית', 'בלי הרשמה'].map((t) => `<span class="chip" style="font-size:15px;background:#fff">${t}</span>`).join('')}</div>
    </div>`),
];
const CAPTION_TZAFI_CHAT = [
  'תכירו את צפי 🧭',
  '',
  `מתכננים איתו טיול כמו בשיחה עם חבר. כותבים משפט אחד, למשל "${CHAT_SAY}", וצפי קולט לבד לאן, כמה ימים ועם מי.`,
  'מה שחסר הוא שואל, שאלה אחת בכל פעם, ועונים בלחיצה: תאריכים, מי מצטרף, מה כיף לכם, איזה קצב ואיזה תקציב.',
  'בסוף הוא מסכם הכל בכרטיס אחד ובונה מסלול שלם, יום אחרי יום.',
  '',
  `בחינם, בעברית, בלי הרשמה: ${SITE} (הלינק בביו)`,
  '',
  'מה הייתם כותבים לצפי? ספרו בתגובות 👇',
  '',
  '#תכנוןטיול #טיול #טיולעםחברים #טריפמייקר',
].join('\n');

const POSTS = {
  'promo-sentence-1': { html: (s, sh) => sentencePage(1, s, sh), caption: CAPTION_SENTENCE, shots: true },
  'promo-sentence-2': { html: (s, sh) => sentencePage(2, s, sh), caption: CAPTION_SENTENCE, shots: true },
  'promo-sentence-3': { html: (s, sh) => sentencePage(3, s, sh), caption: CAPTION_SENTENCE, shots: true },
  'promo-tzafi': { html: (s) => tzafiPage(s), caption: CAPTION_TZAFI },
  // a carousel: feed size only, 01.jpg … 05.jpg
  'tzafi-chat': { slides: TZAFI_CHAT, caption: CAPTION_TZAFI_CHAT, need: ['chatHello', 'chatTyped', 'chatBudget', 'chatReview'] },
};

async function main() {
  const args = process.argv.slice(2);
  const oi = args.indexOf('--out');
  const out = path.resolve(oi >= 0 ? args.splice(oi, 2)[1] : 'social-out');
  const ids = args.length && args[0] !== 'all' ? args : Object.keys(POSTS);
  for (const id of ids) if (!POSTS[id]) throw new Error(`no promo called "${id}". Promos: ${Object.keys(POSTS).join(', ')}`);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  try {
    const shots = {};
    const need = new Set(ids.flatMap((id) => POSTS[id].need || (POSTS[id].shots ? ['day', 'map'] : [])));
    for (const k of need) shots[k] = 'file://' + await shoot(browser, APP[k], path.join(out, '.shots'));
    if (need.size) console.log(`app screens taken: ${[...need].join(', ')}`);
    for (const id of ids) {
      const dir = path.join(out, id);
      fs.mkdirSync(dir, { recursive: true });
      const pages = POSTS[id].slides
        ? POSTS[id].slides.map((f, i) => [String(i + 1).padStart(2, '0'), SIZES.feed, f])
        : Object.entries(SIZES).map(([size, H]) => [size, H, (sh) => POSTS[id].html(size, sh)]);
      for (const [size, H, render] of pages) {
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, locale: 'he-IL' });
        const pg = await ctx.newPage();
        const bad = [];
        pg.on('requestfailed', (r) => bad.push(r.url()));
        const file = path.join(dir, `.${size}.html`);
        fs.writeFileSync(file, `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"></head><body>${render(shots)}</body></html>`);
        await pg.goto('file://' + file, { waitUntil: 'networkidle', timeout: 45000 });
        await pg.evaluate(() => document.fonts.ready);
        const fontOk = await pg.evaluate(() => document.fonts.check('900 40px Rubik', 'אב'));
        const imgs = await pg.evaluate(() => [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src));
        if (!fontOk || imgs.length || bad.length) throw new Error(`${id} ${size}: ${!fontOk ? 'Rubik not loaded ' : ''}${[...imgs, ...bad].join(', ')}`);
        await pg.screenshot({ path: path.join(dir, `${size}.jpg`), type: 'jpeg', quality: 93 });
        fs.unlinkSync(file);
        await ctx.close();
      }
      fs.writeFileSync(path.join(dir, 'caption.txt'), POSTS[id].caption + '\n');
      console.log(`${id}: ${pages.map(([n]) => n + '.jpg').join(', ')}`);
    }
    fs.rmSync(path.join(out, '.shots'), { recursive: true, force: true });
  } finally { await browser.close(); }
}

if (require.main === module) main().catch((e) => { console.error('promo: ' + (e.stack || e)); process.exit(1); });
module.exports = { POSTS };
