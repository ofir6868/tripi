// The exact clock: "ring me at 04:10", for a host that has no process to wait in.
//
// A reminder is worth what its timing is worth, and until 2026-12-22 its timing came from a
// GitHub Actions schedule (.github/workflows/moments-clock.yml, every five minutes on paper).
// Measured on that day over the last thirty runs, it rang once in about five hours: a bus
// reminder 45 minutes ahead had roughly one chance in seven of leaving on time. Polling
// harder is no cure either: each ring wakes the free Neon compute for five minutes.
//
// So nothing polls any more. A message is handed to Vercel Queues with a delay and comes
// back at the second it was asked for (api/reminder-queue.js is the private function it
// arrives at), and between the two nothing runs and nothing is paid for: a million queue
// operations a month are free, and a reminder costs about five. The messages carry ids
// alone, never a name or a booking.
//
// Two limits shape the code. A message can wait seven days at most, so a reminder further
// away is not queued when it is written; every tick (the daily cron, and the old GitHub
// clock whenever it does ring) queues what falls inside the next HORIZON. And delivery is
// at least once, so whatever arrives is claimed in the database before anything is sent
// (lib/reminders.js) and a second copy finds nothing to do.
//
// A message goes back to the deployment that sent it (QueueClient's own way), also after a
// newer one is live. So a fix to what a reminder says or does reaches a reminder queued
// before it only when that reminder is queued again; what a deployment writes to the
// database must stay readable to the one before it, for a day and a half. The SDK's
// `Queue`, which follows the current deployment, is refused here: "follow is not enabled
// for this project" (tried live on 2026-12-22; it is an early-access feature).
const { keepAlive } = require('./background');

const TOPIC = 'reminders'; // vercel.json subscribes api/reminder-queue.js to it
const HORIZON_MS = 36 * 3600 * 1000; // more than a day, so one missed daily tick loses nothing
const DAY_S = 24 * 3600;
const MAX_DELAY_S = 6 * DAY_S; // the platform's seven days, less the day a late message may still live

const onVercel = () => !!process.env.VERCEL;
let queue = null;
function client() {
  if (!queue) { const { QueueClient } = require('@vercel/queue'); queue = new QueueClient(); }
  return queue;
}

// Off Vercel (node server.js) the process itself can wait. The handler is set by
// lib/reminders.js, so this file knows nothing of what a message means.
let handler = null;
const timers = new Map(); // key → timeout
function localRing(key, message, delayMs) {
  clearTimeout(timers.get(key));
  const t = setTimeout(() => {
    timers.delete(key);
    if (handler) Promise.resolve(handler(message)).catch((err) => console.error('clock: ring failed —', err.message));
  }, delayMs);
  t.unref?.();
  timers.set(key, t);
}

// Ask for `message` back at `at`. `key` names this exact ring (what, and when), so asking
// twice is one ring. → whether the clock took it. False is not a failure of the reminder:
// the next tick finds it still waiting and asks again.
async function ringAt(at, message, key) {
  const delayMs = Math.max(new Date(at).getTime() - Date.now(), 0);
  if (!Number.isFinite(delayMs) || delayMs > MAX_DELAY_S * 1000) return false;
  if (!onVercel()) { localRing(key, message, delayMs); return true; }
  try {
    const delaySeconds = Math.ceil(delayMs / 1000);
    await client().send(TOPIC, message, { delaySeconds, retentionSeconds: delaySeconds + DAY_S, idempotencyKey: key.slice(0, 256) });
    return true;
  } catch (err) {
    console.error(`clock: could not queue ${key} —`, err.message);
    return false;
  }
}

// from a request handler: never in the way of the answer
const ringAtAsync = (...a) => { keepAlive(ringAt(...a).catch(() => false)); };

module.exports = { ringAt, ringAtAsync, onRing: (fn) => { handler = fn; }, HORIZON_MS, TOPIC, client };
