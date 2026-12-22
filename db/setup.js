// Database setup: schema + seed of curated public trips. Idempotent — the schema is
// all IF NOT EXISTS and the seed only runs into a database with no public trips.
// Usage: DATABASE_URL=postgres://... node db/setup.js
// The server also runs setup(pool) on boot (lib/db-bootstrap.js), so a fresh database
// — the free-tier one expired and was replaced — needs no manual step to come alive.
require('../lib/env');

const SCHEMA = `
-- email is nullable: a guest (is_guest) is a row with no email and no password, minted
-- for a visitor who starts planning before opening an account (lib/guest.js). Signing up
-- fills the same row in; logging in to an existing account folds the guest's trips into
-- it. Migration 28 relaxes the column on databases that predate guests.
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  is_admin BOOLEAN NOT NULL DEFAULT false,
  is_guest BOOLEAN NOT NULL DEFAULT false,
  referral_code TEXT UNIQUE,
  referred_by INT REFERENCES users(id) ON DELETE SET NULL,
  referral_bonus BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trips (
  id SERIAL PRIMARY KEY,
  owner_id INT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  country TEXT,
  description TEXT,
  cover_image TEXT,
  start_date DATE,
  end_date DATE,
  days INT DEFAULT 1,
  share_code CHAR(6) UNIQUE NOT NULL,
  is_public BOOLEAN DEFAULT false,
  is_draft BOOLEAN NOT NULL DEFAULT false,
  emoji TEXT,
  destinations JSONB NOT NULL DEFAULT '[]',
  invite_token TEXT,
  likes INT NOT NULL DEFAULT 0,
  plan_state JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- the AI's daily meters (builds, edits, recs questions, planning turns): one row per
-- user, meter and day — lib/quota.js reads and bumps it, so a restart forgets nothing
CREATE TABLE IF NOT EXISTS ai_usage (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  meter TEXT NOT NULL,
  day DATE NOT NULL,
  count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, meter, day)
);

-- the planning chat of a draft: one row per turn, the AI's turn carrying its cards,
-- proposed or applied stop changes and reply chips in payload
CREATE TABLE IF NOT EXISTS trip_plan_messages (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  role TEXT NOT NULL,
  text TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- a participant can edit the trip; the owner is a participant implicitly
-- the AI's picks for a day that has no stops yet (המלצות ליום פנוי): one row per free
-- day, shown in the itinerary in place of the empty-day note and regenerated whenever
-- the AI chats change the trip. routes/day-recs.js owns it.
CREATE TABLE IF NOT EXISTS trip_day_recs (
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  day_number INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  cards JSONB NOT NULL DEFAULT '[]',
  seen JSONB NOT NULL DEFAULT '[]',
  token TEXT,
  context TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (trip_id, day_number)
);

-- the day→area split those picks are asked for in — one call per area, earliest day
-- first — when neither the planning chat nor the itinerary already provides one.
-- Cached per itinerary: the signature is what it was computed from, so any change to
-- the trip asks the model for the split again. Never binding, never shown.
CREATE TABLE IF NOT EXISTS trip_rec_areas (
  trip_id INT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
  signature TEXT NOT NULL DEFAULT '',
  areas JSONB NOT NULL DEFAULT '[]',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trip_participants (
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (trip_id, user_id)
);

CREATE TABLE IF NOT EXISTS trip_items (
  id SERIAL PRIMARY KEY,
  trip_id INT REFERENCES trips(id) ON DELETE CASCADE,
  day_number INT NOT NULL DEFAULT 1,
  time_label TEXT,
  title TEXT NOT NULL,
  note TEXT,
  place_query TEXT,
  category TEXT,
  area TEXT,
  lat DOUBLE PRECISION,
  lon DOUBLE PRECISION,
  google_place_id TEXT,
  -- the OSM element the geocoder matched, kept from verification: the keyless way back
  -- to the place's own tags, opening_hours included (lib/opening-hours.js)
  osm_type TEXT,
  osm_id TEXT,
  cost NUMERIC(10,2),
  cost_paid BOOLEAN NOT NULL DEFAULT false,
  -- a flight / train / bus / ferry leg's own details (lib/transit.js) — null on a stop
  transit JSONB,
  sort_order INT DEFAULT 0
);

-- a leg's ticket, for the trip's own people (routes/trip-files.js)
CREATE TABLE IF NOT EXISTS trip_files (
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
);

-- one shared budget per trip; NULL total = "sum only" mode (no cap, no alerts)
CREATE TABLE IF NOT EXISTS trip_budgets (
  trip_id INT PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
  total NUMERIC(12,2),
  currency CHAR(3) NOT NULL DEFAULT 'ILS',
  travelers INT NOT NULL DEFAULT 2,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- night N = sleeping between day N and day N+1 (nights 1..days-1)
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
);

-- experimental group mode: one thumbs-up/down per participant per stop
CREATE TABLE IF NOT EXISTS trip_stop_votes (
  item_id INT NOT NULL REFERENCES trip_items(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote SMALLINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (item_id, user_id)
);

-- actual spending log (quick-add) — planned estimates live on trip_items.cost
CREATE TABLE IF NOT EXISTS trip_expenses (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  category TEXT NOT NULL DEFAULT 'אחר',
  day_number INT,
  paid_by TEXT,
  item_id INT REFERENCES trip_items(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- who already paid their equal share back for a shared expense (settle "שולם")
CREATE TABLE IF NOT EXISTS trip_expense_settlements (
  id SERIAL PRIMARY KEY,
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  expense_id INT NOT NULL REFERENCES trip_expenses(id) ON DELETE CASCADE,
  debtor_key TEXT NOT NULL,
  debtor_name TEXT NOT NULL,
  settled_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (expense_id, debtor_key)
);

-- one row per reminder push actually claimed (trip × kind × Jerusalem date) —
-- lib/reminders.js inserts here with ON CONFLICT DO NOTHING before sending,
-- which is what makes its timer ticks idempotent across restarts
CREATE TABLE IF NOT EXISTS push_log (
  trip_id INT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  sent_on DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (trip_id, kind, sent_on)
);

-- the timed things a traveller must not miss — a bus, a flight, a check-in — each with a
-- push before it that opens the right documents (lib/moments.js, lib/reminders.js).
-- The documents stay on the device; the row carries their names. Migration 31 adds the
-- indexes, beside the ALTER-free table they index (see the note under the indexes).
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
  reached INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trips_share_code ON trips(share_code);
CREATE INDEX IF NOT EXISTS idx_trips_public ON trips(is_public);
CREATE INDEX IF NOT EXISTS idx_trips_owner ON trips(owner_id);
CREATE INDEX IF NOT EXISTS idx_items_trip ON trip_items(trip_id);
CREATE INDEX IF NOT EXISTS idx_hotels_trip ON trip_hotels(trip_id);
CREATE INDEX IF NOT EXISTS idx_expenses_trip ON trip_expenses(trip_id);
CREATE INDEX IF NOT EXISTS idx_expense_settlements_trip ON trip_expense_settlements(trip_id);

-- one-shot system banners: users see the latest published row once per device
CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  published_at TIMESTAMPTZ,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_announcements_published ON announcements(published_at DESC NULLS LAST);

-- what the paid third-party APIs have cost us this month, per SKU. In the database and
-- not in the process for the same reason ai_usage is: the free instance restarts on
-- every deploy, and a ceiling that counts back from zero each time is not a ceiling.
CREATE TABLE IF NOT EXISTS api_usage (
  meter TEXT NOT NULL,
  month CHAR(7) NOT NULL,
  count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (meter, month)
);

-- what they already bought, so a deploy does not buy it again. Swept at 30 days, which
-- is as long as Google's terms allow their content to be kept (lib/api-budget.js).
CREATE TABLE IF NOT EXISTS api_cache (
  scope TEXT NOT NULL,
  key TEXT NOT NULL,
  value JSONB,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key)
);
CREATE INDEX IF NOT EXISTS idx_api_cache_fetched ON api_cache(fetched_at);
`;
/* Every index here may only name columns that already exist on a database this
   schema has met before. On an existing database CREATE TABLE IF NOT EXISTS is a
   no-op — it does NOT add a column that was appended to the block above — so a
   column introduced with a feature exists here only for a brand-new database, and
   the ALTER in db/migrate.js is what gives it to every other one.

   An index over such a column therefore cannot live in this string. It throws
   42703 on every existing database, and this string is the FIRST thing
   lib/db-bootstrap runs — so the migration that would have added the column never
   runs, and the next boot fails in exactly the same place. On 2026-09-08 that loop
   took the live site down: idx_expenses_item was added here alongside
   trip_expenses.item_id, bootstrap never got past it, and every trip answered 500
   from a SELECT naming a column the database did not have.
   The index is created in migration 19 instead, next to the ALTER that adds the
   column it indexes. */

