// A backup nobody has restored is a hope. This restores the real one — the file on GitHub,
// opened with the real key, through the very code a lost database would go through — into a
// database made for the purpose, and compares every row with what the file holds.
//
// It runs only when DRILL_DATABASE_URL is set, and never on the live database: another
// server, and a database whose name starts with restore_drill, or it refuses. To run one
// (tools/db-rotation-runbook.md): a Neon branch, a database called restore_drill on it,
// the variable in Vercel, then the db-backup workflow by hand with "drill" on.
const { Pool } = require('pg');
const { SCHEMA } = require('../db/setup');
const { migrate } = require('../db/migrate');
const { readEscrow, applyDump, TABLE_ORDER } = require('./db-restore');
const { buildDump } = require('./rotation-backup');

// Neon's pooled address is the same server under another name
const server = (url) => new URL(url).hostname.replace('-pooler.', '.');

function refuse(url, live = process.env.DATABASE_URL) {
  if (live && server(url) === server(live)) return 'the drill points at the live server';
  if (!/^\/restore_drill/.test(new URL(url).pathname)) return 'the drill database must be called restore_drill…';
  return null;
}

// the same rows, whatever order a table without an id gave them in
const sameRows = (a, b) => {
  const flat = (rows) => rows.map((r) => JSON.stringify(r)).sort();
  const [x, y] = [flat(a), flat(b)];
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

async function drill(commit, url = process.env.DRILL_DATABASE_URL, read = readEscrow) {
  if (!/^postgres/.test(url || '')) return null; // unset, or set to "off" after a drill
  const no = refuse(url);
  if (no) throw new Error(no);
  const db = new Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 20_000 });
  try {
    const dump = await read(commit);
    await db.query(SCHEMA);
    await migrate(db, () => {});
    await applyDump(db, dump, () => {});
    const back = await buildDump(db);
    const tables = Object.fromEntries(TABLE_ORDER.map((t) => {
      const [file, restored] = [dump.tables[t] || [], back.tables[t] || []];
      return [t, { in_file: dump.tables[t] ? file.length : 'absent', restored: restored.length, identical: sameRows(file, restored) }];
    }));
    return { dumped_at: dump.dumped_at, identical: Object.values(tables).every((t) => t.identical), tables };
  } finally {
    await db.end().catch(() => {});
  }
}

module.exports = { drill, refuse, sameRows };
