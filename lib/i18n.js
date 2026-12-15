// The English version, server half. Hebrew stays the product (PLAYBOOK §1); English is a
// layer on top of it, decided here per request:
//
// - which language a request is in (langOf): the visitor's own choice (cookie tm_lang, set
//   by the switch in the header or by opening /en) wins; with no choice yet, an app page
//   opens in Hebrew for anyone in Israel (Vercel's geo header) or whose browser asks for
//   Hebrew, and in English for everyone else. The Hebrew home page and guides never switch
//   on their own — crawlers have no cookie, and Hebrew is what those addresses are.
// - the AI answers in the page's language: the request's language is carried in
//   AsyncLocalStorage (middleware below) and routes/ai.js aiJson() adds one line to every
//   prompt when it is English — no route has to pass it along.
// - an English page leaves already translated (localizePage): <html lang="en" dir="ltr">,
//   the static text through the same dictionary the browser uses (public/js/i18n.js), the
//   stylesheets swapped for mirrored copies (/ltr/css/…, flipCss below).
const fs = require('fs');
const path = require('path');
const { AsyncLocalStorage } = require('async_hooks');
const TM_I18N = require('../public/js/i18n.js');

const als = new AsyncLocalStorage();

function cookieLang(req) {
  const m = /(?:^|;\s*)tm_lang=(en|he)\b/.exec(req.headers.cookie || '');
  return m ? m[1] : null;
}
// a visitor with no choice yet: Israel or a Hebrew browser → Hebrew, anyone else → English
// Hebrew is the product. English is never guessed (not from the country, not from the
// browser's language): it opens only for someone who came in through an /en address,
// followed a ?lang=en link from one, or picked English in the account settings — and the
// tm_lang cookie keeps that choice. An Israeli never meets English unless they chose it.
function langOf(req) {
  if (req._tmLang) return req._tmLang;
  const p = req.path || '';
  // ?lang= is a link's own say (an English guide's "plan this trip" button): it beats an
  // older cookie for this page, and the page then stores it (public/js/i18n.js)
  const q = /[?&]lang=(en|he)\b/.exec(req.originalUrl || req.url || '');
  let lang = q ? q[1] : cookieLang(req);
  if (!lang) lang = p === '/en' || p.startsWith('/en/') ? 'en' : 'he';
  if (p === '/en' || p.startsWith('/en/')) lang = 'en';
  req._tmLang = lang;
  return lang;
}
// pages that have a Hebrew address of their own, which must not turn English for a crawler
const isIndexable = (p) => p === '/' || /^\/(destinations|routes|terms|privacy|accessibility|credits)(\/|$)/.test(p);

// An English address opened by someone who reads Hebrew — a search result, a shared link —
// goes to its Hebrew twin, so the English version stays out of an Israeli's way (Ofir,
// Dec 11/15 2026). Only a visitor with no choice yet: the tm_lang cookie or ?lang=en is a
// choice (English picked in the account settings sets it). Crawlers and link previews are never moved: they
// get the page the address names, as anyone abroad does, and hreflang tells Google which
// copy is for whom.
const BOT = /bot|crawl|spider|slurp|google|bing|yandex|baidu|duckduck|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless/i;
function readsHebrew(req) {
  const country = String(req.headers['cf-ipcountry'] || req.headers['x-vercel-ip-country'] || '').toUpperCase();
  const al = String(req.headers['accept-language'] || '').toLowerCase();
  return country === 'IL' || /(^|,)\s*(he|iw)\b/.test(al);
}
function hebrewTwin(p) {
  if (p === '/en' || p === '/en/') return '/';
  if (/^\/en\/(destinations|about)(\/|$)/.test(p)) return p.slice(3);
  return null;
}
function steerHebrew(req, res, next) {
  if (req.method !== 'GET' || !/^\/en(\/|$)/.test(req.path)) return next();
  const to = hebrewTwin(req.path);
  // a step inside the site (an English page's own link) is a choice already made
  const inside = /^https?:\/\/(www\.)?tripmaker\.co\.il(\/|$)/i.test(String(req.headers.referer || ''));
  if (!to || inside || cookieLang(req) === 'en' || /[?&]lang=en\b/.test(req.originalUrl) || BOT.test(req.headers['user-agent'] || '') || !readsHebrew(req)) return next();
  res.set('Vary', 'Cookie, Accept-Language, Referer, CF-IPCountry, X-Vercel-IP-Country');
  res.set('Cache-Control', 'private, no-store');
  return res.redirect(302, to);
}

