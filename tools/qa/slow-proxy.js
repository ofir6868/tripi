// A phone's round trip in front of a local server, for tools/qa/pages.js: pages and /api
// answers wait DELAY ms (what the live site takes from a phone), files don't (they come
// from the browser's cache or the edge there). node slow-proxy.js <listen> <target> [ms]
const http = require('http');
const [, , LISTEN, TARGET, MS = '220'] = process.argv;
http.createServer((req, res) => {
  const file = /^\/(css|js|vendor|fonts|img|ltr)\/|\.(png|svg|json|webp|txt)(\?|$)|^\/sw\.js/.test(req.url);
  const up = http.request({ host: '127.0.0.1', port: TARGET, path: req.url, method: req.method, headers: req.headers }, (r) => {
    setTimeout(() => { res.writeHead(r.statusCode, r.headers); r.pipe(res); }, file ? 15 : +MS);
  });
  up.on('error', () => { res.writeHead(502); res.end(); });
  req.pipe(up);
}).listen(+LISTEN, () => console.log(`${LISTEN} → ${TARGET}, +${MS} ms`));
