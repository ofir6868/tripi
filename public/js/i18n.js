// The English version of TripMaker: a translation layer over the Hebrew app.
//
// Why a layer and not t('…') in every file: the app is ~50k lines written in Hebrew, and
// several sessions change it every day. Wrapping every string would touch every file at
// once and drift the day after; a layer leaves the Hebrew code alone. The server hands an
// English page already translated (lib/i18n.js: <html lang="en" dir="ltr">, the static
// text, LTR stylesheets), and this file translates whatever the scripts put on the page
// afterwards — text nodes, placeholders, titles, alerts — before the browser paints it.
// A string with no line in i18n-en.js stays Hebrew: the page degrades, it doesn't break.
//
// The same engine (TM_I18N.tr) runs in Node for the server's half, so the page and the
// server can't translate one string two ways.
const TM_I18N = (() => {
  const isNode = typeof module !== 'undefined' && module.exports && typeof window === 'undefined';
  const DICT = isNode ? require('./i18n-en.js') : (typeof I18N_EN !== 'undefined' ? I18N_EN : {});
  const PLACES = isNode ? require('./places-en.js') : (typeof PLACES_EN !== 'undefined' ? PLACES_EN : {});
  const HEB = /[֐-׿]/;

  const exact = new Map();
  const norm = (s) => s.replace(/\s+/g, ' ').replace(/[‎‏]/g, '').trim();
  for (const [k, v] of Object.entries(PLACES)) exact.set(norm(k), v);
  const patterns = [];
  for (const [k, v] of Object.entries(DICT)) {
    const key = norm(k);
    if (!/\{\d+\}/.test(key)) { exact.set(key, v); continue; }
    // a pattern needs Hebrew of its own around the holes, or "{0}" would swallow every text
    const literal = key.replace(/\{\d+\}/g, '');
    if (!HEB.test(literal) || literal.replace(/[^֐-׿]/g, '').length < 2) continue;
    const order = [];
    const src = key.split(/(\{\d+\})/).map((part) => {
      const m = /^\{(\d+)\}$/.exec(part);
      if (m) { order.push(+m[1]); return '(.+?)'; }
      return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('');
    patterns.push({ re: new RegExp(`^${src}$`, 's'), order, out: v, weight: literal.length });
  }
  // the most specific pattern wins: "{0} ימים לטיול" before "{0} ימים"
  patterns.sort((a, b) => b.weight - a.weight);
  // The UI dropped its emoji (docs/ux-rules.md), but many keys here still start with one
  // ("🏨 איפה ישנים"). The page now says "איפה ישנים", so each such key also answers for its
  // text without the emoji, and the English loses the emoji the same way.
  const LEAD = /^[^֐-׿\w"'(]+/u;
  for (const [k, v] of Object.entries(DICT)) {
    const key = norm(k);
    if (/\{\d+\}/.test(key) || !/\p{Extended_Pictographic}/u.test((LEAD.exec(key) || [''])[0])) continue;
    const bare = key.replace(LEAD, '');
    if (bare && HEB.test(bare) && !exact.has(bare)) exact.set(bare, String(v).replace(LEAD, ''));
  }

  // Hebrew glues prepositions onto the noun: "לרומא", "ברומא", "מרומא", "ולרומא"
  const PREFIX = [['ול', 'and to '], ['וב', 'and in '], ['ומ', 'and from '], ['ל', 'to '], ['ב', 'in '], ['מ', 'from '], ['ו', 'and '], ['ה', '']];

  const cache = new Map();
  function core(s, depth) {
    if (exact.has(s)) return exact.get(s);
    if (depth > 3) return null;
    for (const p of patterns) {
      const m = p.re.exec(s);
      if (!m) continue;
      return p.out.replace(/\{(\d+)\}/g, (_, i) => {
        const g = m[p.order.indexOf(+i) + 1];
        return g === undefined ? '' : translate(g, depth + 1);
      });
    }
    // a weekday glued to a date or a day number: "ו׳ 15.01", "ש׳ 2"
    const wd = /^([א-ש]׳) ([\d.\/–-]+)$/.exec(s) || /^([\d.\/–-]+) ([א-ש]׳)$/.exec(s);
    if (wd) {
      const [w, n] = /׳$/.test(wd[1]) ? [wd[1], wd[2]] : [wd[2], wd[1]];
      if (exact.has(w)) return `${exact.get(w)} ${n}`;
    }
    for (const [he, en] of PREFIX) {
      if (s.length > he.length + 1 && s.startsWith(he) && exact.has(s.slice(he.length)) && PLACES[s.slice(he.length)]) {
        return en + exact.get(s.slice(he.length));
      }
    }
    // a line made of parts: translate the parts that have a translation
    for (const sep of [' · ', ' — ', ' | ', ' • ', ', ', ': ', ' - ', '\n']) {
      if (!s.includes(sep)) continue;
      const parts = s.split(sep);
      const out = parts.map((p) => translate(p, depth + 1));
      if (out.some((o, i) => o !== parts[i])) return out.join(sep);
    }
    return null;
  }
  function translate(text, depth = 0) {
    if (typeof text !== 'string' || !HEB.test(text)) return text;
    const hit = cache.get(text);
    if (hit !== undefined) return hit;
    const lead = /^\s*/.exec(text)[0];
    const trail = /\s*$/.exec(text)[0];
    const n = norm(text);
    // emoji / bullets glued in front ("✨ שאלו את ה-AI") — translate what follows them
    let out = core(n, depth);
    if (out == null) {
      const m = /^([^֐-׿\w"'(]+)(.*?)([^֐-׿\w"')?!.]*)$/s.exec(n);
      if (m && m[2] && (m[1] || m[3])) {
        const inner = core(m[2], depth);
        if (inner != null) out = m[1] + inner + m[3];
      }
    }
    const res = out == null ? text : lead + out + trail;
    if (cache.size > 5000) cache.clear();
    cache.set(text, res);
    return res;
  }

  return { tr: translate, has: (s) => exact.has(norm(s)), isHebrew: (s) => HEB.test(s), size: exact.size + patterns.length };
})();

if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') {
  module.exports = TM_I18N;
} else if (document.documentElement.lang === 'en') {
  // ---------- browser, English page ----------
  // The icons are drawn for RTL: a chevron or arrow that points "back" in Hebrew points
  // right. The mirrored stylesheets can't reach inside an inline SVG, so the few direction
  // icons the app draws (the same four paths everywhere) are flipped here.
  (() => {
    const st = document.createElement('style');
    st.textContent = ['m9 18 6-6-6-6', 'm15 18-6-6 6-6', 'm12 5 7 7-7 7', 'm12 19-7-7 7-7']
      .map((d) => `svg:has(> path[d="${d}"])`).join(',\n') + ' { transform: scaleX(-1); }';
    document.head.appendChild(st);
  })();
  (() => {
    const tr = TM_I18N.tr;
    const ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip', 'data-label', 'data-placeholder'];
    const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE', 'PRE']);

    const doText = (n) => {
      const v = n.nodeValue;
      if (!v || !TM_I18N.isHebrew(v)) return;
      const p = n.parentNode;
      if (p && (SKIP.has(p.nodeName) || p.isContentEditable || p.closest?.('[data-no-i18n]'))) return;
      const t = tr(v);
      if (t !== v) n.nodeValue = t;
    };
    const doAttrs = (el) => {
      for (const a of ATTRS) {
        const v = el.getAttribute(a);
        if (v && TM_I18N.isHebrew(v)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); }
      }
      if (el.nodeName === 'INPUT' && /^(button|submit|reset)$/.test(el.type) && TM_I18N.isHebrew(el.value)) el.value = tr(el.value);
      if (el.nodeName === 'OPTION' && el.label && TM_I18N.isHebrew(el.label) && el.hasAttribute('label')) el.label = tr(el.label);
      // a Hebrew-only layout hint in the markup (dir="rtl" on a block) follows the page
      if (el.getAttribute('dir') === 'rtl' && !el.hasAttribute('data-keep-dir')) el.setAttribute('dir', 'auto');
    };
    const walk = (root) => {
      if (root.nodeType === 3) return doText(root);
      if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
      if (root.nodeType === 1) {
        if (SKIP.has(root.nodeName) || root.hasAttribute('data-no-i18n')) return;
        doAttrs(root);
      }
      const it = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.nodeType === 1 && (SKIP.has(n.nodeName) || n.hasAttribute('data-no-i18n'))
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      for (let n = it.nextNode(); n; n = it.nextNode()) {
        if (n.nodeType === 3) doText(n); else doAttrs(n);
      }
    };
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') doText(r.target);
        else if (r.type === 'attributes' && r.target.nodeType === 1) doAttrs(r.target);
      }
    });
    mo.observe(document.documentElement, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: [...ATTRS, 'value', 'dir'],
    });
    const start = () => walk(document.documentElement);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();

    // the dialogs the browser draws itself
    for (const fn of ['alert', 'confirm', 'prompt']) {
      const orig = window[fn];
      if (typeof orig === 'function') window[fn] = function (msg, ...rest) { return orig.call(this, tr(String(msg ?? '')), ...rest.map((x) => (typeof x === 'string' ? tr(x) : x))); };
    }

    // Dates and numbers: the code formats with 'he-IL' ("5 במרץ", "יום ג׳"), which no
    // dictionary can catch — so the Hebrew locale is read as English here, once, for all.
    const EN = 'en-US';
    const swap = (loc) => {
      if (loc == null) return EN;
      if (Array.isArray(loc)) return loc.map((l) => (/^he|^iw/i.test(l) ? EN : l));
      return /^he|^iw/i.test(String(loc)) ? EN : loc;
    };
    for (const [obj, name] of [[Date.prototype, 'toLocaleDateString'], [Date.prototype, 'toLocaleTimeString'],
      [Date.prototype, 'toLocaleString'], [Number.prototype, 'toLocaleString']]) {
      const orig = obj[name];
      obj[name] = function (loc, opts) { return orig.call(this, swap(loc), opts); };
    }
    for (const C of ['DateTimeFormat', 'NumberFormat', 'RelativeTimeFormat', 'PluralRules', 'ListFormat', 'Collator']) {
      const Orig = Intl[C];
      if (!Orig) continue;
      const Wrapped = function (loc, opts) { return new Orig(swap(loc), opts); };
      Wrapped.prototype = Orig.prototype;
      Wrapped.supportedLocalesOf = Orig.supportedLocalesOf;
      Intl[C] = Wrapped;
    }
  })();
}