function middleware(req, res, next) {
  const lang = langOf(req);
  als.run({ lang }, next);
}
const current = () => (als.getStore() || {}).lang || 'he';

// one line on the end of every prompt (routes/ai.js), when the visitor reads English
const AI_NOTE = 'LANGUAGE: The traveller uses the English version of the app. Write every '
  + 'user-facing text in this answer (names, titles, descriptions, tips, messages, questions) '
  + 'in natural English, and place names in their common English form — even where the '
  + 'instructions above say Hebrew. Keep JSON keys, ids, codes and enum values exactly as specified.';
const aiNote = () => (current() === 'en' ? AI_NOTE : '');

// ---------- the page ----------
const tr = TM_I18N.tr;
const HEB = /[֐-׿]/;
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const encodeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encodeAttr = (s) => encodeText(s).replace(/"/g, '&quot;');

function deepTr(v) {
  if (typeof v === 'string') return tr(v);
  if (Array.isArray(v)) return v.map(deepTr);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = k === 'inLanguage' ? 'en' : deepTr(x);
    return o;
  }
  return v;
}

// translate the text and the visible attributes of an HTML document, leaving scripts,
// styles and the markup itself alone
function translateHtml(html) {
  const parts = html.split(/(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->)/i);
  return parts.map((part, i) => {
    if (i % 2) {
      // structured data says the same as the page, in the page's language
      const ld = /^(<script[^>]*application\/ld\+json[^>]*>)([\s\S]*?)(<\/script>)$/i.exec(part);
      if (ld) {
        try { return ld[1] + JSON.stringify(deepTr(JSON.parse(ld[2]))).replace(/</g, '\\u003c') + ld[3]; } catch { return part; }
      }
      return part;
    }
    return part
      .replace(/>([^<]+)</g, (m, text) => (HEB.test(text) ? `>${encodeText(tr(decode(text)))}<` : m))
      .replace(/(\s(?:placeholder|title|aria-label|alt|content|value|data-tip|data-label|data-placeholder)=")([^"]*)"/g,
        (m, pre, val) => (HEB.test(val) ? `${pre}${encodeAttr(tr(decode(val)))}"` : m));
  }).join('');
}

