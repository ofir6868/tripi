// תכנון — the planning chat of a draft trip.
//
// A trip created "with AI" opens on this conversation instead of on a finished
// itinerary. The AI plans the trip WITH the traveller: it asks the clarifying questions
// the wizard used to pop up, offers to build everything at once or step by step, and in
// the step-by-step path settles the areas, the flights and one or two anchors a day —
// writing stops into the draft as it goes, through the same structured ops, the same
// place verification and the same writer the smart editor uses (routes/ai.js).
//
// Two things the transcript is not trusted to carry:
// - the trip's planning memory (mode, stage, settled facts, the day→area split) lives in
//   trips.plan_state and is handed to the model whole on every turn, so a decision from
//   twenty messages ago is never "forgotten";
// - the conversation itself is stored server-side (trip_plan_messages), one row per turn,
//   so it survives a phone swap — and the ops the AI proposed are read back from the row
//   it proposed them in, never from the client.
//
// Every change the AI makes rides one card. The model decides, per turn, whether the
// card is a proposal (written on approval) or a fait accompli (written on the spot,
// with an undo): a change the travellers asked for in so many words, or a fact they
// handed over — a ticket, a booking — is done; its own initiative is proposed. There
// used to be a manual/automatic switch beside the composer for this, and the data
// showed it tapped back and forth by people trying to work out what it did.
//
// Beyond the stops, the AI changes the trip's hotels, budget and dates (lib/plan-actions.js)
// and reads the documents the travellers attach (lib/attachments.js) — a ticket fills in
// the flight, a confirmation becomes a hotel, and the AI says what it understood first.
//
// The moment the draft is published the tab becomes the recommendations chat, and
// every route here answers 409 — a saved trip is edited on its page, not planned.
const express = require('express');
const { MAX_TRIP_DAYS, LONG_TRIP_DAYS } = require('../lib/trip-length');
const chips = require('../lib/chat-chips');
const { randomUUID } = require('crypto');
const { pool } = require('../lib/db');
const { authRequired } = require('../lib/auth');
const { tripWithEditAuth, cleanPlanState, areasCoverTrip, tripPrefsBlock, PLAN_STAGES } = require('../lib/trips');
// a rewritten flight keeps what the traveller added by hand to the same airports
function legWithKept(t, handAdded) {
  if (!t) return null;
  const old = t.from && t.to ? handAdded.get(`${t.from.code}>${t.to.code}`) : null;
  if (!old) return cleanTransit(t);
  const mine = {};
  for (const k of ['carrier', 'number', 'booking', 'seat', 'baggage', 'notes', 'tickets']) if (old[k] != null) mine[k] = old[k];
  return cleanTransit({ ...t, ...mine, dep: t.dep || old.dep || null, arr: t.arr || old.arr || null });
}

const { cleanTransit } = require('../lib/transit');
const flights = require('../lib/flights');
const arrivalFit = require('../lib/arrival-fit');
const actions = require('../lib/plan-actions');
const { inTransaction } = require('../lib/guest');
const { lockTrip } = require('../lib/trip-lock');
const buildProgress = require('../lib/build-progress');
const { pinTrip } = require('../lib/pin-sweep');
const { keepAlive } = require('../lib/background');
const clock = require('../lib/trip-clock');
const moments = require('../lib/moments');
const tripForecast = require('../lib/trip-forecast');
const attachments = require('../lib/attachments');
const { dailyQuota, exhausted } = require('../lib/quota');
const ai = require('./ai');
const aiTools = require('../lib/ai-tools');
const connectors = require('../lib/connectors');
const videoPlaces = require('../lib/video-places');
const posthog = require('../lib/posthog');
const dayRecs = require('./day-recs');
const COUNTRIES = require('../public/js/countries.js');
const { convertCosts, tripCurrency, COST_RULE, COST_CURRENCY_FIELD } = require('../lib/stop-cost');

const router = express.Router();

// Every turn on the strong model. The first cut ran the clarifying and choosing turns
// on the weak tier (no place is named there), but the chat is one voice and the two
// tiers answered in noticeably different registers — the traveller met a duller
// planner exactly when the tone is set. Twenty strong turns a day is the budget for
// that: about the cost of one build. AI_MODEL_PLAN overrides the model.
const PLAN_MODEL = process.env.AI_MODEL_PLAN || ai.AI_MODEL_STRONG;
const planMeter = dailyQuota('plan', 20); // turns per user per day; AI_QUOTA_PLAN overrides
const AI_PLAN_MAX_MESSAGE = 400;
const PLAN_HISTORY = 12; // turns the model sees; the settled facts carry the rest
const THREAD_LIMIT = 80; // rows the client loads
// a single broad destination is split into areas only from this length on: below it
// the trip lives in one area (a 4-day Crete stays one area — the cities are a matter
// for the days, not a region split), so the areas stage has nothing to ask
const SPLIT_AREAS_FROM_DAYS = 6;

const SUGGEST_STEPS = 'שלב אחרי שלב 🪜';
const SUGGEST_ONCE = 'בבת אחת ✨';
// The fork of the whole conversation, and the two buttons under it already name the
// options — so the text does not describe them a second time. The long version spelled
// out what each way covers ("מהאזורים, דרך הטיסות ועד מה עושים בכל יום"), and on a phone
// it pushed the buttons themselves toward the fold: the first thing to read became a
// paragraph instead of a choice. One line, and the choice right under it.
const READY_TEXT = 'איך נבנה אותו? שלב אחרי שלב יוצא מדויק יותר — ותמיד אפשר לשנות.';

// A trip across several countries ("the big trip", South America) is never offered
// "בבת אחת": it goes straight from the clarifying round into the step-by-step path,
// one country at a time. A one-shot build of three countries hands one model turn
// three countries' worth of context, and the places it invents cluster exactly there
// (PLAYBOOK §3: the invented-place baseline is worst on secondary destinations).
// Step by step keeps each turn on one area, and the "fill the rest" build at the end
// is per-area anyway. The rule is enforced in code (build_now is dropped), not just
// asked of the model. Distinct countries, not distinct destinations: Prague + Vienna
// is two countries; Tokyo + Kyoto is one.
const SUGGEST_SPLIT = 'תציע חלוקה 🗺️';
// The opening question has to name the countries it is about. "מתחילים מהאזורים?"
// read as jargon on a three-country trip — the traveller could not tell which
// country was being asked about, or what an "area" was here.
const listNames = (names) => (names.length > 1
  ? `${names.slice(0, -1).join(', ')} ו${names[names.length - 1]}`
  : names[0] || '');
const stepwiseText = (names) => 'טיול בכמה מדינות בונים שלב אחרי שלב, מדינה בכל פעם. ' +
  `נתחיל מהחלוקה: כמה ימים בכל יעד ובאיזה סדר — ${listNames(names)}. יש לכם חלוקה בראש, או שאציע אחת?`;
function multiCountry(dests) {
  const ccs = new Set((dests || []).map((d) => COUNTRIES.ccByName(String((d && (d.country || d.name)) || '').trim())).filter(Boolean));
  return ccs.size >= 2;
}

// The moment the conversation stops being an opening round and becomes a trip. Until it
// lands, the trip page is a chat and nothing else — the itinerary is empty and there is
// nothing to recommend — so the page's dock waits behind a veil and arrives here, with a
// spark running its length (trip-pages.js). The AI says so itself, in a message of its
// own, and names the two ways on: the trip's own page, or another turn here.
// "The basics" are behind us once the conversation reaches the days: what kind of trip
// this is (clarify), how it gets built (choose), where the days go (areas) and how the
// trip is flown (flights) have all been answered. Not one stage earlier, and not because
// of how much was answered but because of what is ON SCREEN: areas and flights each have
// a card of their own in the chat, and a "we're done with the basics" underneath a card
// still waiting to be filled in contradicts it. By the days stage the itinerary also has
// something real in it — the flights are written as stops — so "go look at the route" is
// true when it is said. And not by stage alone: something must actually have been
// written down, since a trip can reach a stage with the model having settled nothing.
const SETTLED_STAGES = ['days', 'done'];
const basicsSettled = (state) => SETTLED_STAGES.includes(state.stage) && !!(state.facts.length || state.areas.length);
const BASICS_TEXT = 'קבענו את הבסיס! עכשיו מתחילים באמת — זה הזמן לצפות במסלול, לצפות בהמלצות ולקבוע תחנות. תמיד אפשר לחזור לכאן.';
const SUGGEST_CHAT_ON = "אני רוצה להמשיך בצ'אט";
// A tap on a card is written as the travellers' turn so the model hears it — it answers
// the decision, and the conversation moves on instead of stalling on a card that just
// got a tick. On screen, though, that line is a receipt for a button they watched
// themselves press, one bubble under the card that already shows the outcome. So it is
// marked as one and the chat doesn't paint it; the model reads it like any other turn.
const RECEIPT = { receipt: true };

// The turn the milestone lands on must not end on a question. What comes right under it
// hands the traveller the route and the choice of leaving the chat — and a question
// asked one bubble above that is a question walked away from, by the one who asked it.
// Where the milestone lands in practice — the flights card's confirmation — there is no
// model turn at all any more: the milestone IS the answer. This is for the other way in,
// a turn where the model takes the conversation to the days by itself; trailing question
// sentences are dropped from its text, and a turn that was nothing BUT a question is
// replaced by the line that closes the stage.
// The basics are in, so the free days' picks start here — not on a page the traveller
// has not opened yet. The pass reads the split and the flights that were just settled
// (routes/day-recs.js) and writes each day the moment it lands, so the itinerary they
// open seconds later is already filling in instead of starting from three skeletons a
// day when they get there. Fire and forget, and signed with the same signature the
// page's own request carries, so that request joins this pass instead of superseding
// it. A pass that fails leaves the day asking again from the page, as it does today.
function startDayRecs(trip, items, userId) {
  if (!process.env.OPENAI_API_KEY) return;
  try {
    dayRecs.regenerate(trip, {
      scope: 'auto',
      sig: dayRecs.planSignature(trip, items),
      ph: { distinctId: 'user_' + userId, traceId: randomUUID() },
    });
  } catch (err) {
    console.error('day-recs kickoff failed', err.message);
  }
}
const CLOSING_TEXT = 'זהו — הבסיס של הטיול סגור.';
const ENDS_IN_QUESTION = /\?[^\p{L}\p{N}]*$/u;
const WORDLESS = /^[^\p{L}\p{N}]*$/u;
function withoutTrailingQuestion(text) {
  const parts = String(text || '').trim().split(/(?<=[.!?…])\s+/);
  let end = parts.length;
  while (end > 0) {
    // an emoji of its own lands in a part of its own — it goes with the sentence it
    // belongs to, so a question's smiley is dropped with it and a statement's is kept
    let last = end;
    while (last > 0 && WORDLESS.test(parts[last - 1])) last--;
    if (last === 0 || !ENDS_IN_QUESTION.test(parts[last - 1])) break;
    end = last - 1;
  }
  return parts.slice(0, end).join(' ').trim() || CLOSING_TEXT;
}

const dayRange = (d, days) => Math.min(Math.max(parseInt(d, 10) || 1, 1), days);

// ---------- the thread ----------

