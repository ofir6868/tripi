// The scheduled jobs, on a host that has no clock of its own.
//
// On an always-on server these are in-process timers started by server.js: the reminder
// tick every 20 minutes, the escrow backup on its interval, the cache sweep at boot. A
// Vercel function instance is frozen the moment it answers, so a setInterval there fires
// late, never, or twice over in two instances at once — a schedule has to arrive from
// outside, as a request. vercel.json points a daily cron at this route; the work itself
// stays where it was, in lib/, and this is only the doorbell.
//
// Vercel signs its cron calls with CRON_SECRET, so the route answers to that bearer token
// and nothing else — the same shape as the rotation token in routes/rotation.js. Without
// the secret set the route refuses everyone, which is the right answer for an endpoint
// that would otherwise let a stranger spend the push and GitHub quotas for us.
//
// Two doorbells. /api/cron/tick is the daily one: everything, once a day, which is all the
// free plan's scheduler offers — including handing the coming day and a half of reminders to
// the exact clock (lib/clock.js), which is what sends the 08:30 bus's push at 07:45.
// /api/cron/moments is the net under that clock, not the clock: it sends whatever is due
// and unsent, and queues what is coming. The repository's GitHub Actions schedule rings it
// (.github/workflows/moments-clock.yml), a few times a day in practice, proving itself with
// a GitHub-signed OIDC token instead of a copied secret (lib/github-oidc.js); any other
// pinger sends `Authorization: Bearer <CRON_SECRET>`. It is safe at any frequency: a moment
// is claimed before it is sent. Any participant opening the trip page runs the same scan
// (routes/trips.js).
const express = require('express');
const crypto = require('crypto');

const router = express.Router();

// Two proofs open the door: the shared CRON_SECRET (Vercel's scheduler, any pinger), or a
// GitHub Actions OIDC token from this very repository (lib/github-oidc.js) — the clock
// workflow carries no secret at all. CRON_GITHUB_REPO names the repository allowed in;
// CRON_OIDC_AUDIENCE is the audience the workflow asks GitHub for (both have defaults).
const OIDC_REPO = process.env.CRON_GITHUB_REPO || 'ofir6868/tripi';
const OIDC_AUDIENCE = process.env.CRON_OIDC_AUDIENCE || 'tripmaker-cron';

async function cronAuth(req, res, next) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (secret && given) {
    const a = crypto.createHash('sha256').update(given).digest();
    const b = crypto.createHash('sha256').update(secret).digest();
    if (crypto.timingSafeEqual(a, b)) return next();
  }
  // a JWT is three dot-separated parts; anything else is not worth a signature check
  if (given.split('.').length === 3) {
    const claims = await require('../lib/github-oidc').verify(given, { repository: OIDC_REPO, audience: OIDC_AUDIENCE });
    if (claims) { req.cronActor = `github:${claims.repository}@${claims.ref || ''}`; return next(); }
  }
  if (!secret) return res.status(503).json({ error: 'cron disabled: CRON_SECRET is not set' });
  return res.status(401).json({ error: 'bad cron secret' });
}

// One job failing is not the others' problem: a GitHub outage must not cost us the
// morning briefs, so each runs on its own and reports its own outcome.
async function run(name, job) {
  try {
    await job();
    return [name, 'ok'];
  } catch (err) {
    console.error(`cron: ${name} failed —`, err.message);
    return [name, `failed: ${err.message}`];
  }
}

// Vercel's scheduler issues a GET, and an uptime pinger standing in for it would too.
// Same work either way — the method is not what makes this safe, the token is.
async function tick(_req, res) {
  const results = await Promise.all([
    run('reminders', () => require('../lib/reminders').tick()),
    run('forget-deleted', () => require('../lib/delete-account').forgetInAnalytics()),
    run('api-budget-sweep', () => require('../lib/api-budget').sweep()),
    // the database is awake: the public pages' copy of the published trips is renewed from it
    run('public-trips', () => require('../lib/public-trips').refresh()),
    // the full schema + sweep pass that cold starts now skip once a deploy has run it
    // (lib/db-bootstrap.js) — the daily tick keeps "every boot" sweeps close to continuous
    run('schema', () => require('../lib/db-bootstrap').runFull()),
    // the stops still without a map pin, round after round from here (lib/pin-sweep.js)
    run('pins', async () => { if (!await require('../lib/pin-sweep').startChain()) throw new Error('the clock did not take it'); }),
    // No backup here any more: it needed a personal GitHub token, which expired, and the
    // escrow went silent from 2026-09-05. The repository's own workflow
    // (.github/workflows/db-backup.yml) now pulls the encrypted dump from /api/cron/backup
    // and commits it with the run's own GITHUB_TOKEN, which cannot expire.
  ]);
  res.json({ ok: true, ran: Object.fromEntries(results) });
}

