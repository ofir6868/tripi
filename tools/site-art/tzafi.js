// צפי, TripMaker's compass mascot, drawn as vector art in his poses for the app itself.
//
// Why vector and not the AI drawings: the poses were meant to come from Cloudflare's free
// image allowance (tools/site-art/draw.js), which kept refusing for more than a day
// (Dec 11–12 2026, error 4006 long after the 00:00 UTC reset). A drawing in code needs no
// allowance, is 3–6 kB, stays sharp at any size, and every pose is the same character by
// construction: one body, one face, one set of gloves and sneakers, posed by arms, eyes
// and props. The look follows his master picture (tzafi-ref.png): a brass compass case,
// a dark teal glass face with big eyes, an amber needle standing up from the top, white
// gloves, mint sneakers and a mint backpack.
//
//   node tools/site-art/tzafi.js            writes public/img/tzafi/<pose>-v2.svg
//   node tools/site-art/tzafi.js --check    fails if a file there differs from this code
//
// The folder is served immutable: a changed drawing gets a new -vN, never the same name.
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', '..', 'public', 'img', 'tzafi');
const V = 'v2';

const C = {
  line: '#4a2d0e', ink: '#08161c', face: '#d8f3ec', tick: '#5b3a12',
  amber: '#ffb347', orange: '#f07a1a', mint: '#8fd9bf', sky: '#cfe7f5', pink: '#ff8fab',
};

const DEFS = `<defs>
<linearGradient id="br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3a4"/><stop offset=".38" stop-color="#dcaa5b"/><stop offset=".72" stop-color="#a86f2c"/><stop offset="1" stop-color="#6c4317"/></linearGradient>
<linearGradient id="bi" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f2cf86"/><stop offset=".5" stop-color="#c08a3f"/><stop offset="1" stop-color="#7c4f1c"/></linearGradient>
<radialGradient id="gl" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#2f6879"/><stop offset=".5" stop-color="#174151"/><stop offset="1" stop-color="#0a2430"/></radialGradient>
<linearGradient id="lb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f0cb84"/><stop offset="1" stop-color="#a26b2a"/></linearGradient>
<linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f2e2"/><stop offset=".55" stop-color="#8fd9bf"/><stop offset="1" stop-color="#5bb397"/></linearGradient>
<radialGradient id="gv" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d5dee3"/></radialGradient>
</defs>`;

// ---- parts ----------------------------------------------------------------------------

const needle = () => `
<rect x="96" y="34" width="8" height="14" rx="2" fill="url(#lb)"/>
<ellipse cx="100" cy="46" rx="10" ry="4" fill="url(#br)"/>
<path d="M100 5 L115 30 L100 41 L85 30 Z" fill="${C.orange}" stroke="#b4500b" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M100 5 L85 30 L100 41 Z" fill="#ffc45e"/>
<path d="M100 9 L89 29" stroke="#fff3c9" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;

const backpack = () => `
<rect x="134" y="78" width="30" height="68" rx="12" fill="url(#mt)" stroke="#3f8f75" stroke-width="1.5"/>
<rect x="150" y="96" width="10" height="30" rx="4" fill="#79c9ac" stroke="#3f8f75" stroke-width="1.2"/>`;

const ticks = () => {
  let s = '';
  for (let a = 0; a < 360; a += 10) {
    const major = a % 30 === 0;
    const r1 = major ? 43.2 : 44.6, r2 = 48;
    const t = (a * Math.PI) / 180;
    const x1 = 100 + r1 * Math.sin(t), y1 = 100 - r1 * Math.cos(t);
    const x2 = 100 + r2 * Math.sin(t), y2 = 100 - r2 * Math.cos(t);
    s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${C.tick}" stroke-width="${major ? 1.8 : 1}" stroke-linecap="round" opacity=".75"/>`;
  }
  return s;
};

const body = () => `
<circle cx="100" cy="100" r="57" fill="url(#br)" stroke="${C.line}" stroke-width="2"/>
<path d="M58 78 A47 47 0 0 1 120 47" fill="none" stroke="#fff6d8" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
<circle cx="100" cy="100" r="49.5" fill="url(#bi)"/>
${ticks()}
<circle cx="100" cy="100" r="42" fill="url(#gl)" stroke="#3c260b" stroke-width="1.6"/>
<path d="M66 121 A38 38 0 0 0 134 121 A44 30 0 0 1 66 121 Z" fill="#3f8090" opacity=".28"/>`;

