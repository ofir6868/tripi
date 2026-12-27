// The backup covers every table, or says why not: `node tools/backup-check.js`.
//
// Until 2026-12-25 a new table simply wasn't in the daily backup, and nothing said so:
// checklists, the planning chat and settled expenses would not have come back. So this
// reads the schema: every table has to be in TABLE_ORDER or in NOT_BACKED_UP with its
// reason (lib/db-restore.js), after the tables it points at. Then the lock on the file.
// The restore itself runs against a real Postgres in tools/restore-check.js.
process.env.DATABASE_URL = '';
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { TABLE_ORDER, NOT_BACKED_UP, decryptDump, plainDump } = require('../lib/db-restore');
const { encryptDump, backupKey } = require('../lib/rotation-backup');
const { refuse } = require('../lib/restore-drill');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const problems = [];
const tables = new Set();
const points = []; // [table, the table it points at]
const files = ['db/setup.js', 'db/migrate.js', ...['lib', 'routes'].flatMap((d) => fs.readdirSync(path.join(__dirname, '..', d)).filter((f) => f.endsWith('.js')).map((f) => `${d}/${f}`))];
for (const f of files) {
  let table = null;
  for (const line of read(f).split('\n')) {
    if (/^\s*(--|\/\/)/.test(line) || /CREATE TEMP/i.test(line)) continue;
    const t = /(CREATE TABLE(?: IF NOT EXISTS)?|ALTER TABLE(?: IF EXISTS)?)\s+(\w+)\s*(\(|ADD|ALTER|DROP)/i.exec(line);
    if (t) { table = t[2]; if (/^CREATE/i.test(t[1])) tables.add(table); }
    const r = /\bREFERENCES\s+(\w+)\s*\(/i.exec(line);
    if (r && table) points.push([table, r[1]]);
  }
}
if (tables.size < 30 || points.length < 30) problems.push(`only ${tables.size} tables and ${points.length} references found: the schema reader broke`);
for (const t of tables) {
  const [kept, left] = [TABLE_ORDER.includes(t), t in NOT_BACKED_UP];
  if (!kept && !left) problems.push(`${t} is not in the backup and nobody said why: add it to TABLE_ORDER, or to NOT_BACKED_UP with a reason (lib/db-restore.js)`);
  if (kept && left) problems.push(`${t} is both backed up and left out`);
}
for (const t of [...TABLE_ORDER, ...Object.keys(NOT_BACKED_UP)]) if (!tables.has(t)) problems.push(`${t} is not a table any more`);
if (new Set(TABLE_ORDER).size !== TABLE_ORDER.length) problems.push('a table is listed twice');
for (const [t, parent] of points) {
  if (t === parent || !TABLE_ORDER.includes(t)) continue;
  if (!TABLE_ORDER.includes(parent)) problems.push(`${t} is backed up and points at ${parent}, which is not`);
  else if (TABLE_ORDER.indexOf(parent) > TABLE_ORDER.indexOf(t)) problems.push(`${t} is restored before ${parent}, which it points at`);
}

try {
  const key = crypto.randomBytes(32).toString('hex');
  const text = Buffer.from('{"tables":{"users":[{"name":"דנה"}]}}');
  assert(plainDump(decryptDump(encryptDump(zlib.gzipSync(text), key), key)).equals(text), 'what is locked opens');
  // CBC padding alone lets one wrong key in 256 through without an error: what counts is that
  // the text does not come out (this line failed by chance on Dec 27)
  let opened = null;
  try { opened = plainDump(decryptDump(encryptDump(zlib.gzipSync(text), key), `${key.slice(1)}x`)); } catch { /* refused, as it should */ }
  assert(!opened || !opened.equals(text), 'another key does not open it');
  for (const [k, ok] of [[key, true], [crypto.randomBytes(32).toString('base64'), true], ['tripmaker', false], ['a'.repeat(64), false], ['', false]]) {
    process.env.DB_BACKUP_KEY = k;
    if (ok) backupKey(); else assert.throws(backupKey, /DB_BACKUP_KEY/, 'a weak key is refused');
  }
  const live = 'postgres://u:p@ep-live-1-pooler.c-13.us-east-1.aws.neon.tech/neondb';
  assert(refuse('postgres://u:p@ep-live-1.c-13.us-east-1.aws.neon.tech/restore_drill', live), 'a drill never runs on the live server');
  assert(refuse('postgres://u:p@ep-other.c-13.us-east-1.aws.neon.tech/neondb', live), 'nor on a database not made for it');
  assert.strictEqual(refuse('postgres://u:p@ep-other.c-13.us-east-1.aws.neon.tech/restore_drill', live), null);
} catch (err) { problems.push(err.message); }

if (problems.length) { for (const p of problems) console.log(`✗ ${p}`); process.exit(1); }
console.log(`backup: ${tables.size} tables, ${TABLE_ORDER.length} backed up and ${Object.keys(NOT_BACKED_UP).length} left out with a reason`);
