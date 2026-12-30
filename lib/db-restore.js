// Restore the trip data from the monthly escrow backup.
//
// Render deletes a free Postgres 30 days after it's created. A scheduled rotation
// dumps the database to an encrypted file on GitHub before that happens
// (ofir6868/tripi, branch db-rotation-backups, backups/latest.json.enc), and this is
// the other half: on boot the app fetches that file, decrypts it with DB_BACKUP_KEY,
// and rebuilds the tables. The app has open egress, so it can reach GitHub even though
// the scheduled session that wrote the backup cannot reach the app.
//
// It runs only into a database that holds no real data — no users, and no trips beyond
// the demo ones the seed creates. That guard is what makes it safe to leave on: a
// populated database is a normal boot and is never touched. Setting RESTORE_FROM_ESCROW=1
// forces it over demo/seed data for a one-time recovery (it still refuses to clobber a
// database that has real user accounts unless the same flag says so).
const crypto = require('crypto');
const zlib = require('zlib');

// the demo trips db/setup.js seeds — a database holding only these (and no users) is
// "as good as empty" and safe to replace with a recovered backup
const SEED_CODES = new Set(['284917', '731502', '590346', '417829', '863054', '925471', '308156', '652093']);

// What a restore brings back, parents before children. The dump may omit a table (an older
// backup predates one): then whatever the database holds there stays (setAside below).
//
// Every table of the schema is either here or in NOT_BACKED_UP. Until 2026-12-25 nothing
// held that line: a table added after this list was written was simply not in the backup,
// and checklists, the planning chat and "who already paid" would have come back empty.
// tools/backup-check.js (npm test) fails on a table that is in neither, and the backup run
// itself turns red if the live database has one (.github/workflows/db-backup.yml).
const TABLE_ORDER = [
  'users', 'trips', 'trip_participants', 'trip_items', 'trip_budgets',
  'trip_hotels', 'trip_stop_votes', 'trip_expenses', 'trip_expense_settlements',
  'trip_checklists', 'trip_checklist_items', 'trip_checklist_ticks', 'trip_plan_messages',
  // pointers to pictures in the owner's own Drive: they show again once Drive is reconnected
  'trip_day_photos',
  // the links makers sent themselves (hashes only) and the devices those opened: without them a
  // replaced database would turn every such message into a dead link
  'trip_own_keys', 'trip_own_devices',
  'push_subscriptions', 'push_log',
  // the reminders and the weather watches: without them here a replaced database came back
  // with every reminder a traveller had set silently gone
  'trip_moments', 'weather_watches',
  'trip_reports', 'support_messages', 'announcements',
  // the numbers of deleted accounts: still owed to the analytics tool, and never to be
  // handed to somebody new (continueSerial below)
  'gone_users',
  // not user data, but the free database is replaced a few days into every month, and a
  // Google usage counter that starts again from zero on the new one hands out an
  // allowance Google has already partly billed (lib/api-budget.js)
  'api_usage', 'api_usage_daily',
  // the daily count of map pins filled: the only place it is kept
  'pin_sweep_daily',
];

// Left out on purpose, each with its reason. The first two are also a promise: the privacy
// page (lib/legal.js) says they are not in the backup.
const NOT_BACKED_UP = {
  trip_files: 'attached tickets: bytes, and each phone that opened one keeps its own copy',
  user_connectors: 'keys to people\'s Google accounts: reconnecting is one tap',
  trip_day_recs: 'the picks for a free day are made again when the day is opened',
  trip_rec_areas: 'made again with the picks',
  ai_usage: 'today\'s AI quota, worth nothing tomorrow',
  api_cache: 'a cache',
  rate_hits: 'rate limits, swept daily',
  sign_in_codes: 'good for ten minutes',
  password_resets: 'good for half an hour',
  mail_outbox: 'other people\'s addresses, and each letter is in the writer\'s own Sent folder',
  mail_sender: 'the sender\'s key: pairing it again takes a minute',
  schema_stamp: 'which schema this database has: true only of itself',
};

// the escrow location. RESTORE_SOURCE_URL overrides outright; otherwise it is built from
// the same ESCROW_REPO/ESCROW_BRANCH that lib/rotation-backup.js writes to, so the reader
// and writer always agree. Default repo is where the working backup lives today.
// A commit id in place of the branch reads exactly one run's file, past GitHub's cache.
const escrowUrl = (ref) => process.env.RESTORE_SOURCE_URL ||
  `https://raw.githubusercontent.com/${process.env.ESCROW_REPO || 'ofir6868/tripi'}/${ref || process.env.ESCROW_BRANCH || 'db-rotation-backups'}/backups/latest.json.enc`;
const ESCROW_URL = escrowUrl();