// ---------- the language switch (both languages) ----------
// One small control in the header: עב ⇄ EN. The choice is a cookie the server reads
// (lib/i18n.js), so the next page — and every API call, which answers in the same
// language — follows it. Pages with an English address of their own (/, /destinations/…)
// swap to it; app pages reload in place.
if (typeof window !== 'undefined') {
  (() => {
    const lang = document.documentElement.lang === 'en' ? 'en' : 'he';
    // ?lang= (from an English guide's "plan" button) would pin the old language on reload
    const rest = () => {
      const q = new URLSearchParams(location.search);
      q.delete('lang');
      const qs = q.toString();
      return (qs ? `?${qs}` : '') + location.hash;
    };
    const otherUrl = () => {
      const p = location.pathname;
      if (lang === 'en') {
        if (p === '/en' || p === '/en/') return '/';
        if (p.startsWith('/en/')) return p.slice(3) + rest();
        return p + rest();
      }
      if (p === '/') return '/en';
      if (/^\/destinations(\/|$)/.test(p)) return '/en' + p;
      return p + rest();
    };
    // the first page someone sees decides until they switch: API calls (the AI's
    // language) read the same cookie, so it has to agree with what is on screen
    if (/[?&]lang=/.test(location.search) || !/(?:^|;\s*)tm_lang=/.test(document.cookie)) {
      document.cookie = `tm_lang=${lang}; path=/; max-age=31536000; samesite=lax`;
    }
    window.TM_LANG = lang;
    window.tmSetLang = (to) => {
      document.cookie = `tm_lang=${to}; path=/; max-age=31536000; samesite=lax`;
      try { localStorage.setItem('tm_lang', to); } catch { /* no storage */ }
      // the pages the service worker keeps are in the language they were asked for in
      const go = () => { location.href = otherUrl(); };
      Promise.resolve(window.TMMotion?.forgetPages?.()).then(go, go);
    };
    // a floating way back to Hebrew, on English pages that have no header of their own.
    // Hebrew pages get nothing: the language is changed in the account settings
    const mount = () => {
      if (lang !== 'en' || document.querySelector('.tm-lang')) return;
      const host = document.querySelector('.header-actions, .site-header .header-inner, header.site-header, .hx-nav, header');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tm-lang';
      b.setAttribute('data-no-i18n', '');
      b.lang = 'he';
      b.textContent = 'עב';
      b.setAttribute('aria-label', 'עברית');
      b.addEventListener('click', () => window.tmSetLang('he'));
      if (host) host.appendChild(b);
      else { b.classList.add('tm-lang-float'); document.body.appendChild(b); }
    };
    // English links stay English: the home page and the guides have /en addresses
    if (lang === 'en') {
      document.addEventListener('click', (e) => {
        const a = e.target.closest && e.target.closest('a[href]');
        if (!a || a.origin !== location.origin) return;
        const p = a.pathname;
        if (p === '/' || /^\/destinations(\/|$)/.test(p)) a.pathname = p === '/' ? '/en' : '/en' + p;
      }, true);
    }
    // common.js draws the header (with the switch) on DOMContentLoaded; the fallback only
    // goes up once the page has loaded without one, and is taken down if one turns up later
    window.addEventListener('load', () => { setTimeout(mount, 300); setTimeout(mount, 2500); }, { once: true });
  })();
}
