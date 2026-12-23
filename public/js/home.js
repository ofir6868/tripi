// Homepage: search (destination autocomplete / 6-digit code), the popular strip, and the share card.
(() => {
  let mode = 'dest';
  const box = document.querySelector('.search-box');
  const input = document.getElementById('search-input');
  // a page cached from before the AI prompt button existed meets this script mid-deploy:
  // a stand-in keeps every line below working, where a null used to kill the whole file
  const promptSubmit = document.getElementById('prompt-submit') || document.createElement('button');
  const hint = document.getElementById('search-hint');
  const results = document.getElementById('search-results');
  const isPhrase = (q) => q.split(/\s+/).filter(Boolean).length >= 2;
  const isAiFallback = (q) => isPhrase(q) && !DESTINATIONS.searchWithCountry(q, 1).length;

  // the dropdown used to be an absolutely-positioned child of .search-box, glued to
  // the input via normal document flow. That put it inside the hero's isolated
  // stacking context (isolation: isolate for the ken-burns clip), which traps even
  // fixed-position descendants below the site header's z-index — so as the page
  // scrolled, the open dropdown scrolled up with the hero and vanished behind the
  // header instead of staying put. Reparenting to <body> escapes that stacking
  // context; position: fixed + tracking the input's rect on scroll/resize keeps it
  // glued to the input and visible above the header the whole time it's open.
  //
  // It sits 6px under the input as its own sheet, and its height is what is left of
  // the visible screen: on a phone the keyboard takes the bottom half, and
  // visualViewport is the only measure of the part above it.
  function positionResults() {
    const r = input.getBoundingClientRect();
    const vv = window.visualViewport;
    const top = r.bottom + 6;
    const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    results.style.top = `${top}px`;
    results.style.left = `${r.left}px`;
    results.style.width = `${r.width}px`;
    results.style.maxHeight = `${Math.max(150, Math.min(420, bottom - top - 10))}px`;
  }
  // a phone's keyboard pushes the input low on the screen: bring it up under the
  // header once, so the list has room above the keyboard
  function makeRoom() {
    const r = input.getBoundingClientRect();
    const vv = window.visualViewport;
    const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
    if (bottom - r.bottom < 260 && r.top > 90 && matchMedia('(max-width: 760px)').matches) {
      window.scrollBy({ top: r.top - 84, behavior: 'smooth' });
    }
  }
  function openResults() {
    if (results.parentElement !== document.body) document.body.appendChild(results);
    const wasOpen = results.classList.contains('open');
    positionResults();
    results.classList.add('open');
    if (!wasOpen) makeRoom();
    box.classList.add('dd-open');
    input.setAttribute('aria-expanded', 'true');
  }
  function closeResults() {
    results.classList.remove('open');
    box.classList.remove('dd-open');
    input.setAttribute('aria-expanded', 'false');
    activeIdx = -1;
  }
  window.addEventListener('scroll', () => {
    if (results.classList.contains('open')) positionResults();
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (results.classList.contains('open')) positionResults();
  });
  window.visualViewport?.addEventListener('resize', () => {
    if (results.classList.contains('open')) positionResults();
  });
  window.visualViewport?.addEventListener('scroll', () => {
    if (results.classList.contains('open')) positionResults();
  });

  // ---- tabs ----
  document.querySelectorAll('.search-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.search-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      mode = tab.dataset.mode;
      closeResults();
      promptSubmit.hidden = true;
      hint.textContent = '';
      input.value = '';
      if (mode === 'code') {
        input.classList.add('code-mode');
        input.placeholder = '● ● ● ● ● ●';
        input.inputMode = 'numeric';
        input.maxLength = 6;
      } else {
        input.classList.remove('code-mode');
        input.placeholder = 'לאן חולמים לנסוע? נסו: רומא, טוקיו, גולן…';
        input.inputMode = 'text';
        input.maxLength = 500;
      }
      input.focus();
    });
  });

  // ---- popular strip: a tile is the wizard with its chips already in ----
  // A single destination takes the same ?dest= road as a pick from the dropdown.
  // A multi-country route travels as one id (?combo=) that the wizard resolves
  // from the same list, so the tile and the chips can never disagree.
  (function renderPopular() {
    const strip = document.getElementById('popular-strip');
    if (!strip || typeof POPULAR === 'undefined') return;
    const flags = (dests) => `<span class="pop-flags">${dests.map((d) => COUNTRIES.flagHtml(d.cc)).join('')}</span>`;
    // loading=lazy on the photo, not a background: sixteen tiles ride in one
    // horizontally-scrolling strip, so all but the two or three on screen are behind
    // the fold sideways — as backgrounds every one of them was fetched at layout,
    // competing with the hero photo right above them for the same phone connection.
    const tile = ({ href, img, name, cls, dests, badge }) => `
      <a class="pop-tile ${cls}" href="${href}" title="${TRIPMAKER.esc(name)}">
        <img class="pop-img" src="${img}" alt="" aria-hidden="true" loading="lazy" decoding="async">
        ${badge ? `<span class="pop-badge">${TRIPMAKER.esc(badge)}</span>` : ''}
        <span class="pop-text">${flags(dests)}<span class="pop-name">${TRIPMAKER.esc(name)}</span></span>
      </a>`;
    // the multi-country routes lead: they are the thing a single destination name
    // can't be searched for, so they're worth the first two slots
    strip.innerHTML =
      POPULAR.combos.map((c) => tile({
        href: '/plan?combo=' + encodeURIComponent(c.id),
        img: c.img, name: c.title, cls: 'pop-combo', dests: c.dests, badge: 'טיול גדול',
      })).join('') +
      POPULAR.singles.map((d) => tile({
        href: '/plan?' + new URLSearchParams({ dest: d.name, cc: d.cc, country: POPULAR.countryOf(d) }),
        img: d.img, name: d.name, cls: 'pop-single', dests: [d],
      })).join('');
    strip.addEventListener('click', (e) => {
      const a = e.target.closest('.pop-tile');
      if (a) TRIPMAKER.track?.('popular_pick', { name: a.title, combo: a.classList.contains('pop-combo') });
    });

    // ---- reaching the far end with a mouse ----
    // The strip scrolls by swipe on a phone, but a desktop mouse had nothing to
    // grab: the scrollbar is hidden and a wheel only scrolls the page. Arrows for
    // the pointer, and a vertical wheel over the strip moves it sideways.
    const nextBtn = document.getElementById('pop-next');
    const prevBtn = document.getElementById('pop-prev');
    // one probe: RTL scroll offsets run negative in modern engines and positive in
    // the legacy WebKit model. Either way, further into the list is a DECREASE —
    // only the range the wheel has to stay inside differs.
    strip.scrollLeft = -1;
    const negModel = strip.scrollLeft < 0;
    strip.scrollLeft = 0;
    const span = () => {
      const max = strip.scrollWidth - strip.clientWidth;
      return negModel ? [-max, 0] : [0, max];
    };
    const STEP = 260;
    const nudge = (d) => strip.scrollBy({ left: d, behavior: 'smooth' });
    nextBtn.onclick = () => nudge(-STEP);
    prevBtn.onclick = () => nudge(STEP);
    function paintNav() {
      const [lo, hi] = span();
      const pos = strip.scrollLeft;
      nextBtn.disabled = pos - 1 <= lo;
      prevBtn.disabled = pos + 1 >= hi;
    }
    strip.addEventListener('scroll', paintNav, { passive: true });
    window.addEventListener('resize', paintNav);
    paintNav();
    strip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // a real sideways gesture already works
      const [lo, hi] = span();
      if (hi - lo <= 0) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; // Firefox reports lines
      const target = strip.scrollLeft - dy;
      // past either end the wheel goes back to being the page's — the strip never
      // swallows a scroll it can't act on
      if (target < lo || target > hi) return;
      e.preventDefault();
      strip.scrollLeft = target;
    }, { passive: false });
  })();

  // ---- code lookup ----
  let codeBusy = false;
  async function goCode(q) {
    if (!/^\d{6}$/.test(q)) {
      hint.innerHTML = '<span class="err">קוד טיול מורכב מ-6 ספרות בדיוק</span>';
      return;
    }
    if (codeBusy) return;
    codeBusy = true;
    hint.textContent = 'רגע, מאתרים את הטיול…';
    try {
      await TRIPMAKER.api('/api/trips/code/' + q);
      location.href = '/trip/' + q;
    } catch (err) {
      hint.innerHTML = `<span class="err">${TRIPMAKER.esc(err.message)}</span>`;
      codeBusy = false;
    }
  }

  // ---- destination autocomplete ----
  let activeIdx = -1;
  let seq = 0; // stale-response guard: only the latest request may render

  const options = () => [...results.querySelectorAll('.search-result')];

  function setActive(idx) {
    const opts = options();
    if (!opts.length) return;
    activeIdx = (idx + opts.length) % opts.length;
    opts.forEach((o, i) => o.classList.toggle('sr-active', i === activeIdx));
    opts[activeIdx].scrollIntoView({ block: 'nearest' });
  }

  const GO_ARROW = '<svg class="ic sr-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';

  // Normal destination matches stay the primary flow. A free-text AI request is
  // handled separately only when a long query produced no destination match.
  function planCtaHtml(q) {
    const hits = DESTINATIONS.searchWithCountry(q, 3);
    if (!hits.length) {
      return `
        <a class="search-result plan-cta" href="/plan?dest=${encodeURIComponent(q)}" role="option">
          <span class="pc-icon"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg></span>
          <div>
            <div class="sr-title">מתכננים טיול חדש ל"${TRIPMAKER.esc(q)}"</div>
            <div class="sr-meta">בוחרים יעד, כמה ימים — וה-AI בונה את המסלול</div>
          </div>
          ${GO_ARROW}
        </a>`;
    }
    return hits.map((d) => {
      const params = new URLSearchParams({ dest: d.name, cc: d.cc, country: d.country });
      return `
        <a class="search-result plan-cta" href="/plan?${params}" role="option">
          <span class="sr-flag">${COUNTRIES.flagHtml(d.cc)}</span>
          <div>
            <div class="sr-title">${TRIPMAKER.esc(DESTINATIONS.tripPhrase(d.name))}</div>
            <div class="sr-meta">${TRIPMAKER.esc(DESTINATIONS.subtitle(d))} · ה-AI בונה את המסלול</div>
          </div>
          ${GO_ARROW}
        </a>`;
    }).join('');
  }

  let promptBusy = false;
  async function goPrompt(prompt) {
    if (promptBusy) return;
    promptBusy = true;
    closeResults();
    input.disabled = true;
    promptSubmit.disabled = true;
    hint.textContent = 'ה-AI מבין לאן תרצו לנסוע…';
    try {
      const intake = await TRIPMAKER.api('/api/ai/resolve-trip-prompt', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      });
      sessionStorage.setItem('tripmaker_plan_intake', JSON.stringify(intake));
      location.href = '/plan?intake=1';
    } catch (err) {
      hint.innerHTML = err.aiOff ? '' : `<span class="err">${TRIPMAKER.esc(err.message)}</span>`;
      input.disabled = false;
      promptSubmit.disabled = false;
      input.focus();
      promptBusy = false;
    }
  }

  promptSubmit.addEventListener('click', () => goPrompt(input.value.trim()));

  // ---- the returning traveller's trips, on top (index.html #home-trips) ----
  // Dec 15, Ofir: "קצת קשה להגיע לטיולים שלי". Someone who comes back came back for
  // THEIR trips, so they lead: the trip under way (or the next one) as the big card,
  // the draft left half-planned under it (public/js/draft-nudge.js), then every other
  // trip on a rail one thumb-swipe wide, and "כל הטיולים" to /my. The block is drawn
  // at once from this device's copy of the list (TRIPMAKER.cachedTrips) and redrawn
  // only if the answer from the server differs — so it never flashes or jumps.
  const tripsEl = document.getElementById('home-trips');
  const nextSlot = tripsEl.querySelector('.ht-next');
  const draftSlot = tripsEl.querySelector('.ht-draft');
  const rail = tripsEl.querySelector('.ht-rail');
  const esc = TRIPMAKER.esc;
  const RAIL_MAX = 10;

  // the line under the title says only what the title doesn't: a title that already
  // names the places ("תאילנד · סין · יפן — הטיול הגדול") gets the dates alone
  function nextTripWhere(t) {
    const where = String(t.destination || t.country || '').trim();
    if (!where) return '';
    const title = String(t.title || '');
    const parts = where.split(/\s*[·,]\s*/).filter(Boolean);
    const named = parts.filter((p) => title.includes(p.replace(/^ל/, ''))).length;
    return named >= Math.ceil(parts.length / 2) ? '' : where + ' · ';
  }

  const tripHref = (t) => '/trip/' + encodeURIComponent(t.share_code) + (t.is_draft && t.is_mine ? '#plan' : '');
  const thumb = (t, cls) => `<span class="${cls}">${t.cover_image ? `<img src="${esc(t.cover_image)}" alt="" decoding="sync" onerror="this.remove()">` : ''}<span aria-hidden="true">${esc(t.emoji || '🧭')}</span></span>`;

  function nextCard(t) {
    const w = t.when;
    const now = w.phase === 'now';
    const whenBox = !now && w.inDays === 0
      ? '<b>🛫</b><small>היום</small>'
      : `<b>${now ? w.dayNo : w.inDays}</b><small>${now ? `מתוך ${w.total}` : w.inDays === 1 ? 'יום' : 'ימים'}</small>`;
    return `<a class="next-trip glass${now ? ' is-now' : ''}" href="${tripHref(t)}" data-phase="${w.phase}">
      ${thumb(t, 'nt-thumb')}
      <span class="nt-text">
        <small>${now ? '<i class="nt-dot" aria-hidden="true"></i>עכשיו בטיול' : 'הטיול הבא שלכם'}</small>
        <b>${esc(t.title)}</b>
        <span>${esc(nextTripWhere(t))}${TripWhen.range(w)}</span>
      </span>
      <span class="nt-when">${whenBox}</span></a>`;
  }

  // a tile: the cover, the name, and one line that says when (or that it's still a plan)
  function tile(t) {
    const w = t.when;
    const meta = t.is_draft && t.is_mine && w.phase !== 'past' ? 'בתכנון'
      : w.phase === 'undated' ? 'בלי תאריכים'
      : w.phase === 'past' ? TripWhen.range(w)
      : TripWhen.label(w);
    return `<a class="ht-tile${w.phase === 'past' ? ' is-past' : ''}" role="listitem" href="${tripHref(t)}" data-code="${esc(t.share_code)}">
      ${thumb(t, 'ht-cover')}
      <b>${esc(t.title)}</b>
      <small>${esc(meta)}</small></a>`;
  }

  // the same order /my uses: ahead by date, then what's still a plan, then behind, newest first
  function arrange(list) {
    const all = list.filter((t) => t && t.share_code).map((t) => Object.assign({}, t, { when: TripWhen.of(t) }));
    const lead = all.filter((t) => !t.is_draft && (t.when.phase === 'now' || t.when.phase === 'next'))
      .sort((a, b) => (a.when.phase === 'now' ? -1 : 0) - (b.when.phase === 'now' ? -1 : 0) || a.when.start - b.when.start)[0] || null;
    const rest = all.filter((t) => t !== lead);
    const rank = (t) => (t.when.phase === 'past' ? 2 : (t.is_draft && t.is_mine) || t.when.phase === 'undated' ? 1 : 0);
    rest.sort((a, b) => rank(a) - rank(b)
      || (rank(a) === 2 ? b.when.end - a.when.end : (a.when.start || Infinity) - (b.when.start || Infinity)));
    return { lead, rest, total: all.length };
  }

  let drawnSig = '';
  let draftCode = '';
  // the block as this page last left it is already on screen (page-shell.js, first frame):
  // each part is written again only if it came out different, so nothing on it blinks. The
  // draft's card in it stays until the server says whether there still is a draft.
  const wasDraft = tripsEl.hasAttribute('data-snap') ? draftSlot.firstElementChild : null;
  if (wasDraft) draftCode = decodeURIComponent((/\/trip\/([^/#?]+)/.exec(wasDraft.getAttribute('href') || '') || [])[1] || '');
  const write = (el, html) => {
    const t = document.createElement('div');
    t.innerHTML = html;
    if (el.innerHTML !== t.innerHTML) el.innerHTML = html;
  };
  const keepLook = () => { if (tripsEl.classList.contains('is-drawn')) window.TMShell?.save('home', tripsEl.innerHTML); };
  function drawTrips(list) {
    const sig = JSON.stringify(list);
    if (sig === drawnSig) return;
    drawnSig = sig;
    if (!list.length) {
      document.documentElement.classList.remove('tm-mine');
      return;
    }
    document.documentElement.classList.add('tm-mine');
    const { lead, rest, total } = arrange(list);
    write(nextSlot, lead ? nextCard(lead) : '');
    const shown = rest.filter((t) => t.share_code !== draftCode);
    const more = shown.length > RAIL_MAX ? total - RAIL_MAX - (lead ? 1 : 0) : 0;
    write(rail, shown.slice(0, RAIL_MAX).map(tile).join('')
      + (more > 0 ? `<a class="ht-tile ht-more" role="listitem" href="/my"><span class="ht-cover"><span aria-hidden="true">+${more}</span></span><b>כל הטיולים</b><small>${total} טיולים</small></a>` : ''));
    rail.hidden = !rail.children.length;
    rail.scrollLeft = 0; // Safari otherwise opens an RTL rail snapped one card in
    tripsEl.classList.add('is-drawn');
    tripsEl.removeAttribute('data-snap');
    keepLook();
  }

  if (TRIPMAKER.token && typeof TripWhen !== 'undefined') {
    const cached = TRIPMAKER.cachedTrips();
    if (cached && cached.length) drawTrips(cached);
    // stepped back to: the page is as it was left, the trips may not be
    let asked = Date.now();
    window.addEventListener('pageshow', async (e) => {
      if (!e.persisted || Date.now() - asked < 3000) return;
      asked = Date.now();
      const list = await TRIPMAKER.api('/api/my-trips').catch(() => null);
      if (!Array.isArray(list)) return;
      TRIPMAKER.noteTrips(list);
      drawTrips(TRIPMAKER.cachedTrips() || []);
    });
    (async () => {
      let trips;
      try { trips = await TRIPMAKER.api('/api/my-trips'); } catch { trips = null; }
      if (!Array.isArray(trips)) {
        // no answer and nothing on this device: no block, rather than skeletons forever
        if (!drawnSig) document.documentElement.classList.remove('tm-mine');
        return;
      }
      TRIPMAKER.noteTrips(trips);
      TRIPMAKER.readAhead(trips);
      drawTrips(TRIPMAKER.cachedTrips() || []);
      const lead = nextSlot.querySelector('.next-trip');
      if (lead) TRIPMAKER.track?.('home_next_trip_shown', { phase: lead.dataset.phase });
      if (trips.length) TRIPMAKER.track?.('home_trips_shown', { n: trips.length });
    })();
    // the draft card names one trip already; the rail doesn't name it twice
    DraftNudge.offer(draftSlot, { via: 'home', card: true, place: 'beforeend' }).then(() => {
      // the card from last time gives way to the one that just arrived, or to nothing
      if (wasDraft) {
        const next = [...draftSlot.children].find((c) => c !== wasDraft);
        wasDraft.remove();
        if (!next) { draftCode = ''; drawnSig = ''; drawTrips(TRIPMAKER.cachedTrips() || []); }
      }
      const a = draftSlot.querySelector('a[href^="/trip/"]');
      keepLook();
      const m = a && /\/trip\/([^/#?]+)/.exec(a.getAttribute('href'));
      if (!m) return;
      draftCode = decodeURIComponent(m[1]);
      rail.querySelector(`.ht-tile[data-code="${CSS.escape(draftCode)}"]`)?.remove();
      rail.hidden = !rail.children.length;
      keepLook();
      // "לא עכשיו" on the card hides the nudge, not the trip: it goes back on the rail
      new MutationObserver((_, obs) => {
        if (draftSlot.querySelector('a')) return;
        obs.disconnect();
        draftCode = '';
        drawnSig = '';
        drawTrips(TRIPMAKER.cachedTrips() || []);
      }).observe(draftSlot, { childList: true });
    });
  } else {
    document.documentElement.classList.remove('tm-mine');
  }
  tripsEl.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    const kind = a.classList.contains('next-trip') && !a.classList.contains('is-draft') ? 'next'
      : a.classList.contains('ht-more') || a.classList.contains('ht-all') ? 'all'
      : a.classList.contains('ht-tile') ? 'tile' : '';
    if (kind === 'next') TRIPMAKER.trackNow?.('home_next_trip_click', { phase: a.dataset.phase });
    else if (kind) TRIPMAKER.trackNow?.('home_trips_click', { kind });
  });

  const INSPIRATION_SKELETON = `
    <div class="skl-row">
      <span class="skl skl-thumb"></span>
      <div class="skl-sr-text"><span class="skl skl-sr-title"></span><span class="skl skl-sr-meta"></span></div>
    </div>`.repeat(2);

  // two independent sections: destinations re-render on every keystroke, while the
  // trips underneath keep the previous answer until the new one arrives — replacing
  // both at once would flash a skeleton through the whole dropdown as you type
  function sections() {
    if (!document.getElementById('sr-plan')) {
      results.innerHTML = '<div id="sr-plan"></div><div id="sr-inspiration"></div>';
    }
    return [document.getElementById('sr-plan'), document.getElementById('sr-inspiration')];
  }

  function renderDestinations(q) {
    const [plan, insp] = sections();
    const html = planCtaHtml(q);
    if (plan.dataset.q !== html) { plan.innerHTML = html; plan.dataset.q = html; }
    if (!insp.innerHTML) { insp.innerHTML = INSPIRATION_SKELETON; delete insp.dataset.sig; }
    activeIdx = -1;
    openResults();
  }

  // answers already fetched this visit: typing back over a word costs nothing
  const tripsCache = new Map();
  async function autocomplete(q) {
    const mySeq = ++seq;
    renderDestinations(q);
    try {
      const key = q.toLowerCase();
      let rows = tripsCache.get(key);
      if (!rows) {
        // a plain request, no sign-in header: the answer is public and the edge can keep it
        const res = await fetch('/api/trips/search?q=' + encodeURIComponent(q));
        if (!res.ok) throw new Error('החיפוש לא עבד הפעם, נסו שוב');
        const hidden = TRIPMAKER.hiddenPeople(); // people this reader asked not to see (routes/reports.js)
        rows = (await res.json()).filter((t) => !hidden.includes(t.owner_id)).slice(0, 3);
        tripsCache.set(key, rows);
      }
      if (mySeq !== seq) return; // a newer keystroke already took over
      const [, box] = sections();
      // the same trips as on screen: leave the rows (and their photos) where they are
      const sig = rows.length ? rows.map((t) => t.share_code).join(',') : 'none:' + key;
      if (box.dataset.sig === sig) return;
      box.dataset.sig = sig;
      box.innerHTML = rows.length
        ? `<div class="sr-group-label">מקבלים השראה מטיולים של אחרים</div>` + rows.map((t) => `
          <a class="search-result" href="/trip/${t.share_code}" role="option">
            <img src="${TRIPMAKER.esc(t.cover_image || '')}" alt="" decoding="async" onerror="this.style.visibility='hidden'">
            <div>
              <div class="sr-title">${TRIPMAKER.esc(t.emoji || '🧭')} ${TRIPMAKER.esc(t.title)}</div>
              <div class="sr-meta">${TRIPMAKER.esc(TRIPMAKER.destLine(t, ' · '))} · ${t.days} ימים</div>
            </div>
            ${GO_ARROW}
          </a>`).join('')
        : `<div class="sr-empty">עוד אין טיולים ל"${TRIPMAKER.esc(q)}" — תהיו הראשונים 🌍</div>`;
    } catch (err) {
      if (mySeq !== seq) return;
      // the destination rows stand on their own — a failed trips lookup just empties
      // the inspiration section instead of taking the whole dropdown down with it
      sections()[1].innerHTML = '';
      delete sections()[1].dataset.sig;
      hint.innerHTML = `<span class="err">${TRIPMAKER.esc(err.message)}</span>`;
    }
  }

  let debounceTimer = null;
  input.addEventListener('input', () => {
    if (mode === 'code') {
      input.value = input.value.replace(/\D/g, '').slice(0, 6);
      if (input.value.length === 6) goCode(input.value); // full code — no button, just go
      return;
    }
    hint.textContent = '';
    clearTimeout(debounceTimer);
    const q = input.value.trim();
    const aiFallback = isAiFallback(q);
    promptSubmit.hidden = !aiFallback;
    if (q.length < 2 || aiFallback) {
      seq++;
      closeResults();
      return;
    }
    renderDestinations(q); // local index — no reason to make anyone wait for it
    debounceTimer = setTimeout(() => autocomplete(q), tripsCache.has(q.toLowerCase()) ? 0 : 220);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = input.value.trim();
      if (mode === 'code' || /^\d{6}$/.test(q)) { goCode(q); return; }
      if (isAiFallback(q)) { goPrompt(q); return; }
      const opts = options();
      if (results.classList.contains('open') && opts.length) {
        // chosen option wins; with nothing highlighted, the top result is the intent
        opts[activeIdx >= 0 ? activeIdx : 0].click();
      } else if (q.length >= 2) {
        clearTimeout(debounceTimer);
        autocomplete(q);
      }
    } else if (e.key === 'ArrowDown' && results.classList.contains('open')) {
      e.preventDefault();
      setActive(activeIdx + 1);
    } else if (e.key === 'ArrowUp' && results.classList.contains('open')) {
      e.preventDefault();
      setActive(activeIdx - 1);
    } else if (e.key === 'Escape') {
      closeResults();
    }
  });

  // the dropdown behaves like a native one: focus back in reopens it, click-away closes.
  // results now lives under <body> (see openResults), not inside .search-box, so
  // click-away has to check both.
  //
  // 'click', not 'pointerdown': pointerdown fires the instant a touch begins, including
  // the touchstart that starts a scroll swipe — so on a phone, starting a scroll gesture
  // anywhere outside the box (the dropdown floats over the whole page now) closed the
  // dropdown before any scrolling even happened. A browser only synthesizes 'click' for
  // an actual tap, never after a touchstart that turns into a pan/scroll, so this closes
  // on a real click-away without also closing on every scroll-swipe that starts outside.
  input.addEventListener('focus', () => {
    const q = input.value.trim();
    if (mode === 'dest' && !isAiFallback(q) && results.children.length && q.length >= 2) openResults();
  });
  document.addEventListener('click', (e) => {
    if (!box.contains(e.target) && !results.contains(e.target)) closeResults();
  });

  // (the "צריכים השראה?" strip of published trips left the home page on 2026-12-13:
  // the page is four blocks now, and those trips live on /itineraries)

  // ---- share the app ----
  // Two surfaces hand out the same thing: the band at the foot of the page, and a
  // flag pinned to the edge for anyone who never scrolls that far. They share one
  // link, one message and one reward state — two places that could disagree about
  // whose link they hand out is exactly one place too many.
  //
  // Signed in, that link is the visitor's own referral link (/api/me/referral):
  // three friends who sign up through it double their daily AI allowance for good,
  // so the reward line says that out loud instead of asking for a favour. Signed
  // out it is the plain home page, tagged so analytics.js can tell a shared visit
  // from a search one.
  (function shareApp() {
    let link = `${location.origin}/?utm_source=app_share`;
    let withReferral = false;
    // three beats and out: what it is, what it does, what it costs. The link rides
    // inside the message because WhatsApp builds its preview card from the first URL
    // it finds, and a message whose link is only in the head of the thread is one
    // nobody taps.
    const message = () => `🧭 תכירו את TRIP MAKER — מתכנן טיולים בעברית: אומרים לאן ולכמה זמן, וה-AI בונה מסלול יום-אחר-יום. אחר כך שולחים קוד אחד וכל החבורה מתכננת ביחד.\nחינם, ולוקח דקה:\n${link}`;

    // every surface registers its pair of buttons here, so the referral link and the
    // window where they are still waiting for it reach all of them from one place.
    // Each brings its own way of saying "copied": the band has a line to write it
    // on, the flag has a button that becomes a tick.
    const wired = [];
    function surface(name, waEl, copyEl, said) {
      if (!waEl || !copyEl) return;
      waEl.insertAdjacentHTML('afterbegin', TRIPMAKER.waIcon);
      const track = (via) => TRIPMAKER.track?.('app_share', { via, surface: name, referral: withReferral });
      waEl.addEventListener('click', () => {
        track('whatsapp');
        window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(message()), '_blank', 'noopener');
      });
      copyEl.addEventListener('click', async () => {
        track('copy');
        said(await TRIPMAKER.copy(link));
      });
      wired.push(waEl, copyEl);
    }

    const bandFeedback = document.getElementById('share-app-feedback');
    surface('band', document.getElementById('share-app-wa'), document.getElementById('share-app-copy'), (ok) => {
      if (!bandFeedback) return;
      bandFeedback.textContent = ok ? 'הקישור הועתק! ✓' : 'הדפדפן חסם את ההעתקה — נסו את כפתור הוואטסאפ';
      setTimeout(() => { bandFeedback.textContent = ''; }, 2500);
    });

    const flagCopy = document.getElementById('share-flag-copy');
    const flagSaid = document.getElementById('share-flag-feedback');
    surface('flag', document.getElementById('share-flag-wa'), flagCopy, (ok) => {
      flagCopy.classList.add(ok ? 'is-done' : 'is-failed');
      if (flagSaid) flagSaid.textContent = ok ? 'הקישור הועתק' : 'הדפדפן חסם את ההעתקה';
      setTimeout(() => {
        flagCopy.classList.remove('is-done', 'is-failed');
        if (flagSaid) flagSaid.textContent = '';
      }, 1800);
    });
    if (!wired.length) return;

    // ---- the flag ----
    const flag = document.getElementById('share-flag');
    const tab = document.getElementById('share-flag-tab');
    const rail = document.getElementById('share-flag-rail');
    if (flag && tab && rail) {
      const setOpen = (open) => {
        flag.classList.toggle('open', open);
        rail.hidden = !open;
        tab.setAttribute('aria-expanded', String(open));
      };
      tab.addEventListener('click', () => {
        const open = rail.hidden;
        setOpen(open);
        if (open) TRIPMAKER.track?.('app_share_open', { surface: 'flag' });
      });
      // WhatsApp takes the traveller out of the page; there is nothing left for the
      // rail to offer when they come back to it. Copy stays open on purpose — the
      // tick it just turned into is the answer, and closing would take it away.
      document.getElementById('share-flag-wa')?.addEventListener('click', () => setOpen(false));
      // click-away and Escape close it. 'click' and not 'pointerdown', for the same
      // reason the search dropdown uses it: a touch that turns into a scroll swipe
      // never becomes a click, so a pan that starts outside doesn't slam it shut.
      document.addEventListener('click', (e) => {
        if (!rail.hidden && !flag.contains(e.target)) setOpen(false);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !rail.hidden) { setOpen(false); tab.focus(); }
      });
      // once the band is on screen the flag has nothing left to offer — it fades out
      // rather than sitting beside a card that says the same thing, louder
      // and while the hero is on screen it waits too: a first-time visitor is asked to
      // plan a trip there, not to share a site they haven't tried yet
      const band = document.getElementById('share-app');
      const hero = document.querySelector('section.hero');
      let bandSeen = false, heroSeen = !!hero;
      const paintFlag = () => {
        const away = bandSeen || heroSeen;
        flag.classList.toggle('band-visible', away);
        if (away && !rail.hidden) setOpen(false);
      };
      if (band) new IntersectionObserver((e) => { bandSeen = e[0].isIntersecting; paintFlag(); }, { threshold: 0.2 }).observe(band);
      if (hero) new IntersectionObserver((e) => { heroSeen = e[0].isIntersecting; paintFlag(); }, { threshold: 0.35 }).observe(hero);
      paintFlag();
      flag.hidden = false;
    }

    // ---- the referral link, and what it earns ----
    // Signed out there is nothing to look up. Signed in the buttons wait for the
    // referral call: a share that left before it answered would carry the plain
    // link and silently drop the credit it was sent to earn. But the host naps,
    // and a cold start can hold a request far longer than anyone waits with a
    // finger on the button — so after three seconds they open with the plain link.
    // A share without the code beats a share that never happened.
    if (!TRIPMAKER.token) return;
    wired.forEach((b) => { b.disabled = true; });
    const enable = () => wired.forEach((b) => { b.disabled = false; });
    const coldStart = setTimeout(enable, 3000);
    TRIPMAKER.api('/api/me/referral').then((r) => {
      if (!r || !r.link) return;
      link = r.link;
      withReferral = true;
      // the referral seats (and the doubled AI allowance they earn) are told only once a
      // day's allowance is spent, on the chats' quota card — never on the way in
    }).catch(() => { /* expired token / offline — the plain link still shares the app */ })
      .finally(() => { clearTimeout(coldStart); enable(); });
  })();
})();
