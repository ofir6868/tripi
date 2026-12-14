// Preloaded into the server under test (node -r tools/visual/offline.js server.js).
//
// The two versions being compared must see the same world. A server that asks Open-Meteo,
// Wikipedia or Photon while the screenshots are taken gets a slightly different answer for
// the second version than for the first — a temperature moves, a photo comes back late —
// and the comparison reports a difference the code never made. So every call this process
// makes to anything but the local database is refused at once, the way a dead network
// refuses it. Every integration already falls back gracefully on a dead network
// (PLAYBOOK §2), which is exactly the page both versions then draw.
const http = require('http');
const https = require('https');

const LOCAL = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const isLocal = (host) => LOCAL.has(String(host || '').replace(/:\d+$/, '').toLowerCase());

if (typeof globalThis.fetch === 'function') {
  const real = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    let host = '';
    try { host = new URL(typeof input === 'string' ? input : input.url).hostname; } catch { /* relative */ }
    if (host && !isLocal(host)) return Promise.reject(new TypeError('fetch failed (offline for the visual check)'));
    return real(input, init);
  };
}

// http(s).request(url[, options][, cb]) / request(options[, cb]): send anything that is not
// local to port 9 on this machine, where nothing listens — the request fails with
// ECONNREFUSED through the caller's own error path, as it would with no network.
const plainRequest = http.request;
const refused = (cb) => plainRequest({ host: '127.0.0.1', port: 9, path: '/', method: 'GET' }, cb);
function wrap(mod) {
  for (const name of ['request', 'get']) {
    const real = mod[name];
    mod[name] = function patched(...args) {
      let host = '';
      if (typeof args[0] === 'string' || args[0] instanceof URL) {
        try { host = new URL(String(args[0])).hostname; } catch { /* leave */ }
      } else if (args[0] && typeof args[0] === 'object') {
        host = args[0].hostname || args[0].host;
      }
      if (host && !isLocal(host)) {
        const req = refused(args.find((a) => typeof a === 'function'));
        if (name === 'get') req.end();
        return req;
      }
      return real.apply(mod, args);
    };
  }
}
wrap(https);
wrap(http);
