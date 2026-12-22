// Temporary, work branch only: one small build as a test and one as a traveller.
const BASE = 'https://tripmaker.co.il';
async function api(p, { method = 'GET', token, body, test } = {}) {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...(test ? { 'x-tripmaker-test': '1' } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(300000) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  if (!r.ok) throw new Error(`${method} ${p} ${r.status} ${t.slice(0, 200)}`);
  return j;
}
const claims = (t) => JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString());
async function build(test, dest) {
  const g = await api('/api/auth/guest', { method: 'POST', body: {}, test });
  const trip = await api('/api/trips', { method: 'POST', token: g.token, body: { title: 'בדיקה — מכסת גוגל', destinations: [dest], days: 2, start_date: '2027-03-10', end_date: '2027-03-11', emoji: '🧭', items: [], description: null, draft: true, plan_state: { interests: [], notes: '', mode: 'manual', autobuild: true } } });
  try {
    const t0 = Date.now();
    // the later calls carry only the token, as the browser's do
    const b = await api(`/api/trips/code/${trip.share_code}/plan/build`, { method: 'POST', token: g.token, body: { auto: true } });
    const places = b.items.filter((i) => i.place_query);
    console.log(JSON.stringify({ as: test ? 'test' : 'traveller', trip: trip.id, tokenMarked: claims(g.token).test === true, dest: dest.name, seconds: Math.round((Date.now() - t0) / 1000),
      stops: b.items.length, withPlace: places.length, pinned: places.filter((i) => i.lat != null).length, googleId: places.filter((i) => i.google_place_id).length }));
  } finally {
    await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: g.token }).then(() => console.log('deleted', trip.id));
  }
}
(async () => {
  await build(true, { name: 'ריגה', country: 'לטביה', query: 'Riga, Latvia', lat: 56.9496, lon: 24.1052 });
  console.log('gap', new Date().toISOString());
  await new Promise((r) => setTimeout(r, 20000));
  await build(false, { name: 'טאלין', country: 'אסטוניה', query: 'Tallinn, Estonia', lat: 59.437, lon: 24.7536 });
  console.log('end', new Date().toISOString());
})().catch((e) => { console.error(e); process.exit(1); });
