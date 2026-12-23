// The trip-creation wizard, told as a journey. It was an admin-only preview behind a
// switch on /plan from 2026-11-02, and is everyone's since 2026-11-03.
//
// It is a SKIN, not a second wizard. plan.js still owns every answer, the draft, the
// guest identity and the POST that creates the trip; this file only listens to the
// state it announces ('plan:state', see snapshot() there) and draws three things
// around the same three panels:
//
//   · a globe behind everything — MapLibre's globe projection, the library the flyover
//     already vendors (loaded only here, only when this is on). Each destination the
//     traveller picks is flown to, pinned, and joined to the trip's route by an arc
//     from home; step 3 circles the last stop over real relief, and the take-off dives
//     into the first one.
//   · a live preview of the trip being made — cover photo, route, a day-by-day strip
//     and the trip's vibe, each section filling in as its question is answered.
//   · the take-off — a boarding pass printed while the trip is created, so the wait
//     for the server reads as the start of the trip instead of as a spinner.
//
// Same rules as the flyover (PLAYBOOK §2): keyless sources only — the globe's base is
// the Terrarium elevation tiles AWS hosts as open data, coloured by height and depth,
// so the globe is whole even when the Esri imagery laid over it never arrives (and that
// is said in the console, not swallowed). No WebGL at all degrades to a still photo
// sky: the flow loses the globe, never the wizard. Photos are the destination guides'
// own (js/dest-photos.js), under the Unsplash licence.
const PlanMagic = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(pointer: fine)').matches;
  const wide = () => window.matchMedia('(min-width: 1000px)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // where nearly every trip made here leaves from — the arc's first leg
  const HOME = { name: 'תל אביב', lat: 32.01, lon: 34.88 };
  // the per-area palette the recommendations already wear (trip-recs.js AREA_COLORS)
  const COLORS = ['#ff964a', '#5cdec8', '#c9a7ff', '#7fb8ff', '#ff9db1', '#ffd166'];
  const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
  const DOW = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];


  let active = false;
  let st = null;    // the wizard's latest snapshot
  let prev = null;  // the one before it — what changed decides what animates
  const emojiOf = {}; // interest label → its emoji, read off the wizard's own chips

  const parseIso = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
  const located = (s) => (s ? s.destinations.filter((d) => d.lat != null && d.lon != null) : []);
  const photoFor = (d, w) => {
    const hit = DEST_PHOTOS.find(d);
    return DEST_PHOTOS.img(hit ? hit.id : DEST_PHOTOS.generic[1], w); // travellers, not a desert road
  };

  // ================================================================ sparkle bursts

  // a handful of particles thrown from a point — emoji when given, else light motes.
  // Pure WAAPI on fixed spans: nothing to clean up but the spans themselves.
  function burst(x, y, { emoji = null, n = 14, spread = 90 } = {}) {
    if (REDUCED) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = emoji ? 'mg-spark mg-spark-emoji' : 'mg-spark';
      if (emoji) s.textContent = Array.isArray(emoji) ? emoji[i % emoji.length] : emoji;
      s.style.left = `${x}px`;
      s.style.top = `${y}px`;
      if (!emoji) s.style.setProperty('--c', COLORS[i % 3 === 0 ? 1 : 0]);
      document.body.appendChild(s);
      const a = Math.random() * Math.PI * 2;
      const r = spread * (0.45 + Math.random() * 0.75);
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r - (emoji ? 40 : 20);
      const rot = (Math.random() - 0.5) * 120;
      s.animate([
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.55}px)) scale(1.1) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 30}px)) scale(.6) rotate(${rot}deg)`, opacity: 0 },
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => s.remove();
    }
  }
  const burstFrom = (el, o) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, o);
  };

  // ================================================================ the globe

  const Globe = (() => {
    const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
    let map = null;
    let el = null;
    let ready = false;
    let failed = false;
    let mode = 'spin';       // spin | frame | orbit | dive
    let raf = 0;
    let routeT = 1;          // how much of the route is drawn, 0..1
    let route = [];          // [[lon, lat], …] home → stops
    let routeKey = '';
    let cruise = 0;          // where the little plane is along the drawn route
    let lastFrame = 0;
    let satSeen = false;
    let satErrors = 0;
    let revealed = false;    // the live map is on screen (until then: the poster, or nothing)
    let poster = null;       // the picture of the globe that stands in until then
    let scrollingUntil = 0;  // the globe holds still while a finger scrolls the page
    const pins = new Map();  // key → maplibregl.Marker

    // The globe as the live map first shows it — its imagery, from the camera it starts
    // at — drawn by the page's own map (tools/qa/globe-poster.js). It is on screen with
    // the page, while the library and the tiles are still coming, and the live map takes
    // its place once it has drawn the very same picture. `zoom` is the zoom it was drawn
    // at and `side` its size in css px there: on this screen it is scaled by
    // 2^(this zoom − its zoom), centred where the map's camera centres the globe.
    const POSTERS = {
      s: { src: '/img/globe-poster-s-c5e85073.webp', zoom: 0, side: 187.083 },
      l: { src: '/img/globe-poster-l-525f783d.webp', zoom: 1.45, side: 474.375 },
    };

    function loadScript(src) {
      return new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src));
        document.head.appendChild(s);
      });
    }
    function loadCss(href) {
      if (document.querySelector(`link[rel="stylesheet"][href^="${href}"]`)) return;
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = stamped(href);
      document.head.appendChild(l);
    }
    // plan.html preloads the library under the deploy's stamp (?v=…, lib/asset-version):
    // asking for the very same URL takes the copy already downloading, and the stamp is
    // what lets the browser keep it for the next visit without revalidating a megabyte
    function stamped(path) {
      const l = document.querySelector(`link[rel="preload"][href^="${path}"]`);
      return l ? l.getAttribute('href') : path;
    }

    function style() {
      const dem = satProtocol ? DEM.replace('https://', 'tmdem://') : DEM;
      return {
        version: 8,
        projection: { type: 'globe' },
        sources: {
          // two copies of the same tiles: MapLibre wants relief and terrain on separate sources
          dem: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 12, encoding: 'terrarium' },
          demt: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 12, encoding: 'terrarium' },
          route: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
          plane: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
        },
        layers: [
          { id: 'ocean', type: 'background', paint: { 'background-color': '#0a2a3a' } },
          // the base that never needs a key: height and depth as colour, the product's
          // own palette — deep teal seas, green lowlands, sand, paper-white peaks
          { id: 'relief', type: 'color-relief', source: 'dem', paint: {
            'color-relief-color': ['interpolate', ['linear'], ['elevation'],
              -7000, '#061a26', -3000, '#0a2c3e', -200, '#114a62', -1, '#1d6a7c',
              0, '#2d6b55', 200, '#3f7c57', 700, '#7d8a55', 1500, '#a8906a', 2600, '#c8b394', 4200, '#f5efe3'],
          } },
          { id: 'shade', type: 'hillshade', source: 'dem', paint: {
            'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#03121a', 'hillshade-highlight-color': '#fff3da', 'hillshade-accent-color': '#0c0e1c',
          } },
          { id: 'route-glow', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#ff964a', 'line-width': 12, 'line-opacity': 0.28, 'line-blur': 7 } },
          { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': '#ffcf8f', 'line-width': 2.6, 'line-dasharray': [2, 1.6] } },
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

    // the stage's own box — as tall as the screen with Safari's toolbars folded away
    // (100lvh, plan-magic.css), so it holds one size while they fold and unfold on scroll
    const stageW = () => (el && el.clientWidth) || window.innerWidth;
    const stageH = () => (el && el.clientHeight) || window.innerHeight;

    // the map sits behind the panels, so the camera frames what is left visible
    function padding() {
      const w = stageW();
      const h = stageH();
      if (wide()) {
        const panel = Math.min(560, w * 0.4);
        const card = Math.min(400, w * 0.28);
        return { top: 110, bottom: 70, right: panel + 40, left: card + 50 };
      }
      // a phone: the window the page leaves open between the title and the preview card
      // (the card's top margin is that window, plan-magic.css) — the globe and its route
      // live inside it and nothing of the page sits on top of them
      const win = phoneWindow();
      if (win) return { top: win.top, bottom: Math.max(0, h - win.bottom), left: 16, right: 16 };
      return { top: 90, bottom: Math.round(h * 0.6), left: 24, right: 24 };
    }
    function phoneWindow() {
      const card = document.querySelector('.mg-preview');
      if (!card) return null;
      const gap = parseFloat(getComputedStyle(card).marginTop) || 0;
      const bottom = card.getBoundingClientRect().top + window.scrollY - 6;
      const top = bottom - gap + 10;
      if (bottom - top < 120) return null;
      // the vignette darkens the page below the window, never the globe inside it
      el?.parentElement?.style.setProperty('--mg-win', `${Math.round(bottom)}px`);
      return { top: Math.round(top), bottom: Math.round(bottom) };
    }
    // a wide screen has room to spare; on a phone the whole globe fits its window, so the
    // route is never cut by the title or the card (the globe is drawn at the Mercator
    // scale of its centre's latitude, hence the cos)
    function baseZoom() {
      if (wide()) return 1.45;
      const p = padding();
      const free = Math.min(stageW() - p.left - p.right, stageH() - p.top - p.bottom);
      const lat = map ? map.getCenter().lat : HOME.lat - 4;
      return Math.max(0, Math.log2((free * 0.94 * Math.PI * Math.cos(lat * Math.PI / 180)) / 512));
    }

    // the poster, where the live map will draw the globe on this screen
    function placePoster() {
      const meta = wide() ? POSTERS.l : POSTERS.s;
      if (!meta.side || revealed || failed) return;
      const p = padding();
      const side = meta.side * 2 ** (baseZoom() - meta.zoom);
      const cx = (p.left + stageW() - p.right) / 2;
      const cy = (p.top + stageH() - p.bottom) / 2;
      if (!poster) {
        poster = new Image();
        poster.className = 'mg-poster';
        poster.alt = '';
        poster.decoding = 'async';
        poster.fetchPriority = 'high';
        poster.src = meta.src;
        el.before(poster);
        const show = () => { if (!revealed && poster) poster.classList.add('is-in'); };
        (poster.decode ? poster.decode() : Promise.reject()).then(show, () => { if (poster) poster.onload = show; });
      }
      Object.assign(poster.style, { width: `${side}px`, height: `${side}px`, left: `${cx - side / 2}px`, top: `${cy - side / 2}px` });
    }

    // The imagery's tiles go through a store of our own (the 'tmsat' protocol), so the
    // tiles of where the camera is GOING can be sent for the moment a place is picked,
    // while the camera is still on its way, and are drawn from memory when it arrives:
    // the sharp picture then comes in as one soft step instead of tile by tile after the
    // camera stops (Ofir, Dec 15: "ברגע שבוחרים יעד השכבה באיכות נטענת לאט ואז יש כזה גליץ
    // מעבר שכבה"). A tile the camera only passes over is cancelled when the map lets it
    // go, unless it was sent for on purpose; one being fetched is never fetched twice.
    const SAT_MAX = 18;
    const satStore = new Map(); // 'z/y/x' → { p, ctl, waiting, keep }
    let satProtocol = false;
    function satUrl(z, y, x) { return ESRI.replace('{z}', z).replace('{y}', y).replace('{x}', x); }
    function satGet(k, keep) {
      let t = satStore.get(k);
      if (t) { satStore.delete(k); satStore.set(k, t); if (keep) t.keep = true; return t; } // newest last
      const [z, y, x] = k.split('/');
      const ctl = new AbortController();
      t = { ctl, waiting: 0, keep: !!keep };
      t.p = fetch(satUrl(z, y, x), { mode: 'cors', credentials: 'omit', signal: ctl.signal, priority: keep ? 'high' : 'auto' })
        .then((r) => { if (!r.ok) throw new Error('imagery ' + r.status); return r.arrayBuffer(); });
      t.p.catch(() => { if (satStore.get(k) === t) satStore.delete(k); });
      satStore.set(k, t);
      // ~20 KB a tile: the last few hundred stay, the oldest go first
      if (satStore.size > 360) for (const [key, old] of satStore) { if (satStore.size <= 300) break; if (!old.waiting) satStore.delete(key); }
      return t;
    }
    function useSatProtocol() {
      if (satProtocol || !maplibregl.addProtocol) return satProtocol;
      // The map lets 16 tile pictures be on their way at once, and only 8 while the camera
      // moves — the relief's and the imagery's in one line, the relief's first — and the
      // line moves on only when one of them arrives: at a picked place the imagery's tiles,
      // already here, waited one to two seconds after the camera stopped behind relief
      // tiles still on a slow network (tools/qa/globe-pick.js). Ours come from memory, so
      // the line is made long enough that they never wait behind the network's.
      try {
        maplibregl.setMaxParallelImageRequests?.(32);
        if (maplibregl.config && 'MAX_PARALLEL_IMAGE_REQUESTS_PER_FRAME' in maplibregl.config) maplibregl.config.MAX_PARALLEL_IMAGE_REQUESTS_PER_FRAME = 32;
      } catch { /* the default line */ }
      try {
        maplibregl.addProtocol('tmsat', (params, abort) => {
          const k = params.url.replace('tmsat://', '');
          if (!revealed && firstTiles.length < 48 && !firstTiles.includes(k)) firstTiles.push(k);
          const t = satGet(k, false);
          t.waiting++;
          abort?.signal?.addEventListener('abort', () => {
            t.waiting--;
            if (!t.waiting && !t.keep) { t.ctl.abort(); if (satStore.get(k) === t) satStore.delete(k); }
          }, { once: true });
          return t.p.then((data) => { t.waiting = Math.max(0, t.waiting - 1); return { data: data.slice(0) }; });
        });
        // The relief waits for the globe to be up. The globe is shown with its imagery
        // (the finished globe, the one the poster is a picture of), and the relief under it
        // is a megabyte of tiles that barely shows through: on a slow network it took the
        // imagery's bandwidth and kept the finished globe waiting. Opened at reveal, or
        // when the imagery isn't coming.
        maplibregl.addProtocol('tmdem', (params, abort) => demOpen
          .then(() => fetch(params.url.replace('tmdem://', 'https://'), { mode: 'cors', credentials: 'omit', signal: abort?.signal }))
          .then((r) => { if (!r.ok) throw new Error('relief ' + r.status); return r.arrayBuffer(); })
          .then((data) => ({ data })));
        satProtocol = true;
      } catch { /* the imagery and the relief come the usual way */ }
      return satProtocol;
    }
    // The imagery tiles this screen's globe opened with, kept on the device: the next
    // page that links here warms exactly these (js/common.js), so the next /plan finds its
    // finished globe in the cache.
    const firstTiles = [];
    function rememberTiles() {
      try { if (firstTiles.length) localStorage.setItem(`tm_globe_tiles_${wide() ? 'l' : 's'}`, firstTiles.join(',')); } catch { /* no storage */ }
    }
    let openDem = () => {};
    const demOpen = new Promise((r) => { openDem = r; });
    // the tiles the map will draw with the camera at `center`/`zoom`: the screen around
    // the centre at the tile level the map picks there, then the level above it, which
    // covers the far side of a tilted view. On the globe that level is a 256 tile's
    // zoom (+1) plus the Mercator stretch of the centre's latitude — Rome at 5.4 is
    // drawn from level 7, not 6 (seen in tools/qa/globe-pick.js). On a phone the camera's
    // centre sits in the window near the top, so most of what shows is below it.
    function prefetchSat(center, zoom, tilted = false) {
      if (!satProtocol) return;
      const r = Math.PI / 180;
      const lat = Math.max(-85, Math.min(85, center[1]));
      const tz = Math.max(0, Math.min(SAT_MAX, Math.round(zoom + 1 + Math.log2(1 / Math.cos(lat * r)))));
      const at = (z) => {
        const n = 2 ** z;
        return [((center[0] + 180) / 360) * n, ((1 - Math.log(Math.tan(lat * r) + 1 / Math.cos(lat * r)) / Math.PI) / 2) * n];
      };
      const keys = [];
      const below = wide() ? 0 : 1;
      const ring = (z, rx, ry) => {
        const n = 2 ** z;
        const [fx, fy] = at(z);
        const cx = Math.floor(fx); const cy = Math.floor(fy);
        const list = [];
        for (let dy = -ry + below; dy <= ry + below; dy++) for (let dx = -rx; dx <= rx; dx++) {
          const y = cy + dy;
          if (y < 0 || y >= n) continue;
          const x = (((cx + dx) % n) + n) % n;
          list.push([Math.hypot(cx + dx + 0.5 - fx, (y + 0.5 - fy) * 1.3), `${z}/${y}/${x}`]);
        }
        list.sort((a, b) => a[0] - b[0]).forEach(([, k]) => { if (!keys.includes(k)) keys.push(k); });
      };
      ring(tz, 2, 2);
      if (tz > 0) ring(tz - 1, 1, 1);
      if (tilted && tz > 1) ring(tz - 2, 1, 1); // the horizon of a tilted camera
      keys.forEach((k) => satGet(k, true));
    }

    // The imagery is part of the globe from its first frame: the map is shown only once
    // the imagery in view is drawn (or isn't coming), so the first globe anyone sees is the
    // finished one — not the relief with the imagery fading in over it a moment later,
    // which read as one globe turning into another (Ofir, Dec 15: "המורפיזם הזה ... בין שני
    // הגלובוסים הראשון המעפן והשני הטוב"). A sharper tile takes over from the blurrier one
    // under it in a soft fade, not a cut.
    function addImagery() {
      if (!map || map.getSource('sat')) return;
      const tiles = useSatProtocol() ? ['tmsat://{z}/{y}/{x}'] : [ESRI];
      map.addSource('sat', { type: 'raster', tiles, tileSize: 256, maxzoom: SAT_MAX });
      map.addLayer({ id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-opacity': SAT_OPACITY, 'raster-opacity-transition': { duration: 0, delay: 0 }, 'raster-saturation': 0.1, 'raster-fade-duration': 450 } }, 'route-glow');
    }
    const SAT_OPACITY = 0.94;

    // a phone's window moves when something lands above it (the saved-draft banner, the
    // fonts arriving): before the globe is up that is a jump, nobody sees it; after, a glide
    function reframe(instant) {
      if (!map) { placePoster(); return; }
      map.setPadding(padding());
      if (!revealed) { map.jumpTo({ zoom: baseZoom() }); placePoster(); return; }
      apply(true, instant);
    }

    // the screen changing under the globe, watched from the first moment the poster is up
    function watchLayout() {
      // A phone fires resize whenever its toolbar folds away or back as the page scrolls:
      // that is not a new screen (the stage doesn't change size with it), so only a new
      // width — a turned phone — re-frames, at once. A desktop window re-frames on any change.
      let lastW = window.innerWidth;
      let lastH = window.innerHeight;
      let rt = 0;
      window.addEventListener('resize', () => {
        if (window.innerWidth === lastW && (!wide() || window.innerHeight === lastH)) return;
        lastW = window.innerWidth; lastH = window.innerHeight;
        clearTimeout(rt);
        rt = setTimeout(() => reframe(true), 150);
      });
      if (!wide() && 'ResizeObserver' in window) {
        let lastTop = padding().top;
        const shell = document.querySelector('.wizard-shell');
        let ot = 0;
        // a fold in the chat moves the window over several frames: one glide once it has
        // landed, not a new one (from wherever the camera is) at each step of the way
        if (shell) new ResizeObserver(() => {
          if (wide()) return;
          clearTimeout(ot);
          ot = setTimeout(() => {
            const p = padding();
            if (Math.abs(p.top - lastTop) < (revealed ? 8 : 1)) return;
            lastTop = p.top;
            reframe(false);
          }, revealed ? 220 : 0);
        }).observe(shell);
      }
      // the globe holds still under a scrolling finger, and turns on once it lets go
      window.addEventListener('scroll', () => { scrollingUntil = performance.now() + 220; }, { passive: true });
    }

    async function init(container) {
      el = container;
      placePoster();
      watchLayout();
      try {
        loadCss('/vendor/maplibre/maplibre-gl.css');
        if (typeof maplibregl === 'undefined') await loadScript(stamped('/vendor/maplibre/maplibre-gl.js'));
        useSatProtocol();
        map = new maplibregl.Map({
          container: el,
          style: style(),
          center: [HOME.lon - 8, HOME.lat - 4],
          zoom: baseZoom(),
          interactive: false,
          attributionControl: false,
          fadeDuration: 0,
          maxPitch: 72,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        });
      } catch (e) {
        console.warn('plan-magic: no globe here (' + e.message + ') — the photo sky stands in');
        return flat();
      }
      map.setPadding(padding());
      // the globe's imagery at its first camera, sent for before the style is even in
      if (satProtocol) prefetchSat(map.getCenter().toArray(), map.getZoom());
      // The globe is shown once its imagery is drawn — the finished globe. Over the poster
      // (a picture of that same globe) it takes the poster's place at once; the poster then
      // fades out from under it. Only then does the globe start to turn, fly to a saved
      // draft's stops, or send for the relief.
      const reveal = () => {
        if (revealed || failed) return;
        revealed = true;
        openDem();
        rememberTiles();
        const over = poster && poster.classList.contains('is-in');
        el.classList.add('is-ready');
        if (over) el.classList.add('is-instant');
        if (poster) {
          const p = poster;
          poster = null;
          setTimeout(() => { p.classList.add('is-gone'); setTimeout(() => p.remove(), 700); }, over ? 120 : 650);
        }
        lastCamKey = '';
        apply();
        document.dispatchEvent(new Event('plan:globe-ready'));
      };
      // the imagery isn't coming (Esri down, blocked): the relief is the globe then, and it
      // is shown once drawn, the imagery fading in over it if it turns up after all
      let reliefOnly = false;
      const onRelief = () => {
        if (revealed || reliefOnly) return;
        reliefOnly = true;
        if (map.getLayer('sat')) {
          map.setPaintProperty('sat', 'raster-opacity-transition', { duration: 1400, delay: 0 });
          map.setPaintProperty('sat', 'raster-opacity', 0);
        }
        openDem();
      };
      map.on('sourcedata', (e) => {
        if (e.sourceId === 'sat' && e.tile && !satSeen && map.getLayer('sat')) {
          satSeen = true;
          if (reliefOnly) map.setPaintProperty('sat', 'raster-opacity', SAT_OPACITY);
        }
        // only on a tile's arrival: a source with no tile asked for yet also counts as loaded
        if (revealed || !ready || !e.tile) return;
        const done = reliefOnly ? e.sourceId === 'dem' && map.isSourceLoaded('dem') : e.sourceId === 'sat' && map.isSourceLoaded('sat');
        if (done) { map.once('render', reveal); map.triggerRepaint(); }
      });
      map.on('error', (e) => {
        if (e && e.sourceId === 'sat' && !satSeen && ++satErrors === 4) {
          console.warn('plan-magic: Esri imagery is not answering — the globe stays on its relief base');
          onRelief();
        }
      });
      // the camera can move as soon as the style is in; the globe is shown once its first
      // tiles are drawn ('load' waits for every tile)
      map.once('style.load', () => { ready = true; addImagery(); apply(); });
      map.once('idle', reveal);
      map.once('load', reveal);
      // imagery that is slow to come: with the poster up (the finished globe already on
      // screen) it is waited for a good while; with nothing up, the relief stands in sooner
      map.once('style.load', () => setTimeout(onRelief, poster ? 6000 : 3000));
      map.once('style.load', () => setTimeout(reveal, poster ? 12000 : 6000));
      // a globe whose style never loads (a GPU that says yes and draws nothing) is a
      // black hole behind the wizard — give it a while, then fall back
      setTimeout(() => { if (!ready) { console.warn('plan-magic: globe did not load in time'); flat(); } }, 15000);
      raf = requestAnimationFrame(frame);
    }

    function flat() {
      failed = true;
      if (poster) { poster.remove(); poster = null; }
      if (map) { try { map.remove(); } catch { /* already gone */ } map = null; }
      cancelAnimationFrame(raf);
      document.querySelector('.mg-stage')?.classList.add('is-flat');
      document.dispatchEvent(new Event('plan:globe-ready')); // the photo sky is the intro then
    }

    // ---- the route: home → each stop, as great circles
    function gc(a, b, n = 64) {
      const r = Math.PI / 180;
      const [lo1, la1, lo2, la2] = [a[0] * r, a[1] * r, b[0] * r, b[1] * r];
      const d = 2 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
      if (d < 1e-6) return [a, b];
      const out = [];
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const A = Math.sin((1 - f) * d) / Math.sin(d);
        const B = Math.sin(f * d) / Math.sin(d);
        const x = A * Math.cos(la1) * Math.cos(lo1) + B * Math.cos(la2) * Math.cos(lo2);
        const y = A * Math.cos(la1) * Math.sin(lo1) + B * Math.cos(la2) * Math.sin(lo2);
        const z = A * Math.sin(la1) + B * Math.sin(la2);
        out.push([Math.atan2(y, x) / r, Math.atan2(z, Math.sqrt(x * x + y * y)) / r]);
      }
      return out;
    }
    function buildRoute(stops) {
      const pts = [[HOME.lon, HOME.lat], ...stops.map((d) => [d.lon, d.lat])];
      const line = [];
      for (let i = 1; i < pts.length; i++) {
        const seg = gc(pts[i - 1], pts[i]);
        line.push(...(i === 1 ? seg : seg.slice(1)));
      }
      return line;
    }
    function cut(line, t) {
      if (line.length < 2) return line;
      const n = Math.max(2, Math.round((line.length - 1) * t) + 1);
      return line.slice(0, n);
    }
    function drawRoute() {
      if (!ready) return;
      const shown = cut(route, routeT);
      map.getSource('route').setData({ type: 'FeatureCollection', features: shown.length > 1 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: shown } }] : [] });
      let head = null;
      if (route.length > 1) {
        if (routeT < 1) head = shown[shown.length - 1];
        else head = route[Math.min(route.length - 1, Math.floor(cruise * (route.length - 1)))];
      }
      map.getSource('plane').setData({ type: 'FeatureCollection', features: head ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: head } }] : [] });
    }

    // ---- pins: the traveller's stops, flag and name, pulsing
    function syncPins(stops) {
      if (!ready) return;
      const keep = new Set();
      stops.forEach((d, i) => {
        const key = `${d.name}|${d.country || ''}`;
        keep.add(key);
        let m = pins.get(key);
        if (!m) {
          const e = document.createElement('div');
          e.className = 'mg-pin';
          e.innerHTML = `<span class="mg-pin-ring"></span><span class="mg-pin-dot"></span>
            <span class="mg-pin-label">${d.cc ? COUNTRIES.flagHtml(d.cc) : ''}<b>${esc(d.name)}</b></span>`;
          m = new maplibregl.Marker({ element: e, anchor: 'center', opacityWhenCovered: '0' }).setLngLat([d.lon, d.lat]).addTo(map);
          pins.set(key, m);
        }
        // a stop's place can come late or change (its coordinates are filled in after the pick)
        const at = m.getLngLat();
        if (at.lng !== d.lon || at.lat !== d.lat) m.setLngLat([d.lon, d.lat]);
        m.getElement().style.setProperty('--c', COLORS[i % COLORS.length]);
      });
      if (!pins.has('home')) {
        const e = document.createElement('div');
        e.className = 'mg-pin mg-pin-home';
        e.innerHTML = '<span class="mg-pin-dot"></span><span class="mg-pin-label"><b>יוצאים מכאן</b></span>';
        pins.set('home', new maplibregl.Marker({ element: e, anchor: 'center', opacityWhenCovered: '0' }).setLngLat([HOME.lon, HOME.lat]).addTo(map));
      }
      pins.forEach((m, key) => {
        if (key === 'home') { m.getElement().hidden = !stops.length; return; }
        if (!keep.has(key)) { m.remove(); pins.delete(key); }
      });
    }

    // ---- the camera, per step
    let lastCamKey = '';
    function apply(force = false, instant = false) {
      if (!ready || failed || !st) return;
      // until the live globe is up it stays where the poster shows it; reveal() calls back
      if (!revealed) return;
      const stops = located(st);
      const key = stops.map((d) => `${d.lon.toFixed(2)},${d.lat.toFixed(2)}`).join(';');
      if (key !== routeKey) {
        const grew = stops.length > (routeKey ? routeKey.split(';').length : 0);
        route = stops.length ? buildRoute(stops) : [];
        routeKey = key;
        // a place just picked: the chat moves on to the next question and the camera
        // comes down over it (orbit, below) — its imagery is sent for now, the same moment
        if (grew) prefetchSat([stops[stops.length - 1].lon, stops[stops.length - 1].lat], ORBIT_ZOOM(), true);
        routeT = grew && !REDUCED ? 0 : 1;
        cruise = 0;
      }
      syncPins(stops);
      drawRoute();
      if (mode === 'dive') return;
      const camKey = `${st.step}|${key}|${force ? Date.now() : ''}`;
      if (camKey === lastCamKey) return;
      lastCamKey = camKey;
      // a re-frame while the camera is still on its way keeps the way's pace instead of
      // cutting it short
      const left = moveEndsAt - performance.now();
      const dur = REDUCED || instant ? 0 : force ? (map.isMoving() && left > 900 ? left : 900) : 2600;
      if (!stops.length) {
        mode = 'spin';
        map.easeTo({ zoom: baseZoom(), pitch: 0, bearing: 0, duration: dur });
        return;
      }
      if (st.step >= 3) {
        const d = stops[stops.length - 1];
        mode = 'orbit';
        const zoom = ORBIT_ZOOM();
        const odur = REDUCED || instant ? 0 : force ? (map.isMoving() && left > 900 ? left : 900) : 3400;
        prefetchSat([d.lon, d.lat], zoom, true);
        // a glide straight down, as for the frame below: no pulling back on the way
        map.easeTo({ center: [d.lon, d.lat], zoom, pitch: 58, bearing: -25, duration: odur, essential: true, easing: EASE });
        settleAfter(odur);
        setTerrain(true);
        return;
      }
      setTerrain(false);
      mode = 'frame';
      const cam = frameFor([{ lon: HOME.lon, lat: HOME.lat }, ...stops]);
      // its tiles are on their way before the camera is (prefetchSat)
      prefetchSat(cam.center, cam.zoom);
      // a glide, not a flight: flyTo pulls back mid-way and comes in again, so the
      // picture went sharp, blurry and sharp again on the way (Ofir, Dec 15: "גליץ מעבר
      // שכבה ומיד חזרה למטה"); the frame holds home and every stop, so the way is short
      map.easeTo({
        center: cam.center,
        zoom: cam.zoom, pitch: st.step === 2 ? 38 : 18, bearing: st.step === 2 ? -12 : 0,
        duration: dur, essential: true, easing: EASE,
      });
      settleAfter(dur);
    }

    // 'plan:globe-settled': the camera has arrived and the view is drawn in full (or two
    // and a half seconds have gone by waiting for it) — the chat waits for this before it
    // takes the page back down, so the finished view is seen (plan-chat.js tourGlobe)
    let moveEndsAt = 0;
    const EASE = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const ORBIT_ZOOM = () => (wide() ? 6.2 : 5.4);
    let settleSeq = 0;
    function settleAfter(dur) {
      const seq = ++settleSeq;
      moveEndsAt = performance.now() + dur;
      setTimeout(() => {
        if (seq !== settleSeq) return;
        const until = performance.now() + 2500;
        const look = () => {
          if (seq !== settleSeq) return;
          if (map.isMoving() && performance.now() < until) { setTimeout(look, 100); return; }
          // the imagery is the picture (the relief shows through it only faintly; the
          // route's line reloads all the time as the plane flies)
          let drawn = true;
          try { drawn = !map.getSource('sat') || map.isSourceLoaded('sat'); } catch { /* assume so */ }
          if (!drawn && performance.now() < until) { setTimeout(look, 100); return; }
          document.dispatchEvent(new Event('plan:globe-settled'));
        };
        look();
      }, dur);
    }

    // The camera that shows every point on the globe, worked out on the sphere:
    // cameraForBounds thinks in flat Mercator and, on the globe, lands far too close —
    // the first and last stops end up under the panels. The centre is the mean of the
    // points as unit vectors; the zoom is the one at which the widest chord between it
    // and a point fits the part of the screen the panels leave free. (The globe is drawn
    // at the Mercator scale of its centre's latitude, hence the cos.)
    function frameFor(pts) {
      const r = Math.PI / 180;
      let x = 0; let y = 0; let z = 0;
      pts.forEach((p) => {
        x += Math.cos(p.lat * r) * Math.cos(p.lon * r);
        y += Math.cos(p.lat * r) * Math.sin(p.lon * r);
        z += Math.sin(p.lat * r);
      });
      const clon = Math.atan2(y, x) / r;
      const clat = Math.atan2(z, Math.sqrt(x * x + y * y)) / r;
      let spread = 0; // the widest angle from the centre to any point
      pts.forEach((p) => {
        const c = Math.sin(clat * r) * Math.sin(p.lat * r) + Math.cos(clat * r) * Math.cos(p.lat * r) * Math.cos((p.lon - clon) * r);
        spread = Math.max(spread, Math.acos(Math.min(1, Math.max(-1, c))));
      });
      const pad = padding();
      const free = Math.max(160, Math.min(stageW() - pad.left - pad.right, stageH() - pad.top - pad.bottom));
      const chord = 2 * Math.sin(Math.max(spread, 2 * r)) * 1.12; // a little more, for breathing room and the labels
      const zoom = Math.log2((free * 2 * Math.PI * Math.cos(clat * r)) / (512 * chord));
      return { center: [clon, clat], zoom: Math.max(wide() ? 1.3 : baseZoom(), Math.min(zoom, 6)) };
    }

    // real relief under a tilted camera is the most expensive frame here — on a desktop
    // only; a phone keeps the flat relief and its battery
    let terrainOn = false;
    function setTerrain(on) {
      if (!FINE) return;
      if (!ready || on === terrainOn) return;
      terrainOn = on;
      try { map.setTerrain(on ? { source: 'demt', exaggeration: 1.6 } : null); } catch { /* the relief is decoration */ }
    }

    // one loop for everything that moves on its own: the idle spin, the orbit, the
    // route drawing itself and the little plane that rides it afterwards
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      if (!ready || failed) return;
      const dt = Math.min(64, ts - (lastFrame || ts));
      lastFrame = ts;
      // the build screen is up (lib/build-boot.js): the globe stops turning, so the frame
      // that paints that screen is not held up by a render of a globe nobody sees
      if (document.hidden || document.documentElement.classList.contains('tm-boot')) return;
      // nothing moves before the live globe is up (it is standing in for the poster), nor
      // while the page scrolls: the scroll gets every frame, the globe picks up after
      if (!revealed || ts < scrollingUntil) return;
      if (routeT < 1) { routeT = Math.min(1, routeT + dt / 1700); drawRoute(); }
      else if (route.length > 1 && !REDUCED) { cruise = (cruise + dt / 9000) % 1; drawRoute(); }
      if (REDUCED || map.isMoving()) return;
      if (mode === 'spin') {
        const c = map.getCenter();
        map.jumpTo({ center: [c.lng + dt * 0.004, c.lat] });
      } else if (mode === 'orbit' || mode === 'dive') {
        map.jumpTo({ bearing: map.getBearing() - dt * (mode === 'dive' ? 0.012 : 0.004) });
      }
    }

    // the take-off: down into the first stop, steep, over the relief
    function dive() {
      if (!ready || failed || !st) return;
      const stops = located(st);
      const d = stops[0];
      if (!d) return;
      mode = 'dive';
      setTerrain(true);
      map.flyTo({ center: [d.lon, d.lat], zoom: 9.5, pitch: 68, bearing: map.getBearing() - 40, duration: REDUCED ? 0 : 4200, essential: true, curve: 1.6 });
    }
    function undive() { mode = 'frame'; lastCamKey = ''; apply(); }

    return { init, apply, dive, undive, get ok() { return ready && !failed; } };
  })();

  // ================================================================ the page around the wizard

  const PLANE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5Z"/></svg>';

  function buildStage() {
    const stage = document.createElement('div');
    stage.className = 'mg-stage';
    stage.setAttribute('aria-hidden', 'true');
    stage.innerHTML = `
      <div class="mg-sky"><i></i><i></i><i></i></div>
      <div class="mg-flatphoto"></div>
      <div class="mg-globe"></div>
      <div class="mg-vignette"></div>
