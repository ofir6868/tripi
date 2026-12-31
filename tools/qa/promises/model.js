// Preloaded into the server under test (node -r tools/qa/promises/model.js server.js):
// no internet (tools/visual/offline.js), and in place of the AI a script. The promise under
// test is the app's — "צפי offered a flight, I tapped אישור, it is in the trip" — so what the
// model says is written down by the scene (QA_MODEL_FILE: [{ schema, when, answer, wait }], `when` a
// phrase of the traveller's that only this scene writes), and
// everything after it, from the cleaning of the answer to the row in the database, is the
// real code. Costs nothing, and fails only when we broke something.
require('../../visual/offline');
const fs = require('fs');

const offline = globalThis.fetch;
const FILE = process.env.QA_MODEL_FILE;
const answers = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.url;
  // the day's exchange rates, the same every day: 1 € = ₪4, 1 $ = ₪3
  const fx = /^https:\/\/open\.er-api\.com\/v6\/latest\/(\w+)/.exec(url);
  if (fx) {
    const ils = { ILS: 1, EUR: 4, USD: 3 }; const base = ils[fx[1]];
    return json(200, { result: 'success', rates: Object.fromEntries(Object.entries(ils).map(([c, v]) => [c, base / v])) });
  }
  // the site's mail (lib/mail.js): what would have been sent is written down, a line each
  if (url === 'https://api.resend.com/emails' && process.env.QA_MAIL_LOG) {
    fs.appendFileSync(process.env.QA_MAIL_LOG, `${init.body}\n`);
    return json(200, { id: 'qa' });
  }
  if (!/^https:\/\/api\.openai\.com\//.test(url)) return offline(input, init);
  const body = JSON.parse((init && init.body) || '{}');
  const name = (body.text && body.text.format && body.text.format.name)
    || (body.response_format && body.response_format.json_schema && body.response_format.json_schema.name) || '?';
  const asked = JSON.stringify(body);
  const line = answers().find((a) => a.schema === name && (!a.when || asked.includes(a.when)));
  const said = line && line.answer;
  // an ask no scene wrote an answer for: the way a provider that is down refuses it
  if (said === undefined) { console.log(`model: no script for ${name}`); return json(503, { error: { message: `no script for ${name}` } }); }
  console.log(`model: ${name}`);
  if (line.wait) await new Promise((r) => setTimeout(r, line.wait)); // a model that takes its time, as the real one does
  const text = JSON.stringify(said);
  const usage = { prompt_tokens: 0, completion_tokens: 0, input_tokens: 0, output_tokens: 0 };
  if (/\/responses$/.test(url)) {
    return json(200, { id: 'qa', status: 'completed', output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] }], output_text: text, usage });
  }
  return json(200, { choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: text } }], usage });
};

// The push services, likewise: what the server sends a phone is written down with its hour
// (QA_PUSH_LOG, a line each) and answered the way they answer a push they took, so a scene
// can say a reminder rang, and when. Nothing leaves the machine.
const http = require('http');
const https = require('https');
const LOG = process.env.QA_PUSH_LOG;
if (LOG) {
  const taken = http.createServer((req, res) => { req.resume(); req.on('end', () => { fs.appendFileSync(LOG, `${new Date().toISOString()} ${req.url}\n`); res.writeHead(201); res.end(); }); });
  taken.listen(0, '127.0.0.1');
  taken.unref();
  const refuse = https.request;
  https.request = function request(...args) {
    const o = args.find((a) => a && typeof a === 'object' && !(a instanceof Function)) || {};
    const host = o.hostname || o.host || '';
    if (host !== 'fcm.googleapis.com') return refuse.apply(https, args);
    return http.request({ host: '127.0.0.1', port: taken.address().port, path: o.path || '/', method: 'POST' }, args.find((a) => typeof a === 'function'));
  };
}
