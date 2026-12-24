// The gallery is trips strangers published, so a reader has to be able to say "this does
// not belong here" and be rid of it, and we have to be able to take it down
// (App Store guideline 1.2: filter, report, block, and somebody who answers).
//
//   report    one tap on a reason, no account needed; the admins' phones hear about it
//   hide      on the reader's own device: that person's trips stop showing in the gallery
//             (public/js/common.js hiddenPeople)
//   take down /admin → דיווחים: the trip leaves the gallery and cannot be put back
//             (trips.gallery_off), or everything that person published does (users.gallery_off)
//   filter    read before a trip enters the gallery (galleryRefusal, called by routes/trips.js) and
//             again after every change to one that is in it (galleryGuard): a word list always
//             (lib/gallery-words.js), the AI's moderation on top for whoever lets the AI in
const express = require('express');
const { pool } = require('../lib/db');
const { authRequired, authOptional, adminRequired } = require('../lib/auth');
const { rateLimiter } = require('../lib/rate-limit');
const push = require('../lib/push');
const { badIn } = require('../lib/gallery-words');

const router = express.Router();

const REASONS = {
  offensive: 'תוכן פוגעני',
  private: 'פרטים אישיים של מישהו',
  spam: 'פרסומת או ספאם',
  copyright: 'תוכן שהועתק',
  other: 'משהו אחר',
};
const reportLimit = rateLimiter({ windowMs: 60 * 60 * 1000, max: 12, durable: 'trip-report', error: 'קיבלנו כבר כמה דיווחים מכאן. נבדוק אותם' });

router.post('/api/trips/code/:code/report', reportLimit.middleware, authOptional, async (req, res) => {
  try {
    const reason = String((req.body || {}).reason || '');
    if (!Object.hasOwn(REASONS, reason)) return res.status(400).json({ error: 'בחרו מה לא בסדר' });
    // only what the gallery shows can be reported; anything else answers as if it were not there
    const { rows: [trip] } = await pool.query(
      'SELECT id, title, owner_id FROM trips WHERE share_code = $1 AND is_public AND NOT is_draft', [req.params.code]);
    if (!trip) return res.status(404).json({ error: 'הטיול לא נמצא' });
    await pool.query('INSERT INTO trip_reports (trip_id, reason) VALUES ($1, $2)', [trip.id, reason]);
    res.json({ ok: true });
    const { rows: admins } = await pool.query('SELECT id FROM users WHERE is_admin');
    push.sendToUsers(admins.map((a) => a.id), {
      kind: 'report', title: 'דיווח על טיול בגלריה', body: `${REASONS[reason]}: ${trip.title}`, url: '/admin#reports', tag: `report-${trip.id}`,
    }).catch((err) => console.error('report push:', err.message));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: 'הדיווח לא נשלח. נסו שוב' });
  }
});

