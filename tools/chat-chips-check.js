// The chips under צפי's message (lib/chat-chips.js): what the model offers is held to
// what a chip is, and a built trip gets edits from its own days. No network, no key.
const assert = require('assert');
const { cleanChips, editChips } = require('../lib/chat-chips');

const eq = (a, b, what) => assert.deepStrictEqual(a, b, `${what}: got ${JSON.stringify(a)}`);

// cleaning
eq(cleanChips(['מאשרים ✅', 'לשנות משהו', 'רוצה לשנות', 'רק את יום 3']), ['מאשרים', 'רק את יום 3'], 'emoji and empty chips');
eq(cleanChips(['שבועיים', 'שבועיים!', ' שבועיים ']), ['שבועיים'], 'duplicates');
eq(cleanChips(['א', 'ב', 'ג', 'ד']), ['א', 'ב', 'ג'], 'three at most');
eq(cleanChips(['תכננו לי בבקשה את כל היום השלישי מחדש עם יותר טבע']), [], 'too long for one line');
eq(cleanChips(['✨ להשלים את שאר הימים אוטומטית', '"10 ימים"']), ['10 ימים'], 'the page’s own chip, quotes');
eq(cleanChips(null), [], 'nothing');

// edits for a built trip
const trip = { days: 5 };
const day = (d, n, cat = 'אטרקציה') => Array.from({ length: n }, () => ({ day_number: d, category: cat }));
const busy = [...day(1, 3), ...day(2, 6), ...day(3, 5), ...day(4, 2), ...day(5, 1, 'נסיעה')];
eq(editChips({ trip, items: busy, hotels: [{ id: 1 }] }), ['פחות עמוס ביום 2', 'מסעדות טובות ליד המלון', 'מה עושים בערב?'], 'short trip, hotel');
eq(editChips({ trip, items: day(1, 2), hotels: [] }), ['איפה כדאי לישון?', 'מה עושים בערב?'], 'no hotel, nothing heavy');
const areas = [{ area: 'Thailand', from: 1, to: 4, cities: ['Bangkok'] }, { area: 'Thailand', from: 5, to: 12, cities: ['Chiang Mai'] }];
eq(editChips({ trip: { days: 12 }, items: day(6, 3), hotels: [], areas }), ['איפה כדאי לישון?', 'עוד יום ב-Chiang Mai'], 'longest area');
eq(editChips({ trip: { days: 8 }, items: day(2, 3), hotels: [{}] }), ['מסעדות טובות ליד המלון', 'יום רגוע באמצע הטיול'], 'a week in one place');
eq(editChips({ trip: { days: 15 }, items: [], hotels: [], areas: [{ area: 'שיאן ומרכז סין', from: 1, to: 5, cities: ['שיאן'] }, { area: 'שנגחאי ודלתת היאנגצה', from: 6, to: 15, cities: ['שנגחאי'] }] }), ['עוד יום בשנגחאי'], 'Hebrew city');
console.log('chat chips: cleaning and trip edits hold');

// the model's answer with a second one after it (routes/ai.js aiJson, Dec 15)
const { parseFirstJson } = require('../lib/first-json');
eq(parseFirstJson('{"text":"a}"}\n{"text":"b"}'), { text: 'a}' }, 'second answer after the first');
eq(parseFirstJson(' {"text":"a"} '), { text: 'a' }, 'a plain answer');
assert.throws(() => parseFirstJson('{"text":'), 'a cut answer still fails');

// a yes beside a proposal card that has its own אישור (routes/plan.js planTurn)
const { APPROVE } = require('../lib/chat-chips');
for (const c of ['מאשרים', 'מאשרים את הצמצום', 'כן, ביום 4', 'סבבה', 'לאשר את הפחתת העומס', 'אשרו הפחתת עומס']) assert(APPROVE.test(c), `approves: ${c}`);
for (const c of ['רק את יום 3', 'להשאיר את בנגקוק', 'כנרת ביום 2', 'משהו רגוע יותר']) assert(!APPROVE.test(c), `not a yes: ${c}`);

eq(cleanChips(['להשאיר את יום 3 כך', 'להשאיר את המסלול', 'להשאיר את בנגקוק', 'תוסיף את LunEur']), ['להשאיר את בנגקוק', 'תוסיף את LunEur'], 'chips that change nothing');