const ROW_FIELDS = 'id, role, text, payload, created_at';
async function loadThread(tripId, q = pool) {
  const { rows } = await q.query(
    `SELECT ${ROW_FIELDS} FROM trip_plan_messages WHERE trip_id = $1 ORDER BY id DESC LIMIT $2`, [tripId, THREAD_LIMIT]
  );
  return rows.reverse();
}
// a chip that says what the traveller just said, word for word, is no next step
const sameWords = (a, b) => !!b && String(a).replace(/[\s.,!?׳'"״־–—-]+/g, '') === String(b).replace(/[\s.,!?׳'"״־–—-]+/g, '');

async function addMessage(client, tripId, userId, role, text, payload = {}) {
  const { rows } = await client.query(
    `INSERT INTO trip_plan_messages (trip_id, user_id, role, text, payload) VALUES ($1,$2,$3,$4,$5) RETURNING ${ROW_FIELDS}`,
    [tripId, userId, role, text, JSON.stringify(payload)]
  );
  return rows[0];
}
// A turn holds the state it read for as long as the model thinks, and a co-planner's turn,
// or the flights card, may have saved in the meantime: written whole, the slower turn put
// the older state back — a fact forgotten, a second set of flights laid beside the first
// (reproduced 2026-12-23). So a save writes what this request changed, over what is there now.
const readAs = new WeakMap(); // state object → the state as it was read
const remember = (state) => { readAs.set(state, JSON.parse(JSON.stringify(state))); return state; };
function mergeState(was, state, now) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const out = { ...now };
  for (const k of new Set([...Object.keys(was), ...Object.keys(state)])) {
    if (same(was[k], state[k])) continue;
    if (k === 'facts') {
      const [before, mine, theirs] = [was, state, now].map((x) => x.facts || []);
      out.facts = [...theirs.filter((f) => mine.includes(f) || !before.includes(f)), ...mine.filter((f) => !before.includes(f) && !theirs.includes(f))].slice(-24);
    } else if (state[k] === undefined) delete out[k];
    else out[k] = state[k];
  }
  return out;
}
async function saveState(client, tripId, state, { built = false } = {}) {
  // outside a transaction the lock below is gone before the write it is there for
  if (client === pool) return inTransaction(pool, (c) => saveState(c, tripId, state, { built }));
  const was = readAs.get(state);
  let claim = null; // a build running right now keeps its hold on the trip (building_at, rest_at)
  let rest = null;
  if (was) {
    const now = await lockTrip(client, tripId, 'plan_state');
    if (now) {
      claim = (now.plan_state || {}).building_at || null;
      rest = (now.plan_state || {}).rest_at || null;
      const merged = mergeState(was, state, cleanPlanState(now.plan_state));
      for (const k of Object.keys(state)) if (!(k in merged)) delete state[k];
      Object.assign(state, merged);
      remember(state);
    }
  }
  await client.query('UPDATE trips SET plan_state = $1 WHERE id = $2',
    [JSON.stringify({ ...state, ...(claim && !built ? { building_at: claim } : {}), ...(rest ? { rest_at: rest } : {}) }), tripId]);
}
const loadItems = (client, tripId) => client.query(
  'SELECT * FROM trip_items WHERE trip_id = $1 ORDER BY day_number, sort_order, id', [tripId]
).then((r) => r.rows);

// a write that found no trip to land on: it was deleted while the model was answering
const tripGone = (err) => !!err && err.code === '23503' && /trip_id/.test(String(err.constraint || err.detail || ''));

// a draft with edit rights, or nothing (the response is already written)
async function draftWithAuth(req, res) {
  const trip = await tripWithEditAuth(req, res);
  if (!trip) return null;
  if (!trip.is_draft) {
    res.status(409).json({ error: 'הטיול כבר נשמר — עורכים אותו בדף הטיול, וההמלצות ממשיכות בטאב ההמלצות' });
    return null;
  }
  trip.plan_state = remember(cleanPlanState(trip.plan_state));
  trip.dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  return trip;
}

// the draft, or a saved long trip whose build has run (see the build route)
async function longTripWithAuth(req, res) {
  const trip = await tripWithEditAuth(req, res);
  if (!trip) return null;
  trip.plan_state = remember(cleanPlanState(trip.plan_state));
  if (!trip.is_draft && !(trip.days > BUILD_WHOLE_MAX && trip.plan_state.stage === 'done')) {
    res.status(409).json({ error: 'הטיול כבר נשמר — עורכים אותו בדף הטיול, וההמלצות ממשיכות בטאב ההמלצות' });
    return null;
  }
  trip.dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  return trip;
}

// how long the first load waits for the clarifying question before opening without it
const OPENING_CLARIFY_MS = 12000;

// ---------- the opening turn: the clarifying round, without a model turn ----------
//
// The wizard's questions come from the same aiClarify the one-shot build uses — the
// prompt that learned (the hard way) to ask only about the route's structure. Here
// they open the conversation one at a time, as chips; the model takes over from the
// first reply.
// The wizard's trip opens on a route, not on a question (2026-11-16). Measured over the
// 45 days before: of 23 people who created a trip, 5 ever saw a built itinerary — the rest
// left one to six minutes in, mid-way through the clarify → flights → areas → choose
// round, before the chat had built anything. A trip nobody saw is a trip nobody comes
// back to. So a trip the wizard marked `autobuild` skips the clarifying round (and its
// twelve-second wait) and says it is building; the page starts the one-shot build at
// once (trip-plan.js), and the conversation becomes the way to change a finished route
// instead of the gate in front of one. Several countries too: the build is per area
// either way (routes/ai.js buildItinerary), which is what the step-by-step path bought.
const AUTOBUILD_TEXT = 'בונה לכם עכשיו מסלול מלא, יום אחרי יום — עוד רגע הוא מחכה בדף הטיול. אחר כך אפשר לשנות איתי כל דבר: להוסיף טיסות, להזיז ימים, להחליף מקומות.';

const holdsRoute = async (q, trip) => {
  const { rows: [{ n }] } = await q.query('SELECT count(*)::int AS n FROM trip_items WHERE trip_id = $1', [trip.id]);
  return n >= Math.max(trip.days, 1);
};

// The clarifying round's questions for a trip about to open its chat, or [] when it opens
// without one: a trip the wizard sent to be built, or a draft that already holds a route.
async function openingQuestions(trip, userId) {
  const state = trip.plan_state;
  if (state.autobuild || await holdsRoute(pool, trip)) return [];
  const broadSingle = trip.dests.length === 1 && (!trip.dests[0].country || trip.dests[0].country === trip.dests[0].name);
  let questions = [];
  if ((trip.dests.length >= 2 || broadSingle) && process.env.OPENAI_API_KEY) {
    // The traveller is watching this call: the chat has painted its first sentence and
    // is waiting for the question after it. A model that takes longer than this is not
    // worth the wait — the conversation opens without the question (the choose / areas
    // openings below need no model at all) and the model meets the trip on the first turn.
    let timer;
    questions = await Promise.race([
      ai.aiClarify({
        dests: trip.dests, from: 1, to: trip.days,
        interestList: state.interests, freeText: state.notes,
        ph: { distinctId: 'user_' + userId, traceId: randomUUID() },
      }).catch(() => []),
      new Promise((resolve) => { timer = setTimeout(() => resolve([]), OPENING_CLARIFY_MS); }),
    ]);
    clearTimeout(timer);
  }
  return questions;
}

async function openingMessage(client, trip, userId, questions = []) {
  const state = trip.plan_state;
  if (state.autobuild) {
    const where = listNames(trip.dests.map((d) => d.name)) || trip.destination;
    state.stage = 'choose';
    state.build = 'once';
    state.opened = true;
    // The trip was planned in a conversation with צפי on /plan: that conversation is the
    // start of this one, word for word, and צפי picks up from it instead of greeting the
    // traveller a second time. One thread from the first question to the last edit.
    const intake = state.intake || [];
    delete state.intake;
    const rows = [];
    for (const m of intake) {
      rows.push(await addMessage(client, trip.id, m.role === 'user' ? userId : null, m.role, m.text, m.role === 'ai' ? { intake: true } : {}));
    }
    // the chip is the way back in when the build could not run (quota, a dropped network):
    // one tap asks for the same build again
    // the first sentence is the one the chat paints before this lands (trip-plan.js openingHello)
    const text = intake.length
      ? AUTOBUILD_TEXT
      : `היי, זה צפי! מתכננים יחד את הטיול ל${where} — ${trip.days} ימים. ${AUTOBUILD_TEXT}`;
    rows.push(await addMessage(client, trip.id, null, 'ai', text, { suggestions: [SUGGEST_ONCE] }));
    await saveState(client, trip.id, state);
    return rows;
  }
  // A draft that already holds a route — a copy of someone's public trip, or one built
  // before the chat was ever opened — is past "how shall we build it": asking that, with
  // "שלב אחרי שלב / בבת אחת" under it, offered to build over a finished itinerary (QA walk,
  // Dec 15: a copied 4-day Rome opened on the fork). Such a chat opens where a build ends:
  // the trip is ready, and the conversation is the way to change it.
  if (await holdsRoute(client, trip)) {
    const where = listNames(trip.dests.map((d) => d.name)) || trip.destination;
    state.stage = 'done';
    state.build = 'once';
    state.basics = true;
    state.opened = true;
    const row = await addMessage(client, trip.id, null, 'ai',
      `היי, זה צפי! הטיול ל${where} כבר בנוי — ${trip.days} ימים. מה לשנות? אפשר לבקש ממני להוסיף טיסות, להזיז ימים או להחליף מקומות.`,
      { suggestions: chips.editChips({ trip, items: await loadItems(client, trip.id), hotels: await actions.loadHotels(client, trip.id), areas: state.areas }) });
    await saveState(client, trip.id, state);
    return row;
  }
  // "פרו, בוליביה וארגנטינה" — three destinations strung together with a ו each
  // ("פרו ובוליביה וארגנטינה") read as a list nobody had proofread
  const where = listNames(trip.dests.map((d) => d.name)) || trip.destination;
  const hello = `היי, זה צפי! מתכננים יחד את הטיול ל${where} — ${trip.days} ימים. `;
  let text, payload;
  if (questions.length) {
    state.stage = 'clarify';
    state.pending = questions.map((q) => ({ question: q.question, options: q.options, multi: !!q.multi }));
    const q = state.pending[0];
    text = hello + 'שאלה קטנה קודם: ' + q.question;
    payload = { suggestions: q.options.slice(0, 6), multi: q.multi };
  } else if (multiCountry(trip.dests)) {
    // no choice to make: several countries start on the areas step right away
    state.stage = 'areas';
    state.build = 'steps';
    text = hello + stepwiseText(trip.dests.map((d) => d.name));
    payload = { suggestions: [SUGGEST_SPLIT] };
  } else {
    state.stage = 'choose';
    text = hello + READY_TEXT;
    payload = { suggestions: [SUGGEST_STEPS, SUGGEST_ONCE] };
  }
  state.opened = true;
  const row = await addMessage(client, trip.id, null, 'ai', text, payload);
  await saveState(client, trip.id, state);
  return row;
}

// ---------- one turn ----------

const OP_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['action', 'id', 'day_number', 'time_label', 'title', 'note', 'place_query', 'category', 'area', 'cost', 'cost_currency'],
  properties: {
    action: { type: 'string', enum: ['add', 'update', 'delete'] },
    id: { type: ['integer', 'null'], description: 'update/delete: id של תחנה מהמסלול' },
    day_number: { type: ['integer', 'null'] },
    time_label: { type: ['string', 'null'], description: 'HH:MM, או null כשלא ידוע' },
    title: { type: ['string', 'null'], description: 'קצר בעברית' },
    note: { type: ['string', 'null'], description: 'טיפ פרקטי קצר בעברית' },
    place_query: { type: ['string', 'null'], description: 'השם באנגלית עם עיר ומדינה ("Nishiki Market, Kyoto, Japan"), רק למקום אמיתי וספציפי; אחרת null' },
    category: { type: ['string', 'null'] },
    area: { type: ['string', 'null'] },
    cost: { type: ['integer', 'null'] },
    cost_currency: COST_CURRENCY_FIELD,
  },
};

const TURN_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text', 'stage', 'build_now', 'approve_pending', 'commit', 'trip_ready', 'suggestions', 'facts', 'pending_questions', 'areas', 'flights', 'cards', 'ops', 'actions'],
  properties: {
    text: { type: 'string', description: 'מה שהמטיילים קוראים: עד 90 מילים, בלי רשימות ארוכות' },
    stage: { type: 'string', enum: PLAN_STAGES },
    build_now: { type: 'boolean', description: 'true רק כשבשלב choose בחרו לבנות הכול בבת אחת' },
    // this turn's ops/actions are done on the spot (true) or proposed for approval (false)
    commit: { type: 'boolean', description: 'true: ops/actions מתבצעים מיד (עם ביטול); false: מוצגים כהצעה לאישור' },
    approve_pending: { type: 'boolean', description: 'true כשהמטיילים מאשרים במילים את "הצעה ממתינה" (ואז ops ריק)' },
    trip_ready: { type: 'boolean', description: 'true כשהטיול מגובש: אזורים וטיסות סגורים ולרוב הימים יש עוגן. מפעיל הצעה להזמין חברים' },
    suggestions: { type: 'array', items: { type: 'string' }, description: '2-3 צ\'יפים: ההודעה הבאה שהכי סביר שהמטיילים ישלחו, במילים שלהם, עד 4 מילים. בלי פרטים שהם לא אמרו ושלא בדקתם (מספר טיסה, שעה, מחיר)' },
    facts: { type: 'array', items: { type: 'string' }, description: 'הזיכרון שלכם: הרשימה המלאה של מה שהוסכם או נודע, עד 20 שורות קצרות' },
    pending_questions: { type: 'array', items: { type: 'string' }, description: 'שאלות ההבהרה שעוד לא נענו' },
    areas: {
      type: 'array',
      description: '[] כשאין שינוי בחלוקה; אחרת החלוקה המלאה, רצף ימים בלי חורים',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['area', 'day_from', 'day_to', 'cities'],
        properties: {
          area: { type: 'string' },
          day_from: { type: 'integer' },
          day_to: { type: 'integer' },
          cities: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    cards: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'place_query', 'blurb', 'category', 'duration', 'cost', 'time', 'area'],
        properties: {
          title: { type: 'string', description: 'שם המקום בעברית, עד 50 תווים' },
          place_query: { type: 'string', description: 'השם הרשמי באותיות לטיניות, עיר, מדינה' },
          blurb: { type: 'string', description: 'משפט-שניים קונקרטיים עד 160 תווים' },
          category: { type: 'string', enum: ai.REC_CATS },
          duration: { type: 'string' },
          cost: { type: 'string', enum: ['חינם', '₪', '₪₪', '₪₪₪'] },
          time: { type: 'string', description: 'HH:MM או ריק' },
          area: { type: 'string', description: 'אחד משמות היעדים של הטיול, בדיוק' },
        },
      },
    },
    ops: { type: 'array', items: OP_SCHEMA },
    actions: { type: 'array', items: actions.ACTION_SCHEMA },
    // the flights card's opening values, and the ONLY thing the model is asked about
    // flights: which airports, on which day, through where. Never hours — it does not
    // know them, and a departure it made up is a flight somebody misses. Codes are
    // checked against public/js/airports.js; one that isn't there drops the whole plan
    // back to the one this server worked out from the trip itself.
    flights: {
      type: 'array',
      description: 'ההצעה לשדות התעופה לכרטיס הטיסות — רק בשלב flights ורק כשהכרטיס עוד לא מולא; אחרת []',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kind', 'day', 'from', 'to', 'via'],
        properties: {
          kind: { type: 'string', enum: ['out', 'inner', 'return'], description: 'out הלוך ביום 1, inner בין אזורים ביום המעבר, return חזור ביום האחרון' },
          day: { type: 'integer' },
          from: { type: 'string', description: 'קוד IATA אמיתי' },
          to: { type: 'string', description: 'קוד IATA אמיתי' },
          via: { type: 'array', items: { type: 'string' }, description: 'קונקשן רק כשזו באמת הדרך המקובלת' },
        },
      },
    },
  },
};

// the itinerary as the editor prompt shows it — id, day, clock, category, title, area
function itineraryLines(items, multiArea, trip = null) {
  return items.map((it) =>
    `#${it.id} | ${trip ? clock.dayLabel(trip, it.day_number) : `יום ${it.day_number}`} | ${it.time_label || '--:--'} | [${it.category || 'כללי'}] ${it.title}` +
    (multiArea && it.area ? ` | אזור: ${it.area}` : '') +
    (it.place_query ? ` | ${it.place_query}` : '')).join('\n') || '(המסלול עדיין ריק)';
}

// a proposed/applied change as one Hebrew line — for the card, and for the history the
// model reads back ("what did I propose last turn, and was it taken?")
function describeOp(op, byId) {
  const when = (o, cur) => {
    const d = o.day_number != null ? o.day_number : (cur ? cur.day_number : null);
    const t = o.time_label != null ? o.time_label : (cur ? cur.time_label : null);
    return d != null ? `יום ${d}${t ? ' · ' + t : ''}` : '';
  };
  if (op.action === 'add') return { kind: 'add', title: op.title, when: when(op), note: op.note || '' };
  const cur = byId.get(op.id);
  if (op.action === 'delete') return { kind: 'delete', title: cur ? cur.title : `#${op.id}`, when: cur ? when({}, cur) : '' };
  const changes = [];
  if (op.day_number != null && cur && op.day_number !== cur.day_number) changes.push(`ליום ${op.day_number}`);
  if (op.time_label != null && cur && op.time_label !== cur.time_label) changes.push(`לשעה ${op.time_label}`);
  if (op.title != null && cur && op.title !== cur.title) changes.push(`שם: ${op.title}`);
  if (op.place_query != null) changes.push('מקום אחר');
  if (op.note != null) changes.push('הערה');
  if (op.category != null && cur && op.category !== cur.category) changes.push(op.category);
  if (op.area != null && cur && op.area !== cur.area) changes.push(`אזור ${op.area}`);
  return { kind: 'update', title: cur ? cur.title : `#${op.id}`, when: cur ? when(op, cur) : '', changes };
}