// A word to us from the app: a question, something that broke, or something the AI wrote that
// it should not have (guidelines 1.2 and 1.5). Read in /admin → דיווחים.
const KINDS = { help: 'שאלה או תקלה', ai: 'תוכן שה-AI כתב', content: 'תוכן של מישהו אחר' };
const supportLimit = rateLimiter({ windowMs: 60 * 60 * 1000, max: 6, durable: 'support', error: 'קיבלנו כבר כמה הודעות מכאן. נקרא אותן' });
router.post('/api/support', supportLimit.middleware, authOptional, async (req, res) => {
  try {
    const { kind, text, email, code } = req.body || {};
    const said = String(text ?? '').trim().slice(0, 2000);
    if (!Object.hasOwn(KINDS, String(kind))) return res.status(400).json({ error: 'בחרו על מה ההודעה' });
    if (said.length < 3) return res.status(400).json({ error: 'כתבו לנו כמה מילים' });
    const mail = String(email ?? '').trim().slice(0, 200);
    if (mail && !/^\S+@\S+\.\S+$/.test(mail)) return res.status(400).json({ error: 'כתובת המייל לא נראית נכונה' });
    // a token can outlive its person; the words are kept all the same
    await pool.query(
      `INSERT INTO support_messages (user_id, kind, text, email, trip_code)
       VALUES ((SELECT id FROM users WHERE id = $1), $2, $3, $4, $5)`,
      [req.user ? req.user.id : null, kind, said, mail || null, /^\d{6}$/.test(String(code ?? '')) ? String(code) : null]);
    res.json({ ok: true });
    const { rows: admins } = await pool.query('SELECT id FROM users WHERE is_admin');
    push.sendToUsers(admins.map((a) => a.id), { kind: 'report', title: 'הודעה מהאפליקציה', body: `${KINDS[kind]}: ${said.slice(0, 80)}`, url: '/admin#reports', tag: 'support' })
      .catch((err) => console.error('support push:', err.message));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: 'ההודעה לא נשלחה. נסו שוב' });
  }
});
router.get('/api/admin/support', authRequired, adminRequired, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, kind, text, email, trip_code, created_at, handled_at IS NOT NULL AS handled
         FROM support_messages ORDER BY handled_at IS NOT NULL, created_at DESC LIMIT 100`);
    res.json(rows.map((r) => ({ ...r, kind: KINDS[r.kind] || r.kind })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});
router.post('/api/admin/support/:id', authRequired, adminRequired, async (req, res) => {
  try {
    await pool.query('UPDATE support_messages SET handled_at = now() WHERE id = $1', [parseInt(req.params.id, 10) || 0]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

router.get('/api/admin/reports', authRequired, adminRequired, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.title, t.share_code, t.is_public, t.gallery_off, t.owner_id, u.name AS owner_name,
              COALESCE(u.gallery_off, false) AS owner_off,
              count(*)::int AS n, max(r.created_at) AS last_at, array_agg(DISTINCT r.reason) AS reasons,
              bool_and(r.handled_at IS NOT NULL) AS handled
         FROM trip_reports r JOIN trips t ON t.id = r.trip_id LEFT JOIN users u ON u.id = t.owner_id
        GROUP BY t.id, u.id ORDER BY bool_and(r.handled_at IS NOT NULL), max(r.created_at) DESC LIMIT 100`);
    res.json(rows.map((r) => ({ ...r, reasons: r.reasons.map((k) => REASONS[k] || k) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// keep = nothing wrong here · trip = this one is out · person = everything they published is
router.post('/api/admin/reports/:tripId', authRequired, adminRequired, async (req, res) => {
  const act = String((req.body || {}).act || '');
  const id = parseInt(req.params.tripId, 10) || 0;
  if (!['keep', 'trip', 'person'].includes(act)) return res.status(400).json({ error: 'פעולה לא מוכרת' });
  try {
    const { rows: [trip] } = await pool.query('SELECT id, owner_id FROM trips WHERE id = $1', [id]);
    if (!trip) return res.status(404).json({ error: 'הטיול לא נמצא' });
    if (act !== 'keep') await pool.query('UPDATE trips SET is_public = false, gallery_off = true WHERE id = $1', [id]);
    if (act === 'person' && trip.owner_id) {
      await pool.query('UPDATE users SET gallery_off = true WHERE id = $1', [trip.owner_id]);
      await pool.query('UPDATE trips SET is_public = false WHERE owner_id = $1', [trip.owner_id]);
    }
    await pool.query('UPDATE trip_reports SET handled_at = now() WHERE trip_id = $1 AND handled_at IS NULL', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// Everything a stranger can read on a published trip, each piece apart (lib/trips.js
// viewerSafeItems and viewerSafeHotels say what they are not shown).
async function shownText(tripId) {
  const { rows: [t] } = await pool.query(
    `SELECT t.title, t.description, t.destination, t.country, t.destinations, t.day_titles, t.day_names, t.is_public,
            t.gallery_off OR COALESCE(o.gallery_off, false) AS off,
            COALESCE((SELECT json_agg(json_build_array(i.title, i.note, i.area, i.place_query, i.category, i.transit->>'from', i.transit->>'to', i.transit->>'carrier', i.transit->>'number') ORDER BY i.day_number, i.sort_order)
                        FROM trip_items i WHERE i.trip_id = t.id), '[]') AS stops,
            COALESCE((SELECT json_agg(h.name) FROM trip_hotels h WHERE h.trip_id = t.id), '[]') AS hotels
       FROM trips t LEFT JOIN users o ON o.id = t.owner_id WHERE t.id = $1`, [tripId]);
  if (!t) return null;
  const names = [...Object.values(t.day_titles || {}), ...Object.values(t.day_names || {}).map((n) => n && n.t)];
  const places = (Array.isArray(t.destinations) ? t.destinations : []).flatMap((d) => [d && d.name, d && d.country]);
  const text = [t.title, t.description, t.destination, t.country, ...places, ...names, ...t.stops.flat(), ...t.hotels]
    .filter((x) => typeof x === 'string' && x.trim());
  return { off: t.off, is_public: t.is_public, text };
}

// The provider's free moderation check, which reads for meaning: only when whoever is asking
// lets the AI in (lib/ai-consent.js), and a check that does not answer lets the trip through.
// The word list below it needs nobody's yes, and the report button is behind both.
async function aiObjects(text) {
  if (!process.env.OPENAI_API_KEY || !(await require('../lib/ai-consent').allowed())) return false;
  try {
    const r = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: text.join('\n').slice(0, 20000) }),
    });
    if (!r.ok) throw new Error(`moderation ${r.status}`);
    const cats = ((await r.json()).results || [])[0]?.category_scores || {};
    // a war museum and a memorial are stops, not violence: only what a gallery of trips has
    // no honest reason to hold
    const bad = ['hate', 'hate/threatening', 'harassment', 'harassment/threatening', 'sexual', 'sexual/minors', 'illicit/violent'];
    return bad.some((k) => cats[k] > 0.7);
  } catch (err) {
    console.error('gallery moderation:', err.message);
    return false;
  }
}

// Why this trip may not enter the gallery now, or null. What we took down stays down; the
// text is read against the word list always, and by the AI when it may (lib/gallery-words.js).
const REFUSED = 'הטיול הזה לא יכול להופיע בגלריה';
async function galleryRefusal(tripId, userId, { admin = false } = {}) {
  const t = await shownText(tripId);
  if (!t) return null;
  const { rows: [me] } = await pool.query('SELECT gallery_off FROM users WHERE id = $1', [userId]);
  if (!admin && (t.off || (me && me.gallery_off))) return REFUSED;
  const word = badIn(t.text);
  if (word) return `"${word}" לא מתאים לגלריה. שנו את הטקסט ונסו שוב`;
  return (await aiObjects(t.text)) ? 'משהו בטקסט של הטיול לא מתאים לגלריה. שנו אותו ונסו שוב' : null;
}

// A trip that is already in the gallery is read again after every change to it, whichever of
// the dozen routes made the change: here, before the answer leaves, and not in each of them.
// One that no longer fits leaves the gallery; the change itself stands, and the answer says so
// (`left_gallery`, shown by public/js/common.js api()).
const EDIT = /^\/api\/trips\/(?:code\/(\d{6})(\/.*)?|(\d+))\/?$/;
// changes a stranger never sees: nothing to read again
const UNSEEN = /^\/(?:report|join|participants|invite|expenses|budget|checklist|files|votes?|weather|day-photos|day-recs|recs)\b/;
// a change with none of these moved something and wrote nothing: the AI has no new words to read
const SAID = ['title', 'note', 'description', 'name', 'area', 'place_query', 'destinations', 'transit', 'items', 'is_public'];
function galleryGuard(req, res, next) {
  const m = !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && EDIT.exec(req.path);
  if (!m || (m[2] && UNSEEN.test(m[2]))) return next();
  const wordy = /^\/(?:plan|ai-edit|ai-import|moments)\b/.test(m[2] || '') || SAID.some((k) => req.body && req.body[k]);
  const send = res.json.bind(res);
  let said = false;
  res.json = (body) => {
    // a route that stumbles after it has answered must not answer twice: the first one stands
    if (said) return res;
    said = true;
    const status = res.statusCode;
    if (status >= 400) return send(body);
    leaveIfUnfit(m[1], m[3], wordy)
      .catch((err) => { console.error('gallery guard:', err.message); return null; })
      .then((why) => res.status(status) && send(why && body && typeof body === 'object' && !Array.isArray(body)
        ? { ...body, ...('is_public' in body ? { is_public: false } : {}), left_gallery: why } : body));
    return res;
  };
  next();
}
async function leaveIfUnfit(code, id, wordy) {
  const { rows: [t] } = await pool.query(`SELECT id FROM trips WHERE ${code ? 'share_code = $1' : 'id = $1::int'} AND is_public`, [code || id]);
  if (!t) return null;
  const { text } = await shownText(t.id);
  const word = badIn(text);
  if (!word && !(wordy && await aiObjects(text))) return null;
  await pool.query('UPDATE trips SET is_public = false WHERE id = $1', [t.id]);
  return word ? `הטיול ירד מהגלריה: "${word}" לא מתאים לה` : 'הטיול ירד מהגלריה: משהו בטקסט לא מתאים לה';
}

module.exports = router;
module.exports.galleryRefusal = galleryRefusal;
module.exports.galleryGuard = galleryGuard;
module.exports.REASONS = REASONS;
