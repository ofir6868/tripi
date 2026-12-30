// The link a maker sends themselves (lib/own-link.js): it brings the trip back as theirs on any
// device, and gives nobody anything else. Each scene is a phone, a tap and a second phone.
const seen = (l) => l.first().waitFor({ state: 'visible', timeout: 9000 }).then(() => true, () => false);

// a guest, the trip they built, and the sheet that greets it
async function built({ api, romeTrip, phone, BASE, sleep }) {
  const guest = await api(null, '/api/auth/guest', { method: 'POST' });
  const trip = await romeTrip(guest, { draft: true, plan_state: { stage: 'done', opened: true } });
  const page = await phone(guest);
  await page.addInitScript(() => { window.sentTo = []; window.open = (u) => { window.sentTo.push(String(u)); return null; }; });
  await page.goto(`${BASE}/my`);
  await page.evaluate((c) => sessionStorage.setItem('tm_land_route', c), trip.share_code);
  await page.goto(`${BASE}/trip/${trip.share_code}`);
  await page.locator('.share-ask.in').waitFor({ timeout: 20_000 });
  await sleep(700);
  return { guest, trip, page };
}
const linkIn = (url) => (decodeURIComponent(String(url).split('text=')[1] || '').match(/https?:\/\/\S+/) || [''])[0];
const keyIn = (link) => (link.split('#mine=')[1] || '');
async function sendSelf(page) {
  await page.locator('.sa-send').click();
  await page.waitForFunction(() => window.sentTo.length, null, { timeout: 5000 });
  return linkIn(await page.evaluate(() => window.sentTo[0]));
}
const loaded = (page) => page.locator('.cal-day-list, .dv-list').first().waitFor({ state: 'attached', timeout: 20_000 });
const canEdit = (page) => page.locator('.day-add-stop').first().waitFor({ state: 'attached', timeout: 4000 }).then(() => true, () => false);