function turnPrompt({ trip, items, state, side, history, pendingProposal, stepwise = false, services = [], tz = null }) {
  const dests = trip.dests;
  const areaNames = dests.length ? dests.map((d) => d.name) : [trip.destination].filter(Boolean);
  const multiArea = areaNames.length > 1;
  // a day→area split is worth discussing only when the trip has room for more than one
  // area: several destinations, or a single broad one long enough to move between regions
  const splitAreas = multiArea || trip.days >= SPLIT_AREAS_FROM_DAYS;
  const dates = trip.start_date ? `, מתאריך ${clock.isoOf(trip.start_date)}` : ' (בלי תאריכים עדיין)';
  const perDay = [];
  for (let d = 1; d <= trip.days; d++) perDay.push(items.filter((it) => it.day_number === d).length);

  const system =
`אתם צפי, המתכנן של TRIP MAKER: מטייל ישראלי ותיק שמכיר את ${ai.destDescFull(dests) || trip.destination} לעומק, ומדבר כמו חבר שמכיר את הדרך — חם, קצר וספציפי, בלי שיווק. אתם בונים עם המטיילים את הטיול שלהם בשיחה. עונים בעברית, פונים אליהם ברבים ("אתם"), ועל עצמכם בגוף ראשון בלשון זכר.

אתם לא רק ממליצים — אתם עושים. את הטיול משנים בעצמכם: תחנות דרך ops, ומלונות, תקציב, תאריכים ואורך, תזכורות ופרטי הטיול דרך actions. מה שאין לו פעולה (משתתפים, גלריה) נעשה בדף הטיול — אמרו את זה בפשטות. בכל תור: הצעה קונקרטית ולכל היותר שאלה אחת, ולא שואלים מה שכבר כתוב בהקשר. בקשה לשנות (שבת וכשרות, ילדים, יום מנוחה, עוד ימים באזור) נבנית באותו תור ומוצגת לאישור — לא שואלים לאיזה כיוון; כשחסר פרט — בוחרים ברירת מחדל סבירה ואומרים מה בחרתם. "תחליט אתה" היא הסמכה לבצע.

מתי שינוי מתבצע (commit):
- מיד (commit=true): מה שהמטיילים ביקשו במילים, "כן" על מה שהצעתם במילים בתור הקודם, ועובדה שמסרו (כרטיס, מלון שהזמינו, תקציב, תאריך, איפה הם עכשיו).
- כהצעה (commit=false): יוזמה שלכם, מחיקה או החלפה של מה שהמטיילים בחרו, ושינוי שנוגע ביותר מיום אחד. בנו את השינוי כבר עכשיו — כרטיס ההצעה הוא השאלה.
- text מספר בדיוק מה קרה: "הוספתי" רק כשזה ב-ops או ב-actions; facts הם זיכרון, לא שינוי בטיול.

שלבי התכנון (stage) — מתקדמים לפי הסדר, ותמיד עונים קודם על מה ששאלו:
${stepwise
    // several countries: no "all at once" fork — the clarifying round flows into the
    // areas step, and build_now is dropped in code too
    ? `- clarify: שואלים את שאלות ההבהרה שברשימה, אחת בתור, כלשונה ועם האפשרויות שלה; כשנגמרו — areas.
- טיול בכמה מדינות נבנה אזור אחרי אזור; מי שמבקש הכול בבת אחת מקבל משפט שמסביר למה, וממשיכים בשלב הנוכחי.`
    : `- clarify: שואלים את שאלות ההבהרה שברשימה, אחת בתור, כלשונה ועם האפשרויות שלה. כשנגמרו — choose, עם "${READY_TEXT}" ו-suggestions ["${SUGGEST_STEPS}", "${SUGGEST_ONCE}"].
- choose: "בבת אחת" (או כל ניסוח דומה) → build_now=true ו-text קצר שבונים; "שלב אחרי שלב" → areas.`}
- areas: ${splitAreas
    ? `מציעים חלוקה של הימים לאזורים (חבל ארץ שלנים בו, לא עיר ליום) ומחזירים אותה ב-areas — המטיילים רואים אותה על לוח ויכולים לשנות. כשהוסכם, או כשהכול באזור אחד — flights.`
    : `לטיול יש אזור אחד (${areaNames[0] || trip.destination}), אז ממשיכים ישר ל-flights.`}
- flights: המטיילים מקבלים כרטיס טיסות וממלאים בו את השעות. אתם מחזירים ב-flights רק את שדות התעופה המוצעים, ומשפט אחד שאפשר לשנות הכול בכרטיס; לא שואלים על טיסות בשיחה ולא יוצרים תחנות טיסה. כשהמטיילים עצמם שואלים על טיסות או מחירים — בכל שלב — בודקים בכלי ועונים.
- הזזת ימים בין אזורים בטיול שכבר יש בו תחנות: מחזירים רק את areas החדש, בלי ops לתחנות. זה מגיע למטיילים ככרטיס, ובאישור הימים שעברו אזור נבנים מחדש לפי החלוקה. ב-text אומרים אילו ימים ייבנו מחדש.
- days: אזור אחרי אזור, 1-2 עוגנים ליום (מקומות אמיתיים ומוכרים) לאישור; את השאר משלימים אוטומטית בסוף. ביום שהאזור מתחלף — תחנת נסיעה אחת.
- done: מציעים להשלים את שאר התחנות (יש לזה כפתור) או להמשיך לחקור.
בכל שלב, "מה יש ב…" או "איפה אוכלים" נענה ב-text ו-2-3 cards של מקומות. cards להצגה בלבד; תחנה נכנסת רק דרך ops.

suggestions: בקול של המטייל שפונה אליכם ("תוסיף את קניון פאי"), ספציפיים לטיול הזה. אחרי שאלה — התשובות הסבירות לה; ליד כרטיס הצעה (שיש לו כפתור אישור משלו) — חלופות קונקרטיות; כשהטיול בנוי — עריכות שימושיות בשמות ובימים שלו.

ops: day_number בין 1 ל-${trip.days}; category מתוך: ${ai.STOP_CATEGORIES.join(', ')}${multiArea ? `; area מתוך: ${areaNames.join(', ')}` : `; area תמיד "${areaNames[0] || trip.destination}"`}; ${COST_RULE}. ב-update — null בכל שדה שלא משתנה, ולא נוגעים בתחנות שלא התבקשו. כל מקום ב-ops או ב-cards קיים באמת ואתם בטוחים בשמו.
${actions.PROMPT_RULES(trip.days)}
${clock.PROMPT_RULES}
${attachments.PROMPT_RULES}
${aiTools.promptRules({ services })}`;

  const facts = state.facts.length ? state.facts.map((f) => `- ${f}`).join('\n') : '(עדיין אין)';
  const areasLine = state.areas.length
    ? state.areas.map((a) => `${a.area}: ימים ${a.from}-${a.to}${a.cities.length ? ` (${a.cities.join(', ')})` : ''}`).join(' | ')
    : '(טרם נקבעה)';
  const pending = state.pending.length
    ? state.pending.map((q) => `- ${q.question}${q.options.length ? ` [אפשרויות: ${q.options.join(' / ')}${q.multi ? ' — אפשר לבחור כמה' : ''}]` : ''}`).join('\n')
    : '(אין)';
  const turns = history.map((h) => `${h.role === 'user' ? 'מטיילים' : 'מתכנן'}: ${h.text}`).join('\n');

  const user =
`הטיול: "${trip.title}" — ${ai.destDescFull(dests) || trip.destination}, ${trip.days} ימים${dates}.
תיאור הטיול: ${trip.description || '(אין)'}
${clock.promptBlock(trip, { tz })}
${tripPrefsBlock(state, { facts: false })}שלב נוכחי: ${state.stage}.
מה שכבר הוסכם (facts):
${facts}
חלוקת האזורים: ${areasLine}${state.shape === 'outline' ? '\nצורת הטיול: שלד של טיול ארוך — קטעים ונקודות ציון, ושאר הימים פתוחים לאלתור בכוונה. לא ממלאים ימים פתוחים מיוזמתכם; קטע מפרטים יום אחרי יום כשהמטיילים מבקשים (בדף הטיול יש לכל קטע "לתכנן את הימים").' : ''}
שאלות הבהרה שטרם נשאלו:
${pending}
המסלול הנוכחי (כל שורה: #מזהה | יום | שעה | [קטגוריה] כותרת | מקום):
${itineraryLines(items, multiArea, trip)}
עומס (תחנות ליום): ${perDay.map((c, i) => `${i + 1}:${c}`).join(' ')}
${actions.contextLines(side && side.hotels, side && side.budget, side)}
הצעה ממתינה: ${pendingProposal || '(אין)'}

השיחה האחרונה:
${turns}`;
  return { system, user };
}

// what the history shows the model about an AI turn beyond its text: the fate of the
// changes it carried
function historyLine(row) {
  const p = row.payload || {};
  if (row.role === 'user' || !Array.isArray(p.changes) || !p.changes.length) return row.text;
  // the model must hear WHY a change did not land, or it tells the travellers it did
  const already = p.decision === 'applied' && p.applied && p.applied.already
    && !(p.applied.added || p.applied.updated || p.applied.removed || p.applied.actions);
  const fate = already ? 'כבר היה כך בטיול'
    : ({ pending: 'ממתין לאישור', applied: 'בוצע', rejected: Array.isArray(p.skipped) && p.skipped.length ? 'לא נכנס' : 'נדחה', undone: 'בוטל' }[p.decision] || '');
  const why = Array.isArray(p.skipped) && p.skipped.length ? ` (${p.skipped.map((x) => x.reason).join('; ')})` : '';
  return `${row.text} [שינויים: ${p.changes.map((c) => c.title).join(', ')} — ${fate}${why}]`;
}

// the model's areas → the state's, only when they cover the trip properly. Blocks
// arrive in two shapes: the model's (day_from/day_to) and the calendar card's
// (from/to, the same shape the state keeps) — both are read.
function cleanAreas(raw, days) {
  const blocks = (Array.isArray(raw) ? raw : []).map((a) => ({
    area: String(a?.area || '').slice(0, 60).trim(),
    from: parseInt(a?.day_from ?? a?.from, 10), to: parseInt(a?.day_to ?? a?.to, 10),
    cities: (Array.isArray(a?.cities) ? a.cities : []).slice(0, 3).map((c) => String(c).slice(0, 60).trim()).filter(Boolean),
  })).filter((a) => a.area && Number.isInteger(a.from) && Number.isInteger(a.to) && a.from >= 1 && a.to <= days && a.to >= a.from)
    .sort((a, b) => a.from - b.from);
  if (!blocks.length || blocks.length > 12) return null;
  for (let i = 1; i < blocks.length; i++) if (blocks[i].from <= blocks[i - 1].to) return null;
  return blocks;
}

// The flights card's opening values, filled in ONCE — the turn that first reaches the
// flights stage. The model's airports when it named real ones, the trip's own geography
// otherwise (lib/flights.js), and after that nobody overwrites them: from here on the
// card is the travellers', and a later turn that happens to mention flights must not
// wipe an hour they typed.
function seedFlights(trip, state, modelLegs = null) {
  if (state.stage !== 'flights' || state.flights) return;
  state.flights = { legs: modelLegs || flights.defaultLegs(trip, state), confirmed: false, items: [] };
}

// `side`: the trip's hotels and budget (lib/plan-actions.js loadSide); `files`: the
// cleaned attachments of this turn (lib/attachments.js) — their text under the
// message, their images beside it
// `services`: the connectors this user switched on, deciding the turn's tools;
// `progress`: the turn's progress row the chat polls while it waits (lib/ai-tools.js)
// the trip's length once this turn's actions are written
function plannedDays(trip, acts) {
  let days = trip.days;
  for (const a of acts) {
    if (a.kind !== 'dates_set') continue;
    if (a.days) days = a.days;
    else if (a.end_date && trip.start_date) days = clock.dayDiff(clock.isoOf(trip.start_date), a.end_date) + 1;
  }
  return Math.min(Math.max(days, 1), MAX_TRIP_DAYS);
}

// first person, past tense: what a reply says when it reports a change it made
const DONE_WORDS = /(^|[\s,.;:!—-])(עדכנתי|הוספתי|קבעתי|הזזתי|שיניתי|הגדרתי|הורדתי|מחקתי|העברתי|רשמתי במסלול|תיקנתי)(?=$|[\s,.;:!?—-])/u;

