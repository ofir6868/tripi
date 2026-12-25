// lib/guide-trips: what "לפתוח את המסלול כטיול שלי" opens. Every guide has its trip, the trip
// has the days the guide promises, and a person could walk each one: hours in order, no empty
// day, no stop an hour of driving away from the one before it with no ride between them.
const assert = require('assert');
const guideTrips = require('../lib/guide-trips');
const { GUIDES } = require('../lib/seo-guides');
const seo = require('../lib/seo');
const { tripOf } = require('../lib/guide-trips/trip');

const KINDS = new Set(Object.values(guideTrips.KINDS));
const LATIN = /^(LX Factory|JBR|MoMA|teamLab.*)$/;
const rad = Math.PI / 180;
const km = (a, b) => {
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const min = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

let stops = 0, bare = 0;
for (const d of seo.DESTINATIONS) {
  const { slug } = d;
  assert.ok(guideTrips.has(slug), `${slug}: a guide with no trip`);
  const { days, items } = guideTrips.get(slug);
  const promised = Math.max(...GUIDES[slug].itinerary.days.at(-1)[0].match(/\d+/g).map(Number));
  assert.strictEqual(days.length, promised, `${slug}: ${days.length} days, the guide says ${promised}`);
  for (const day of days) {
    const of = items.filter((i) => i.day_number === day.day);
    assert.ok(of.length, `${slug} day ${day.day}: nothing in it`);
    assert.ok(day.name.length <= 26, `${slug} day ${day.day}: "${day.name}" does not fit a day chip`);
    of.forEach((it, i) => {
      const at = `${slug} day ${day.day}, "${it.title}"`;
      assert.ok(/^([01]\d|2[0-3]):[0-5]\d$/.test(it.time_label), `${at}: ${it.time_label}`);
      assert.ok(KINDS.has(it.category), `${at}: ${it.category}`);
      // a stop we could not place stands in the day with no pin and no name to look it up by
      if (it.lat == null) { bare++; assert.ok(it.lon == null && !it.place_query, `${at}: half a place`); return; }
      assert.ok(Math.abs(it.lat) <= 90 && Math.abs(it.lon) <= 180 && (it.lat || it.lon), `${at}: no pin`);
      for (const w of `${it.title}`.match(/[A-Za-z][A-Za-z ]+/g) || []) assert.ok(LATIN.test(w.trim()), `${at}: not in Hebrew`);
      const before = of.slice(0, i).filter((x) => x.lat != null).pop();
      if (!before) return;
      assert.ok(min(it.time_label) > min(before.time_label), `${at}: before the stop above it`);
      const ride = it.category === guideTrips.KINDS.t || before.category === guideTrips.KINDS.t;
      const speed = km(before, it) / ((min(it.time_label) - min(before.time_label)) / 60);
      assert.ok(ride || speed <= 35, `${at}: ${Math.round(km(before, it))} km after "${before.title}"`);
    });
  }
  const t = tripOf(slug);
  assert.ok(t.title && t.country && /^https:/.test(t.cover_image), `${slug}: ${JSON.stringify([t.title, t.country, t.cover_image])}`);
  assert.strictEqual(t.plan_state.guide, slug);
  assert.strictEqual(t.plan_state.stage, 'done');
  const page = seo.renderDestination(d, []);
  assert.strictEqual(page.split(`data-guide-trip="${slug}"`).length - 1, 3, `${slug}: the button is at the top, under the route and on the bar`);
  assert.ok(!page.includes('seo-cta'), `${slug}: a second kind of build button`);
  stops += items.length;
}
assert.ok(bare <= stops / 50, `${bare} stops with no pin`);
assert.strictEqual(guideTrips.slugs().length, seo.DESTINATIONS.length, 'a trip with no guide');
console.log(`guide-trips: ${seo.DESTINATIONS.length} guides open as a trip, ${stops} stops, ${bare} with no pin`);
