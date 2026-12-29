// One-off, never on main: the in-trip screen on the live site as a real traveller gets it
// (no test mark, so Google is really asked: three text searches), then everything is deleted.
const fs = require('fs');
const pw = require('playwright');
const BASE = 'https://tripmaker.co.il';
fs.mkdirSync('qa-out/shots', { recursive: true });
const api = async (p, { method = 'GET', token, body } = {}) => {
  const r = await fetch(BASE + p, { method, headers: { 'content-type': 'application/json', 'user-agent': 'tripmaker-qa-walk', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  return { status: r.status, j };
};
(async () => {
  const guest = (await api('/api/auth/guest', { method: 'POST' })).j;
  const today = new Date().toISOString().slice(0, 10);
  const after = new Date(Date.now() + 2 * 86400e3).toISOString().slice(0, 10);
  const at = { lat: 41.8986, lon: 12.4769 };
  const trip = (await api('/api/trips', { method: 'POST', token: guest.token, body: {
    title: 'בדיקת בסביבה', destination: 'רומא', country: 'איטליה', destinations: [{ name: 'רומא', country: 'איטליה', lat: 41.9, lon: 12.49 }],
    days: 3, start_date: today, end_date: after, draft: false, items: [{ day_number: 1, time_label: '10:00', title: 'הפנתיאון', category: 'היסטוריה', ...at }] } })).j;
  console.log('trip', trip && trip.id, trip && trip.share_code);
  let bad = 0;
  try {
    for (const q of ['kind=sights', 'kind=food', 'kind=food&cuisine=pizza']) {
      const t0 = Date.now();
      const r = await api(`/api/trips/code/${trip.share_code}/nearby?${q}&lat=${at.lat}&lon=${at.lon}`, { token: guest.token });
      const ps = (r.j && r.j.places) || [];
      console.log(`\n${q}: ${r.status} in ${Date.now() - t0} ms, source ${r.j && (r.j.source || 'google')}, ${ps.length} places, ${ps.filter((p) => p.rating).length} rated, ${ps.filter((p) => p.hours).length} with hours, stale ${r.j && r.j.stale}`, r.j && r.j.error || '');
      for (const p of ps) console.log(`  ${p.rating} (${p.count}) ${p.name} [${p.ptype}] he:${p.he} kosher:${p.kosher || '-'} photos:${p.photos.length}`);
      if (!ps.some((p) => p.rating) || (r.j.source && r.j.source !== 'google')) bad++;
    }
    const b = await pw.chromium.launch();
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'he-IL', timezoneId: 'Europe/Rome', serviceWorkers: 'block' });
    await c.addInitScript((g) => { localStorage.setItem('tm_analytics_optout', '1'); localStorage.setItem('tripmaker_token', g.token); localStorage.setItem('tripmaker_user', JSON.stringify(g.user)); }, guest);
    const page = await c.newPage();
    // photos bill per picture from travellers' monthly 900: two are enough to see that they load
    let photos = 0;
    await page.route('**/api/nearby/photo**', (r) => (++photos <= 2 ? r.continue() : r.abort()));
    page.on('response', (r) => { if (/\/nearby/.test(r.url())) console.log('page:', r.status(), r.url().replace(/\?.*r=.*/, '?photo').slice(-90)); });
    await page.goto(`${BASE}/trip/${trip.share_code}#nearby`, { waitUntil: 'load' });
    await page.locator('.nb-card, .nb-row').first().waitFor({ timeout: 25000 });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: 'qa-out/shots/sights.png' });
    await page.locator('[data-act="food"]').first().click();
    await page.waitForTimeout(3500);
    await page.screenshot({ path: 'qa-out/shots/food.png' });
    await page.locator('.nb-main').first().click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'qa-out/shots/food-open.png' });
    await b.close();
  } catch (e) { bad++; console.error(e.message); }
  finally {
    console.log('\ndelete trip', (await api(`/api/trips/${trip.id}`, { method: 'DELETE', token: guest.token })).status);
    console.log('delete guest', (await api('/api/me/delete', { method: 'POST', token: guest.token, body: {} })).status, '/api/me', (await api('/api/me', { token: guest.token })).status);
    console.log('trip after', (await api(`/api/trips/code/${trip.share_code}`)).status);
  }
  process.exit(bad ? 1 : 0);
})();
