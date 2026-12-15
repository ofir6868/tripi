// The English version gets the RTL stylesheets mirrored on the way out (lib/i18n.js
// flipCss → /ltr/css/…). A bad flip doesn't fail loudly: on Dec 15 2026 a border-color
// with a nested color-mix() came out with unbalanced parentheses, and the browser dropped
// every rule after it — 2,800 of trip.css's 3,000, so the English trip page lost its tab
// bar, its hero and its layout while the Hebrew page was fine. This makes that a failed
// check instead of a screenshot from the owner's phone:
// - every stylesheet, mirrored, has exactly as many rules and blocks as the original, and
//   every declaration keeps its parentheses (a flip that changed them is a flip bug);
// - every page, in English, asks for the mirrored copy of every stylesheet the Hebrew one
//   asks for (none left on /css/), each one is served, and the two versions load the same
//   scripts in the same order — the English page only adds its dictionary.
const fs = require('fs');
const path = require('path');
const i18n = require('../lib/i18n');
const buildBoot = require('../lib/build-boot');

const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'public');
let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };

// the structure of a stylesheet, read the way a browser tokenizes it: comments and
// strings skipped, every "{" opens a block, and what comes before it is a rule's prelude
function shape(css) {
  const preludes = []; let depth = 0; let paren = 0; let cur = ''; let i = 0; let worst = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '/' && css[i + 1] === '*') { const e = css.indexOf('*/', i + 2); i = e < 0 ? css.length : e + 2; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== c && css[j] !== '\n') j += css[j] === '\\' ? 2 : 1;
      cur += css.slice(i, j + 1); i = j + 1; continue;
    }
    if (c === '(') paren++;
    else if (c === ')') paren--;
    if (paren < 0) worst = Math.min(worst, paren);
    if (c === '{' && paren === 0) { preludes.push(cur.trim().replace(/\s+/g, ' ')); depth++; cur = ''; }
    else if (c === '}' && paren === 0) { depth--; cur = ''; }
    else if (c === ';' && paren === 0) cur = '';
    else cur += c;
    i++;
  }
  return { preludes, depth, paren, worst };
}

const sheets = fs.readdirSync(path.join(PUB, 'css')).filter((f) => f.endsWith('.css'));
let rules = 0;
for (const f of sheets) {
  const src = fs.readFileSync(path.join(PUB, 'css', f), 'utf8');
  const out = i18n.ltrCss(f);
  if (out == null) { fail(`${f}: /ltr/css/${f} is not served`); continue; }
  const a = shape(src); const b = shape(out);
  if (b.paren !== 0 || b.worst < 0) fail(`${f}: the mirrored copy has unbalanced parentheses (the browser drops everything after them)`);
  if (a.preludes.length !== b.preludes.length || b.depth !== 0) {
    fail(`${f}: ${a.preludes.length} blocks in Hebrew, ${b.preludes.length} mirrored`);
  } else {
    // a mirrored selector may only differ where it names a side (.x-left), never vanish
    const k = a.preludes.findIndex((p, n) => p.replace(/left|right/g, '') !== b.preludes[n].replace(/left|right/g, ''));
    if (k >= 0) fail(`${f}: block ${k} became "${b.preludes[k].slice(0, 80)}" (was "${a.preludes[k].slice(0, 80)}")`);
  }
  rules += a.preludes.length;
  // every declaration the flip touched keeps its parentheses balanced (lib/i18n.js would
  // quietly keep the RTL value for one that doesn't; here it is a failure)
  src.replace(/(\{|;)(\s*)([-a-zA-Z]+)(\s*:\s*)([^;{}]*)(?=;|\})/g, (m, o, w, prop, c, val) => {
    const [, nv] = i18n.flipDecl(prop, val);
    const bal = (s) => { let d = 0; for (const ch of s) { if (ch === '(') d++; else if (ch === ')' && --d < 0) return -1; } return d; };
    if (bal(nv) !== bal(val)) fail(`${f}: "${prop}: ${val.trim().slice(0, 70)}" flips to "${nv.trim().slice(0, 70)}"`);
    return m;
  });
}