// Counterpart of: openssl enc -aes-256-cbc -pbkdf2 -salt -pass pass:<key>
// "Salted__" + 8-byte salt, then PBKDF2-HMAC-SHA256 (openssl's default 10000 iters)
// to 48 bytes = 32-byte key + 16-byte IV.
function decryptDump(buf, passphrase) {
  if (buf.subarray(0, 8).toString('latin1') !== 'Salted__') throw new Error('not an openssl salted file');
  const salt = buf.subarray(8, 16);
  const keyiv = crypto.pbkdf2Sync(passphrase, salt, 10000, 48, 'sha256');
  const decipher = crypto.createDecipheriv('aes-256-cbc', keyiv.subarray(0, 32), keyiv.subarray(32));
  return Buffer.concat([decipher.update(buf.subarray(16)), decipher.final()]);
}

// The GitHub Actions backup (.github/workflows/db-backup.yml) gzips the JSON before it is
// encrypted; the in-process timer writes it plain. Either decrypts to one of the two, and
// gzip announces itself with its magic bytes.
function plainDump(buf) {
  return buf[0] === 0x1f && buf[1] === 0x8b ? zlib.gunzipSync(buf) : buf;
}

async function columnTypes(client, table) {
  const { rows } = await client.query(
    `SELECT column_name, data_type FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1`, [table]
  );
  return new Map(rows.map((r) => [r.column_name, r.data_type]));
}

// pg would render a JS array/object for a json/jsonb column as a Postgres array literal —
// those columns go over the wire as text
const outbound = (v, type) => (v != null && (type === 'json' || type === 'jsonb') ? JSON.stringify(v) : v);

// no users, and every trip is one of the demo seeds — nothing real to lose
async function onlySeedData(client) {
  const { rows: u } = await client.query('SELECT count(*)::int AS n FROM users');
  if (u[0].n > 0) return false;
  const { rows: t } = await client.query('SELECT share_code FROM trips');
  return t.every((r) => SEED_CODES.has(r.share_code));
}

// TRUNCATE … CASCADE also empties every table that points at a restored one, and the dump
// has nothing to put back there: the tickets, the Google connections, or a table the dump
// is too old to know. On a new database that is nothing. On a forced restore over a live
// one it was a second loss on top of the first, so those rows are set aside and return.
async function setAside(client, dump) {
  const { rows: fks } = await client.query(`
    SELECT ch.relname AS child, a.attname AS col, pa.relname AS parent, b.attname AS key, c.confdeltype AS on_delete
      FROM pg_constraint c
      JOIN pg_class ch ON ch.oid = c.conrelid JOIN pg_class pa ON pa.oid = c.confrelid
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
      JOIN pg_attribute b ON b.attrelid = c.confrelid AND b.attnum = c.confkey[1]
     WHERE c.contype = 'f' AND ch.relnamespace = 'public'::regnamespace`);
  const emptied = new Set(TABLE_ORDER);
  for (let grew = true; grew;) {
    grew = false;
    for (const f of fks) if (emptied.has(f.parent) && !emptied.has(f.child)) { emptied.add(f.child); grew = true; }
  }
  const kept = [...emptied].filter((t) => !Array.isArray(dump.tables[t]));
  for (const t of kept) await client.query(`CREATE TEMP TABLE "kept_${t}" ON COMMIT DROP AS SELECT * FROM "${t}"`);
  for (const t of OWNERS) await client.query(`CREATE TEMP TABLE "was_${t}" ON COMMIT DROP AS SELECT id, created_at FROM "${t}"`);
  return { kept, fks };
}

// A row returns only to the same person and the same trip: an id alone may be somebody
// else's in the dump. What hung on something the dump doesn't have goes, as a delete would
// have taken it; a column that a delete would have blanked is blanked.
const OWNERS = ['users', 'trips'];
async function putBack(client, { kept, fks }) {
  const back = {};
  for (const t of kept) {
    const cols = [...(await columnTypes(client, t)).keys()];
    const blank = new Map();
    const where = [];
    for (const f of fks.filter((x) => x.child === t)) {
      const there = OWNERS.includes(f.parent)
        ? `EXISTS (SELECT 1 FROM "${f.parent}" p JOIN "was_${f.parent}" w USING (id) WHERE p.id = k."${f.col}" AND p.created_at IS NOT DISTINCT FROM w.created_at)`
        : `EXISTS (SELECT 1 FROM "${f.parent}" p WHERE p."${f.key}" = k."${f.col}")`;
      if (f.on_delete === 'n') blank.set(f.col, `CASE WHEN ${there} THEN k."${f.col}" END`);
      else where.push(`(k."${f.col}" IS NULL OR ${there})`);
    }
    const { rowCount } = await client.query(
      `INSERT INTO "${t}" (${cols.map((c) => `"${c}"`).join(',')})
       SELECT ${cols.map((c) => blank.get(c) || `k."${c}"`).join(',')} FROM "kept_${t}" k ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`);
    if (rowCount) back[t] = rowCount;
    await continueSerial(client, t);
  }
  return back;
}

