// The trip's route on a globe, at the top of the trip page's hero: Israel → the first
// stop → the next…, drawn as arcs one after the other while the globe turns into place,
// then still. One destination is one arc, from home to it.
//
// It is the /plan globe (js/plan-magic.js) in a smaller frame, and it looks like it: the
// same keyless relief base with the Esri imagery over it, the same atmosphere and starry
// sky behind it, the same dashed amber flight path with a little plane riding it, the
// same flagged pins — so the trip a person just built looks like the globe they built
// it on. It can be played with: a drag turns it, and on letting go it springs back to
// the route. On a phone only a sideways drag turns it — an up-or-down swipe scrolls the
// page, as everywhere else on it.
//
// The page never waits for it: the cover photo paints first, as it always did, and the
// globe fades in over it once its first tiles are drawn; the photo is then dimmed so the
// globe reads in front of it. Its box is the hero's own, so nothing moves when it lands.
// A phone that can't afford it (no WebGL, little memory, data saver) keeps the photo
// alone; a domestic trip (every stop close to home) has no route worth a globe.
(function () {
  const HOME = { lat: 32.01, lon: 34.88 }; // Tel Aviv — where every route on the site starts
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
  const REDUCED = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const DRAW_MS = 2600;

  let started = '';
  // ?globe=1: where it got to, on screen — for checking it on a device without a console
  const DEBUG = /[?&]globe=1\b/.test(location.search);
  function trace(msg) {
    if (!DEBUG) return;
    let b = document.getElementById('hg-trace');
    if (!b) {
      b = document.createElement('div'); b.id = 'hg-trace';
      b.style.cssText = 'position:fixed;bottom:110px;left:8px;z-index:9999;background:#000c;color:#fff;font:12px monospace;padding:6px;max-width:80vw;direction:ltr;white-space:pre-wrap';
      document.body.append(b);
    }
    b.textContent += msg + '\n';
  }
  let map = null;

  function affordable() {
    // ?globe=1 shows it anyway — for checking it on a machine the tests below turn away
    if (/[?&]globe=1\b/.test(location.search)) return true;
    const net = navigator.connection;
    if (net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || ''))) return false;
    if (navigator.deviceMemory && navigator.deviceMemory < 3) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch { return false; }
  }

  // the same library the trip map loads, by the same URL, so the two share one download
  function loadLib() {
    if (typeof maplibregl !== 'undefined') return Promise.resolve();
    const css = '/vendor/maplibre/maplibre-gl.css';
    if (!document.querySelector(`link[href^="${css}"]`)) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.appendChild(l);
    }
    return new Promise((res, rej) => {
      const src = '/vendor/maplibre/maplibre-gl.js';
      const old = document.querySelector(`script[src^="${src}"]`);
      if (old) {
        old.addEventListener('load', res, { once: true });
        old.addEventListener('error', rej, { once: true });
        const t = setInterval(() => { if (typeof maplibregl !== 'undefined') { clearInterval(t); res(); } }, 200);
        setTimeout(() => clearInterval(t), 20000);
        return;
      }
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Error('maplibre'));
      document.head.appendChild(s);
    });
  }

  const R = Math.PI / 180;
  function angle(a, b) {
    const c = Math.sin(a.lat * R) * Math.sin(b.lat * R) + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.cos((b.lon - a.lon) * R);
    return Math.acos(Math.min(1, Math.max(-1, c)));
  }
  // a great circle from a to b, as points
  function gc(a, b, n = 64) {
    const d = angle(a, b);
    if (d < 1e-6) return [[a.lon, a.lat], [b.lon, b.lat]];
    const out = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const A = Math.sin((1 - f) * d) / Math.sin(d);
      const B = Math.sin(f * d) / Math.sin(d);
      const x = A * Math.cos(a.lat * R) * Math.cos(a.lon * R) + B * Math.cos(b.lat * R) * Math.cos(b.lon * R);
      const y = A * Math.cos(a.lat * R) * Math.sin(a.lon * R) + B * Math.cos(b.lat * R) * Math.sin(b.lon * R);
      const z = A * Math.sin(a.lat * R) + B * Math.sin(b.lat * R);
      out.push([Math.atan2(y, x) / R, Math.atan2(z, Math.sqrt(x * x + y * y)) / R]);
    }
    return out;
  }

  // The globe has its own band at the top of the hero, between the floating header and
  // the title (css: .trip-hero.has-route). The route is framed inside that band, with a
  // small margin all round.
  function bandOf(el) {
    const r = el.getBoundingClientRect();
    const m = Math.round(Math.min(r.width, r.height) * 0.06) + 6;
    return { top: m, bottom: m, left: m, right: m, w: r.width, h: r.height };
  }

  // Reserve the band as soon as the trip is known to go abroad, in the same frame the
  // title is drawn, so the page doesn't move when the globe lands later.
  function reserve(hero) {
    if (!hero || hero.classList.contains('has-route')) return;
    // the header floats (fixed), so its bottom is measured against the hero's place on
    // the page, not on the screen — the page may already be scrolled. Without a header
    // the band keeps the default in trip.css.
    const head = document.querySelector('.site-header');
    if (head) {
      const below = head.getBoundingClientRect().bottom - (hero.getBoundingClientRect().top + window.scrollY);
      if (below > 0) hero.style.setProperty('--g-top', `${Math.round(below) + 8}px`);
    }
    hero.classList.add('has-route');
  }
  function abroad(pts) { return pts.some((p) => angle(HOME, p) >= 3.5 * R); }

  // the camera that shows every point, worked out on the sphere (as /plan does — a flat
  // Mercator fit lands far too close on a globe): the centre is the mean of the points
  // as unit vectors, the zoom the one at which the widest chord fits the window
  function frame(pts, win) {
    let x = 0; let y = 0; let z = 0;
    pts.forEach((p) => {
      x += Math.cos(p.lat * R) * Math.cos(p.lon * R);
      y += Math.cos(p.lat * R) * Math.sin(p.lon * R);
      z += Math.sin(p.lat * R);
    });
    const c = { lon: Math.atan2(y, x) / R, lat: Math.atan2(z, Math.sqrt(x * x + y * y)) / R };
    const spread = Math.max(...pts.map((p) => angle(c, p)), 4 * R);
    const free = Math.max(110, Math.min(win.w - win.left - win.right, win.h - win.top - win.bottom));
    const chord = 2 * Math.sin(Math.min(spread, Math.PI / 2)) * 1.18;
    let zoom = Math.log2((free * 2 * Math.PI * Math.cos(c.lat * R)) / (512 * chord));
    // a sphere a little bigger than the band gets its bottom cut by a hard straight edge:
    // up to well past that size, the whole sphere is shown instead (it still holds the
    // route — a far trip is what makes the sphere this small). Close trips zoom in so
    // far that the globe reads as a curved map, and that stays as it was.
    const diam = (z) => (512 * 2 ** z) / (Math.PI * Math.cos(c.lat * R));
    const whole = Math.log2((0.9 * win.h * Math.PI * Math.cos(c.lat * R)) / 512);
    if (diam(zoom) < 1.8 * win.h && zoom > whole) zoom = whole;
    return { center: [c.lon, c.lat], zoom: Math.max(0, Math.min(zoom, 5.2)) };
  }

  function style() {
    return {
      version: 8,
      projection: { type: 'globe' },
      sources: {
        dem: { type: 'raster-dem', tiles: [DEM], tileSize: 256, maxzoom: 12, encoding: 'terrarium' },
        sat: { type: 'raster', tiles: [ESRI], tileSize: 256, maxzoom: 18 },
        route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        plane: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      },
      layers: [
        { id: 'ocean', type: 'background', paint: { 'background-color': '#0a2a3a' } },
        { id: 'relief', type: 'color-relief', source: 'dem', paint: {
          'color-relief-color': ['interpolate', ['linear'], ['elevation'],
            -7000, '#061a26', -3000, '#0a2c3e', -200, '#114a62', -1, '#1d6a7c',
            0, '#2d6b55', 200, '#3f7c57', 700, '#7d8a55', 1500, '#a8906a', 2600, '#c8b394', 4200, '#f5efe3'],
        } },
        { id: 'shade', type: 'hillshade', source: 'dem', paint: {
          'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#03121a', 'hillshade-highlight-color': '#fff3da', 'hillshade-accent-color': '#0c0e1c',
        } },
        { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 1400, delay: 0 }, 'raster-saturation': 0.1 } },
        // /plan's flight path, a touch heavier for the smaller frame
        { id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#ff964a', 'line-width': 13, 'line-opacity': 0.34, 'line-blur': 7 } },
        { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#ffcf8f', 'line-width': 3, 'line-dasharray': [2, 1.6] } },
        { id: 'plane-halo', type: 'circle', source: 'plane', paint: { 'circle-radius': 11, 'circle-color': '#ff964a', 'circle-opacity': 0.25, 'circle-blur': 0.8 } },
        { id: 'plane', type: 'circle', source: 'plane', paint: { 'circle-radius': 3.6, 'circle-color': '#fffaf0', 'circle-stroke-color': '#ff964a', 'circle-stroke-width': 2 } },
      ],
      sky: {
        'sky-color': '#0c0e1c', 'horizon-color': '#1f4b52', 'fog-color': '#0d2229',
        'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.35,
        'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0],
      },
    };
  }

  // /plan's pins: a dot, a pulsing ring and the place's flag and name (css: .hg-pin)
  const COLORS = ['#ff964a', '#5cdec8', '#c9a7ff', '#7fb8ff', '#ff9db1', '#ffd166'];
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function pin(p, i) {
    const e = document.createElement('div');
    if (i === 0) {
      e.className = 'hg-pin hg-pin-home';
      e.innerHTML = '<span class="hg-pin-dot"></span>';
    } else {
      e.className = 'hg-pin';
      e.style.setProperty('--c', COLORS[(i - 1) % COLORS.length]);
      const flag = p.cc && window.COUNTRIES ? COUNTRIES.flagHtml(String(p.cc).toLowerCase()) : '';
      e.innerHTML = `<span class="hg-pin-ring"></span><span class="hg-pin-dot"></span>${p.name ? `<span class="hg-pin-label">${flag}<b>${esc(p.name)}</b></span>` : ''}`;
    }
    e.hidden = i > 0;
    return new maplibregl.Marker({ element: e, anchor: 'center', opacityWhenCovered: '0' }).setLngLat([p.lon, p.lat]);
  }

  // Play: a drag turns the globe under the finger, and letting go springs it back to the
  // route — the camera eases home on a damped spring, a touch past the mark and back.
  // touch-action: pan-y hands every up-or-down swipe to the page (it scrolls, and the
  // globe gets a pointercancel); only a sideways drag reaches here. A mouse turns it
  // both ways.
  const spring = (t) => 1 - Math.exp(-6 * t) * Math.cos(8 * t);
  function playable(el, home) {
    el.classList.add('is-playable');
    let drag = null;
    const end = () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      el.classList.remove('is-dragging');
      if (moved && map) {
        const cam = home();
        map.easeTo({ center: cam.center, zoom: cam.zoom, duration: REDUCED ? 0 : 1700, easing: spring, essential: true });
      }
    };
    el.addEventListener('pointerdown', (e) => {
      if (!map || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, c: map.getCenter(), z: map.getZoom(), touch: e.pointerType !== 'mouse', moved: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id || !map) return;
      const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        map.stop(); // the intro's turn, or a spring still settling
        el.classList.add('is-dragging');
        try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
      }
      // degrees per pixel at this zoom: the sphere's radius on screen (Mercator scale of
      // the centre's latitude, as in frame()) — the point under the finger stays under it
      const rPx = (512 * 2 ** drag.z) / (2 * Math.PI * Math.cos(drag.c.lat * R));
      const dpp = 1 / (rPx * R);
      const lat = drag.touch ? drag.c.lat : Math.max(-70, Math.min(70, drag.c.lat + dy * dpp));
      map.jumpTo({ center: [drag.c.lng - dx * dpp, lat] });
    });
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  async function locate(dests) {
    const out = [];
    for (const d of dests.slice(0, 12)) {
      if (d.lat == null && window.GEO?.searchPlaces) {
        const hit = (await GEO.searchPlaces(d.name).catch(() => []))[0];
        if (hit) { d.lat = hit.lat; d.lon = hit.lon; }
      }
      if (Number.isFinite(+d.lat) && Number.isFinite(+d.lon)) {
        out.push({ lat: +d.lat, lon: +d.lon, name: d.name || '', cc: d.cc || window.COUNTRIES?.ccByName(d.country || d.name) || '' });
      }
    }
    // two stops a few kilometres apart are one dot
    return out.filter((p, i) => i === 0 || angle(p, out[i - 1]) > 0.15 * R);
  }

  // The globe's own layer: a sibling of the photo's clip, never inside it. The clip carries
  // a CSS mask (the photo's fade into the page), and Safari on iPhone draws nothing for a
  // WebGL canvas under a masked, composited parent — so the globe got made, and stayed
  // invisible. Its own fade to the page colour is a plain gradient on top of it.
  function layer(hero, clip) {
    const el = document.createElement('div');
    el.className = 'hero-globe';
    el.setAttribute('aria-hidden', 'true');
    // the box is pinned inline as well: MapLibre's stylesheet gives its container
    // position: relative, which left this layer 0px high on the page (nothing drawn)
    // (only the position: an inline inset would beat the band's top and height in
    // trip.css and pin the globe to the top of the hero, under the header)
    el.style.position = 'absolute';
    clip.after(el);
    return el;
  }

  // The route without WebGL: the same amber arcs and dots, flat, over the dimmed photo.
  // Places are laid out as on a plain world map, fitted into the window under the header.
  function flat(hero, clip, stops) {
    if (hero.querySelector('.hero-arcs')) return;
    reserve(hero);
    const el = document.createElement('div');
    el.className = 'hero-globe hero-arcs';
    el.setAttribute('aria-hidden', 'true');
    clip.after(el);
    const win = bandOf(el);
    const pts = [HOME, ...stops];
    const W = win.w; const H = win.h;
    const bw = W - win.left - win.right; const bh = H - win.top - win.bottom;
    const lons = pts.map((p) => p.lon); const lats = pts.map((p) => p.lat);
    let x0 = Math.min(...lons); let x1 = Math.max(...lons);
    let y0 = Math.min(...lats); let y1 = Math.max(...lats);
    const pad = Math.max(4, (x1 - x0) * 0.12, (y1 - y0) * 0.12);
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const k = Math.min(bw / (x1 - x0), bh / (y1 - y0));
    const ox = win.left + (bw - (x1 - x0) * k) / 2; const oy = win.top + (bh - (y1 - y0) * k) / 2;
    // the site is right to left, but a map isn't: east stays on the right
    const xy = (p) => [ox + (p.lon - x0) * k, oy + (y1 - p.lat) * k];
    const P = pts.map(xy);
    let paths = ''; let dots = '';
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1]; const [bx, by] = P[i];
      const mx = (ax + bx) / 2; const my = (ay + by) / 2;
      const d = Math.hypot(bx - ax, by - ay);
      const cy = my - Math.max(18, d * 0.28);
      const path = `M${ax.toFixed(1)},${ay.toFixed(1)} Q${mx.toFixed(1)},${cy.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`;
      const delay = ((i - 1) * 0.7).toFixed(2);
      paths += `<path class="ha-glow" d="${path}" pathLength="1" style="animation-delay:${delay}s"/>`
        + `<path class="ha-line" d="${path}" pathLength="1" style="animation-delay:${delay}s"/>`;
    }
    P.forEach(([x, y], i) => {
      const delay = (i === 0 ? 0 : (i - 1) * 0.7 + 0.6).toFixed(2);
      dots += `<circle class="ha-halo${i ? '' : ' is-home'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i ? 15 : 9}" style="animation-delay:${delay}s"/>`
        + `<circle class="ha-dot${i ? '' : ' is-home'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i ? 5 : 3.6}" style="animation-delay:${delay}s"/>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" width="100%" height="100%" preserveAspectRatio="none">${paths}${dots}</svg>`;
    requestAnimationFrame(() => { el.classList.add('is-ready'); hero.classList.add('has-globe', 'is-flat'); });
    trace('flat drawn');
  }

  async function show(dests) {
    const hero = document.querySelector('.trip-hero');
    const clip = hero?.querySelector('.hero-clip');
    trace(`show: clip=${!!clip} dests=${dests && dests.length} ok=${affordable()}`);
    if (!clip || !Array.isArray(dests) || !dests.length) return;
    const stops = await locate(dests);
    trace(`stops=${stops.length}`);
    if (!stops.length) return;
    // a trip that never leaves the country has no route worth a globe
    if (!abroad(stops)) return;
    reserve(hero);
    if (started) return; // one globe a visit; a re-routed trip keeps the first one until reload
    started = 'y';
    // a phone that can't draw the globe still gets the route: flat arcs over the photo
    if (!affordable()) { trace('flat: not affordable'); flat(hero, clip, stops); return; }
    try { await loadLib(); } catch (e) { trace('lib failed ' + e.message); flat(hero, clip, stops); return; }
    trace('lib ok');

    const el = layer(hero, clip);

    const pts = [HOME, ...stops];
    const segs = pts.slice(1).map((p, i) => gc(pts[i], p));
    const lens = segs.map((s, i) => Math.max(angle(pts[i], pts[i + 1]), 2 * R));
    const total = lens.reduce((a, b) => a + b, 0);

    let win = bandOf(el);
    let cam = frame(pts, win);
    try {
      map = new maplibregl.Map({
        container: el, style: style(), interactive: false, attributionControl: false, fadeDuration: 0,
        center: REDUCED ? cam.center : [cam.center[0] + 28, cam.center[1] - 6],
        zoom: REDUCED ? cam.zoom : Math.max(0, cam.zoom - 0.35),
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      });
    } catch (e) { trace('map failed ' + e.message); el.remove(); flat(hero, clip, stops); return; }
    trace(`map made ${el.clientWidth}x${el.clientHeight}`);
    map.on('error', (e) => trace('err ' + (e && e.error && e.error.message || '').slice(0, 80)));
    map.setPadding(win);

    // how much of the route is drawn: 0..1 along its length, segment after segment
    const paint = (t) => {
      const line = [];
      let left = t * total;
      segs.forEach((s, i) => {
        if (left <= 0) return;
        const f = Math.min(1, left / lens[i]);
        left -= lens[i];
        const n = Math.max(2, Math.round((s.length - 1) * f) + 1);
        line.push(...(line.length ? s.slice(1, n) : s.slice(0, n)));
      });
      let reached = 0; let acc = 0;
      lens.forEach((l) => { acc += l; if (t * total >= acc - 1e-9) reached++; });
      map.getSource('route')?.setData({ type: 'FeatureCollection', features: line.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }] : [] });
      // the plane rides the head of the line while it draws
      map.getSource('plane')?.setData({ type: 'FeatureCollection', features: t > 0 && t < 1 && line.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: line[line.length - 1] } }] : [] });
      // a stop's pin lands as the line reaches it
      pins.forEach((m, i) => { if (i > 0) m.getElement().hidden = i > reached; });
    };

    // the pins, added once the style is in
    const pins = [];
    const addPins = () => { if (!pins.length) pts.forEach((p, i) => pins.push(pin(p, i).addTo(map))); };

    // once drawn, the little plane keeps flying the whole route, as on /plan — only while
    // the globe is on screen and the tab is in front
    const full = segs.reduce((a, s) => a.concat(a.length ? s.slice(1) : s), []);
    let cruise = 0; let lastTs = 0;
    const fly = (ts) => {
      if (!map) return;
      requestAnimationFrame(fly);
      const dt = Math.min(64, ts - (lastTs || ts)); lastTs = ts;
      if (document.hidden || el.getBoundingClientRect().bottom < 0) return;
      cruise = (cruise + dt / 9000) % 1;
      const head = full[Math.min(full.length - 1, Math.floor(cruise * (full.length - 1)))];
      map.getSource('plane')?.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: head } }] });
    };

    let shown = false;
    const reveal = () => {
      if (shown) return;
      shown = true;
      // a globe with no room on the page draws nothing: the flat route stands in
      if (el.clientHeight < 60 || el.clientWidth < 60) {
        trace(`no room ${el.clientWidth}x${el.clientHeight}: flat`);
        try { map.remove(); } catch { /* gone */ }
        map = null; el.remove(); flat(hero, clip, stops);
        return;
      }
      trace('revealed');
      el.classList.add('is-ready');
      hero.classList.add('has-globe');
      addPins();
      playable(el, () => cam);
      if (REDUCED) { paint(1); return; }
      map.easeTo({ center: cam.center, zoom: cam.zoom, duration: DRAW_MS + 600, easing: (x) => 1 - Math.pow(1 - x, 3), essential: true });
      const t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0 - 350) / DRAW_MS);
        paint(Math.max(0, t));
        if (t < 1) requestAnimationFrame(step);
        else requestAnimationFrame(fly);
      };
      requestAnimationFrame(step);
    };

    let styled = false;
    map.once('style.load', () => { styled = true; trace('style'); addPins(); paint(0); });
    let satSeen = false;
    map.on('sourcedata', (e) => {
      if (e.sourceId === 'sat' && e.tile && !satSeen) { satSeen = true; map.setPaintProperty('sat', 'raster-opacity', 0.94); }
    });
    // shown once its relief is drawn — the imagery fades in over it when it comes
    map.once('idle', reveal);
    map.once('load', reveal);
    map.once('style.load', () => setTimeout(reveal, 2500));
    // a GPU that says yes and draws nothing: the photo stays alone
    // (or one that never draws at all): the flat arcs take its place
    setTimeout(() => {
      if (shown) return;
      trace('timeout: flat');
      try { map.remove(); } catch { /* gone */ }
      map = null; el.remove(); flat(hero, clip, stops);
    }, styled ? 9000 : 12000);
    map.on('webglcontextlost', () => { if (!shown) { el.remove(); flat(hero, clip, stops); } });

    let rt = 0;
    let lastW = window.innerWidth;
    window.addEventListener('resize', () => {
      // iOS fires resize whenever its toolbar slides in or out on scroll: only a real
      // width change re-frames, or the globe would jump in the middle of its turn
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (!map) return;
        win = bandOf(el); cam = frame(pts, win);
        map.setPadding(win);
        map.jumpTo({ center: cam.center, zoom: cam.zoom });
      }, 150);
    });
  }

  // after the page has painted and settled — the globe is the last thing to arrive
  // (after the page's load, or 2.5s in, whichever comes first: on a phone a trip page full
  // of pictures can take long to "load", and the globe shouldn't wait for every one)
  function later(fn) {
    let done = false;
    const go = () => { if (done) return; done = true; (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 200)); };
    if (document.readyState === 'complete') go();
    else { addEventListener('load', go, { once: true }); setTimeout(go, 2500); }
  }

  window.HeroGlobe = { show: (dests) => {
    trace('called');
    // most trips carry their stops' coordinates: the band is reserved right away
    const known = (Array.isArray(dests) ? dests : []).filter((d) => d && Number.isFinite(+d.lat) && Number.isFinite(+d.lon) && d.lat != null && d.lon != null)
      .map((d) => ({ lat: +d.lat, lon: +d.lon }));
    if (known.length && abroad(known)) reserve(document.querySelector('.trip-hero'));
    later(() => show(dests).catch((e) => trace('threw ' + e.message)));
  } };
})();
