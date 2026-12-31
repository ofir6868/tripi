// Whoever builds a trip is never left standing: from the press to the route, something true
// moves on the screen, and whatever goes wrong on the way (a reload, a locked phone, a request
// that never arrived, an answer that never came back, a build that failed), the days arrive or
// the way to try again does.
//
// Written after Dec 24-31 2026, when every build on the live site finished on the server and
// people still left, or came back, to a trip with nothing in it. The model answers slowly
// here (`wait`), and the map services do not answer at all, as on the evenings when Google's
// day is spent: that is the wait people really had.
const PLACES = {
  A: ['ביקור במצודה', 'צהריים בטברנה', 'סיור בנמל'],
  B: ['טיפוס למגדל', 'קפה בכיכר', 'שקיעה בטיילת'],
};
const FOCUS = ['סביב הנמל הישן', 'למעלה אל המגדל'];

// a two-day build of `town` (every scene has a town of its own: the script is one for all)
function script(says, town, { outline = 1500, days = 5000, last = days } = {}) {
  says('outline', town, { days: FOCUS.map((focus, i) => ({ day_number: i + 1, focus: `${town} ${focus}`, places: [`${town} place ${i + 1}`] })) }, { wait: outline });
  FOCUS.forEach((focus, i) => says('itinerary', `${town} ${focus}`, {
    items: Object.values(PLACES)[i].map((t, k) => ({ day_number: i + 1, time_label: `${10 + k * 3}:00`, title: `${t} ב${town}`, note: '', place_query: `${town} spot ${i}${k}, Greece`, category: k === 1 ? 'אוכל' : 'תרבות', area: town, cost: null, cost_currency: null })),
  }, { wait: i ? last : days }));
}
const draft = (api, me, town) => api(me, '/api/trips', { method: 'POST', body: { title: town, destination: town, country: 'יוון', days: 2, draft: true, plan_state: { autobuild: true, quick: true }, destinations: [{ name: town, country: 'יוון', cc: 'gr', lat: 37.56, lon: 22.8 }], items: [] } });
// the trip page the wizard hands the visitor to, its build starting
const enter = async (page, BASE, trip, hash = '#plan') => { await page.goto(`${BASE}/trip/${trip.share_code}${hash}`, { waitUntil: 'commit' }); };
const text = (page) => page.evaluate(() => document.body.innerText).catch(() => '');
// the first moment `re` is on the screen, in seconds, or null
async function when(page, re, max, sleep) {
  const t0 = Date.now();
  while (Date.now() - t0 < max * 1000) { if (re.test(await text(page))) return (Date.now() - t0) / 1000; await sleep(200); }
  return null;
}
const landed = (page, town, max, sleep) => page.locator('.cal-devt[data-item]', { hasText: `ביקור במצודה ב${town}` }).first().waitFor({ timeout: max * 1000 }).then(() => true, () => false);
const builds = (page) => { const n = { asked: 0 }; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/plan/build')) n.asked++; }); return n; };
const db1 = async (db, code) => (await db.query('SELECT count(*)::int AS n FROM trip_items i JOIN trips t ON t.id = i.trip_id WHERE t.share_code = $1', [code])).rows[0].n;

// two weeks in two towns, a stop a day; the model has nothing to say about the days in `mute`
const LONG_DAYS = 14;
function longScript(says, towns, { mute = [], wait = 400 } = {}) {
  const day = (d) => `נושא ${d} של ${towns[0]}`;
  const all = Array.from({ length: LONG_DAYS }, (_, i) => i + 1);
  for (const town of towns) says('outline', `באזור \\"${town}`, { days: all.map((d) => ({ day_number: d, focus: day(d), places: [`${town} place ${d}`] })) }, { wait });
  for (const d of all) for (const when of [`${day(d)}: `, `לימים ${d} עד ${d} (כולל) באזור \\"${towns[d > LONG_DAYS / 2 ? 1 : 0]}`]) {
    says('itinerary', when, { items: [{ day_number: d, time_label: '10:00', title: `תחנה של יום ${d}`, note: '', place_query: `spot ${d}, Greece`, category: 'תרבות', area: towns[d > LONG_DAYS / 2 ? 1 : 0], cost: null, cost_currency: null }] }, { wait });
  }
  // (what is said last is looked at first)
  for (const town of towns) for (const d of mute) says('itinerary', `לימים ${d} עד ${d} (כולל) באזור \\"${town}`, { items: [] });
}
const longDraft = (api, me, towns) => api(me, '/api/trips', { method: 'POST', body: { title: towns.join(' ו'), destination: towns.join(' · '), country: 'יוון', days: LONG_DAYS, draft: true, plan_state: { autobuild: true, quick: true, areas: [{ area: towns[0], from: 1, to: LONG_DAYS / 2, cities: [] }, { area: towns[1], from: LONG_DAYS / 2 + 1, to: LONG_DAYS, cities: [] }] }, destinations: towns.map((name, i) => ({ name, country: 'יוון', cc: 'gr', lat: 38 + i, lon: 22 })), items: [] } });
const daysOf = async (db, code) => (await db.query('SELECT DISTINCT day_number AS d FROM trip_items i JOIN trips t ON t.id = i.trip_id WHERE t.share_code = $1 ORDER BY 1', [code])).rows.map((r) => r.d);
const missing = async (db, code) => { const has = await daysOf(db, code); return Array.from({ length: LONG_DAYS }, (_, i) => i + 1).filter((d) => !has.includes(d)); };

module.exports = [
  {
    name: 'wait-shows-days', slow: 3, said: 'בזמן שהטיול נבנה רואים אותו נבנה: קודם מה בכל יום, אחר כך התחנות, ואז המסלול נכנס במקום, בלי לטעון את הדף מחדש',
    async run({ BASE, api, person, phone, says, look, must, sleep }) {
      const town = 'מונמבסיה'; script(says, town, { days: 5000, last: 10000 });
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me);
      await enter(page, BASE, trip);
      await page.waitForFunction(() => typeof TripPages !== 'undefined'); await page.evaluate(() => { window.__same = true; });
      await look(page, '1-start');
      const day = await when(page, new RegExp(FOCUS[0]), 9, sleep); await look(page, '2-days');
      must(day !== null, 'תשע שניות אחרי שהבנייה התחילה אין על המסך שום דבר מהטיול עצמו');
      const stop = await when(page, new RegExp(`${PLACES.A[0]} ב${town}`), 9, sleep); await look(page, '3-stops');
      must(stop !== null && !(await page.locator('.cal-devt[data-item]').count()), 'התחנות לא מופיעות לפני שהבנייה נגמרת');
      must(await landed(page, town, 40, sleep), 'המסלול לא נכנס לדף'); await sleep(1200); await look(page, '4-landed');
      must(await page.evaluate(() => window.__same === true), 'הדף נטען מחדש באמצע: בטלפון איטי זה עוד מסך ריק');
      must(!(await page.locator('#route-build-bar').count()), 'המסלול כאן, והמסך עדיין אומר שבונים');
    },
  },
  {
    name: 'wait-reload', slow: 3, said: 'מרעננים את הדף באמצע הבנייה, וממשיכים לראות אותה, עד שהמסלול נכנס; נבנה פעם אחת',
    async run({ BASE, api, person, phone, db, says, look, must, sleep }) {
      const town = 'קרדמילי'; script(says, town);
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me); const n = builds(page);
      await enter(page, BASE, trip); await when(page, new RegExp(FOCUS[0]), 6, sleep);
      await page.reload({ waitUntil: 'commit' });
      const back = await when(page, new RegExp(FOCUS[0]), 6, sleep); await look(page, 'reloaded');
      must(back !== null, 'אחרי הרענון לא רואים את הטיול שנבנה');
      must(await landed(page, town, 40, sleep), 'אחרי הרענון המסלול לא נכנס לדף');
      must(await db1(db, trip.share_code) === 6 && n.asked === 1, `הרענון ביקש ${n.asked} בניות, ויש בטיול ${await db1(db, trip.share_code)} תחנות`);
    },
  },
  {
    name: 'wait-elsewhere', slow: 3, said: 'פותחים את הטיול באמצע הבנייה מ״הטיולים שלי״ או מקישור של חבר, ורואים אותו נבנה ולא טיול ריק',
    async run({ BASE, api, person, phone, says, look, must, sleep }) {
      const town = 'גלקסידי'; script(says, town, { days: 8000 });
      const me = await person('נועה לוי'); const friend = await person('דניאל כהן'); const trip = await draft(api, me, town);
      const page = await phone(me); await enter(page, BASE, trip); await when(page, new RegExp(FOCUS[0]), 6, sleep);
      const other = await phone(me); const his = await phone(friend);
      await Promise.all([enter(other, BASE, trip, ''), enter(his, BASE, trip, '')]);
      const [a, b] = await Promise.all([when(other, new RegExp(FOCUS[0]), 7, sleep), when(his, new RegExp(FOCUS[0]), 7, sleep)]);
      await look(other, 'mine'); await look(his, 'friend');
      must(a !== null, `מי שפתח את הטיול שלו מהרשימה באמצע הבנייה רואה: ${(await text(other)).replace(/\s+/g, ' ').slice(0, 140)}`);
      must(b !== null, 'החבר שפתח את הקישור באמצע הבנייה רואה טיול ריק');
      must(await landed(other, town, 40, sleep) && await landed(his, town, 20, sleep), 'המסלול נבנה ולא נכנס למסך של מי שהסתכל');
    },
  },
  {
    name: 'wait-request-lost', slow: 3, said: 'הרשת נפלה בדיוק כשהבנייה התחילה, והבקשה לא הגיעה: האתר מבקש שוב לבד והטיול נבנה',
    async run({ BASE, api, person, phone, says, look, must, sleep }) {
      const town = 'פורוס'; script(says, town, { days: 1500 });
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me);
      await page.route('**/plan/build', (r) => r.abort('connectionfailed'), { times: 1 });
      await enter(page, BASE, trip); await sleep(9000); await look(page, 'lost');
      must(await landed(page, town, 45, sleep), 'קרוב לדקה אחרי שהבקשה הלכה לאיבוד הטיול עדיין ריק');
    },
  },
  {
    name: 'wait-answer-lost', slow: 3, said: 'הטלפון ננעל או איבד קליטה באמצע הבנייה: כשחוזרים, המסלול שם',
    async run({ BASE, api, person, phone, db, says, look, must, sleep }) {
      const town = 'היירקס'; script(says, town, { days: 2500 });
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me);
      await enter(page, BASE, trip); await when(page, new RegExp(FOCUS[0]), 6, sleep);
      await page.context().setOffline(true);
      for (let i = 0; i < 45 && !(await db1(db, trip.share_code)); i++) await sleep(1000);
      must(await db1(db, trip.share_code), 'הבנייה נעצרה כשהטלפון התנתק');
      await sleep(4000); await look(page, 'offline');
      await page.context().setOffline(false);
      must(await landed(page, town, 9, sleep), 'הקליטה חזרה, המסלול בנוי, ותשע שניות אחר כך הוא לא על המסך');
    },
  },
  {
    name: 'wait-silent', slow: 3, said: 'החיבור נתקע בלי שגיאה ובלי תשובה: המסלול נכנס ברגע שהוא מוכן',
    async run({ BASE, api, person, phone, says, must, sleep }) {
      const town = 'קרפנסי'; script(says, town, { days: 1500 });
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me);
      // the server gets it and builds; the answer never comes down
      await page.route('**/plan/build', async (r) => { await r.fetch({ timeout: 60_000 }).catch(() => {}); await sleep(60_000); await r.abort().catch(() => {}); });
      await enter(page, BASE, trip);
      must(await landed(page, town, 40, sleep), 'הטיול נבנה, והמסך ממשיך לחכות לתשובה שלא תגיע');
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    },
  },
  {
    name: 'wait-failed', slow: 3, said: 'הבנייה נכשלה: האתר מנסה שוב לבד, ואם גם זה לא הלך יש כפתור אחד שבונה',
    async run({ BASE, api, person, phone, says, look, must, sleep }) {
      const town = 'מטאורה'; // no script: the AI refuses everything
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me); const n = builds(page);
      await enter(page, BASE, trip);
      const btn = page.locator('button:visible', { hasText: 'לנסות שוב' }).first();
      const up = await btn.waitFor({ timeout: 40_000 }).then(() => true, () => false); await look(page, 'failed');
      must(up, `הבנייה נכשלה, ועל המסך: ${(await text(page)).replace(/\s+/g, ' ').slice(0, 160)}`);
      must(n.asked === 2, `לפני שהכפתור הופיע האתר ניסה ${n.asked} פעמים`);
      script(says, town, { outline: 200, days: 200 });
      await btn.click();
      must(await landed(page, town, 45, sleep), 'לחצו "לנסות שוב", והטיול לא נבנה');
    },
  },
  {
    name: 'wait-left-empty', slow: 2, said: 'טיול שנפתח והבנייה שלו לא התחילה אף פעם: כשחוזרים אליו הוא נבנה, לא נשאר ריק',
    async run({ BASE, api, person, phone, says, must, sleep }) {
      const town = 'קסטוריה'; script(says, town, { outline: 300, days: 300 });
      const me = await person('נועה לוי'); const trip = await draft(api, me, town); const page = await phone(me);
      await enter(page, BASE, trip, '');
      must(await landed(page, town, 40, sleep), `חזרו לטיול שלא נבנה, ורואים: ${(await text(page)).replace(/\s+/g, ' ').slice(0, 160)}`);
    },
  },
  {
    name: 'wait-one-trip', said: 'התשובה על יצירת הטיול הלכה לאיבוד ולוחצים שוב, או לוחצים בשני חלונות: אורח אחד, ובכל חלון טיול אחד',
    async run({ BASE, phone, db, must, sleep }) {
      const start = async (page) => {
        await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(800);
        await page.evaluate(() => PlanWizard.add({ name: 'נאפקטוס', country: 'יוון', cc: 'gr', lat: 38.39, lon: 21.83 }));
        await page.locator('#ai-full').waitFor({ state: 'attached' });
      };
      const press = (page) => page.locator('#ai-full').evaluate((b) => b.click());
      const mine = async (page) => { const id = await page.evaluate(() => JSON.parse(localStorage.getItem('tripmaker_user')).id); return { id, n: (await db.query('SELECT count(*)::int AS n FROM trips WHERE owner_id = $1', [id])).rows[0].n }; };
      const page = await phone(null); await start(page);
      // the trip is made and the answer is lost on the way back
      await page.route('**/api/trips', async (r) => { if (r.request().method() !== 'POST') return r.continue(); await r.fetch(); return r.abort('connectionreset'); }, { times: 1 });
      await press(page);
      await page.waitForFunction(() => document.getElementById('retry-save') || /\/trip\//.test(location.pathname), null, { timeout: 15_000 });
      if (!/\/trip\//.test(page.url())) { await press(page); await page.waitForURL(/\/trip\//, { timeout: 15_000 }); }
      const one = await mine(page);
      must(one.n === 1, `התשובה הלכה לאיבוד, לחצו שוב, ועכשיו יש ${one.n} טיולים`);
      // two windows of one browser, pressed together, nobody signed in
      const a = await phone(null); const b = await a.context().newPage(); b.setDefaultTimeout(15_000);
      let guests = 0;
      for (const p of [a, b]) p.on('request', (r) => { if (r.url().endsWith('/api/auth/guest')) guests++; });
      await a.context().route('**/api/auth/guest', async (r) => { await sleep(900); await r.continue(); });
      await start(a); await start(b);
      await Promise.all([press(a), press(b)]);
      await Promise.all([a.waitForURL(/\/trip\//, { timeout: 20_000 }), b.waitForURL(/\/trip\//, { timeout: 20_000 })]);
      const two = await mine(a);
      must(guests === 1 && two.n === 2, `שני חלונות פתחו ${guests} אורחים, ולמי שמחובר עכשיו שייכים ${two.n} מהטיולים`);
    },
  },
  {
    // Dec 24 2026, a family's three weeks in China: day 6 came back without a stop, and the build
    // stopped at day 12 for good
    name: 'wait-long-hole', slow: 3, said: 'טיול ארוך שבו ה-AI לא מצא כלום ליום אחד באמצע: כל שאר הימים נבנים, וגם ליום ההוא יש משהו',
    async run({ BASE, api, person, phone, db, says, look, must, sleep }) {
      const towns = ['קורינתוס', 'ארתה']; longScript(says, towns, { mute: [6], wait: 2500 });
      const me = await person('נועה לוי'); const trip = await longDraft(api, me, towns); const page = await phone(me);
      await page.setViewportSize({ width: 1536, height: 730 });
      await enter(page, BASE, trip);
      let ideas = 0; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/day-recs/refresh')) ideas++; });
      let left = null; let early = 0; let asked = 0;
      for (let i = 0; i < 60; i++) {
        early = await page.getByText('המסלול מוכן', { exact: true }).locator('visible=true').count().catch(() => 0);
        left = await missing(db, trip.share_code); if (!left.length) break;
        asked = ideas;
        must(!early, `הדף אומר שהמסלול מוכן, וימים ${left.join(', ')} עדיין לא בנויים`);
        await sleep(500);
      }
      const calm = await page.locator('#next-week-bar').waitFor({ state: 'detached', timeout: 8000 }).then(() => true, () => false); await look(page, 'end');
      must(!left.length, `דקה אחרי, ימים ${left.join(', ')} עדיין ריקים, והדף אומר: ${await page.locator('#next-week-bar').innerText().catch(() => 'כלום')}`);
      must(!asked, `בזמן שהימים נבנים ביקשו להם ${asked} פעמים רעיונות`);
      must(calm, `כל הימים בנויים, והדף עדיין אומר: ${await page.locator('#next-week-bar').innerText().catch(() => '')}`);
      const { rows: [n] } = await db.query('SELECT max(c)::int AS most FROM (SELECT count(*) AS c FROM trip_items WHERE trip_id = $1 GROUP BY day_number, title) x', [trip.id]);
      must(n.most === 1, `יש תחנה שנכתבה ${n.most} פעמים`);
    },
  },
  {
    // four trips of 11-30 days between Dec 24 and 31 were left with most of their days empty by a tab that closed
    name: 'wait-long-closed', slow: 3, said: 'סוגרים את הדף אחרי שהימים הראשונים נכנסו: שאר הטיול הארוך נכתב לבד, וכשחוזרים הוא שלם',
    async run({ BASE, api, person, phone, db, says, look, must, sleep }) {
      const towns = ['תבאי', 'וולוס']; longScript(says, towns, { wait: 1200 });
      const me = await person('נועה לוי'); const trip = await longDraft(api, me, towns); const page = await phone(me);
      await enter(page, BASE, trip);
      for (let i = 0; i < 40 && !(await db1(db, trip.share_code)); i++) await sleep(250);
      must((await missing(db, trip.share_code)).length, 'כל הימים נכנסו יחד, אין מה לבדוק כאן');
      await page.context().close();
      let left = null;
      for (let i = 0; i < 60; i++) { left = await missing(db, trip.share_code); if (!left.length) break; await sleep(1000); }
      must(!left.length, `הדף נסגר, ודקה אחרי ימים ${left.join(', ')} עדיין ריקים`);
      const back = await phone(me); await enter(back, BASE, trip, ''); await back.locator('.cal-devt[data-item]').first().waitFor({ timeout: 15_000 }); await look(back, 'back');
      must(!(await back.locator('#next-week-bar').count()), 'חזרו לטיול שלם, והדף אומר שחסרים ימים');
    },
  },
  {
    // the trips that were already stopped: whoever comes back to one finds it going on, and what
    // stands in it stays as it was
    name: 'wait-long-resume', slow: 3, said: 'חוזרים לטיול ארוך שנעצר באמצע: הימים החסרים נבנים לבד, ומה שכבר היה בו לא זז',
    async run({ BASE, api, person, phone, db, says, look, must, sleep }) {
      const towns = ['נפקטוס', 'פארגה']; longScript(says, towns);
      const me = await person('נועה לוי');
      const items = [1, 2, 3, 4, 5, 7, 8, 9].map((d) => ({ day_number: d, time_label: '09:00', title: `היה כאן ביום ${d}`, category: 'תרבות', area: towns[d > LONG_DAYS / 2 ? 1 : 0] }));
      const trip = await api(me, '/api/trips', { method: 'POST', body: { title: towns.join(' ו'), destination: towns.join(' · '), country: 'יוון', days: LONG_DAYS, draft: true, plan_state: { stage: 'done', basics: true, build: 'once', quick: true, areas: [{ area: towns[0], from: 1, to: LONG_DAYS / 2, cities: [] }, { area: towns[1], from: LONG_DAYS / 2 + 1, to: LONG_DAYS, cities: [] }] }, destinations: towns.map((name, i) => ({ name, country: 'יוון', cc: 'gr', lat: 38 + i, lon: 22 })), items } });
      const page = await phone(me); await enter(page, BASE, trip, '');
      let left = null;
      for (let i = 0; i < 45; i++) { left = await missing(db, trip.share_code); if (!left.length) break; await sleep(1000); }
      await sleep(3000); await look(page, 'end');
      must(!left.length, `חזרו לטיול, ואחרי 45 שניות ימים ${left.join(', ')} עדיין ריקים`);
      const { rows } = await db.query('SELECT day_number AS d, title FROM trip_items WHERE trip_id = $1', [trip.id]);
      const kept = items.every((it) => { const day = rows.filter((r) => r.d === it.day_number); return day.length === 1 && day[0].title === it.title; });
      must(kept, 'יום שכבר היה בטיול השתנה');
    },
  },
];
