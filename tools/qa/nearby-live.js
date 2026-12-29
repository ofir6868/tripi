// One-off, never on main: which text query brings the sights people come for. Asks Google for real.
const BASE = 'https://tripmaker.co.il';
const api = async (p, { method = 'GET', token, body } = {}) => {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'user-agent': 'tripmaker-qa-walk', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, j: await r.json().catch(() => null) };
};
const ASK = JSON.parse(process.env.ASK);
const AGENT = /agency|operator|lodging|hotel|hostel|store|shop|restaurant|transit|station/;
const SIGHTS = ['tourist_attraction', 'museum', 'art_gallery', 'historical_landmark', 'park', 'national_park', 'zoo', 'aquarium', 'amusement_park'];
const KEEP = (p) => !AGENT.test(p.ptype) && [p.ptype, ...p.types].some((t) => SIGHTS.includes(t));
(async () => {
  const guest = (await api('/api/auth/guest', { method: 'POST' })).j;
  let bad = 0;
  for (const { name, lat, lon, trials } of ASK) {
    const trip = (await api('/api/trips', { method: 'POST', token: guest.token, body: { title: 'בדיקת בסביבה', destination: name, country: '', destinations: [{ name, lat, lon }], days: 2, draft: true, items: [] } })).j;
    try {
      const rs = await Promise.all(trials.map((t) => api(`/api/trips/code/${trip.share_code}/nearby?kind=sights&lat=${lat}&lon=${lon}${t ? '&trial=' + t : ''}`, { token: guest.token })));
      rs.forEach((r, i) => {
        const ps = (r.j && r.j.places) || [];
        if (!ps.length) bad++;
        console.log(`\n== ${name} ${trials[i] || 'live'}: ${r.status} ${r.j && (r.j.source || 'google')} ${ps.length} ${r.j && r.j.error || ''}`);
        console.log(ps.map((p) => `${KEEP(p) ? '' : 'DROP '}${p.name} ${p.rating}(${p.count})[${p.ptype}]`).join(' | '));
      });
    } finally { console.log('delete trip', (await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: guest.token })).status); }
  }
  console.log('delete guest', (await api('/api/me/delete', { method: 'POST', token: guest.token, body: { confirm: true } })).status, 'me after', (await api('/api/me', { token: guest.token })).status);
  process.exit(bad ? 1 : 0);
})();
