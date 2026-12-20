// Work that outlives its response, kept alive on purpose.
//
// On Vercel a function instance is frozen once it has answered and nothing is keeping it
// open. Work started "fire and forget" — the free days' picks (routes/day-recs.js), a push
// fan-out, an analytics event — does not run on in the background there: it stops mid-
// statement and resumes only when some later request happens to thaw that instance,
// minutes or hours on. Every timer that came due meanwhile fires at once, so a database
// connect that was half-way through reports "timeout exceeded when trying to connect" or
// "Connection terminated due to connection timeout", and a 180-day trip's pass wrote
// "day N write failed" for a dozen days in the same second (Nov 16 – Dec 20 2026: the
// weekly failures review's "database connection fails at connect time"). The database
// was fine; the process holding the socket had been asleep.
//
// keepAlive(promise) hands the promise to the platform's waitUntil, which keeps the
// instance running until it settles (bounded by the function's maxDuration — so a long
// job has to budget its own time, as the day-recs pass does). The hook is the one
// @vercel/functions reads, looked up the same way, so there is no dependency to install.
// Off Vercel — `node server.js`, the tools — there is no such context and the call does
// nothing: an always-on process simply keeps running the work.
const CONTEXT = Symbol.for('@vercel/request-context');

function keepAlive(promise) {
  const p = Promise.resolve(promise);
  try {
    const ctx = globalThis[CONTEXT] && globalThis[CONTEXT].get && globalThis[CONTEXT].get();
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(p.catch(() => {}));
  } catch { /* outside a request: nothing to extend */ }
  return promise;
}

// whether this process can extend a request at all — told once in the log, so the first
// production request after a deploy says whether background work is protected
let told = false;
function reportOnce() {
  if (told || !process.env.VERCEL) return;
  told = true;
  const ctx = globalThis[CONTEXT] && globalThis[CONTEXT].get && globalThis[CONTEXT].get();
  console.log(`background: waitUntil ${ctx && typeof ctx.waitUntil === 'function' ? 'available' : 'NOT available — background work can be frozen'}`);
}

module.exports = { keepAlive, reportOnce };