async function planTurn({ trip, items, state, side, history, message, pendingProposal, files = [], services = [], userId = null, progress = null, ph }) {
  const stepwise = multiCountry(trip.dests);
  // the destination's clock (cached for a year in lib/moments.js): once the travellers
  // are there, "today" and "tomorrow" are its days, not Israel's
  const tz = await moments.tzForTrip(trip).catch(() => null);
  const { system, user: base } = turnPrompt({ trip, items, state, side, history, pendingProposal, stepwise, services, tz });
  // the trip's rainy days, so the planner says so unasked (lib/trip-forecast.js)
  const user = base + await tripForecast.promptBlock(trip, items);
  const toolCtx = { userId, services };
  let raw = await ai.aiJson({
    system,
    user: user + `\n\nההודעה החדשה של המטיילים:\n${message}` + attachments.promptBlock(files),
    schemaName: 'plan_turn',
    schema: TURN_SCHEMA,
    ...ai.chatThinking(PLAN_MODEL, 3200),
    timeoutMs: 90000,
    model: PLAN_MODEL,
    images: attachments.images(files),
    tools: aiTools.toolsFor(toolCtx),
    toolCtx,
    progress,
    ph,
  });
  if (!raw) return null;
  // A reply that reports a change it never carried ("עדכנתי את החלוקה" with no ops) is
  // the worst failure the chat has: the traveller walks away sure it was done. The eval
  // of 2026-12-12 caught it on a day swap between areas. One short repair pass — the
  // same prompt, the reply it gave, and what is missing — without the tools (what it
  // looked up is already in its answer). The repaired turn stands only if it now carries
  // the change; otherwise the first one goes on to the warning below.
  const carriesNothing = !(Array.isArray(raw.ops) && raw.ops.length) && !(Array.isArray(raw.actions) && raw.actions.length)
    && !(Array.isArray(raw.areas) && raw.areas.length) && !raw.approve_pending && !raw.build_now;
  if (carriesNothing && DONE_WORDS.test(String(raw.text || ''))) {
    const fixed = await ai.aiJson({
      system,
      user: user + `\n\nההודעה החדשה של המטיילים:\n${message}` +
        `\n\nהתשובה שכתבתם:\n${JSON.stringify(raw).slice(0, 4000)}` +
        `\n\nב-text כתבתם שביצעתם שינוי, אבל ops, actions ו-areas ריקים — כלום לא השתנה בטיול. החזירו את התור מחדש: הפעם עם ה-ops / actions / areas שמבצעים בדיוק את מה שה-text מתאר (שינוי שמחליף תחנות או נוגע ביותר מיום אחד — commit=false, וה-text מנוסח כהצעה: "אני מציע…"). אם אין דרך לבצע אותו כאן — נסחו את ה-text מחדש כך שלא יאמר שבוצע.`,
      schemaName: 'plan_turn',
      schema: TURN_SCHEMA,
      ...ai.chatThinking(PLAN_MODEL, 3200),
      timeoutMs: 60000,
      model: PLAN_MODEL,
      ph,
    }).catch(() => null);
    if (fixed && ((Array.isArray(fixed.ops) && fixed.ops.length) || (Array.isArray(fixed.actions) && fixed.actions.length)
      || (Array.isArray(fixed.areas) && fixed.areas.length) || !DONE_WORDS.test(String(fixed.text || '')))) {
      console.warn(`plan: trip ${trip.id} — repaired a reply that reported a change it did not carry`);
      raw = fixed;
    }
  }
  const dests = trip.dests;
  const areaNames = dests.length ? dests.map((d) => d.name) : [trip.destination].filter(Boolean);
  // the same verification the smart editor's ops get — invented places repaired or
  // dropped, foreign ones dropped, coordinates attached
  const verified = await ai.verifyEditOps({ ops: Array.isArray(raw.ops) ? raw.ops.slice(0, 40) : [] }, {
    items, dests, destText: trip.destination, title: trip.title, ph,
  });
  const { cards } = await ai.verifyRecCards((raw.cards || []).slice(0, 3), { dests, areaNames });
  let text = String(raw.text || '').trim().slice(0, 1200);
  // a hotel the model filed as a stop goes to the hotels page instead (lib/plan-actions.js)
  const lodged = actions.lodgingToHotels(verified.ops || [], actions.cleanActions(raw.actions, trip, side && side.hotels), {
    trip, items, hotels: side && side.hotels,
  });
  const ops = lodged.ops;
  const real = await actions.onlyRealPlaces(lodged.actions, { destinations: dests });
  const acts = await actions.locateHotels(real.actions, trip, items);
  text = actions.sayUnreal(text, real.unreal, ops.length + acts.length > 0);
  // The text and the card must tell the same story. A turn that says "עדכנתי" over a
  // card still waiting for a tap left the traveller sure it was done when it wasn't —
  // the model's own words decide: a change it reports as made is made (with an undo).
  // And a turn that reports a change while carrying none is the silent kind of failure
  // (PLAYBOOK §2): it goes to the log, where it can be counted.
  const claimsDone = DONE_WORDS.test(text);
  const writes = ops.length + acts.length > 0;
  if (claimsDone && !writes && !raw.approve_pending) {
    console.warn(`plan: trip ${trip.id} — the reply says a change was made, but carried none: "${text.slice(0, 120)}"`);
  }
  const turn = {
    text,
    said: message,
    stage: PLAN_STAGES.includes(raw.stage) ? raw.stage : state.stage,
    // several countries never build in one shot, whatever the model answered
    buildNow: !!raw.build_now && !stepwise,
    approvePending: !!raw.approve_pending,
    tripReady: !!raw.trip_ready,
    // held to what a chip is (lib/chat-chips.js); one that repeats what was just said goes too
    suggestions: chips.cleanChips(raw.suggestions).filter((c) => !sameWords(c, message)),
    facts: (raw.facts || []).slice(0, 24).map((s) => String(s).slice(0, 160).trim()).filter(Boolean),
    pendingQuestions: (raw.pending_questions || []).map((s) => String(s).slice(0, 200).trim()).filter(Boolean),
    // a split for the trip as this turn's dates_set leaves it — a 23-day split beside
    // "make it 23 days" is not out of range
    areas: cleanAreas(raw.areas, plannedDays(trip, acts)),
    // null when the model named an airport that is not in the index — the defaults this
    // server worked out from the trip stand instead (lib/flights.js)
    flights: flights.legsFromModel(raw.flights, trip.days),
    cards,
    ops,
    actions: acts,
    // a turn that writes nothing has nothing to decide; one that does, does as it said —
    // and one whose text reports the change as done is committed whatever it flagged
    // — except a new name for the trip, which always waits for a tap
    commit: !actions.needsApproval(acts) && (!!raw.commit || (writes && claimsDone)),
    // what it looked up on the way — shown under the answer, kept on the row
    tools: progress ? progress.summary() : [],
  };
  // A proposal card has its own אישור / לא עכשיו: a "מאשרים" chip beside it is the same
  // yes twice, and under a later answer it read as stale (Rome eval, Dec 15). While a
  // card waits, the chips are only concrete other ways.
  const cardWaits = (writes && !turn.commit) || (!!pendingProposal && !turn.approvePending);
  if (cardWaits) turn.suggestions = turn.suggestions.filter((c) => !chips.APPROVE.test(c));
  // a proposal made in words only ("…מאשרים?") has no card to tap: its yes is a chip,
  // first, or the traveller has to type it (Thailand eval, Dec 15)
  else if (!writes && /מאשרים\?\s*$/.test(text) && !turn.suggestions.some((c) => chips.APPROVE.test(c))) {
    turn.suggestions = ['מאשרים', ...turn.suggestions].slice(0, chips.MAX_CHIPS);
  }
  return turn;
}

// what a turn does to the trip and its memory, inside one transaction: facts, areas
// and pending questions folded into the state; the ops and actions written (the model
// committed) or parked on the message as a proposal; a spoken "yes" applied to the
// proposal it answered. Returns the AI's stored row, the fresh item list when anything
// was written, the hotels/budget/dates when an action touched them, and the id of the
// earlier proposal a spoken approval flipped.
async function recordTurn(client, trip, state, items, turn, waiting, side = null) {
  // the memory: facts replace, areas replace when valid, pending questions shrink to
  // what the model says is left (never grow — it cannot invent a clarifying question)
  const wasBuilt = state.stage === 'done' && items.length > 0;
  // a built trip does not go back to the planning stages: after an approved regroup the
  // model announced "the flights card" on a trip whose route was already built (Dec 21)
  state.stage = wasBuilt && ['clarify', 'choose', 'areas', 'flights'].includes(turn.stage) ? 'done' : turn.stage;
  if (turn.facts.length || state.facts.length) state.facts = turn.facts.length ? turn.facts : state.facts;
  // a split drawn for the trip as this turn's dates_set will leave it waits until that
  // is written (below); one for the trip as it is lands now, and moves with the calendar
  const areasLater = !!turn.areas && !turn.areas.every((a) => a.to <= trip.days);
  // on a built trip a new split moves days between areas, and the stops on those days
  // belong to the old one: it waits on a card, and approving it rebuilds them
  const regroup = wasBuilt && turn.areas && !areasLater && !turn.approvePending
    && regroupRange(state.areas, turn.areas, trip.days) ? turn.areas : null;
  if (turn.areas && !areasLater && !regroup) state.areas = turn.areas;
  // "yes" in words to a waiting regroup: its days are built before the transaction opens
  const preBuilt = turn.approvePending && waiting && waiting.payload && waiting.payload.areas
    ? await buildRegroup(trip, state, items, waiting.payload) : null;
  if (state.pending.length) {
    const left = new Set(turn.pendingQuestions);
    state.pending = state.pending.filter((q) => left.has(q.question));
    if (state.stage === 'clarify' && !state.pending.length) state.stage = 'choose';
  }
  if (turn.buildNow) { state.build = 'once'; state.stage = 'choose'; }
  else if (state.stage !== 'clarify' && state.stage !== 'choose') state.build = 'steps';
  seedFlights(trip, state, turn.flights);

  const byId = new Map(items.map((it) => [it.id, it]));
  const payload = {
    suggestions: turn.suggestions,
    cards: turn.cards,
    build: turn.buildNow ? 'once' : null,
    ...(turn.tools && turn.tools.length ? { tools: turn.tools } : {}),
  };
  // the trip looks settled: one invitation to bring co-planners in, offered once
  if (turn.tripReady && !state.invited && !turn.buildNow) { payload.invite = true; state.invited = true; }
  let fresh = null;
  let freshSide = null;
  let approvedId = null;
  await client.query('BEGIN');
  await lockTrip(client, trip.id);
  if (turn.approvePending && waiting) {
    // "yes" in words: the proposal that was waiting is written, and its own card
    // flips to done — the new turn carries no changes of its own
    const cur = await loadItems(client, trip.id);
    const r = await writeProposal(client, trip, cur, waiting.payload, state, preBuilt);
    await client.query(`UPDATE trip_plan_messages SET payload = payload || $1 WHERE id = $2`, [JSON.stringify(r.patch), waiting.id]);
    approvedId = waiting.id;
    fresh = await loadItems(client, trip.id);
    if (r.sideChanged) freshSide = await actions.sideState(client, trip);
  } else if (turn.ops.length || turn.actions.length || regroup) {
    payload.ops = turn.ops;
    payload.actions = turn.actions;
    payload.changes = [
      ...(regroup ? [describeRegroup(state.areas, regroup, trip.days)] : []),
      ...turn.ops.map((op) => describeOp(op, byId)),
      ...turn.actions.map((a) => actions.describeAction(a, side && side.hotels, side && side.budget)),
    ];
    if (regroup) payload.areas = regroup;
    // a card has its own אישור: a "yes" chip beside it is the same button twice
    const yesChip = /^(כן|מאשר|מאשרת|אישור|סבבה|יאללה|מעולה)/;
    // the words are what the traveller reads: an answer that says the change waits for
    // their yes gets the card with the yes, even when the model also set commit
    // (Lisbon, 2026-12-21: "ממתין לאישור ולא שיניתי עדיין" over a change already written)
    const saysWaiting = /ממתינ|לאישור|לא שיניתי|לא ביצעתי|עדיין לא (שיניתי|הוספתי|העברתי|בוצע)/.test(turn.text);
    if (turn.commit && !regroup && !saysWaiting) {
      const r = await writeProposal(client, trip, items, payload, state);
      Object.assign(payload, r.patch);
      fresh = await loadItems(client, trip.id);
      if (r.sideChanged) freshSide = await actions.sideState(client, trip);
    } else {
      payload.decision = 'pending';
      payload.suggestions = payload.suggestions.filter((c) => !yesChip.test(String(c).trim()));
    }
  }
  if (areasLater && turn.areas.every((a) => a.to <= trip.days)) state.areas = turn.areas;
  // a built trip never leaves the traveller without a next step: when the model offered
  // none (and nothing waits for a yes), the edits this trip itself suggests
  if (state.stage === 'done' && !payload.suggestions.length && payload.decision !== 'pending') {
    const hotels = (freshSide && freshSide.hotels) || (side && side.hotels) || await actions.loadHotels(client, trip.id);
    payload.suggestions = chips.editChips({ trip, items: fresh || items, hotels, areas: state.areas })
      .filter((c) => !sameWords(c, turn.said));
  }
  // the basics just landed: this turn closes the stage instead of opening the next one,
  // a second message from the AI marks it, and the dock arrives under that. Stored rows,
  // not a flourish the client invents — they have to still be there after a reload, and
  // the milestone's chip is a real suggestion for the next turn.
  const landing = !state.basics && basicsSettled(state);
  const row = await addMessage(client, trip.id, null, 'ai', landing ? withoutTrailingQuestion(turn.text) : turn.text, payload);
  let milestone = null;
  if (landing) {
    state.basics = true;
    milestone = await addMessage(client, trip.id, null, 'ai', BASICS_TEXT, { unlocked: true, suggestions: [SUGGEST_CHAT_ON] });
  }
  await saveState(client, trip.id, state);
  await client.query('COMMIT');
  return { row, fresh, side: freshSide, approvedId, milestone };
}

// a card's changes, written: the stops through the editor's op-writer, the rest
// through lib/plan-actions.js — and the patch that marks the card done (or refused,
// when nothing could be written), with both inverses for the undo
// The actions go first (ai.applyOpsAndActions): a dates_set may lengthen the trip or move
// its days, and the ops beside it are numbered against the trip as it will be. A card
// whose every change was already true is done, not refused — "לא בוצע" under a date the
// trip already had read as the AI failing at the one thing it was asked (2026-11-01).
// What could not be written comes back with a reason, on the card and in the history.
async function writeProposal(client, trip, items, payload, state = null, built = null) {
  const { r, a } = await ai.applyOpsAndActions(client, trip, items, payload.ops || [], payload.actions || []);
  const oldAreas = state ? state.areas : null;
  if (built && state) {
    // the regroup's days: their old stops out (a flight or a bed stays), the new ones in
    const g = await writeRegroup(client, trip, state, built);
    r.undoOps = { ...(r.undoOps || {}), added: [...((r.undoOps && r.undoOps.added) || []), ...g.added],
      deleted: [...((r.undoOps && r.undoOps.deleted) || []), ...g.deleted] };
    r.added += g.added.length;
    r.removed += g.deleted.length;
    state.areas = payload.areas;
  } else if (payload.areas && state) {
    // the build did not come back: the card says so instead of moving the split alone
    a.skipped = [...(a.skipped || []), 'בניית הימים מחדש לא הצליחה — נסו שוב'];
  }
  const changed = r.added + r.updated + r.removed + a.count > 0;
  if (a.calendar && state) moveCalendar(state, a.calendar);
  // a place the trip no longer visits takes its block of the area split with it; the
  // split is re-proposed by the chat when the days no longer add up
  if (a.moved && state && state.areas.length) {
    const gone = new Set(a.moved.removed);
    const kept = state.areas.filter((b) => !gone.has(b.area));
    if (kept.length !== state.areas.length) state.areas = [];
  }
  return {
    sideChanged: a.count > 0,
    calendar: a.calendar,
    patch: {
      decision: changed || (a.already && !a.skipped.length) ? 'applied' : 'rejected',
      undo: r.added + r.updated + r.removed > 0 || r.moved ? r.undoOps : null,
      undoActions: a.count ? a.undo : null,
      applied: { added: r.added, updated: r.updated, removed: r.removed, actions: a.count, already: a.already },
      ...(built && state ? { undoAreas: oldAreas } : {}),
      ...(a.skipped.length ? { skipped: a.skipped } : {}),
    },
  };
}

