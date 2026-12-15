// A `${...}` inside a '…' or "…" string is printed as is: the person sees `${esc(label)}` on screen
// (Dec 15, the day sheet's manual button). This walks every script the site and server run with a
// small tokenizer (strings, templates with their nested code, comments, regex literals) and fails on
// any plain-quoted string that holds `${`.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIRS = ['public/js', 'routes', 'lib', 'web/src', 'server.js'];
// the English dictionary keys are copies of Hebrew text, a few taken from source by mistake: data, never shown
const SKIP = /node_modules|\.min\.js$|public\/js\/ui\/|vendor|i18n-en\.js$/;

function files(p) {
  const full = path.join(ROOT, p);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return [p];
  return fs.readdirSync(full).flatMap((f) => {
    const rel = path.join(p, f);
    if (SKIP.test(rel)) return [];
    const st = fs.statSync(path.join(ROOT, rel));
    if (st.isDirectory()) return files(rel);
    return /\.(m?js|jsx|ts|tsx)$/.test(f) ? [rel] : [];
  });
}

// a '/' starts a regex after these (or at the start); after a name, number or ')' / ']' it divides
const REGEX_AFTER = /[(,=:[!&|?{};+\-*%<>~^]$|\b(return|typeof|case|do|else|in|of|void|yield|await|delete|new|throw)$/;

function scan(src) {
  const bad = [];
  const stack = []; // 'tpl' frames, each with its own brace depth for ${ … }
  let i = 0, line = 1, prev = '';
  const n = src.length;
  const push = (c) => { if (!/\s/.test(c)) prev = (prev + c).slice(-12); };
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    // inside a template's text
    if (stack.length && stack[stack.length - 1].text) {
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { stack.pop(); i++; push('`'); continue; }
      if (c === '$' && src[i + 1] === '{') { stack[stack.length - 1].text = false; stack[stack.length - 1].depth = 0; i += 2; prev = '{'; continue; }
      i++; continue;
    }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2;
      for (let k = i; k < end; k++) if (src[k] === '\n') line++;
      i = end; continue;
    }
    if (c === "'" || c === '"') {
      const start = line; let j = i + 1, hit = false;
      while (j < n && src[j] !== c && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '$' && src[j + 1] === '{') hit = true;
        j++;
      }
      if (hit) bad.push({ line: start, text: src.slice(i, Math.min(j + 1, i + 90)) });
      i = j + 1; push(c); continue;
    }
    if (c === '`') { stack.push({ text: true, depth: 0 }); i++; continue; }
    if (c === '/' && (prev === '' || REGEX_AFTER.test(prev))) {
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n') {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false;
        else if (src[j] === '/' && !cls) break;
        j++;
      }
      i = j + 1; while (/[a-z]/.test(src[i] || '')) i++;
      push('x'); continue;
    }
    if (stack.length) {
      const top = stack[stack.length - 1];
      if (c === '{') top.depth++;
      else if (c === '}') { if (top.depth === 0) { top.text = true; i++; continue; } top.depth--; }
    }
    push(c); i++;
  }
  return bad;
}

let failed = 0, count = 0;
for (const f of DIRS.flatMap(files)) {
  count++;
  for (const b of scan(fs.readFileSync(path.join(ROOT, f), 'utf8'))) {
    failed++;
    console.log(`  ✗ ${f}:${b.line} \${…} inside a quoted string, shows as is: ${b.text}`);
  }
}
if (failed) { console.log(`template quotes: ${failed} string(s) print \${…} literally`); process.exit(1); }
console.log(`template quotes: ${count} files, no \${…} in a quoted string`);
