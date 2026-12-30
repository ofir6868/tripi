// `npm test`: everything that can be checked with no network, no key and no database, in
// one command. Each check below is a script that exits 1 on a wrong answer, and the first
// thing here is a syntax pass over every JavaScript file in the repo — a build that ships a
// file `node` refuses to parse is the kind of failure nothing else would have caught until
// the page went blank. The paid checks (tools/ai-eval, the probes) stay out on purpose:
// they cost real money or need the live database, and are run by hand (PLAYBOOK §4).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', 'dist', 'vendor', '.vercel']);

function jsFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) jsFiles(p, out);
    else if (name.endsWith('.js')) out.push(p);
  }
  return out;
}

let failed = 0;
const files = jsFiles(ROOT);
const bad = files.filter((f) => spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }).status !== 0);
console.log(`syntax: ${files.length - bad.length}/${files.length} files parse`);
for (const f of bad) { failed++; console.log(`  ✗ ${path.relative(ROOT, f)}`); }

// The server ships as one Vercel function, and Vercel bundles only the files it sees
// required by a literal name: require(someVariable) passes every local test and then
// fails on every request in production ("Cannot find module"). That took the whole site
// down on Dec 11 2026, so any non-literal require in server code fails the check here.
const SERVER = files.filter((f) => {
  const rel = path.relative(ROOT, f);
  return !/^(public|tools|test|tests|\.github|\.claude)[\\/]/.test(rel);
});
const dyn = [];
for (const f of SERVER) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (/(^|[^.\w])require\(\s*[^'"`\s)]/.test(code)) dyn.push(`${path.relative(ROOT, f)}:${i + 1}`);
  });
}
console.log(`requires: ${dyn.length ? dyn.length + ' not by literal name' : 'all by literal name'}`);
for (const d of dyn) { failed++; console.log(`  ✗ ${d} — write require('./file') so the Vercel bundle includes it`); }

// The pages ship as written, with no build step, and one operator an older browser does not
// know keeps its whole file from loading: `||=` (Chrome 85) in trip-recs.js left a TV set
// with three trips that never got a single stop (Dec 22 2026). `?.` and `??` are in from 80.
const NEW_SYNTAX = /(\|\||&&|\?\?)=(?!=)/;
const late = [];
for (const f of files.filter((x) => path.relative(ROOT, x).startsWith(path.join('public', 'js')) && !x.includes(path.join('js', 'ui')))) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (NEW_SYNTAX.test(line.replace(/\/\/.*$/, ''))) late.push(`${path.relative(ROOT, f)}:${i + 1}`);
  });
}
console.log(`old browsers: ${late.length ? late.length + ' lines they cannot read' : 'every page script parses'}`);
for (const l of late) { failed++; console.log(`  ✗ ${l} — write a = a || b, not a ||= b`); }

const CHECKS = [
  'tools/opening-hours-check.js',
  'tools/trip-hours-check.js',
  'tools/gallery-words-check.js',
  'tools/chat-chips-check.js',
  'tools/proposal-roundtrip-check.js',
  'tools/leg-conflicts-check.js',
  'tools/travel-fit-check.js',
  'tools/route-legs-check.js',
  'tools/day-recs-plan-check.js',
  'tools/dest-photos-check.js',
  'tools/trip-bases-check.js',
  'tools/day-titles-check.js',
  'tools/trip-days-check.js',
  'tools/town-names-check.js',
  'tools/real-place-check.js',
  'tools/guide-route-check.js',
  'tools/guide-trips-check.js',
  'tools/ready-routes-check.js',
  'tools/docs-classify-check.js',
  'tools/ai-tools-check.js',
  'tools/ai-thinking-check.js',
  'tools/video-places-check.js',
  'tools/outbox-check.js',
  'tools/nearby-check.js',
  'tools/api-budget-check.js',
  'tools/test-traffic-check.js',
  'tools/liteapi-check.js',
  'tools/template-quote-check.js',
  'tools/moments-check.js',
  'tools/trip-clock-check.js',
  'tools/prompt-cache-check.js',
  'tools/trip-details-check.js',
  'tools/github-oidc-check.js',
  'tools/flyover-check.js',
  'tools/weather-watch-check.js',
  'tools/rain-check.js',
  'tools/seo-check.js',
  'tools/app-store-check.js',
  'tools/db-asleep-check.js',
  'tools/i18n-check.js',
  'tools/ltr-check.js',
  'tools/holidays-check.js',
  'tools/days-off-check.js',
  'tools/eclipse-check.js',
  'tools/months-check.js',
  'tools/flight-rights-check.js',
  'tools/stop-cost-check.js',
  'tools/flights-check.js',
  'tools/stop-photos-check.js',
  'tools/swipe-check.js',
  'tools/generic-photos-check.js',
  'tools/place-near-check.js',
  'tools/places-fallback-check.js',
  'tools/place-names-check.js',
  'tools/place-alias-check.js',
  'tools/ui-build-check.js',
  'tools/checklist-sync-check.js',
  'tools/shadow-check.js',
  'tools/guest-merge-check.js',
  'tools/backup-check.js',
  'tools/way-back-check.js',
  'tools/one-press-check.js',
  'tools/password-reset-check.js',
  'tools/apple-signin-check.js',
  'tools/plan-state-check.js',
  'tools/trip-lock-check.js',
  'tools/import-order-check.js',
  'tools/secrets.js',
  'tools/secrets-check.js',
];
for (const script of CHECKS) {
  const r = spawnSync(process.execPath, [script], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, DATABASE_URL: '' } });
  const ok = r.status === 0;
  if (!ok) failed++;
  const tail = (r.stdout || '').trim().split('\n').slice(-1)[0] || '';
  console.log(`${ok ? '✓' : '✗'} ${script} — ${tail}${ok ? '' : '\n' + (r.stdout || '') + (r.stderr || '')}`);
}
process.exit(failed ? 1 : 0);
