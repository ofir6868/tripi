// Temporary, work branch only: places we hold, asked for in wordings the cache has never
// seen, as a marked test (lib/test-traffic.js), so no new Google call is possible.
const BASE = 'https://tripmaker.co.il';
async function api(p, { method = 'GET', token, body } = {}) {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(120000) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  if (!r.ok) throw new Error(`${method} ${p} ${r.status} ${t.slice(0, 200)}`);
  return j;
}
const CASES = [
  ['Meiji Jingu Shrine, Harajuku, Tokyo, Japan', 35.6764, 139.69933],
  ['Trattoria Da Enzo, Trastevere, Rome, Italy', 41.88808, 12.47786],
  ['The Chillva Market, Phuket Town, Phuket, Thailand', 7.90704, 98.37329],
  ['Mercado Bazurto, Cartagena, Colombia', 10.41277, -75.52315],
];
(async () => {
  const g = await api('/api/auth/guest', { method: 'POST', body: {} });
  const trip = await api('/api/trips', { method: 'POST', token: g.token, body: { title: 'בדיקה — ניסוח אחר', destinations: [{ name: 'טוקיו', country: 'יפן', query: 'Tokyo, Japan', lat: null, lon: null }],
    days: 1, emoji: '🧭', draft: true, items: CASES.map(([q]) => ({ title: 'בדיקה ' + q.split(',')[0], day_number: 1, place_query: q })) } });
  try {
    const t0 = Date.now();
    const out = await api(`/api/trips/code/${trip.share_code}/locate`, { method: 'POST', token: g.token, body: {} });
    console.log('RESULT', JSON.stringify({ at: new Date().toISOString(), ms: Date.now() - t0, attempted: out.attempted, located: out.located.length }));
    const pts = out.located.map((l) => [+(+l.lat).toFixed(5), +(+l.lon).toFixed(5)]);
    for (const [q, lat, lon] of CASES) console.log('RESULT', q, '→', pts.some((p) => Math.abs(p[0] - lat) < 2e-5 && Math.abs(p[1] - lon) < 2e-5) ? 'the pin we hold' : 'another pin or none');
    console.log('RESULT pins', JSON.stringify(pts));
  } finally {
    await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: g.token }).then(() => console.log('RESULT deleted', trip.id));
  }
})().catch((e) => { console.error(e); process.exit(1); });