router.get('/api/cron/tick', cronAuth, tick);
router.post('/api/cron/tick', cronAuth, tick);

// The map-pin net (lib/pin-sweep.js): stops saved without coordinates get them back, a few
// dozen per ring. Harmless at any frequency, but not free: a ring asks the database what is
// waiting even when nothing is, and that wakes it. So it is rung by moments-clock.yml, right
// after the reminders' ring has already woken it, and again only while `tried` says there is
// work; the daily tick starts a chain of its own. By hand (pins-clock.yml): ?chain=1 starts
// that chain now, ?google=1 lets one round spend a few Google searches outside their hours.
async function pinsOnly(req, res) {
  const pins = require('../lib/pin-sweep');
  if (req.query.chain) return res.json({ ok: true, chain: await pins.startChain(`-${Date.now()}`) });
  let sweep = null;
  const results = await Promise.all([run('pins', async () => { sweep = await pins.run({ googleByHand: !!req.query.google }); })]);
  res.json({ ok: true, ran: Object.fromEntries(results), tried: 0, pinned: 0, ...sweep });
}
router.get('/api/cron/pins', cronAuth, pinsOnly);
router.post('/api/cron/pins', cronAuth, pinsOnly);

async function momentsOnly(_req, res) {
  const results = await Promise.all([
    run('moments', async () => { const n = await require('../lib/reminders').momentsTick(); return n; }),
    run('public-trips', () => require('../lib/public-trips').refresh()),
  ]);
  res.json({ ok: true, ran: Object.fromEntries(results) });
}
router.get('/api/cron/moments', cronAuth, momentsOnly);
router.post('/api/cron/moments', cronAuth, momentsOnly);

// The encrypted dump, for the backup workflow alone. Only a GitHub OIDC token from this
// repository's db-backup.yml on main opens it (a different audience from the clock, so a
// moments token cannot fetch a dump), or the CRON_SECRET for a run by hand. The bytes are
// gzip + AES-256 with DB_BACKUP_KEY, which never leaves Vercel; the workflow stores them as
// they come. 204 when the database holds no users yet — nothing to keep, and the workflow
// then leaves the last good backup alone.
const BACKUP_AUDIENCE = process.env.BACKUP_OIDC_AUDIENCE || 'tripmaker-backup';
const BACKUP_WORKFLOW = `${OIDC_REPO}/.github/workflows/db-backup.yml@refs/heads/main`.toLowerCase();

async function backupAuth(req, res, next) {
  const secret = process.env.CRON_SECRET;
  const given = (req.headers.authorization || '').replace(/^Bearer /, '');
  if (secret && given) {
    const a = crypto.createHash('sha256').update(given).digest();
    const b = crypto.createHash('sha256').update(secret).digest();
    if (crypto.timingSafeEqual(a, b)) return next();
  }
  if (given.split('.').length === 3) {
    const claims = await require('../lib/github-oidc').verify(given, { repository: OIDC_REPO, audience: BACKUP_AUDIENCE });
    if (claims && String(claims.workflow_ref || '').toLowerCase() === BACKUP_WORKFLOW) return next();
    if (claims) console.warn(`cron/backup: refused workflow ${claims.workflow_ref}`);
  }
  return res.status(401).json({ error: 'not allowed' });
}

async function backup(_req, res) {
  try {
    const out = await require('../lib/rotation-backup').encryptedDump();
    if (!out) return res.status(204).end();
    res.set('Content-Type', 'application/octet-stream');
    res.set('Cache-Control', 'no-store');
    res.set('X-Backup-Counts', JSON.stringify(out.counts));
    res.set('X-Backup-Sha256', out.sha256);
    if (out.undecided.length) res.set('X-Backup-Undecided', out.undecided.join(','));
    return res.send(out.encrypted);
  } catch (err) {
    console.error('cron/backup failed —', err.message);
    return res.status(500).json({ error: 'backup failed' });
  }
}
router.get('/api/cron/backup', backupAuth, backup);

// The backup actually restored, into a database made for it (lib/restore-drill.js). Row
// counts only in the answer: it is printed in a public log.
router.get('/api/cron/restore-drill', backupAuth, async (req, res) => {
  try {
    const out = await require('../lib/restore-drill').drill(/^[0-9a-f]{40}$/.test(req.query.commit || '') ? req.query.commit : undefined);
    res.status(out ? 200 : 503).json(out || { error: 'DRILL_DATABASE_URL is not set' });
  } catch (err) {
    console.error('cron/restore-drill failed —', err.message);
    res.status(500).json({ error: 'drill failed' });
  }
});

module.exports = router;
module.exports._test = { cronAuth, backupAuth };
