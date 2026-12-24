// A guest who signs in keeps everything: `node tools/guest-merge-check.js`.
//
// Logging in moves a guest's rows to the account and then deletes the guest (lib/guest.js).
// Whatever still points at the guest row goes down with it: until 2026-12-23 that was the
// personal checklist, what was ticked, the weather alerts and the day pictures, because
// each was added after the merge was written. So this reads the schema: every column that
// references users(id) has to be named, with its table, in moveGuest.
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// tables no guest can have a row in, or whose rows are meant to go with the guest
const NOT_MOVED = { 'announcements.created_by': 'only an admin writes one', 'sign_in_codes.user_id': 'only an account gets a code (routes/auth.js)', 'password_resets.user_id': 'a guest has no address to send a link to (lib/password-reset.js)' };

const schema = ['db/setup.js', 'db/migrate.js'].map(read).join('\n');
const src = read('lib/guest.js');
const move = src.slice(src.indexOf('async function moveGuest'), src.indexOf('module.exports'));

const refs = new Set();
let table = null;
for (const line of schema.split('\n')) {
  const t = /(?:CREATE TABLE(?: IF NOT EXISTS)?|ALTER TABLE(?: IF EXISTS)?)\s+(\w+)/i.exec(line);
  if (t) table = t[1];
  const c = /(\w+)\s+(?:INT|INTEGER|BIGINT)\b[^,]*REFERENCES\s+users\b/i.exec(line);
  if (c && table) refs.add(`${table}.${c[1]}`);
}
const missing = [...refs].filter((r) => {
  const [t, col] = r.split('.');
  return !NOT_MOVED[r] && !(new RegExp(`\\b${t}\\b`).test(move) && new RegExp(`\\b${col}\\b`).test(move));
});
if (refs.size < 10) { console.log(`✗ only ${refs.size} references to users found — the schema reader broke`); process.exit(1); }
if (missing.length) {
  for (const m of missing) console.log(`✗ ${m} points at a user and moveGuest (lib/guest.js) does not move it: a guest who signs in loses it`);
  process.exit(1);
}
console.log(`guest merge: ${refs.size} columns that name a person, all moved on sign-in`);
