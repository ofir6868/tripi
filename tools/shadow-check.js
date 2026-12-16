// A parameter that takes a function's name hides that function inside its own body.
// Dec 15 2026: the "הוספת תחנה" sheet got a label option named `ask`, and inside the
// sheet `await ask(question…)` called the label — every question to צפי from that sheet
// answered "ask is not a function" until a traveller hit it a day later. Nothing caught
// it because the file parses and the sheet opens; it breaks only on send.
//
// What this checks, in every browser and server file: a function whose parameter list
// names (plainly or inside { } destructuring) a function declared in the same file, and
// whose body then calls that name. Rename the parameter (`{ ask: askLabel }`).
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', 'dist', 'vendor', '.vercel', 'tools']);
function jsFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) jsFiles(p, out);
    else if (name.endsWith('.js') && !name.endsWith('.min.js')) out.push(p);
  }
  return out;
}

// the text between a '(' at i and its matching ')' / a '{' and its '}'
function matching(src, i, open, close) {
  let depth = 0;
  for (let k = i; k < src.length; k++) {
    if (src[k] === open) depth++;
    else if (src[k] === close && --depth === 0) return k;
  }
  return -1;
}

// names a parameter list binds: plain names, destructured keys (unless renamed), defaults
function boundNames(params) {
  const names = new Set();
  // drop default values' contents in nested brackets/strings roughly: we only need names
  const flat = params.replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, '""');
  for (const m of flat.matchAll(/(?:^|[,{(\s])\s*([A-Za-z_$][\w$]*)\s*(?==|,|}|\)|$)/g)) names.add(m[1]);
  // `key: alias` binds alias, not key
  for (const m of flat.matchAll(/([A-Za-z_$][\w$]*)\s*:\s*([A-Za-z_$][\w$]*)/g)) { names.delete(m[1]); names.add(m[2]); }
  return names;
}

let bad = 0;
const files = jsFiles(ROOT);
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const declared = new Set([...src.matchAll(/(?:^|[^.\w$])function\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(/g)].map((m) => m[1]));
  if (!declared.size) continue;
  for (const m of src.matchAll(/(?:^|[^.\w$])function\s*\*?\s*([A-Za-z_$][\w$]*)?\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    const close = matching(src, open, '(', ')');
    if (close < 0) continue;
    const params = src.slice(open + 1, close);
    const bodyStart = src.indexOf('{', close);
    if (bodyStart < 0 || src.slice(close + 1, bodyStart).trim()) continue;
    const bodyEnd = matching(src, bodyStart, '{', '}');
    if (bodyEnd < 0) continue;
    const body = src.slice(bodyStart, bodyEnd);
    for (const name of boundNames(params)) {
      if (!declared.has(name) || name === m[1]) continue;
      if (new RegExp(`(^|[^.\\w$])${name.replace('$', '\\$')}\\s*\\(`).test(body)) {
        bad++;
        const line = src.slice(0, m.index).split('\n').length;
        console.log(`  ✗ ${path.relative(ROOT, f)}:${line} — parameter '${name}' hides function ${name}() and the body calls it`);
      }
    }
  }
}
console.log(`shadow: ${bad ? bad + ' parameter(s) hide a function the body calls' : 'no parameter hides a called function'} (${files.length} files)`);
process.exit(bad ? 1 : 0);
