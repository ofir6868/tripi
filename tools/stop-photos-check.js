// lib/stop-photos.js with no network: the name checks, and the name + place road
// (Wikidata near the stop → P18 or the article's lead image) against canned answers in the
// shapes Wikidata, Wikipedia and Commons return. What it guards is the rule the file is
// built on: a stop gets a picture only of a place that has its name AND stands where it is.
process.env.DATABASE_URL = '';
const assert = require('assert');
const { stopPhoto, _test } = require('../lib/stop-photos');
const { namesAgree, searchText, km, nearbyPhoto } = _test;

let failed = 0;
async function check(name, fn) {
  try { await fn(); console.log(`  ✓ ${name}`); } catch (err) { failed++; console.log(`  ✗ ${name}\n    ${err.message}`); }
}

// ---- canned sources ----
const KANAZAWA = { lat: 36.5621, lon: 136.6625 };
const ENTITIES = {
  // the garden itself: label without the type word, P18 on Commons
  Q998239: { labels: { en: { value: 'Kenroku-en' } }, claims: {
    P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'Kenrokuen.jpg' } } }],
    P625: [{ rank: 'normal', mainsnak: { datavalue: { value: { latitude: 36.5622, longitude: 136.6626 } } } }],
  } },
  // a same-named place far away (the search radius should not have let it in, but if it does)
  Q1: { labels: { en: { value: 'Kenroku-en' } }, claims: {
    P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'Elsewhere.jpg' } } }],
    P625: [{ rank: 'normal', mainsnak: { datavalue: { value: { latitude: 35.0, longitude: 135.0 } } } }],
  } },
  // a neighbour whose name adds words of its own
  Q2: { labels: { en: { value: 'Kenroku-en Shigure-tei Tea House' } }, claims: {
    P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'Teahouse.jpg' } } }],
  } },
  // a person who happens to share the name
  Q3: { labels: { en: { value: 'Kenroku-en' } }, claims: {
    P31: [{ mainsnak: { datavalue: { value: { id: 'Q5' } } } }],
    P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'Person.jpg' } } }],
  } },
  // no P18, but an English article whose lead image is free
  Q4: { labels: { en: { value: 'Omicho Market' } }, sitelinks: { enwiki: { title: 'Ōmi-chō Market' } }, claims: {} },
};
let searchHits = [];
let commonsHits = [];
const calls = [];
global.fetch = async (url) => {
  const u = new URL(url);
  calls.push(u.hostname + ' ' + (u.searchParams.get('action') || '') + ' ' + (u.searchParams.get('list') || u.searchParams.get('prop') || ''));
  const json = (data) => ({ ok: true, json: async () => data });
  if (u.hostname === 'www.wikidata.org' && u.searchParams.get('list') === 'search') {
    assert.ok(/nearcoord:3km,/.test(u.searchParams.get('srsearch')), 'the search is pinned to the stop');
    return json({ query: { search: searchHits.map((title) => ({ title })) } });
  }
  if (u.hostname === 'www.wikidata.org' && u.searchParams.get('action') === 'wbgetentities') {
    const entities = {};
    for (const id of u.searchParams.get('ids').split('|')) entities[id] = ENTITIES[id] || { missing: '' };
    return json({ entities });
  }
  if (u.hostname === 'en.wikipedia.org') {
    return json({ query: { pages: [{ title: u.searchParams.get('titles'), pageimage: 'Omicho.jpg' }] } });
  }
  if (u.hostname === 'commons.wikimedia.org' && u.searchParams.get('generator') === 'search') {
    assert.ok(/nearcoord:1km,/.test(u.searchParams.get('gsrsearch')), 'the photo is taken at the stop');
    return json({ query: { pages: commonsHits.map((t, i) => ({ index: i + 1, title: `File:${t}`, imageinfo: [{ mime: 'image/jpeg', width: 4000, height: 3000 }] })) } });
  }
  if (u.hostname === 'commons.wikimedia.org') {
    const file = u.searchParams.get('titles').replace(/^File:/, '');
    return json({ query: { pages: [{ title: `File:${file}`, imageinfo: [{
      mime: 'image/jpeg', width: 4000, height: 3000,
      url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${file}`,
      thumburl: `https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/${file}/330px-${file}`,
      descriptionurl: `https://commons.wikimedia.org/wiki/File:${file}`,
      extmetadata: { Artist: { value: '<a href="x">Someone</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } },
    }] }] } });
  }
  return { ok: false, status: 404 };
};

(async () => {
  console.log('names');
  await check('a label without the type word agrees ("Kenrokuen Garden" / "Kenroku-en")',
    () => assert.ok(namesAgree('Kenrokuen Garden, Kanazawa, Japan', ['Kenroku-en'])));
  await check('a name with words of its own does not ("…Tea House")',
    () => assert.ok(!namesAgree('Kenrokuen Garden, Kanazawa, Japan', ['Kenroku-en Shigure-tei Tea House'])));
  await check('the museum in another city does not ("…, Saitama")',
    () => assert.ok(!namesAgree('The National Museum of Modern Art, Tokyo, Japan', ['The Museum of Modern Art, Saitama'])));
  await check('by name + place, one shared word is not enough (a statue "Mozart" for Café Mozart)',
    () => assert.ok(!namesAgree('Cafe Mozart, Prague, Czechia', ['Mozart'], { strict: true })));
  await check('the search text is the stop\'s own name, without syntax',
    () => assert.strictEqual(searchText('Café "Mozart": -old, Prague'), 'Café Mozart old'));
  await check('distance', () => assert.ok(Math.abs(km({ lat: 0, lon: 0 }, { lat: 1, lon: 0 }) - 111.2) < 0.5));

  console.log('name + place');
  await check('the garden near the stop → its P18, the 330 thumb and a 960 copy', async () => {
    searchHits = ['Q2', 'Q998239'];
    const p = await nearbyPhoto('Kenrokuen Garden, Kanazawa, Japan', KANAZAWA.lat, KANAZAWA.lon);
    assert.ok(p && /330px-Kenrokuen\.jpg$/.test(p.url), JSON.stringify(p));
    assert.ok(/960px-Kenrokuen\.jpg$/.test(p.large));
    assert.strictEqual(p.w, 4000);
    assert.ok(/CC BY-SA 4\.0/.test(p.credit) && /Someone/.test(p.credit));
  });
  await check('a same-named place far away is not the stop', async () => {
    searchHits = ['Q1'];
    assert.strictEqual(await nearbyPhoto('Kenrokuen Garden, Kanazawa, Japan', KANAZAWA.lat, KANAZAWA.lon), null);
  });
  await check('a person by the same name is not the stop', async () => {
    searchHits = ['Q3'];
    assert.strictEqual(await nearbyPhoto('Kenrokuen Garden, Kanazawa, Japan', KANAZAWA.lat, KANAZAWA.lon), null);
  });
  await check('no P18 → the English article\'s free lead image', async () => {
    searchHits = ['Q4'];
    const p = await nearbyPhoto('Omicho Market, Kanazawa, Japan', KANAZAWA.lat, KANAZAWA.lon);
    assert.ok(p && /Omicho\.jpg$/.test(p.url), JSON.stringify(p));
  });
  await check('no coordinates → no search at all', async () => {
    const before = calls.length;
    assert.strictEqual(await nearbyPhoto('Kenrokuen Garden, Kanazawa', NaN, NaN), null);
    assert.strictEqual(calls.length, before);
  });

  console.log('stopPhoto');
  await check('a stop with only a name and a pin is pictured by the free road', async () => {
    searchHits = ['Q998239'];
    const p = await stopPhoto({ placeQuery: 'Kenrokuen Garden, Kanazawa, Japan', lat: KANAZAWA.lat, lon: KANAZAWA.lon });
    assert.ok(p && p.source === 'commons', JSON.stringify(p));
  });
  await check('a Google stop goes free first: no Google call when Wikidata has it', async () => {
    searchHits = ['Q998239'];
    const before = calls.length;
    const p = await stopPhoto({ googlePlaceId: 'ChIJtest', placeQuery: 'Kenrokuen Garden, Kanazawa, Japan', lat: KANAZAWA.lat, lon: KANAZAWA.lon });
    assert.ok(p && p.source === 'commons');
    assert.ok(!calls.slice(before).some((c) => c.startsWith('places.googleapis.com')));
  });

  console.log('Hebrew names at the pin');
  await check('the Hebrew title of a stop matches its Hebrew label', async () => {
    const { heAgree } = require('../lib/stop-photos')._test;
    assert.ok(heAgree("בזיליקת סנטה מריה מג'ורה", ["בזיליקת סנטה מריה מג׳ורה"]));
    assert.ok(heAgree('ביקור בקולוסיאום', ['הקולוסיאום']));
  });
  await check('a neighbour with more words is not the stop', async () => {
    const { heAgree } = require('../lib/stop-photos')._test;
    assert.ok(!heAgree('סנטה מריה מג׳ורה', ['פסל המלך פיליפ הרביעי בסנטה מריה מג׳ורה']));
    assert.ok(!heAgree('ארוחת צהריים בטרסטוורה', ['טרסטוורה']));
    assert.ok(!heAgree('', ['קולוסיאום']));
  });

  console.log('landmarks never pictured by a neighbour (2026-12-14)');
  await check('the place\'s own language and Wikidata\'s English name agree', async () => {
    const { namesAgree } = require('../lib/stop-photos')._test;
    assert.ok(namesAgree('Jardin des Tuileries, Paris, France', ['Tuileries Garden'], { strict: true }));
    assert.ok(namesAgree('Arco da Rua Augusta, Lisbon, Portugal', ['Rua Augusta Arch'], { strict: true }));
    assert.ok(namesAgree('Piazza Navona, Rome', ['Navona Square'], { strict: true }));
    // still two different places
    assert.ok(!namesAgree('Jardin des Tuileries, Paris', ['Tuileries Palace'], { strict: true }));
  });
  await check('a metro station, a bus stop or a car park is never a landmark\'s photo', async () => {
    const { transitEntity, isTransitStop } = require('../lib/stop-photos')._test;
    assert.ok(transitEntity({ kinds: ['Q928830'], desc: '' }));
    assert.ok(transitEntity({ kinds: [], desc: 'Paris Métro station' }));
    assert.ok(transitEntity({ kinds: [], desc: 'multi-storey parking garage in Lisbon' }));
    assert.ok(!transitEntity({ kinds: ['Q1107656'], desc: 'public garden in Paris, France' }));
    assert.ok(!isTransitStop('Jardin des Tuileries, Paris', 'הפוגה בגני הטווילרי'));
    assert.ok(isTransitStop('Tokyo Station, Tokyo', 'תחנת טוקיו'));
  });
  await check('the pin road skips the station named after the garden', async () => {
    const { geoPhoto } = require('../lib/stop-photos')._test;
    const prev = global.fetch;
    const station = { type: 'item', id: 'Q666009', labels: { en: { value: 'Tuileries' } }, descriptions: { en: { value: 'Paris Métro station' } },
      claims: { P31: [{ mainsnak: { datavalue: { value: { id: 'Q928830' } } } }], P18: [{ mainsnak: { datavalue: { value: 'Tuileries metro.jpg' } } }] } };
    const garden = { type: 'item', id: 'Q818517', labels: { en: { value: 'Tuileries Garden' }, he: { value: 'גני טווילרי' } }, aliases: { he: [{ value: 'גני הטווילרי' }] },
      descriptions: { en: { value: 'public garden in Paris, France' } },
      claims: { P31: [{ mainsnak: { datavalue: { value: { id: 'Q1107656' } } } }], P18: [{ mainsnak: { datavalue: { value: 'Jardin des Tuileries.jpg' } } }] } };
    const seen = [];
    global.fetch = async (url) => {
      const u = String(url);
      const j = (data) => ({ ok: true, status: 200, json: async () => data });
      if (u.includes('list=geosearch')) return j({ query: { geosearch: [{ pageid: 1, dist: 90 }, { pageid: 2, dist: 110 }] } });
      if (u.includes('prop=pageprops')) return j({ query: { pages: [{ pageid: 1, pageprops: { wikibase_item: 'Q666009' } }, { pageid: 2, pageprops: { wikibase_item: 'Q818517' } }] } });
      if (u.includes('wbgetentities')) return j({ entities: { Q666009: station, Q818517: garden } });
      if (u.includes('commons.wikimedia.org')) {
        const m = decodeURIComponent(u).match(/File:([^&|]+)/);
        seen.push(m && m[1]);
        return j({ query: { pages: [{ title: 'File:' + (m && m[1]), imageinfo: [{ url: 'https://upload.wikimedia.org/x.jpg', thumburl: 'https://upload.wikimedia.org/x330.jpg', thumbwidth: 330, width: 2000, height: 1300, mime: 'image/jpeg', extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: 'a' } } }] }] } });
      }
      return j({});
    };
    try {
      const p = await geoPhoto('Jardin des Tuileries, Paris, France', 'הפוגה בגני הטווילרי', 48.8635, 2.3275);
      assert.ok(p && !p.error, JSON.stringify(p));
      assert.ok(!seen.some((f) => /metro/i.test(f || '')), 'asked for the station\'s file: ' + seen.join(','));
    } finally { global.fetch = prev; }
  });
  await check('a Hebrew label inside the title counts only with two words or more', async () => {
    const { heInside } = require('../lib/stop-photos')._test;
    assert.ok(heInside('הפוגה בגני הטווילרי', ['גני הטווילרי']));
    assert.ok(!heInside('ארוחת צהריים בטרסטוורה', ['טרסטוורה']));
    assert.ok(!heInside('שיטוט בגן העיר', ['גן העיר']));
  });

  console.log('a landmark the geocoder missed');
  await check('its pin comes from the item with its name near the day, and from no other', async () => {
    const { pinNear } = require('../lib/stop-photos');
    const prev = global.fetch;
    global.fetch = async (url) => {
      const u = new URL(url);
      const json = (data) => ({ ok: true, json: async () => data });
      return u.searchParams.get('list') === 'search'
        ? json({ query: { search: [{ title: 'Q2' }, { title: 'Q998239' }] } }) : json({ entities: ENTITIES });
    };
    try {
      const near = { lat: 36.57, lon: 136.65 };
      assert.deepStrictEqual(await pinNear('Kenrokuen Garden, Kanazawa, Japan', near, 60), { lat: 36.5622, lon: 136.6626 });
      assert.strictEqual(await pinNear('Kanazawa Castle, Kanazawa, Japan', near, 60), null);
      assert.strictEqual(await pinNear('Kenrokuen Garden, Kanazawa, Japan', { lat: 35, lon: 139 }, 60), null, 'too far from the day');
    } finally { global.fetch = prev; }
  });

  console.log('a photo taken there, named after it');
  await check('the file that carries the whole name wins; a map, a plaque and a neighbour do not', async () => {
    const { commonsNear } = _test;
    commonsHits = ['Noto, Palazzo Ducezio.jpg', 'Map of Palazzo Nicolaci.jpg', 'Noto - Palazzo Nicolaci di Villadorata.jpg'];
    const p = await commonsNear('Palazzo Nicolaci, Noto, Sicily, Italy', 'ארמון ניקולאצי', 36.891, 15.069);
    assert.ok(p && /Nicolaci/.test(decodeURIComponent(p.url)) && !/Map/.test(p.url), JSON.stringify(p));
    commonsHits = ['Noto, Palazzo Ducezio.jpg'];
    assert.strictEqual(await commonsNear('Palazzo Nicolaci, Noto, Sicily, Italy', '', 36.891, 15.069), null);
    assert.strictEqual(await commonsNear('Old Market, Catania, Italy', '', 37.5, 15.09), null, 'a type word names nothing');
  });
  await check('a stop with no photo borrows its own town, never another town of the trip', () => {
    const { placeOf } = require('../routes/photos')._test;
    const it = (id, day, q, lat, lon, category) => ({ id, day_number: day, place_query: q, lat, lon, category: category || 'תרבות', title: q || 'שיטוט', area: 'סיציליה' });
    const items = [it(1, 1, 'Palermo Cathedral, Palermo, Sicily, Italy', 38.11, 13.36), it(2, 1, 'Monreale Cathedral, Monreale, Sicily, Italy', 38.08, 13.29),
      it(3, 2, 'Valley of the Temples, Agrigento, Sicily, Italy', 37.29, 13.59), it(4, 3, 'Ortigia Market, Syracuse, Sicily, Italy', 37.06, 15.29),
      it(5, 3, null, null, null), it(6, 4, 'Noto Cathedral, Noto, Sicily, Italy', 36.89, 15.07), it(7, 5, 'Piazza del Duomo, Catania, Sicily, Italy', 37.5, 15.09)];
    const at = placeOf({ days: 5, destinations: [{ name: 'סיציליה', lat: 37.6, lon: 14.0 }] }, items);
    assert.deepStrictEqual([2, 3, 5, 6].map((id) => [at({ id }).home, at({ id }).town]),
      [[false, 'Monreale'], [false, 'Agrigento'], [false, 'Syracuse'], [false, 'Noto']]);
    const rome = [it(1, 1, 'Colosseum, Rome, Italy', 41.89, 12.49), it(2, 2, null, null, null)];
    const inRome = placeOf({ days: 2, destinations: [{ name: 'רומא', lat: 41.9, lon: 12.5 }] }, rome);
    assert.ok(inRome({ id: 1 }).home && inRome({ id: 2 }).home, 'a city trip keeps its own photos');
  });

  console.log('one photo per trip');
  await check('a meal pinned to a sight leaves the photo to the sight', async () => {
    const { onePerPhoto } = require('../routes/photos')._test;
    const crater = { url: 'c.jpg' };
    const items = [{ id: 1, category: 'אוכל' }, { id: 2, category: 'טבע' }, { id: 3, category: 'אוכל' }];
    const out = onePerPhoto(items, { 1: crater, 2: crater, 3: { url: 'noodles.jpg' } });
    assert.deepStrictEqual(Object.keys(out).sort(), ['2', '3']);
  });

  console.log(failed ? `${failed} failed` : 'stop photos: all checks pass');
  process.exit(failed ? 1 : 0);
})();
