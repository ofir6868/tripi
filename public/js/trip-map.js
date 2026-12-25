// The trip's own map: one day's stops, numbered in walking order, on tiles that cost
// nothing and need no key (Leaflet, vendored — /vendor/leaflet). Every verified stop
// carries lat/lon, so the map shows the route you will actually walk, day by day; a
// stop without coordinates is skipped on the map and greyed in the strip below it —
// the same convention as the travel-leg chain in trip.js.
//
// It is a view of the itinerary, one tap away on the switch over the days ("לפי יום | כל
// הימים | מפה", Ofir, Dec 23 2026: "צריך אולי מסך מפה") — not a sixth place in the dock, and
// no longer a card folded in a tab, where it took two taps to reach. The page system
// (trip-pages.js) opens it, slides it and closes it like every other page: its address is
// #map, back closes it, "מסלול" stays lit under it, and a page opened from it comes back to
// it. It opens on the day being read (every day at once from "כל הימים"), and a day picked
// on it is the day the itinerary shows on the way back.
//
// The tiles fill the canvas edge to edge, and everything else floats on them in glass: the
// way back and the day strip along the top, a control stack on the left (fit · my location ·
// style). Under the canvas, the day's stops as a strip of small cards: a card selects its
// pin, a second tap opens the stop (the one stop sheet, TripCalendar.openStop).
//
// Nothing here is built before the first tap: Leaflet draws and MapLibre (a megabyte, unless
// the hero's globe already brought it) is asked for when the finger lands on "מפה".
//
// Basemaps, and why they are what they are (PLAYBOOK §2 — keyless first, graceful
// fall always): the streets layer used to come from CARTO's public raster endpoint,
// which started answering every tile with a 200 and an "API KEY REQUIRED" image in
// 2026-10 — a map that silently went blank. Each style now names its sources in
// order, and a source whose first tiles all fail is swapped for the next one, with
// a console.warn, so the next outage is at least loud (PLAYBOOK §2 — quiet is a bug).
// A 200 with the wrong picture in it cannot be caught this way; that is why CARTO
// is simply gone.
//
// A wide screen has the itinerary in a panel beside the map, every day in its own colour on
// both (Wanderlog, Google Travel); a phone keeps the strip and the stop panel — a side panel
// on a phone is a map you can no longer see. A trip that has started can also be flown over
// in 3D and saved as a video (trip-flyover.js, loaded only when asked).
const TripMap = (() => {
  let map = null;
  let base = null;          // the big map's tile layers — see mountBase
  let pinLayer = null;      // numbered markers (above the route)
  let routeLayer = null;    // the walking-order line
  let lodgeLayer = null;    // where each day ends: the night's hotel, and the walk to it
  let youLayer = null;      // the traveller's own position (locate)
  let shotLayer = null;     // the day's own pictures, where they were taken (trip-day-photos.js)
  let ctx = null;
  let selectedDay = 1;      // 0 = every day at once (the overview)
  let activeId = null;      // the stop the strip has selected (its pin is lit)
  let onScreen = false;     // the map's page is the one open
  let framed = false;       // the map has shown a day once — later re-frames fly, the first one cuts
  let geoWatch = null;
  let miniMap = null;       // the stop sheet's static map, one at a time
  // Basemaps (2026-12, "the map is crowded even when minimal, and the layer isn't
  // nice"): three styles, each a vector map of our own (map-style.js — OpenFreeMap's
  // free planet tiles drawn through MapLibre, under Leaflet's own pins and route):
  // land, water, roads by importance and a handful of Latin names, nothing else.
  // MapLibre is a megabyte, so it is fetched once the page is up; until it arrives
  // the canvas is the night map's own ground colour, and if it does not arrive in a
  // few seconds (slow line) the Esri raster tiles of the same style stand in and are
  // swapped out when it does. No WebGL, a script that fails, or tiles that error
  // before the first frame → the raster tiles for the visit, with a console.warn
  // (PLAYBOOK §2 — keyless first, graceful fall, quiet is a bug).
  //
  // The earlier history still holds: CARTO's raster endpoint started answering every
  // tile with an "API KEY REQUIRED" picture in 2026-10, so it is gone for good.
  const STYLE_KEY = 'tripmaker_map_style2'; // a new key: everyone starts on the new night map
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
  const ESRI_ATTR = 'Tiles &copy; Esri';
  const STYLES = {
    night: {
      label: 'כהה',
      title: 'מפה כהה ושקטה, בצבעי האתר',
      // Esri's canvas is drawn to zoom 16; Leaflet scales those tiles up to 18
      raster: [
        { url: `${ESRI}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`, opts: { maxNativeZoom: 16, maxZoom: 19, attribution: ESRI_ATTR } },
        { url: `${ESRI}/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, opts: { maxNativeZoom: 16, maxZoom: 19 } },
      ],
    },
    light: {
      label: 'בהיר',
      title: 'מפה בהירה ושקטה',
      raster: [
        { url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, opts: { maxNativeZoom: 16, maxZoom: 19, attribution: ESRI_ATTR } },
        { url: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, opts: { maxNativeZoom: 16, maxZoom: 19 } },
      ],
    },
    satellite: {
      label: 'לוויין',
      title: 'צילום לוויין עם שמות המקומות',
      photo: true,
      raster: [
        { url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, opts: { maxZoom: 19, attribution: ESRI_ATTR } },
        { url: `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, opts: { maxZoom: 19 } },
      ],
    },
  };
  const STYLE_ORDER = ['night', 'light', 'satellite'];
  // what a choice from the old picker (tripmaker_map_style) becomes
  const OLD_STYLE = { streets: 'night', dark: 'night', satellite: 'satellite', hybrid: 'satellite' };
  let mapStyle = 'night';

  // ---- the vector engine: MapLibre + the Leaflet bridge + our styles, fetched once ----
  let glState = 'idle'; // idle → loading → ready | failed
  let glPromise = null;
  function webglOk() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
  }
  function loadGL() {
    if (glPromise) return glPromise;
    if (!webglOk()) {
      console.warn('trip-map: no WebGL in this browser — using raster tiles');
      glState = 'failed';
      glPromise = Promise.reject(new Error('no webgl'));
      glPromise.catch(() => {});
      return glPromise;
    }
    glState = 'loading';
    loadCss('/vendor/maplibre/maplibre-gl.css');
    glPromise = (typeof maplibregl !== 'undefined' ? Promise.resolve() : loadScript('/vendor/maplibre/maplibre-gl.js'))
      .then(() => Promise.all([
        L.maplibreGL ? null : loadScript('/vendor/maplibre/leaflet-maplibre-gl.js'),
        typeof MapStyle !== 'undefined' ? null : loadScript('/js/map-style.js'),
      ]))
      .then(() => {
        if (!L.maplibreGL || typeof MapStyle === 'undefined') throw new Error('bridge missing');
        glState = 'ready';
      });
    glPromise.catch((e) => {
      glState = 'failed';
      console.warn(`trip-map: the vector map did not load (${e && e.message}) — using raster tiles`);
    });
    return glPromise;
  }
  // the little-category emoji: same table as the calendar's tiles, so a stop looks
  // the same in the strip as it does in the list
  const CAT_EMOJI = {
    'אטרקציה': '🎡', 'אוכל': '🍜', 'טבע': '🌿', 'ים': '🏖️', 'תרבות': '🎭',
    'קניות': '🛍️', 'לינה': '🏨', 'נוף': '🌄', 'חיי לילה': '🌙',
  };
  // one colour per day, the same in the pins, the route, the panel and the flyover —
  // so "day 3 is the blue one" holds everywhere. Picked to read on pale streets, the
  // dark canvas and satellite photo alike; a long trip wraps around.
  const DAY_COLORS = ['#ff964a', '#6fd3b8', '#7cb8ff', '#ff8fb1', '#c3a6ff', '#ffd75e', '#ff8a6b', '#9be36d'];
  const dayColor = (day) => DAY_COLORS[(Math.max(day, 1) - 1) % DAY_COLORS.length];
  const stopEmoji = (it) => it.category === 'נסיעה'
    ? (typeof TripModals !== 'undefined' ? TripModals.travelIcon(it) : '🧳')
    : (CAT_EMOJI[it.category] || '📍');
  const esc = (s) => (typeof TRIPMAKER !== 'undefined' ? TRIPMAKER.esc(s) : String(s == null ? '' : s));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = () => matchMedia('(pointer: coarse)').matches;
  const narrow = () => matchMedia('(max-width: 640px)').matches;
  const fmtMin = (min) => (min < 60 ? `${min} דק׳` : `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} שע׳`);
  const kmApart = (a, b) => {
    const rad = Math.PI / 180;
    return Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(b.lat * rad));
  };

  const available = () => typeof L !== 'undefined';
  const $ = (id) => document.getElementById(id);
  const card = () => $('page-map');

  // ---- icons (inline SVG, stroke = currentColor) ----
  const IC = {
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    fit: '<svg viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="2.5"/></svg>',
    locate: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3"/></svg>',
    collapse: '<svg viewBox="0 0 24 24"><path d="M6 18 18 6M6 6l12 12"/></svg>',
    walk: '<svg viewBox="0 0 24 24"><circle cx="13" cy="4" r="1.6"/><path d="m9 21 2.4-6.2L9.5 12l1-5 3 .4 1.7 3.1L18 12"/><path d="m11.4 14.8 3 2.2 1 4"/><path d="M10.5 7 7.5 9l-.8 3"/></svg>',
    car: '<svg viewBox="0 0 24 24"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
  };

  // The stop on the map (2026-12, "crowded even when minimal"): a small dot in the
  // day's colour with its number in it, ringed in white so it holds on every style —
  // the photo bubbles it replaces were 48px each and a day of eight stops buried its
  // own route. The photo lives where there is room for it: the strip under the map,
  // the stop panel and the sheet. The selected stop grows and its
  // hour and name come out beside it. The
  // overview (every day at once) draws plain dots without numbers.
  const photoOf = (it) => (typeof TripPhotos !== 'undefined' ? TripPhotos.get(it.id) : null);
  const dotIcon = (it, n, i, small) => {
    const size = small ? 12 : 24;
    return L.divIcon({
      className: 'map-dot-wrap' + (small ? ' map-dot-small' : ''),
      html: `<span class="map-dot" style="--pin:${dayColor(it.day_number)};animation-delay:${Math.min(i || 0, 24) * 40}ms">${small ? '' : `<b>${n}</b>`}<span class="mdot-label">${it.time_label ? `<i dir="ltr">${esc(it.time_label)}</i>` : ''}${esc(it.title)}</span></span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  };

  // a flight / train / bus / ferry is not a place you stand in: no pin, no walk through
  // it — it is drawn as an arc from where it leaves to where it lands (drawLegs)
  const isLeg = (it) => typeof TripTransit !== 'undefined' && TripTransit.isLeg(it);
  const located = (it) => it.lat != null && it.lon != null && !isLeg(it);
  const legEnds = (it) => {
    const t = it.transit;
    const ok = (e) => e && e.lat != null && e.lon != null;
    return t && ok(t.from) && ok(t.to) ? [[+t.from.lat, +t.from.lon], [+t.to.lat, +t.to.lon]] : null;
  };
  const curLegs = () => ctx.items().filter((it) => (!selectedDay || it.day_number === selectedDay) && legEnds(it));
  const dayItems = (day) => ctx.items().filter((it) => it.day_number === day);
  const dayStops = (day) => dayItems(day).filter(located);
  // what the map is showing: one day's stops, or (overview) every located stop in
  // trip order. `num` is the stop's number within its own day — the pin's label
  const curStops = () => {
    if (selectedDay) return dayStops(selectedDay);
    return ctx.items().filter(located).slice().sort((a, b) => a.day_number - b.day_number);
  };
  // the trip day today falls on, or 0 when the trip is not happening today
  const todayDay = () => {
    const s = ctx.dayDate && ctx.dayDate(1);
    if (!s) return 0;
    s.setHours(0, 0, 0, 0);
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const d = Math.round((t - s) / 86400000) + 1;
    return d >= 1 && d <= ctx.trip.days ? d : 0;
  };
  // ---- the way between the towns ----
  //
  // The whole trip was dots with no order between them (2026-12-23): which town comes first,
  // and where to from there? The towns are the ones the nights are spent in (TripBases), so
  // a day out of Lisbon draws nothing. A trip that stays in one town has none.
  const bases = () => (ctx.state && typeof TripBases !== 'undefined' ? TripBases.of(ctx.state).filter((b) => b.lat != null) : []);
  const HOP_KM = 25;
  function hops() {
    const out = [];
    const list = bases().map((b) => ({ lat: b.lat, lon: b.lon, from: b.from, to: b.to }));
    // the last day has no night: it counts when it ends somewhere else
    const end = dayStops(ctx.trip.days).pop();
    if (end && list.length) list.push({ lat: +end.lat, lon: +end.lon, from: ctx.trip.days, to: ctx.trip.days, last: true });
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1], b = list[i];
      if (kmApart(a, b) > (b.last ? 60 : HOP_KM)) out.push([a, b]);
    }
    return out;
  }
  // the towns' names, each once, where the trip first sleeps in it. One the page has no
  // Hebrew for is left to the map
  function tripTowns() {
    const seen = new Map();
    for (const b of bases()) {
      const name = TripBases.label(b);
      const own = b.one || !b.town || name !== b.area;
      if (name && own && !TripBases.ccOf(name) && !seen.has(name)) seen.set(name, { name, lat: b.lat, lon: b.lon });
    }
    return seen.size > 1 ? [...seen.values()] : [];
  }
  const numInDay = (it) => dayStops(it.day_number).findIndex((s) => s.id === it.id) + 1;

  // ---- the overnight point ----
  //
  // A hotel is never a stop (it lives on the hotels page, with its nights and its price);
  // the map draws it on its own as the place the day ends — night N is slept after day N.
  // A house-shaped pin, not a photo bubble, so it never reads as one more stop, joined to
  // the day's last stop by a thin faint walk (solid — dashes read cheap). A tap opens the hotel's card.
  const nightHotel = (day) => (ctx && ctx.state && typeof TripModals !== 'undefined' && TripModals.nightHotel
    && day >= 1 && day < ctx.trip.days ? TripModals.nightHotel(ctx.state, day) : null);
  const placedHotel = (h) => h && h.lat != null && h.lon != null;
  // what the map shows: the selected day's night, or (overview) every night's stay once
  const curLodging = () => {
    const days = selectedDay ? [selectedDay] : Array.from({ length: ctx.trip.days }, (_, i) => i + 1);
    const out = [];
    for (const d of days) {
      const h = nightHotel(d);
      if (!placedHotel(h)) continue;
      const seen = out.find((x) => x.hotel.id === h.id);
      if (seen) seen.nights.push(d); else out.push({ hotel: h, day: d, nights: [d] });
    }
    return out;
  };
  const LODGE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-5h18v5"/><path d="M3 13V6"/><path d="M7 13v-3h4v3"/></svg>';
  const lodgeIcon = (l, small) => L.divIcon({
    className: 'map-lodge-wrap' + (small ? ' map-lodge-small' : '') + (l.hotel.status === 'idea' ? ' is-idea' : ''),
    html: `<span class="map-lodge" style="--pin:${dayColor(l.day)}">
        <span class="ml-roof"></span>
        <span class="ml-body">${LODGE_SVG}</span>
        <span class="ml-label"><b>${l.nights.length > 1 ? `לילות ${l.nights[0]}–${l.nights[l.nights.length - 1]}` : `לילה ${l.day}`}</b>${esc(l.hotel.name)}</span>
      </span>`,
    iconSize: [small ? 30 : 38, small ? 34 : 44],
    iconAnchor: [small ? 15 : 19, small ? 34 : 44],
  });
  function drawLodging(stops) {
    lodgeLayer.clearLayers();
    const lodging = curLodging();
    for (const l of lodging) {
      const at = [+l.hotel.lat, +l.hotel.lon];
      // the walk home from the last stop of each day it ends
      for (const d of l.nights) {
        const last = stops.filter((s) => s.day_number === d).pop();
        if (last && kmApart({ lat: last.lat, lon: last.lon }, { lat: at[0], lon: at[1] }) < 60) {
          lodgeLayer.addLayer(L.polyline([[last.lat, last.lon], at], {
            className: 'route-home', color: dayColor(d), weight: selectedDay ? 2.5 : 1.5, opacity: .45,
            lineCap: 'round', interactive: false,
          }));
        }
      }
      const m = L.marker(at, {
        icon: lodgeIcon(l, !selectedDay), title: '', keyboard: true, riseOnHover: true, zIndexOffset: -100,
        alt: `לינה, לילה ${l.day}: ${l.hotel.name}`,
      });
      m.on('click', () => openLodging(l.day));
      lodgeLayer.addLayer(m);
    }
    return lodging.map((l) => [+l.hotel.lat, +l.hotel.lon]);
  }
  function openLodging(night) {
    if (!ctx.openHotel) return;
    TRIPMAKER.track?.('overnight_open', { trip_id: ctx.trip.id, night, from: 'map' });
    ctx.openHotel(night); // over the map: back returns here
  }

  // ---- basemaps ----

  function readStyle() {
    try {
      const saved = localStorage.getItem(STYLE_KEY);
      if (saved && STYLES[saved]) return saved;
      const old = OLD_STYLE[localStorage.getItem('tripmaker_map_style')];
      if (old) return old;
    } catch { /* storage blocked */ }
    return 'night';
  }

  // Lay a style on a map. `holder` keeps what is mounted so a style switch can take
  // it off again — one per map, since the stop sheet's little map shares this code.
  // The vector map when MapLibre is (or becomes) ready; the raster tiles while it is
  // late, and for good once it has failed.
  let vectorDown = false; // tiles or WebGL failed once — the raster holds for the visit
  const RASTER_GRACE = 2500;
  // starting WebGL takes the main thread for a moment; it waits for the page's slide to end
  let holdUntil = 0;
  function clearBase(m, holder) {
    (holder.tiles || []).forEach((l) => m.removeLayer(l));
    holder.tiles = [];
    if (holder.gl) { try { m.removeLayer(holder.gl); } catch { /* already gone */ } holder.gl = null; }
    holder.dressed = null; // set once the next one has loaded
    clearTimeout(holder.wait);
  }
  function mountRaster(m, name, holder) {
    clearBase(m, holder);
    holder.kind = 'raster';
    holder.mounted = name;
    STYLES[name].raster.forEach((src, i) => {
      holder.tiles.push(L.tileLayer(src.url, i ? { ...src.opts, pane: 'overlayPane' } : src.opts).addTo(m));
    });
    // the place names of the raster layer sit in the overlay pane — under the route
    holder.tiles.slice(1).forEach((l) => l.bringToBack());
    syncBaseClass(holder);
  }
  function mountVector(m, name, holder) {
    let layer;
    try {
      layer = L.maplibreGL({
        style: MapStyle.build(name),
        interactive: false,
        attributionControl: { customAttribution: name === 'satellite' ? `${MapStyle.ATTR} · Imagery &copy; Esri` : MapStyle.ATTR },
        fadeDuration: 120,
        maxTileCacheZoomLevels: 3,
      });
      clearBase(m, holder);
      layer.addTo(m);
    } catch (e) {
      vectorDown = true;
      console.warn(`trip-map: the vector map could not start (${e && e.message}) — using raster tiles`);
      mountRaster(m, name, holder);
      return;
    }
    holder.gl = layer;
    holder.kind = 'vector';
    holder.mounted = name;
    syncBaseClass(holder);
    const gl = layer.getMaplibreMap();
    let loaded = false;
    let errors = 0;
    const giveUp = (why) => {
      if (loaded || holder.gl !== layer) return;
      vectorDown = true;
      console.warn(`trip-map: the vector map ${why} — falling back to raster tiles`);
      mountRaster(m, name, holder);
    };
    const t = setTimeout(() => giveUp('did not draw within 12s'), 12000);
    gl.once('load', () => { loaded = true; clearTimeout(t); });
    // before its first name is placed, so none has to move
    if (holder === base) gl.once('style.load', () => { if (holder.gl === layer) { base.dressed = ''; dress(); } });
    gl.on('error', (e) => {
      if (loaded) return; // a stray tile later on is not worth a whole other map
      if (++errors >= 3) giveUp(`keeps failing (${e && e.error && e.error.message})`);
    });
  }
  // what the vector map is told of the trip (MapStyle.dress): where the pins stand, so its
  // names keep clear of them, and on the whole trip the names of the towns it goes through
  function dress() {
    if (!base || !base.gl || base.dressed == null || !ctx) return;
    const pins = [];
    if (pinLayer) for (const l of [...pinLayer.getLayers(), ...lodgeLayer.getLayers()]) {
      const icon = l.getLatLng && l.options.icon;
      if (!icon) continue;
      const at = l.getLatLng();
      pins.push({ lat: at.lat, lon: at.lng, size: icon.options.iconSize[0] + 2 });
    }
    if (!selectedDay) pins.push(...hopRoom);
    const towns = selectedDay ? [] : tripTowns();
    const sig = JSON.stringify([mapStyle, pins, towns]);
    if (sig === base.dressed) return;
    try { MapStyle.dress(base.gl.getMaplibreMap(), base.mounted, { pins, towns }); base.dressed = sig; } catch (e) { console.warn(`trip-map: the names stay as they are (${e && e.message})`); }
  }

  function mountBase(m, name, holder) {
    holder.want = name;
    if (vectorDown || glState === 'failed') { mountRaster(m, name, holder); return; }
    // the bridge reads the Leaflet map's centre when it is added — a map with no view
    // yet (the very first paint) gets its base the moment it has one
    if (!m._loaded) { m.whenReady(() => { if (holder.want === name && holder.mounted !== name) mountBase(m, name, holder); }); return; }
    const slide = holdUntil - performance.now();
    if (glState === 'ready' && slide <= 0) { mountVector(m, name, holder); return; }
    loadGL();
    clearTimeout(holder.wait);
    holder.wait = setTimeout(() => {
      if (holder.want === name && holder.mounted !== name && !holder.dead && m._container) mountRaster(m, name, holder);
    }, RASTER_GRACE);
    glPromise.then(() => new Promise((go) => setTimeout(go, Math.max(0, holdUntil - performance.now())))).then(() => {
      if (holder.want !== name || holder.dead || !m._container || (holder.kind === 'vector' && holder.mounted === name)) return;
      mountVector(m, name, holder);
    }, () => {
      if (holder.want !== name || holder.dead || !m._container || holder.mounted === name) return;
      mountRaster(m, name, holder);
    });
  }
  // the canvas behind the tiles takes the style's ground colour, so the moment before
  // the first tile is the map's own colour, never a grey flash
  function syncBaseClass(holder) {
    const c = card();
    if (c && holder === base) c.dataset.base = holder.kind || '';
  }

  function applyStyle(name, persist) {
    mapStyle = STYLES[name] ? name : 'night';
    if (persist) {
      try { localStorage.setItem(STYLE_KEY, mapStyle); } catch { /* ignore */ }
    }
    const c = card();
    if (c) {
      c.dataset.style = mapStyle;
      c.classList.toggle('map-photo', !!STYLES[mapStyle].photo);
    }
    if (map) {
      mountBase(map, mapStyle, base);
      // the route's soft edge follows the ground (dark on dark, white on pale)
      const [edge, edgeOp] = CASING[mapStyle] || CASING.night;
      routeLayer?.eachLayer((l) => { if (l.options.className === 'route-casing') l.setStyle({ color: edge, opacity: edgeOp }); });
    }
    renderLayerPicker();
  }

  // ---- the style picker: three swatches ----
  //
  // Drawn, not fetched: each swatch is a little picture of that style — its land,
  // water, a road and the route over it — in the style's own colours (map-style.js
  // shares the palette); satellite shows a real imagery tile of where the map is.
  const SWATCH = {
    night: { land: '#161a2f', water: '#0c1122', road: '#323859', park: '#16222f' },
    light: { land: '#f3f2ee', water: '#c8d8e5', road: '#ffffff', park: '#e1e9d8' },
  };
  const swatchSvg = (p) => `<svg viewBox="0 0 68 48" aria-hidden="true"><rect width="68" height="48" fill="${p.land}"/>
      <path d="M0 34c12-4 20 6 34 2s20-10 34-6v18H0Z" fill="${p.water}"/><rect x="40" y="6" width="18" height="12" rx="3" fill="${p.park}"/>
      <path d="M-2 22 70 12M20 -2l6 50" stroke="${p.road}" stroke-width="3" fill="none"/>
      <path d="M10 30 26 18 44 24 58 10" stroke="#ff964a" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function tileXY(lat, lon, z) {
    const n = 2 ** z;
    const x = Math.floor(((lon + 180) / 360) * n);
    const r = (lat * Math.PI) / 180;
    const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
    return { x: Math.min(Math.max(x, 0), n - 1), y: Math.min(Math.max(y, 0), n - 1), z };
  }

  function renderLayerPicker() {
    const pop = $('map-layers');
    if (!pop) return;
    if (!pop.childElementCount) {
      pop.innerHTML = STYLE_ORDER.map((id) => {
        const spec = STYLES[id];
        return `<button type="button" class="map-layer" role="menuitemradio" data-style="${id}"${spec.title ? ` title="${spec.title}"` : ''}>
          <span class="ml-thumb">${SWATCH[id] ? swatchSvg(SWATCH[id]) : ''}</span><span class="ml-label">${spec.label}</span></button>`;
      }).join('');
      pop.querySelectorAll('.map-layer').forEach((b) => {
        b.onclick = () => { applyStyle(b.dataset.style, true); closeLayers(); };
      });
    }
    pop.querySelectorAll('.map-layer').forEach((b) => {
      const on = b.dataset.style === mapStyle;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('map-btn-layers')?.setAttribute('aria-expanded', pop.hidden ? 'false' : 'true');
  }

  // the satellite swatch is a real picture of where the map is, fetched on first open
  function fillThumbs() {
    const pop = $('map-layers');
    if (!pop || pop.dataset.thumbs || !map) return;
    pop.dataset.thumbs = '1';
    const c = map.getCenter();
    const t = tileXY(c.lat, c.lng, 13);
    const sat = pop.querySelector('.map-layer[data-style="satellite"] .ml-thumb');
    if (sat) sat.innerHTML = `<img alt="" loading="lazy" decoding="async" src="${ESRI}/World_Imagery/MapServer/tile/${t.z}/${t.y}/${t.x}">`;
  }

  function openLayers() {
    const pop = $('map-layers');
    if (!pop) return;
    fillThumbs();
    pop.hidden = false;
    renderLayerPicker();
    pop.querySelector('.map-layer.active')?.focus();
    setTimeout(() => document.addEventListener('pointerdown', onOutside), 0);
  }
  function closeLayers() {
    const pop = $('map-layers');
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    renderLayerPicker();
    document.removeEventListener('pointerdown', onOutside);
  }
  function onOutside(e) {
    if (e.target.closest('#map-layers, #map-btn-layers')) return;
    closeLayers();
  }

  // ---- the map itself ----

  // the tiles' licences ask for their credit on the map; it is kept, folded to a
  // small "i" in the corner (trip.css) that opens on a tap, instead of a text strip
  function compactAttribution(ctrl) {
    const el = ctrl.getContainer();
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-label', 'קרדיטים למפה');
    const toggle = (e) => {
      if (e.target.closest('a')) return;
      el.classList.toggle('is-open');
    };
    el.addEventListener('click', toggle);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); } });
    return ctrl;
  }

  function ensureMap() {
    if (map) return map;
    const el = $('trip-map');
    map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      zoomSnap: .5,
      minZoom: 2,
      maxZoom: 19,
      wheelPxPerZoomLevel: 120,
    });
    // the attribution sits bottom-left, under the controls, so the bottom-right
    // corner stays free for the destination chip — folded to a small "i"
    compactAttribution(L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map));
    base = { tiles: [], gl: null };
    applyStyle(mapStyle, false);
    loadGL(); // start fetching the engine now; the base mounts once the map has a view
    routeLayer = L.featureGroup().addTo(map);
    lodgeLayer = L.featureGroup().addTo(map);
    pinLayer = L.featureGroup().addTo(map);
    youLayer = L.featureGroup().addTo(map);
    shotLayer = L.featureGroup().addTo(map);
    map.on('click', closeLayers);
    map.on('dragstart', closeLayers);
    map.on('zoomend', fitArrows);
    wireControls();
    // Leaflet measures itself once: again whenever the canvas changes (the strip comes and
    // goes, the phone turns), but not while the page is closed and the canvas is nothing
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => { if (map && el.clientWidth) map.invalidateSize({ animate: false }); }).observe(el);
    }
    // crossing the phone breakpoint swaps panel ⇄ strip
    matchMedia('(max-width: 640px)').addEventListener?.('change', () => {
      if (!onScreen) return;
      renderPanel(); renderDetail(); pinsSig = null; renderPins();
    });
    return map;
  }

  function wireControls() {
    const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
    on('map-btn-in', () => map.zoomIn());
    on('map-btn-out', () => map.zoomOut());
    on('map-btn-fit', () => { pinsSig = null; renderPins(); });
    on('map-btn-locate', toggleLocate);
    on('map-btn-layers', () => ($('map-layers').hidden ? openLayers() : closeLayers()));
    on('map-btn-fly', () => openFlyover());
    document.addEventListener('keydown', (e) => {
      if (!onScreen || document.querySelector('.modal-backdrop.open, .tp-sheet.open')) return; // the sheet above the map has the keys
      if (e.key === 'Escape') {
        if (!$('map-layers').hidden) { closeLayers(); return; }
        if (activeId != null) { clearActive(); return; }
        TripPages.close();
        return;
      }
      // the arrow keys walk the day (RTL — left is onward)
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepActive(1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepActive(-1); }
    });
  }

  // a transient line over the map — "no located stops today", a locate error
  let noteTimer = null;
  function say(msg, ms) {
    const el = $('map-note');
    if (!el) return;
    clearTimeout(noteTimer);
    el.textContent = msg || '';
    el.hidden = !msg;
    if (msg && ms) noteTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  // ---- opening and closing (trip-pages.js calls these as the map's page comes and goes) ----

  let cameFrom = null;  // what opened it, until it is drawn: 'switch' | 'toolbar'
  let everDrawn = false;
  let openedOn = 0;     // the day it opened on, to tell a day picked here from the one read

  // the finger is on "מפה": the engine starts on its way before the tap is over
  function warm() { if (available() && !vectorDown) loadGL(); }

  function open(from) {
    cameFrom = from || 'switch';
    TripPages.open('map');
  }

  function onOpen() {
    onScreen = true;
    if (!ctx) return; // nothing to pin yet: the embed is up (trip.js), or init() is on its way
    // opened, rather than come back to from a page laid over it
    const from = cameFrom || (everDrawn ? null : 'link');
    cameFrom = null;
    everDrawn = true;
    if (from) {
      selectedDay = Math.min(Math.max(ctx.dayAt ? ctx.dayAt() : 1, 0), ctx.trip.days);
      openedOn = selectedDay;
      activeId = null;
      pinsSig = null;
      framed = false; // it opens already on its day, no flight from wherever it was left
      fresh(true);
      holdUntil = performance.now() + (reduced() ? 0 : 380);
      TRIPMAKER.track?.('map_full_open', { code: ctx.trip.share_code, days: ctx.trip.days, from, day: selectedDay });
    }
    ensureMap();
    map.invalidateSize({ animate: false });
    draw();
  }

  function onClose() {
    onScreen = false;
    fresh(false);
    closeLayers();
    stopLocate();
    ctx?.onClose?.(selectedDay, selectedDay !== openedOn);
    openedOn = selectedDay;
  }

  // The pins drop in and the cards rise when a day comes up, and only then: a page that is
  // hidden and shown again starts its CSS animations over, so on the way out, and on the way
  // back from a tab, the strip stood empty for a moment
  let freshT = 0;
  function fresh(on) {
    clearTimeout(freshT);
    card()?.classList.toggle('map-fresh', on);
    if (on) freshT = setTimeout(() => fresh(false), 1600);
  }

  function draw() {
    renderPanel(); // first: the pins are framed in the room it leaves
    renderDayChips(); renderPins(); renderStrip();
  }

  // ---- my location ----

  function toggleLocate() {
    if (geoWatch != null) { stopLocate(); return; }
    if (!navigator.geolocation) { say('הדפדפן הזה לא יודע איפה אתם', 2600); return; }
    const btn = $('map-btn-locate');
    btn?.classList.add('busy');
    let first = true;
    geoWatch = navigator.geolocation.watchPosition((pos) => {
      btn?.classList.remove('busy');
      btn?.classList.add('on');
      btn?.setAttribute('aria-pressed', 'true');
      const { latitude: lat, longitude: lon, accuracy } = pos.coords;
      drawYou(lat, lon, accuracy);
      if (!first) return;
      first = false;
      // pan over only when you are actually near the day — a planner checking the
      // trip from home should not watch Rome slide away to show their sofa
      const stops = curStops();
      const near = !stops.length || stops.some((s) => kmApart({ lat, lon }, s) <= 300);
      if (near) {
        const pts = stops.map((s) => [s.lat, s.lon]).concat([[lat, lon]]);
        map.flyToBounds(L.latLngBounds(pts), { ...framePad(), maxZoom: 16, animate: !reduced(), duration: .8 });
      } else {
        say('אתם רחוקים מתחנות היום — המיקום שלכם מסומן, המפה נשארת על המסלול', 3600);
      }
    }, (err) => {
      stopLocate();
      say(err.code === 1 ? 'אין הרשאה למיקום — אפשר לאשר בהגדרות הדפדפן' : 'המיקום לא זמין כרגע', 3200);
    }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
  }

  function stopLocate() {
    if (geoWatch != null) navigator.geolocation.clearWatch(geoWatch);
    geoWatch = null;
    youLayer?.clearLayers();
    const btn = $('map-btn-locate');
    btn?.classList.remove('on', 'busy');
    btn?.setAttribute('aria-pressed', 'false');
  }

  function drawYou(lat, lon, accuracy) {
    youLayer.clearLayers();
    if (accuracy && accuracy < 1500) {
      youLayer.addLayer(L.circle([lat, lon], {
        radius: accuracy, color: '#5cdec8', weight: 1, opacity: .5, fillColor: '#5cdec8', fillOpacity: .12, interactive: false,
      }));
    }
    youLayer.addLayer(L.marker([lat, lon], {
      icon: L.divIcon({ className: 'map-you-wrap', html: '<span class="map-you"></span>', iconSize: [18, 18], iconAnchor: [9, 9] }),
      interactive: false, keyboard: false, zIndexOffset: 1000,
    }));
  }

  // ---- day strip (over the canvas) ----

  function dayLabel(day) {
    const date = ctx.dayDate ? ctx.dayDate(day) : null;
    return date ? date.toLocaleDateString('he-IL', { weekday: 'short' }).replace(/^יום /, '') : '';
  }

  function renderDayChips() {
    const row = $('map-days');
    if (!row) return;
    const days = ctx.trip.days;
    row.hidden = days <= 1;
    if (days <= 1) return;
    const today = todayDay();
    // "כל הימים" first: the whole trip at once, every day in its colour
    const all = `<button type="button" class="map-day map-day-all${selectedDay === 0 ? ' active' : ''}" data-day="0"
        aria-pressed="${selectedDay === 0}" title="כל התחנות של הטיול, כל יום בצבע שלו">
        <span class="md-n">כל הימים</span><span class="md-sub md-dots" aria-hidden="true">${DAY_COLORS.slice(0, Math.min(days, 5)).map((c) => `<i style="background:${c}"></i>`).join('')}</span></button>`;
    // on a trip through several countries, its flag where each one begins (TripBases.where)
    const where = ctx.state && typeof TripBases !== 'undefined' ? TripBases.where(ctx.state) : null;
    // the corner names the day on the map, not the trip's first country: "📍 תאילנד" stood
    // over a day in Laos (Dec 23)
    if (where && where.many && $('map-caption')) {
      const at = where.days[selectedDay];
      const words = selectedDay ? [at && at.country, at && at.city].filter(Boolean) : [...new Set(where.days.map((x) => x && x.country).filter(Boolean))];
      if (words.length) $('map-caption').textContent = `📍 ${words.join(' · ')}`;
    }
    row.innerHTML = all + Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const land = where && where.many && where.days[day].starts ? COUNTRIES.flagHtml(where.days[day].cc) : '';
      const n = dayStops(day).length;
      const sub = day === today ? 'היום' : dayLabel(day);
      return `<button type="button" class="map-day${day === selectedDay ? ' active' : ''}${n ? '' : ' no-pins'}${day === today ? ' is-today' : ''}"
        data-day="${day}" aria-pressed="${day === selectedDay}" style="--day:${dayColor(day)}" title="${n ? `${n} תחנות עם מיקום` : 'אין תחנות עם מיקום'}">
        <span class="md-n"><i class="md-dot" aria-hidden="true"></i>${land ? `<span class="md-land" aria-hidden="true">${land}</span>` : ''}<span>יום ${day}</span></span>${sub ? `<span class="md-sub">${sub}</span>` : ''}</button>`;
    }).join('');
    row.querySelectorAll('.map-day').forEach((b) => {
      b.onclick = () => selectDay(+b.dataset.day);
    });
    // keep the active chip in view on a 22-day trip — scroll the ROW only;
    // scrollIntoView would also scroll the page to the map on every repaint
    const active = row.querySelector('.map-day.active');
    if (!active) return;
    // a day near the start leaves the row at its start, "כל הימים" whole and not cut
    const mid = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    const rtl = getComputedStyle(row).direction === 'rtl';
    const reach = rtl ? row.clientWidth - active.offsetLeft : active.offsetLeft + active.offsetWidth;
    row.scrollTo({ left: reach <= row.clientWidth - 24 ? 0 : mid, behavior: reduced() || !framed ? 'auto' : 'smooth' });
  }

  // ---- stop strip (under the canvas) ----

  function renderStrip() {
    const strip = $('map-strip');
    if (!strip) return;
    // the day's pictures from Drive: a card at the end of the strip, thumbnails on the
    // map — both nothing at all unless Drive is on or the trip already has pictures
    const shots = dayShots();
    // another day's cards start at the first one (Safari held the old day's place in the row)
    if (strip.dataset.day !== String(selectedDay)) { strip.dataset.day = selectedDay; stripQuietUntil = performance.now() + 700; requestAnimationFrame(() => { strip.scrollLeft = 0; }); }
    if (!selectedDay) { renderDayCards(strip); return; }
    const items = dayItems(selectedDay);
    const stay = nightHotel(selectedDay);
    strip.hidden = !items.length && !stay && !shots;
    if (!items.length && !stay) { strip.innerHTML = shots; wireShots(strip); return; }
    let n = 0;
    // the day's last card is where it ends: the night's hotel, never one more stop
    const lodgeCard = stay ? `<button type="button" class="map-stop map-lodge-card enter${stay.status === 'idea' ? ' is-idea' : ''}${placedHotel(stay) ? '' : ' unplaced'}" data-night="${selectedDay}"
          style="animation-delay:${items.length * 40}ms;--day:${dayColor(selectedDay)}" title="לינה — לחיצה פותחת את כרטיס המלון">
          <span class="ms-photo ms-lodge${stay.photo ? ' has-photo' : ''}" aria-hidden="true"><span class="ms-emoji">${LODGE_SVG}</span>${stay.photo ? `<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(stay.photo)}" onerror="this.parentNode.classList.remove('has-photo');this.remove()">` : ''}</span>
          <span class="ms-body">
            <span class="ms-time">לינה · לילה ${selectedDay}</span>
            <span class="ms-title">${esc(stay.name)}</span>
            <span class="ms-cat">${stay.status === 'idea' ? 'רעיון, עוד לא הוזמן' : 'הוזמן'}</span>
          </span>
        </button>` : '';
    strip.innerHTML = items.map((it, i) => {
      const has = located(it);
      const num = has ? ++n : null;
      const leg = has && i < items.length - 1 && located(items[i + 1])
        ? `<span class="map-leg" data-from="${it.id}" aria-hidden="true"></span>` : '';
      const ph = photoOf(it);
      return `<button type="button" class="map-stop enter${has ? '' : isLeg(it) ? ' is-leg' : ' unplaced'}${it.id === activeId ? ' active' : ''}" data-id="${it.id}"
          style="animation-delay:${i * 40}ms;--day:${dayColor(selectedDay)}" title="${has ? 'לחיצה מסמנת במפה, לחיצה נוספת פותחת את התחנה' : isLeg(it) ? esc(it.title) : 'לתחנה הזו אין עדיין מיקום'}">
          <span class="ms-photo${ph ? ' has-photo' : ''}" aria-hidden="true"><span class="ms-emoji">${stopEmoji(it)}</span>${ph ? `<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(ph.url)}" onerror="this.parentNode.classList.remove('has-photo');this.remove()">` : ''}${isLeg(it) ? '' : `<span class="ms-num">${num == null ? '·' : num}</span>`}</span>
          <span class="ms-body">
            ${it.time_label ? `<span class="ms-time">${esc(it.time_label)}</span>` : ''}
            <span class="ms-title">${esc(it.title)}</span>
            ${it.category ? `<span class="ms-cat">${esc(it.category)}</span>` : ''}
          </span>
        </button>${leg}`;
    }).join('') + lodgeCard + shots;
    wireShots(strip);
    strip.querySelector('.map-lodge-card')?.addEventListener('click', () => openLodging(selectedDay));
    strip.querySelectorAll('.map-stop:not(.map-lodge-card):not(.map-photos)').forEach((b) => {
      b.onclick = () => {
        const id = +b.dataset.id;
        const it = items.find((x) => x.id === id);
        if (!it) return;
        if (!located(it) || activeId === id) { ctx.openStop(id); return; }
        setActive(id, true);
      };
    });
    fillLegs();
    wireSwipe(strip);
  }

  const hasShots = () => typeof TripDayPhotos !== 'undefined' && TripDayPhotos.active();
  function dayShots() {
    if (typeof TripDayPhotos === 'undefined') return '';
    TripDayPhotos.drawPins(shotLayer, selectedDay);
    return hasShots() ? TripDayPhotos.stripHtml(selectedDay) : '';
  }
  function wireShots(root) { if (hasShots()) TripDayPhotos.wire(root); }

  // Swiping the cards walks the map (the way map apps pair a carousel with pins): when
  // a swipe settles, the card at the start of the strip is selected and its pin comes
  // into view. Our own scrolls (a pin tap scrolling its card in) are not swipes.
  function wireSwipe(strip) {
    if (strip.dataset.swipe) return;
    strip.dataset.swipe = '1';
    let t = null;
    // only a hand on the strip makes a swipe — a re-render, a snap or our own
    // scrollTo moving it must not pick a stop (and fly the map away from the day)
    let touched = -Infinity;
    const touch = () => { touched = performance.now(); };
    ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => strip.addEventListener(ev, touch, { passive: true }));
    strip.addEventListener('scroll', () => {
      if (performance.now() - touched > 2500) return;
      clearTimeout(t);
      t = setTimeout(() => {
        if (!selectedDay || performance.now() < stripQuietUntil) return;
        const box = strip.getBoundingClientRect();
        let best = null;
        let bestD = Infinity;
        strip.querySelectorAll('.map-stop:not(.unplaced):not(.is-leg):not(.map-lodge-card):not(.map-photos)').forEach((c) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.right - (box.right - 12)); // RTL: the start is the right edge
          if (d < bestD) { bestD = d; best = c; }
        });
        if (!best) return;
        const id = +best.dataset.id;
        if (id === activeId) return;
        fromSwipe = true;
        try { setActive(id, true); } finally { fromSwipe = false; }
      }, 160);
    }, { passive: true });
  }

  // the overview's strip: one card per day — its colour, how many stops, the first
  // and last of them. A tap opens that day.
  function renderDayCards(strip) {
    const days = Array.from({ length: ctx.trip.days }, (_, i) => i + 1).filter((d) => dayItems(d).length);
    strip.hidden = !days.length;
    const where = ctx.state && typeof TripBases !== 'undefined' ? TripBases.where(ctx.state) : null;
    strip.innerHTML = days.map((d, i) => {
      const at = where && where.days[d];
      const land = where && where.many && at.cc ? COUNTRIES.flagHtml(at.cc) : '';
      const its = dayItems(d);
      const first = its[0];
      const last = its[its.length - 1];
      const sub = dayLabel(d);
      return `<button type="button" class="map-stop map-daycard enter" data-day="${d}" style="--day:${dayColor(d)};animation-delay:${i * 40}ms">
          <span class="ms-num">${d}</span>
          <span class="ms-body">
            <span class="ms-top">${land ? `<span class="md-land" title="${esc(at.country)}">${land}</span>` : ''}<span class="ms-dayname">יום ${d}${sub ? ` · ${sub}` : ''}</span><span class="ms-count">${its.length} תחנות</span></span>
            <span class="ms-title">${esc(first.title)}${its.length > 1 ? ` ← ${esc(last.title)}` : ''}</span>
          </span>
        </button>`;
    }).join('');
    strip.querySelectorAll('.map-daycard').forEach((b) => { b.onclick = () => selectDay(+b.dataset.day); });
  }

  // the road between the strip's cards — from the same OSRM answer the route line
  // and the itinerary's travel rows use (GEO.routeLegs caches by coordinate chain)
  function fillLegs() {
    const strip = $('map-strip');
    const stops = dayStops(selectedDay);
    if (!strip || stops.length < 2 || typeof GEO === 'undefined') return;
    const sig = pinsSig;
    GEO.routeLegs(stops).then((legs) => {
      if (!legs || sig !== pinsSig || !strip.isConnected) return;
      legs.forEach((leg, i) => {
        const el = strip.querySelector(`.map-leg[data-from="${stops[i].id}"]`);
        if (!el || !leg || leg.minutes < 1) return;
        el.innerHTML = `<span>${fmtMin(leg.minutes)}</span>`;
        el.classList.add('known');
        el.title = `${fmtMin(leg.minutes)} ${leg.walk ? 'הליכה' : 'נסיעה'} · ${leg.km} ק״מ`;
      });
    }).catch(() => { /* the arrows stay — the road is a bonus */ });
  }

  function setActive(id, pan) {
    activeId = id;
    const strip = $('map-strip');
    strip?.querySelectorAll('.map-stop').forEach((b) => b.classList.toggle('active', +b.dataset.id === id));
    syncPanelActive(true);
    pinLayer.eachLayer((m) => {
      const el = m.getElement && m.getElement();
      if (!el) return;
      const on = m.options.stopId === id;
      el.classList.toggle('is-active', on);
      m.setZIndexOffset(on ? 500 : 0);
    });
    renderDetail();
    if (pan) {
      // the smallest move that brings the pin into the clear part of the canvas —
      // clear of the day strip, the controls and the stop panel
      const m = markerOf(id);
      if (m) {
        const ll = m.getLatLng();
        // centred in the clear part, not the middle of the canvas — on the full
        // page the middle can be under the panel
        const pad = framePad();
        const off = L.point((pad.paddingTopLeft[0] - pad.paddingBottomRight[0]) / 2, (pad.paddingTopLeft[1] - pad.paddingBottomRight[1]) / 2);
        const z = Math.max(map.getZoom(), 15);
        const center = map.unproject(map.project(ll, z).subtract(off), z);
        map.flyTo(center, z, { animate: !reduced(), duration: map.getZoom() < 13 ? .7 : .5 });
      }
    }
    const active = strip?.querySelector('.map-stop.active');
    if (active && strip && !fromSwipe) {
      stripQuietUntil = performance.now() + 700; // our own scroll is not a swipe
      strip.scrollTo({ left: active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' });
    }
  }
  let fromSwipe = false;
  let stripQuietUntil = 0;

  function markerOf(id) {
    let found = null;
    pinLayer.eachLayer((m) => { if (m.options.stopId === id) found = m; });
    return found;
  }

  // ---- the stop panel: the whole stop, beside its pin ----
  //
  // The strip's card says number, hour and name; with the viewport to itself the map
  // can say the rest — the photo, the note, the place, the hours we hold for it, the
  // road from the stop before and to the one after, and the two things to do with a
  // stop: open its sheet, or navigate to it. Walk the day with הקודמת/הבאה or the
  // arrow keys. A side panel on a wide screen, a sheet over the strip on a phone.

  const detailOpen = () => activeId != null && curStops().some((s) => s.id === activeId);

  function renderDetail() {
    const box = $('map-detail');
    const c = card();
    if (!box) return;
    const open = detailOpen();
    c?.classList.toggle('has-detail', open);
    if (!open) { box.hidden = true; box.innerHTML = ''; box.dataset.id = ''; return; }
    // the walk (הקודמת/הבאה) goes through what the map shows — the overview walks the
    // whole trip; the road before and after is always the stop's own day
    const stops = curStops();
    const idx = stops.findIndex((s) => s.id === activeId);
    const it = stops[idx];
    const dstops = dayStops(it.day_number);
    const di = dstops.findIndex((s) => s.id === it.id);
    const prev = dstops[di - 1];
    const next = dstops[di + 1];
    const stepPrev = stops[idx - 1];
    const stepNext = stops[idx + 1];
    const photo = typeof TripPhotos !== 'undefined' ? TripPhotos.get(it.id) : null;
    const hours = typeof TripHours !== 'undefined' ? TripHours.get(it.id) : null;
    let hoursLine = '';
    if (hours) {
      const windows = (hours.windows || []).join(', ');
      const shut = hours.verdict === 'closed';
      const label = shut ? (windows ? `סגור בשעה הזו · פתוח היום ${windows}` : 'סגור ביום הזה') : `פתוח היום ${windows || ''}`.trim();
      hoursLine = `<div class="md-row${shut ? ' shut' : ''}"><span class="md-ic">${shut ? '🚪' : '🕒'}</span><span>${esc(label)}</span></div>`;
    }
    let cost = '';
    if (ctx.canEdit && ctx.state && typeof TripModals !== 'undefined' && TripModals.itemCostInfo) {
      const info = TripModals.itemCostInfo(ctx.state, it);
      if (info) cost = `<span class="md-cost${info.scope === 'personal' ? ' personal' : ''}">${info.scope === 'personal' ? '🔒 ' : ''}${TripModals.fmt(info.amount, TripModals.curOf(ctx.state))}</span>`;
    }
    const nav = (q) => esc(TRIPMAKER.mapsSearchUrl(q, it.google_place_id));
    const changed = box.dataset.id !== String(it.id);
    box.dataset.id = it.id;
    box.innerHTML = `
      <button type="button" class="md-close" aria-label="סגירת פרטי התחנה">${IC.collapse}</button>
      <div class="md-media${photo ? ' has-photo' : ''}" aria-hidden="true">
        <span class="md-emoji">${stopEmoji(it)}</span>
        ${photo ? `<img alt="" decoding="async" referrerpolicy="no-referrer" src="${esc(photo.url)}"${photo.credit ? ` title="📷 ${esc(photo.credit)}"` : ''}>` : ''}
      </div>
      <div class="md-body">
        <div class="md-head">
          <span class="md-num" style="--day:${dayColor(it.day_number)}">${di + 1}</span>
          ${!selectedDay ? `<span class="md-day">יום ${it.day_number}</span>` : ''}
          ${it.time_label ? `<span class="md-time">${esc(it.time_label)}</span>` : ''}
          ${it.category ? `<span class="md-cat">${esc(it.category)}</span>` : ''}
          ${cost}
        </div>
        <h3 class="md-title">${esc(it.title)}</h3>
        ${it.note ? `<p class="md-note">${esc(it.note)}</p>` : ''}
        <div class="md-rows">
          ${it.place_query ? `<div class="md-row"><span class="md-ic">📍</span><span class="md-place" dir="ltr">${esc(it.place_query)}</span></div>` : ''}
          ${hoursLine}
          ${prev ? `<div class="md-row md-leg" data-leg="prev"><span class="md-ic">${IC.car}</span><span><b class="md-min">…</b> מ־${esc(prev.title)}</span></div>` : ''}
          ${next ? `<div class="md-row md-leg" data-leg="next"><span class="md-ic">${IC.car}</span><span><b class="md-min">…</b> אל ${esc(next.title)}</span></div>` : ''}
        </div>
        <div class="md-actions">
          <button type="button" class="btn btn-amber md-open">פרטי התחנה</button>
          <a class="btn btn-ghost md-nav-link" target="_blank" rel="noopener" href="${nav(it.place_query || `${it.lat},${it.lon}`)}">ניווט ›</a>
        </div>
      </div>
      <div class="md-nav">
        <button type="button" class="md-step" data-dir="-1" ${stepPrev ? '' : 'disabled'}>‹ הקודמת</button>
        <span class="md-count">${idx + 1} / ${stops.length}</span>
        <button type="button" class="md-step" data-dir="1" ${stepNext ? '' : 'disabled'}>הבאה ›</button>
      </div>`;
    box.hidden = false;
    box.classList.toggle('swap', changed);
    box.querySelector('.md-close').onclick = () => clearActive();
    box.querySelector('.md-open').onclick = () => ctx.openStop(it.id);
    box.querySelectorAll('.md-step').forEach((b) => { b.onclick = () => stepActive(+b.dataset.dir); });
    const img = box.querySelector('.md-media img');
    if (img) img.onerror = () => img.parentElement.classList.remove('has-photo');
    // the road, from the answer the route line already asked for
    if (dstops.length > 1 && typeof GEO !== 'undefined') {
      const id = it.id;
      GEO.routeLegs(dstops).then((legs) => {
        if (!legs || box.dataset.id !== String(id)) return;
        const fill = (which, leg) => {
          const row = box.querySelector(`.md-leg[data-leg="${which}"]`);
          if (!row) return;
          if (!leg || leg.minutes < 1) { row.remove(); return; }
          row.querySelector('.md-min').textContent = fmtMin(leg.minutes);
          if (leg.walk) row.querySelector('.md-ic').innerHTML = IC.walk;
          row.title = `${leg.km} ק״מ`;
        };
        fill('prev', legs[di - 1]);
        fill('next', legs[di]);
      }).catch(() => box.querySelectorAll('.md-leg').forEach((r) => r.remove()));
    }
  }

  function clearActive() {
    activeId = null;
    $('map-strip')?.querySelectorAll('.map-stop').forEach((b) => b.classList.remove('active'));
    syncPanelActive(false);
    pinLayer.eachLayer((m) => {
      const el = m.getElement && m.getElement();
      if (el) el.classList.remove('is-active');
      m.setZIndexOffset(0);
    });
    renderDetail();
  }

  function stepActive(dir) {
    const stops = curStops();
    if (!stops.length) return;
    const idx = stops.findIndex((s) => s.id === activeId);
    const to = idx < 0 ? (dir > 0 ? 0 : stops.length - 1) : Math.min(Math.max(idx + dir, 0), stops.length - 1);
    if (to !== idx) setActive(stops[to].id, true);
  }

  // ---- pins + route ----

  // the itinerary panel beside the map is on screen (wide screens only — see renderPanel)
  const panelOn = () => !narrow() && !!$('map-panel') && !$('map-panel').hidden;

  // room around the day's bounds for what floats on the canvas: the day strip at
  // the top, the control stack on the left, the destination chip bottom-right — and
  // on a wide screen, the itinerary panel on the right with the stop panel beside
  // the controls on the left
  // a dot is centred on its point — the frame keeps a little room around it
  const BUBBLE = 16;
  const framePad = () => {
    const detail = detailOpen();
    const panel = panelOn();
    if (panel) {
      return {
        paddingTopLeft: [detail ? 430 : 70, (ctx.trip.days > 1 ? 70 : 24) + BUBBLE],
        paddingBottomRight: [($('map-panel').offsetWidth || 360) + 40, 36],
      };
    }
    // the whole trip: a town at the edge has its name beside it, and the name needs the room
    const side = !selectedDay && tripTowns().length ? 70 : 24;
    return {
      paddingTopLeft: [Math.max(58, side) + BUBBLE / 2, (ctx.trip.days > 1 ? 62 : 24) + BUBBLE],
      paddingBottomRight: [(detail && !narrow() ? 410 : side) + BUBBLE / 2, detail && narrow() ? 260 : 52],
    };
  };

  let pinsSig = null; // day + pin coords — an unchanged itinerary keeps the user's pan/zoom

  // A leg as an arc: a soft bow between its two ends (a straight line across a map reads
  // as a road), thin, in its day's colour, with the mode's sign at the top of the bow —
  // the sign opens the leg's own sheet, like the row in the itinerary does.
  function arcPoints(a, b, bow = 0.18) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const dx = b[1] - a[1], dy = b[0] - a[0];
    const c = [mid[0] + dx * bow, mid[1] - dy * bow];
    const pts = [];
    for (let i = 0; i <= 32; i++) {
      const t = i / 32, u = 1 - t;
      pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
    return pts;
  }
  // From town to town: a thin quiet line, bowed so that there and back are two lines, with a
  // small arrow on it. No day's colour: the colours say "day". Where the day's own line or a
  // flight's arc already goes that way, it gets the arrow and nothing is drawn twice.
  let hopArrows = [];
  let hopRoom = []; // a town's name keeps off the lines too (dress)
  function drawHops(stops, legs) {
    hopArrows = []; hopRoom = [];
    if (selectedDay) return;
    const near = (p, q) => kmApart({ lat: p[0], lon: p[1] }, { lat: q[0], lon: q[1] }) < 40;
    for (const [a, b] of hops()) {
      const A = [a.lat, a.lon], B = [b.lat, b.lon];
      const leg = legs.map((it) => ({ it, ends: legEnds(it) })).find(({ ends }) => near(ends[0], A) && near(ends[1], B));
      let pts, at = 16, tint = 'var(--hop)';
      if (leg) { pts = arcPoints(...leg.ends); at = 23; tint = dayColor(leg.it.day_number); } else {
        const line = stops.slice(1).map((s, i) => [stops[i], s]).find(([p, q]) => p.day_number === q.day_number && near([p.lat, p.lon], A) && near([q.lat, q.lon], B));
        if (line) { pts = arcPoints([line[0].lat, line[0].lon], [line[1].lat, line[1].lon], 0); tint = dayColor(line[0].day_number); } else {
          pts = arcPoints(A, B, .13);
          for (const i of [12, 16, 20]) hopRoom.push({ lat: pts[i][0], lon: pts[i][1], size: i === 16 ? 12 : 4 }); // its middle: beside the pin a name may touch it
          routeLayer.addLayer(L.polyline(pts, { className: 'map-hop', weight: 1.75, opacity: .7, lineCap: 'round', interactive: false }));
        }
      }
      const p = map.project(pts[at - 1], 10), q = map.project(pts[at + 1], 10);
      const turn = Math.round(Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI);
      const arrow = L.marker(pts[at], {
        interactive: false, keyboard: false, zIndexOffset: -500,
        icon: L.divIcon({ className: 'map-hop-wrap', iconSize: [14, 14], iconAnchor: [7, 7], html: `<svg viewBox="0 0 14 14" style="color:${tint};transform:rotate(${turn}deg)" aria-hidden="true"><path d="M4 2.5 9.5 7 4 11.5"/></svg>` }),
      });
      hopArrows.push([arrow, pts[0], pts[pts.length - 1]]);
      routeLayer.addLayer(arrow);
    }
    fitArrows();
  }
  // an arrow needs a line to sit on: between two towns that touch on the screen it is a blot
  function fitArrows() {
    if (!map || !map._loaded) return;
    for (const [m, a, b] of hopArrows) {
      const el = m.getElement();
      if (el) el.style.display = map.latLngToLayerPoint(a).distanceTo(map.latLngToLayerPoint(b)) < 40 ? 'none' : '';
    }
  }

  function drawLegs(legs) {
    const ends = [];
    for (const it of legs) {
      const [a, b] = legEnds(it);
      const pts = arcPoints(a, b);
      const color = dayColor(it.day_number);
      routeLayer.addLayer(L.polyline(pts, { color, weight: 2, opacity: .75, interactive: false, className: 'map-leg-arc' }));
      const sign = L.marker(pts[16], {
        icon: L.divIcon({ className: 'map-leg-wrap', html: `<span class="map-leg-sign" style="--pin:${color}">${esc(stopEmoji(it))}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
        title: '', alt: it.title, keyboard: true,
      });
      sign.on('click', () => ctx.openStop(it.id));
      pinLayer.addLayer(sign);
      ends.push(a, b);
    }
    return ends;
  }

  function renderPins() {
    paintPins();
    dress();
    // the towns' Hebrew names, when this is the first screen to need them
    if (!selectedDay && ctx.state && typeof TripBases !== 'undefined') TripBases.load(ctx.state, dress);
  }

  function paintPins() {
    ensureMap();
    const stops = curStops();
    const legs = curLegs();
    const sig = selectedDay + '|' + stops.map((it) => `${it.id}:${it.lat},${it.lon}`).join(';')
      + '|' + legs.map((it) => `${it.id}:${legEnds(it).join(',')}`).join(';')
      + '|' + curLodging().map((l) => `${l.hotel.id}:${l.hotel.lat},${l.hotel.lon}:${l.hotel.status}:${l.nights.join(',')}`).join(';');
    if (sig === pinsSig) return;
    pinsSig = sig;
    pinLayer.clearLayers();
    routeLayer.clearLayers();
    const lodged = drawLodging(stops);
    const legEndsShown = drawLegs(legs);
    if (!stops.some((s) => s.id === activeId)) activeId = null;
    if (!stops.length && legEndsShown.length) {
      // a day that is only the flight: the map shows the flight
      say('');
      const b = L.latLngBounds(legEndsShown);
      if (framed && !reduced()) map.flyToBounds(b, { ...framePad(), maxZoom: 9, duration: .8 });
      else map.fitBounds(b, { ...framePad(), maxZoom: 9, animate: false });
      framed = true;
      renderDetail();
      return;
    }
    if (!stops.length && lodged.length) {
      // nothing to walk yet, but the night is known: the map opens on the bed
      say('');
      if (framed && !reduced()) map.flyTo(lodged[0], 14, { duration: .8 }); else map.setView(lodged[0], 14, { animate: false });
      framed = true;
      renderDetail();
      return;
    }
    if (!stops.length) {
      say(!selectedDay ? 'לתחנות של הטיול אין עדיין מיקום במפה'
        : dayItems(selectedDay).length ? `לתחנות של יום ${selectedDay} אין עדיין מיקום במפה` : `יום ${selectedDay} עדיין ריק`);
      // nothing located on this day — fall back to the destination itself
      const d = ctx.currentDest();
      if (d && d.lat != null) {
        if (framed && !reduced()) map.flyTo([d.lat, d.lon], 12, { duration: .8 });
        else map.setView([d.lat, d.lon], 12, { animate: false });
      }
      renderDetail();
      return;
    }
    say('');
    const latlngs = stops.map((it) => [it.lat, it.lon]);
    // a route per day, in that day's colour; the overview keeps straight lines (a
    // router call per day of a three-week trip is not worth a glance at the whole)
    const days = [...new Set(stops.map((s) => s.day_number))];
    days.forEach((d) => drawRoute(stops.filter((s) => s.day_number === d).map((s) => [s.lat, s.lon]), dayColor(d), !selectedDay));
    drawHops(stops, legs);
    // numbered pins drawn last, in their own group, so they always sit above the route
    stops.forEach((it, i) => {
      const n = selectedDay ? i + 1 : numInDay(it);
      const m = L.marker([it.lat, it.lon], {
        icon: dotIcon(it, n, i, !selectedDay),
        title: '',
        alt: `${selectedDay ? '' : `יום ${it.day_number}, `}${n}. ${it.title}`,
        keyboard: true,
        riseOnHover: true,
        stopId: it.id,
        stopN: n,
      });
      // a pin brings up the stop panel, and the panel opens the stop's sheet (Enter on a
      // focused pin arrives here as a click — Leaflet maps it)
      m.on('click', () => setActive(it.id, false));
      m.on('mouseover', () => hoverPanel(it.id, true));
      m.on('mouseout', () => hoverPanel(it.id, false));
      pinLayer.addLayer(m);
    });
    if (activeId != null) setActive(activeId, false); else renderDetail();
    // the first frame cuts straight to the day; every later one flies there — and a
    // day's frame holds the bed it ends in, unless that is a whole other city
    const near = lodged.filter((p) => latlngs.some((q) => kmApart({ lat: p[0], lon: p[1] }, { lat: q[0], lon: q[1] }) < 30));
    const fly = framed && !reduced();
    const frame = [...latlngs, ...near];
    if (frame.length === 1) {
      if (fly) map.flyTo(frame[0], 15, { duration: .8 }); else map.setView(frame[0], 15, { animate: false });
    } else if (fly) {
      map.flyToBounds(L.latLngBounds(frame), { ...framePad(), maxZoom: 16, duration: .8 });
    } else {
      map.fitBounds(L.latLngBounds(frame), { ...framePad(), maxZoom: 16, animate: false });
    }
    framed = true;
    // the real road, once the router answers (straight lines until then). It takes
    // the straight line's place without drawing itself in a second time.
    if (selectedDay && latlngs.length > 1 && typeof GEO !== 'undefined') {
      const t0 = performance.now();
      GEO.routeLegs(stops).then((legs) => {
        if (sig !== pinsSig || !legs || !legs.geometry || legs.geometry.length < 2) return;
        routeLayer.clearLayers();
        // a router that answered at once (cached) draws the road in; a late one
        // replaces a line that was already drawn, quietly
        drawRoute(legs.geometry, dayColor(selectedDay), false, performance.now() - t0 > 900);
      }).catch(() => { /* straight lines are an honest answer too */ });
    }
    loadPhotos();
  }

  // The photos arrive after the pins (one request per trip, cached — trip-photos.js);
  // when they land, the strip's cards and the panel's rows are repainted in place.
  let photosAsked = false;
  function loadPhotos() {
    if (photosAsked || typeof TripPhotos === 'undefined' || !ctx.trip.share_code) return;
    photosAsked = true;
    TripPhotos.load(ctx.trip.share_code).then((data) => {
      if (!data || !data.stops || !map) return;
      renderStrip();
      renderPanel();
    }).catch(() => { /* the cards keep their emoji */ });
  }

  // The walking order as one clean line in the day's colour, on a soft edge that
  // lifts it off the ground — dark on the night map and the photo, white on the pale
  // one. No dashes and no running light (2026-12: the dashes read cheap): the order is
  // in the numbers. A day the map has just been switched to draws its line in, from
  // the first stop to the last. Adds to the route layer (the overview draws one per
  // day, thinner); callers clear it first.
  const CASING = { night: ['#0a0c18', .6], light: ['#ffffff', .95], satellite: ['#05060c', .4] };
  function drawRoute(latlngs, color, thin, settled) {
    if (latlngs.length < 2) return;
    const c = color || '#ff964a';
    const [edge, edgeOp] = CASING[mapStyle] || CASING.night;
    const casing = L.polyline(latlngs, {
      className: 'route-casing', color: edge, weight: thin ? 5 : 7.5, opacity: edgeOp, lineCap: 'round', lineJoin: 'round', interactive: false,
    });
    const line = L.polyline(latlngs, {
      className: 'route-line', color: c, weight: thin ? 2.5 : 4, opacity: 1, lineCap: 'round', lineJoin: 'round', interactive: false,
    });
    routeLayer.addLayer(casing);
    routeLayer.addLayer(line);
    if (settled || reduced()) return;
    // draw in: each path's dash is its own length, run from hidden to whole
    [casing, line].forEach((pl) => {
      const el = pl.getElement && pl.getElement();
      if (!el || !el.getTotalLength) return;
      const len = Math.ceil(el.getTotalLength());
      el.style.strokeDasharray = `${len} ${len}`;
      el.style.strokeDashoffset = String(len);
      el.getBoundingClientRect(); // commit the start before the transition
      el.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.4, 0, .2, 1)';
      el.style.strokeDashoffset = '0';
      // a zoom redraws the path at a new length, and the old dash cut the line into pieces
      // when the flight to another day landed mid-draw: the line is whole from there on
      const whole = () => { map.off('zoomend', whole); el.style.transition = ''; el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; };
      map.on('zoomend', whole);
      setTimeout(whole, 1200);
    });
  }

  function selectDay(day) {
    selectedDay = Math.min(Math.max(day, 0), ctx.trip.days);
    pinsSig = null; // an explicit day pick re-frames the map even if nothing moved
    activeId = null;
    fresh(true);
    renderDetail();
    draw();
  }

  // ---- the itinerary panel (wide screens) ----
  //
  // The itinerary beside the map, the way the trip apps people already use it lay it
  // out: every day as a section in its colour, the day the map shows open, its stops
  // as rows (number, hour, photo, name) with the road between them. A row selects
  // its pin and opens the stop panel; hovering a row lights the pin, and hovering a
  // pin lights the row. A day's header switches the map to that day; "כל הימים"
  // opens them all. The flyover lives in the panel's head.

  function flyoverEligible() {
    if (!ctx.trip.start_date) return false;
    const start = new Date(ctx.trip.start_date); start.setHours(0, 0, 0, 0);
    if (Date.now() < start.getTime()) return false; // the trip has not started yet
    return ctx.items().filter(located).length >= 2;
  }

  function renderPanel() {
    const box = $('map-panel');
    const c = card();
    if (!box) return;
    const on = !narrow();
    box.hidden = !on;
    c?.classList.toggle('has-panel', on);
    syncFlyButton();
    if (!on) { box.innerHTML = ''; return; }
    const keepScroll = box.querySelector('.mp-days')?.scrollTop || 0;
    const days = ctx.trip.days;
    const today = todayDay();
    const d1 = ctx.dayDate ? ctx.dayDate(1) : null;
    const dN = ctx.dayDate ? ctx.dayDate(days) : null;
    const fmt = (d) => d.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
    const dest = ctx.currentDest && ctx.currentDest();
    const located_n = ctx.items().filter(located).length;
    const photo = (it) => (typeof TripPhotos !== 'undefined' ? TripPhotos.get(it.id) : null);
    const sections = Array.from({ length: days }, (_, i) => {
      const day = i + 1;
      const its = dayItems(day);
      const open = !selectedDay || selectedDay === day;
      const date = ctx.dayDate ? ctx.dayDate(day) : null;
      let n = 0;
      const rows = open ? its.map((it, j) => {
        const has = located(it);
        const num = has ? ++n : null;
        const ph = photo(it);
        const leg = has && j < its.length - 1 && located(its[j + 1])
          ? `<div class="mp-leg" data-from="${it.id}" aria-hidden="true"></div>` : '';
        return `<button type="button" class="mp-stop${has ? '' : ' unplaced'}${it.id === activeId ? ' active' : ''}" data-id="${it.id}" data-day="${day}">
            <span class="mp-num">${num == null ? '·' : num}</span>
            <span class="mp-body">
              <span class="mp-title">${esc(it.title)}</span>
              <span class="mp-meta">${it.time_label ? `<b dir="ltr">${esc(it.time_label)}</b>` : ''}${it.category ? `<span>${stopEmoji(it)} ${esc(it.category)}</span>` : ''}${has ? '' : '<span>אין מיקום</span>'}</span>
            </span>
            <span class="mp-thumb${ph ? ' has-photo' : ''}" aria-hidden="true">${stopEmoji(it)}${ph ? `<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(ph.url)}">` : ''}</span>
          </button>${leg}`;
      }).join('') : '';
      const stay = open ? nightHotel(day) : null;
      const lodgeRow = stay ? `<button type="button" class="mp-stop mp-lodge${stay.status === 'idea' ? ' is-idea' : ''}" data-night="${day}" title="לחיצה פותחת את כרטיס המלון">
            <span class="mp-num mp-bed">${LODGE_SVG}</span>
            <span class="mp-body">
              <span class="mp-title">${esc(stay.name)}</span>
              <span class="mp-meta"><span>לינה · לילה ${day}</span>${stay.status === 'idea' ? '<span>רעיון</span>' : ''}${placedHotel(stay) ? '' : '<span>אין מיקום</span>'}</span>
            </span>
          </button>` : '';
      return `<section class="mp-day${open ? ' open' : ''}${day === today ? ' is-today' : ''}" style="--day:${dayColor(day)}">
          <button type="button" class="mp-dayhead" data-day="${day}" aria-expanded="${open}">
            <span class="mp-daydot" aria-hidden="true"></span>
            <span class="mp-dayname">יום ${day}${date ? `<small>${date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric' })}</small>` : ''}</span>
            ${day === today ? '<span class="mp-today">היום</span>' : ''}
            <span class="mp-daycount">${its.length ? `${its.length} תחנות` : 'ריק'}</span>
          </button>
          ${open ? `<div class="mp-stops">${rows || '<p class="mp-empty">אין עדיין תחנות ביום הזה</p>'}${lodgeRow}</div>${hasShots() ? TripDayPhotos.panelHtml(day) : ''}` : ''}
        </section>`;
    }).join('');
    box.innerHTML = `
      <div class="mp-head">
        <div class="mp-titles">
          <h2 class="mp-title">${esc(ctx.trip.emoji || '🗺️')} ${esc(ctx.trip.title || 'מפת הטיול')}</h2>
          <p class="mp-sub">${[dest && dest.name ? esc(dest.name) : '', d1 && dN ? `${fmt(d1)} – ${fmt(dN)}` : `${days} ימים`, `${located_n} תחנות במפה`].filter(Boolean).join(' · ')}</p>
        </div>
        ${flyoverEligible() ? `<button type="button" class="mp-fly" id="mp-fly">${IC.film}<span><b>סרטון טיסה מעל הטיול</b><small>תלת־ממד, מתחנה לתחנה — להורדה ולשיתוף</small></span></button>` : ''}
      </div>
      <div class="mp-days">${sections}</div>`;
    const list = box.querySelector('.mp-days');
    list.scrollTop = keepScroll;
    box.querySelector('#mp-fly')?.addEventListener('click', openFlyover);
    box.querySelectorAll('.mp-dayhead').forEach((b) => {
      b.onclick = () => {
        const d = +b.dataset.day;
        selectDay(selectedDay === d && days > 1 ? 0 : d);
      };
    });
    box.querySelectorAll('.mp-lodge').forEach((b) => { b.onclick = () => openLodging(+b.dataset.night); });
    box.querySelectorAll('.mp-stop:not(.mp-lodge)').forEach((b) => {
      const id = +b.dataset.id;
      b.onclick = () => {
        const it = ctx.items().find((x) => x.id === id);
        if (!it) return;
        if (!located(it)) { ctx.openStop(id); return; }
        if (activeId === id) { ctx.openStop(id); return; }
        setActive(id, true);
      };
      b.onmouseenter = () => hoverPin(id, true);
      b.onmouseleave = () => hoverPin(id, false);
    });
    wireShots(box);
    box.querySelectorAll('.mp-thumb img').forEach((img) => { img.onerror = () => { img.parentElement.classList.remove('has-photo'); img.remove(); }; });
    fillPanelLegs(box);
  }

  // the road between the panel's rows, from the answer the route line already asked for
  function fillPanelLegs(box) {
    if (typeof GEO === 'undefined') return;
    const days = selectedDay ? [selectedDay] : Array.from({ length: ctx.trip.days }, (_, i) => i + 1);
    days.forEach((d) => {
      const stops = dayStops(d);
      if (stops.length < 2) return;
      GEO.routeLegs(stops).then((legs) => {
        if (!legs || !box.isConnected) return;
        legs.forEach((leg, i) => {
          const el = box.querySelector(`.mp-leg[data-from="${stops[i].id}"]`);
          if (!el || !leg || leg.minutes < 1) return;
          el.innerHTML = `${leg.walk ? IC.walk : IC.car}<span>${fmtMin(leg.minutes)} · ${leg.km} ק״מ</span>`;
          el.classList.add('known');
        });
      }).catch(() => { /* the dotted line stays — the road is a bonus */ });
    });
  }

  function syncPanelActive(scroll) {
    const box = $('map-panel');
    if (!box || box.hidden) return;
    let hit = null;
    box.querySelectorAll('.mp-stop').forEach((b) => {
      const on = +b.dataset.id === activeId;
      b.classList.toggle('active', on);
      if (on) hit = b;
    });
    if (scroll && hit) {
      const list = box.querySelector('.mp-days');
      const top = hit.offsetTop - list.offsetTop;
      if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - hit.offsetHeight) {
        list.scrollTo({ top: top - list.clientHeight / 3, behavior: reduced() ? 'auto' : 'smooth' });
      }
    }
  }
  function hoverPin(id, on) {
    const m = markerOf(id);
    const el = m && m.getElement && m.getElement();
    if (!el) return;
    el.classList.toggle('is-hover', on);
    if (on) m.setZIndexOffset(400); else if (id !== activeId) m.setZIndexOffset(0);
  }
  function hoverPanel(id, on) {
    $('map-panel')?.querySelector(`.mp-stop[data-id="${id}"]`)?.classList.toggle('hover', on);
  }

  // ---- the flyover (trip-flyover.js + MapLibre, fetched the first time it is asked for) ----

  function syncFlyButton() {
    const b = $('map-btn-fly');
    if (b) b.hidden = !(narrow() && flyoverEligible());
  }

  let flyLoading = null;
  // one request per script, however many callers ask (the base map and the flyover
  // both want MapLibre)
  const scripts = {};
  function loadScript(src) {
    if (scripts[src]) return scripts[src];
    scripts[src] = new Promise((res, rej) => {
      // the hero's globe asks for the same library: one that is on its way is waited for
      const theirs = document.querySelector(`script[src^="${src}"]`);
      if (theirs) { theirs.addEventListener('load', res, { once: true }); theirs.addEventListener('error', () => rej(new Error(src)), { once: true }); return; }
      const el = document.createElement('script');
      el.src = src; el.async = true;
      el.onload = res; el.onerror = () => rej(new Error(src));
      document.head.appendChild(el);
    });
    scripts[src].catch(() => { delete scripts[src]; });
    return scripts[src];
  }
  function loadCss(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    document.head.appendChild(l);
  }
  function openFlyover() {
    if (!flyLoading) {
      say('טוענים את המפה התלת־ממדית…');
      loadCss('/vendor/maplibre/maplibre-gl.css');
      flyLoading = (typeof maplibregl !== 'undefined' ? Promise.resolve() : loadScript('/vendor/maplibre/maplibre-gl.js'))
        .then(() => (typeof TripFlyover !== 'undefined' ? null : loadScript('/js/trip-flyover.js')))
        .finally(() => say(''));
      flyLoading.catch(() => { flyLoading = null; say('לא הצלחנו לטעון את המפה התלת־ממדית — בדקו את החיבור ונסו שוב', 4000); });
    }
    flyLoading.then(() => {
      TripFlyover.open({
        trip: ctx.trip,
        items: () => ctx.items(),
        dayDate: ctx.dayDate,
        dayColor,
        stopEmoji,
        selectedDay,
      });
    }).catch(() => {});
  }

  // ---- the stop sheet's map: one pin, no controls, the same tiles ----

  function mini(el, it) {
    if (!available() || !el || it.lat == null || it.lon == null) return null;
    if (miniMap) {
      miniMap._holder.dead = true;
      try { miniMap.remove(); } catch { /* already gone with its sheet */ }
      miniMap = null;
    }
    const m = L.map(el, {
      zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false,
      doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, tapHold: false, maxZoom: 19,
    });
    compactAttribution(L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(m));
    m.setView([it.lat, it.lon], 15);
    m._holder = { tiles: [], gl: null };
    mountBase(m, mapStyle, m._holder);
    L.marker([it.lat, it.lon], { icon: dotIcon(it, ctx ? numInDay(it) || '' : '', 0, false), interactive: false, keyboard: false }).addTo(m);
    el.classList.add('map-photo-' + (STYLES[mapStyle].photo ? 'on' : 'off'));
    el.dataset.style = mapStyle;
    setTimeout(() => m.invalidateSize(), 60); // the sheet is still sliding in
    miniMap = m;
    return m;
  }

  // ---- public API (all no-ops when Leaflet failed to load — trip.js falls back) ----

  function init(c) {
    if (!available()) return false;
    ctx = c;
    mapStyle = readStyle();
    card()?.classList.add('map-live');
    // the page can swap itself over to another trip (a visitor's copy): the map starts over
    pinsSig = null; activeId = null; framed = false; photosAsked = false;
    // the day's pictures from the traveller's Google Drive — silent unless Drive is on
    if (typeof TripDayPhotos !== 'undefined' && c.trip.share_code) {
      TripDayPhotos.init({
        code: c.trip.share_code, canEdit: !!c.canEdit, dayDate: c.dayDate, dayColor,
        onChange: () => { if (onScreen) { renderStrip(); renderPanel(); } },
      });
    }
    // the toolbar's "מפה" of the classic page — offered once there is a map
    const openBtn = $('map-open-btn');
    if (openBtn) { openBtn.style.display = ''; openBtn.onclick = () => open('toolbar'); }
    if (onScreen) onOpen(); // a link on #map, or a quick tap, got here first
    return true;
  }

  // called from the renderItinerary funnel: add/edit/delete/drag all repaint the map while
  // it is what's on screen; closed, it is drawn afresh when it opens
  function refresh() {
    if (onScreen && ctx && map) draw();
  }

  return { available, init, refresh, warm, open, onOpen, onClose, mini, dayColor };
})();
