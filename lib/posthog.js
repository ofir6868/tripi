// Server-side PostHog capture, fire-and-forget. Same contract as the client
// integration and push.js: without POSTHOG_KEY this no-ops entirely, and a
// failed capture never breaks the request that produced it.
const KEY = process.env.POSTHOG_KEY || '';
const HOST = process.env.POSTHOG_HOST || 'https://eu.i.posthog.com';
const { keepAlive } = require('./background');
const { isTest } = require('./test-traffic');
// what puts a person in PostHog's "Internal / Test users" (public/js/analytics.js does the
// same for the team and our test browser): our walks and evals start real guest accounts
const OURS = { $internal_or_test_user: true };

function capture(event, distinctId, properties) {
  if (!KEY || !distinctId) return;
  // kept alive past the response: on Vercel an unanswered send is frozen with the instance
  keepAlive(fetch(HOST + '/i/v0/e/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: KEY,
      event,
      distinct_id: distinctId,
      properties: isTest() ? { ...properties, $set: { ...(properties || {}).$set, ...OURS } } : properties,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {}));
}

module.exports = { capture };