// Continue the serial after the highest restored id. Only tables that have one: the join
// tables key on composite columns, and pg_get_serial_sequence errors on a column that
// doesn't exist rather than returning null.
//
// Accounts leave a gap. Whoever signed up after the backup was taken is not in it, but
// their browser still holds a signed token with their number (lib/auth.js; a guest's never
// runs out). Handed to the next person, that number would let the old browser into the new
// person's trips.
const ACCOUNT_GAP = 10000;
async function continueSerial(client, table) {
  if (!(await columnTypes(client, table)).has('id')) return;
  const { rows: [{ seq }] } = await client.query(`SELECT pg_get_serial_sequence($1, 'id') AS seq`, [table]);
  if (!seq) return;
  const top = table === 'users'
    ? `GREATEST((SELECT COALESCE(MAX(id), 0) FROM users), (SELECT COALESCE(MAX(user_id), 0) FROM gone_users)) + ${ACCOUNT_GAP}`
    : `COALESCE((SELECT MAX(id) FROM "${table}"), 0)`;
  await client.query(`SELECT setval($1, ${top} + 1, false)`, [seq]);
}

// Insert every table the dump carries, in FK order, matching columns by name against
// the live schema (so a backup taken before a later column simply leaves it at default,
// and a column dropped since is ignored). One transaction: all or nothing.
async function applyDump(pool, dump, log = console.log) {
  if (!dump || !dump.tables) throw new Error('escrow is not a recognizable dump');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const aside = await setAside(client, dump);
    await client.query(`TRUNCATE ${TABLE_ORDER.join(', ')} RESTART IDENTITY CASCADE`);
    const restored = {};
    for (const table of TABLE_ORDER) {
      const rows = dump.tables[table];
      if (!Array.isArray(rows) || !rows.length) { restored[table] = 0; continue; }
      const types = await columnTypes(client, table);
      const cols = Object.keys(rows[0]).filter((c) => types.has(c));
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500);
        const vals = [];
        const tuples = chunk.map((r) => {
          const base = vals.length;
          cols.forEach((c) => vals.push(outbound(r[c], types.get(c))));
          return `(${cols.map((_, k) => `$${base + k + 1}`).join(',')})`;
        });
        await client.query(
          `INSERT INTO "${table}" (${cols.map((c) => `"${c}"`).join(',')}) VALUES ${tuples.join(',')}`, vals
        );
      }
      restored[table] = rows.length;
    }
    const back = await putBack(client, aside);
    // after the last table is in: the accounts' serial also looks at gone_users
    for (const table of TABLE_ORDER) await continueSerial(client, table);
    await client.query('COMMIT');
    log(`db-restore: restored ${Object.entries(restored).map(([t, n]) => `${t}: ${n}`).join(', ')}${dump.dumped_at ? ` (dumped ${dump.dumped_at})` : ''}${
      Object.keys(back).length ? `; not in the dump, kept as they were: ${Object.entries(back).map(([t, n]) => `${t}: ${n}`).join(', ')}` : ''}`);
    return restored;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// The backup file as a restore reads it: fetched, decrypted, parsed. Throws in plain words.
async function readEscrow(ref) {
  const res = await fetch(escrowUrl(ref));
  if (!res.ok) throw new Error(`escrow fetch returned ${res.status}`);
  const encrypted = Buffer.from(await res.arrayBuffer());
  try {
    return JSON.parse(plainDump(decryptDump(encrypted, process.env.DB_BACKUP_KEY)).toString('utf8'));
  } catch (err) {
    // a wrong key fails here — say so plainly, it's the one thing an operator can fix
    throw new Error(`could not decrypt the escrow (${err.message}) — is DB_BACKUP_KEY correct?`);
  }
}

// Boot hook. Returns true when it restored, false when it deliberately did nothing.
// Never throws — a recovery that can't run must not stop the server from starting.
async function restoreFromEscrow(pool, log = console.log) {
  try {
    if (!process.env.DB_BACKUP_KEY) {
      log('db-restore: DB_BACKUP_KEY is not set — cannot decrypt the escrow, skipping');
      return false;
    }
    const force = process.env.RESTORE_FROM_ESCROW === '1';
    const client = await pool.connect();
    let go;
    try { go = force || await onlySeedData(client); } finally { client.release(); }
    if (!go) { log('db-restore: the database already holds real data — leaving it untouched'); return false; }

    log(`db-restore: fetching escrow from ${ESCROW_URL}`);
    let dump;
    try { dump = await readEscrow(); } catch (err) { log(`db-restore: ${err.message} — not restoring`); return false; }
    await applyDump(pool, dump, log);
    return true;
  } catch (err) {
    console.error('db-restore failed (starting anyway):', err.message);
    return false;
  }
}

module.exports = { restoreFromEscrow, readEscrow, applyDump, decryptDump, plainDump, onlySeedData, TABLE_ORDER, NOT_BACKED_UP, ACCOUNT_GAP, ESCROW_URL };