const ORIGIN = 'https://tripmaker.co.il';
// pathEn: the English twin of this page's address, when it has one (/en, /en/destinations/…)
function localizePage(html, lang, { pathHe = null, pathEn = null } = {}) {
  // the switch rides on every page, both languages
  const switchTag = '<script defer src="/js/i18n.js"></script>';
  let out = html;
  if (lang !== 'en') {
    if (pathHe && pathEn) out = addAlternates(out, pathHe, pathEn);
    return out.replace(/(<script defer src="\/js\/)/, `${switchTag}\n  $1`);
  }
  out = translateHtml(out)
    // the site's own name is declared once, on the Hebrew home page: an English copy of the
    // same WebSite (same @id, an English name) let Google weigh /en as the brand's home
    // for "trip maker" (Dec 15 2026)
    .replace(/\s*<script type="application\/ld\+json">\{[^<]*"@type":"WebSite"[^<]*<\/script>/g, '')
    .replace(/<html lang="he" dir="rtl">/, '<html lang="en" dir="ltr">')
    .replace(/data-aaa-lang="he"/g, 'data-aaa-lang="en"')
    .replace(/content="he_IL"/g, 'content="en_US"')
    // mirrored stylesheets, and the Latin faces preloaded instead of the Hebrew ones
    .replace(/(<link rel="stylesheet" href=")\/css\//g, '$1/ltr/css/')
    .replace(/\/fonts\/(rubik-var|assistant|suez-one)-hebrew\.woff2/g, '/fonts/$1-latin.woff2')
    // links stay English: the home page and the guides have /en addresses of their own
    // (crawlers follow these; people get the same from i18n.js's click handler)
    .replace(/href="\/destinations\b/g, 'href="/en/destinations')
    .replace(/href="\/"/g, 'href="/en"')
    .replace(/(<script defer src="\/js\/)/,
      `<script defer src="/js/places-en.js"></script>\n  <script defer src="/js/i18n-en.js"></script>\n  ${switchTag}\n  $1`);
  if (pathEn) {
    out = out.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${ORIGIN}${pathEn}">`)
      .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${ORIGIN}${pathEn}"`);
    if (pathHe) out = addAlternates(out, pathHe, pathEn);
  }
  return out;
}
function addAlternates(html, pathHe, pathEn) {
  if (/hreflang="en"/.test(html)) return html;
  const tags = `<link rel="alternate" hreflang="he" href="${ORIGIN}${pathHe}">\n  `
    + `<link rel="alternate" hreflang="en" href="${ORIGIN}${pathEn}">\n  `
    + `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathHe}">\n  `;
  // a page that already names its Hebrew alternate keeps it once
  const cleaned = html.replace(/\s*<link rel="alternate" hreflang="(?:he|x-default)" href="[^"]*">/g, '');
  return cleaned.replace(/<\/head>/, `  ${tags}</head>`);
}

// ---------- the stylesheets ----------
// The CSS is written for RTL. Logical properties (margin-inline-start, inset-inline-end)
// already follow dir="ltr" by themselves; what is physical — left/right, a translateX
// that slides something in from one side — is mirrored here, once per file per instance.
const SWAP = (s) => s.split(/(url\([^)]*\))/).map((part, i) => (i % 2 ? part
  : part.replace(/\b(left|right)\b/g, (w) => (w === 'left' ? 'right' : 'left')))).join('');
// split a value at top-level separators only: color-mix(in srgb, var(--a, var(--b)) 70%, x)
// is ONE token. A lookahead like /\s+(?![^(]*\))/ can't see past a nested paren, and on
// Dec 15 2026 it cut such a color-mix into four "sides", reordered them into unbalanced
// parentheses, and the browser dropped everything after it: 2,800 of trip.css's 3,000
// rules, the whole English trip page.
function splitTop(v, sep) {
  const out = []; let depth = 0; let cur = ''; let quote = '';
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if (quote) { cur += c; if (c === quote && v[i - 1] !== '\\') quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; cur += c; continue; }
    if (c === '(') depth++;
    else if (c === ')') depth--;
    if (depth === 0 && (sep === ' ' ? /\s/.test(c) : c === sep)) { if (sep !== ' ' || cur) out.push(cur); cur = ''; continue; }
    cur += c;
  }
  if (sep !== ' ' || cur) out.push(cur);
  return out;
}
function four(v) {
  // a b c d → a d c b (top/bottom stay, right/left trade)
  const p = splitTop(v.trim(), ' ');
  if (p.length === 4 && !/!important/.test(p[3])) return [p[0], p[3], p[2], p[1]].join(' ');
  return v;
}
function radius(v) {
  // tl tr br bl → tr tl bl br, on each side of a "/"
  return splitTop(v, '/').map((side) => {
    const p = splitTop(side.trim(), ' ');
    if (p.length === 2) return `${p[1]} ${p[0]}`;
    if (p.length === 3) return `${p[1]} ${p[0]} ${p[1]} ${p[2]}`;
    if (p.length === 4) return `${p[1]} ${p[0]} ${p[3]} ${p[2]}`;
    return side.trim();
  }).join(' / ');
}
const negate = (x) => {
  x = x.trim();
  if (/^0[a-z%]*$/.test(x)) return x;
  if (x.startsWith('-')) return x.slice(1);
  if (/^calc\(/.test(x)) return `calc(-1 * ${x.slice(4)})`;
  if (/^var\(/.test(x)) return `calc(-1 * ${x})`;
  return '-' + x;
};
function flipTransform(v) {
  // each function call read whole, nested parentheses and all (translate(var(--x),
  // calc(var(--y) + 5px)) is one call with two arguments)
  let out = ''; let i = 0;
  const re = /(translateX|translate3d|translate|rotate|skewX|scaleX)\(/g;
  for (let m = re.exec(v); m; m = re.exec(v)) {
    let depth = 1; let j = m.index + m[0].length;
    for (; j < v.length && depth; j++) { if (v[j] === '(') depth++; else if (v[j] === ')') depth--; }
    if (depth) break;
    const inner = v.slice(m.index + m[0].length, j - 1);
    const args = splitTop(inner, ',');
    let call = m[0] + inner + ')';
    if (m[1] === 'translateX' || m[1] === 'translate' || m[1] === 'translate3d') {
      call = `${m[1]}(${[negate(args[0]), ...args.slice(1)].join(',')})`;
    } else if ((m[1] === 'rotate' || m[1] === 'skewX') && /^\s*-?[\d.]+deg\s*$/.test(inner)) {
      call = `${m[1]}(${negate(inner)})`;
    } else if (m[1] === 'scaleX' && inner.trim() === '-1') {
      // an RTL mirror of a direction icon (e.g. the chat send arrow) is undone in LTR
      call = 'scaleX(1)';
    }
    out += v.slice(i, m.index) + call;
    i = j; re.lastIndex = j;
  }
  return out + v.slice(i);
}
function flipGradientAngles(v) {
  return v.replace(/(linear-gradient\(\s*)(-?[\d.]+)deg/g, (m, pre, a) => {
    const f = ((360 - Number(a)) % 360 + 360) % 360;
    return `${pre}${Number(f.toFixed(3))}deg`;
  });
}
function flipDecl(prop, val) {
  const p = prop.trim().toLowerCase();
  if (p.startsWith('--')) return [prop, val];
  let np = prop;
  if (/(^|-)(left|right)(-|$)/.test(p) && !/^(inset-inline|margin-inline|padding-inline|border-inline)/.test(p)) np = SWAP(prop);
  let nv = val;
  if (/^(text-align|float|clear|caption-side|justify-self|justify-items|background-position|background-position-x|transform-origin|object-position|perspective-origin|mask-position|background|background-image|mask|mask-image|-webkit-mask|-webkit-mask-image|-webkit-mask-position|border-image)$/.test(p)) {
    nv = SWAP(val);
  }
  // a horizontal gradient runs the other way: an angle θ mirrors to 360−θ (180deg stays)
  if (/linear-gradient\(/.test(nv)) nv = flipGradientAngles(nv);
  // the notch inset belongs to the side the property now names
  if (np !== prop) nv = nv.replace(/safe-area-inset-(left|right)/g, (m, side) => `safe-area-inset-${side === 'left' ? 'right' : 'left'}`);
  if (/^direction$/.test(p)) nv = val.replace(/\brtl\b/, 'ltr');
  if (/^(margin|padding|inset|border-width|border-style|border-color)$/.test(p)) nv = four(val);
  if (p === 'border-radius') nv = radius(val);
  if (p === 'transform' || p === 'translate') nv = p === 'translate' ? val.replace(/^\s*(\S+)/, (m, x) => ' ' + negate(x)) : flipTransform(val);
  if (p === 'box-shadow' || p === 'text-shadow') {
    nv = splitTop(val, ',').map((sh) => sh.replace(/^(\s*(?:inset\s+)?)(-?[\d.]+[a-z]*)/, (m, pre, x) => pre + negate(x))).join(',');
  }
  return [np, nv];
}
const parens = (v) => { let d = 0; for (const c of v) { if (c === '(') d++; else if (c === ')' && --d < 0) return -1; } return d; };
const sameParens = (a, b) => parens(b) === parens(a);
function flipCss(css) {
  // Hebrew in a `content:` string (a label drawn by CSS) goes through the dictionary too
  css = css.replace(/content:\s*'([^']*[֐-׿][^']*)'/g, (m, s) => `content: '${tr(s).replace(/'/g, "\\'")}'`);
  return css.replace(/(\{|;)(\s*)([-a-zA-Z]+)(\s*:\s*)([^;{}]*)(?=;|\})/g, (m, open, ws, prop, colon, val) => {
    if (/\/\*\s*ltr-keep\s*\*\//.test(val)) return m;
    const [np, nv] = flipDecl(prop, val);
    // a flip that changed the parentheses is a bug in a rule above, and a stray "(" makes the
    // browser drop every rule after it: keep the RTL value, which only looks mirrored-wrong
    if (!sameParens(val, nv)) return m;
    return `${open}${ws}${np}${colon}${nv}`;
  });
}

const cssCache = new Map();
function ltrCss(file) {
  const name = path.basename(file);
  if (!/^[\w.-]+\.css$/.test(name)) return null;
  if (cssCache.has(name) && process.env.NODE_ENV === 'production') return cssCache.get(name);
  let src;
  try { src = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', name), 'utf8'); } catch { return null; }
  const out = flipCss(src);
  cssCache.set(name, out);
  return out;
}

module.exports = {
  langOf, middleware, steerHebrew, readsHebrew, current, aiNote, AI_NOTE, localizePage, translateHtml, flipCss, flipDecl, splitTop, ltrCss, addAlternates, isIndexable, ORIGIN,
};
