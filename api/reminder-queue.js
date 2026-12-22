// Where the clock rings (lib/clock.js): the queue's messages arrive here, each at the
// second it was asked for. The trigger in vercel.json makes this function private — it has
// no public address, only Vercel Queues can invoke it — so there is no token to check.
//
// A handler that throws puts the message back for another try; a message that keeps failing
// is dropped after a few, because a reminder that is an hour late is not a reminder.
const { ensureSchema } = require('../lib/db-bootstrap');
const { client } = require('../lib/clock');
const reminders = require('../lib/reminders');

const TRIES = 6;
let ready = null;

module.exports = client().handleNodeCallback(async (message) => {
  if (!ready) ready = ensureSchema();
  await ready;
  await reminders.ring(message);
}, {
  retry: (err, meta) => {
    console.error(`reminder-queue: try ${meta.deliveryCount} failed —`, err && err.message);
    return meta.deliveryCount >= TRIES ? { acknowledge: true } : { afterSeconds: 20 * meta.deliveryCount };
  },
});
