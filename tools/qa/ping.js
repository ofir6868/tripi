// Where the server's time goes, from outside: which region answers, and how long a request
// waits with no database, with one query, and with a whole trip — warm (one after another)
// and cold (a burst, which the host spreads over fresh instances). Reads only, and only a
// public suggested trip. Usage: node tools/qa/ping.js [--base https://…] [--burst 8]
// x-vercel-id reads edge::function::request — a function far from the database pays that
// distance once per query (Dec 22 2026: Frankfurt ↔ Virginia, ~90 ms a query).
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('base', 'https://tripmaker.co.il');
const BURST = Number(arg('burst', 8));
const PATHS = {
  'no database': '/api/health',
  'one query': '/api/health?db=1',
  'a trip': '/api/trips/code/590346',
};
async function ask(path) {
  const t = performance.now();
  const res = await fetch(BASE + path + (path.includes('?') ? '&' : '?') + `t=${Math.random().toString(36).slice(2)}`);
  const first = performance.now() - t;
  await res.arrayBuffer();
  const id = (res.headers.get('x-vercel-id') || '').split('::');
  return { ms: Math.round(first), status: res.status, where: id.slice(0, -1).join('>'), timing: res.headers.get('server-timing') || '' };
}
const mid = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
(async () => {
  for (const [name, path] of Object.entries(PATHS)) {
    const cold = await Promise.all(Array.from({ length: BURST }, () => ask(path)));
    const warm = [];
    for (let i = 0; i < 12; i++) warm.push(await ask(path));
    console.log(`${name.padEnd(12)} warm median ${mid(warm.map((r) => r.ms))} ms  (${warm.map((r) => r.ms).join(' ')})`);
    console.log(`${''.padEnd(12)} burst ${cold.map((r) => r.ms).join(' ')}  region ${[...new Set([...cold, ...warm].map((r) => r.where))].join(', ')}  status ${[...new Set([...cold, ...warm].map((r) => r.status))]}`);
    for (const t of new Set([warm[11].timing, cold[0].timing].filter(Boolean))) console.log(`${''.padEnd(12)} server says ${t}`);
  }
})();
