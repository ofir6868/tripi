// The site's own mail, through Resend's free plan (100 a day, shared by the whole account).
//
// Two settings turn it on, both in the host's environment: RESEND_API_KEY, and MAIL_FROM, an
// address on a domain verified there ("TRIP MAKER <noreply@tripmaker.co.il>"). While either
// is missing ready() is false, and no screen offers a mail that could not go out
// (docs/ux-rules.md, "לא מבטיחים מה שלא יכול לקרות").
const API = 'https://api.resend.com/emails';
const env = (k) => (process.env[k] || '').trim();

const ready = () => !!(env('RESEND_API_KEY') && env('MAIL_FROM'));

// Addresses nobody of ours reads: the names kept for examples, and test.com, which belongs
// to strangers and is what people type into a form they are only trying out. A sign-in link
// sent there is a sign-in link handed to somebody else.
const NOBODY = /@(?:[^@]+\.)?(?:test\.com|example\.(?:com|net|org)|(?:[^@.]+\.)?(?:test|example|invalid|localhost))$/i;
const deliverable = (to) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(String(to || '')) && !NOBODY.test(to);

// → true when Resend took it. Never says the address in the log.
async function send({ to, subject, text, html }) {
  if (!ready() || !deliverable(to)) return false;
  const r = await fetch(API, {
    method: 'POST',
    headers: { authorization: `Bearer ${env('RESEND_API_KEY')}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env('MAIL_FROM'), to: [to], subject, text, html }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) {
    const why = await r.json().catch(() => ({}));
    console.error(`mail: not sent, ${r.status} ${why.name || ''}`);
  }
  return r.ok;
}

module.exports = { ready, deliverable, send };