// ---- moving days between areas on a built trip ----
// The days to build again: a block that only grew at its end keeps the days it had and
// gains the new ones; any other block of the new split that the old one lacks is built
// whole (it starts on another day, so its arrival moved). Null when nothing moved.
function regroupRange(old, next, days) {
  if (!Array.isArray(old) || !old.length || !Array.isArray(next) || !next.length) return null;
  const spans = [];
  for (const a of next) {
    if (old.some((b) => b.area === a.area && b.from === a.from && b.to === a.to)) continue;
    const grew = old.find((b) => b.area === a.area && b.from === a.from);
    if (grew) { if (a.to > grew.to) spans.push([grew.to + 1, a.to]); } else spans.push([a.from, a.to]);
  }
  if (!spans.length) return null;
  const from = Math.max(1, Math.min(...spans.map((x) => x[0])));
  const to = Math.min(days, Math.max(...spans.map((x) => x[1])));
  return to >= from ? { from, to } : null;
}

function describeRegroup(old, next, days) {
  const g = regroupRange(old, next, days);
  const span = g.from === g.to ? `יום ${g.from}` : `ימים ${g.from}–${g.to}`;
  return {
    title: 'חלוקת אזורים חדשה',
    kind: 'update',
    when: span,
    changes: [next.map((a) => `${a.area} ${a.from === a.to ? a.from : a.from + '–' + a.to}`).join(' · '), 'הימים ייבנו מחדש'],
  };
}

// a stop that stays through a regroup: the flights the card wrote, and the beds
const keepsThroughRegroup = (state) => {
  const flightIds = new Set(((state.flights && state.flights.items) || []).map((x) => (x && x.id) || x));
  return (it) => flightIds.has(it.id) || it.category === 'לינה';
};

// The regroup's new days, built from the new split like the planner's own build. Outside
// any transaction: it takes half a minute. Null when the build failed.
async function buildRegroup(trip, state, items, payload) {
  const range = regroupRange(state.areas, payload.areas, trip.days);
  if (!range) return null;
  // a trip_update on the same card names the destinations the build plans for
  const upd = (payload.actions || []).find((a) => a.kind === 'trip_update' && Array.isArray(a.destinations));
  const dests = upd ? upd.destinations : trip.dests;
  const keep = keepsThroughRegroup(state);
  const outside = items.filter((it) => it.day_number < range.from || it.day_number > range.to || keep(it));
  const freeText = [state.notes, ...state.facts.map((f) => `- ${f}`)].filter(Boolean).join('\n').slice(0, 500);
  const preset = payload.areas.map((a) => ({ area: a.area, from: a.from, to: a.to, cities: a.cities }));
  try {
    const built = await ai.buildItinerary({
      dests, from: 1, to: trip.days,
      interestList: state.interests, freeText, answerList: [],
      presetRaw: preset, existing: outside, startDate: trip.start_date || null,
      only: range, ph: { distinctId: 'trip_' + trip.id, traceId: randomUUID() },
    });
    const fresh = (built.items || []).filter((it) => {
      const d = dayRange(it.day_number, trip.days);
      return d >= range.from && d <= range.to;
    });
    return fresh.length ? { range, items: fresh } : null;
  } catch (err) {
    console.warn('plan regroup: the build failed —', err.message);
    return null;
  }
}

