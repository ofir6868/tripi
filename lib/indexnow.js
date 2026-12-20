// IndexNow ping from the server (indexnow.org; Bing, Yandex and others; free, no account).
// The guides are sent from GitHub Actions (tools/indexnow.js). A published trip appears at
// runtime, so its page (/itineraries/<id>) is sent from here, the moment it is published.
// The key is public on purpose: public/<KEY>.txt, same value as tools/indexnow.js.
const KEY = 'f2dc014026e15ba835a925c9868c5370';
const HOST = 'tripmaker.co.il';

// Fire-and-forget: never throws, never delays the caller. Production only.
const { keepAlive } = require('./background');

function pingIndexNow(paths) {
  if (process.env.NODE_ENV !== 'production' || !paths.length) return;
  const urlList = paths.map((p) => `https://${HOST}${p}`);
  keepAlive(fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
    signal: AbortSignal.timeout(8000),
  }).then((r) => {
    if (r.status >= 300) console.error('indexnow ping:', r.status);
  }).catch((err) => console.error('indexnow ping failed:', err.message)));
}

module.exports = { pingIndexNow, KEY };
