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
// The Hebrew version needs the same line, the other way round: measured 2026-12-14, a
// Hebrew visitor who typed their wishes in English ("i want a plan… food") and whose
// places came back from the map in English (Ooty, Mysuru) got an English description
// and English stops — the Hebrew prompts ask for Hebrew, but the model followed the
// traveller's language. The page's language decides, not the words typed into it.
const HE_NOTE = 'שפה: המטייל משתמש בגרסה העברית. כל טקסט שהמטייל קורא בתשובה הזו (כותרות, שמות תחנות, '
  + 'תיאורים, טיפים, הודעות ושאלות) נכתב בעברית טבעית — גם כשהמטייל כתב באנגלית וגם כששמות המקומות '
  + 'הגיעו באנגלית (שם מקום נכתב בכתיב העברי המקובל). שדה שההוראות מבקשות במפורש באנגלית (כמו place_query '
  + 'או מילות חיפוש) נשאר באנגלית; מפתחות JSON, מזהים, קודים וערכי enum בדיוק כפי שהוגדרו.';
const aiNote = () => (current() === 'en' ? AI_NOTE : HE_NOTE);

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
function four(v) {
  // a b c d → a d c b (top/bottom stay, right/left trade)
  const p = v.trim().split(/\s+(?![^(]*\))/);
  if (p.length === 4 && !/!important/.test(p[3])) return [p[0], p[3], p[2], p[1]].join(' ');
  return v;
}
function radius(v) {
  // tl tr br bl → tr tl bl br, on each side of a "/"
  return v.split('/').map((side) => {
    const p = side.trim().split(/\s+(?![^(]*\))/);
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
  if (/^calc\(/.test(x)) return `calc(-1 * ${x.slice(4)}`;
  if (/^var\(/.test(x)) return `calc(-1 * ${x})`;
  return '-' + x;
};
function flipTransform(v) {
  return v
    .replace(/translateX\(([^()]*(?:\([^()]*\))?[^()]*)\)/g, (m, x) => `translateX(${negate(x)})`)
    .replace(/translate\(([^,()]*(?:\([^()]*\))?[^,()]*)(,[^)]*)?\)/g, (m, x, y) => `translate(${negate(x)}${y || ''})`)
    .replace(/translate3d\(([^,()]*(?:\([^()]*\))?[^,()]*),/g, (m, x) => `translate3d(${negate(x)},`)
    .replace(/rotate\((-?)([\d.]+deg)\)/g, (m, s, a) => `rotate(${s ? '' : '-'}${a})`)
    .replace(/skewX\((-?)([\d.]+deg)\)/g, (m, s, a) => `skewX(${s ? '' : '-'}${a})`)
    // an RTL mirror of a direction icon (e.g. the chat send arrow) is undone in LTR
    .replace(/scaleX\(-1\)/g, 'scaleX(1)');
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
    nv = val.split(/,(?![^(]*\))/).map((sh) => sh.replace(/^(\s*(?:inset\s+)?)(-?[\d.]+[a-z]*)/, (m, pre, x) => pre + negate(x))).join(',');
  }
  return [np, nv];
}
function flipCss(css) {
  // Hebrew in a `content:` string (a label drawn by CSS) goes through the dictionary too
  css = css.replace(/content:\s*'([^']*[֐-׿][^']*)'/g, (m, s) => `content: '${tr(s).replace(/'/g, "\\'")}'`);
  return css.replace(/(\{|;)(\s*)([-a-zA-Z]+)(\s*:\s*)([^;{}]*)(?=;|\})/g, (m, open, ws, prop, colon, val) => {
    if (/\/\*\s*ltr-keep\s*\*\//.test(val)) return m;
    const [np, nv] = flipDecl(prop, val);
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
  langOf, middleware, current, aiNote, AI_NOTE, HE_NOTE, localizePage, translateHtml, flipCss, ltrCss, addAlternates, isIndexable, ORIGIN,
};
