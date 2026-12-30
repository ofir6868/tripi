// lib/real-place.js with no network: what our own lists answer alone, who is asked about the
// rest, and that only a "no" refuses — a silence lets the name through.
const assert = require('assert');
delete process.env.DATABASE_URL;
process.env.OPENAI_API_KEY = 'x';
const { unrealPlaces, notFoundText, _test: { known } } = require('../lib/real-place');
const DESTINATIONS = require('../public/js/destinations.js');
const COUNTRIES = require('../public/js/countries.js');
const actions = require('../lib/plan-actions');

const real = globalThis.fetch;
let asked = [];
const world = ({ model = {}, map = {} }) => {
  asked = [];
  globalThis.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('nominatim')) {
      const q = new URL(u).searchParams.get('q');
      asked.push(`map:${q}`);
      if (!(q in map)) throw new Error('down');
      return new Response(JSON.stringify(map[q].map((category) => ({ lat: '1', lon: '1', name: q, category }))));
    }
    if (!u.includes('openai')) throw new Error(`asked ${u}`);
    const names = JSON.parse(init.body).messages[1].content.split('\n').map((l) => JSON.parse(l.replace(/^\d+\. /, '')));
    asked.push(`model:${names.join('|')}`);
    if (!names.some((n) => n in model)) return new Response('{}', { status: 503 });
    const verdicts = names.map((n, i) => ({ n: i + 1, verdict: model[n] || 'unsure' }));
    return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ verdicts }) } }] }));
  };
};

(async () => {
  for (const c of COUNTRIES.all()) assert(known(c.name), `the country ${c.name} is not known`);
  for (const n of ['טוקיו', 'Rome', 'ארה"ב', 'וויאטנם', 'צפון איטליה', 'רומא והסביבה', 'תאילנד · לאוס', 'סלובניה וקרואטיה', "ריו דה ז'ניירו"]) assert(known(n), `${n} is not known`);
  for (const n of ['גיא כרמי', 'גיא', 'כרמי', 'הוגוורטס', 'צפון', 'פרו וגיא כרמי']) assert(!known(n), `${n} passed as known`);

  world({});
  assert.deepStrictEqual(await unrealPlaces(['פרו', 'בוליביה', 'ארגנטינה']), []);
  assert.deepStrictEqual(asked, [], 'a known place costs no question');

  world({ model: { 'גיא כרמי': 'not_place', נאפליו: 'place' } });
  assert.deepStrictEqual(await unrealPlaces(['פרו', 'גיא כרמי', 'נאפליו']), ['גיא כרמי']);
  assert.deepStrictEqual(asked, ['model:גיא כרמי|נאפליו'], 'one question, about the unknown names only');
  await unrealPlaces(['גיא כרמי']);
  assert.strictEqual(asked.length, 1, 'the answer is remembered');

  // the model is unsure: the map decides, and a street or a shop by that name is no destination
  world({ model: { כפרון: 'unsure', חנותון: 'unsure', שומקום: 'unsure' }, map: { כפרון: ['place'], חנותון: ['shop', 'highway'], שומקום: [] } });
  assert.deepStrictEqual(await unrealPlaces(['כפרון', 'חנותון', 'שומקום']), ['חנותון', 'שומקום']);

  // the model may not be asked: only the map
  world({ map: { 'אין כזה': [] } });
  assert.deepStrictEqual(await unrealPlaces(['אין כזה'], { mayAsk: async () => false }), ['אין כזה']);
  assert.deepStrictEqual(asked, ['map:אין כזה']);

  // nobody answers: the name goes through, and is asked about again next time
  world({});
  assert.deepStrictEqual(await unrealPlaces(['כפר שקט']), []);
  world({ model: { 'כפר שקט': 'not_place' } });
  assert.deepStrictEqual(await unrealPlaces(['כפר שקט']), ['כפר שקט']);

  // the trip's own chat: the invented name leaves the change, the real one stays
  const trip = { destinations: [{ name: 'פרו' }] };
  const upd = (...names) => [{ kind: 'trip_update', title: null, description: null, destinations: names.map((name) => ({ name })) }];
  const some = await actions.onlyRealPlaces(upd('פרו', 'בוליביה', 'גיא כרמי'), trip);
  assert.deepStrictEqual([some.actions[0].destinations.map((d) => d.name), some.unreal], [['פרו', 'בוליביה'], ['גיא כרמי']]);
  const none = await actions.onlyRealPlaces(upd('פרו', 'גיא כרמי'), trip);
  assert.deepStrictEqual(none.actions, [], 'the list as it was is not a change');
  assert(!/הוספתי את/.test(actions.sayUnreal('הוספתי את גיא כרמי', none.unreal, false)));
  assert.strictEqual(actions.sayUnreal('בסדר', [], false), 'בסדר');
  assert(notFoundText(['גיא כרמי']).includes('"גיא כרמי"') && DESTINATIONS.count > 300);
  globalThis.fetch = real;
  console.log('real-place: every country and listed place passes free, a name that is no place is refused, a silence is not an answer');
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