// the glass shine goes on last, over the face, like the master's glass dome
const shine = () => `
<path d="M70 86 C70 68 84 59 101 60 C88 63 78 72 76 87 Z" fill="#ffffff" opacity=".32"/>
<circle cx="125" cy="70" r="3" fill="#ffffff" opacity=".35"/>`;

const eye = (cx, cy, look = [0, 0]) => `
<ellipse cx="${cx}" cy="${cy}" rx="8.6" ry="9.6" fill="#ffffff"/>
<circle cx="${cx + look[0]}" cy="${cy + look[1]}" r="6" fill="#3e9c87"/>
<circle cx="${cx + look[0]}" cy="${cy + look[1]}" r="3.4" fill="${C.ink}"/>
<circle cx="${cx + look[0] - 2}" cy="${cy + look[1] - 2.6}" r="1.9" fill="#ffffff"/>`;

const closed = (cx, cy) => `<path d="M${cx - 8} ${cy + 2} Q${cx} ${cy - 8} ${cx + 8} ${cy + 2}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round"/>`;

const brow = (cx, cy, tilt = 0) => `<path d="M${cx - 7} ${cy + tilt} Q${cx} ${cy - 4} ${cx + 7} ${cy - tilt}" fill="none" stroke="${C.face}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;

const MOUTH = {
  smile: `<path d="M89 114 Q100 123 111 114" fill="none" stroke="${C.face}" stroke-width="2.8" stroke-linecap="round"/>`,
  open: `<path d="M87 112 Q100 128 113 112 Q100 116 87 112 Z" fill="#061015" stroke="${C.face}" stroke-width="2.2" stroke-linejoin="round"/><path d="M94 119 Q100 123 106 119 Q100 117 94 119 Z" fill="#ff8f8f"/>`,
  flat: `<path d="M91 117 Q96 114 100 117 T109 116" fill="none" stroke="${C.face}" stroke-width="2.6" stroke-linecap="round"/>`,
  sheep: `<path d="M90 116 Q95 120 100 116 Q105 120 110 116" fill="none" stroke="${C.face}" stroke-width="2.6" stroke-linecap="round"/>`,
  o: `<ellipse cx="103" cy="117" rx="3.6" ry="4.2" fill="#061015" stroke="${C.face}" stroke-width="2"/>`,
};

const FACES = {
  happy: () => eye(85, 95) + eye(115, 95) + brow(85, 81) + brow(115, 81) + MOUTH.smile,
  joy: () => closed(85, 96) + closed(115, 96) + MOUTH.open,
  focus: () => eye(85, 97, [0, 2.4]) + eye(115, 97, [0, 2.4]) + brow(85, 84, -1) + brow(115, 84, 1) + MOUTH.smile,
  puzzled: () => eye(85, 96, [1.5, 0]) + eye(115, 96, [1.5, 0]) + brow(85, 79, 3) + brow(115, 84, -1) + MOUTH.flat,
  sheepish: () => closed(85, 96) + closed(115, 96) + brow(85, 82, -2) + brow(115, 82, 2) + MOUTH.sheep,
  think: () => eye(85, 95, [2.2, -2.6]) + eye(115, 95, [2.2, -2.6]) + brow(85, 80, 1) + brow(115, 79, -2) + MOUTH.o,
};

const glove = (x, y, r = 9) => `
<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gv)" stroke="#9fb0ba" stroke-width="1.4"/>
<path d="M${x - r * 0.45} ${y - r * 0.15} q${r * 0.45} ${r * 0.35} ${r * 0.9} 0" fill="none" stroke="#b9c7ce" stroke-width="1.2" stroke-linecap="round"/>`;

// an arm from the shoulder to the hand along one curve; the glove sits on its end
const arm = (sx, sy, cx, cy, hx, hy) => `<path d="M${sx} ${sy} Q${cx} ${cy} ${hx} ${hy}" fill="none" stroke="${C.line}" stroke-width="8.5" stroke-linecap="round"/><path d="M${sx} ${sy} Q${cx} ${cy} ${hx} ${hy}" fill="none" stroke="url(#lb)" stroke-width="5.5" stroke-linecap="round"/>`;

const legs = () => `
<rect x="84" y="150" width="8" height="30" rx="3" fill="url(#lb)" stroke="${C.line}" stroke-width="1.4"/>
<rect x="108" y="150" width="8" height="30" rx="3" fill="url(#lb)" stroke="${C.line}" stroke-width="1.4"/>
${shoe(86)}${shoe(114)}`;

function shoe(cx) {
  return `<path d="M${cx - 15} 189 C${cx - 15} 180 ${cx - 9} 175 ${cx - 1} 175 C${cx + 9} 175 ${cx + 16} 180 ${cx + 16} 189 Z" fill="url(#mt)" stroke="#3f8f75" stroke-width="1.4"/>
