// The build's one job (vercel.json buildCommand): when a release changes the schema, bring
// the database up to it before the release goes live.
//
// Until Dec 22 2026 that work fell to whoever opened the site first after a release: their
// request waited 8–10 s while the function ran every migration, a round trip each, from the
// other side of the ocean. The build machine sits beside the database and nobody is waiting
// for it. The live site is asked first which schema it runs (/api/health, no database), so
// a release that changes nothing here leaves the free database asleep.
//
// It never fails a build: a cold start still checks for itself (lib/db-bootstrap.js), so
// the worst case is the old wait, once. Every migration is additive and idempotent, which
// is what lets the outgoing release keep running on the new schema for the minute between.
const LIVE = 'https://tripmaker.co.il/api/health';

async function main() {
  if (process.env.VERCEL_ENV !== 'production' || !process.env.DATABASE_URL) return 'not a production build — nothing to do';
  const boot = require('../lib/db-bootstrap');
  const live = await fetch(LIVE, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).catch(() => null);
  if (live && live.schema_version && live.schema_version === boot.VERSION) return `schema ${boot.VERSION} is already live`;
  if (await boot.alreadyStamped()) return `schema ${boot.VERSION} is already in the database`;
  const t = Date.now();
  await boot.runFull();
  return `schema ${boot.VERSION} is ready, ${((Date.now() - t) / 1000).toFixed(1)}s`;
}

// a database that doesn't answer must not hold the release
const giveUp = setTimeout(() => { console.warn('release: the database took too long — the first cold start will finish the job'); process.exit(0); }, 90_000);
main()
  .then((said) => console.log(`release: ${said}`))
  .catch((err) => console.warn(`release: not done (${err.code || err.message}) — the first cold start will do it`))
  .finally(() => { clearTimeout(giveUp); process.exit(0); });