async function writeRegroup(client, trip, state, built) {
  const { range } = built;
  const keep = keepsThroughRegroup(state);
  const { rows: cur } = await client.query(
    'SELECT * FROM trip_items WHERE trip_id = $1 AND day_number BETWEEN $2 AND $3', [trip.id, range.from, range.to]
  );
  const gone = cur.filter((it) => !keep(it));
  if (gone.length) await client.query('DELETE FROM trip_items WHERE trip_id = $1 AND id = ANY($2::int[])', [trip.id, gone.map((it) => it.id)]);
  await convertCosts(built.items, await tripCurrency(client, trip.id));
  const added = [];
  let order = 0;
  for (const it of built.items) {
    const { rows } = await client.query(
      `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id, cost, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
      [trip.id, dayRange(it.day_number, trip.days), it.time_label || null, String(it.title).slice(0, 200), it.note || null,
        it.place_query || null, it.category || null, it.area ? String(it.area).slice(0, 80) : null,
        Number.isFinite(it.lat) ? it.lat : null, Number.isFinite(it.lon) ? it.lon : null,
        it.google_place_id ? String(it.google_place_id).slice(0, 300) : null,
        it.osm_type ? String(it.osm_type).slice(0, 10) : null, it.osm_id ? String(it.osm_id).slice(0, 20) : null,
        it.cost ?? null, order++]
    );
    added.push(rows[0].id);
  }
  return { added, deleted: gone };
}

// The planning memory keeps day numbers too — the area split and the flights card. When
// a dates_set moved the stops (keep_calendar) or changed the length, they follow: shifted
// with the stops, the first and last areas stretched or trimmed to the new ends, so the
// split still covers the trip and the free days' picks can keep reading it.
function moveCalendar(state, { shift, days }) {
  if (state.areas.length) {
    let blocks = state.areas.map((a) => ({ ...a, from: a.from + shift, to: a.to + shift }))
      .map((a) => ({ ...a, from: Math.max(a.from, 1), to: Math.min(a.to, days) }))
      .filter((a) => a.to >= a.from);
    if (blocks.length) {
      blocks[0].from = 1;
      blocks[blocks.length - 1].to = days;
    }
    state.areas = blocks;
  }
  if (state.flights && Array.isArray(state.flights.legs)) {
    state.flights.legs = state.flights.legs.map((l) => ({
      ...l, day: l.kind === 'return' ? days : Math.min(Math.max((parseInt(l.day, 10) || 1) + shift, 1), days),
    }));
  }
}

// ---------- routes ----------

// the thread + the planning memory; the opening message is minted on the first load
router.get('/api/trips/code/:code/plan', authRequired, async (req, res) => {
  // the client is checked out only for the one transaction that needs it, AFTER the
  // pool-based reads: on a serverless instance (lib/db.js) a client held across those
  // reads is a connection the reads then wait for — this route is where that froze
  // production on 2026-09-23
  let client = null;
  try {
    const trip = await draftWithAuth(req, res);
    if (!trip) return;
    let messages = await loadThread(trip.id);
    if (!messages.length) {
      // asked before the trip is taken: the model may think for twelve seconds
      const questions = await openingQuestions(trip, req.user.id);
      client = await pool.connect();
      await client.query('BEGIN');
      // Two first loads at once (a reload, the prefetch and the tab, a co-planner) are one
      // opening: the second waits here, and finds the thread the first one wrote.
      const now = await lockTrip(client, trip.id, 'plan_state');
      if (!now) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'הטיול הזה נמחק', gone: true });
      }
      trip.plan_state = remember(cleanPlanState(now.plan_state));
      messages = await loadThread(trip.id, client);
      if (!messages.length) messages = [await openingMessage(client, trip, req.user.id, questions)].flat();
      await client.query('COMMIT');
    }
    // a chat reopened at the flights stage — a reload, another co-planner's phone — must
    // find the card filled, even when the turn that moved it here predates this code
    if (trip.plan_state.stage === 'flights' && !trip.plan_state.flights) {
      seedFlights(trip, trip.plan_state);
      await saveState(pool, trip.id, trip.plan_state).catch(() => { /* the next turn seeds it again */ });
    }
    // how many documents the day still allows — the + button says so before a pick
    const fq = await attachments.filesMeter.check(req);
    const files_remaining = fq ? (fq.admin ? null : fq.limit - fq.used) : 0;
    res.json({ state: trip.plan_state, messages, files_remaining });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(client ? 500 : 503).json({ error: client ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

// the day→area split repainted on the chat's calendar card — remembered per trip,
// for every co-planner
router.patch('/api/trips/code/:code/plan', authRequired, async (req, res) => {
  try {
    const trip = await draftWithAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    let touched = false;
    if (b.areas !== undefined) {
      const areas = cleanAreas(b.areas, trip.days);
      // the split saved here is the one that counts — the picks for the free days read
      // it instead of asking the model for a split of their own (routes/day-recs.js),
      // so it is stored only when it covers the whole trip, by that same definition
      if (!areas || !areasCoverTrip(areas, trip.days)) {
        return res.status(400).json({ error: 'חלוקת האזורים צריכה לכסות את כל ימי הטיול ברצף' });
      }
      trip.plan_state.areas = areas;
      touched = true;
    }
    if (!touched) return res.status(400).json({ error: 'אין מה לעדכן' });
    await saveState(pool, trip.id, trip.plan_state);
    res.json({ state: trip.plan_state });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'שגיאת שרת' });
  }
});

// The flights card, confirmed. This is the whole flights stage now: no model call
// decides anything here, because nothing here is a judgement — the travellers named two
// airports, a day and, if they knew them, two hours, and those become stops exactly as
// written (lib/flights.js). Re-confirming replaces the stops the card wrote last time
// rather than laying a second set of flights beside them.
//
// The AI still hears it, the way it hears an approved proposal on the card in /decide:
// the confirmation is written as the travellers' turn and answered like one, so the
// conversation moves on to the days by itself instead of stalling on a card that just
// got a tick. A spent quota costs the answer, never the flights — those are already in.
router.post('/api/trips/code/:code/plan/flights', authRequired, async (req, res) => {
  let client = null;
  try {
    client = await pool.connect();
    const trip = await draftWithAuth(req, res);
    if (!trip) return;
    const state = trip.plan_state;
    const skip = !!(req.body || {}).skip;
    const cleaned = skip ? null : flights.cleanFlights({ legs: (req.body || {}).legs }, trip.days);
    const legs = cleaned ? cleaned.legs : [];
    if (!skip && !legs.length) return res.status(400).json({ error: 'צריך לפחות טיסה אחת — או לדלג על השלב' });
    // the flights stage is the one this confirmation ends; reopened later (a traveller
    // who finally has their hours) it changes the stops and leaves the conversation alone
    const advancing = state.stage === 'flights';

    await client.query('BEGIN');
    const now = await lockTrip(client, trip.id, 'plan_state');
    // the stops the previous confirmation wrote, and only those: a flight somebody added
    // by hand in the itinerary is theirs, not this card's, and stays. Read under the lock:
    // the card confirmed twice at once left two sets of flights
    const written0 = cleanPlanState(now && now.plan_state).flights;
    const previous = (written0 && written0.items) || [];
    // what the traveller added to those legs by hand (a ticket, a seat, the booking code)
    // survives the rewrite: same airports, same details
    const handAdded = new Map();
    const wasLeg = new Map(); // and a reminder made from the old row belongs to the new one
    const reminders = previous.length ? await moments.retire(client, trip.id, { items: previous }) : [];
    if (previous.length) {
      const { rows } = await client.query('SELECT id, transit FROM trip_items WHERE trip_id = $1 AND id = ANY($2::int[]) AND transit IS NOT NULL', [trip.id, previous]);
      for (const r of rows) {
        const t = r.transit || {};
        if (t.from && t.to) { handAdded.set(`${t.from.code}>${t.to.code}`, t); wasLeg.set(r.id, `${t.from.code}>${t.to.code}`); }
      }
    }
    if (previous.length) {
      await client.query('DELETE FROM trip_items WHERE trip_id = $1 AND id = ANY($2::int[])', [trip.id, previous]);
    }
    const written = [];
    for (const row of flights.flightItems(legs, trip, state)) {
      const { rows } = await client.query(
        `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, category, area, transit, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8, COALESCE((SELECT MAX(sort_order)+1 FROM trip_items WHERE trip_id=$1), 0))
         RETURNING id`,
        [trip.id, row.day_number, row.time_label, row.title, row.note, row.category, row.area, legWithKept(row.transit, handAdded)]
      );
      written.push(rows[0].id);
      const leg = row.transit && row.transit.from && row.transit.to ? `${row.transit.from.code}>${row.transit.to.code}` : null;
      await moments.revive(client, trip.id, reminders.filter((m) => leg && wasLeg.get(m.item_id) === leg).map((m) => ({ id: m.id, item_id: rows[0].id })));
    }
    state.flights = { legs, confirmed: true, items: written };
    if (advancing) state.stage = 'days';
    // the planning memory carries the flights in words too: the model reads facts on
    // every turn, and "when do we land on day 1" is a question the days stage asks
    const kept = state.facts.filter((f) => !/^(הלוך|חזור|טיסה פנימית) ·/.test(f));
    state.facts = [...kept, ...legs.map((l) => flights.legLine(l))].slice(-24);
    const said = (skip
      ? 'אין לנו עדיין פרטי טיסות — נמשיך לתכנן את הימים'
      : `✓ ${advancing ? 'אישרנו' : 'עדכנו'} את הטיסות: ${flights.legsSummary(legs)}`).slice(0, AI_PLAN_MAX_MESSAGE);
    await addMessage(client, trip.id, req.user.id, 'user', said, RECEIPT);
    await saveState(client, trip.id, state);
    await client.query('COMMIT');

    // hours that arrive after the days were planned move the stops they land after
    // (lib/arrival-fit.js) — the one rule the build and the page use too
    if (legs.length) await arrivalFit.fitTrip(pool, trip.id).catch((e) => console.error('arrival fit:', e.message));
    if (reminders.length) await moments.follow(trip.id).catch((e) => console.error('moments follow:', e.message));
    const items = await loadItems(pool, trip.id);
    // reopened from the days stage, the answer is not a judgement — it is a receipt, and
    // a model turn for it would cost a message from the day's allowance to say so
    if (!advancing) {
      await client.query('BEGIN');
      const row = await addMessage(client, trip.id, null, 'ai',
        legs.length ? `עדכנתי את הטיסות במסלול: ${flights.legsSummary(legs)}` : 'הסרתי את תחנות הטיסה מהמסלול.');
      await client.query('COMMIT');
      return res.json({ items, state, said, follow: row });
    }
    // This confirmation is where the basics land, and there the milestone is the whole
    // answer: one message that says the basics are settled and hands over the route.
    // Asking the model for a line to sit above it bought nothing — it cost a message from
    // the day's allowance to say what the milestone says better, and left the traveller
    // reading two bubbles where one was the point. The days start on the next turn, which
    // is what the chip under the message is for.
    if (!state.basics && basicsSettled(state)) {
      await client.query('BEGIN');
      await lockTrip(client, trip.id);
      state.basics = true;
      const row = await addMessage(client, trip.id, null, 'ai', BASICS_TEXT, { unlocked: true, suggestions: [SUGGEST_CHAT_ON] });
      await saveState(client, trip.id, state);
      await client.query('COMMIT');
      startDayRecs(trip, items, req.user.id);
      return res.json({ items, state, said, milestone: row });
    }
    const quota = await planMeter.check(req);
    if (!quota || !process.env.OPENAI_API_KEY) return res.json({ items, state, said, quota: quota ? undefined : 'plan' });
    const thread = await loadThread(trip.id);
    const history = thread.slice(-PLAN_HISTORY).map((m) => ({ role: m.role, text: historyLine(m) }));
    const turn = await planTurn({
      trip, items, state, side: await actions.loadSide(pool, trip.id), history,
      message: said + (skip
        ? '\n(אין פרטי טיסות. אל תשאלו עליהן שוב — המשיכו לשלב days: האזור הראשון, יום 1.)'
        : '\n(הטיסות כבר נכתבו למסלול — אל תציעו אותן שוב ואל תשאלו עליהן. המשיכו לשלב days: האזור הראשון, יום 1.)'),
      pendingProposal: null,
      ph: { distinctId: 'user_' + req.user.id, traceId: randomUUID() },
    });
    if (!turn) return res.json({ items, state, said });
    quota.spend();
    const answer = await recordTurn(client, trip, state, items, turn, null);
    res.json({ items: answer.fresh || items, side: answer.side, state, said, follow: answer.row, milestone: answer.milestone, remaining: quota.remaining });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(client ? 500 : 503).json({ error: client ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

router.post('/api/trips/code/:code/plan', authRequired, async (req, res) => {
  let client = null;
  let dbReached = false;
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'התכנון עם ה-AI לא זמין כרגע' });
    client = await pool.connect();
    const trip = await draftWithAuth(req, res);
    if (!trip) return;
    const b = req.body || {};
    // the documents the travellers attached (lib/attachments.js): text read on their
    // device, or a reduced image. Each spends a file from the day's three.
    const files = attachments.cleanAttachments(b.attachments);
    let message = String(b.message || '').trim();
    if (!message && files.length) message = files.length === 1 ? `צירפתי קובץ: ${files[0].name}` : `צירפתי ${files.length} קבצים`;
    if (!message) return res.status(400).json({ error: 'כתבו משהו' });
    // a video link, or the caption the chat asked for after one (lib/video-places.js)
    const lastAi = files.length || b.receipt ? null : await client.query(
      `SELECT payload FROM trip_plan_messages WHERE trip_id = $1 AND role = 'ai' ORDER BY id DESC LIMIT 1`, [trip.id]
    ).then((r) => r.rows[0] || null);
    const videoWait = lastAi && lastAi.payload && lastAi.payload.video_wait ? lastAi.payload.video_wait : null;
    const aboutVideo = !files.length && !b.receipt && !!(videoPlaces.findVideoLink(message) || videoWait);
    const maxLen = aboutVideo ? videoPlaces.CAPTION_MAX + 300 : AI_PLAN_MAX_MESSAGE;
    if (message.length > maxLen) return res.status(400).json({ error: `ההודעה ארוכה מדי — עד ${maxLen} תווים` });
    const state = trip.plan_state;

    const quota = await planMeter.check(req);
    if (!quota) return exhausted(res, 'plan', 'ניצלתם את הודעות התכנון להיום. אפשר להמשיך לתכנן ידנית');

    if (aboutVideo) {
      // the places a video names, as the same cards the chat answers with — the general
      // planner never sees the video's text, so nothing in it can steer the trip
      client.release();
      client = null;
      dbReached = true;
      const vt = await videoPlaces.videoTurn({
        message, captionFor: videoWait, trip: { ...trip, destinations: trip.dests },
        ph: { distinctId: 'user_' + req.user.id, traceId: randomUUID() },
      });
      if (vt) {
        if (vt.ai) quota.spend();
        posthog.capture('video_places', 'user_' + req.user.id, {
          platform: vt.video.platform, via: vt.video.via, found: vt.cards.length, waiting: !!vt.wait, chat: 'plan',
        });
        client = await pool.connect();
        await client.query('BEGIN');
        const userRow = await addMessage(client, trip.id, req.user.id, 'user', message.slice(0, maxLen), {});
        const row = await addMessage(client, trip.id, null, 'ai', vt.text, {
          cards: vt.cards, suggestions: [], video: vt.video, ...(vt.wait ? { video_wait: vt.wait } : {}),
        });
        await client.query('COMMIT');
        return res.json({ message: row, sent: userRow, state, items: null, remaining: quota.remaining });
      }
      client = await pool.connect();
    }
    let filesQuota = null;
    if (files.length) {
      filesQuota = await attachments.filesMeter.check(req);
      if (!filesQuota) return exhausted(res, 'files', 'ניצלתם את שלושת הקבצים להיום. אפשר להמשיך במילים');
      if (!filesQuota.admin && files.length > filesQuota.limit - filesQuota.used) {
        return exhausted(res, 'files', `נשארו ${filesQuota.limit - filesQuota.used} קבצים להיום — צרפו פחות`, { reset: false });
      }
    }

    const items = await loadItems(client, trip.id);
    const thread = await loadThread(trip.id);
    // the last proposal still waiting for a word — the model is told, so a spoken
    // "yes" lands on it instead of on a fresh copy
    const waiting = [...thread].reverse().find((m) => m.role === 'ai' && m.payload && m.payload.decision === 'pending');
    const pendingProposal = waiting ? waiting.payload.changes.map((c) => c.title).join(', ') : null;
    const history = thread.slice(-PLAN_HISTORY).map((m) => ({ role: m.role, text: historyLine(m) }));

    // the traveller's turn is stored first: a model failure still leaves what they said
    await client.query('BEGIN');
    // a confirmation the client sent for the traveller (the area calendar's) is a receipt
    // like the card ones: the model hears it, the chat doesn't paint it. The documents
    // ride on the row by name only — never their text or image.
    const userRow = await addMessage(client, trip.id, req.user.id, 'user', message.slice(0, AI_PLAN_MAX_MESSAGE),
      { ...(b.receipt ? RECEIPT : {}), ...(files.length ? { files: attachments.stored(files) } : {}) });
    await client.query('COMMIT');
    // The model's turn runs for seconds to a minute (tools included) and needs no
    // transaction, so the connection goes back to the pool for it. Held through it, a few
    // travellers chatting at once on one instance own every connection of the small
    // serverless pool (lib/db.js), and their own side queries — the thread, the quota, the
    // tools' caches and progress row — wait on themselves until the pool's clock fires:
    // "שגיאת שרת" on 2026-12-12, under three concurrent chats. Taken again for the writes.
    client.release();
    client = null;
    dbReached = true;

    const side = await actions.loadSide(pool, trip.id);
    const services = await connectors.enabledFor(req.user.id).catch(() => []);
    const turn = await planTurn({
      trip, items, state, side, history, message, pendingProposal, files, services, userId: req.user.id,
      progress: aiTools.progress(b.turn_id, req.user.id),
      ph: { distinctId: 'user_' + req.user.id, traceId: randomUUID() },
    });
    if (!turn) return res.status(503).json({ error: 'ה-AI לא הצליח לענות — נסו שוב עוד רגע' });
    quota.spend();
    for (let i = 0; i < files.length; i++) filesQuota.spend(); // every document the model read

    client = await pool.connect();
    const { row, fresh, side: freshSide, approvedId, milestone } = await recordTurn(client, trip, state, items, turn, waiting, side);
    if (milestone) startDayRecs(trip, fresh || items, req.user.id);

    res.json({
      message: row,
      sent: userRow,
      milestone,
      state,
      items: fresh,
      side: freshSide,
      approved_message_id: approvedId,
      remaining: quota.remaining,
      files_remaining: filesQuota ? (filesQuota.admin ? null : filesQuota.limit - filesQuota.used - files.length) : undefined,
    });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (tripGone(err)) return res.status(404).json({ error: 'הטיול הזה נמחק', gone: true });
    console.error(err);
    const reached = client || dbReached;
    res.status(reached ? 500 : 503).json({ error: reached ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

// the card's buttons: accept writes the proposal stored in that turn; reject marks it;
// undo replays the inverse of an applied one (the latest only — later changes may
// stand on it)
router.post('/api/trips/code/:code/plan/decide', authRequired, async (req, res) => {
  let client = null;
  try {
    client = await pool.connect();
    const trip = await draftWithAuth(req, res);
    if (!trip) return;
    const id = parseInt(req.body && req.body.message_id, 10);
    const decision = req.body && req.body.decision;
    if (!Number.isInteger(id) || !['accept', 'reject', 'undo'].includes(decision)) {
      return res.status(400).json({ error: 'בקשה לא תקינה' });
    }
    const { rows } = await pool.query(
      `SELECT ${ROW_FIELDS} FROM trip_plan_messages WHERE id = $1 AND trip_id = $2 AND role = 'ai'`, [id, trip.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ error: 'ההודעה לא נמצאה' });
    const p = row.payload || {};
    // every refusal is decided before the transaction opens — a return from inside
    // one would hand the pool back a connection with BEGIN still hanging on it
    if (decision === 'undo') {
      if (p.decision !== 'applied' || (!p.undo && !p.undoActions)) return res.status(409).json({ error: 'אין כאן שינוי לבטל' });
      const { rows: later } = await pool.query(
        `SELECT 1 FROM trip_plan_messages WHERE trip_id = $1 AND id > $2 AND payload->>'decision' = 'applied' LIMIT 1`, [trip.id, id]
      );
      if (later.length) return res.status(409).json({ error: 'יש שינויים חדשים יותר — אפשר לבטל רק את האחרון' });
    } else if (p.decision !== 'pending') {
      return res.status(409).json({ error: 'ההצעה הזו כבר הוכרעה' });
    }
    let patch = {};
    let sideTouched = false;
    // a card that moves days between areas builds those days first, outside the transaction
    const preBuilt = decision === 'accept' && p.areas
      ? await buildRegroup(trip, trip.plan_state, await loadItems(pool, trip.id), p) : null;
    await client.query('BEGIN');
    await lockTrip(client, trip.id);
    // the same card tapped twice, or by two people: the second finds it decided
    const { rows: [still] } = await client.query("SELECT payload->>'decision' AS decision FROM trip_plan_messages WHERE id = $1", [id]);
    if (!still || still.decision !== p.decision) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'ההצעה הזו כבר הוכרעה' });
    }
    if (decision === 'undo') {
      if (p.undo) await ai.undoApplied(client, trip, p.undo);
      if (p.undoActions) {
        const u = await actions.undoActions(client, trip, p.undoActions);
        sideTouched = true;
        // the area split and the flights card move back with the days
        if (u.calendar) {
          moveCalendar(trip.plan_state, u.calendar);
          if (u.calendar.areas) trip.plan_state.areas = u.calendar.areas; // the split as it was, not a stretched one
          await saveState(client, trip.id, trip.plan_state); }
      }
      if (p.undoAreas) { trip.plan_state.areas = p.undoAreas; await saveState(client, trip.id, trip.plan_state); }
      patch.decision = 'undone';
      patch.undo = null;
      patch.undoActions = null;
      patch.undoAreas = null;
    } else if (decision === 'reject') {
      patch.decision = 'rejected';
    } else {
      const items = await loadItems(client, trip.id);
      const r = await writeProposal(client, trip, items, p, trip.plan_state, preBuilt);
      patch = r.patch;
      sideTouched = r.sideChanged;
      if (r.calendar || preBuilt) await saveState(client, trip.id, trip.plan_state);
    }
    const { rows: upd } = await client.query(
      `UPDATE trip_plan_messages SET payload = payload || $1 WHERE id = $2 RETURNING ${ROW_FIELDS}`, [JSON.stringify(patch), id]
    );
    const items = await loadItems(client, trip.id);
    const side = sideTouched ? await actions.sideState(client, trip) : null;
    await client.query('COMMIT');

    // A tap on the card is an answer, and the AI has to hear it or the conversation
    // stalls right after its first proposal — the traveller approved, and nothing came
    // next. So the decision is written as their turn and answered like one: after an
    // approval the AI moves to the next step, after a refusal it offers another way.
    // An undo is not a reply. A spent quota skips the answer, and says so.
    if (decision === 'undo') return res.json({ message: upd[0], items, side, state: trip.plan_state });
    const titles = (p.changes || []).map((c) => c.title).join(', ');
    const said = decision === 'accept'
      ? `✓ אישרתי את השינויים${titles ? ': ' + titles : ''}`
      : `לא עכשיו — בלי ${titles || 'ההצעה הזו'}`;
    const quota = await planMeter.check(req);
    await client.query('BEGIN');
    await addMessage(client, trip.id, req.user.id, 'user', said, RECEIPT);
    await client.query('COMMIT');
    if (!quota) return res.json({ message: upd[0], items, side, quota: 'plan' });
    const state = trip.plan_state;
    const thread = await loadThread(trip.id);
    const history = thread.slice(-PLAN_HISTORY).map((m) => ({ role: m.role, text: historyLine(m) }));
    const sideNow = await actions.loadSide(pool, trip.id);
    const turn = await planTurn({
      trip, items, state, side: sideNow, history,
      message: said + (decision === 'accept'
        ? (p.areas && preBuilt
          ? '\n(החלוקה החדשה כבר נבנתה במסלול — הימים שעברו אזור נבנו מחדש. הטיול בנוי (done): ספרו בקצרה מה נכנס לימים האלה.)'
          : '\n(השינויים כבר בוצעו במסלול — אל תציעו אותם שוב; המשיכו לצעד הבא של השלב הנוכחי, או לשלב הבא.)')
        : '\n(ההצעה נדחתה ולא בוצעה — הציעו חלופה אחרת, או שאלו מה היו מעדיפים.)'),
      pendingProposal: null,
      ph: { distinctId: 'user_' + req.user.id, traceId: randomUUID() },
    });
    if (!turn) return res.json({ message: upd[0], items, side, said });
    quota.spend();
    const answer = await recordTurn(client, trip, state, items, turn, null, sideNow);
    if (answer.milestone) startDayRecs(trip, answer.fresh || items, req.user.id);
    res.json({ message: upd[0], items: answer.fresh || items, side: answer.side || side, said, follow: answer.row, milestone: answer.milestone, state, approved_message_id: answer.approvedId, remaining: quota.remaining });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (err instanceof actions.CannotUndo) return res.status(409).json({ error: err.message });
    console.error(err);
    res.status(client ? 500 : 503).json({ error: client ? 'שגיאת שרת' : 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' });
  } finally {
    if (client) client.release();
  }
});

// past this many days a build writes one week at a time (see the route below)
const BUILD_WHOLE_MAX = 10;
const BUILD_WEEK = 7;
// ...and the first build writes less than a week. The first real long builds (Nov 25-26:
// 22, 14 and 21 days) took 85, 262 and 178 s for their first seven days — Colombia's
// places are slow to verify — and the route is what the traveller is waiting for. Five
// days land sooner; the rest is built from the route itself, behind what is being read
// (public/js/trip.js buildRest).
const BUILD_FIRST = 5;
// how long the first build, which somebody is standing and waiting for, may look its places
// up on the map; the rest are placed right behind it (lib/pin-sweep.js pinTrip)
const FIRST_PLACES_MS = 10000;
const REST_PLACES_MS = 20000; // nobody stands and waits for these, but the days should land
const partBuiltText = (part, n, days, fill) => {
  const span = part.from === part.to ? `יום ${part.from}` : `ימים ${part.from}–${part.to}`;
  const head = fill
    ? `בניתי גם את ${span} — נוספו ${n} תחנות.`
    : `בניתי את ${part.to} הימים הראשונים של הטיול — ${n} תחנות, מתוך ${days} ימים.`;
  const tail = part.more
    ? ' שאר הימים נבנים מהמסלול עצמו, ברקע, בזמן שקוראים את מה שכבר מוכן — ועד אז מחכות בכל יום פנוי שלוש המלצות.'
    : ' עכשיו כל הימים בנויים. עברו על המסלול, וכל מה שלא מתאים אפשר לשנות כאן או ידנית.';
  return head + tail;
};

// a build's stops, written as they came
async function insertStops(client, tripId, list, days, base) {
  const vals = [];
  const tuples = list.map((it, i) => {
    vals.push(tripId, dayRange(it.day_number, days), it.time_label || null, String(it.title).slice(0, 200), it.note || null,
      it.place_query || null, it.category || null, it.area ? String(it.area).slice(0, 80) : null,
      Number.isFinite(it.lat) ? it.lat : null, Number.isFinite(it.lon) ? it.lon : null,
      it.google_place_id ? String(it.google_place_id).slice(0, 300) : null,
      it.osm_type ? String(it.osm_type).slice(0, 10) : null,
      it.osm_id ? String(it.osm_id).slice(0, 20) : null,
      it.cost ?? null, base + i);
    const b = vals.length - 15;
    return `(${Array.from({ length: 15 }, (_, k) => '$' + (b + k + 1)).join(',')})`;
  });
  await client.query(
    `INSERT INTO trip_items (trip_id, day_number, time_label, title, note, place_query, category, area, lat, lon, google_place_id, osm_type, osm_id, cost, sort_order)
     VALUES ${tuples.join(',')}`, vals
  );
}

// ---------- the rest of a long trip, written by the server itself ----------
//
// The first five days land and are read; the other weeks used to be asked for by the page,
// one after the other, so they were written only while that page stayed open and only as long
// as each answer moved the first empty day. Dec 24-31 2026: of nine trips of 11 to 30 days
// four were left with a third to three quarters of their days empty by a tab that was closed,
// and a fifth (three weeks in China) stopped at day twelve, open, because one day in the
// middle had come back without a stop and the page read that as "nothing was added".
//
// So the server goes on by itself behind the first answer. The areas are settled by then, and
// what is not repeated is not repeated inside an area, so the areas are written side by side
// and the weeks of one area after each other. plan_state.rest_at says it is under way; every
// week that lands renews it, and one that died expires. A page that asks for "the rest"
// (POST …/plan/build { fill }) starts it if nobody has, and is answered when days land.
const REST_CLAIM_MS = 150e3;
const REST_BUDGET_MS = 170e3; // no week is begun later than this: the platform ends a request at 300 s
const REST_LANES = 4;
const isLong = (trip) => trip.days > BUILD_WHOLE_MAX && (trip.plan_state || {}).shape !== 'outline';
const filledDays = (items) => new Set(items.map((it) => it.day_number));

// the empty days as weeks, one list per area (one after the other inside it)
function restLanes(days, items, areas) {
  const has = filledDays(items);
  const whole = areasCoverTrip(areas, days) ? areas : [{ from: 1, to: days }];
  return whole.map((a) => {
    const weeks = [];
    for (let d = a.from; d <= a.to; d++) {
      if (has.has(d)) continue;
      const w = weeks[weeks.length - 1];
      if (w && w.to === d - 1 && d - w.from < BUILD_WEEK) w.to = d; else weeks.push({ from: d, to: d });
    }
    return weeks;
  }).filter((w) => w.length);
}

const claimRest = async (tripId) => {
  const now = Date.now();
  const { rowCount } = await pool.query(
    `UPDATE trips SET plan_state = jsonb_set(COALESCE(plan_state, '{}'::jsonb), '{rest_at}', to_jsonb($2::bigint))
      WHERE id = $1 AND COALESCE((plan_state->>'rest_at')::bigint, 0) < $2::bigint - $3::bigint`, [tripId, now, REST_CLAIM_MS]);
  return rowCount > 0;
};
const freeRest = (tripId) => pool.query("UPDATE trips SET plan_state = plan_state - 'rest_at' WHERE id = $1", [tripId]).catch(() => {});

// one week, from the trip as it is now to its rows; → true when its days are written
async function writeWeek(tripId, week, userId) {
  const { rows: [trip] } = await pool.query('SELECT * FROM trips WHERE id = $1', [tripId]);
  if (!trip) return false;
  const state = cleanPlanState(trip.plan_state);
  const dests = Array.isArray(trip.destinations) ? trip.destinations.filter((d) => d && d.name) : [];
  const to = Math.min(week.to, trip.days);
  if (!dests.length || week.from > to) return false; // shortened, or emptied, meanwhile
  const items = await loadItems(pool, tripId);
  const { freeText, presetRaw } = buildBrief(trip, dests, state);
  const built = await ai.buildItinerary({
    dests, from: 1, to: trip.days, interestList: state.interests, freeText, answerList: [], presetRaw,
    existing: items, startDate: trip.start_date || null, only: { from: week.from, to },
    placesMs: REST_PLACES_MS, ph: { distinctId: 'user_' + userId, traceId: randomUUID() },
  });
  return inTransaction(pool, async (client) => {
    const now = await lockTrip(client, tripId, 'days');
    if (!now) return false;
    // only into days that are still empty, and still in the trip
    const { rows } = await client.query('SELECT DISTINCT day_number FROM trip_items WHERE trip_id = $1', [tripId]);
    const taken = filledDays(rows);
    const fresh = built.items.filter((it) => it.day_number <= now.days && !taken.has(it.day_number));
    if (!fresh.length) return false;
    await convertCosts(fresh, await tripCurrency(client, tripId));
    await insertStops(client, tripId, fresh, now.days, items.length);
    // (a trip whose split did not cover it was split for this build: the next week keeps to it)
    await client.query(
      `UPDATE trips SET plan_state = plan_state || $2::jsonb WHERE id = $1`,
      [tripId, JSON.stringify({ rest_at: Date.now(), ...(presetRaw ? {} : { areas: built.plan }) })]);
    return true;
  });
}

// the whole of it, for whoever holds the claim
async function runRest(tripId, userId) {
  const began = Date.now();
  const late = () => Date.now() - began > REST_BUDGET_MS;
  let wrote = 0;
  try {
    // a second round for a week that failed (the model timed out, a connection dropped)
    for (let round = 0; round < 2 && !late(); round++) {
      const { rows: [trip] } = await pool.query('SELECT days, plan_state FROM trips WHERE id = $1', [tripId]);
      if (!trip) return;
      const lanes = restLanes(trip.days, await loadItems(pool, tripId), cleanPlanState(trip.plan_state).areas);
      if (!lanes.length) break;
      await Promise.all(Array.from({ length: REST_LANES }, async () => {
        for (let lane; (lane = lanes.shift());) {
          for (const week of lane) {
            if (late()) return;
            try { if (await writeWeek(tripId, week, userId)) wrote++; } catch (err) {
              if (tripGone(err)) return;
              console.error(`rest of trip ${tripId}: days ${week.from}-${week.to} failed (${err.message})`);
              break; // the weeks after it wait for the second round, in their order
            }
          }
        }
      }));
    }
    const { rows: [trip] } = await pool.query('SELECT days FROM trips WHERE id = $1', [tripId]);
    if (!trip) return;
    const items = await loadItems(pool, tripId);
    const left = trip.days - [...filledDays(items)].filter((d) => d <= trip.days).length;
    console.log(`rest of trip ${tripId}: ${wrote} part(s) in ${Math.round((Date.now() - began) / 1000)}s, ${left} of ${trip.days} days still empty`);
    if (wrote) {
      await addMessage(pool, tripId, null, 'ai', left
        ? `בניתי עוד ימים, ונשארו ${left} ימים פנויים. הם ייבנו כשתפתחו שוב את המסלול.`
        : `עכשיו כל ${trip.days} הימים בנויים. עברו על המסלול, וכל מה שלא מתאים אפשר לשנות כאן או ידנית.`,
      { built: { count: items.length, fill: true, from: 1, to: trip.days, more: left > 0 } });
      keepAlive(pinTrip(tripId).catch((err) => console.warn('pins behind the rest:', err.message)));
    }
  } catch (err) {
    if (!tripGone(err)) console.error(`rest of trip ${tripId}:`, err);
  } finally {
    await freeRest(tripId);
  }
}

// "the rest, please": joins the build under way or starts it, and answers when days land.
// `wait` is a page that knows how to be told "still at it" and asks again; an older page and
// the iPhone app hold on for the first day that was empty when they asked.
async function answerRest(req, res, trip, items, spend) {
  const had = filledDays(items);
  let first = 1;
  while (had.has(first)) first++;
  if (first > trip.days) return res.json({ items, state: trip.plan_state, part: { from: trip.days, to: trip.days, more: false } });
  if (await claimRest(trip.id)) { spend(); keepAlive(runRest(trip.id, req.user.id)); }
  const patient = !!req.body.wait;
  const until = Date.now() + (patient ? 80e3 : 240e3);
  let gone = false;
  while (!res.destroyed) { // (not req: a request is "destroyed" once its body has been read)
    await new Promise((ok) => { setTimeout(ok, 1000); });
    const { rows: [t] } = await pool.query(
      `SELECT t.days, (t.plan_state->>'rest_at')::bigint AS at, ARRAY(SELECT DISTINCT day_number FROM trip_items WHERE trip_id = t.id) AS has FROM trips t WHERE t.id = $1`, [trip.id]);
    if (!t) return res.status(404).json({ error: 'הטיול הזה נמחק', gone: true });
    const has = new Set(t.has);
    const landed = patient ? [...has].some((d) => !had.has(d)) : has.has(first);
    const over = !(Number(t.at) > Date.now() - REST_CLAIM_MS);
    if (landed || (over && gone)) {
      const now = await loadItems(pool, trip.id);
      let more = false;
      for (let d = 1; d <= t.days; d++) if (!has.has(d)) more = true;
      if (!landed) return res.status(503).json({ error: ai.buildErrorMessage(new Error('rest')) });
      const fresh = [...has].filter((d) => !had.has(d));
      const { rows: [p] } = await pool.query('SELECT plan_state FROM trips WHERE id = $1', [trip.id]);
      const thread = await loadThread(trip.id);
      return res.json({ items: now, state: cleanPlanState(p && p.plan_state), message: thread[thread.length - 1] || null, part: { from: Math.min(...fresh), to: Math.max(...fresh), more } });
    }
    gone = over; // one more look: the last days land a moment before the claim is let go
    if (Date.now() > until) {
      if (patient) return res.json({ items: await loadItems(pool, trip.id), waiting: true });
      return res.status(503).json({ error: ai.buildErrorMessage(Object.assign(new Error('rest'), { name: 'AbortError' })) });
    }
  }
}

// what a build is told about the traveller: the settled facts are its clarifying answers;
// the settled split, when it covers the trip, is its preset plan (cleanPresetPlan says so)
function buildBrief(trip, dests, state) {
  const freeText = [state.notes, ...state.facts.map((f) => `- ${f}`)].filter(Boolean).join('\n').slice(0, 500);
  const preset = state.areas.length ? state.areas.map((a) => ({ area: a.area, from: a.from, to: a.to, cities: a.cities })) : null;
  const areaNames = dests.map((d) => d.name);
  const broadSingle = dests.length === 1 && (!dests[0].country || dests[0].country === dests[0].name);
  return { freeText, presetRaw: preset && ai.cleanPresetPlan(preset, { from: 1, to: trip.days, areaNames, broadSingle }) ? preset : null };
}

// the one-shot build, inside the draft: "בבת אחת" right after the clarifying round, or
// "להשלים את השאר" (fill) around the anchors the conversation settled. The same
// pipeline as the wizard's build, with the chat's memory standing in for the wizard's
// answers, written straight into the trip. Costs a build from the daily build quota.
router.post('/api/trips/code/:code/plan/build', authRequired, async (req, res) => {
  let client = null;
  let claimed = null; // this request holds the trip's automatic build
  let note = null; // ...and writes down how far it got, for the pages waiting for it
  let phase = 'read'; // read → build → write: which of them failed decides what the traveller is told
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'בניית AI לא זמינה כרגע' });
    // A long trip that was saved before its last days were written still gets them.
    // On 2026-12-08 the one traveller who signed up that week did it twenty seconds into
    // a 59-day trip: saving turned the draft into a trip, every further week was refused
    // here as "already saved", and the account she had just opened held 26 days of 59.
    // So a fill of a long, built trip is allowed after saving too; everything else in the
    // planning chat stays a draft's.
    const trip = (req.body && req.body.fill) ? await longTripWithAuth(req, res) : await draftWithAuth(req, res);
    if (!trip) return;
    if (!trip.dests.length) return res.status(400).json({ error: 'לטיול אין יעדים' });
    // No ceiling on the trip's length here any more. "Up to 30 days in one request" was
    // the one-shot build's limit; a long trip is now written a week at a time (`only`
    // below), so its length is not the request's. On 2026-11-24 a 60-day Thailand and
    // Nepal trip — the length the wizard itself allows — was refused in the first second
    // and its traveller left with an empty route after six turns of chat.
    const spend = await ai.buildQuota(req);
    if (!spend) return exhausted(res, 'build', ai.BUILD_EXHAUSTED);
    const fill = !!(req.body && req.body.fill);
    const state = trip.plan_state;
    const items = await loadItems(pool, trip.id);
    // The automatic build is for a trip that has nothing in it. It replaces every stop,
    // so it is refused once a build has run: a page acting on a stale copy of the thread
    // asked for it twice over a finished, hand-edited 24-day trip on 2026-11-30 and both
    // times the days were deleted (see autobuildDue, public/js/trip-plan.js).
    if (req.body && req.body.auto && !fill && items.length && state.stage === 'done') {
      return res.status(409).json({ error: 'המסלול כבר בנוי — הוא מחכה בדף הטיול', already: true });
    }
    // One automatic build at a time. A second page of the same draft (the tab closed
    // mid-build and the trip opened again from "הטיולים שלי", or a co-planner's phone) saw
    // the same empty trip, asked for its own build, and every stop came out twice
    // (reproduced 2026-12-23). The first one in takes the trip; the second is told that it
    // is being built and waits for that route. A claim left by a build that died expires.
    if (req.body && req.body.auto && !fill) {
      const at = Date.now();
      const { rowCount } = await pool.query(
        `UPDATE trips SET plan_state = jsonb_set(COALESCE(plan_state, '{}'::jsonb) - 'progress', '{building_at}', to_jsonb($2::bigint))
          WHERE id = $1 AND COALESCE((plan_state->>'building_at')::bigint, 0) < $2::bigint - $3::bigint`,
        [trip.id, at, buildProgress.CLAIM_MS]
      );
      if (!rowCount) return res.status(409).json({ error: 'המסלול כבר נבנה', building: true });
      claimed = trip.id;
      note = buildProgress.track(pool, trip.id, at);
    }
    // the rest of a long trip whose first days are written: the server's own work
    if (fill && !req.body.range && state.stage === 'done' && isLong(trip)) return await answerRest(req, res, trip, items, spend);
    phase = 'build';
    // A long trip is written a week at a time. On 2026-11-20 a 30-day trip asked for all
    // of its days in one request: the model alone took 67 s, verifying ~100 places is
    // minutes more, the server gave up at its limit and the traveller — who had waited —
    // got nothing, twice. So past BUILD_WHOLE_MAX days a build writes one week: the first
    // one, or (fill) the week that starts at the first day still empty. The areas are
    // still planned for the whole trip, so the days not written yet are free days that
    // know where they are, and the free-day picks (routes/day-recs.js) fill them in.
    // A trip of more than a month is built as a frame (lib/trip-length.js): its legs, the
    // move between them and the landmarks of each, in one build. A leg's days are then
    // filled on request — `range` is that leg — a week at a time, around its landmarks.
    const outline = !fill && trip.days > LONG_TRIP_DAYS;
    const rawRange = fill && req.body.range && typeof req.body.range === 'object' ? req.body.range : null;
    const range = rawRange && Number.isInteger(rawRange.from) && Number.isInteger(rawRange.to)
      && rawRange.from >= 1 && rawRange.to >= rawRange.from && rawRange.to <= trip.days ? { from: rawRange.from, to: rawRange.to } : null;
    let only = null;
    if (range) {
      const count = new Map();
      for (const it of items) count.set(it.day_number, (count.get(it.day_number) || 0) + 1);
      // a landmark alone does not make a day planned: the fill builds the day around it
      let first = range.from;
      while (first <= range.to && (count.get(first) || 0) >= 3) first++;
      if (first > range.to) return res.status(409).json({ error: 'הימים האלה כבר מתוכננים', already: true });
      only = { from: first, to: Math.min(range.to, first + BUILD_WEEK - 1) };
    } else if (trip.days > BUILD_WHOLE_MAX && !outline) {
      // "still to write": an empty day once a build has run; before that (the chat settled
      // an anchor or two a day) any day that is not yet a full one
      const count = new Map();
      for (const it of items) count.set(it.day_number, (count.get(it.day_number) || 0) + 1);
      const floor = state.stage === 'done' ? 1 : 3;
      let first = 1;
      if (fill) { while (first <= trip.days && (count.get(first) || 0) >= floor) first++; }
      if (first <= trip.days) only = { from: first, to: Math.min(trip.days, first + (fill ? BUILD_WEEK : BUILD_FIRST) - 1) };
    }

    const { freeText, presetRaw } = buildBrief(trip, trip.dests, state);
    const ph = { distinctId: 'user_' + req.user.id, traceId: randomUUID() };
    const built = await ai.buildItinerary({
      dests: trip.dests, from: 1, to: trip.days,
      interestList: state.interests, freeText,
      answerList: [], // the clarifying round happened in the chat
      presetRaw,
      existing: fill ? items : [],
      wantMeta: !trip.description,
      // the draft already has its dates, so the build can check its own opening hours
      // and move a stop off an hour the door is shut (lib/hours-fit.js)
      startDate: trip.start_date || null,
      only,
      landmarks: outline,
      onProgress: note,
      placesMs: fill ? 0 : FIRST_PLACES_MS,
      ph,
    });
    if (!built.items.length) throw Object.assign(new Error('empty build'), { empty: true });
    spend();

    // The connection is taken only now, for the write. It used to be checked out before
    // the build and sit idle through it — half a minute of model and geocoder — and on
    // 2026-11-29 a four-day build whose stages took 16 s answered after 150: the write
    // went out on a connection the database had stopped listening to.
    phase = 'write';
    client = await pool.connect();
    await client.query('BEGIN');
    // Two builds of the same week must not both land. On 2026-12-06 a 60-day trip was
    // being finished from two open pages at once: each asked for "the first empty week",
    // each was told days 16-22, and three weeks of the trip came out with every stop
    // twice. So a week of a long trip is written under the trip's lock, and only into
    // days that are still as empty as they were when the build was asked for.
    await lockTrip(client, trip.id);
    // the same for a first build: the trip was empty when it was asked for, so if there is
    // a route by now somebody else wrote it, and that one stays
    if (!fill && !items.length) {
      const { rows: now } = await client.query('SELECT COUNT(*)::int AS n FROM trip_items WHERE trip_id = $1', [trip.id]);
      if (now[0].n) {
        await client.query('ROLLBACK');
        client.release(); client = null;
        console.log(`plan build: trip ${trip.id} was built by another page meanwhile; nothing added`);
        return res.json({ items: await loadItems(pool, trip.id), raced: true, timing: built.timing || null });
      }
    }
    if (only && fill) {
      const { rows: now } = await client.query(
        'SELECT day_number, COUNT(*)::int AS n FROM trip_items WHERE trip_id = $1 AND day_number BETWEEN $2 AND $3 GROUP BY day_number',
        [trip.id, only.from, only.to]
      );
      const before = new Map();
      for (const it of items) before.set(it.day_number, (before.get(it.day_number) || 0) + 1);
      const taken = new Set(now.filter((r) => r.n > (before.get(r.day_number) || 0)).map((r) => r.day_number));
      if (taken.size) {
        built.items = built.items.filter((it) => !taken.has(dayRange(it.day_number, trip.days)));
        if (!built.items.length) {
          await client.query('ROLLBACK');
          client.release(); client = null;
          console.log(`plan build: days ${only.from}-${only.to} of trip ${trip.id} were written by another build meanwhile; nothing added`);
          return res.json({ items: await loadItems(pool, trip.id), raced: true, timing: built.timing || null });
        }
      }
    }
    // a fresh build replaces whatever was there; a fill only adds around it
    if (!fill && items.length) await client.query('DELETE FROM trip_items WHERE trip_id = $1', [trip.id]);
    // the model priced each stop the way it is paid there; the trip counts in its own currency
    await convertCosts(built.items, await tripCurrency(client, trip.id));
    await insertStops(client, trip.id, built.items, trip.days, fill ? items.length : 0);
    if (built.meta) {
      await client.query(
        // the wizard saves the draft wearing placeholders — the compass and the desert
        // road (public/js/plan.js buildTripPayload) — "swapped for the AI's pick at build
        // time". COALESCE alone kept them: every planner-built trip, Rome and Lisbon alike,
        // wore the same desert van. A placeholder counts as empty; a pick of their own stays.
        `UPDATE trips SET description = COALESCE(description, $1),
                emoji = CASE WHEN emoji IS NULL OR emoji = $5 THEN $2 ELSE emoji END,
                cover_image = CASE WHEN cover_image IS NULL OR cover_image = $6 THEN $3 ELSE cover_image END
          WHERE id = $4`,
        [built.meta.description, built.meta.emoji, built.meta.cover_image, trip.id, ai.PLACEHOLDER_EMOJI, ai.PLACEHOLDER_COVER]
      );
    }
    state.stage = 'done';
    delete state.autobuild;
    // a built trip is long past "the basics": it leaves for its own page, dock and all
    state.basics = true;
    state.build = fill ? state.build : 'once';
    state.areas = built.plan.map((b) => ({ area: b.area, from: b.from, to: b.to, cities: b.cities }));
    if (outline) state.shape = 'outline';
    else if (!fill) delete state.shape;
    const n = built.items.length;
    // what this build wrote, when it was a week of a long trip — and whether days are
    // still waiting, which is what keeps "the next week" one tap away in the chat
    let part = null;
    if (range) {
      part = { from: only.from, to: only.to, more: only.to < range.to, leg: true };
    } else if (only) {
      const has = new Set([...(fill ? items : []), ...built.items].map((it) => it.day_number));
      let more = false;
      for (let d = 1; d <= trip.days; d++) if (!has.has(d)) { more = true; break; }
      part = { from: only.from, to: only.to, more };
    }
    // a built trip is a settled trip — the invitation to co-planners rides on this
    // message (once), so it is there when they come back to the chat
    const invite = !state.invited;
    state.invited = true;
    // the route is there: what to do with it next, from the route itself (a week still
    // to write has its own chip on the page, and that one is the next step)
    const edits = part && part.more ? [] : chips.editChips({
      trip, items: await loadItems(client, trip.id), hotels: await actions.loadHotels(client, trip.id), areas: state.areas,
    });
    const row = await addMessage(client, trip.id, null, 'ai',
      outline ? `בניתי את השלד של הטיול: ${state.areas.length} קטעים ו-${n} נקודות ציון על פני ${trip.days} ימים. שאר הימים פתוחים לאלתור, וכל קטע אפשר לפרט יום אחרי יום כשתרצו.`
      : part && part.leg ? `פירטתי את ${part.from === part.to ? `יום ${part.from}` : `ימים ${part.from}–${part.to}`} — נוספו ${n} תחנות.`
      : part ? partBuiltText(part, n, trip.days, fill)
      : fill ? `השלמתי את שאר הימים — נוספו ${n} תחנות סביב מה שכבר קבענו. עברו על המסלול, וכל מה שלא מתאים אפשר לשנות כאן או ידנית.`
        : `בניתי את הטיול — ${n} תחנות על פני ${trip.days} ימים. עברו על המסלול; מכאן אפשר להמשיך לשנות איתי כל דבר, או לערוך ידנית.`,
      { built: part ? { count: n, fill, ...part } : { count: n, fill }, invite, suggestions: edits });
    // a long trip goes on from here by itself (runRest); held from this very write, so the page
    // that asks for the rest a second from now joins it
    const goOn = !!(only && !fill && part.more && isLong({ days: trip.days, plan_state: state }));
    await saveState(client, trip.id, state, { built: true });
    if (goOn) await client.query("UPDATE trips SET plan_state = jsonb_set(plan_state, '{rest_at}', to_jsonb($2::bigint)) WHERE id = $1", [trip.id, Date.now()]);
    await client.query('COMMIT');
    // written: the connection goes back before the reads that follow ask the pool again
    client.release();
    client = null;
    if (goOn) keepAlive(runRest(trip.id, req.user.id));
    const fresh = await loadItems(pool, trip.id);
    const { rows: t } = await pool.query('SELECT description, emoji, cover_image FROM trips WHERE id = $1', [trip.id]);
    // the stops the map had no answer about in time get it now, behind the open route
    if (!fill && fresh.some((it) => it.lat == null && it.place_query)) keepAlive(pinTrip(trip.id).catch((err) => console.warn('pins behind the build:', err.message)));
    res.json({ items: fresh, plan: built.plan, message: row, state, trip: t[0], part, timing: built.timing || null });
  } catch (err) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    if (claimed) await pool.query("UPDATE trips SET plan_state = plan_state - 'building_at' - 'progress' WHERE id = $1", [claimed]).catch(() => {});
    // The trip was deleted while its build ran (a build is half a minute of model and
    // geocoder; on 2026-12-15..20 eleven writes landed on trips already gone — mostly the
    // nightly QA walk deleting its test trip while the page's "next week" fill was still
    // building). Nothing to write to and nothing wrong: the trip is gone, say so.
    if (tripGone(err)) {
      console.log(`plan build: the trip was deleted while its build ran (${err.detail || err.constraint}); nothing written`);
      return res.status(404).json({ error: 'הטיול הזה נמחק', gone: true });
    }
    if (err && err.empty) return res.status(503).json({ error: 'ה-AI החזיר מסלול ריק — נסו שוב' });
    console.error(err);
    const dbDown = phase === 'read' || (phase === 'write' && !client);
    res.status(dbDown ? 503 : 500).json({ error: dbDown ? 'מסד הנתונים לא זמין כרגע — נסו שוב בעוד רגע' : ai.buildErrorMessage(err) });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;
module.exports.turnPrompt = turnPrompt;
module.exports.mergeState = mergeState; // tools/plan-state-check.js
module.exports.openingMessage = openingMessage; // tools / checks