<rect x="${cx - 17}" y="187" width="35" height="6" rx="3" fill="#f6faf9" stroke="#b7c6c2" stroke-width="1"/>
<path d="M${cx - 5} 180 l6 0 M${cx - 4} 183.5 l6 0" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`;
}

// ---- props ------------------------------------------------------------------------------

const map = (upside) => {
  const route = upside
    ? '<path d="M138 140 C120 160 104 132 86 154 S64 152 60 146" fill="none" stroke="#f07a1a" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M60 158 l-5 -9 a6 6 0 1 1 10 0 Z" fill="#e2473b" transform="rotate(180 60 152)"/>'
    : '<path d="M62 160 C80 140 96 168 114 146 S136 148 140 154" fill="none" stroke="#f07a1a" stroke-width="2.6" stroke-dasharray="4 4" stroke-linecap="round"/><path d="M140 154 l-5 -9 a6 6 0 1 1 10 0 Z" fill="#e2473b"/>';
  return `
<path d="M50 132 L84 128 L116 134 L150 129 L154 172 L118 177 L86 171 L52 176 Z" fill="${C.sky}" stroke="#6f9db8" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M84 128 L86 171 M116 134 L118 177" stroke="#8fb5cb" stroke-width="1.4"/>
<path d="M50 132 L84 128 L86 171 L52 176 Z M116 134 L150 129 L154 172 L118 177 Z" fill="#a9d0e8" opacity=".55"/>
<path d="M70 140 q6 6 0 12 M128 158 q8 -2 10 6" fill="none" stroke="#7fb79a" stroke-width="2" stroke-linecap="round" opacity=".8"/>
${route}`;
};

const question = () => `<text x="160" y="52" font-family="Arial Rounded MT Bold, Arial, sans-serif" font-weight="700" font-size="34" fill="${C.amber}" stroke="#b4500b" stroke-width="1.4" transform="rotate(12 160 40)">?</text>`;

const suitcase = () => `
<path d="M-26 132 L30 120 L34 136 L-22 148 Z" fill="#1f8a8a" stroke="#0e5454" stroke-width="1.6" stroke-linejoin="round"/>
<rect x="-24" y="146" width="58" height="44" rx="7" fill="#26a3a0" stroke="#0e5454" stroke-width="1.6"/>
<rect x="-18" y="146" width="46" height="9" rx="3" fill="#178080" opacity=".7"/>
<path d="M-12 162 h34 M-12 172 h34" stroke="#bff0ea" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<rect x="-6" y="190" width="7" height="4" rx="1.5" fill="#0e5454"/><rect x="17" y="190" width="7" height="4" rx="1.5" fill="#0e5454"/>`;

const plane = (x, y) => `
<g transform="translate(${x} ${y}) rotate(-18)">
<path d="M0 0 L34 -10 L10 8 Z" fill="#ffffff" stroke="#7b97a6" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M10 8 L34 -10 L14 14 Z" fill="#dce8ee" stroke="#7b97a6" stroke-width="1.3" stroke-linejoin="round"/>
</g>
<path d="M${x - 30} ${y + 18} q10 -8 22 -6" fill="none" stroke="${C.sky}" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>`;

const cable = () => `
<path d="M40 150 C34 168 52 176 44 192" fill="none" stroke="${C.orange}" stroke-width="4" stroke-linecap="round"/>
<rect x="37" y="188" width="14" height="10" rx="2" fill="#5c6b73"/>
<path d="M41 198 v5 M47 198 v5" stroke="#aeb9bf" stroke-width="2" stroke-linecap="round"/>
<path d="M60 194 l6 -4 M62 200 l7 0" stroke="${C.amber}" stroke-width="2" stroke-linecap="round"/>`;

const drop = () => `<path d="M56 50 C50 60 50 66 56 67 C62 66 62 60 56 50 Z" fill="#9fdcf2" stroke="#4d9cbc" stroke-width="1.2"/>`;

const waveLines = () => `<path d="M186 60 q6 6 4 14 M193 55 q8 9 5 20" fill="none" stroke="${C.amber}" stroke-width="2.4" stroke-linecap="round"/>`;

const confetti = () => {
  const bits = [
    [30, 40, C.amber, 20], [170, 30, C.mint, -25], [18, 96, C.pink, 40], [184, 104, C.amber, -10],
    [52, 20, C.pink, -35], [150, 14, C.sky, 15], [8, 60, C.sky, -20], [196, 70, C.pink, 30],
  ];
  return bits.map(([x, y, c, r]) => `<rect x="${x}" y="${y}" width="9" height="5" rx="1.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')
    + `<circle cx="40" cy="64" r="3" fill="${C.mint}"/><circle cx="162" cy="52" r="3" fill="${C.amber}"/><circle cx="24" cy="128" r="2.6" fill="${C.amber}"/><circle cx="178" cy="132" r="2.6" fill="${C.mint}"/>`;
};

