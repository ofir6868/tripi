// A ticket the traveller attached to a leg (web/src/trip/transit.jsx), kept for the trip's
// own people: everyone who can edit the trip sees it on every device, and nobody else —
// not a viewer with the share code, not the gallery, not a preview image. The phone that
// opens it keeps its own copy too (trip-docs.js), so it opens at the gate without signal.
//
// Free storage: the bytes sit in Postgres (Neon's free tier), so each file is capped and
// each trip has a ceiling. The phone shrinks a photo before it sends it.
const express = require('express');
const crypto = require('crypto');
const { pool } = require('../lib/db');
const { authOptional } = require('../lib/auth');
const { tripWithEditAuth } = require('../lib/trips');

const router = express.Router();

const MAX_FILE = 3.5 * 1024 * 1024; // under the host's 4.5 MB request ceiling
const MAX_TRIP = 30 * 1024 * 1024;
const MAX_FILES = 60;
const TYPES = /^(image\/(jpeg|png|webp|heic|heif|gif)|application\/pdf)$/;

const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f\\/]/g, ' ').trim().slice(0, 120) || 'כרטיס';

router.post('/api/trips/code/:code/files', authOptional,
  express.raw({ type: () => true, limit: MAX_FILE + 1024 }), async (req, res) => {
    try {
      const trip = await tripWithEditAuth(req, res);
      if (!trip) return;
      const body = Buffer.isBuffer(req.body) ? req.body : null;
      if (!body || !body.length) return res.status(400).json({ error: 'הקובץ ריק' });
      if (body.length > MAX_FILE) return res.status(413).json({ error: 'הקובץ גדול מדי' });
      const type = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!TYPES.test(type)) return res.status(415).json({ error: 'אפשר לצרף תמונה או PDF' });
      const name = cleanName(req.query.name);
      const sha = crypto.createHash('sha256').update(body).digest('hex');
      const { rows: have } = await pool.query(
        'SELECT id, name, type, size FROM trip_files WHERE trip_id = $1 AND sha = $2', [trip.id, sha]);
      if (have[0]) return res.json(have[0]);
      const { rows: [use] } = await pool.query(
        'SELECT COUNT(*)::int AS n, COALESCE(SUM(size), 0)::bigint AS total FROM trip_files WHERE trip_id = $1', [trip.id]);
      if (use.n >= MAX_FILES || +use.total + body.length > MAX_TRIP) {
        return res.status(413).json({ error: 'אין מקום לעוד כרטיסים בטיול הזה' });
      }
      const { rows } = await pool.query(
        `INSERT INTO trip_files (trip_id, name, type, size, sha, data, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, name, type, size`,
        [trip.id, name, type, body.length, sha, body, req.user.id]);
      res.json(rows[0]);
    } catch (e) {
      console.error('trip file upload', e.message);
      res.status(500).json({ error: 'לא הצלחנו לשמור את הכרטיס' });
    }
  });

router.get('/api/trips/code/:code/files/:id', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    const { rows } = await pool.query(
      'SELECT name, type, data FROM trip_files WHERE id = $1 AND trip_id = $2', [parseInt(req.params.id, 10) || 0, trip.id]);
    if (!rows[0]) return res.status(404).json({ error: 'הכרטיס לא נמצא' });
    res.set('Cache-Control', 'private, no-store');
    res.set('Content-Type', rows[0].type);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(rows[0].name)}`);
    res.send(rows[0].data);
  } catch (e) {
    console.error('trip file read', e.message);
    res.status(500).json({ error: 'לא הצלחנו לפתוח את הכרטיס' });
  }
});

router.delete('/api/trips/code/:code/files/:id', authOptional, async (req, res) => {
  try {
    const trip = await tripWithEditAuth(req, res);
    if (!trip) return;
    await pool.query('DELETE FROM trip_files WHERE id = $1 AND trip_id = $2', [parseInt(req.params.id, 10) || 0, trip.id]);
    res.json({ ok: true });
  } catch (e) {
    console.error('trip file delete', e.message);
    res.status(500).json({ error: 'לא הצלחנו למחוק את הכרטיס' });
  }
});

module.exports = router;
