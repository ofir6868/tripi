// The data every screenshot is taken over, laid on top of the curated trips the server
// seeds into an empty database (db/setup.js). Fixed ids, fixed dates, fixed names: the
// two versions under comparison each boot on their own fresh database, and anything that
// differed between the two (a share code, a date, who owns what) would show up as a
// difference the code never made.
const path = require('path');

const OWNER = { id: 900, name: 'נועה לוי', email: 'visual-owner@example.test' };
const FRIEND = { id: 901, name: 'דניאל כהן', email: 'visual-friend@example.test' };
// two of the seeded public trips: one becomes the owner's own, one stays a stranger's
const OWN_TRIP = '731502'; // רומא בארבעה ימים
const PUBLIC_TRIP = '590346'; // טוקיו בין ניאון למקדשים

async function seed(root, databaseUrl) {
  // the app's own copy of pg and jsonwebtoken, so nothing here has to be installed twice
  const { Client } = require(path.join(root, 'node_modules', 'pg'));
  const jwt = require(path.join(root, 'node_modules', 'jsonwebtoken'));
  const db = new Client({ connectionString: databaseUrl });
  await db.connect();
  try {
    for (const u of [OWNER, FRIEND]) {
      await db.query(
        `INSERT INTO users (id, name, email) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING`,
        [u.id, u.name, u.email]);
    }
    await db.query(
      `UPDATE trips SET owner_id = $1, start_date = '2027-03-10', end_date = '2027-03-13' WHERE share_code = $2`,
      [OWNER.id, OWN_TRIP]);
    await db.query(
      `INSERT INTO trip_participants (trip_id, user_id)
       SELECT id, $1 FROM trips WHERE share_code = $2 ON CONFLICT DO NOTHING`, [FRIEND.id, OWN_TRIP]);
    await db.query(
      `UPDATE trips SET start_date = '2027-04-05', end_date = '2027-04-09' WHERE share_code = $1`, [PUBLIC_TRIP]);
  } finally {
    await db.end();
  }
  // lib/auth.js signs with this secret when JWT_SECRET is unset, which is how the server
  // under test is started; the token is never shown on screen, so its iat doesn't matter
  const token = jwt.sign({ id: OWNER.id, name: OWNER.name, is_admin: false }, 'tripmaker-dev-secret-change-me', { expiresIn: '1d' });
  return { token, user: { id: OWNER.id, name: OWNER.name, email: OWNER.email, is_admin: false } };
}

module.exports = { seed, OWN_TRIP, PUBLIC_TRIP };
