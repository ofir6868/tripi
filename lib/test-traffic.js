// Our own tests must not spend the Google quota travellers need.
//
// Google's free allowance reaches this site through a small daily door: 150 text searches,
// 100 place lookups, 30 photos (CONSOLE_DAILY_QUOTA in lib/google-skus.js). The nightly
// walk and the chat evals build real trips on the live site, and in December 2026 those
// builds were about half of everything built: 87 of the 95 builds of Dec 21, 52 of the 72
// of Dec 12. On both days the door was shut for the travellers who came after them.
//
// So a test says that it is one, and lib/api-budget.js then refuses it a *new* Google
// call. Answers we already hold are still served, and everything else is the road a
// traveller gets on a day the quota is spent: Photon, Nominatim, Wikimedia. A test
// therefore exercises the fallback, which is the half that most needs watching. To look
// at the Google road itself, run without the mark, once, knowing what it costs.
//
// Two ways to say it:
//   x-tripmaker-test: 1   on a request
//   a guest minted with that header (POST /api/auth/guest) carries `test` in its token,
//   so every later request with the token counts too, the browser's own included.
//
// Nothing here is a permission: the mark can only take the paid road away from whoever
// sends it. That is why the token is read without checking its signature.
const { AsyncLocalStorage } = require('async_hooks');
const jwt = require('jsonwebtoken');

const HEADER = 'x-tripmaker-test';
const als = new AsyncLocalStorage();

function marked(req) {
  if (req.headers[HEADER] === '1') return true;
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  const claims = jwt.decode(auth.slice(7));
  return !!(claims && claims.test === true);
}

// Carried by the request's async context, so work it starts in the background (the free
// days' picks, photos) is still the test's work, and no route has to pass it along.
const middleware = (req, _res, next) => (marked(req) ? als.run(true, next) : next());
const isTest = () => als.getStore() === true;

module.exports = { middleware, isTest, marked, HEADER, run: (fn) => als.run(true, fn) };
