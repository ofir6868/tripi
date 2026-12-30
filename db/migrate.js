// Migrations 2–31, in order. Idempotent — safe to run on every boot, and the server
// does (lib/db-bootstrap.js), so a replaced database catches up by itself.
// Usage: DATABASE_URL=postgres://... node db/migrate.js
require('../lib/env');
const { isLocalUrl } = require('../lib/canonical-origin');

// coordinates for the seeded suggested trips (share_code → [{name, country, lat, lon}])
const SEED_DESTS = {
  '284917': [{ name: 'סנטוריני', country: 'יוון', lat: 36.393, lon: 25.461 }],
  '731502': [{ name: 'רומא', country: 'איטליה', lat: 41.893, lon: 12.483 }],
  '590346': [{ name: 'טוקיו', country: 'יפן', lat: 35.677, lon: 139.694 }],
  '417829': [{ name: 'ליסבון', country: 'פורטוגל', lat: 38.717, lon: -9.139 }],
  '863054': [
    { name: 'קו פנגן', country: 'תאילנד', lat: 9.751, lon: 100.024 },
    { name: 'קוסמוי', country: 'תאילנד', lat: 9.512, lon: 100.014 },
  ],
  '925471': [{ name: 'ניו יורק', country: 'ארה"ב', lat: 40.713, lon: -74.006 }],
  '308156': [{ name: 'פריז', country: 'צרפת', lat: 48.857, lon: 2.352 }],
  '652093': [
    { name: 'רמת הגולן', country: 'ישראל', lat: 32.992, lon: 35.69 },
    { name: 'הכנרת', country: 'ישראל', lat: 32.833, lon: 35.591 },
  ],
};

