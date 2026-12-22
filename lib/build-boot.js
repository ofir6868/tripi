// The build screen before there is a build screen.
//
// From the tap on "build" in /plan to the build overlay on the trip page there used to be
// four screens in a row: the planning chat still standing while the trip was created, a
// boarding pass, the trip page's compass loader, and only then "צפי בונה את הטיול".
// Ofir, 2026-12-14, twice: "זה פותח את דף התכנון לשבריר שניה ואז משתלט על המסך" /
// "עדיין מוצג דף התכנון לשניה לפני הטעינה". A frame-by-frame film of the flow
// (4x slower CPU) showed /plan standing ~1 s after the tap, and the trip page's overlay
// fading in at the same moment as the loader faded out — the planning chat behind both,
// see-through, for those frames (Safari draws a backdrop-filter late inside a fade).
//
// So the build screen is one static, opaque screen, inlined into the HTML of both pages
// with its own CSS (no wait on a stylesheet, a script or a font):
//   /plan      shows it in the same frame as the tap (plan.js), before anything is sent;
//   /trip/CODE shows it from the very first paint when the wizard left its mark
//              (the inline script below, which runs before the page draws), and it gives
//              way to the real overlay (trip-plan.js) only once that is on, solid, under it.
// Both pages draw it the same, so the navigation between them is not seen at all.

const CSS = `
#build-boot{position:fixed;inset:0;z-index:950;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;
background:radial-gradient(52% 44% at 82% 6%,rgba(255,104,64,.16),transparent 70%),radial-gradient(46% 40% at 8% 88%,rgba(92,222,200,.10),transparent 70%),linear-gradient(180deg,#151a31 0%,#0c0e1c 60%,#07080f 100%);
color:#f5efe3;transition:opacity .35s ease}
html.tm-boot #build-boot{display:flex}
html.tm-boot,html.tm-boot body{overflow:hidden}html.tm-boot .mg-stage{visibility:hidden}
#build-boot.out{opacity:0;pointer-events:none}
#build-boot .bb-glow{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 110px 24px rgba(255,104,64,.38);animation:bb-breathe 3s ease-in-out infinite alternate}
#build-boot .bb-glow.g2{box-shadow:inset 0 0 230px 70px rgba(255,150,74,.45);opacity:0;animation-name:bb-breathe-b}
#build-boot .bb-room{visibility:hidden}
#build-boot .bb-room b{display:block;margin:14px auto 0;max-width:300px;font-size:.92rem;line-height:1.55;font-weight:400}
#build-boot .bb-room i{display:block;margin-top:14px;min-height:1.5em;font-size:.85rem}
#build-boot img{position:relative;width:104px;height:104px;margin-bottom:14px;border-radius:50%;object-fit:cover}
#build-boot h2{position:relative;margin:0;font-family:'Rubik','Assistant',system-ui,sans-serif;font-weight:700;font-size:clamp(1.5rem,5vw,2.3rem);line-height:1.2;color:#f5efe3;text-shadow:0 0 40px rgba(255,150,74,.35)}
#build-boot p{position:relative;margin:12px 0 0;min-height:1.6em;color:#ff964a;font-weight:600;font-size:1.02rem;font-family:'Assistant','Rubik',system-ui,sans-serif}
#build-boot .bb-bar{position:relative;width:min(320px,78vw);height:8px;margin:18px auto 0;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.14)}
#build-boot .bb-bar i{position:absolute;inset:0 0 0 auto;width:30%;border-radius:inherit;background:linear-gradient(to left,#ff964a,#ffb27a);animation:bb-run 1.4s ease-in-out infinite}
@keyframes bb-breathe{from{opacity:1}to{opacity:.25}}
@keyframes bb-breathe-b{from{opacity:0}to{opacity:1}}
@keyframes bb-run{from{transform:translateX(0)}to{transform:translateX(-240%)}}
@media (prefers-reduced-motion:reduce){#build-boot .bb-glow,#build-boot .bb-bar i{animation:none}#build-boot{transition:none}}
`.replace(/\n/g, '');

// .bb-room holds the room the build screen's estimate lines take, unseen, so the
// picture and the title stand exactly where they will stand on the real screen
const HTML = `<div id="build-boot" role="status" aria-live="polite"><div class="bb-glow"></div><div class="bb-glow g2"></div>` +
  `<img src="/img/tzafi/friend-aea7452c.webp" alt="" width="104" height="104" decoding="async">` +
  `<h2>צפי בונה את הטיול</h2><p>כותבים את הימים, אחד אחד</p><div class="bb-bar"><i></i></div>` +
  `<div class="bb-room" aria-hidden="true"><b>זה לוקח כחצי דקה. אפשר להשאיר את הדף פתוח ולחזור — המסלול יחכה כאן.</b><i>מדפדף במדריכי טיולים…</i></div></div>`;

// trip page: decide before the first paint. The same mark trip.js reads (tm_build_curtain,
// set by plan.js just before it leaves): this trip, opened on #plan.
const TRIP_SCRIPT = `<script>(function(){try{var c=sessionStorage.getItem('tm_build_curtain');` +
  `if(c&&location.hash==='#plan'&&location.pathname.replace(/\\/+$/,'').slice(-c.length-1)==='/'+c)` +
  `document.documentElement.classList.add('tm-boot');}catch(e){}})();</script>`;

// put it into a page's HTML: the style at the end of <head>, the screen first in <body>.
// The trip page's line goes before the first stylesheet: a script after one waits for it,
// and holds back everything of the page behind it (lib/page-shell.js)
function inject(html, { trip = false } = {}) {
  return (trip ? html.replace('<link rel="stylesheet"', (m) => `${TRIP_SCRIPT}\n  ${m}`) : html)
    .replace('</head>', `<style id="build-boot-css">${CSS}</style>\n</head>`)
    .replace(/<body([^>]*)>/, (m) => `${m}\n${HTML}`);
}

module.exports = { inject, CSS, HTML, TRIP_SCRIPT };
