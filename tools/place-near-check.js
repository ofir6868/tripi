// lib/place-near.js with no network: which pins count as far from their day, and what a
// near look-up may and may not move. The real case first: trip 1316 day 41, where "The
// Palace Museum, Beijing" was pinned by the airport, 30 km from the Forbidden City.
const assert = require('assert');
const { strays, reanchor } = require('../lib/place-near');

const day41 = () => [
  { id: 1, day_number: 41, category: 'תרבות', place_query: 'The Palace Museum, Beijing, China', lat: 40.0774342, lon: 116.6074865, osm_type: 'node', osm_id: '14197271135' },
  { id: 2, day_number: 41, category: 'אוכל', place_query: 'Wangfujing Street, Beijing, China', lat: 39.9069496, lon: 116.4052789 },
  { id: 3, day_number: 41, category: 'תרבות', place_query: 'Temple of Heaven, Beijing, China', lat: 39.8799066, lon: 116.4028716 },
  { id: 4, day_number: 41, category: 'אוכל', place_query: 'Guijie Street, Beijing, China', lat: 39.941063, lon: 116.4249646 },
];

(async () => {
  // 1. the airport namesake is far from a tight city day
  {
    const items = day41();
    const far = strays([items[0]], items);
    assert.strictEqual(far.length, 1, 'the airport pin is flagged');
    assert.ok(far[0].dist > 20, 'it is ~21 km from its nearest day-mate');
    // the right stops of the same day are not
    assert.strictEqual(strays(items.slice(1), items).length, 0, 'the central stops stay');
    // a near namesake moves it, with Google's id and no OSM id left behind
    const moved = await reanchor(far, async (q, center, km) => {
      assert.ok(km > 5 && km < 60, `search circle ${km} km`);
      return { lat: 39.9163447, lon: 116.3971546, place_id: 'g-forbidden-city', osm_type: null, osm_id: null };
    });
    assert.strictEqual(moved, 1);
    assert.strictEqual(items[0].lat, 39.9163447);
    assert.strictEqual(items[0].google_place_id, 'g-forbidden-city');
    assert.strictEqual(items[0].osm_id, null);
  }

  // 2. no namesake near the day → the pin stays (a far place can be the right one)
  {
    const items = day41();
    items[0] = { ...items[0], place_query: 'Mutianyu Great Wall, Beijing, China', lat: 40.4319, lon: 116.5704 };
    const far = strays([items[0]], items);
    assert.strictEqual(far.length, 1, 'Mutianyu is far from a city day');
    const moved = await reanchor(far, async () => null);
    assert.strictEqual(moved, 0);
    assert.strictEqual(items[0].lat, 40.4319, 'the Great Wall keeps its pin');
    // and a look-up that throws changes nothing either
    assert.strictEqual(await reanchor(far, async () => { throw new Error('photon down'); }), 0);
    assert.strictEqual(items[0].lat, 40.4319);
  }

  // 2b. Tonsai on Ko Phi Phi (Dec 24): the pin sat at Railay's Tonsai, 35 km off, matched
  // on "Thailand" alone, and nothing by that name answered near the day — no pin beats it
  {
    const day2 = [
      { id: 1, day_number: 2, place_query: 'Maya Bay, Ko Phi Phi, Thailand', lat: 7.6777, lon: 98.7655 },
      { id: 2, day_number: 2, place_query: 'Ton Sai Village, Ko Phi Phi, Thailand', lat: 7.7407, lon: 98.771 },
      { id: 3, day_number: 2, place_query: 'Bamboo Island, Ko Phi Phi, Thailand', lat: 7.8157, lon: 98.7937 },
      { id: 4, day_number: 2, place_query: 'Tonsai Bay, Ko Phi Phi, Thailand', lat: 8.0186, lon: 98.8353, osm_id: '250508399', geoFull: false },
    ];
    const far = strays([day2[3]], day2);
    assert.strictEqual(far.length, 1, 'Railay is far from a Phi Phi day');
    assert.strictEqual(await reanchor(far, async () => null), 0);
    assert.strictEqual(day2[3].lat, null, 'a country-only namesake loses its pin');
    assert.strictEqual(day2[3].osm_id, null);
    // the same stop with a namesake near the day moves there instead
    const again = { ...day2[3], lat: 8.0186, lon: 98.8353 };
    const far2 = strays([again], [...day2.slice(0, 3), again]);
    assert.strictEqual(await reanchor(far2, async () => ({ lat: 7.7385, lon: 98.7735, osm_type: 'way', osm_id: '1' })), 1);
    assert.strictEqual(again.lat, 7.7385);
    // the real day had a ferry at 08:00: the evening stop is judged against the afternoon
    const ferryDay = [
      { id: 0, day_number: 2, category: 'נסיעה', time_label: '08:00', place_query: null, lat: null, lon: null },
      { ...day2[0], time_label: '10:30' }, { ...day2[1], time_label: '13:00' }, { ...day2[2], time_label: '15:00' },
      { ...day2[3], lat: 9.1206, lon: 98.251, time_label: '19:00', geoFull: false },
    ];
    assert.strictEqual(strays([ferryDay[4]], ferryDay).length, 1, 'a stop after the ferry is measured against that afternoon');
    const untimed = ferryDay.map((x) => ({ ...x, time_label: null }));
    assert.strictEqual(strays([untimed[4]], untimed).length, 0, 'a travel day without times is still left alone');
  }

  // 3. a spread-out day (LA-style, ~20 km between stops) tolerates a stop 25 km out
  {
    const la = [
      { day_number: 2, place_query: 'Santa Monica Pier, Los Angeles', lat: 34.0094, lon: -118.4973 },
      { day_number: 2, place_query: 'Griffith Observatory, Los Angeles', lat: 34.1184, lon: -118.3004 },
      { day_number: 2, place_query: 'The Getty, Los Angeles', lat: 34.0780, lon: -118.4741 },
      { day_number: 2, place_query: 'Universal Studios Hollywood, Los Angeles', lat: 34.1381, lon: -118.3534 },
    ];
    assert.strictEqual(strays(la, la).length, 0, 'a wide city day is not a stray day');
  }

  // 4. days the check must leave alone
  {
    const items = day41();
    // a travel day spans two cities by design
    const travel = [...items, { day_number: 41, category: 'נסיעה', place_query: 'Beijing Capital Airport', lat: 40.08, lon: 116.6 }];
    assert.strictEqual(strays([items[0]], travel).length, 0, 'travel day exempt');
    // fewer than two other pins: no majority to say where the day is
    assert.strictEqual(strays([items[0]], items.slice(0, 2)).length, 0, 'too few anchors');
    // a stop without a pin or a query is not judged
    assert.strictEqual(strays([{ ...items[0], lat: null }], items).length, 0);
    assert.strictEqual(strays([{ ...items[0], place_query: null }], items).length, 0);
    // other days do not count as anchors
    const other = items.slice(1).map((it) => ({ ...it, day_number: 40 }));
    assert.strictEqual(strays([items[0]], [items[0], ...other]).length, 0, 'anchors come from its own day');
  }

  console.log('place near: all checks passed');
})().catch((e) => { console.error(e); process.exit(1); });