const U = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

const TRIPS = [
  {
    title: 'קסם הקיקלדים', destination: 'סנטוריני', country: 'יוון', emoji: '🏛️',
    share_code: '284917', days: 4,
    cover_image: U('photo-1613395877344-13d4a8e0d49e'),
    description: 'ארבעה ימים של בתים לבנים, כיפות כחולות ושקיעות שאין כמותן באיה. טיול רגוע עם הרבה ים, יין מקומי וכפרים תלויים על צוק.',
    items: [
      { day: 1, time: '10:00', title: 'נחיתה והתמקמות בפירה', note: 'צ׳ק-אין במלון עם נוף לקלדרה', place: 'Fira Santorini', cat: 'לינה' },
      { day: 1, time: '13:00', title: 'ארוחת צהריים יוונית', note: 'סלט יווני, סובלאקי וצלחת מזטים', place: 'Fira restaurants', cat: 'אוכל' },
      { day: 1, time: '18:30', title: 'שקיעה ראשונה מהקלדרה', note: 'להגיע חצי שעה לפני השקיעה לתפוס מקום', place: 'Caldera view Fira', cat: 'נוף' },
      { day: 2, time: '09:00', title: 'הליכה מפירה לאיה', note: 'מסלול של כ-3 שעות לאורך הצוק — נעלי הליכה!', place: 'Fira to Oia hike', cat: 'טבע' },
      { day: 2, time: '17:00', title: 'שיטוט באיה', note: 'הסמטאות, הכיפות הכחולות והגלריות', place: 'Oia Santorini', cat: 'עיר' },
      { day: 3, time: '10:00', title: 'חוף אדום', note: 'חוף געשי מרשים — כדאי להגיע מוקדם', place: 'Red Beach Santorini', cat: 'ים' },
      { day: 3, time: '15:00', title: 'טעימות יין ביקב סנטו', note: 'יין אסירטיקו עם נוף לשקיעה', place: 'Santo Wines Santorini', cat: 'אוכל' },
      { day: 4, time: '09:00', title: 'שייט בקלדרה', note: 'שייט למעיינות החמים והאי הגעשי', place: 'Santorini volcano tour', cat: 'ים' },
    ],
  },
  {
    title: 'רומא בארבעה ימים', destination: 'רומא', country: 'איטליה', emoji: '🍕',
    share_code: '731502', days: 4,
    cover_image: U('photo-1552832230-c0197dd311b5'),
    description: 'העיר הנצחית: קולוסיאום, ותיקן, פסטה קאצ׳ו אה פפה וג׳לטו בכל פינה. מסלול הליכה נוח שמכסה את כל הקלאסיקות בלי להתרוצץ.',
    items: [
      { day: 1, time: '09:00', title: 'הקולוסיאום', note: 'להזמין כרטיסים מראש באתר הרשמי', place: 'Colosseum Rome', cat: 'היסטוריה' },
      { day: 1, time: '12:00', title: 'הפורום הרומאי והפלטין', note: 'כלול באותו כרטיס של הקולוסיאום', place: 'Roman Forum', cat: 'היסטוריה' },
      { day: 1, time: '19:00', title: 'ערב בטרסטוורה', note: 'השכונה הכי שווה לארוחת ערב', place: 'Trastevere Rome', cat: 'אוכל' },
      { day: 2, time: '08:30', title: 'מוזיאוני הותיקן והקפלה הסיסטינית', note: 'להגיע מוקדם! הזמנה מראש חובה', place: 'Vatican Museums', cat: 'אמנות' },
      { day: 2, time: '14:00', title: 'בזיליקת פטרוס הקדוש', note: 'עלייה לכיפה — 551 מדרגות ונוף מטורף', place: 'St Peters Basilica', cat: 'היסטוריה' },
      { day: 3, time: '10:00', title: 'מזרקת טרווי והפנתאון', note: 'לזרוק מטבע ולהיכנס לפנתאון (חינם)', place: 'Trevi Fountain', cat: 'עיר' },
      { day: 3, time: '13:00', title: 'פסטה בקמפו דה פיורי', note: 'קאצ׳ו אה פפה או קרבונרה אמיתית', place: 'Campo de Fiori Rome', cat: 'אוכל' },
      { day: 4, time: '10:00', title: 'וילה בורגזה', note: 'שכירת סירה באגם וגלריית בורגזה', place: 'Villa Borghese Rome', cat: 'טבע' },
    ],
  },
  {
    title: 'טוקיו בין ניאון למקדשים', destination: 'טוקיו', country: 'יפן', emoji: '🗼',
    share_code: '590346', days: 5,
    cover_image: U('photo-1540959733332-eab4deabeeaf'),
    description: 'חמישה ימים בעיר שלא מפסיקה להפתיע: מקדשים שקטים, מעברי חצייה מטורפים, ראמן בצ׳ופסטיקס וקניות בשיבויה. ',
    items: [
      { day: 1, time: '10:00', title: 'מקדש סנסוג׳י באסקוסה', note: 'המקדש העתיק בטוקיו + רחוב נקמיסה לקניות', place: 'Sensoji Temple Tokyo', cat: 'תרבות' },
      { day: 1, time: '18:00', title: 'מגדל טוקיו סקייטרי', note: 'נוף לילה על כל העיר', place: 'Tokyo Skytree', cat: 'נוף' },
      { day: 2, time: '09:00', title: 'שוק הדגים טסוקיג׳י', note: 'ארוחת בוקר של סושי טרי', place: 'Tsukiji Market Tokyo', cat: 'אוכל' },
      { day: 2, time: '14:00', title: 'שיבויה קרוסינג והאצ׳יקו', note: 'מעבר החצייה המפורסם בעולם', place: 'Shibuya Crossing', cat: 'עיר' },
      { day: 3, time: '10:00', title: 'הרג׳וקו ורחוב טקשיטה', note: 'אופנה, קרפים וחנויות מוזרות', place: 'Takeshita Street Harajuku', cat: 'קניות' },
      { day: 3, time: '13:00', title: 'מקדש מייג׳י', note: 'יער שקט באמצע העיר', place: 'Meiji Shrine Tokyo', cat: 'תרבות' },
      { day: 4, time: '09:00', title: 'יום טיול להאקונה', note: 'אונסן, רכבל ונוף להר פוג׳י', place: 'Hakone Japan', cat: 'טבע' },
      { day: 5, time: '11:00', title: 'אקיהברה', note: 'גיימינג, אנימה ואלקטרוניקה', place: 'Akihabara Tokyo', cat: 'קניות' },
    ],
  },
  {
    title: 'ליסבון והחוף הפורטוגלי', destination: 'ליסבון', country: 'פורטוגל', emoji: '🚋',
    share_code: '417829', days: 4,
    cover_image: U('photo-1585208798174-6cedd86e019a'),
    description: 'חשמליות צהובות, אריחי אזולז׳ו, פסטל דה נאטה חם מהתנור ויום קסום בסינטרה. הטיול המושלם לסופ״ש ארוך.',
    items: [
      { day: 1, time: '10:00', title: 'שכונת אלפמה', note: 'ללכת לאיבוד בסמטאות ולעלות על חשמלית 28', place: 'Alfama Lisbon', cat: 'עיר' },
      { day: 1, time: '17:00', title: 'נקודת תצפית סאו ז׳ורז׳ה', note: 'הטירה עם הנוף הכי יפה בעיר', place: 'Sao Jorge Castle', cat: 'נוף' },
      { day: 2, time: '09:30', title: 'בלם: מגדל ומנזר', note: 'פסטל דה נאטה המקורי ב-Pasteis de Belem', place: 'Belem Tower Lisbon', cat: 'היסטוריה' },
      { day: 2, time: '15:00', title: 'שקיעה בברייו אלטו', note: 'ברים, פאדו ואווירה', place: 'Bairro Alto Lisbon', cat: 'חיי לילה' },
      { day: 3, time: '09:00', title: 'יום שלם בסינטרה', note: 'ארמון פנה הצבעוני וקינטה דה רגליירה', place: 'Pena Palace Sintra', cat: 'טבע' },
      { day: 3, time: '17:00', title: 'קאבו דה רוקה', note: 'הנקודה המערבית ביותר של אירופה', place: 'Cabo da Roca', cat: 'נוף' },
      { day: 4, time: '10:00', title: 'שוק טיים אאוט', note: 'כל האוכל הפורטוגלי במקום אחד', place: 'Time Out Market Lisbon', cat: 'אוכל' },
    ],
  },
  {
    title: 'איי תאילנד: קופנגן וקוסמוי', destination: 'קו פנגן', country: 'תאילנד', emoji: '🥥',
    share_code: '863054', days: 7,
    cover_image: U('photo-1552465011-b4e21bf6e79a'),
    description: 'שבוע של חופים לבנים, קוקוסים, מסאז׳ תאילנדי ופאד תאי על החוף. השילוב המנצח של שקט ומסיבות — בקצב שלכם.',
    items: [
      { day: 1, time: '12:00', title: 'הגעה לקוסמוי', note: 'מעבורת או טיסה פנימית מבנגקוק', place: 'Koh Samui', cat: 'לינה' },
      { day: 2, time: '10:00', title: 'חוף צ׳אוונג', note: 'החוף המרכזי — ג׳ט סקי ושמש', place: 'Chaweng Beach', cat: 'ים' },
      { day: 3, time: '09:00', title: 'מעבורת לקופנגן', note: 'כ-30 דקות שיט', place: 'Koh Phangan', cat: 'נסיעה' },
      { day: 3, time: '16:00', title: 'שקיעה בזן ביץ׳', note: 'החוף הכי רגוע באי', place: 'Zen Beach Koh Phangan', cat: 'ים' },
      { day: 4, time: '10:00', title: 'מפל פאנג', note: 'טרק קצר ובריכה טבעית', place: 'Phaeng Waterfall', cat: 'טבע' },
      { day: 5, time: '11:00', title: 'בוטל ביץ׳', note: 'מגיעים בסירה או בטרק — גן עדן קטן', place: 'Bottle Beach Koh Phangan', cat: 'ים' },
      { day: 6, time: '18:00', title: 'שוק לילה בתונגסלה', note: 'אוכל רחוב תאילנדי אמיתי', place: 'Thongsala Night Market', cat: 'אוכל' },
      { day: 7, time: '20:00', title: 'מסיבת ירח מלא (אם יוצא)', note: 'האדרין ביץ׳ — לבדוק תאריכים מראש', place: 'Haad Rin Beach', cat: 'חיי לילה' },
    ],
  },
  {
    title: 'ניו יורק קלאסית', destination: 'ניו יורק', country: 'ארה"ב', emoji: '🗽',
    share_code: '925471', days: 5,
    cover_image: U('photo-1496442226666-8d4d0e62e6e9'),
    description: 'התפוח הגדול בחמישה ימים: סנטרל פארק, ברוקלין, מחזמר בברודווי ופיצה במשולשים ענקיים. עיר שלא ישנה — וגם אתם לא תרצו.',
    items: [
      { day: 1, time: '10:00', title: 'טיימס סקוור ומידטאון', note: 'להתחיל מהלב הפועם', place: 'Times Square NYC', cat: 'עיר' },
      { day: 1, time: '20:00', title: 'מחזמר בברודווי', note: 'כרטיסי הנחה בדוכן TKTS באותו יום', place: 'Broadway theater NYC', cat: 'תרבות' },
      { day: 2, time: '09:00', title: 'סנטרל פארק', note: 'השכרת אופניים או פיקניק על הדשא', place: 'Central Park NYC', cat: 'טבע' },
      { day: 2, time: '14:00', title: 'מוזיאון המט', note: 'אחד המוזיאונים הגדולים בעולם', place: 'Metropolitan Museum NYC', cat: 'אמנות' },
      { day: 3, time: '09:00', title: 'פסל החירות ואליס איילנד', note: 'מעבורת מבטרי פארק — להזמין מראש', place: 'Statue of Liberty', cat: 'היסטוריה' },
      { day: 3, time: '16:00', title: 'וול סטריט והשור', note: 'הרובע הפיננסי ואנדרטת ה-9/11', place: 'Wall Street NYC', cat: 'עיר' },
      { day: 4, time: '10:00', title: 'גשר ברוקלין ברגל', note: 'לחצות לדמבו ולצלם את קו הרקיע', place: 'Brooklyn Bridge', cat: 'נוף' },
      { day: 4, time: '13:00', title: 'פיצה בברוקלין', note: 'Juliana’s או Grimaldi’s — שווה את התור', place: 'Juliana’s Pizza Brooklyn', cat: 'אוכל' },
      { day: 5, time: '11:00', title: 'הביג ליין וצ׳לסי מרקט', note: 'פארק על פסי רכבת ישנים', place: 'High Line NYC', cat: 'עיר' },
    ],
  },
  {
    title: 'פריז של הרגעים הקטנים', destination: 'פריז', country: 'צרפת', emoji: '🥐',
    share_code: '308156', days: 4,
    cover_image: U('photo-1502602898657-3e91760cbb34'),
    description: 'קרואסון חמאתי בבוקר, שיטוט לאורך הסן, מונמארטר בשקיעה ומגדל אייפל שנוצץ בלילה. פריז כמו שצריך — לאט.',
    items: [
      { day: 1, time: '09:00', title: 'מגדל אייפל', note: 'לעלות ברגל לקומה השנייה — תור קצר יותר', place: 'Eiffel Tower', cat: 'נוף' },
      { day: 1, time: '13:00', title: 'פיקניק בשאן דה מארס', note: 'באגט, גבינות ויין מהשוק', place: 'Champ de Mars Paris', cat: 'אוכל' },
      { day: 2, time: '09:00', title: 'מוזיאון הלובר', note: 'להזמין כרטיס מראש ולבחור 3 אגפים בלבד', place: 'Louvre Museum', cat: 'אמנות' },
      { day: 2, time: '15:00', title: 'שיטוט במארה', note: 'פלאפל ברחוב רוזייה וחנויות וינטג׳', place: 'Le Marais Paris', cat: 'עיר' },
      { day: 3, time: '10:00', title: 'מונמארטר והסקרה קר', note: 'הרובע של האמנים — לעלות בפוניקולר', place: 'Sacre Coeur Montmartre', cat: 'תרבות' },
      { day: 3, time: '19:00', title: 'שייט על הסן בשקיעה', note: 'באטו מוש — שעה של קסם', place: 'Seine river cruise Paris', cat: 'נוף' },
      { day: 4, time: '10:00', title: 'גני לוקסמבורג', note: 'קפה וקרואסון על כיסא ירוק מול הבריכה', place: 'Luxembourg Gardens Paris', cat: 'טבע' },
    ],
  },
  {
    title: 'סופ״ש בצפון: גולן וגליל', destination: 'רמת הגולן', country: 'ישראל', emoji: '⛰️',
    share_code: '652093', days: 3,
    cover_image: U('photo-1544971587-b842c27f8e14'),
    description: 'שלושה ימים של מסלולי מים, יקבים, זיתים וג׳יפים. הטיול המושלם בלי לעלות על מטוס — צימר, מנגל ושקיעה על הכנרת.',
    items: [
      { day: 1, time: '09:00', title: 'נחל ג׳ילבון', note: 'מסלול מים עם מפל דבורה — כ-3 שעות', place: 'Gilabun stream Golan', cat: 'טבע' },
      { day: 1, time: '14:00', title: 'יקב ברקן או יקב גולן', note: 'סיור וטעימות בקצרין', place: 'Golan Heights Winery Katzrin', cat: 'אוכל' },
      { day: 1, time: '18:00', title: 'צ׳ק-אין בצימר', note: 'ג׳קוזי ומרפסת נוף — להזמין מראש', place: 'Merom Golan', cat: 'לינה' },
      { day: 2, time: '08:30', title: 'הר בנטל', note: 'תצפית על החרמון וסוריה + קפה אנן', place: 'Mount Bental', cat: 'נוף' },
      { day: 2, time: '11:00', title: 'עין זיוון וטעימות שוקולד', note: 'דה קרינה — סדנת שוקולד', place: 'Ein Zivan Golan', cat: 'אוכל' },
      { day: 2, time: '16:00', title: 'שקיעה על הכנרת', note: 'חוף גופרה או מצפה אופיר', place: 'Sea of Galilee viewpoint', cat: 'נוף' },
      { day: 3, time: '09:00', title: 'נחל יהודייה', note: 'מהמסלולים היפים בארץ — כולל בריכות', place: 'Yehudiya stream', cat: 'טבע' },
    ],
  },
];

