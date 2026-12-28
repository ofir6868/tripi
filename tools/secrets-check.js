// The key guard catches what it is for, and nothing else: `node tools/secrets-check.js`.
// Every key here is made up as it runs, so this file holds none.
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { find, scrub } = require('./secrets');

const b64 = (n) => crypto.randomBytes(n).toString('base64url');
const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const invite = () => { let t; do t = b64(16); while (!/[a-z]/.test(t) || !/[A-Z]/.test(t)); return t; };
const signIn = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ id: 1, guest: true, iat: 1 })}.${b64(32)}`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'secrets-check-'));
const problems = [];
const check = (name, fn) => { try { fn(); } catch (err) { problems.push(`${name}: ${err.message.split('\n')[0]}`); } };
const kinds = (t) => find(t).map((h) => h.kind);

check('a trip as the site returns it', () => {
  for (let i = 0; i < 200; i++) assert.deepStrictEqual(kinds(JSON.stringify({ trip: { id: 7, invite_token: invite() } }, null, 1)), ['a trip invite code']);
  assert.deepStrictEqual(kinds(JSON.stringify(JSON.stringify({ invite_token: invite() }))), ['a trip invite code'], 'JSON inside JSON');
  assert.deepStrictEqual(kinds(`https://tripmaker.co.il/trip/123456?join=${invite()}`), ['a trip invite code']);
});
check('a sign-in in a build log', () => assert.deepStrictEqual(kinds(`("nil") is not equal to ("Optional("${signIn}")")`), ['a TripMaker sign-in']));
check('a private key', () => assert.strictEqual(find(`-----BEGIN ${'PRIVATE'} KEY-----\n${crypto.randomBytes(48).toString('base64')}\n`).length, 1));
check('a database address', () => assert.strictEqual(find(`postgresql://owner:${b64(12)}@ep-x.eu.aws.neon.tech/db`).length, 1));
check('a key by its name', () => { for (let i = 0; i < 2000; i++) assert.strictEqual(find(`const API_KEY = '${crypto.randomBytes(20).toString('hex')}';`).length, 1); });
check('what is not a key', () => {
  for (const t of ["invite_token: 'demo-invite-token-2'", 'invite_token = $1 WHERE id = $2', '?join=${trip.invite_token}',
    'client_secret: process.env.GOOGLE_CLIENT_SECRET', "process.env.JWT_SECRET || 'tripmaker-dev-secret-change-me'",
    'postgres://postgres:check@localhost:5432/check', 'postgres://u:p@ep-live-1.aws.neon.tech/neondb',
    '"google_place_id": "ChIJN1t_tDeuEmsRUsoyG83frY4"', '-----BEGIN PRIVATE KEY-----\\n${body}']) assert.deepStrictEqual(kinds(t), [], t);
});
check('a run\'s output is cleaned and stays readable', () => {
  const code = invite(), dir = path.join(tmp, 'out', 'deep');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'trip.json'), JSON.stringify({ trip: { title: 'טוקיו', invite_token: code }, token: signIn }));
  fs.writeFileSync(path.join(dir, 'a.png'), Buffer.from([137, 80, 78, 71, 0, 1, 2]));
  assert.strictEqual(scrub(path.join(tmp, 'out')).length, 1);
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'trip.json'), 'utf8')), { trip: { title: 'טוקיו', invite_token: '[removed]' }, token: '[removed]' });
  assert.strictEqual(scrub(path.join(tmp, 'out')).length, 0);
});
check('a push with a key is stopped, even when a later commit removed it', () => {
  const at = path.join(tmp, 'repo'), far = path.join(tmp, 'far.git');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_NOSYSTEM: '1', CI: '' };
  for (const k of Object.keys(env)) if (/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX)$/.test(k)) delete env[k];
  const git = (...a) => spawnSync('git', a, { cwd: at, encoding: 'utf8', env });
  fs.mkdirSync(path.join(at, 'tools'), { recursive: true }); fs.mkdirSync(path.join(at, '.githooks'));
  fs.copyFileSync(path.join(__dirname, 'secrets.js'), path.join(at, 'tools', 'secrets.js'));
  fs.copyFileSync(path.join(__dirname, '..', '.githooks', 'pre-push'), path.join(at, '.githooks', 'pre-push'));
  fs.chmodSync(path.join(at, '.githooks', 'pre-push'), 0o755);
  spawnSync('git', ['init', '-q', '--bare', far], { env });
  git('init', '-q', '-b', 'main'); git('config', 'user.name', 'check'); git('config', 'user.email', 'check@localhost');
  git('remote', 'add', 'origin', far);
  const commit = (text) => { fs.writeFileSync(path.join(at, 'trip.json'), text); git('add', '-A'); git('commit', '-qm', 'x'); };
  commit('{}');
  assert(/read first/.test(spawnSync(process.execPath, ['tools/secrets.js'], { cwd: at, encoding: 'utf8', env }).stdout), 'the scan turns the hook on');
  assert.strictEqual(git('push', '-q', 'origin', 'main').status, 0, 'a clean push goes');
  const code = invite();
  commit(`{\n "invite_token": "${code}"\n}`); commit('{}');
  const no = git('push', 'origin', 'main'), said = no.stdout + no.stderr;
  assert.notStrictEqual(no.status, 0, 'the push was not stopped');
  assert(/trip\.json:2 — a trip invite code/.test(said), 'it does not say where');
  assert(!said.includes(code), 'it printed the value');
  git('reset', '-q', '--hard', 'origin/main'); commit('{"fine": 1}');
  assert.strictEqual(git('push', '-q', 'origin', 'main').status, 0, 'and a clean one goes again');
});

fs.rmSync(tmp, { recursive: true, force: true });
for (const p of problems) console.log(`  ✗ ${p}`);
console.log(`secrets check: ${problems.length ? `${problems.length} problems` : 'keys are caught, the rest passes'}`);
process.exit(problems.length ? 1 : 0);
