// The English version (lib/i18n.js, public/js/i18n*.js) is a dictionary over the Hebrew
// app. This keeps it honest:
// - no English value carries Hebrew, and every place name of the destination index reads
//   in English;
// - most of the Hebrew text in public/ translates. New Hebrew strings land every day; the
//   check fails only when coverage drops below the floor, so a missing line never blocks
//   a push, but a whole untranslated screen does.
//   node tools/i18n-check.js --missing   lists what has no English yet (most used first)
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PUB = path.join(ROOT, 'public');
const FLOOR = 0.85;
const HEB = /[֐-׿]/;
const I18N_EN = require('../public/js/i18n-en.js');
const PLACES_EN = require('../public/js/places-en.js');
const TM = require('../public/js/i18n.js');

let bad = 0;
const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
for (const [k, v] of Object.entries(I18N_EN)) if (HEB.test(v)) fail(`i18n-en: "${k}" → "${v}" still has Hebrew`);
for (const [k, v] of Object.entries(PLACES_EN)) if (HEB.test(v)) fail(`places-en: "${k}" → "${v}" still has Hebrew`);

// ---------- the Hebrew text in public/ ----------
const out = new Map();
function add(k, f) {
  k = k.replace(/\s+/g, ' ').trim();
  if (!HEB.test(k) || k.length > 400) return;
  if (!out.has(k)) out.set(k, new Set());
  out.get(k).add(f);
}
function segs(str, f) {
  for (const part of str.split(/<[^>]*>|&nbsp;|\\n/)) {
    add(part.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>'), f);
  }
}
function stripComments(src) {
  let o = ''; let i = 0; let q = null;
  while (i < src.length) {
    const c = src[i]; const n = src[i + 1];
    if (q) { o += c; if (c === '\\') { o += n; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    o += c; i++;
  }
  return o;
}
function jsStrings(src, f) {
  src = stripComments(src);
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") {
      let j = i + 1; let s = '';
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') { s += src[j + 1] === 'n' ? '\n' : src[j + 1]; j += 2; continue; }
        if (src[j] === '\n') break;
        s += src[j]; j++;
      }
      if (HEB.test(s)) segs(s, f);
      i = j + 1; continue;
    }
    if (c === '`') {
      let j = i + 1; let s = ''; let n = 0;
      while (j < src.length && src[j] !== '`') {
        if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; }
        if (src[j] === '$' && src[j + 1] === '{') {
          let d = 1; let k = j + 2; let inner = '';
          while (k < src.length && d > 0) { if (src[k] === '{') d++; else if (src[k] === '}') d--; if (d > 0) inner += src[k]; k++; }
          jsStrings(inner, f);
          s += `{${n++}}`; j = k; continue;
        }
        s += src[j]; j++;
      }
      if (HEB.test(s)) {
        // attributes inside the template's tags (aria-label="…") are text a reader meets too
        s.replace(/\s(?:placeholder|title|aria-label|alt|data-[\w-]+)="([^"]*)"/g, (m, v) => {
          let k = 0; add(v.replace(/\{\d+\}/g, () => `{${k++}}`), f); return m;
        });
        for (const part of s.split(/<[^>]*>|&nbsp;|\n/)) {
          let m = 0;
          add(part.replace(/\{\d+\}/g, () => `{${m++}}`).replace(/&amp;/g, '&'), f);
        }
      }
      i = j + 1; continue;
    }
    i++;
  }
}
function htmlStrings(src, f) {
  src = src.replace(/<!--[\s\S]*?-->/g, '');
  src = src.replace(/<script[^>]*>([\s\S]*?)<\/script>/g, (m, b) => { jsStrings(b, f); return ''; });
  src = src.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '');
  src.replace(/\s(?:placeholder|title|aria-label|alt|value|data-[\w-]+)="([^"]*)"/g, (m, v) => { segs(v, f); });
  segs(src.replace(/<[^>]*>/g, '<x>'), f);
}
// the user-facing app: pages and their scripts (not the dictionaries, not admin tools)
const SKIP = /^(i18n|i18n-en|places-en|destinations|airports|admin.*)\.js$|^admin/;
for (const name of fs.readdirSync(PUB)) {
  if (name.endsWith('.html') && !SKIP.test(name)) htmlStrings(fs.readFileSync(path.join(PUB, name), 'utf8'), name);
}
for (const name of fs.readdirSync(path.join(PUB, 'js'))) {
  if (!name.endsWith('.js') || SKIP.test(name)) continue;
  const src = fs.readFileSync(path.join(PUB, 'js', name), 'utf8');
  jsStrings(src, name);
  // a regex literal with a quote in it (/['׳״]/) throws the parser's quote tracking off
  // for the rest of the file; plain one-line strings are read again line by line
  for (const line of src.split('\n')) {
    if (/^\s*(\/\/|\*)/.test(line)) continue;
    for (const m of line.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)) {
      const str = m[1] ?? m[2];
      if (HEB.test(str) && !/[|\\]|\$\{/.test(str)) segs(str, name);
    }
  }
}

// a key translates when the engine leaves no Hebrew behind ({n} stands for a value)
const missing = [];
for (const [k, files] of out) {
  const sample = k.replace(/\{\d+\}/g, '3');
  if (HEB.test(TM.tr(sample))) missing.push([k, [...files]]);
}
const share = 1 - missing.length / out.size;
if (share < FLOOR) fail(`only ${(share * 100).toFixed(1)}% of ${out.size} Hebrew strings translate (floor ${FLOOR * 100}%); run with --missing`);

if (process.argv.includes('--missing')) {
  missing.sort((a, b) => b[1].length - a[1].length);
  for (const [k, files] of missing) console.log(`${JSON.stringify(k)}\t${files.slice(0, 3).join(',')}`);
}
console.log(bad ? `i18n: ${bad} problem(s)` : `i18n: ${(share * 100).toFixed(1)}% of ${out.size} Hebrew strings have English, dictionaries clean`);
process.exit(bad ? 1 : 0);