async function setup(pool, log = console.log) {
  log('Creating schema...');
  await pool.query(SCHEMA);

  const { rows } = await pool.query('SELECT count(*)::int AS n FROM trips WHERE is_public = true');
  if (rows[0].n > 0) {
    log(`Seed skipped — ${rows[0].n} public trips already exist.`);
    return;
  }

  log('Seeding suggested trips...');
  for (const t of TRIPS) {
    const res = await pool.query(
      `INSERT INTO trips (title, destination, country, description, cover_image, days, share_code, is_public, emoji)
       VALUES ($1,$2,$3,$4,$5,$6,$7,true,$8) RETURNING id`,
      [t.title, t.destination, t.country, t.description, t.cover_image, t.days, t.share_code, t.emoji]
    );
    const tripId = res.rows[0].id;
    for (let i = 0; i < t.items.length; i++) {
      const it = t.items[i];
      await pool.query(
        `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [tripId, it.day, it.time, it.title, it.note, it.place, it.cat, i]
      );
    }
    log(`  + ${t.title} (${t.share_code})`);
  }
  log('Done.');
}

module.exports = { setup, SCHEMA };

if (require.main === module) {
  const { Pool } = require('pg');
  const url = process.env.DATABASE_URL;
  const pool = new Pool({
    connectionString: url,
    ssl: url && url.includes('render.com')
      ? { rejectUnauthorized: false }
      : (process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false),
  });
  setup(pool).then(() => pool.end()).catch((err) => { console.error(err); process.exit(1); });
}