async function migrate(pool, log = console.log) {
  log('Adding destinations column...');
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS destinations JSONB NOT NULL DEFAULT '[]'`);

  log('Backfilling seed trip coordinates...');
  for (const [code, dests] of Object.entries(SEED_DESTS)) {
    const { rowCount } = await pool.query(
      `UPDATE trips SET destinations = $1 WHERE share_code = $2 AND destinations = '[]'`,
      [JSON.stringify(dests), code]
    );
    if (rowCount) log(`  + ${code}: ${dests.map((d) => d.name).join(', ')}`);
  }

  log('Backfilling remaining trips from destination text (no coords)...');
  await pool.query(`
    UPDATE trips SET destinations = jsonb_build_array(jsonb_build_object('name', destination, 'country', country, 'lat', null, 'lon', null))
    WHERE destinations = '[]' AND destination IS NOT NULL AND destination <> ''
  `);

  log('Migration 3: likes...');
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS likes INT NOT NULL DEFAULT 0`);

  log('Migration 4: per-item area...');
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS area TEXT`);

  log('Migration 5: per-item coordinates...');
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION`);
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS lon DOUBLE PRECISION`);

  log('Migration 6: hotels + budget + travel stops...');
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS cost NUMERIC(10,2)`);
  // "תחבורה" and "נסיעה" merged into a single travel category
  const merged = await pool.query(`UPDATE trip_items SET category = 'נסיעה' WHERE category = 'תחבורה'`);
  if (merged.rowCount) log(`  + ${merged.rowCount} transport stops renamed to נסיעה`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_budgets (
      trip_id INT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      total NUMERIC(12,2),
      currency CHAR(3) NOT NULL DEFAULT 'ILS',
      travelers INT NOT NULL DEFAULT 2,
      updated_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_hotels (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      night_start INT NOT NULL,
      night_end INT NOT NULL,
      status TEXT NOT NULL DEFAULT 'booked',
      stars INT,
      lat DOUBLE PRECISION,
      lon DOUBLE PRECISION,
      price_total NUMERIC(12,2),
      link TEXT,
      note TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_expenses (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      amount NUMERIC(12,2) NOT NULL,
      category TEXT NOT NULL DEFAULT 'אחר',
      day_number INT,
      paid_by TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_hotels_trip ON trip_hotels(trip_id)`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_expenses_trip ON trip_expenses(trip_id)`);

  log('Migration 7: admin users...');
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false`);
  // ADMIN_EMAILS (comma separated) promotes accounts on every run — the site owner is the default
  const adminEmails = (process.env.ADMIN_EMAILS || 'ofiregev68@gmail.com')
    .split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (adminEmails.length) {
    await promoteAdmins(pool, adminEmails, log);
  }

  log('Migration 8: participants + invite links (edit codes retired)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_participants (
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TIMESTAMPTZ DEFAULT now(),
      PRIMARY KEY (trip_id, user_id)
    )`);
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS invite_token TEXT`);
  const noToken = await pool.query(`SELECT id FROM trips WHERE invite_token IS NULL`);
  for (const r of noToken.rows) {
    await pool.query(`UPDATE trips SET invite_token = $1 WHERE id = $2`,
      [require('crypto').randomBytes(16).toString('base64url'), r.id]);
  }
  if (noToken.rows.length) log(`  + invite tokens generated for ${noToken.rows.length} trips`);
  // run this drop only once the new (participant-based) server code is live —
  // the old code still selects edit_code and would 500 without it
  await pool.query(`ALTER TABLE trips DROP COLUMN IF EXISTS edit_code`);

  log('Migration 9: draft trips (created at AI build, published as a ceremony)...');
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS is_draft BOOLEAN NOT NULL DEFAULT false`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_trips_owner ON trips(owner_id)`);

  log('Migration 10: web-push subscriptions...');
  // one row per browser (endpoint is the browser's own push mailbox, and is unique
  // across users — a shared phone re-subscribing simply reassigns the row)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      endpoint TEXT UNIQUE NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent TEXT,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions(user_id)`);

  log('Migration 11: stop votes (experimental group mode)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_stop_votes (
      item_id INT NOT NULL REFERENCES trip_items(id) ON DELETE CASCADE,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      vote SMALLINT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now(),
      PRIMARY KEY (item_id, user_id)
    )`);

  log('Migration 12: push_log (scheduled reminder dedup)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS push_log (
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      sent_on DATE NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now(),
      PRIMARY KEY (trip_id, kind, sent_on)
    )`);

  log('Migration 13: zero-pad single-digit stop hours (times sort as strings)...');
  await pool.query(`UPDATE trip_items SET time_label = '0' || time_label WHERE time_label ~ '^\\d:\\d\\d$'`);

  log('Migration 14: Google sign-in (nullable password + google_sub)...');
  await pool.query(`ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE`);

  log('Migration 15: google_place_id on trip_items (deterministic maps links)...');
  // place IDs are the one piece of Places data Google's terms allow storing
  // indefinitely — everything else (ratings, hours) must be fetched fresh off this id
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS google_place_id TEXT`);

  log('Migration 16: the planning chat (a draft is planned in conversation before it is saved)...');
  // plan_state is the chat's structured memory — the mode, the stage, the facts the
  // traveller settled and the day→area split — kept on the trip rather than derived
  // from the transcript, so the model never has to remember a decision from a turn
  // that scrolled out of its window
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS plan_state JSONB NOT NULL DEFAULT '{}'`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_plan_messages (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      user_id INT REFERENCES users(id) ON DELETE SET NULL,
      role TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      payload JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_plan_messages_trip ON trip_plan_messages(trip_id, id)`);

  log('Migration 17: referrals (three friends signed up through your link = every AI quota doubled)...');
  // referral_code is minted lazily, the first time the traveller asks for their link;
  // referred_by is set once, at signup, and never moves; referral_bonus is the
  // cached verdict lib/quota.js reads (a count query on every AI call would be waste)
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by INT REFERENCES users(id) ON DELETE SET NULL`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_bonus BOOLEAN NOT NULL DEFAULT false`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_users_referred_by ON users(referred_by)`);

  log('Migration 18: AI usage counters in the database (a restart used to reset every quota)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ai_usage (
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      meter TEXT NOT NULL,
      day DATE NOT NULL,
      count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, meter, day)
    )`);

  log('Migration 19: expenses can mark a planned stop as paid...');
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS cost_paid BOOLEAN NOT NULL DEFAULT false`);
  await pool.query(`ALTER TABLE trip_expenses ADD COLUMN IF NOT EXISTS item_id INT REFERENCES trip_items(id) ON DELETE SET NULL`);
  // the index belongs with the ALTER that makes its column exist, never in
  // db/setup.js's schema string — see the note under the indexes there
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_expenses_item ON trip_expenses(item_id) WHERE item_id IS NOT NULL`);

  log('Migration 20: per-expense settle marks (who already paid their share back)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_expense_settlements (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      expense_id INT NOT NULL REFERENCES trip_expenses(id) ON DELETE CASCADE,
      debtor_key TEXT NOT NULL,
      debtor_name TEXT NOT NULL,
      settled_by INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT now(),
      UNIQUE (expense_id, debtor_key)
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_expense_settlements_trip ON trip_expense_settlements(trip_id)`);

  log('Migration 21: system announcements (one-shot banners for users)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS announcements (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      published_at TIMESTAMPTZ,
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_announcements_published ON announcements(published_at DESC NULLS LAST)`);

  log('Migration 22: per-day recommendations for free days (trip_day_recs)...');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_day_recs (
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      day_number INT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      cards JSONB NOT NULL DEFAULT '[]',
      seen JSONB NOT NULL DEFAULT '[]',
      token TEXT,
      requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (trip_id, day_number)
    )`);

  log('Migration 23: free-day picks remember what they were chosen around, and the area plan they were asked in...');
  // `context` is the cache key of a single day's picks: its area and the stops on
  // either side of it. A day whose surroundings did not change keeps its cards, so a
  // stop added on day 3 of a 30-day trip costs a couple of model calls, not thirty.
  await pool.query(`ALTER TABLE trip_day_recs ADD COLUMN IF NOT EXISTS context TEXT`);
  // the day→area split the picks are ordered and batched by, when nothing else in the
  // trip provides one (routes/day-recs.js). Cached per itinerary: the signature is
  // what the split was computed from, so any change to the trip asks for it again.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_rec_areas (
      trip_id INT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      signature TEXT NOT NULL DEFAULT '',
      areas JSONB NOT NULL DEFAULT '[]',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

  log('Migration 24: the paid APIs remember what they bought (a restart used to re-buy it)...');
  // What we have spent this month, per paid SKU. The photo cap used to be `let capUsed`
  // in lib/place-photos.js, which meant the free instance counted back from zero on
  // every deploy and the 900-call ceiling never actually held — the same failure
  // migration 18 fixed for the AI quotas, one resource over.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS api_usage (
      meter TEXT NOT NULL,
      month CHAR(7) NOT NULL,
      count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (meter, month)
    )`);
  // What we already bought. Keyed by scope so all four Google call sites share one
  // definition, and swept at 30 days because that is as long as Google's terms allow
  // their content to be kept (lib/api-budget.js).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS api_cache (
      scope TEXT NOT NULL,
      key TEXT NOT NULL,
      value JSONB,
      fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (scope, key)
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_api_cache_fetched ON api_cache(fetched_at)`);

  log('Migration 25: a verified stop remembers which OSM element it is...');
  // Photon already names the element it matched when a place is verified (lib/places.js);
  // until now that was thrown away. Kept, it is the free key to everything else OSM holds
  // about the place — opening_hours above all, which is the one thing a plan can get
  // wrong in a way the traveller only discovers at the door (lib/opening-hours.js).
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS osm_type TEXT`);
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS osm_id TEXT`);
  // a flight / train / bus / ferry leg's own details (lib/transit.js) — null on a stop
  await pool.query(`ALTER TABLE trip_items ADD COLUMN IF NOT EXISTS transit JSONB`);
  // a leg's ticket, kept for the trip's own people (routes/trip-files.js). Left out of the
  // escrow dump on purpose (lib/db-restore.js TABLE_ORDER): bytes, and each phone that
  // opened a ticket keeps its own copy
  await pool.query(`CREATE TABLE IF NOT EXISTS trip_files (
    id SERIAL PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    size INT NOT NULL,
    sha TEXT NOT NULL,
    data BYTEA NOT NULL,
    created_by INT,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (trip_id, sha)
  )`);

  log('Migration 26: every Google call leaves a daily record of what became of it...');
  // api_usage is the gate — one atomic count per SKU per month. This is the record beside
  // it: per SKU per Pacific day, how many calls Google served (billed), rejected (given
  // back), never answered (kept counted), how many we refused before sending, and how many
  // the cache answered instead. The admin page (/admin/google) is built from it, and so is
  // any question of the form "why did the photos stop on the 12th" (lib/api-budget.js).
  await pool.query(`
    CREATE TABLE IF NOT EXISTS api_usage_daily (
      meter TEXT NOT NULL,
      day DATE NOT NULL,
      ok INT NOT NULL DEFAULT 0,
      rejected INT NOT NULL DEFAULT 0,
      timeouts INT NOT NULL DEFAULT 0,
      refused INT NOT NULL DEFAULT 0,
      cache_hits INT NOT NULL DEFAULT 0,
      last_error TEXT,
      last_error_at TIMESTAMPTZ,
      PRIMARY KEY (meter, day)
    )`);

  log('Migration 27: a push subscription that points at a developer machine is not a mailbox...');
  // localhost, a LAN address, a .local name — these reach push_subscriptions when a local
  // build is pointed at the shared database, which is what the README tells a new developer
  // to do (there is no local Postgres). Nothing outside that machine can deliver to them,
  // and the send fails with a network error rather than the 404/410 that prunes a dead row
  // (lib/push.js), so they never leave on their own and are dialled again on every fan-out.
  // routes/push.js refuses new ones; this sweeps what is already there. It stays in the
  // migration list rather than running once because this database is replaced monthly and
  // rebuilt from an escrow dump (lib/db-restore.js) that may predate the rule — and the
  // free instance boots often enough that "every boot" is close to continuous.
  const { rows: subs } = await pool.query('SELECT id, endpoint FROM push_subscriptions');
  const localSubs = subs.filter((s) => isLocalUrl(s.endpoint));
  if (localSubs.length) {
    await pool.query('DELETE FROM push_subscriptions WHERE id = ANY($1)', [localSubs.map((s) => s.id)]);
    log(`  + dropped ${localSubs.length} push subscription(s) pointing at a local host: ${
      localSubs.map((s) => s.endpoint.slice(0, 60)).join(', ')}`);
  }

  log('Migration 28: a visitor can plan before opening an account...');
  // The sign-up wall used to stand at "create a trip": in the month before this, thirteen
  // people finished the wizard, eight met the wall, one got past it. A guest is now a
  // users row with no email and no password (lib/guest.js); the account comes when the
  // trip is saved and shared, and the guest's trips come with it. The column has to
  // allow NULL for that — UNIQUE still holds for every real address.
  await pool.query(`ALTER TABLE users ALTER COLUMN email DROP NOT NULL`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN NOT NULL DEFAULT false`);

  log('Migration 29: the trip has a checklist...');
  // One row per trip says where its generated list stands; the items are rows of their
  // own so every participant ticks the same shared item and keeps their own tick on a
  // personal one (trip_checklist_ticks). A personal item with an owner_id is private to
  // its author; without one it is the AI's template, shown to everyone with their own box.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_checklists (
      trip_id INT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'empty',
      top_status TEXT NOT NULL DEFAULT 'empty',
      context TEXT,
      generated_at TIMESTAMPTZ,
      requested_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_checklist_items (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      key TEXT,
      section TEXT NOT NULL,
      title TEXT NOT NULL,
      note TEXT,
      why TEXT,
      scope TEXT NOT NULL DEFAULT 'shared',
      owner_id INT REFERENCES users(id) ON DELETE CASCADE,
      tags JSONB NOT NULL DEFAULT '[]',
      priority INT NOT NULL DEFAULT 0,
      due_days INT,
      assignee_id INT REFERENCES users(id) ON DELETE SET NULL,
      link TEXT,
      search TEXT,
      source TEXT NOT NULL DEFAULT 'user',
      sort_order INT NOT NULL DEFAULT 0,
      done BOOLEAN NOT NULL DEFAULT false,
      done_by INT REFERENCES users(id) ON DELETE SET NULL,
      done_at TIMESTAMPTZ,
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_checklist_items_trip ON trip_checklist_items(trip_id)`);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_checklist_ticks (
      item_id INT NOT NULL REFERENCES trip_checklist_items(id) ON DELETE CASCADE,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      done_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (item_id, user_id)
    )
  `);

  log('Migration 30: the AI may read the traveller\'s own Google services, one switch each...');
  // One row per user and provider (lib/connectors.js): which services are on, the scopes
  // Google actually granted, and the tokens — encrypted at rest, since a refresh token is
  // a standing key to someone's mail. Dropping the row is the whole disconnect.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_connectors (
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      services JSONB NOT NULL DEFAULT '[]',
      scopes TEXT NOT NULL DEFAULT '',
      access_token_enc TEXT,
      refresh_token_enc TEXT,
      expires_at TIMESTAMPTZ,
      account_email TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, provider)
    )
  `);

  log('Migration 31: the trip has moments — a bus, a flight, a check-in — each with a push before it...');
  // One row per timed thing a traveller must not miss (lib/moments.js): when it happens
  // (an instant, and the local clock it was written in), how long before it the phone
  // should buzz, the booking details worth having on the screen at the door, and WHICH
  // DOCUMENTS to open then — by name, because the documents themselves never leave the
  // device (public/js/trip-docs.js) and are matched there, in IndexedDB, when the push is
  // tapped. A moment born from a hotel confirmation also points at the trip_hotels row it
  // created; one born from a ticket at the trip_items stop. notified_at is the claim:
  // UPDATE … WHERE notified_at IS NULL is what keeps overlapping ticks from double-pinging.
  // status: 'active' counts down; 'proposed' is what a Gmail scan found and nobody has
  // approved yet — shown in the app, never pushed about on its own.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_moments (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'other',
      title TEXT NOT NULL,
      starts_at TIMESTAMPTZ NOT NULL,
      local_time TEXT,
      tz TEXT,
      lead_minutes INT NOT NULL DEFAULT 60,
      details JSONB NOT NULL DEFAULT '{}',
      docs JSONB NOT NULL DEFAULT '[]',
      source JSONB NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'active',
      hotel_id INT REFERENCES trip_hotels(id) ON DELETE SET NULL,
      item_id INT REFERENCES trip_items(id) ON DELETE SET NULL,
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      notified_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_moments_trip ON trip_moments(trip_id, starts_at)`);
  // the due query: active, not yet sent, inside its lead window — this is the whole scan
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_moments_due ON trip_moments(starts_at) WHERE notified_at IS NULL AND status = 'active'`);

  log('Migration 32: weather watch — a traveller asks to be warned about extreme weather at one stop...');
  // One row per (traveller, stop) that asked (lib/weather-watch.js). checked_on is the
  // daily claim: the check runs once per watch per Jerusalem day however many ticks
  // arrive. alerted holds the hazard kinds already pushed about, so a heatwave that
  // stays in the forecast for three days is one push, and a storm joining it is a second.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS weather_watches (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id INT NOT NULL REFERENCES trip_items(id) ON DELETE CASCADE,
      checked_on DATE,
      alerted TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (user_id, item_id)
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_weather_watches_item ON weather_watches(item_id)`);

  log('Migration 33: a stay remembers its photo and the provider\'s id...');
  // a hotel saved from the suggestions shows its own picture on the hotels page, and
  // its details sheet opens from the stay. Both null for anything typed by hand.
  await pool.query(`ALTER TABLE trip_hotels ADD COLUMN IF NOT EXISTS photo TEXT`);
  await pool.query(`ALTER TABLE trip_hotels ADD COLUMN IF NOT EXISTS ref TEXT`);

  log('Migration 34: a day keeps pictures — as Drive file ids, never as pictures...');
  // routes/day-photos.js: the traveller picks pictures from their own Google Drive for a
  // day of the trip. Drive stays the only copy and the source of truth — this row is a
  // pointer (which file, whose Drive, which day), read through the owner's connector each
  // time it is shown. A file gone from Drive takes its row with it the next time it is
  // looked at; a Drive switched off hides its pictures and keeps the pointers.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_day_photos (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      day_number INT NOT NULL,
      owner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      file_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (trip_id, day_number, file_id)
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_day_photos_trip ON trip_day_photos(trip_id, day_number)`);

  log('Migration 35: expenses work like Splitwise — a payment between two people, and who shares each expense...');
  // the money page is "who owes whom": an expense is an amount, who paid it and who it is
  // split between (split_among, a JSON list of names — null on old rows means everyone on
  // the trip). A row with paid_to is not an expense but a settle-up: paid_by handed paid_to
  // the amount. The old per-expense settle marks (trip_expense_settlements) still count.
  await pool.query(`ALTER TABLE trip_expenses ADD COLUMN IF NOT EXISTS paid_to TEXT`);
  await pool.query(`ALTER TABLE trip_expenses ADD COLUMN IF NOT EXISTS split_among JSONB`);

  log('Migration 36: an expense remembers the currency it was paid in...');
  // the money page counts everything in the trip's budget currency (amount); an expense
  // typed in baht or soles keeps what was actually paid beside it, converted once at the
  // day's rate when it was saved (lib/fx.js). Old rows and same-currency rows leave both null.
  await pool.query(`ALTER TABLE trip_expenses ADD COLUMN IF NOT EXISTS orig_amount NUMERIC(14,2)`);
  await pool.query(`ALTER TABLE trip_expenses ADD COLUMN IF NOT EXISTS orig_currency TEXT`);

  log('Migration 37: a day can carry a name its travellers gave it...');
  // { "3": "פרוורי רומא" }. Every day already reads with a short name worked out from its
  // own stops (public/js/trip-calendar.js dayName), so it follows a stop moved to another
  // day; this holds only the names somebody typed over it, and those always win.
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS day_titles JSONB`);
  // { "3": { "t": "פרוורי רומא", "a": 812 } }: the short name the model gave each day
  // (lib/day-names.js), with the stop it hangs on. A name whose stop has left the day is
  // stale: the page reads the day's own stops instead until it is named again.
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS day_names JSONB`);

  log('Migration 38: rate limits that outlive one instance...');
  // lib/rate-limit.js: on serverless every instance counted from zero, so a login guesser
  // or a share-code walker got a fresh allowance per instance and per cold start. The
  // limits that guard against guessing keep their counts here, one row per bucket, key
  // (an IP) and aligned window; rows older than a day are swept by the limiter itself.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS rate_hits (
      bucket TEXT NOT NULL,
      key TEXT NOT NULL,
      window_start TIMESTAMPTZ NOT NULL,
      count INT NOT NULL DEFAULT 0,
      PRIMARY KEY (bucket, key, window_start)
    )`);

  log('Migration 39: a reminder knows how many devices it reached...');
  // null until it is sent; 0 means its hour came and no device could be reached, which the
  // list says instead of a bell that claims it was (public/js/trip-moments.js)
  await pool.query(`ALTER TABLE trip_moments ADD COLUMN IF NOT EXISTS reached INT`);

  log('Migration 40: permission for the AI, leaving for good, and the gallery\'s report button...');
  // lib/ai-consent.js: true = said yes, false = took it back, null = never asked
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ai_ok BOOLEAN`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ai_ok_at TIMESTAMPTZ`);
  // lib/delete-account.js: the bare numbers of accounts their owners deleted, nothing about
  // the person, kept until the analytics tool has been told to forget them as well
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gone_users (
      user_id INT PRIMARY KEY,
      gone_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      analytics_at TIMESTAMPTZ
    )`);
  // routes/reports.js: what readers of the gallery said is wrong with a trip, and the two
  // switches the answer needs: this trip stays out of the gallery, this person's trips do
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trip_reports (
      id SERIAL PRIMARY KEY,
      trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      handled_at TIMESTAMPTZ
    )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_trip_reports_open ON trip_reports (trip_id) WHERE handled_at IS NULL`);
  await pool.query(`ALTER TABLE trips ADD COLUMN IF NOT EXISTS gallery_off BOOLEAN NOT NULL DEFAULT false`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS gallery_off BOOLEAN NOT NULL DEFAULT false`);

  log('Migration 41: Sign in with Apple...');
  // lib/apple.js. The refresh token is kept sealed for one use: giving the access back when
  // the account is deleted; apple_client is the id (site or app) it was given to
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_sub TEXT`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_refresh_enc TEXT`);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_client TEXT`);
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_users_apple_sub ON users (apple_sub) WHERE apple_sub IS NOT NULL`);

  log('Migration 42: a code from the app that signs in on the site...');
  // routes/auth.js /api/auth/code. Only the code's hash is kept, for ten minutes and one use
  await pool.query(`CREATE TABLE IF NOT EXISTS sign_in_codes (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL
  )`);

  log('Migration 43: what people write to us from the app...');
  // routes/reports.js /api/support. Goes with the account it came from
  await pool.query(`CREATE TABLE IF NOT EXISTS support_messages (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    email TEXT,
    trip_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    handled_at TIMESTAMPTZ
  )`);

  log('Migration 44: a way back for a forgotten password...');
  // lib/password-reset.js. Only the link's hash is kept, for half an hour and one use
  await pool.query(`CREATE TABLE IF NOT EXISTS password_resets (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL
  )`);
  // sign-ins from before this moment are over (lib/auth.js endedSessions)
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS sessions_from TIMESTAMPTZ`);

  log('Migration 45: letters that leave from the writer\'s own mailbox...');
  // lib/outbox.js. A letter without the id of the message that approved it is refused here
  await pool.query(`CREATE TABLE IF NOT EXISTS mail_outbox (
    id SERIAL PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'letter' CHECK (kind IN ('letter', 'test')),
    to_email TEXT NOT NULL CHECK (to_email ~ '^[^[:space:],;<>"]+@[^[:space:],;<>"@]+[.][^[:space:],;<>"@]+$'),
    subject TEXT NOT NULL CHECK (subject <> '' AND length(subject) <= 200 AND subject !~ '[[:cntrl:]]'),
    body TEXT NOT NULL CHECK (body <> '' AND length(body) <= 6000),
    approved_by TEXT NOT NULL CHECK (approved_by ~ '^cmsg_[A-Za-z0-9]{20,}$'),
    approved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    not_before TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'sending', 'sent', 'failed', 'cancelled')),
    claimed_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    error TEXT
  )`);
  // one letter to one address, ever; a cancelled or refused one never arrived
  await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS idx_mail_outbox_once ON mail_outbox (lower(to_email))
    WHERE kind = 'letter' AND status IN ('approved', 'sending', 'sent')`);
  await pool.query(`CREATE TABLE IF NOT EXISTS mail_sender (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    mailbox TEXT NOT NULL,
    from_name TEXT,
    paused BOOLEAN NOT NULL DEFAULT false,
    daily_cap INTEGER NOT NULL DEFAULT 5 CHECK (daily_cap BETWEEN 0 AND 10),
    code_hash TEXT,
    code_until TIMESTAMPTZ,
    key_hash TEXT,
    paired_at TIMESTAMPTZ,
    last_seen TIMESTAMPTZ
  )`);

  log('Migration 46: what each day of the map-pin sweep came to...');
  // lib/pin-sweep.js. One row per day in Israel, kept: the platform's log lives an hour
  await pool.query(`CREATE TABLE IF NOT EXISTS pin_sweep_daily (
    day DATE PRIMARY KEY,
    rounds INT NOT NULL DEFAULT 0,
    tried INT NOT NULL DEFAULT 0,
    pinned INT NOT NULL DEFAULT 0,
    google_tried INT NOT NULL DEFAULT 0,
    google_pinned INT NOT NULL DEFAULT 0,
    no_answer INT NOT NULL DEFAULT 0,
    waiting INT,
    unscanned INT,
    last_error TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

  log('Migration 47: the link a maker sends themselves...');
  // lib/own-link.js. The key itself is in the message they sent, never here
  await pool.query(`CREATE TABLE IF NOT EXISTS trip_own_keys (
    key_hash TEXT PRIMARY KEY,
    trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS idx_own_keys_trip ON trip_own_keys(trip_id)');
  // the maker's other devices: they edit the trip as its maker does, and are nobody else on it
  await pool.query(`CREATE TABLE IF NOT EXISTS trip_own_devices (
    trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (trip_id, user_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS idx_own_devices_user ON trip_own_devices(user_id)');

  log('Done.');
}

async function promoteAdmins(pool, adminEmails, log) {
  const { rows } = await pool.query(
    `UPDATE users SET is_admin = true WHERE email = ANY($1) AND is_admin = false RETURNING email`,
    [adminEmails]
  );
  rows.forEach((r) => log(`  + ${r.email} promoted to admin`));
  const missing = adminEmails.filter((e) => !rows.some((r) => r.email === e));
  const { rows: already } = await pool.query(
    `SELECT email FROM users WHERE email = ANY($1) AND is_admin = true`, [adminEmails]
  );
  missing.filter((e) => !already.some((a) => a.email === e))
    .forEach((e) => log(`  ! no account found for ${e} — it will need promoting after signup`));
}

module.exports = { migrate };

if (require.main === module) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString: url,
    ssl: url && url.includes('render.com')
      ? { rejectUnauthorized: false }
      : (process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false),
  });
  migrate(pool).then(() => pool.end()).catch((err) => { console.error(err); process.exit(1); });
}
