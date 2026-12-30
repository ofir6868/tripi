// The promises themselves (run.js). Each one: `said`, what the screen tells the traveller;
// `run`, the taps and then the look at what came of them, where a person would look: after a
// reload, on another phone, on the lock screen. `must(ok, what happened instead)`.
//
// A new button that says it did something gets a line here with it. Not a test per button:
// a promise per thing the traveller would be upset to find out later did not happen.
const { MODEL_ROUTES } = require('../../../lib/ai-ip-cap');
const LEG = (x = {}) => ({ id: null, day_number: 4, title: 'טיסה הביתה', mode: 'flight', from_code: 'FCO', from_name: 'רומא', to_code: 'TLV', to_name: 'תל אביב', dep: '18:50', arr: '23:10', carrier: 'אל על', number: 'LY 386', booking: null, seat: null, ticket: null, ...x });
const ACT = { kind: null, id: null, name: null, night_start: null, night_end: null, status: null, stars: null, price_total: null, link: null, note: null, total: null, currency: null, travelers: null, start_date: null, end_date: null, days: null, keep_calendar: null, title: null, description: null, destinations: null, leg: null, moment: null };
const HHMM = (d) => d.toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false });

// a stop's ✕, on whichever day it is
async function tapDelete(page, title) {
  const row = page.locator('.cal-devt[data-item]', { hasText: title }).first();
  // to the middle, as a thumb would: at the bottom edge the dock and צפי's bubble lie over the ✕
  await row.evaluate((e) => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(250);
  await row.locator('.item-del').click();
}
const seen = (loc) => loc.first().waitFor({ timeout: 6000 }).then(() => true, () => false);
const accept = async (page) => {
  await page.locator('.pc-accept').last().click();
  await page.locator('.plan-card.pc-applied, .plan-card.pc-rejected').last().waitFor();
};

// somebody in the iPhone app's planner who was never asked about the AI, with these places
// chosen. Only the app asks: the website does not (lib/ai-consent.js)
async function noAi(phone, BASE, places = []) {
  const page = await phone(null, { app: true }); const asked = [];
  await page.addInitScript(() => { try { localStorage.removeItem('tm_ai_ok'); } catch { /* about:blank */ } });
  page.on('response', (r) => { if (r.request().method() === 'POST' && MODEL_ROUTES.test(new URL(r.url()).pathname) && r.status() !== 428) asked.push(`${r.status()} ${r.url()}`); });
  await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard && document.querySelector('.pc-w')); await page.waitForTimeout(600);
  await page.evaluate((list) => list.forEach((d) => PlanWizard.add(d)), places);
  if (places.length) await page.locator('#ai-full').waitFor();
  return { page, asked };
}
// nothing of theirs went to the model: no door to it opened, and no yes was written for them
async function untouched(page, asked, db, must) {
  must(!asked.length, `נשלחה בקשה ל-AI אחרי "לא עכשיו": ${asked.join(', ')}`);
  const id = await page.evaluate(() => (JSON.parse(localStorage.getItem('tripmaker_user') || 'null') || {}).id);
  if (!id) return;
  const { rows: [u] } = await db.query('SELECT ai_ok FROM users WHERE id = $1', [id]);
  must(u && u.ai_ok !== true, 'נרשם אישור ל-AI למי שאמר "לא עכשיו"');
}

