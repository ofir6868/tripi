// Nobody's words reach the AI before they said yes (App Store guideline 5.1.2(i), and
// plain decency). Asked once, on the first tap that needs the model: a short sheet
// (public/js/common.js askAi) names who gets the text and what is sent. The answer lives
// in two places: on the device, sent as `x-ai-ok: 1`, for the visitor who has no row yet,
// and on the person (users.ai_ok), which wins over the device once it exists: true = yes,
// false = taken back in the settings, null = never asked there.
//
// Two locks on one door:
//   gate      in front of every route that calls the model: 428 { ai_ok: false }, and the
//             page opens the sheet and sends the same request again
//   allowed() inside aiJson itself (routes/ai.js): a route the list forgot, or work that
//             started in the background of a request, is as if no AI key were set
// Work with no request behind it (the cron) names the person it works for: askedOf(id).
const { AsyncLocalStorage } = require('async_hooks');
const { pool } = require('./db');
const { readToken } = require('./auth');
const testTraffic = require('./test-traffic');

const als = new AsyncLocalStorage();
const HEADER = 'x-ai-ok';
const ASK = 'כדי להפעיל את ה-AI צריך אישור אחד. רעננו את העמוד ונמשיך';

// the person's own answer: true, false, or null for "never asked"
async function answerOf(userId) {
  const { rows } = await pool.query('SELECT ai_ok FROM users WHERE id = $1', [userId]);
  return rows[0] ? rows[0].ai_ok : null;
}
async function save(userId, ok) {
  await pool.query('UPDATE users SET ai_ok = $2, ai_ok_at = now() WHERE id = $1', [userId, !!ok]);
}

async function decide(req) {
  // our own walks and evals carry a mark, and speak only for themselves
  if (testTraffic.marked(req)) return true;
  const device = req.headers[HEADER] === '1';
  const header = req.headers.authorization || '';
  const user = header.startsWith('Bearer ') ? await readToken(header.slice(7)).catch(() => null) : null;
  if (!user) return device;
  const said = await answerOf(user.id);
  if (said !== null) return said;
  // said yes before there was a row to write it on: a guest is minted right after
  if (device) await save(user.id, true);
  return device;
}

// asked at most once per request, and only by a request that needs the answer
function middleware(req, _res, next) {
  if (!req.path.startsWith('/api/') || /^\/api\/(cron|rotation|push\/ring)\b/.test(req.path)) return next();
  let answer = null;
  als.run({ app: /TripMakerApp/.test(req.headers['user-agent'] || ''), ok: () => (answer = answer || decide(req).catch((err) => { console.error('ai-consent:', err.message); return false; })) }, next);
}
const allowed = async () => { const s = als.getStore(); return s ? s.ok() : true; };

// does this request come from the iPhone app? Its words are kept out of the AI's quality log
const fromApp = () => !!als.getStore()?.app;

async function gate(req, res, next) {
  if (req.method !== 'POST' || !require('./ai-ip-cap').MODEL_ROUTES.test(req.path)) return next();
  if (await allowed()) return next();
  res.status(428).json({ error: ASK, ai_ok: false });
}

// did this person say yes? For the jobs that run while nobody is looking.
const askedOf = async (userId) => (await answerOf(userId)) === true;

module.exports = { fromApp, middleware, gate, allowed, askedOf, save, HEADER, _als: als };