// ---------- the pages ----------
const tags = (html, re) => [...html.matchAll(re)].map((m) => m[1].replace(/\?v=[^"]*$/, ''));
const SHEET = /<link rel="stylesheet" href="([^"]+)"/g;
const SCRIPT = /<script[^>]*\ssrc="([^"]+)"/g;
const EN_ONLY = new Set(['/js/places-en.js', '/js/i18n-en.js']);
const pages = fs.readdirSync(PUB).filter((f) => f.endsWith('.html') && !/^(admin|google)/.test(f));
for (const file of pages) {
  let raw = fs.readFileSync(path.join(PUB, file), 'utf8');
  if (file === 'plan.html' || file === 'trip.html') raw = buildBoot.inject(raw, { trip: file === 'trip.html' });
  const he = i18n.localizePage(raw, 'he', {});
  const en = i18n.localizePage(raw, 'en', {});
  if (!/<html lang="en" dir="ltr">/.test(en)) fail(`${file}: the English page is not <html lang="en" dir="ltr">`);
  const sh = tags(he, SHEET); const se = tags(en, SHEET);
  if (sh.length !== se.length) fail(`${file}: ${sh.length} stylesheets in Hebrew, ${se.length} in English`);
  sh.forEach((h, n) => {
    const e = se[n] || '';
    if (h.startsWith('/css/')) {
      if (e !== '/ltr' + h) fail(`${file}: ${h} is not swapped for its mirror in English (got ${e || 'nothing'})`);
      else if (i18n.ltrCss(path.basename(h)) == null) fail(`${file}: ${e} is not served`);
    } else if (e !== h) fail(`${file}: stylesheet ${n} is ${h} in Hebrew and ${e} in English`);
  });
  const jh = tags(he, SCRIPT); const je = tags(en, SCRIPT).filter((s) => !EN_ONLY.has(s));
  if (jh.join('|') !== je.join('|')) fail(`${file}: the English page loads other scripts than the Hebrew one`);
  if (/\shref="\/css\//.test(en.replace(/<link rel="preload"[^>]*>/g, ''))) fail(`${file}: the English page still links a stylesheet on /css/`);
}

// Google and the Hebrew reader (Dec 15 2026: "trip maker" brought up /en first): the Hebrew
// home page carries the Latin brand too and is the one page that declares the WebSite;
// an /en address opened from Israel or a Hebrew browser goes to its Hebrew twin, never
// for a crawler or someone who chose English
{
  const raw = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8');
  const he = i18n.localizePage(raw, 'he', { pathHe: '/', pathEn: '/en' });
  const en = i18n.localizePage(raw, 'en', { pathHe: '/', pathEn: '/en' });
  const title = (/<title>([^<]*)<\/title>/.exec(he) || [])[1] || '';
  if (!/טריפ מייקר/.test(title) || !/TripMaker/.test(title)) fail(`the Hebrew home title lacks "טריפ מייקר" or "TripMaker": ${title}`);
  if (!/"@type":"WebSite"/.test(he)) fail('the Hebrew home page lost its WebSite schema');
  if (/"@type":"WebSite"/.test(en)) fail('the English home page declares the WebSite again');
  if (!/hreflang="x-default" href="https:\/\/tripmaker\.co\.il\/"/.test(he)) fail('x-default is not the Hebrew home page');
  if (/<title>[^<]*[\u0590-\u05FF]/.test(en)) fail('the English home title is not translated');
  const go = (p, h = {}) => {
    const req = { method: 'GET', path: p.split('?')[0], originalUrl: p, headers: h };
    let to = null;
    i18n.steerHebrew(req, { set() {}, redirect(_c, u) { to = u; } }, () => {});
    return to;
  };
  const cases = [
    ['/en', { 'cf-ipcountry': 'IL' }, '/'],
    ['/en/destinations/rome', { 'accept-language': 'he-IL,he;q=0.9,en;q=0.8' }, '/destinations/rome'],
    ['/en', { 'cf-ipcountry': 'IL', 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }, null],
    ['/en', { 'cf-ipcountry': 'IL', cookie: 'tm_lang=en' }, null],
    ['/en?lang=en', { 'cf-ipcountry': 'IL' }, null],
    ['/en', { 'cf-ipcountry': 'US', 'accept-language': 'en-US,en;q=0.9' }, null],
    ['/destinations', { 'cf-ipcountry': 'IL' }, null],
    ['/en', { 'x-vercel-ip-country': 'IL', referer: 'https://www.google.com/' }, '/'],
    ['/en/destinations', { 'x-vercel-ip-country': 'IL', referer: 'https://tripmaker.co.il/en/about' }, null],
    ['/en', { 'x-vercel-ip-country': 'IL', cookie: 'tm_lang=he' }, '/'],
  ];
  for (const [p, h, want] of cases) { const got = go(p, h); if (got !== want) fail(`steerHebrew ${p} ${JSON.stringify(h)}: ${got} instead of ${want}`); }
}

console.log(`ltr: ${sheets.length} stylesheets (${rules} blocks) mirror whole, ${pages.length} pages load their mirrors${bad ? `, ${bad} problems` : ''}`);
process.exit(bad ? 1 : 0);