module.exports = [
  {
    name: 'own-link', slow: 1, said: '"לשלוח לעצמי בוואטסאפ" שולח קישור שפותח את הטיול לעריכה בטלפון אחר, ומה שמשתנה שם מופיע בראשון; הקישור לחברים נשאר לצפייה',
    async run(t) {
      const { api, phone, route, has, must, sleep, look, romeTrip, db, BASE } = t;
      const { guest, trip, page } = await built(t);
      const other = await romeTrip(guest); // another trip of the same guest: not in the link
      await look(page, 'sheet');
      const buttons = await page.locator('.sa-sheet button:visible:not(.sa-x)').allInnerTexts();
      must(/לשלוח לעצמי בוואטסאפ/.test(buttons[0]) && /לחברים/.test(buttons[1]) && buttons.length === 3, `הכפתורים בחלונית: ${buttons.join(' | ')}`);
      const link = await sendSelf(page);
      const key = keyIn(link);
      must(key.length === 43, `הקישור שנשלח לא נושא מפתח: ${link.replace(key, '…')}`);
      must(!(await db.query('SELECT 1 FROM trip_own_keys WHERE key_hash = $1', [key])).rows.length, 'המפתח שמור אצלנו כמו שהוא ולא מגובב');

      const mine = await phone(null);
      const urls = [];
      mine.on('request', (r) => { urls.push(r.url(), r.headers().referer || ''); });
      mine.on('console', (m) => urls.push(m.text()));
      await mine.goto(link.replace(/^https?:\/\/[^/]+/, BASE), { waitUntil: 'commit' });
      await loaded(mine);
      must(await canEdit(mine), 'הקישור האישי נפתח בטלפון אחר ואי אפשר לערוך');
      must(!mine.url().includes('mine'), 'המפתח נשאר בשורת הכתובת');
      must(!urls.some((u) => u.includes(key)), 'המפתח יצא מהדפדפן בתוך כתובת, הפניה או לוג');
      const left = await mine.evaluate((k) => ({
        stores: [localStorage, sessionStorage].some((s) => Object.keys(s).some((n) => String(s.getItem(n)).includes(k))),
        dom: document.documentElement.outerHTML.includes(k), state: JSON.stringify(history.state || '').includes(k),
        timing: performance.getEntries().some((e) => e.name.includes(k)), // what a recording of the visit reads
      }), key);
      must(!left.stores && !left.dom && !left.state && !left.timing, `המפתח נשאר בדפדפן: ${JSON.stringify(left)}`);
      await sleep(1200);
      await look(mine, 'opened');
      // edited by hand, on the screen
      await mine.locator('.cds-btn[data-day="2"]').click(); await sleep(500);
      await mine.locator('.cal-day-list .cal-devt[data-item]').filter({ hasText: 'הוותיקן' }).first().click();
      await mine.locator('.sm-edit').click(); await mine.locator('.se-save').waitFor();
      await mine.locator('#se-title').fill('הוותיקן והכיפה');
      await mine.locator('.se-save').click(); await sleep(1200);
      const days = await route(page, trip);
      must(has(days[2], 'הוותיקן והכיפה'), `מה שנערך בטלפון השני לא מופיע בראשון: ${JSON.stringify(days[2])}`);

      const his = await phone(null);
      await his.goto(`${BASE}/trip/${trip.share_code}?utm_source=trip_share`); await loaded(his);
      must(!(await canEdit(his)), 'הקישור לחברים נותן לערוך');
      const token = await mine.evaluate(() => localStorage.getItem('tripmaker_token'));
      const list = await api({ token }, '/api/my-trips');
      must(list.length === 1 && list[0].share_code === trip.share_code && list[0].is_mine, `המכשיר השני רואה ${list.length} טיולים`);
      must(!(await api({ token }, `/api/trips/code/${other.share_code}`)).canEdit, 'הקישור לטיול אחד פתח גם טיול אחר');
      const p = (await api(guest, `/api/trips/code/${trip.share_code}`));
      must(p.participants.length === 1 && p.devices.length === 1, 'המכשיר השני נספר כאדם נוסף בטיול');
    },
  },
  {
    name: 'own-keeps', said: 'מי שכבר יש לו טיולים בדפדפן ופותח את הקישור האישי: הטיולים שלו נשארים, והסרה מהמכשיר לא מוחקת את הטיול',
    async run(t) {
      const { api, person, phone, must, romeTrip, sleep, BASE } = t;
      const { guest, trip, page } = await built(t);
      const link = (await sendSelf(page)).replace(/^https?:\/\/[^/]+/, BASE);
      for (const [who, p] of [['אורח', await api(null, '/api/auth/guest', { method: 'POST' })], ['חשבון', await person('נועה לוי')]]) {
        const own = await romeTrip(p); const his = await phone(p);
        await his.goto(link, { waitUntil: 'commit' }); await loaded(his);
        must(await canEdit(his), `${who} עם טיול משלו פתח את הקישור ולא יכול לערוך`);
        must(await his.evaluate(() => JSON.parse(localStorage.getItem('tripmaker_user')).id) === p.user.id, `${who}: הקישור החליף את מי שהיה מחובר`);
        const list = await api(p, '/api/my-trips');
        must(list.length === 2 && list.some((x) => x.share_code === own.share_code && !x.elsewhere) && list.some((x) => x.share_code === trip.share_code && x.elsewhere), `${who}: ברשימה ${list.length} טיולים`);
        await his.goto(`${BASE}/my`); await sleep(1200);
        const gone = await api(p, `/api/trips/${trip.id}`, { method: 'DELETE' });
        must(gone.left && (await api(p, '/api/my-trips')).length === 1, `${who}: הטיול לא יצא מהמכשיר`);
        must((await api(guest, `/api/trips/code/${trip.share_code}`)).canEdit, `${who}: הסרה מהמכשיר השני מחקה את הטיול`);
      }
      // the same browser it was made in: nothing changes
      await page.goto('about:blank'); await page.goto(link, { waitUntil: 'commit' }); await loaded(page);
      must(await canEdit(page) && (await api(guest, `/api/trips/code/${trip.share_code}`)).devices.length === 0, 'הקישור נפתח בדפדפן שבו הטיול נוצר ושינה בו משהו');
    },
  },
  {
    name: 'own-refused', said: 'קישור אישי שגוי, של טיול אחר, או של מי שכבר נרשם לא פותח עריכה, והטיול עדיין נפתח לצפייה',
    async run(t) {
      const { api, person, phone, must, romeTrip, look, sleep, db, BASE } = t;
      const { guest, trip, page } = await built(t);
      const link = (await sendSelf(page)).replace(/^https?:\/\/[^/]+/, BASE); const key = keyIn(link);
      const status = (who, code, k) => fetch(`${BASE}/api/trips/code/${code}/own`, { method: 'POST', headers: { 'content-type': 'application/json', ...(who ? { authorization: `Bearer ${who.token}` } : {}) }, body: JSON.stringify({ key: k }) }).then((r) => r.status);
      const other = await romeTrip(await api(null, '/api/auth/guest', { method: 'POST' }));
      const flipped = key.slice(0, -2) + (key.endsWith('AA') ? 'BB' : 'AA');
      const before = (await db.query('SELECT count(*)::int AS n FROM users')).rows[0].n;
      must(await status(null, trip.share_code, flipped) === 410, 'מפתח ששונה בו תו פתח את הטיול');
      must(await status(null, other.share_code, key) === 410, 'מפתח של טיול אחד פתח טיול אחר');
      must(await status(null, trip.share_code, '') === 410, 'בלי מפתח בכלל, והטיול נפתח');
      must(await status({ token: `${guest.token}x` }, trip.share_code, key) === 401, 'כניסה שלא נקראת נחשבה לאף אחד, ואורח חדש היה נכתב במקומה');
      must((await db.query('SELECT count(*)::int AS n FROM users')).rows[0].n === before, 'ניסיון שנדחה השאיר אורח חדש');
      const friend = await person('דניאל כהן');
      await db.query('INSERT INTO trip_participants (trip_id, user_id) VALUES ($1, $2)', [trip.id, friend.user.id]);
      const asked = await fetch(`${BASE}/api/trips/code/${trip.share_code}/own-link`, { method: 'POST', headers: { authorization: `Bearer ${friend.token}` } });
      must(asked.status === 403, 'חבר בטיול קיבל את הקישור האישי של מי שיצר אותו');
      must(await status(friend, trip.share_code, key) === 200 && (await api(friend, `/api/trips/code/${trip.share_code}`)).isOwner === false, 'חבר בטיול הפך לבעלים מהקישור');
      const his = await phone(null);
      await his.goto(link.replace(key, flipped), { waitUntil: 'commit' }); await loaded(his);
      must(!(await canEdit(his)), 'קישור שגוי נתן לערוך');
      must(await seen(his.getByText('הקישור האישי כבר לא בתוקף').first()), 'הקישור לא עבד ואף אחד לא אמר את זה');
      // the maker signs up: the account is the way in from now on
      await db.query("UPDATE users SET is_guest = false, email = $2, name = 'אורי טל' WHERE id = $1", [guest.user.id, `qa-${Date.now()}@example.test`]);
      const late = await phone(null);
      await late.goto(link, { waitUntil: 'commit' }); await loaded(late);
      must(await seen(late.locator('#auth-modal.open').getByText('הטיול שמור בחשבון שלכם')), 'הטיול בחשבון, והקישור לא הציע להתחבר');
      await sleep(400); await look(late, 'account');
      must(!(await api(null, `/api/trips/code/${trip.share_code}`)).canEdit && await status(null, trip.share_code, key) === 409, 'המפתח עדיין פותח טיול של חשבון');
      const made = await api({ token: guest.token }, `/api/trips/code/${trip.share_code}/own-link`, { method: 'POST' });
      must(made.key === null, 'למי שיש חשבון נוצר קישור עם מפתח');
    },
  },
  {
    name: 'own-devices', said: 'המכשיר השני הוא אותו אדם: אותם סימונים ואותו חשבון הוצאות, הוא מופיע ברשימת המשתתפים ואפשר להסיר אותו, ושמירה ממנו עם חשבון נותנת לטיול שם',
    async run(t) {
      const { api, person, phone, open, must, look, sleep, db, BASE } = t;
      const { guest, trip, page } = await built(t);
      const link = (await sendSelf(page)).replace(/^https?:\/\/[^/]+/, BASE); const key = keyIn(link);
      const base = `/api/trips/code/${trip.share_code}`;
      const two = await api(null, `${base}/own`, { method: 'POST', body: { key } });
      const list = await api(guest, `${base}/checklist/items`, { method: 'POST', body: { title: 'כדורים', scope: 'personal' } });
      const item = list.items.find((i) => i.title === 'כדורים');
      await api(guest, `${base}/checklist/items/${item.id}`, { method: 'PATCH', body: { done: true } });
      must((await api(two, `${base}/checklist`)).items.some((i) => i.id === item.id && i.done && i.mine), 'פריט אישי שסומן במכשיר אחד לא מופיע בשני');
      await api(two, `${base}/expenses`, { method: 'POST', body: { title: 'מונית', amount: 90, paid_by: 'אורח', split_among: ['אורח'] } });
      await open(page, trip, '#friends');
      await page.getByText('הזמנת חברים וניהול').first().click(); await sleep(700);
      const row = page.locator('#participants-list .pt-row').filter({ hasText: 'מכשיר נוסף שלכם' });
      must(await row.count() === 1 && await page.locator('#pt-count').innerText() === '1', 'המכשיר הנוסף לא ברשימה, או שנספר כאדם');
      await look(page, 'devices');
      page.once('dialog', (d) => d.accept());
      await row.locator('.pt-remove').click(); await sleep(900);
      must(!(await row.count()) && !(await api(two, base)).canEdit, 'המכשיר הוסר ועדיין יכול לערוך');
      const again = await fetch(`${BASE}${base}/own`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${two.token}` }, body: JSON.stringify({ key }) });
      must(again.status === 410, 'המכשיר הוסר וחזר מאותו קישור');
      // saved from an account that opened the link: the trip is that person's, and the guest's browser still opens it
      const noa = await person('נועה לוי');
      const { key: fresh } = await api(guest, `${base}/own-link`, { method: 'POST' });
      await api(noa, `${base}/own`, { method: 'POST', body: { key: fresh } });
      await api(noa, `${base}/publish`, { method: 'POST' });
      const d = await api(noa, base);
      must(d.isOwner && !d.trip.is_draft && d.participants.length === 1 && d.participants[0].name === 'נועה לוי', `אחרי השמירה המארגן הוא ${d.participants.map((p) => p.name)}`);
      must(d.expenses[0].paid_by === 'נועה לוי', `ההוצאה נשארה על שם "${d.expenses[0].paid_by}"`);
      must((await api(noa, `${base}/checklist`)).items.some((i) => i.id === item.id && i.done), 'הסימונים לא עברו עם הטיול');
      must((await api(guest, base)).isOwner, 'הדפדפן שבו הטיול נבנה איבד אותו');
      const { rows } = await db.query('SELECT owner_id FROM trips WHERE id = $1', [trip.id]);
      must(rows[0].owner_id === noa.user.id, 'הטיול לא עבר לחשבון');
    },
  },
];
