// The app's own copy of the site's destination index, for its "new trip" screen:
//   node ios/tools/places.js   writes ios/TripMaker/places.json
// Run again when public/js/destinations.js, countries.js or dest-photos.js change.
const fs = require('fs'), path = require('path'), vm = require('vm');
const COUNTRIES = require('../../public/js/countries.js'), PHOTOS = require('../../public/js/dest-photos.js');
const DEST = require('../../public/js/destinations.js'), EN = require('../../public/js/places-en.js');
// the list itself is private to the file: read it out of a copy
const src = fs.readFileSync(path.join(__dirname, '../../public/js/destinations.js'), 'utf8').replace('return {\n    search,', 'return { index: INDEX,\n    search,');
const m = { exports: {} };
vm.runInNewContext(src, { module: m, require: (f) => ({ './countries.js': COUNTRIES, './places-en.js': EN })[f], console });
const out = m.exports.index.map((d) => {
  const photo = PHOTOS.byName[d.name];
  const at = d.kind === 'country' ? COUNTRIES.pointByCc(d.cc) : null;
  return {
    name: d.name, country: d.country || d.name, flag: COUNTRIES.flagEmoji(d.cc), pop: d.pop, whole: d.kind === 'country' || undefined,
    title: DEST.tripPhrase(d.name), keys: d.keys, photo: photo ? PHOTOS.img(photo, 800) : undefined, lat: at ? at[0] : undefined, lon: at ? at[1] : undefined,
  };
});
fs.writeFileSync(path.join(__dirname, '../TripMaker/places.json'), JSON.stringify(out));
console.log(out.length, 'places,', out.filter((p) => p.photo).length, 'with a photo,', out.filter((p) => p.photo && p.pop === 3).map((p) => p.name).join(' '));
