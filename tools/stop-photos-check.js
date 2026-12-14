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