`;
    document.body.prepend(stage);
    return stage;
  }

  // the old three boxes become a flight path: the plane sits on the step you are on,
  // and the last stop is the take-off itself
  function buildProgress() {
    const old = document.querySelector('.wizard-progress');
    const p = document.createElement('nav');
    p.className = 'mg-progress';
    p.setAttribute('aria-label', 'שלבי התכנון');
    const stops = [['1', 'לאן'], ['2', 'מתי'], ['3', 'איך'], ['✨', 'המראה']];
    p.innerHTML = `
      <div class="mg-pp-line"><span class="mg-pp-fill"></span></div>
      <span class="mg-pp-plane">${PLANE_SVG}</span>
      ${stops.map(([n, l], i) => `<button type="button" class="mg-pp-stop" data-step="${i + 1}" style="--i:${i}" ${i === 3 ? 'disabled' : ''}>
        <span class="mg-pp-n">${n}</span><span class="mg-pp-l">${l}</span></button>`).join('')}`;
    old.after(p);
    // back to any step already passed — forward is the panel's own button, which checks
    p.addEventListener('click', (e) => {
      const b = e.target.closest('.mg-pp-stop');
      if (!b || !st || +b.dataset.step >= st.step) return;
      PlanWizard.goStep(+b.dataset.step);
    });
    return p;
  }

  function buildPreview() {
    const a = document.createElement('aside');
    a.className = 'mg-preview is-empty';
    a.setAttribute('aria-label', 'תצוגה מקדימה של הטיול');
    a.innerHTML = `
      <div class="mg-card">
        <div class="mg-cover">
          <div class="mg-cover-imgs"></div>
          <div class="mg-cover-shade"></div>
          <span class="mg-badge"><i></i>הטיול שלכם נבנה</span>
          <span class="mg-flags"></span>
        </div>
        <div class="mg-head">
          <h2 class="mg-title"><span class="mg-ghost">הטיול הבא שלכם</span></h2>
          <div class="mg-meta"></div>
        </div>
        <div class="mg-body">
          <section class="mg-sec mg-sec-route">
            <h3 class="mg-sec-h">המסלול</h3>
            <div class="mg-route"></div>
          </section>
          <section class="mg-sec mg-sec-days">
            <h3 class="mg-sec-h">יום אחרי יום <span class="mg-sec-aside"></span></h3>
            <div class="mg-days"></div>
            <div class="mg-legend"></div>
          </section>
          <section class="mg-sec mg-sec-vibe">
            <h3 class="mg-sec-h">האווירה</h3>
            <div class="mg-vibes"></div>
            <p class="mg-note" hidden></p>
          </section>
        </div>
      </div>`;
    document.querySelector('.mg-progress').before(a);
    // a postcard you can tip in your hand — a pointer only; a phone scrolls past it
    if (FINE && !REDUCED) {
      const card = a.querySelector('.mg-card');
      a.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', `${(-x * 9).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(y * 7).toFixed(2)}deg`);
        card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
      });
      a.addEventListener('pointerleave', () => { card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); });
    }
    return a;
  }

  // step 1 gets a rail of postcards to pick from instead of only a blank box — the
  // popular strip's own list (js/popular.js), so each card is a destination the
  // wizard already knows how to plan
  function buildInspiration() {
    if (typeof POPULAR === 'undefined') return;
    const panel = document.getElementById('panel-1');
    const box = document.createElement('div');
    box.className = 'mg-inspo';
    const cards = [
      ...POPULAR.combos.map((c) => ({ kind: 'combo', id: c.id, name: c.title, sub: `${c.dests.length} מדינות`, ccs: c.dests.map((d) => d.cc), img: c.img })),
      ...POPULAR.singles.map((d) => ({ kind: 'single', name: d.name, sub: d.country || 'כל המדינה', ccs: [d.cc], img: d.img, d })),
    ];
    box.innerHTML = `
      <div class="mg-inspo-head"><span>או שתנו לתמונה לבחור</span></div>
      <div class="mg-inspo-rail" role="list">
        ${cards.map((c, i) => `
          <button type="button" class="mg-postcard" role="listitem" data-i="${i}" style="--i:${i}">
            <img src="${esc(c.img.replace('w=360&h=240', 'w=420&h=300'))}" alt="" loading="lazy" decoding="async">
            <span class="mg-pc-shade"></span>
            <span class="mg-pc-flags">${c.ccs.map((cc) => COUNTRIES.flagHtml(cc)).join('')}</span>
            <span class="mg-pc-name">${esc(c.name)}</span>
            <span class="mg-pc-sub">${esc(c.sub)}</span>
            <span class="mg-pc-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg></span>
          </button>`).join('')}
      </div>`;
    panel.querySelector('.form-error').before(box);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.mg-postcard');
      if (!b) return;
      const c = cards[+b.dataset.i];
      const dests = c.kind === 'combo' ? POPULAR.chips(POPULAR.combo(c.id).dests) : [{ name: c.d.name, country: c.d.country || c.d.name, lat: null, lon: null, cc: c.d.cc }];
      const picked = st ? st.destinations : [];
      const has = (d) => picked.some((p) => p.name === d.name);
      if (dests.every(has)) {
        // a second tap takes it back off — the card is a toggle, like a chip
        dests.forEach((d) => {
          const i = (PlanWizard.snapshot().destinations || []).findIndex((p) => p.name === d.name);
          if (i >= 0) PlanWizard.remove(i);
        });
        return;
      }
      dests.filter((d) => !has(d)).forEach((d) => PlanWizard.add({ ...d }));
      burstFrom(b, { n: 16 });
    });
  }

  // the interest chips keep their text (plan.js reads it back from a draft) and gain
  // a face: the emoji large, the label under it
  function dressInterests() {
    document.querySelectorAll('#interest-row .interest-chip').forEach((b, i) => {
      const t = b.textContent;
      const sp = t.indexOf(' ');
      const emo = t.slice(0, sp);
      const label = t.slice(sp + 1);
      emojiOf[label] = emo;
      b.innerHTML = `<span class="mg-ie" aria-hidden="true">${emo}</span> <span class="mg-il">${esc(label)}</span>`;
      b.style.setProperty('--i', i);
      b.addEventListener('click', () => { if (b.classList.contains('selected')) burstFrom(b.querySelector('.mg-ie'), { emoji: emo, n: 7, spread: 70 }); });
    });
  }

  function dressCopy() {
    // the chat (plan-chat.js, class set in plan.html's head) owns the heading and the
    // line under it; rewriting them here only flashed a second title before Tzafi's
    const chatOwns = document.documentElement.classList.contains('pc-on');
    const h1 = chatOwns ? null : document.querySelector('.wizard-shell > h1');
    const wave = '';
    if (h1) h1.innerHTML = (window.TM_LANG === 'en' ? 'Plan a <span class="mg-shine">new trip</span>'
      : 'בונים <span class="mg-shine">טיול חדש</span>') + wave;
    const sub = chatOwns ? null : document.querySelector('.wizard-shell > .page-sub');
    if (sub) sub.textContent = 'שלוש שאלות, וצופים בטיול שלכם נבנה מול העיניים.';
    const cta = document.getElementById('ai-full');
    if (cta) { cta.classList.add('mg-cta'); cta.insertAdjacentHTML('beforeend', '<span class="mg-cta-glint" aria-hidden="true"></span>'); }
  }

  // ================================================================ the live preview

  const P = {};
  function bindPreview(a) {
    P.card = a.querySelector('.mg-card');
    P.imgs = a.querySelector('.mg-cover-imgs');
    P.flags = a.querySelector('.mg-flags');
    P.title = a.querySelector('.mg-title');
    P.meta = a.querySelector('.mg-meta');
    P.route = a.querySelector('.mg-route');
    P.days = a.querySelector('.mg-days');
    P.legend = a.querySelector('.mg-legend');
    P.aside = a.querySelector('.mg-sec-aside');
    P.vibes = a.querySelector('.mg-vibes');
    P.note = a.querySelector('.mg-note');
    P.badge = a.querySelector('.mg-badge');
  }

  // ---- cover: the latest destination's photo; with several, they take turns
  let coverList = null;
  let coverIdx = 0;
  let coverTimer = 0;
  let coverShown = '';
  function showCover(url) {
    if (!url || url === coverShown) return;
    coverShown = url;
    const img = new Image();
    img.alt = '';
    img.decoding = 'async';
    img.className = 'mg-cover-img';
    img.src = url;
    const put = () => {
      P.imgs.appendChild(img);
      requestAnimationFrame(() => img.classList.add('in'));
      const old = [...P.imgs.children].slice(0, -1);
      setTimeout(() => old.forEach((o) => o.remove()), 1600);
      document.querySelector('.mg-flatphoto')?.style.setProperty('--img', `url("${url}")`);
    };
    if (img.complete) put(); else { img.onload = put; img.onerror = put; }
  }
  function setCovers(list) {
    const key = list.join('|');
    if (coverList && key === coverList.join('|')) return;
    const added = !!coverList && list.length > coverList.length;
    coverList = list;
    clearInterval(coverTimer);
    coverIdx = added ? list.length - 1 : 0; // a new pick is shown first
    showCover(list[coverIdx] || DEST_PHOTOS.img(DEST_PHOTOS.generic[0], 900));
    if (list.length > 1 && !REDUCED) {
      coverTimer = setInterval(() => { coverIdx = (coverIdx + 1) % coverList.length; showCover(coverList[coverIdx]); }, 4200);
    }
  }

  // a title that types itself in, letter by letter — only when it changes
  let titleShown = null;
  function setTitle(text) {
    if (text === titleShown) return;
    titleShown = text;
    if (!text) { P.title.innerHTML = '<span class="mg-ghost">הטיול הבא שלכם</span>'; return; }
    // the English version translates whole strings; split into letters, each one alone
    // would be read as a word (ט → "T"), so the title is translated before it is split
    if (window.TM_LANG === 'en' && typeof TM_I18N !== 'undefined') text = TM_I18N.tr(text);
    P.title.innerHTML = [...text].map((ch, i) => (ch === ' ' ? ' ' : `<span class="mg-ch" style="--d:${Math.min(i, 40) * 22}ms">${esc(ch)}</span>`)).join('');
  }

  function fmtRange(s) {
    if (!s.start) return '';
    const a = parseIso(s.start);
    const b = s.end ? parseIso(s.end) : null;
    if (!b) return `${a.getDate()} ב${MONTHS[a.getMonth()]}`;
    if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ב${MONTHS[a.getMonth()]}`;
    return `${a.getDate()} ב${MONTHS[a.getMonth()]} – ${b.getDate()} ב${MONTHS[b.getMonth()]}`;
  }
  // the season a date range lands in, where the trip is — a one-word promise
  function season(s) {
    if (!s.start) return '';
    const m = parseIso(s.start).getMonth();
    const south = (located(s)[0] || {}).lat < -5;
    const n = [['❄️', 'חורף'], ['❄️', 'חורף'], ['🌸', 'אביב'], ['🌸', 'אביב'], ['🌸', 'אביב'], ['☀️', 'קיץ'], ['☀️', 'קיץ'], ['☀️', 'קיץ'], ['🍂', 'סתיו'], ['🍂', 'סתיו'], ['🍂', 'סתיו'], ['❄️', 'חורף']];
    return n[south ? (m + 6) % 12 : m].join(' ');
  }

  // who gets which day: a rough even split, in the order picked — the planning chat
  // decides the real one, and the legend says so
  function daySplit(days, n) {
    if (!n) return [];
    return Array.from({ length: days }, (_, i) => Math.min(n - 1, Math.floor((i * n) / days)));
  }

  function renderDays(s) {
    const n = s.destinations.length;
    const split = daySplit(s.days, Math.max(n, 1));
    const cells = P.days.children;
    const start = s.start ? parseIso(s.start) : null;
    // grow or shrink in place, so only the days that are new arrive with a bounce
    while (cells.length > s.days) cells[cells.length - 1].remove();
    const had = cells.length;
    for (let i = 0; i < s.days; i++) {
      let c = cells[i];
      if (!c) {
        c = document.createElement('span');
        c.className = 'mg-day';
        c.style.setProperty('--d', `${Math.min(i - had, 30) * 28}ms`);
        P.days.appendChild(c);
      }
      const di = split[i];
      c.style.setProperty('--c', n ? COLORS[di % COLORS.length] : 'rgba(255,255,255,.35)');
      let label = `<b>${i + 1}</b>`;
      if (start) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        label += `<small>${DOW[d.getDay()]}׳</small>`;
      }
      c.innerHTML = label;
      c.title = n ? `יום ${i + 1} · ${s.destinations[di].name}` : `יום ${i + 1}`;
    }
    P.days.classList.toggle('is-long', s.days > 21);
    P.days.classList.toggle('is-ghost', !n); // days with nowhere to be yet are outlines, not loading bars
    P.aside.textContent = s.start ? fmtRange(s) : 'תאריכים — כשתבחרו';
    if (n > 1) {
      const counts = s.destinations.map((_, i) => split.filter((x) => x === i).length);
      P.legend.innerHTML = s.destinations.map((d, i) => `<span><i style="--c:${COLORS[i % COLORS.length]}"></i>${esc(d.name)} · ~${counts[i]}</span>`).join('')
        + '<em>החלוקה הסופית נקבעת בתכנון</em>';
    } else P.legend.innerHTML = '';
  }

  function renderRoute(s) {
    if (!s.destinations.length) {
      P.route.innerHTML = `<span class="mg-stop mg-stop-home"><b>${esc(HOME.name)}</b></span><span class="mg-leg" style="--c:#ff964a"><i>${PLANE_SVG}</i></span><span class="mg-stop mg-stop-ghost"><b>?</b></span>`;
      return;
    }
    const legs = s.destinations.map((d, i) => `
      <span class="mg-leg" style="--c:${COLORS[i % COLORS.length]}"><i>${PLANE_SVG}</i></span>
      <span class="mg-stop" style="--c:${COLORS[i % COLORS.length]}">${d.cc ? COUNTRIES.flagHtml(d.cc) : '📍'}<b>${esc(d.name)}</b></span>`).join('');
    P.route.innerHTML = `<span class="mg-stop mg-stop-home"><b>${esc(HOME.name)}</b></span>${legs}`;
  }

  function renderVibes(s) {
    if (!s.interests.length) {
      P.vibes.innerHTML = s.step >= 3
        ? '<span class="mg-vibe-empty">בחרו מה מעניין אתכם, וזה יופיע כאן</span>'
        : '<span class="mg-vibe-empty">בשלב 3 תבחרו מה מעניין אתכם</span>';
    } else {
      const have = new Set([...P.vibes.querySelectorAll('.mg-vibe')].map((e) => e.dataset.k));
      P.vibes.innerHTML = s.interests.map((k) => `<span class="mg-vibe${have.has(k) ? '' : ' is-new'}" data-k="${esc(k)}">${emojiOf[k] || '✨'} ${esc(k)}</span>`).join('');
    }
    P.note.hidden = !s.notes;
    P.note.textContent = s.notes ? `״${s.notes}״` : '';
  }

  function render() {
    const s = st;
    if (!s) return;
    const p = prev;
    document.documentElement.dataset.mgStep = s.step;

    // cover + flags + title
    const ccs = [...new Set(s.destinations.map((d) => d.cc).filter(Boolean))];
    P.flags.innerHTML = ccs.map((cc) => COUNTRIES.flagHtml(cc)).join('');
    setCovers(s.destinations.map((d) => photoFor(d, 900)));
    // nothing chosen yet: on a phone the card would say nothing, over the globe's foot
    // (plan-magic.css); its place, and with it the globe's window, stay as they are
    P.title.closest('.mg-preview')?.classList.toggle('is-empty', !s.title && !s.destinations.length);
    setTitle(s.title || (s.destinations.length ? (DESTINATIONS.tripPhrase ? DESTINATIONS.tripPhrase(s.destinations[0].name) : s.destinations[0].name) : ''));
    const bits = [];
    if (s.step > 1 || s.days !== 4 || s.start) bits.push(`${s.days} ימים`);
    if (s.start) bits.push(fmtRange(s));
    const se = season(s);
    P.meta.innerHTML = bits.length
      ? `${bits.map(esc).join(' · ')}${se ? ` <span class="mg-season">${se}</span>` : ''}`
      : ''; // no line that explains the card (ux-rules R16): the globe and "לאן טסים?" say it

    renderRoute(s);
    renderDays(s);
    renderVibes(s);

    P.card.classList.toggle('has-dest', !!s.destinations.length);
    P.card.classList.toggle('has-dates', !!s.start);
    P.card.classList.toggle('has-vibe', !!s.interests.length);

    // a new destination: the card catches it
    if (p && s.destinations.length > p.destinations.length && !REDUCED) {
      P.card.classList.remove('is-catch');
      void P.card.offsetWidth;
      P.card.classList.add('is-catch');
      burstFrom(P.flags, { n: 12, spread: 70 });
    }

    // the postcards on step 1 show which are already in the trip
    const names = new Set(s.destinations.map((d) => d.name));
    document.querySelectorAll('.mg-postcard').forEach((b) => {
      const i = +b.dataset.i;
      const card = b; // eslint-friendly alias
      const nm = card.querySelector('.mg-pc-name').textContent;
      const combo = typeof POPULAR !== 'undefined' && i < POPULAR.combos.length ? POPULAR.combos[i] : null;
      const on = combo ? combo.dests.every((d) => names.has(d.name)) : names.has(nm);
      card.classList.toggle('is-on', on);
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    // step changes: the progress plane moves, the new panel swings in
    const prog = document.querySelector('.mg-progress');
    prog.style.setProperty('--at', s.step - 1);
    prog.querySelectorAll('.mg-pp-stop').forEach((b) => {
      const n = +b.dataset.step;
      b.classList.toggle('is-done', n < s.step);
      b.classList.toggle('is-here', n === s.step);
      if (n < 4) b.disabled = n >= s.step;
    });
    if (p && p.step !== s.step) {
      const panel = document.getElementById(`panel-${s.step}`);
      panel.classList.remove('mg-in-fwd', 'mg-in-back');
      void panel.offsetWidth;
      panel.classList.add(s.step > p.step ? 'mg-in-fwd' : 'mg-in-back');
    }

    Globe.apply();
  }

  // ================================================================ take-off

  function launch(snap, path) {
    st = snap;
    const t0 = performance.now();
    const MIN = REDUCED ? 500 : 3600;
    const first = snap.destinations[0] || { name: 'לאן שתבחרו' };
    const more = snap.destinations.length > 1 ? ` +${snap.destinations.length - 1}` : '';
    const who = (TRIPMAKER.user && TRIPMAKER.user.name) || 'מטיילים';
    const when = snap.start ? fmtRange(snap) : 'תאריך פתוח';
    const lines = path === 'manual'
      ? ['אורזים את מה שסיפרתם', 'מסמנים את היעדים על המפה', 'מכינים לכם דף טיול נקי']
      : ['אורזים את מה שסיפרתם', 'מסמנים את היעדים על המפה', 'צפי מתחיל לתכנן', 'פותחים את חדר התכנון'];
    const ov = document.createElement('div');
    ov.className = 'mg-launch';
    ov.setAttribute('role', 'status');
    ov.setAttribute('aria-live', 'polite');
    ov.innerHTML = `
      <div class="mg-launch-sky"></div>
      <div class="mg-pass-lift"><div class="mg-pass">
        <div class="mg-pass-top">
          <span class="mg-pass-brand" dir="ltr">TRIP<b>MAKER</b></span>
          <span class="mg-pass-kind">כרטיס עלייה למטוס</span>
        </div>
        <div class="mg-pass-route">
          <div class="mg-pass-pt"><small>מ</small><b dir="ltr">TLV</b><span>${esc(HOME.name)}</span></div>
          <div class="mg-pass-fly"><i></i>${PLANE_SVG}<i></i></div>
          <div class="mg-pass-pt"><small>אל</small><b>${first.cc ? COUNTRIES.flagHtml(first.cc) : '🌍'}</b><span>${esc(first.name)}${esc(more)}</span></div>
        </div>
        <div class="mg-pass-grid">
          <div><small>נוסעים</small><b>${esc(who)}</b></div>
          <div><small>מתי</small><b>${esc(when)}</b></div>
          <div><small>משך</small><b>${snap.days} ימים</b></div>
          <div><small>מתכנן</small><b>צפי</b></div>
        </div>
        <div class="mg-pass-tear"></div>
        <div class="mg-pass-foot">
          <span class="mg-pass-code" aria-hidden="true"></span>
          <span class="mg-pass-title">${esc(snap.title || DESTINATIONS.tripPhrase?.(first.name) || first.name)}</span>
        </div>
        <span class="mg-stamp" aria-hidden="true">מוכן<br>להמראה</span>
      </div></div>
      <ol class="mg-launch-lines">${lines.map((l, i) => `<li style="--i:${i}"><span class="mg-ll-dot"></span>${esc(l)}</li>`).join('')}</ol>
      <div class="mg-launch-flash"></div>`;
    document.body.appendChild(ov);
    document.documentElement.classList.add('mg-launching');
    requestAnimationFrame(() => ov.classList.add('is-on'));
    Globe.dive();
    const lis = [...ov.querySelectorAll('.mg-launch-lines li')];
    let k = 0;
    const tick = setInterval(() => {
      if (k < lis.length - 1) { lis[k].classList.add('is-done'); k++; lis[k].classList.add('is-now'); }
    }, REDUCED ? 150 : 850);
    lis[0].classList.add('is-now');
    return {
      async land() {
        const wait = MIN - (performance.now() - t0);
        if (wait > 0) await sleep(wait);
        clearInterval(tick);
        lis.forEach((li) => { li.classList.remove('is-now'); li.classList.add('is-done'); });
        ov.classList.add('is-landed');
        burstFrom(ov.querySelector('.mg-stamp'), { n: 22, spread: 160 });
        await sleep(REDUCED ? 200 : 1100);
        ov.classList.add('is-gone');
        await sleep(REDUCED ? 0 : 380);
      },
      abort() {
        clearInterval(tick);
        ov.classList.remove('is-on');
        document.documentElement.classList.remove('mg-launching');
        setTimeout(() => ov.remove(), 400);
        Globe.undive();
      },
    };
  }

  // ================================================================ switching it on

  function activate() {
    if (active) return;
    // no wizard to dress (plan.js failed): give the page back its plain layout
    if (typeof PlanWizard === 'undefined') { document.documentElement.classList.remove('magic-on'); return; }
    active = true;
    document.documentElement.classList.add('magic-on');
    const stage = buildStage();
    buildProgress();
    bindPreview(buildPreview());
    buildInspiration();
    dressInterests();
    dressCopy();
    document.addEventListener('plan:state', (e) => { prev = st; st = e.detail; render(); });
    st = PlanWizard.snapshot();
    render();
    // the CTA throws sparks on the way out
    document.getElementById('ai-full')?.addEventListener('pointerdown', (e) => burst(e.clientX, e.clientY, { n: 18, spread: 120 }));
    // destination chips in the search sparkle as they land
    const chips = document.getElementById('dest-chips');
    new MutationObserver((m) => {
      if (m.some((r) => r.addedNodes.length) && prev && st && st.destinations.length > prev.destinations.length) {
        burstFrom(chips.lastElementChild, { n: 10, spread: 60 });
      }
    }).observe(chips, { childList: true });
    // the globe's credits are a small "i" at the foot of the page, not a line over the view
    const foot = document.querySelector('.site-footer');
    if (foot) foot.insertAdjacentHTML('beforeend', '<span class="credit-i mg-credit-i" role="button" tabindex="0" aria-label="קרדיטים למפה ולתמונות" data-credit="Relief © Mapzen/AWS · Imagery © Esri · Photos Unsplash">i</span>');
    Globe.init(stage.querySelector('.mg-globe'));
  }

  // the switch that kept this to admins is gone; the old flag means nothing now
  try { localStorage.removeItem('tripmaker_magic_create'); } catch { /* no storage */ }
  activate();

  return { get active() { return active; }, launch };
})();
