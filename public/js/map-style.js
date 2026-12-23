// The trip map's own basemap styles (trip-map.js draws them through MapLibre, under
// Leaflet's pins and route). Loaded only with MapLibre itself, never on its own.
//
// Why a style of our own and not one of OpenFreeMap's ready ones (2026-12: "the map
// is crowded even when minimal, and the layer isn't nice"): a ready style is a map for
// finding your way — every shop icon, bus stop and house number, and every name in
// the local script with the Latin under it (Bangkok's streets came out in Thai). On a
// trip page the map has one job: to be a quiet ground under the day's route. So these
// draw land, water, parks, the road network by importance, faint buildings close in,
// and a few names — places and main roads only. Countries, cities, quarters and seas are
// named in the reader's own language (2026-12-23: a Hebrew app with "Vientiane" and "Thành phố
// Hồ Chí Minh" on its map); streets in Latin letters, the way the signs abroad are read.
// No POI icons at all: the stops are the points of interest.
//
// Tiles and fonts: OpenFreeMap (OpenMapTiles schema) — free, no key, no request
// limits, the planet in vector. Satellite stays Esri's imagery (also keyless), with
// the same quiet labels over it. If any of this fails to load, trip-map.js falls back
// to Esri's raster canvas tiles and says so in the console (PLAYBOOK §2).
const MapStyle = (() => {
  const OFM = 'https://tiles.openfreemap.org';
  const ATTR = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · '
    + '&copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · '
    + '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  const ESRI_IMG = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

  // the site is dark navy (style.css --ink / --ink-2), so the night map is drawn in
  // the same ink: the land a shade off the page, water a shade under it, roads as
  // slightly lighter strokes — the day colours of the route are the only colour on it
  const PAL = {
    night: {
      land: '#161a2f', water: '#0c1122', park: '#16222f', wood: '#172131', sand: '#1b1d30', building: '#1e2339',
      motorway: '#3c4369', primary: '#323859', secondary: '#2a2f4c', minor: '#232842', path: '#20253d', rail: '#262b45',
      casing: null, border: '#3a4064',
      city: '#d9dbea', town: '#a9aec7', suburb: '#7a809f', road: '#727999', waterText: '#4a6390', halo: '#12152a',
    },
    light: {
      land: '#f3f2ee', water: '#c8d8e5', park: '#e1e9d8', wood: '#dee6d4', sand: '#efe9dc', building: '#e7e4dd',
      motorway: '#ffffff', primary: '#ffffff', secondary: '#ffffff', minor: '#ffffff', path: '#ebe8e1', rail: '#dad7d0',
      casing: '#d9d4c9', border: '#b9b4c4',
      city: '#33363f', town: '#4f5360', suburb: '#8a8e99', road: '#7b7f8a', waterText: '#5f7f99', halo: '#ffffff',
    },
    satellite: {
      city: '#ffffff', town: '#f1f1f4', suburb: '#e2e3ea', road: '#eceef4', waterText: '#cfe2f5', halo: 'rgba(8, 10, 20, .78)',
    },
  };

  const NAME = ['coalesce', ['get', 'name:latin'], ['get', 'name_en'], ['get', 'name']];
  const hebrew = typeof document === 'undefined' || document.documentElement.lang !== 'en';
  const PLACE = hebrew ? ['coalesce', ['get', 'name:he'], ...NAME.slice(1)] : NAME;
  // Hebrew is drawn from the right by map-rtl.js, fetched by the map's workers the first time
  // a name needs it. The globe shares the library, so it may be registered already.
  if (hebrew && typeof maplibregl !== 'undefined' && maplibregl.getRTLTextPluginStatus() === 'unavailable') {
    maplibregl.setRTLTextPlugin('/js/map-rtl.js', true).catch((e) => console.warn(`map-style: names in Hebrew may read backwards (${e && e.message})`));
  }

  // What the map holds of the trip itself (dress(), below): where its pins stand, so that no
  // name is drawn under one, and in the view of the whole trip the names of its own towns.
  const PINS = 'trip-pins', TOWNS = 'trip-towns';
  const NEAR_M = 25000;      // a name this close to one of the trip's towns is that town again
  const TOWNS_TILL = 9;      // closer in, the map's own names take over
  const empty = () => ({ type: 'FeatureCollection', features: [] });
  const PLACE_CLASS = { village: ['village'], town: ['town'], city: ['city'] };
  const REG = ['Noto Sans Regular'];
  const BOLD = ['Noto Sans Bold'];
  const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
  const isPoly = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false];
  const cls = (...c) => ['match', ['get', 'class'], c, true, false];
  const zw = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
  const src = 'omt';

  function roads(p) {
    const out = [];
    const road = (id, filter, color, width, minzoom, extra = {}) => {
      out.push({
        id, type: 'line', source: src, 'source-layer': 'transportation', minzoom,
        filter: ['all', isLine, filter],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': width, ...extra },
      });
    };
    const notTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
    road('path', ['all', cls('path', 'track'), notTunnel], p.path, zw(15, .5, 18, 2), 15, { 'line-opacity': .8 });
    road('rail', ['all', cls('rail', 'transit'), notTunnel], p.rail, zw(11, .5, 18, 2.2), 11);
    const minorW = zw(12, .5, 14, 1.4, 16, 4, 18, 11);
    const secW = zw(9, .5, 12, 1.2, 14, 2.6, 16, 6, 18, 15);
    const priW = zw(6, .5, 10, 1.2, 13, 2.6, 16, 7, 18, 18);
    const motW = zw(5, .6, 10, 1.6, 13, 3.2, 16, 8, 18, 20);
    // the pale map draws roads white on a thin casing (how a printed map reads); the
    // night map draws them as plain strokes — a casing in the dark is only noise
    if (p.casing) {
      // added to each width inside the expression: MapLibre takes the zoom only at its top, and
      // ['+', width, 1.4] made it refuse the whole pale style (it fell back to raster tiles)
      const plus = (w) => w.map((v, i) => (i >= 4 && i % 2 === 0 ? v + 1.4 : v));
      road('minor-case', ['all', cls('minor', 'service')], p.casing, plus(minorW), 13);
      road('sec-case', ['all', cls('secondary', 'tertiary')], p.casing, plus(secW), 10);
      road('pri-case', ['all', cls('primary', 'trunk')], p.casing, plus(priW), 8);
      road('mot-case', ['all', cls('motorway')], p.casing, plus(motW), 6);
    }
    road('minor', cls('minor', 'service'), p.minor, minorW, 12);
    road('secondary', cls('secondary', 'tertiary'), p.secondary, secW, 9);
    road('primary', cls('primary', 'trunk'), p.primary, priW, 6);
    road('motorway', cls('motorway'), p.motorway, motW, 5);
    return out;
  }

  // names: a few, and only the ones that tell you where you are — the city, its
  // quarters close in, the main roads at street level, the sea and the river
  function labels(p) {
    const halo = { 'text-halo-color': p.halo, 'text-halo-width': 1.4, 'text-halo-blur': .4 };
    const place = (id, filter, minzoom, maxzoom, size, color, font, extra = {}) => ({
      id, type: 'symbol', source: src, 'source-layer': 'place', minzoom, maxzoom, filter,
      layout: {
        'text-field': PLACE, 'text-font': font, 'text-size': size, 'text-max-width': 8,
        // on its spot, or beside it when a pin is standing there
        'text-variable-anchor': ['center', 'top', 'bottom', 'right', 'left'], 'text-radial-offset': .9,
        'symbol-sort-key': ['coalesce', ['get', 'rank'], 99], ...extra,
      },
      paint: { 'text-color': color, ...halo },
    });
    return [
      // close in, the tiles name every fountain as a lake: a day in Rome was a map of
      // "Fontana di…" with the route under it. So lakes are named down to the town, the sea
      // all the way
      ...[['water-name', 24, ['!', cls('lake')]], ['lake-name', 14, cls('lake')]].map(([id, maxzoom, which]) => ({
        id, type: 'symbol', source: src, 'source-layer': 'water_name', minzoom: 4, maxzoom,
        filter: ['all', ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false], which],
        layout: { 'text-field': PLACE, 'text-font': [hebrew ? 'Noto Sans Regular' : 'Noto Sans Italic'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 10, 10, 13], 'text-letter-spacing': .12, 'text-max-width': 6 },
        paint: { 'text-color': p.waterText, ...halo },
      })),
      ...[['road-name', 14, cls('motorway', 'trunk', 'primary', 'secondary')], ['road-name-minor', 16, cls('tertiary', 'minor')]].map(([id, minzoom, filter]) => ({
        id, type: 'symbol', source: src, 'source-layer': 'transportation_name', minzoom,
        filter: ['all', isLine, filter],
        layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': REG, 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10, 18, 12.5], 'symbol-spacing': 420 },
        paint: { 'text-color': p.road, ...halo },
      })),
      place('suburb', cls('suburb', 'quarter', 'neighbourhood'), 12.5, 24, ['interpolate', ['linear'], ['zoom'], 12.5, 10, 16, 12.5], p.suburb, REG,
        { 'text-transform': 'uppercase', 'text-letter-spacing': .08 }),
      place('village', cls('village'), 11, 24, ['interpolate', ['linear'], ['zoom'], 11, 10, 15, 13], p.town, REG),
      place('town', cls('town'), 8, 24, ['interpolate', ['linear'], ['zoom'], 8, 10.5, 14, 15], p.town, REG),
      place('city', cls('city'), 4, 24, ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 14, 12, 18], p.city, BOLD),
      place('country', cls('country'), 1, 7, ['interpolate', ['linear'], ['zoom'], 2, 10, 6, 14], p.suburb, BOLD,
        { 'text-transform': 'uppercase', 'text-letter-spacing': hebrew ? .06 : .14 }),
      // the last ones are placed first: the pins' room, then the trip's own towns, then the rest
      {
        id: TOWNS, type: 'symbol', source: TOWNS, maxzoom: TOWNS_TILL,
        layout: {
          'text-field': ['get', 'name'], 'text-font': BOLD, 'text-size': 14, 'text-max-width': 9,
          // under the pin, over it, beside it, at its corners; and when two pins and a line take
          // all of those (Luang Prabang had no name), the same a little further off
          'text-variable-anchor-offset': [.75, 1.5].flatMap((d) => [
            'top', [0, d], 'bottom', [0, -d], 'right', [-d, 0], 'left', [d, 0],
            'top-right', [-d * .7, d * .7], 'top-left', [d * .7, d * .7], 'bottom-right', [-d * .7, -d * .7], 'bottom-left', [d * .7, -d * .7],
          ]),
          'text-padding': 1, 'symbol-sort-key': ['get', 'n'],
        },
        paint: { 'text-color': p.city, ...halo, 'text-halo-width': 1.8 },
      },
      {
        id: PINS, type: 'symbol', source: PINS,
        layout: { 'icon-image': 'hold', 'icon-size': ['/', ['get', 'size'], 24], 'icon-allow-overlap': true, 'icon-padding': 1 },
      },
    ];
  }

  function ground(p) {
    return [
      { id: 'land', type: 'background', paint: { 'background-color': p.land } },
      { id: 'sand', type: 'fill', source: src, 'source-layer': 'landcover', filter: ['all', isPoly, cls('sand')], paint: { 'fill-color': p.sand } },
      { id: 'wood', type: 'fill', source: src, 'source-layer': 'landcover', filter: ['all', isPoly, cls('wood', 'grass')], paint: { 'fill-color': p.wood, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, .4, 12, 1] } },
      { id: 'park', type: 'fill', source: src, 'source-layer': 'park', filter: isPoly, paint: { 'fill-color': p.park } },
      { id: 'water', type: 'fill', source: src, 'source-layer': 'water', filter: ['all', isPoly, ['!=', ['get', 'brunnel'], 'tunnel']], paint: { 'fill-color': p.water } },
      { id: 'river', type: 'line', source: src, 'source-layer': 'waterway', minzoom: 8, filter: isLine, paint: { 'line-color': p.water, 'line-width': zw(8, .5, 14, 2, 18, 6) } },
      { id: 'building', type: 'fill', source: src, 'source-layer': 'building', minzoom: 14.5, paint: { 'fill-color': p.building, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 16, .9] } },
      {
        id: 'border', type: 'line', source: src, 'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        paint: { 'line-color': p.border, 'line-width': ['interpolate', ['linear'], ['zoom'], 2, .6, 8, 1.4] },
      },
    ];
  }

  function build(name) {
    const sources = { [src]: { type: 'vector', url: `${OFM}/planet`, attribution: ATTR }, [PINS]: { type: 'geojson', data: empty() }, [TOWNS]: { type: 'geojson', data: empty() } };
    let layers;
    if (name === 'satellite') {
      sources.img = { type: 'raster', tiles: [ESRI_IMG], tileSize: 256, maxzoom: 19, attribution: 'Imagery &copy; Esri' };
      const p = PAL.satellite;
      layers = [{ id: 'img', type: 'raster', source: 'img', paint: { 'raster-saturation': -.08, 'raster-contrast': .04 } }, ...labels(p)];
    } else {
      const p = PAL[name] || PAL.night;
      layers = [...ground(p), ...roads(p), ...labels(p)];
    }
    return { version: 8, glyphs: `${OFM}/fonts/{fontstack}/{range}.pbf`, sources, layers };
  }

  // lay the trip on a map that has loaded: pins [{ lat, lon, size }], towns [{ name, lat, lon }]
  function dress(gl, name, { pins = [], towns = [] }) {
    const point = (x, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [x.lon, x.lat] } });
    if (!gl.hasImage('hold')) gl.addImage('hold', { width: 24, height: 24, data: new Uint8Array(24 * 24 * 4) }); // clear: it only takes the room
    gl.getSource(PINS).setData({ type: 'FeatureCollection', features: pins.map((x) => point(x, { size: x.size })) });
    gl.getSource(TOWNS).setData({ type: 'FeatureCollection', features: towns.map((x, n) => point(x, { name: x.name, n })) });
    const p = PAL[name] || PAL.night;
    const spots = { type: 'MultiPoint', coordinates: towns.map((x) => [x.lon, x.lat]) };
    for (const [id, classes] of Object.entries(PLACE_CLASS)) {
      const own = cls(...classes);
      // around the trip's towns only the big cities are named, to say where in the world it is
      const around = ['all', ['any', ['==', ['get', 'capital'], 2], ['<=', ['coalesce', ['get', 'rank'], 99], 4]], ['>', ['distance', spots], NEAR_M]];
      gl.setFilter(id, towns.length ? ['all', own, ['any', ['>=', ['zoom'], TOWNS_TILL], around]] : own);
      const color = id === 'city' ? p.city : p.town;
      gl.setPaintProperty(id, 'text-color', towns.length ? ['step', ['zoom'], p.suburb, TOWNS_TILL, color] : color);
    }
  }

  return { build, dress, ATTR, PAL };
})();