// three bubbles that light up in turn: the "I'm on it" of the waiting screens
const thought = () => [[146, 50, 4], [160, 34, 6], [178, 16, 8]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.sky}" stroke="#6f9db8" stroke-width="1.2"><animate attributeName="opacity" values=".25;1;.25" dur="1.5s" begin="${(i * 0.3).toFixed(1)}s" repeatCount="indefinite"/></circle>`).join('');

// ---- poses ------------------------------------------------------------------------------
// Each pose: what is drawn behind the body, the face, the arms, and what is drawn in front.
// Shoulders sit at (48,120) and (152,120); hands end where the pose needs them.

const SH = { l: [48, 120], r: [152, 120] };
const down = { l: arm(...SH.l, 34, 132, 32, 150) + glove(32, 151), r: arm(...SH.r, 166, 132, 168, 150) + glove(168, 151) };

const POSES = {
  // hello: the opening of the planner and the sign-in box
  hello: { face: 'happy', back: backpack(), arms: down.l + arm(...SH.r, 176, 112, 178, 72) + glove(178, 70), front: waveLines() },
  // building a route on the map: the AI build screen
  map: { face: 'focus', back: backpack(), arms: '', front: map(false) + arm(...SH.l, 40, 130, 54, 136) + glove(54, 136, 8.5) + arm(...SH.r, 160, 130, 146, 133) + glove(146, 133, 8.5) },
  // a page or trip that isn't there: the map upside down
  lost: { face: 'puzzled', back: backpack(), arms: '', front: map(true) + arm(...SH.l, 40, 130, 54, 136) + glove(54, 136, 8.5) + arm(...SH.r, 160, 130, 146, 133) + glove(146, 133, 8.5) + question() },
  // nothing here yet: an open suitcase and a paper plane, ready to go
  empty: { face: 'happy', back: suitcase() + backpack(), arms: down.l + arm(...SH.r, 176, 110, 172, 80) + glove(172, 80), front: plane(170, 56), viewBox: '-30 0 246 205' },
  // something failed: a sheepish hand behind the head, an unplugged cable
  oops: { face: 'sheepish', back: backpack(), arms: arm(...SH.r, 170, 96, 150, 70) + glove(150, 68) + arm(...SH.l, 36, 134, 40, 150) + glove(40, 151), front: cable() + drop(), viewBox: '0 0 200 206' },
  // a trip saved and ready to share
  cheer: { face: 'joy', back: confetti() + backpack(), arms: arm(...SH.l, 30, 104, 30, 72) + glove(30, 70) + arm(...SH.r, 170, 104, 170, 72) + glove(170, 70), front: '' },
  // waiting on something: a hand at the rim, thinking bubbles that light up in turn
  think: { face: 'think', back: backpack(), arms: down.r + arm(...SH.l, 40, 150, 76, 140) + glove(78, 139), front: thought() },
};

function svg(name) {
  const p = POSES[name];
  const vb = p.viewBox || '0 0 200 200';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="צפי">${DEFS}
${p.back}
${legs()}
${body()}
${FACES[p.face]()}
${shine()}
${needle()}
${p.arms}
${p.front}
</svg>
`.replace(/\n\s*\n/g, '\n');
}

// the head alone, square: an avatar for the planner's chat and small icons
function face() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="36 2 128 160" role="img" aria-label="צפי">${DEFS}
${body()}
${FACES.happy()}
${shine()}
${needle()}
</svg>
`.replace(/\n\s*\n/g, '\n');
}

const FILES = Object.fromEntries([
  ...Object.keys(POSES).map((n) => [`${n}-${V}.svg`, svg(n)]),
  [`face-${V}.svg`, face()],
]);

if (require.main === module) {
  const check = process.argv.includes('--check');
  let bad = 0;
  for (const [file, body] of Object.entries(FILES)) {
    const p = path.join(OUT, file);
    if (check) {
      const now = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
      if (now !== body) { console.error(`tzafi: ${file} differs from tools/site-art/tzafi.js`); bad++; }
    } else {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(p, body);
      console.log(`${file}  ${(Buffer.byteLength(body) / 1024).toFixed(1)} kB`);
    }
  }
  if (bad) process.exit(1);
}

module.exports = { FILES, POSES };
