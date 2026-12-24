// The gallery is trips strangers published, so a reader has to be able to say "this does
// not belong here" and be rid of it, and we have to be able to take it down
// (App Store guideline 1.2: filter, report, block, and somebody who answers).
//
//   report    one tap on a reason, no account needed; the admins' phones hear about it
//   hide      on the reader's own device: that person's trips stop showing in the gallery
//             (public/js/common.js hiddenPeople)
//   take down /admin → דיווחים: the trip leaves the gallery and cannot be put back
//             (trips.gallery_off), or everything that person published does (users.gallery_off)
//   filter    checked before a trip enters the gallery (galleryRefusal, called by routes/trips.js)
const express = require('express');
const { pool } = require('../lib/db');
const { authRequired, authOptional, adminRequired } = require('../lib/auth');
const { rateLimiter } = require('../lib/rate-limit');
const push = require('../lib/push');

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

// Why this trip may not enter the gallery now, or null. What we took down stays down; new
// text is read by the provider's free moderation check, when its owner lets the AI in
// (lib/ai-consent.js). A check that does not answer lets the trip through: the report
// button is behind it.
const REFUSED = 'הטיול הזה לא יכול להופיע בגלריה';
async function galleryRefusal(tripId, userId) {
  const { rows: [t] } = await pool.query(
    `SELECT t.title, t.description, t.gallery_off OR COALESCE(o.gallery_off, false) OR COALESCE(me.gallery_off, false) AS off,
            (SELECT string_agg(concat_ws(' ', i.title, i.note), E'\\n') FROM (SELECT title, note FROM trip_items WHERE trip_id = t.id ORDER BY day_number, sort_order LIMIT 200) i) AS stops
       FROM trips t LEFT JOIN users o ON o.id = t.owner_id LEFT JOIN users me ON me.id = $2 WHERE t.id = $1`, [tripId, userId]);
  if (!t) return null;
  if (t.off) return REFUSED;
  if (!process.env.OPENAI_API_KEY || !(await require('../lib/ai-consent').allowed())) return null;
  try {
    const r = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST', signal: AbortSignal.timeout(5000),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY },
      body: JSON.stringify({ model: 'omni-moderation-latest', input: [t.title, t.description, t.stops].filter(Boolean).join('\n').slice(0, 20000) }),
    });
    if (!r.ok) throw new Error(`moderation ${r.status}`);
    const cats = ((await r.json()).results || [])[0]?.category_scores || {};
    // a war museum and a memorial are stops, not violence: only what a gallery of trips has
    // no honest reason to hold
    const bad = ['hate', 'hate/threatening', 'harassment', 'harassment/threatening', 'sexual', 'sexual/minors', 'illicit/violent'];
    return bad.some((k) => cats[k] > 0.7) ? 'משהו בטקסט של הטיול לא מתאים לגלריה. שנו אותו ונסו שוב' : null;
  } catch (err) {
    console.error('gallery moderation:', err.message);
    return null;
  }
}

module.exports = router;
module.exports.galleryRefusal = galleryRefusal;
module.exports.REASONS = REASONS;
