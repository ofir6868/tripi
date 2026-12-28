// No key leaves for GitHub: this repository is public, and what was pushed once stays
// readable even after the branch is rewritten.
//
//   node tools/secrets.js                 every tracked file (runs inside `npm test`)
//   node tools/secrets.js --push          what is about to be pushed (.githooks/pre-push)
//   node tools/secrets.js --scrub <dir>   a run's own output before it goes to a branch or
//                                         an artifact: the values are cut out, the rest stays
//   node tools/secrets.js --install       turn the pre-push hook on in this clone
//
// It never prints a value, only the file, the line and what kind of key it is. On Dec 27 2026
// nine invite codes of test trips went public inside JSON a screenshot run had saved, and a
// guest's sign-in inside an iPhone build log: neither was code, so nobody read them.
//
// A value that is meant to be public goes in PUBLIC below, that exact value and never a
// folder or a kind of file, so a real one beside it is still caught.
const { spawnSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
// sha256 of each value allowed to be public, with the reason
const PUBLIC = new Map([]);

// [what it is, the pattern]; a group, when there is one, is the secret itself
const KINDS = [
  ['a TripMaker sign-in', /eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{20,}/g],
  ['a trip invite code', /invite_token\\*["']?\s*[:=]\s*\\*["'`]([\w-]{16,})/g],
  ['a trip invite code', /[?&]join=([\w-]{16,})/g],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\\nr\s]*([A-Za-z0-9+/=]{40,})/g],
  ['a database address with its password', /postgres(?:ql)?:\/\/[^\s:"'`$]+:([^\s@"'`$<]+)@(?!localhost|127\.0\.0\.1|db\b|postgres\b)[a-z0-9.-]+/g],
  ['a Google key', /AIza[\w-]{35}|GOCSPX-[\w-]{20,}|ya29\.[\w-]{30,}/g],
  ['an AI key', /sk-(?:ant-|proj-)?[\w-]{30,}/g],
  ['a GitHub key', /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,}/g],
  ['a Resend key', /\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}/g],
  ['a Vercel key', /\bvc[pkria]_[A-Za-z0-9]{20,}/g],
  ['a Neon key', /\bnpg_[A-Za-z0-9]{10,}|\bnapi_[a-z0-9]{30,}/g],
  ['a PostHog private key', /\bph[xs]_[A-Za-z0-9]{30,}/g],
  ['a Hugging Face key', /\bhf_[A-Za-z0-9]{30,}/g],
  ['something named like a key', /(?:password|passwd|secret|api_?key|(?:access|auth|refresh|reset|bearer)_?token|\btoken)\\*["']?\s*[:=]\s*\\*["'`]([\w\-+/=.]{20,})\\*["'`]/gi],
];

function random(s) { // letters and digits with no pattern: a real key, not `demo-invite-token-2`
  if (!/\d/.test(s) || !/[a-z]/i.test(s)) return false;
  const n = {};
  for (const c of s) n[c] = (n[c] || 0) + 1;
  return -Object.values(n).reduce((sum, k) => sum + (k / s.length) * Math.log2(k / s.length), 0) >= (/^[\da-f]{32,}$/i.test(s) ? 3 : 3.5); // hex has 16 letters to pick from, so it scores lower
}

// every secret in a text: { kind, at, value }
function find(text) {
  const out = [];
  for (const [kind, re] of KINDS) {
    for (const m of text.matchAll(re)) {
      const value = m[1] || m[0];
      if (/invite/.test(kind) && !(/[a-z]/.test(value) && /[A-Z]/.test(value))) continue; // `demo-invite-token`
      if (/database/.test(kind) && value.length < 8) continue; // `u:p@host` in a check
      if (/named like/.test(kind) && !random(value)) continue;
      if (PUBLIC.has(crypto.createHash('sha256').update(value).digest('hex'))) continue;
      const at = m.index + m[0].lastIndexOf(value);
      if (!out.some((o) => at < o.at + o.value.length && o.at < at + value.length)) out.push({ kind, at, value });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

const git = (args) => {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || (r.error && r.error.message) || '').trim()}`);
  return r.stdout;
};
// a file as text, or null when it is a picture, a sound, or gone from the disk
function read(file) {
  let b;
  try { b = fs.readFileSync(file); } catch { return null; }
  return b.subarray(0, 8000).includes(0) ? null : b.toString('utf8');
}

function tracked() {
  const hits = [];
  const files = git(['ls-files', '-z']).split('\0').filter(Boolean);
  for (const f of files) {
    const text = read(path.join(ROOT, f));
    for (const h of text ? find(text) : []) hits.push(`${f}:${text.slice(0, h.at).split('\n').length} — ${h.kind}`);
  }
  return { hits, seen: `${files.length} files` };
}

// Every line the pushed commits add, not only how the files end up: a key added in one commit
// and removed in the next is public all the same.
function pushed(refs) {
  const tips = refs.split('\n').map((l) => l.split(' ')[1]).filter((sha) => sha && !/^0+$/.test(sha));
  if (!tips.length) return { hits: [], seen: 'nothing new' };
  const log = git(['log', '-p', '-U0', '--no-color', '--no-ext-diff', '--no-renames', '--diff-merges=first-parent',
    '--format=commit %h', ...tips, '--not', '--remotes']);
  const hits = [];
  let commit = '', file = '', line = 0, added = [], start = 0, inHunk = false;
  const flush = () => { // a run of added lines is read as one text: a private key spans several
    const text = added.join('\n');
    for (const h of text ? find(text) : []) hits.push(`${commit} ${file}:${start + text.slice(0, h.at).split('\n').length - 1} — ${h.kind}`);
    added = [];
  };
  for (const l of log.split('\n')) {
    if (inHunk && l[0] === '+') { added.push(l.slice(1)); line++; continue; }
    if (inHunk && (l[0] === '-' || l[0] === '\\')) continue;
    flush();
    const hunk = l.match(/^@@ -\S+ \+(\d+)/);
    if (hunk) { line = start = Number(hunk[1]); inHunk = true; continue; }
    inHunk = false;
    if (l.startsWith('commit ')) commit = l.slice(7);
    else if (l.startsWith('+++ ')) file = l.slice(4).replace(/^b\//, '').replace(/\t$/, '');
  }
  flush();
  return { hits, seen: `${log.split('\n').filter((l) => /^commit [0-9a-f]+$/.test(l)).length} commits` };
}

function scrub(dir) {
  const done = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      const text = e.isFile() ? read(p) : null;
      const hits = text ? find(text) : [];
      if (!hits.length) continue;
      let out = '', from = 0;
      for (const h of hits) { out += text.slice(from, h.at) + '[removed]'; from = h.at + h.value.length; }
      fs.writeFileSync(p, out + text.slice(from));
      done.push(`${path.relative(dir, p)} — ${hits.length} cut out (${[...new Set(hits.map((h) => h.kind))].join(', ')})`);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return done;
}

function install() {
  const now = spawnSync('git', ['config', '--local', 'core.hooksPath'], { cwd: ROOT, encoding: 'utf8' }).stdout;
  if (!fs.existsSync(path.join(ROOT, '.git')) || process.env.CI || (now || '').trim()) return false;
  return spawnSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], { cwd: ROOT }).status === 0;
}

module.exports = { find, scrub };

if (require.main === module) {
  const [mode, arg] = process.argv.slice(2);
  if (mode === '--scrub') {
    const done = scrub(arg || '.');
    for (const d of done) console.log(`  ${d}`);
    console.log(`secrets: ${done.length ? `${done.length} files cleaned` : 'nothing to clean'} in ${arg || '.'}`);
  } else if (mode === '--install') {
    console.log(install() ? 'secrets: every push from this clone is read first' : 'secrets: nothing to turn on here');
  } else {
    const { hits, seen } = mode === '--push' ? pushed(fs.readFileSync(0, 'utf8')) : tracked();
    if (!mode && install()) console.log('  from now on every push from this clone is read first (.githooks/pre-push)');
    for (const h of hits) console.log(`  ✗ ${h}`);
    console.log(hits.length
      ? `secrets: ${hits.length} found. This repository is public: move the value to an environment variable${mode === '--push' ? ', and out of the commit itself (amend it, do not add another)' : ''}. A value that is public on purpose goes in PUBLIC in tools/secrets.js`
      : `secrets: none in ${seen}`);
    process.exit(hits.length ? 1 : 0);
  }
}
