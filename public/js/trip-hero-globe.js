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
    return !TRIPMAKER.weakGl(); // no graphics card behind it: the page would wait for every frame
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
    // Always the whole sphere, turned to the route. A close trip used to zoom in until the
    // globe read as a flat satellite map, and the band's lower mask then smeared that map
    // into the blurred photo (Ofir, Dec 15: "רגרסיה למפה שטוחה", "הפייד לא מחמיא"). The
    // sphere fits inside the band's unmasked middle, so nothing of it is ever faded.
    // (1.12: the camera sees the sphere at ~3/4 of its flat width, so it lands at ~85% of the band)
    const whole = Math.log2((1.12 * win.h * Math.PI * Math.cos(c.lat * R)) / 512);
    // fit: the camera that fills the band with the route itself — where a double tap goes
    const fit = Math.max(0, Math.min(zoom, 6));
    // (below zero is right on a phone: at zoom 0 the sphere is wider than the phone's low
    // band, and stopping there cut its top and bottom off, Dec 22)
    zoom = Math.min(zoom, whole);
    return { center: [c.lon, c.lat], zoom: Math.max(-1.5, Math.min(zoom, 5.2)), fit };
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
        // the photo is the backdrop here, not /plan's night sky: a sky colour would
        // paint the band as a tinted rectangle with a seam at its edge, so space stays
        // see-through and only the atmosphere's glow around the sphere is drawn
        'sky-color': 'rgba(12, 14, 28, 0)', 'horizon-color': 'rgba(31, 75, 82, 0)', 'fog-color': 'rgba(13, 34, 41, 0)',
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

  // Play: the globe turns under the finger, 1:1 and without lag; let go and it keeps
  // turning with the finger's speed, slows down, rests a moment, and only then drifts
  // back to the route on a soft spring. Everything moves in one requestAnimationFrame
  // loop (one jumpTo a frame, never a MapLibre ease), so nothing queues up behind it.
  //
  // On a touch screen the gesture picks its axis in its first 8px: mostly sideways turns
  // the globe, and from then on that touch belongs to it (preventDefault on a non-passive
  // touchmove, so the page doesn't move); mostly up or down is the page's scroll, and the
  // globe lets that touch go. touch-action: pan-y says the same to the browser, so the two
  // never fight: a vertical swipe scrolls natively, a sideways one is never the browser's.
  // A mouse turns it both ways.
  const LOCK_PX = 8;
  const FRICTION_MS = 520;   // the speed falls by e every this long after letting go
  const REST_MS = 700;       // the pause before it heads home
  const K = 26;              // the spring home: stiffness (1/s²)…
  const C = 2 * Math.sqrt(K) * 0.8; // …and damping, a little under critical: soft, one small overshoot
  function playable(el, home) {
    el.classList.add('is-playable');
    let drag = null;           // the finger (or mouse) down on the globe
    let pos = null;            // where the camera is meant to be this frame: { lon, lat }
    let vel = { lon: 0, lat: 0 }; // deg/ms — while coasting
    let phase = 'idle';        // idle | drag | coast | rest | home
    let restUntil = 0; let last = 0; let raf = 0;
    const springV = { lon: 0, lat: 0 }; // deg/s — the spring's own speed

    const wrap = (d) => ((d + 540) % 360) - 180;
    // zoom, over the whole-globe view: two fingers pinch it, a double tap goes in to the
    // route's own region and a second double tap back out to the whole globe (Ofir, Dec 15:
    // "תאפשר לעשות זום על כדור הארץ לתצוגה יותר אזורית", "לחיצה נוספת תחזיר"). While
    // zoomed in, the globe stays where the traveller left it instead of turning home.
    const MAX_IN = 5;
    let pinch = null;
    let lastTap = null;
    const zoomedIn = () => map && map.getZoom() > home().zoom + 0.25;
    // once the sphere is bigger than its band, the band is a map window, not a globe on
    // the night sky: it gets a clean rounded edge (trip.css .is-close) in place of the
    // soft fade that suits the sphere's glow and smears a map
    if (map) {
      const close = () => {
        el.classList.toggle('is-close', zoomedIn());
      };
      map.on('zoom', close); close();
    }
    const ease = (opts) => {
      phase = 'idle'; if (raf) { cancelAnimationFrame(raf); raf = 0; }
      map.easeTo({ duration: REDUCED ? 0 : 700, easing: (x) => 1 - Math.pow(1 - x, 3), essential: true, ...opts });
    };
    const toggle = (x, y) => {
      if (!map) return;
      map.stop();
      const cam = home();
      if (zoomedIn()) { ease({ center: cam.center, zoom: cam.zoom }); return; }
      const b = el.getBoundingClientRect();
      const at = map.unproject([x - b.left, y - b.top]);
      const z = Math.min(cam.zoom + MAX_IN, Math.max(cam.zoom + 1.6, cam.fit));
      // in towards the route, leaning to where the finger was
      const mid = [cam.center[0] + wrap(at.lng - cam.center[0]) * 0.35, cam.center[1] + (at.lat - cam.center[1]) * 0.35];
      ease({ center: mid, zoom: z });
    };
    const scale = () => {
      // the sphere's radius on screen (Mercator scale of the centre's latitude, as in
      // frame()), so the point under the finger stays under it
      const c = map.getCenter();
      const rPx = (512 * 2 ** map.getZoom()) / (2 * Math.PI * Math.cos(c.lat * R));
      return { lon: 1 / (rPx * Math.cos(c.lat * R) * R), lat: 1 / (rPx * R) };
    };
    const tick = (now) => {
      raf = 0;
      if (!map) return;
      const dt = Math.min(48, now - (last || now)); last = now;
      if (phase === 'coast') {
        pos.lon += vel.lon * dt; pos.lat += vel.lat * dt;
        const f = Math.exp(-dt / FRICTION_MS);
        vel.lon *= f; vel.lat *= f;
        if (Math.hypot(vel.lon, vel.lat) < 0.004) { phase = 'rest'; restUntil = now + REST_MS; }
      } else if (phase === 'rest') {
        if (zoomedIn()) phase = 'idle';
        else if (now >= restUntil) { phase = 'home'; springV.lon = 0; springV.lat = 0; }
      } else if (phase === 'home') {
        const cam = home();
        const s = dt / 1000;
        const dLon = wrap(pos.lon - cam.center[0]); const dLat = pos.lat - cam.center[1];
        springV.lon += (-K * dLon - C * springV.lon) * s; springV.lat += (-K * dLat - C * springV.lat) * s;
        pos.lon += springV.lon * s; pos.lat += springV.lat * s;
        if (Math.abs(dLon) < 0.02 && Math.abs(dLat) < 0.02 && Math.hypot(springV.lon, springV.lat) < 0.05) {
          pos = { lon: cam.center[0], lat: cam.center[1] }; phase = 'idle';
        }
      }
      pos.lat = Math.max(-75, Math.min(75, pos.lat));
      map.jumpTo({ center: [pos.lon, pos.lat] });
      if (phase !== 'idle') raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };

    // velocity from the last ~80ms of the finger, so a flick keeps its speed
    const sample = (x, y, t) => {
      drag.trail.push({ x, y, t });
      while (drag.trail.length > 2 && t - drag.trail[0].t > 80) drag.trail.shift();
    };
    const begin = (x, y, touch) => {
      if (!map) return;
      drag = { x, y, touch, locked: '', trail: [{ x, y, t: performance.now() }] };
    };
    const lockIn = () => {
      map.stop(); // the intro's turn
      const c = map.getCenter();
      pos = { lon: c.lng, lat: c.lat };
      drag.from = { ...pos };
      drag.k = scale();
      phase = 'drag';
      el.classList.add('is-dragging');
    };
    const move = (x, y) => {
      const dx = x - drag.x; const dy = y - drag.y;
      sample(x, y, performance.now());
      pos.lon = drag.from.lon - dx * drag.k.lon;
      if (!drag.touch) pos.lat = drag.from.lat + dy * drag.k.lat;
      run();
    };
    const release = () => {
      if (!drag) return;
      const d = drag; drag = null;
      el.classList.remove('is-dragging');
      if (d.locked !== 'x') return;
      const tr = d.trail; const a = tr[0]; const z = tr[tr.length - 1];
      const span = Math.max(16, z.t - a.t);
      const age = performance.now() - z.t; // a finger that stopped before lifting throws nothing
      vel = age > 90 ? { lon: 0, lat: 0 } : {
        lon: (-(z.x - a.x) / span) * d.k.lon,
        lat: d.touch ? 0 : ((z.y - a.y) / span) * d.k.lat,
      };
      // a flick is capped, so it turns the globe rather than spins it away
      const sp = Math.hypot(vel.lon, vel.lat); const cap = 0.15;
      if (sp > cap) { vel.lon *= cap / sp; vel.lat *= cap / sp; }
      if (REDUCED) { phase = 'home'; } else { phase = 'coast'; }
      run();
    };

    // touch: the axis is picked in the first few pixels
    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2 && map) {
        if (drag) { drag = null; el.classList.remove('is-dragging'); }
        map.stop(); phase = 'idle';
        const [a, b] = e.touches; const r = el.getBoundingClientRect();
        pinch = {
          d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, z0: map.getZoom(),
          around: map.unproject([(a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top]),
        };
        lastTap = null;
        return;
      }
      if (e.touches.length !== 1) { if (drag) release(); return; }
      const t = e.touches[0];
      begin(t.clientX, t.clientY, true);
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (pinch && e.touches.length === 2) {
        if (e.cancelable) e.preventDefault(); // the globe zooms, not the page
        const [a, b] = e.touches;
        const cam = home();
        const z = Math.max(cam.zoom, Math.min(cam.zoom + MAX_IN, pinch.z0 + Math.log2(Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d0)));
        map.easeTo({ zoom: z, around: pinch.around, duration: 0 });
        return;
      }
      if (!drag || e.touches.length !== 1) return;
      const t = e.touches[0];
      if (!drag.locked) {
        const dx = t.clientX - drag.x; const dy = t.clientY - drag.y;
        if (Math.hypot(dx, dy) < LOCK_PX) {
          // iOS settles whether a touch scrolls on its first moves: one that starts out
          // sideways is held for the globe until the 8px decide
          if (Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();
          return;
        }
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // the page's scroll
        drag.locked = 'x';
        lockIn();
      }
      if (e.cancelable) e.preventDefault(); // this touch turns the globe; the page stays put
      move(t.clientX, t.clientY);
    }, { passive: false });
    el.addEventListener('touchend', (e) => {
      if (pinch) { if (e.touches.length < 2) pinch = null; return; }
      const d = drag;
      release();
      // a tap that never moved: two of them close together toggle the zoom
      if (!d || d.locked || e.touches.length) return;
      const t = e.changedTouches[0]; const now = performance.now();
      if (!t || now - d.trail[0].t > 300) { lastTap = null; return; }
      if (lastTap && now - lastTap.t < 320 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 36) {
        lastTap = null;
        if (e.cancelable) e.preventDefault();
        toggle(t.clientX, t.clientY);
        return;
      }
      lastTap = { t: now, x: t.clientX, y: t.clientY };
    }, { passive: false });
    el.addEventListener('dblclick', (e) => { e.preventDefault(); toggle(e.clientX, e.clientY); });
    el.addEventListener('touchcancel', () => { pinch = null; lastTap = null; release(); }, { passive: true });

    // mouse: both axes, from the first pixel
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      begin(e.clientX, e.clientY, false);
      drag.locked = 'x';
      lockIn();
      try { el.setPointerCapture(e.pointerId); } catch { /* fine without */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !drag || drag.touch) return;
      move(e.clientX, e.clientY);
    });
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') release(); });
    el.addEventListener('lostpointercapture', (e) => { if (e.pointerType === 'mouse') release(); });
  }

  async function locate(dests) {
    const out = [];
    for (const d of dests.slice(0, 12)) {
      const cc0 = d.lat == null && window.COUNTRIES?.pointByCc ? COUNTRIES.ccByName(d.name) : null;
      const pt = cc0 && (!d.country || COUNTRIES.ccByName(d.country) === cc0) ? COUNTRIES.pointByCc(cc0) : null;
      if (pt) { d.lat = pt[0]; d.lon = pt[1]; }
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
        zoom: REDUCED ? cam.zoom : Math.max(-1.9, cam.zoom - 0.35),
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
    const slow = TRIPMAKER.frameWatch();
    const fly = (ts) => {
      if (!map) return;
      // the plane stops where it is, and with it the drawing: the globe stays as a picture
      if (slow(ts)) { trace('too slow: the plane rests'); return; }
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
