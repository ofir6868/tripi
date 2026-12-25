// The monthly free-tier rotation, app side. See tools/db-rotation-runbook.md.
//
// Render deletes a free Postgres 30 days after it's created. The old design leaned on a
// scheduled Claude session to dump the database to GitHub before that; on 2026-09-05 that
// session hit its usage limit mid-run, and only luck (an earlier dump) saved the data. So
// the app now backs itself up: on a timer it dumps every table, encrypts the dump with
// DB_BACKUP_KEY, and commits it to the escrow branch on GitHub. lib/db-restore.js is the
// other half — on an empty boot it fetches that file and rebuilds. Neither half needs a
// human or a Claude session in the loop.
//
// It runs only when ESCROW_GITHUB_TOKEN (a token that can push to the escrow repo) and
// DB_BACKUP_KEY are both set; otherwise it logs once and stays out of the way, and the
// external rotation Routine remains the backup path.
const crypto = require('crypto');
const { pool } = require('./db');
const { TABLE_ORDER, NOT_BACKED_UP, decryptDump, plainDump } = require('./db-restore');

const DUMP_FORMAT = 2; // superset of the tripi format-1 dumps; db-restore reads either
const BACKUP_INTERVAL_MS = Math.max(1, +(process.env.BACKUP_INTERVAL_HOURS || 24)) * 3600 * 1000;

// owner/repo and branch the escrow lives in — same place lib/db-restore.js reads from
const ESCROW_REPO = process.env.ESCROW_REPO || 'ofir6868/tripi';
const ESCROW_BRANCH = process.env.ESCROW_BRANCH || 'db-rotation-backups';
const LATEST_PATH = 'backups/latest.json.enc';

// Every table, ordered and JSON-typed by Postgres itself (to_jsonb renders dates and
// numerics as strings — no driver-side surprises). Matches what db-restore expects.
//
// One snapshot for all of them. Table by table on their own, a trip opened by a newcomer
// between reading `users` and reading `trips` is in the dump without its owner, and that
// one row makes the whole restore fail on its foreign key.
async function buildDump(db = pool) {
  const client = await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const tables = {};
    for (const name of TABLE_ORDER) {
      const { rows: cols } = await client.query(
        `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1 ORDER BY ordinal_position`, [name]
      );
      if (!cols.length) continue; // a table this schema doesn't have — skip it
      const orderBy = cols.some((c) => c.column_name === 'id') ? 'id'
        : cols.slice(0, 2).map((c) => `"${c.column_name}"`).join(', ');
      const { rows } = await client.query(
        `SELECT coalesce(jsonb_agg(to_jsonb(x.*) ORDER BY ${orderBy}), '[]') AS data FROM "${name}" x`
      );
      tables[name] = rows[0].data;
    }
    // a table nobody decided about: the dump is still good, and the workflow says so in red
    const { rows: live } = await client.query(`SELECT tablename AS t FROM pg_tables WHERE schemaname = 'public' ORDER BY 1`);
    const undecided = live.map((r) => r.t).filter((t) => !TABLE_ORDER.includes(t) && !NOT_BACKED_UP[t]);
    await client.query('COMMIT');
    const counts = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]));
    return { format: DUMP_FORMAT, dumped_at: new Date().toISOString(), counts, undecided, tables };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// DB_BACKUP_KEY is random (32 bytes, replaced 2026-12-21): the dump sits on a branch of a
// public repo, so the key — not the 10,000 PBKDF2 rounds below — is what keeps it closed.
// Replacing it again: new value in Vercel, KEY_SINCE in .github/workflows/db-backup.yml to
// that day, and a deploy of app code (a workflow-only commit is an ignored build here).
// openssl enc -aes-256-cbc -pbkdf2 -salt -pass pass:<key> — the exact bytes db-restore
// (and openssl) decrypt: "Salted__" + 8-byte salt, PBKDF2-HMAC-SHA256 10000 iters → 48.
function encryptDump(plaintext, passphrase) {
  const salt = crypto.randomBytes(8);
  const keyiv = crypto.pbkdf2Sync(passphrase, salt, 10000, 48, 'sha256');
  const cipher = crypto.createCipheriv('aes-256-cbc', keyiv.subarray(0, 32), keyiv.subarray(32));
  const body = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([Buffer.from('Salted__', 'latin1'), salt, body]);
}