module.exports = [
  {
    name: 'chat-flight', said: 'צפי מציע טיסה, לוחצים אישור, והטיסה במסלול עם השעה והמספר',
    async run({ person, romeTrip, phone, open, route, has, ask, says, must, RECS }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      says('trip_recs_edit', 'תוסיף את הטיסה הביתה', { ...RECS, text: 'מצאתי טיסה ב-18:50.', actions: [{ ...ACT, kind: 'leg_set', leg: LEG() }] });
      await open(page, trip, '#recs');
      await ask(page, 'תוסיף את הטיסה הביתה');
      await page.locator('.pc-accept').last().waitFor();
      // answered on the bus, approved at home: the card outlives the page
      await open(page, trip, '#recs');
      await accept(page);
      must(await page.locator('.plan-card.pc-applied').count(), 'אחרי אישור הכרטיס אומר שהשינוי לא בוצע');
      const days = await route(page, trip);
      must(has(days[4], '18:50'), `ביום 4 אין טיסה ב-18:50: ${JSON.stringify(days[4])}`);
      must(has(days[4], 'LY 386') || has(days[4], 'LY386'), `הטיסה נכנסה בלי מספר הטיסה: ${JSON.stringify(days[4])}`);
    },
  },
  {
    name: 'chat-stops', said: 'צפי מציע להוסיף, להזיז ולמחוק תחנות; אישור עושה את שלושתם, וביטול מחזיר הכול',
    async run({ api, person, romeTrip, phone, open, route, has, ask, says, must, RECS, OP }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const { items } = await api(me, `/api/trips/code/${trip.share_code}`);
      const id = (t) => items.find((i) => i.title === t).id;
      const before = await route(page, trip);
      says('trip_recs_edit', 'תעשה לי סדר ביום 3', { ...RECS, text: 'סידרתי.', ops: [
        { ...OP, action: 'add', day_number: 3, time_label: '13:00', title: 'צהריים בטסטאצ׳ו', category: 'אוכל' },
        { ...OP, action: 'update', id: id('הפורום הרומי'), day_number: 3, time_label: '16:30' },
        { ...OP, action: 'delete', id: id('וילה בורגזה') }] });
      await open(page, trip, '#recs');
      await ask(page, 'תעשה לי סדר ביום 3');
      await accept(page);
      const days = await route(page, trip);
      must(has(days[3], '13:00', 'צהריים בטסטאצ׳ו'), `התחנה החדשה לא ביום 3: ${JSON.stringify(days[3])}`);
      must(has(days[3], '16:30', 'הפורום הרומי') && !has(days[1], 'הפורום הרומי'), `ההזזה לא קרתה: יום 1 ${JSON.stringify(days[1])}, יום 3 ${JSON.stringify(days[3])}`);
      must(!has(days[3], 'וילה בורגזה'), 'התחנה שנמחקה עדיין ביום 3');
      await open(page, trip, '#recs');
      await page.locator('.pc-undo').last().click();
      await page.locator('.plan-card.pc-undone').waitFor();
      const back = await route(page, trip);
      must(JSON.stringify(back) === JSON.stringify(before), `ביטול לא החזיר את המסלול: ${JSON.stringify(back)}`);
    },
  },
  {
    name: 'chat-undo-flight', said: 'צפי מוחק טיסה, מבטלים, והטיסה חוזרת כמו שהייתה, עם המספר והמושב',
    async run({ api, person, romeTrip, phone, open, ask, says, must, RECS, OP }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const get = async () => (await api(me, `/api/trips/code/${trip.share_code}`)).items.find((i) => /טיסה/.test(i.title));
      const leg = await get();
      await api(me, `/api/trips/code/${trip.share_code}/items/${leg.id}`, { method: 'PATCH', body: { transit: { mode: 'flight', from: { code: 'TLV' }, to: { code: 'FCO' }, dep: '06:10', arr: '09:20', number: 'LY 381', seat: '14C' } } });
      says('trip_recs_edit', 'תוריד את הטיסה הלוך', { ...RECS, text: 'הורדתי.', ops: [{ ...OP, action: 'delete', id: leg.id }] });
      await open(page, trip, '#recs');
      await ask(page, 'תוריד את הטיסה הלוך');
      await accept(page);
      must(!(await get()), 'אחרי אישור הטיסה עדיין במסלול');
      await page.locator('.pc-undo').last().click();
      await page.locator('.plan-card.pc-undone').waitFor();
      const back = await get();
      must(back, 'הביטול לא החזיר את הטיסה');
      must(back.transit && back.transit.number === 'LY 381' && back.transit.seat === '14C', `הטיסה חזרה בלי הפרטים שלה (מספר, מושב): ${JSON.stringify(back.transit)}`);
    },
  },
  {
    name: 'chat-place-card', said: 'צפי ממליץ על מקום, לוחצים הוספה, והוא ביום שהמסך אמר',
    async run({ person, romeTrip, phone, open, route, has, ask, says, must, RECS }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      says('trip_recs_edit', 'איפה אוכלים פסטה', { ...RECS, text: 'הנה אחד.', cards: [{ title: 'רושולי', place_query: 'Roscioli, Rome, Italy', blurb: 'קרבונרה.', category: 'אוכל', duration: 'שעה', cost: '₪₪', time: '13:30', area: 'רומא' }] });
      await open(page, trip, '#recs');
      await ask(page, 'איפה אוכלים פסטה');
      await page.locator('.rec-add').first().click();
      await page.locator('.wc-day[data-day="3"]').click();
      await page.locator('.wc-confirm').click();
      const said = await page.locator('.rec-added').first().innerText();
      const day = (said.match(/\d+/) || [])[0];
      const days = await route(page, trip);
      must(has(days[day], 'רושולי'), `כתוב "${said}" ואין שם רושולי: ${JSON.stringify(days)}`);
    },
  },
  {
    name: 'chat-everything-else', said: 'מלון, תזכורת, תקציב ותאריכים שצפי מציע נכנסים כל אחד לדף שלו',
    async run({ api, person, romeTrip, phone, open, ask, says, must, plus, RECS }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      says('trip_recs_edit', 'סגרנו את Hotel Artemide', { ...RECS, text: 'רשמתי.', actions: [
        { ...ACT, kind: 'hotel_add', name: 'Hotel Artemide', night_start: 1, night_end: 3, status: 'booked', price_total: 2400 },
        { ...ACT, kind: 'budget_set', total: 9000, currency: 'EUR', travelers: 2 },
        { ...ACT, kind: 'moment_add', moment: { kind: 'activity', title: 'כניסה לקולוסיאום', local_time: `${plus(31)}T12:00`, tz: 'Europe/Rome', lead_minutes: 60, details: {}, docs: [], hotel: null } }] });
      await open(page, trip, '#recs');
      await ask(page, 'סגרנו את Hotel Artemide');
      await accept(page);
      await open(page, trip, '#hotels');
      must(await seen(page.locator('.tp-body').getByText('Hotel Artemide')), 'המלון לא בדף המלונות');
      await open(page, trip, '#moments');
      const alarm = page.locator('.mo-alarm', { hasText: 'כניסה לקולוסיאום' }).first();
      must(await seen(alarm), 'התזכורת לא בדף התזכורות');
      must(/11:00/.test(await alarm.innerText()), `התזכורת לשעה לפני 12:00 לא מראה 11:00: ${(await alarm.innerText()).replace(/\s+/g, ' ')}`);
      const t = await api(me, `/api/trips/code/${trip.share_code}`);
      must(t.budget && +t.budget.total === 9000 && t.budget.currency === 'EUR', `התקציב לא נשמר: ${JSON.stringify(t.budget)}`);
    },
  },
  {
    name: 'plan-chat-approve', said: 'בטיול שעוד מתוכנן, אישור על הצעה בשיחת התכנון נכנס למסלול',
    async run({ person, romeTrip, phone, open, route, has, says, must, sleep, TURN, OP }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me, { draft: true, plan_state: { stage: 'done', mode: 'manual' } }); const page = await phone(me);
      says('plan_turn', 'תוסיף ג׳לטו ביום 2', { ...TURN, text: 'מציע ג׳לטו ב-16:00. מאשרים?', ops: [{ ...OP, action: 'add', day_number: 2, time_label: '16:00', title: 'ג׳לטו בנבונה', category: 'אוכל' }] });
      await open(page, trip, '#plan');
      const box = page.locator('.page-chat textarea:visible, #plan-input:visible, textarea.cp-input:visible').first();
      await box.fill('תוסיף ג׳לטו ביום 2');
      await page.locator('.cp-send:visible').first().click();
      await page.locator('.pc-accept').last().click();
      await page.locator('.plan-card.pc-applied').last().waitFor();
      await sleep(400);
      const days = await route(page, trip);
      must(has(days[2], '16:00', 'ג׳לטו בנבונה'), `אחרי אישור התחנה לא ביום 2: ${JSON.stringify(days[2])}`);
    },
  },
  {
    name: 'stop-delete', said: 'תחנה שנמחקה לא חוזרת אחרי טעינה, וביטול מחזיר אותה לתמיד',
    async run({ person, romeTrip, phone, open, route, has, onDay, must, sleep, hold }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip); await onDay(page, 1);
      await tapDelete(page, 'קולוסיאום');
      await page.locator('.tm-undo .tu-act').click();
      await sleep(900);
      let days = await route(page, trip);
      must(has(days[1], '12:00', 'קולוסיאום'), `אחרי ביטול וטעינה התחנה איננה: ${JSON.stringify(days[1])}`);
      await onDay(page, 1);
      await tapDelete(page, 'קולוסיאום');
      await sleep(700); // and the page is left while "ביטול" is still up, as people do
      // the new load is quicker than the delete: the server still has the stop when it answers
      const free = await hold("SELECT 1 FROM trip_items WHERE trip_id = $1 AND title = 'קולוסיאום' FOR UPDATE", [trip.id]);
      try { days = await route(page, trip); } finally { await free(); }
      must(!has(days[1], 'קולוסיאום'), 'התחנה שנמחקה חזרה אחרי טעינה');
      await sleep(800); await page.evaluate(() => sessionStorage.clear());
      days = await route(page, trip);
      must(!has(days[1], 'קולוסיאום'), 'התחנה נעלמה מהמסך ונשארה בטיול');
    },
  },
  {
    name: 'guide-trip', said: 'הכפתור במדריך פותח את המסלול שלו כטיול לעריכה, בלי הרשמה ובלי שאלות, ולחיצה שנייה מחזירה לאותו טיול',
    async run({ phone, route, onDay, open, must, sleep, BASE, db }) {
      const page = await phone(null);
      // a reader who was never asked about the AI: nothing here may ask
      await page.addInitScript(() => { try { localStorage.removeItem('tm_ai_ok'); } catch { /* about:blank */ } });
      const press = async () => {
        await page.goto(`${BASE}/destinations/rome`);
        await page.locator('.guide-quick a[data-guide-trip]').first().click();
        await page.waitForURL(/\/trip\/\d{6}/, { timeout: 15_000 });
        await page.locator('.cal-day-list .cal-devt[data-item]').first().waitFor();
        return page.url().match(/\/trip\/(\d{6})/)[1];
      };
      const code = await press();
      await sleep(2600);
      must(!(await page.locator('.modal-backdrop:visible, .ask-backdrop:visible').count()), 'על הטיול שנפתח יש חלון');
      const trip = { share_code: code };
      const { rows: [made] } = await db.query('SELECT t.days, count(i.id)::int AS stops, count(i.lat)::int AS pins, count(DISTINCT i.day_number)::int AS full FROM trips t JOIN trip_items i ON i.trip_id = t.id WHERE t.share_code = $1 GROUP BY t.days', [code]);
      must(made && made.full === made.days, `יש ${made?.days} ימים, ורק ב-${made?.full} מהם יש תחנות`);
      must(made.pins === made.stops, `${made.stops - made.pins} תחנות בלי מקום על המפה`);
      const days = await route(page, trip);
      must(Object.keys(days).length === made.days && Object.values(days).every((d) => d.length), 'יום בלי תחנות על המסך');
      await onDay(page, 1);
      const first = page.locator('.cal-day-list .cal-devt[data-item]').first();
      await first.click(); await page.locator('.sm-edit').click(); await page.locator('.se-save').waitFor();
      await page.locator('#se-time').fill('08:10');
      await page.locator('.se-save').click(); await sleep(1200);
      await open(page, trip); await onDay(page, 1);
      must(/08:10/.test(await first.innerText()), `שינינו שעה ל-08:10, ואחרי טעינה כתוב "${(await first.innerText()).replace(/\s+/g, ' ')}"`);
      const again = await press();
      must(again === code, 'לחיצה שנייה במדריך פתחה עוד עותק במקום הטיול שכבר ערכנו');
    },
  },
  {
    name: 'no-ai-guide', said: 'באפליקציה, מי שאומר "לא עכשיו" ל-AI בתכנון מקבל מסלול מוכן ליעד שבחר, שנפתח מיד, ושום דבר לא נשלח ל-AI',
    async run({ phone, route, look, must, sleep, BASE, db }) {
      const { page, asked } = await noAi(phone, BASE, [{ name: 'צרפת', country: 'צרפת', cc: 'fr', lat: 46.6, lon: 2.4 }]);
      await page.locator('#ai-full').click();
      await page.locator('#ai-ask .ask-no').click();
      const card = page.locator('.pc-route');
      await card.first().waitFor();
      await sleep(500); await look(page, 'offer');
      must(/פריז/.test(await card.first().innerText()), `המסלול שהוצע לצרפת: ${await card.first().innerText()}`);
      must(!(await page.locator('#ai-full').isVisible()), 'כפתור הבנייה עם AI נשאר על המסך אחרי "לא עכשיו"');
      await page.locator('.pc-ready-go').click();
      await page.waitForURL(/\/trip\/\d{6}/, { timeout: 15_000 });
      await page.locator('.cal-day-list .cal-devt[data-item]').first().waitFor();
      await sleep(2600); await look(page, 'trip');
      must(!(await page.locator('.modal-backdrop:visible, .ask-backdrop:visible').count()), 'על הטיול שנפתח יש חלון');
      const days = await route(page, { share_code: page.url().match(/\/trip\/(\d{6})/)[1] });
      must(Object.keys(days).length === 4 && Object.values(days).every((d) => d.length), `לא כל הימים מלאים: ${JSON.stringify(days)}`);
      await untouched(page, asked, db, must);
      // the planner does not offer to go on with a draft of a trip that was made
      await page.goto(`${BASE}/plan`); await sleep(900);
      must(!/טיוטה/.test(await page.locator('.pc-log').innerText()), 'הטיול נפתח, והתכנון עדיין מציע להמשיך מהטיוטה שלו');
    },
  },
  {
    name: 'no-ai-empty', said: 'באפליקציה, ליעד בלי מסלול מוכן "לא עכשיו" פותח טיול ריק שאפשר למלא ביד, בלי שום בקשה ל-AI, ומי שמתחרט עדיין יכול לבנות איתו',
    async run({ phone, open, onDay, look, must, sleep, BASE, db }) {
      const { page, asked } = await noAi(phone, BASE, [{ name: 'נאפולי', country: 'איטליה', cc: 'it', lat: 40.85, lon: 14.27 }]);
      await page.locator('#ai-full').click();
      await page.locator('#ai-ask .ask-no').click();
      const go = page.locator('.pc-ready-go');
      await go.waitFor();
      await sleep(500); await look(page, 'offer');
      must(await go.innerText() === 'לפתוח טיול ריק' && !(await page.locator('.pc-route').count()), 'לנאפולי אין מסלול מוכן, והוצע אחד');
      // the way back is their own tap, and it asks once
      await page.locator('.pc-w [data-do="ai"]').click();
      await page.locator('#ai-ask .ask-no').click();
      must(await go.isVisible() && (await page.locator('.pc-ready-go').count()) === 1, 'אחרי "לא עכשיו" שני אין דרך להמשיך');
      await go.click();
      await page.waitForURL(/\/trip\/\d{6}/, { timeout: 15_000 });
      const trip = { share_code: page.url().match(/\/trip\/(\d{6})/)[1] };
      await page.locator('.day-add-row').first().waitFor();
      await sleep(3000); await look(page, 'trip');
      must(!(await page.locator('.ask-backdrop:visible').count()), 'הטיול הריק פתח שוב את השאלה על ה-AI');
      must(!(await page.locator('.dr-block:visible').count()), `ביום ריק מופיעות המלצות AI: ${await page.locator('.dr-block').first().innerText().catch(() => '')}`);
      await onDay(page, 2);
      await page.locator('.day-add-row[data-day="2"]').first().click();
      await page.locator('#se-title').waitFor();
      await sleep(400); await look(page, 'add');
      await page.locator('#se-title').fill('פיצה ב-Da Michele');
      await page.locator('.se-save').click(); await sleep(1200);
      await open(page, trip); await onDay(page, 2);
      must(/Da Michele/.test(await page.locator('.cal-day-list').innerText()), 'התחנה שהוספנו ביד לא במסלול אחרי טעינה');
      await untouched(page, asked, db, must);
    },
  },
  {
    name: 'no-ai-typed', said: 'באפליקציה, מי שמסרב ל-AI אחרי שכתב משפט לא נשאל שוב על אותו משפט, והיעד והימים שכתב נקלטים',
    async run({ phone, look, must, sleep, BASE, db }) {
      const { page, asked } = await noAi(phone, BASE);
      await page.locator('#f-dest-search').fill('שבועיים בתאילנד עם חברים');
      await page.keyboard.press('Enter');
      await page.locator('#ai-ask .ask-no').click();
      await page.locator('.pc-route').first().waitFor();
      await sleep(500); await look(page, 'offer');
      must(!(await page.locator('#ai-ask').count()), 'נשאלה שאלה שנייה על אותו משפט');
      const said = await page.locator('.pc-log').innerText();
      must(/תאילנד/.test(said) && /14 יום/.test(said) && !/חיי לילה/.test(said), `לא נקלט מה שנכתב: ${said.slice(-200)}`);
      await untouched(page, asked, db, must);
      // a sentence it cannot read without the AI: says so, and still does not ask
      await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(600);
      await page.locator('.pc-chip', { hasText: 'מתחילים מחדש' }).click({ timeout: 3000 }).catch(() => {});
      await page.locator('#f-dest-search').fill('לאן הכי כדאי לטוס השנה?');
      await page.keyboard.press('Enter');
      await page.locator('.pc-b', { hasText: 'לא הבנתי לאן' }).waitFor();
      must(!(await page.locator('#ai-ask').count()), 'משפט חדש פתח שוב את השאלה על ה-AI');
      await untouched(page, asked, db, must);
    },
  },
  {
    name: 'web-no-question', said: 'באתר אף אחד לא נשאל על ה-AI: "לבנות את הטיול" בונה, גם למי שלחץ פעם "לא עכשיו", והאפליקציה עדיין שואלת את אותו אדם',
    async run({ phone, look, says, must, sleep, BASE, db }) {
      says('trip_prompt_destinations', 'בתקציב נמוך', { destinations: [{ name: 'יפן', country: 'יפן' }] });
      const page = await phone(null); const answers = []; let building = false;
      page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/plan/build')) building = true; });
      page.on('response', (r) => { if (r.request().method() === 'POST' && MODEL_ROUTES.test(new URL(r.url()).pathname)) answers.push(`${r.status()} ${new URL(r.url()).pathname}`); });
      await page.addInitScript(() => { try { if (!sessionStorage.old) { sessionStorage.old = 1; localStorage.removeItem('tm_ai_ok'); localStorage.setItem('tm_ai_no', String(Date.now() - 6e4)); } } catch { /* about:blank */ } });
      const asked = () => page.locator('#ai-ask').count();
      // a sentence on the home page, then one in the planner's chat, then the button
      await page.goto(BASE); await sleep(600);
      await page.locator('#search-input, .search-box input, input[type=search]').first().fill('שבוע ביפן עם ילדים בתקציב נמוך');
      await page.locator('button:visible').filter({ hasText: /בנו לי טיול/ }).first().click();
      await page.waitForURL(/\/plan/, { timeout: 15_000 });
      must(!(await asked()), 'המשפט בדף הבית פתח שאלה על ה-AI');
      await page.evaluate(() => { sessionStorage.removeItem('tripmaker_plan_intake'); localStorage.removeItem('tripmaker_plan_draft'); });
      await page.goto(`${BASE}/plan?${new URLSearchParams({ dest: 'נאפולי', cc: 'it', country: 'איטליה' })}`);
      await page.locator('.pc-w #ai-full').waitFor(); await sleep(400); await look(page, 'page');
      must(!(await page.locator('.pc-ready-go').count()), '"לא עכשיו" ישן עדיין מציע טיול בלי AI במקום לבנות');
      await page.locator('#ai-full').click();
      await page.waitForURL(/\/trip\/\d{6}/, { timeout: 15_000 });
      for (let i = 0; i < 40 && !building; i++) await sleep(250);
      await sleep(1500); await look(page, 'building'); // long enough for a refusal at the door to be back
      must(!(await asked()), 'הבנייה פתחה שאלה על ה-AI');
      must(building && !answers.some((a) => a.startsWith('428')), `ה-AI לא נתן לבנות: ${answers.join(', ')}`);
      // nothing is written as a yes, so the app asks them in its own words
      const me = await page.evaluate(() => ({ token: localStorage.getItem('tripmaker_token'), id: JSON.parse(localStorage.getItem('tripmaker_user')).id }));
      const okOf = async () => (await db.query('SELECT ai_ok FROM users WHERE id = $1', [me.id])).rows[0].ai_ok;
      must(await okOf() === null, 'בנייה באתר נרשמה כאישור, והאפליקציה לא תשאל');
      const read = (agent) => fetch(`${BASE}/api/ai/plan-chat-read`, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': agent, authorization: `Bearer ${me.token}` }, body: JSON.stringify({ message: 'שלום', known: {} }) }).then((r) => r.status);
      must(await read('TripMakerApp/1') === 428, 'האפליקציה שלחה ל-AI בלי לשאול');
      must(await read('Mozilla/5.0') !== 428, 'האתר מחזיק את ה-AI סגור');
      // switched off in the settings: that is their word, and it holds on the website too
      await db.query('UPDATE users SET ai_ok = false WHERE id = $1', [me.id]);
      must(await read('Mozilla/5.0') === 428, 'מי שכיבה את ה-AI בהגדרות, והאתר עדיין שולח');
    },
  },
  {
    name: 'place-over-draft', said: 'מי שהשאיר טיוטה ובא עם יעד חדש מהאתר מגיע ישר לכפתור הבנייה של היעד החדש',
    async run({ phone, look, must, sleep, BASE }) {
      const page = await phone(null);
      await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(600);
      await page.evaluate(() => { PlanWizard.add({ name: 'ניו יורק', country: 'ארצות הברית', cc: 'us', lat: 40.7, lon: -74 }); PlanWizard.touch(); });
      await sleep(900);
      await page.goto(`${BASE}/plan?${new URLSearchParams({ dest: 'פריז', cc: 'fr', country: 'צרפת' })}`);
      await page.locator('.pc-w #ai-full').waitFor();
      await look(page, 'page');
      const said = await page.locator('.pc-log').innerText();
      must(/פריז/.test(said) && !/ניו יורק/.test(said), `באנו עם פריז, והצ'אט מדבר על הטיוטה: ${said.slice(0, 200)}`);
      await page.locator('#ai-full').click();
      await page.waitForURL(/\/trip\//, { timeout: 15_000 });
    },
  },
  {
    name: 'request-over-draft', said: 'מי שהשאיר טיוטה ובא מדף באתר עם בקשה שלמה, הבקשה שלו נשלחת לצ\'אט ולא נעלמת',
    async run({ phone, look, must, sleep, BASE }) {
      const page = await phone(null);
      await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(600);
      await page.evaluate(() => { PlanWizard.add({ name: 'ניו יורק', country: 'ארצות הברית', cc: 'us', lat: 40.7, lon: -74 }); PlanWizard.touch(); });
      await sleep(900);
      await page.goto(`${BASE}/plan?${new URLSearchParams({ dest: '8 ימים באנדלוסיה: 2 לילות במלגה ולילה ברונדה', start: '2027-07-27', days: '8' })}`);
      await page.waitForFunction(() => /רונדה/.test(document.querySelector('.pc-log')?.innerText || ''), null, { timeout: 15_000 });
      await look(page, 'page');
      const said = await page.locator('.pc-log').innerText();
      must((await page.evaluate(() => PlanWizard.snapshot().start)) === '2027-07-27', 'התאריך שבא עם הבקשה לא נקלט');
      must(!/טיוטה שמורה/.test(said), `באנו עם בקשה, והצ'אט מציע את הטיוטה: ${said.slice(0, 200)}`);
    },
  },
  {
    name: 'itinerary-trip', said: 'הכפתור בדף של מסלול שפורסם פותח אותו כטיול של הקורא, בלי הפרטים הפרטיים של מי שנסע, ולחיצה שנייה מחזירה לאותו טיול',
    async run({ api, person, romeTrip, phone, route, look, must, sleep, BASE, db }) {
      const her = await person('נועה לוי'); const src = await romeTrip(her);
      const { rows: [s] } = await db.query("UPDATE trips SET is_public = true, day_names = jsonb_build_object('1', jsonb_build_object('t', 'קולוסיאום', 'a', (SELECT id FROM trip_items WHERE trip_id = trips.id AND title = 'קולוסיאום'))) WHERE share_code = $1 RETURNING id", [src.share_code]);
      await db.query("UPDATE trip_items SET cost = 90, transit = '{\"mode\":\"flight\",\"dep\":\"06:10\",\"booking\":\"SECRET\",\"seat\":\"14C\"}' WHERE trip_id = $1 AND title LIKE 'טיסה%'", [s.id]);
      // a word from its owner, and the public list is read again (lib/public-trips.js watch)
      await api(her, `/api/trips/${s.id}`, { method: 'PATCH', body: { is_public: true } }); await sleep(800);
      const page = await phone(null);
      await page.addInitScript(() => { try { localStorage.removeItem('tm_ai_ok'); } catch { /* about:blank */ } });
      const press = async (first) => {
        await page.goto(`${BASE}/itineraries/${s.id}`);
        if (first) { await sleep(600); await look(page, 'page'); }
        must(await page.locator('main a.btn-amber').count() === 1, 'בדף המסלול יש יותר מכפתור אחד');
        await page.locator('a[data-itin-trip]').first().click();
        await page.waitForURL(/\/trip\/\d{6}/, { timeout: 15_000 });
        await page.locator('.cal-day-list .cal-devt[data-item]').first().waitFor();
        return page.url().match(/\/trip\/(\d{6})/)[1];
      };
      const code = await press(true);
      await sleep(2600); await look(page, 'trip');
      must(code !== src.share_code, 'נפתח הטיול של מי שפרסם, ולא עותק');
      must(!(await page.locator('.modal-backdrop:visible, .ask-backdrop:visible').count()), 'על הטיול שנפתח יש חלון');
      const days = await route(page, { share_code: code });
      must(days[1].length === 3 && Object.keys(days).length === 4, `המסלול שנפתח: ${JSON.stringify(days)}`);
      const { rows: [t] } = await db.query("SELECT t.start_date, t.is_public, t.day_names, (SELECT json_agg(i) FROM trip_items i WHERE i.trip_id = t.id) AS items FROM trips t WHERE share_code = $1", [code]);
      must(!t.start_date && !t.is_public, 'העותק קיבל את התאריכים של מי שנסע, או פורסם');
      must(t.items.every((i) => i.cost == null) && !/SECRET|14C/.test(JSON.stringify(t.items)), 'מחיר, הזמנה או מושב של מי שנסע עברו לעותק');
      must(t.day_names['1'] && t.items.find((i) => i.id === t.day_names['1'].a)?.title === 'קולוסיאום', `שם היום לא עבר לתחנה שלו: ${JSON.stringify(t.day_names)}`);
      must(await press() === code, 'לחיצה שנייה פתחה עותק נוסף');
    },
  },
  {
    name: 'stop-edit', said: 'שעה, הערה ועלות ששמרנו בעריכת תחנה נשארות אחרי טעינה',
    async run({ person, romeTrip, phone, open, onDay, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const edit = async () => { await onDay(page, 2); await page.locator('.cal-devt[data-item]', { hasText: 'הוותיקן' }).first().click(); await page.locator('.sm-edit').click(); await page.locator('.se-save').waitFor(); };
      await open(page, trip); await edit();
      const face = () => page.locator('.se-time-wrap .tm-time > b').innerText();
      must(await face() === '10:00', `השעה בעריכה כתובה "${await face()}" ולא 10:00`);
      await page.locator('#se-time').fill('11:30');
      must(await face() === '11:30', `בחרנו 11:30 והשדה מראה "${await face()}"`);
      await page.locator('.se-more > summary').click();
      await page.locator('#se-note').fill('כניסה מהצד הצפוני');
      await page.locator('#se-cost').fill('90');
      must(await seen(page.locator('.se-scope-field')), 'כתבנו עלות, ואין איפה לבחור אם היא משותפת');
      await page.locator('.se-save').click(); await sleep(1200);
      await open(page, trip); await edit();
      await page.locator('.se-more > summary').click();
      const now = [await page.locator('#se-time').inputValue(), await page.locator('#se-note').inputValue(), await page.locator('#se-cost').inputValue()];
      must(now.join('|') === '11:30|כניסה מהצד הצפוני|90', `אחרי טעינה חזר: ${now.join(' | ')}`);
    },
  },
  {
    name: 'flight-delete-undo', said: 'טיסה עם תזכורת נמחקת ומוחזרת, והתזכורת עדיין שם',
    async run({ api, person, romeTrip, phone, open, onDay, must, sleep, plus }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const base = `/api/trips/code/${trip.share_code}`;
      const leg = (await api(me, base)).items.find((i) => /טיסה/.test(i.title));
      await api(me, `${base}/items/${leg.id}`, { method: 'PATCH', body: { transit: { mode: 'flight', from: { code: 'TLV' }, to: { code: 'FCO' }, dep: '06:10', arr: '09:20', number: 'LY 381' } } });
      const offer = (await api(me, `${base}/moments`)).suggestions.find((o) => o.kind === 'flight');
      await api(me, `${base}/moments`, { method: 'POST', body: { kind: 'flight', title: offer.title, local_time: `${plus(30)}T06:10`, tz: 'Asia/Jerusalem', lead_minutes: 180, details: offer.details || {}, source: { type: 'item', id: leg.id }, item_id: leg.id } });
      await open(page, trip); await onDay(page, 1);
      await tapDelete(page, 'LY 381');
      await page.locator('.tm-undo .tu-act').click();
      await sleep(1200);
      const back = (await api(me, base)).items.find((i) => i.transit && i.transit.number === 'LY 381');
      must(back, 'הטיסה לא חזרה עם המספר שלה');
      const { moments } = await api(me, `${base}/moments`);
      must(moments.some((m) => m.kind === 'flight'), 'הטיסה חזרה, אבל התזכורת שלה נעלמה');
    },
  },
  {
    name: 'stop-add', said: 'תחנה שמוסיפים ידנית נמצאת ביום ובשעה שנבחרו',
    async run({ person, romeTrip, phone, open, route, has, onDay, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip); await onDay(page, 2);
      await page.locator('.day-add-stop:visible').first().click();
      await page.locator('.das-manual').click();
      await page.locator('#se-title').fill('פיאצה נבונה');
      await page.locator('#se-time').fill('16:45');
      await page.locator('.se-save').click();
      await sleep(1500);
      const days = await route(page, trip);
      must(has(days[2], '16:45', 'פיאצה נבונה'), `התחנה לא ביום 2 ב-16:45: ${JSON.stringify(days)}`);
    },
  },
  {
    name: 'flight-details', said: 'מספר טיסה ושעה שכתבנו בכרטיס הטיסה (״נשמר״) נשארים, והשורה במסלול מתעדכנת',
    async run({ person, romeTrip, phone, open, route, has, onDay, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip); await onDay(page, 1);
      await page.locator('.cal-devt[data-ticon]').first().click();
      const sheet = page.locator('#transit-modal.open .tr-sheet');
      await sheet.locator('.tr-num input').fill('LY 381');
      await sheet.locator('.tr-clock input').first().fill('07:25');
      await page.waitForFunction(() => /נשמר/.test((document.querySelector('#transit-modal .tr-state') || {}).textContent || ''));
      await sleep(600);
      const days = await route(page, trip);
      must(has(days[1], '07:25', 'LY 381'), `אחרי טעינה השורה ביום 1 בלי הפרטים: ${JSON.stringify(days[1])}`);
    },
  },
  {
    name: 'reminder-rings', slow: 2, said: 'תזכורת שקבענו מצלצלת בדקה שכתובה עליה',
    async run({ S, db, person, romeTrip, phone, open, must, sleep, plus, pushes }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me, { startIn: 0 }); const page = await phone(me);
      // a phone that takes notifications, as the browser would have registered it
      const box = `/fcm/send/qa-${me.user.id}`;
      const keys = require('crypto').createECDH('prime256v1'); keys.generateKeys();
      await db.query('INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth) VALUES ($1, $2, $3, $4)', [me.user.id, `https://fcm.googleapis.com${box}`, keys.getPublicKey('base64url'), require('crypto').randomBytes(16).toString('base64url')]);
      await open(page, trip, '#moments');
      await page.locator('#mo-add:visible, #mo-first').first().click();
      const f = page.locator('#mo-form');
      await f.locator('input[name="title"]').fill('לאסוף את אמא');
      // the next whole minute that leaves time to fill the form, an hour's notice before it
      const ring = new Date(Math.ceil((Date.now() + 15_000) / 60_000) * 60_000);
      const event = new Date(+ring + 3600e3);
      await f.locator('input[name="date"]').fill(event.toLocaleDateString('en-CA', { timeZone: 'Asia/Jerusalem' }));
      await f.locator('input[name="time"]').fill(HHMM(event));
      await f.locator('select[name="tz"]').selectOption('Asia/Jerusalem').catch(() => {});
      await f.locator('.mo-leads .mo-chip', { hasText: 'שעה' }).first().click();
      const shown = (await f.locator('.mo-result').innerText()).replace(/\s+/g, ' ');
      must(shown.includes(HHMM(ring)), `הטופס מבטיח "${shown}" ולא ${HHMM(ring)}`);
      await f.locator('.mo-save').click();
      const card = page.locator('.mo-alarm', { hasText: 'לאסוף את אמא' }).first();
      await card.waitFor();
      must((await card.innerText()).includes(HHMM(ring)), `הכרטיס לא מראה את שעת הצלצול ${HHMM(ring)}: ${(await card.innerText()).replace(/\s+/g, ' ')}`);
      const mine = () => pushes().filter((l) => l.endsWith(box));
      must(!mine().length, 'התזכורת צלצלה כבר בשמירה');
      while (Date.now() < +ring + 20_000 && !mine().length) await sleep(500);
      must(mine().length, `עברו 20 שניות מ-${HHMM(ring)} ולא נשלחה התראה`);
      const late = (new Date(mine()[0].split(' ')[0]) - ring) / 1000;
      must(Math.abs(late) <= 15, `ההתראה נשלחה ${Math.round(late)} שניות מהשעה הכתובה`);
      await sleep(2500);
      must(mine().length === 1, `התזכורת צלצלה ${mine().length} פעמים`);
    },
  },
  {
    name: 'reminder-follows', said: 'תזכורת לטיסה מהמסלול: הטיסה זזה, והתזכורת זזה איתה',
    async run({ api, person, romeTrip, phone, open, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip, '#moments');
      await page.locator('.mo-offer').first().click();
      await page.locator('#mo-form .mo-save').click();
      const card = page.locator('.mo-alarm').first();
      await card.waitFor();
      must(/03:10/.test(await card.innerText()), `טיסה ב-06:10, 3 שעות לפני, והכרטיס לא מראה 03:10: ${(await card.innerText()).replace(/\s+/g, ' ')}`);
      const leg = (await api(me, `/api/trips/code/${trip.share_code}`)).items.find((i) => /טיסה/.test(i.title));
      await api(me, `/api/trips/code/${trip.share_code}/items/${leg.id}`, { method: 'PATCH', body: { time_label: '09:00' } });
      await sleep(500);
      await open(page, trip, '#moments');
      await card.waitFor(); await sleep(900);
      must(/06:00/.test(await card.innerText()), `הטיסה זזה ל-09:00 והתזכורת עדיין: ${(await card.innerText()).replace(/\s+/g, ' ')}`);
    },
  },
  {
    name: 'share-link', said: 'הקישור שהועתק נפתח אצל מי שלא מחובר, עם אותו מסלול',
    async run({ person, romeTrip, phone, open, route, has, must, sleep, BASE }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip);
      await page.locator('#tt-gear').click();
      await page.locator('.tt-share [data-share="copy-link"]').click();
      await sleep(600);
      const link = await page.evaluate(() => navigator.clipboard.readText());
      must(link.includes(trip.share_code), `מה שהועתק הוא לא קישור לטיול: "${link}"`);
      const other = await phone(null);
      await other.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
      await other.locator('.cal-day-list').first().waitFor();
      const days = await route(other, trip);
      must(has(days[1], 'קולוסיאום') && has(days[2], 'הוותיקן'), `אצל החבר המסלול שונה: ${JSON.stringify(days)}`);
    },
  },
  {
    name: 'invite', said: 'חבר שנכנס מקישור ההזמנה הוא בטיול, ומה שהוא מוסיף מופיע אצלי',
    async run({ api, person, romeTrip, phone, open, route, has, must, sleep, BASE }) {
      const me = await person('נועה לוי'); const friend = await person('דניאל כהן'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip);
      // alone, the way in is the חברים tab (the chip comes back with a second traveller)
      await page.locator('#tt-friends-btn').click(); await page.getByText('הזמנת חברים וניהול').first().click();
      await page.locator('#invite-copy').click();
      await sleep(600);
      const link = ((await page.evaluate(() => navigator.clipboard.readText())).match(/https?:\/\/\S+/) || [''])[0];
      const his = await phone(friend);
      await his.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
      await his.locator('.cal-day-list').first().waitFor();
      await sleep(1500);
      await his.reload();
      must(await his.locator('.day-add-stop').first().waitFor({ state: 'attached' }).then(() => true, () => false), 'החבר נכנס מההזמנה ולא יכול להוסיף תחנה');
      await api(friend, `/api/trips/code/${trip.share_code}/items`, { method: 'POST', body: { day_number: 3, time_label: '20:00', title: 'קוקטייל על הגג', category: 'חיי לילה' } });
      const days = await route(page, trip);
      must(has(days[3], 'קוקטייל על הגג'), 'מה שהחבר הוסיף לא מופיע אצלי');
      await page.locator('#participants-chip').click(); await sleep(700);
      must(await seen(page.locator('.modal-backdrop.open').getByText('דניאל')), 'החבר לא ברשימת המטיילים');
    },
  },
  {
    name: 'checklist', said: 'פריט שהוספנו וסימנו בצ׳קליסט נשאר מסומן',
    async run({ person, romeTrip, phone, open, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip, '#checklist');
      const add = page.locator('form:visible').filter({ has: page.locator('input[aria-label="פריט חדש"]') }).first();
      await add.locator('input').fill('מתאם לשקע');
      await add.locator('button').first().click();
      const mine = page.locator('.cl-check[aria-label*="מתאם לשקע"]').first();
      await mine.waitFor();
      await mine.click();
      await sleep(900);
      await open(page, trip, '#checklist');
      await sleep(500);
      const done = page.getByText('מתאם לשקע').first();
      must(await done.count(), 'הפריט שהוספנו איננו אחרי טעינה');
      must(await page.locator('.cl-check[aria-label*="מתאם לשקע"]').first().evaluate((b) => b.getAttribute('aria-pressed') === 'true' || /ביטול|בוצע/.test(b.getAttribute('aria-label').split(':')[0].replace('סימון כבוצע', '')) || !!b.closest('.done, .is-done')), 'הסימון נעלם אחרי טעינה');
    },
  },
  {
    name: 'hotel-booked', said: '"כבר הזמנתי" עם שם המלון סוגר את הלילות שנבחרו',
    async run({ person, romeTrip, phone, open, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip, '#hotels');
      await page.locator('.hg-have').first().click();
      await page.locator('#he-name').fill('Hotel Artemide');
      await page.locator('.hf-save').click();
      await sleep(1200);
      await open(page, trip, '#hotels');
      must(await seen(page.locator('.tp-body').getByText('Hotel Artemide')), 'המלון לא מופיע אחרי טעינה');
      must(!(await page.locator('.hp-night.is-gap').count()), 'כל הלילות נסגרו, והדף עדיין מראה לילות פתוחים');
    },
  },
  {
    name: 'expense', said: 'הוצאה משותפת נרשמת, ו"מי חייב למי" מראה את החוב הנכון',
    async run({ api, person, romeTrip, phone, open, must, sleep, db }) {
      const me = await person('נועה לוי'); const friend = await person('דניאל כהן'); const trip = await romeTrip(me);
      await db.query('INSERT INTO trip_participants (trip_id, user_id) VALUES ($1, $2)', [trip.id, friend.user.id]);
      const page = await phone(me);
      await open(page, trip, '#budget');
      // a finger quicker than the sheet's own focus keeps the field it chose
      await page.locator('.mx-fab').click({ trial: true });
      const at = await page.evaluate(async () => {
        document.querySelector('.mx-fab').click();
        for (let i = 0; i < 40 && !document.querySelector('#mx-what'); i++) await new Promise((r) => requestAnimationFrame(r));
        document.querySelector('#mx-what').focus(); await new Promise((r) => setTimeout(r, 300));
        return document.activeElement.id;
      });
      must(at === 'mx-what', 'התחלנו לכתוב על מה ההוצאה, והסמן קפץ לסכום');
      await page.locator('.mx-amt').first().fill('300');
      await page.locator('#mx-what').fill('ארוחת ערב');
      await page.locator('.hf-save').click();
      await sleep(1200);
      const his = await phone(friend);
      await open(his, trip, '#budget');
      must(await seen(his.locator('.tp-body').getByText('ארוחת ערב')), 'ההוצאה לא מופיעה אצל החבר');
      const text = (await his.locator('.tp-body').first().innerText()).replace(/\s+/g, ' ');
      must(/150/.test(text), `החוב של החבר הוא 150 ולא כתוב כך: ${text.slice(0, 200)}`);
    },
  },
  {
    name: 'dates-move', said: 'תאריכים חדשים נשמרים ומופיעים בכותרת ובימים',
    async run({ api, person, romeTrip, phone, open, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await open(page, trip);
      await page.locator('#dates-chip').click();
      await page.locator('.dp-nav').last().click(); await sleep(400);
      await page.locator('.dp-day', { hasText: /^10$/ }).first().click();
      await page.locator('#dates-save').click();
      await sleep(1300);
      const t = (await api(me, `/api/trips/code/${trip.share_code}`)).trip;
      await open(page, trip);
      const chip = await page.locator('#dates-chip').innerText();
      must(/10/.test(chip), `בחרנו יציאה ב-10 לחודש, והכותרת אומרת "${chip.trim()}" (${t.start_date})`);
      const first = await page.locator('.cds-btn[data-day="1"]').innerText();
      const want = new Date(`${String(t.start_date).slice(0, 10)}T12:00:00`).toLocaleDateString('he-IL', { weekday: 'narrow' });
      must(first.includes(want), `יום 1 יוצא ביום ${want}, ובסרגל הימים כתוב: ${first.replace(/\s+/g, ' ')}`);
    },
  },
  {
    name: 'copy-trip', said: 'שכפול הטיול נותן עותק עם כל מה שיש בו, גם פרטי הטיסה',
    async run({ api, person, romeTrip, phone, open, must }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const base = `/api/trips/code/${trip.share_code}`;
      const leg = (await api(me, base)).items.find((i) => /טיסה/.test(i.title));
      await api(me, `${base}/items/${leg.id}`, { method: 'PATCH', body: { transit: { mode: 'flight', from: { code: 'TLV' }, to: { code: 'FCO' }, dep: '06:10', arr: '09:20', number: 'LY 381', booking: 'X7K2P' } } });
      await open(page, trip);
      await page.locator('#tt-gear').click();
      await page.locator('.more-row[data-sub="export"]').click();
      await page.locator('.more-row', { hasText: 'שכפול הטיול' }).click();
      await page.waitForURL((u) => /\/trip\/\d+/.test(u.pathname) && !u.pathname.includes(trip.share_code), { timeout: 12_000 });
      const code = new URL(page.url()).pathname.split('/')[2];
      const copy = await api(me, `/api/trips/code/${code}`);
      must(copy.items.length === 7, `בעותק ${copy.items.length} תחנות מתוך 7`);
      const t = (copy.items.find((i) => /טיסה/.test(i.title)) || {}).transit;
      must(t && t.number === 'LY 381' && t.dep === '06:10', `בעותק הטיסה בלי הפרטים שלה: ${JSON.stringify(t)}`);
    },
  },
  {
    name: 'trip-delete', said: 'טיול שנמחק מהרשימה לא חוזר',
    async run({ person, romeTrip, phone, must, sleep, BASE }) {
      const me = await person('נועה לוי'); await romeTrip(me); const page = await phone(me);
      page.on('dialog', (d) => d.accept());
      await page.goto(`${BASE}/my`);
      await page.locator('.mt-more').last().click();
      await page.locator('.mt-act.danger').click();
      await sleep(700);
      const sure = page.locator('button:visible').filter({ hasText: /^(כן, )?(למחוק|מחיקה|מחיקת הטיול|כן)/ }).last();
      if (await sure.count()) await sure.click().catch(() => {});
      await sleep(1300);
      await page.reload(); await sleep(1500);
      must(!(await page.locator('.mt-link').count()), 'הטיול שנמחק עדיין ברשימה');
    },
  },
  {
    name: 'save-draft', said: 'אורח שבנה טיול נרשם ("שמירת הטיול"), והטיול בחשבון החדש עם כל התחנות',
    async run({ api, romeTrip, phone, open, route, has, must, sleep, BASE }) {
      const guest = await api(null, '/api/auth/guest', { method: 'POST' });
      const trip = await romeTrip(guest, { draft: true, plan_state: { stage: 'done', mode: 'manual' } }); const page = await phone(guest);
      await open(page, trip);
      await page.locator('button:visible', { hasText: 'שמירת הטיול' }).first().click();
      const modal = page.locator('.modal-backdrop.open, .auth-modal').first();
      await modal.waitFor();
      await sleep(500);
      const tab = page.locator('button:visible, a:visible').filter({ hasText: /הרשמה עם אימייל|עם אימייל|^הרשמה$/ }).first();
      if (await tab.count()) { await tab.click(); await sleep(400); }
      const name = page.locator('input[name="name"]:visible, #auth-name:visible').first();
      if (await name.count()) await name.fill('אורי טל');
      await page.locator('input[type="email"]:visible').first().fill(`qa-${Date.now()}@example.test`);
      await page.locator('input[type="password"]:visible').first().fill('Rome-2027-qa');
      await page.locator('form:visible button[type="submit"]').last().click();
      await sleep(3000);
      await page.goto(`${BASE}/my`); await sleep(1500);
      must(await page.locator('.mt-link, .my-next').count(), 'אחרי ההרשמה הטיול לא ב"הטיולים שלי"');
      const days = await route(page, trip);
      must(has(days[1], 'קולוסיאום') && has(days[4], 'טרווי'), `אחרי ההרשמה חסרות תחנות: ${JSON.stringify(days)}`);
    },
  },
  {
    name: 'double-tap', said: 'לחיצה כפולה על שמירה שומרת פעם אחת: תחנה, הוצאה, תזכורת',
    async run({ api, person, romeTrip, phone, open, onDay, must, sleep, plus }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const base = `/api/trips/code/${trip.share_code}`;
      // a quick thumb: the second tap lands about a tenth of a second after the first
      const twice = (sel) => page.locator(sel).first().evaluate((b) => new Promise((r) => { b.click(); setTimeout(() => { b.click(); r(); }, 110); }));
      await open(page, trip); await onDay(page, 2);
      await page.locator('.day-add-stop:visible').first().click();
      await page.locator('.das-manual').click();
      await page.locator('#se-title').fill('פיאצה נבונה');
      await twice('.se-save'); await sleep(1500);
      const stops = (await api(me, base)).items.filter((i) => i.title === 'פיאצה נבונה').length;
      must(stops === 1, `לחיצה כפולה הוסיפה את התחנה ${stops} פעמים`);
      await open(page, trip, '#budget');
      await page.locator('.mx-fab').click();
      await page.locator('.mx-amt').first().fill('80');
      await twice('.hf-save'); await sleep(1200);
      const spent = ((await api(me, base)).expenses || []).length;
      must(spent === 1, `לחיצה כפולה רשמה את ההוצאה ${spent} פעמים`);
      await open(page, trip, '#moments');
      await page.locator('#mo-add:visible, #mo-first').first().click();
      await page.locator('#mo-form input[name="title"]').fill('לצאת לשדה');
      await page.locator('#mo-form input[name="date"]').fill(plus(29));
      await page.locator('#mo-form input[name="time"]').fill('20:00');
      await twice('#mo-form .mo-save'); await sleep(1200);
      const set = (await api(me, `${base}/moments`)).moments.length;
      must(set === 1, `לחיצה כפולה יצרה ${set} תזכורות`);
    },
  },
  {
    name: 'one-trip', said: 'מי שלוחץ כמה פעמים על "לבנות את הטיול" מקבל טיול אחד, שלו, שמתחיל להיבנות; אם השמירה נכשלה, הכפתור עובד שוב',
    async run({ BASE, phone, db, must, sleep }) {
      const ready = async () => {
        const page = await phone(null); const sent = [];
        page.on('request', (r) => { if (r.method() === 'POST') sent.push(new URL(r.url()).pathname); });
        // a slow network: the guest takes a second and a half, long enough to press again
        await page.route('**/api/auth/guest', async (r) => { await sleep(1500); await r.continue(); });
        await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(800);
        await page.evaluate(() => PlanWizard.add({ name: 'נאפליו', country: 'יוון', cc: 'gr', lat: 37.56, lon: 22.8 }));
        return { page, count: (p) => sent.filter((s) => s === p).length, sent };
      };
      const press = (page, sel, waits) => page.locator(sel).evaluate(async (b, ms) => { b.click(); for (const w of ms) { await new Promise((r) => setTimeout(r, w)); b.click(); } }, waits);
      const booting = (page) => page.evaluate(() => getComputedStyle(document.getElementById('build-boot')).display !== 'none');

      for (const sel of ['#ai-full', '#go-manual']) {
        const { page, count, sent } = await ready();
        await press(page, sel, [110, 500]);
        must(sel !== '#ai-full' || await booting(page), 'אחרי הלחיצה לא רואים ששום דבר קורה');
        await page.waitForURL(/\/trip\//, { timeout: 15_000 });
        must(count('/api/auth/guest') === 1, `שלוש לחיצות פתחו ${count('/api/auth/guest')} אורחים`);
        must(count('/api/trips') === 1, `שלוש לחיצות פתחו ${count('/api/trips')} טיולים`);
        const code = new URL(page.url()).pathname.split('/')[2];
        const me = await page.evaluate(() => JSON.parse(localStorage.getItem('tripmaker_user')).id);
        const { rows: [t] } = await db.query('SELECT owner_id FROM trips WHERE share_code = $1', [code]);
        must(t && t.owner_id === me, 'הטיול שנפתח שייך לאורח אחר');
        if (sel === '#ai-full') {
          for (let i = 0; i < 40 && !sent.some((s) => s.endsWith('/plan/build')); i++) await sleep(250);
          must(sent.some((s) => s.endsWith('/plan/build')), 'הטיול נפתח, והבנייה לא התחילה');
        }
      }

      const { page, count } = await ready();
      await page.route('**/api/trips', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"שגיאת שרת"}' }) : r.continue()), { times: 1 });
      await press(page, '#ai-full', [110]);
      await page.locator('#retry-save').waitFor({ state: 'attached' });
      must(!(await booting(page)) && await page.locator('#ai-full').isEnabled(), 'השמירה נכשלה, והכפתור נשאר תפוס');
      await press(page, '#ai-full', [110]);
      await page.waitForURL(/\/trip\//, { timeout: 15_000 });
      must(count('/api/auth/guest') === 1, 'הניסיון השני פתח אורח חדש');
    },
  },
  {
    name: 'no-such-place', said: 'לא נפתח טיול למקום שלא קיים: צפי אומר שלא מצא אותו, והמקומות האמיתיים נשארים',
    async run({ phone, person, romeTrip, open, look, says, must, sleep, BASE, db, TURN, ask }) {
      const NAME = 'גיא כרמי';
      says('plan_chat_read', NAME, { destinations: [{ name: NAME, country: null }], days: 13, month: null, who: null, budget: null, pace: null, interests: [], reply: 'בשמחה, אתכנן לכם מסלול.' });
      says('real_places', NAME, { verdicts: [{ n: 1, verdict: 'not_place' }] });
      const page = await phone(null);
      const trips = async () => (await db.query('SELECT count(*)::int AS n FROM trips WHERE title LIKE $1 OR destination LIKE $1', [`%${NAME}%`])).rows[0].n;
      const dests = () => page.evaluate(() => PlanWizard.snapshot().destinations.map((d) => d.name).join());
      await page.goto(`${BASE}/plan`); await page.waitForFunction(() => window.PlanWizard); await sleep(600);
      // said to צפי in a sentence
      await page.locator('#f-dest-search').fill(`אני רוצה לעשות טיול ל${NAME} מתכנן שבוע וחצי עד 13 ימים`);
      await page.keyboard.press('Enter');
      await page.locator('.pc-b', { hasText: 'לא מצאתי מקום בשם' }).waitFor();
      await sleep(900); await look(page, 'said');
      must(await dests() === '', 'המקום שלא קיים נכנס ליעדים');
      must(!/בשמחה/.test(await page.locator('.pc-log').innerText()), 'צפי אמר "בשמחה" על מקום שלא קיים');
      // beside a real one, added as typed: the build refuses it by name and keeps the real one
      await page.evaluate((n) => { PlanWizard.add({ name: 'פרו', country: 'פרו', cc: 'pe', lat: -9, lon: -75 }); PlanWizard.add({ name: n, country: null, lat: null, lon: null }); PlanWizard.goStep(2); }, NAME);
      await page.locator('.pc-w #ai-full').click();
      await page.locator('.pc-b', { hasText: 'לא מצאנו מקום בשם' }).waitFor();
      await sleep(900); await look(page, 'refused');
      must(new URL(page.url()).pathname === '/plan' && await trips() === 0, 'נפתח טיול למקום שלא קיים');
      must(await dests() === 'פרו', `היעדים אחרי הסירוב: ${await dests()}`);
      await page.locator('.pc-w #ai-full').click();
      await page.waitForURL(/\/trip\//, { timeout: 15_000 });
      must(await trips() === 0, 'שם המקום שלא קיים נשאר בטיול');
    },
  },
  {
    name: 'phone-back', said: '"חזרה" של הטלפון סוגרת את מה שפתוח, ולא זורקת מהטיול',
    async run({ person, romeTrip, phone, open, onDay, must, sleep }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      const still = () => new URL(page.url()).pathname === `/trip/${trip.share_code}`;
      const cases = [
        ['כרטיס התחנה', async () => { await onDay(page, 2); await page.locator('.cal-devt[data-item]:not([data-ticon])').first().click(); }, '#stop-modal.open'],
        ['הוספת תחנה', async () => { await page.locator('.day-add-stop:visible').first().click(); }, '.day-add-card'],
        ['כרטיס הטיסה', async () => { await onDay(page, 1); await page.locator('.cal-devt[data-ticon]').first().click(); }, '#transit-modal.open'],
        ['בחירת התאריכים', async () => { await page.locator('#dates-chip').click(); }, '#dates-save'],
        ['לשונית המלונות', async () => { await page.locator('#hotels-btn').click(); }, '.page-hotels, .hp-night, .hg-have'],
      ];
      for (const [what, go, sel] of cases) {
        await open(page, trip);
        await go();
        await page.locator(sel).first().waitFor(); await sleep(700);
        await page.goBack().catch(() => {}); await sleep(900);
        must(still(), `${what} פתוח, לחצנו חזרה, ויצאנו מהטיול`);
        must(await page.locator(sel).first().waitFor({ state: 'hidden', timeout: 4000 }).then(() => true, () => false), `${what}: חזרה לא סגרה`);
      }
      // closed with its ✕, a window leaves nothing behind: from there one "back" leaves the tab,
      // and one more leaves the trip
      await open(page, trip);
      await page.locator('#hotels-btn').click(); await page.locator('.hg-have').first().waitFor(); await sleep(500);
      await page.locator('#itinerary-btn').click(); await sleep(700);
      await cases[0][1](); await page.locator('#stop-modal.open').waitFor(); await sleep(500);
      await page.locator('#stop-modal .modal-close').click(); await sleep(700);
      must(still(), 'סגירת הכרטיס ב-✕ יצאה מהטיול');
      await page.goBack().catch(() => {}); await sleep(900);
      must(!still(), 'אחרי שסגרנו כרטיס ב-✕, לחיצה אחת על חזרה לא עושה כלום');
      // and the same with a quick thumb: back while the card is still on its way out
      await open(page, trip);
      await cases[0][1](); await page.locator('#stop-modal.open').waitFor(); await sleep(600);
      await page.evaluate(() => { document.querySelector('#stop-modal .modal-close').click(); setTimeout(() => history.back(), 30); });
      await sleep(1500);
      must(!still(), 'חזרה מהירה אחרי ✕ נבלעת');
    },
  },
  {
    name: 'reminder-undo', said: 'תזכורת שנמחקה וחזרה בביטול נמצאת גם אחרי טעינה, באותה שעה',
    async run({ api, person, romeTrip, phone, open, must, sleep, plus }) {
      const me = await person('נועה לוי'); const trip = await romeTrip(me); const page = await phone(me);
      await api(me, `/api/trips/code/${trip.share_code}/moments`, { method: 'POST', body: { kind: 'other', title: 'לצאת לשדה', local_time: `${plus(29)}T20:00`, tz: 'Asia/Jerusalem', lead_minutes: 60 } });
      await open(page, trip, '#moments');
      await page.locator('.mo-alarm').first().click();
      await page.locator('.mo-del').click();
      await page.locator('.tm-undo .tu-act').click();
      await sleep(1200);
      await open(page, trip, '#moments');
      const card = page.locator('.mo-alarm', { hasText: 'לצאת לשדה' });
      must(await seen(card), 'אחרי ביטול וטעינה התזכורת איננה');
      must(/19:00/.test(await card.first().innerText()), `התזכורת חזרה בשעה אחרת: ${(await card.first().innerText()).replace(/\s+/g, ' ')}`);
    },
  },
];