// The dump holds people's trips and what they wrote to the AI, and anyone can download the
// file. A key somebody could guess is no lock there, so nothing is written with one.
function backupKey() {
  const key = process.env.DB_BACKUP_KEY;
  if (!key) throw new Error('DB_BACKUP_KEY is not set');
  if (key.length < 32 || new Set(key).size < 10) throw new Error('DB_BACKUP_KEY is too short for a file on a public branch: 32 random bytes, please');
  return key;
}

async function gh(path, opts = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${process.env.ESCROW_GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'TRIPMAKER-rotation',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  return res;
}

// Commit the encrypted dump to the escrow branch (overwrite latest, and a dated copy on
// the 1st of the month so there's a trail). PUT /contents needs the current file sha.
async function pushEscrow(encrypted, log) {
  const b64 = encrypted.toString('base64');
  const put = async (filePath, message) => {
    let sha;
    const cur = await gh(`/repos/${ESCROW_REPO}/contents/${filePath}?ref=${ESCROW_BRANCH}`);
    if (cur.ok) sha = (await cur.json()).sha;
    const res = await gh(`/repos/${ESCROW_REPO}/contents/${filePath}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: b64, branch: ESCROW_BRANCH, ...(sha ? { sha } : {}) }),
    });
    if (!res.ok) throw new Error(`GitHub ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  };
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/(\d{8})(\d{4})/, '$1-$2');
  await put(LATEST_PATH, `Escrow: automated dump ${new Date().toISOString()}`);
  if (new Date().getUTCDate() === 1) {
    await put(`backups/tripi-db-${stamp}.json.enc`, `Escrow: monthly snapshot ${stamp}`);
  }
  log && log(`rotation-backup: escrowed to ${ESCROW_REPO}@${ESCROW_BRANCH}`);
}

async function backupOnce(log = console.log) {
  if (!process.env.DB_BACKUP_KEY || !process.env.ESCROW_GITHUB_TOKEN) return false;
  try {
    const dump = await buildDump();
    // never escrow an empty or seed-only database over a good backup
    if ((dump.counts.users || 0) === 0) { log('rotation-backup: no users yet — skipping (nothing to protect)'); return false; }
    const enc = encryptDump(Buffer.from(JSON.stringify(dump), 'utf8'), backupKey());
    await pushEscrow(enc, log);
    log(`rotation-backup: ${JSON.stringify(dump.counts)}`);
    return true;
  } catch (err) {
    console.error('rotation-backup failed (will retry next interval):', err.message);
    return false;
  }
}

// in-process timer, the same pattern as lib/reminders.js — no cron, no extra dependency
function start() {
  if (!process.env.DB_BACKUP_KEY || !process.env.ESCROW_GITHUB_TOKEN) {
    console.log('rotation-backup: disabled (set DB_BACKUP_KEY and ESCROW_GITHUB_TOKEN to enable in-app backups)');
    return;
  }
  const tick = () => backupOnce().catch(() => {});
  setTimeout(tick, 30 * 1000).unref();        // once shortly after boot
  setInterval(tick, BACKUP_INTERVAL_MS).unref(); // and on the interval after that
  console.log(`rotation-backup: enabled — every ${BACKUP_INTERVAL_MS / 3600000}h to ${ESCROW_REPO}@${ESCROW_BRANCH}`);
}

// For the GitHub Actions backup (.github/workflows/db-backup.yml via /api/cron/backup): the
// same dump, gzipped and then encrypted here, so the workflow only ever holds ciphertext and
// needs no database URL and no key of its own. null when there is nothing worth keeping.
// Opened again before it leaves, with the same code a restore uses: a file nobody can open
// is found out here, not on the day it is needed.
async function encryptedDump() {
  const key = backupKey();
  const dump = await buildDump();
  if ((dump.counts.users || 0) === 0) return null; // never escrow an empty DB over a good one
  const json = Buffer.from(JSON.stringify(dump), 'utf8');
  const encrypted = encryptDump(require('zlib').gzipSync(json, { level: 9 }), key);
  if (!plainDump(decryptDump(encrypted, key)).equals(json)) throw new Error('the encrypted dump does not open to what went in');
  return { encrypted, counts: dump.counts, undecided: dump.undecided, sha256: crypto.createHash('sha256').update(encrypted).digest('hex') };
}

module.exports = { start, backupOnce, buildDump, encryptDump, encryptedDump, backupKey, DUMP_FORMAT };
