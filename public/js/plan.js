// AI-first plan wizard: destinations → dates → style → the trip is CREATED on the
// spot — an empty draft on the server, opened on its own page (/trip/CODE#plan), where
// the whole route is built at once from the style answers and the traveller lands on
// the finished itinerary; the planning chat stays a tab away for changes.
// Publishing ("שמירת הטיול") happens over there too.
(() => {
  const DEFAULT_COVER = 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80';

  let destinations = []; // [{name, country, lat, lon}]

  // ---- destination autocomplete (multi-city chips) ----
  const destInput = document.getElementById('f-dest-search');
  const suggBox = document.getElementById('dest-suggestions');
  const chipsBox = document.getElementById('dest-chips');
  const titleInput = document.getElementById('f-title');
  let debounceTimer = null;
  let titleWasAutofilled = false;
  const FINE_POINTER = window.matchMedia('(pointer: fine)').matches;

  // a destination's country code: carried from the homepage (?cc=) or looked up
  // by the Hebrew country name — powers every flag in the wizard
  const ccFor = (d) => d.cc || COUNTRIES.ccByName(d.country || d.name);
  const tripCcs = () => [...new Set(destinations.map(ccFor).filter(Boolean))];

  // The chips (both steps) and the flags beside the title are components now
  // (web/src/plan, built to js/ui/plan.js): this file keeps the list, they draw it.
  // removing the last destination on step 2 leaves nothing to plan — back to step 1,
  // where the search box is, instead of an empty panel with a "continue" button
  function removeDestination(i) {
    destinations.splice(i, 1);
    renderChips();
    autoTitle();
    scheduleSave();
    if (!destinations.length && curStep > 1) { goStep(1); destInput.focus(); }
  }

  function renderChips() {
    PlanUI.chips(chipsBox, { destinations: [...destinations], onRemove: removeDestination });
    // "continue" reads as waiting until there is somewhere to continue to; it stays
    // clickable, so a press still explains what's missing
    document.getElementById('to-step-2').classList.toggle('is-waiting', !destinations.length);
    // once something is picked, the input invites the next stop instead of the first
    destInput.placeholder = destinations.length
      ? 'מוסיפים עוד יעד? עיר או מדינה נוספת…'
      : 'למשל: שבוע ביוון עם הילדים';
    renderTitleFlags();
    renderDestContext();
  }

  // flags live beside the trip-name label, never inside the stored title —
  // emoji on mobile and pictures on desktop, as COUNTRIES.flagHtml draws them
  function renderTitleFlags() {
    const el = document.getElementById('title-flags');
    if (el) PlanUI.flags(el, tripCcs());
  }

  // step 2 shows the chosen destinations as the same chips step 1 uses — a trip to
  // three countries is a list you edit, not a sentence you read. Removing works in
  // place; "עוד יעד" returns to step 1, where the search box lives (the homepage
  // country flow lands directly on step 2 — this is where a multi-country trip picks
  // up its second destination).
  function renderDestContext() {
    const box = document.getElementById('dest-context');
    if (!box) return;
    if (!destinations.length) { box.hidden = true; return; }
    box.hidden = false;
    PlanUI.context(box, {
      destinations: [...destinations],
      onRemove: removeDestination,
      onAdd: () => { goStep(1); destInput.focus(); },
    });
  }

  function autoTitle() {
    if (titleInput.value && !titleWasAutofilled) return; // never overwrite the user's own title
    if (!destinations.length) { if (titleWasAutofilled) { titleInput.value = ''; titleWasAutofilled = false; } return; }
    const names = destinations.map((d) => d.name);
    // the stored title stays flag-free: a title created on one platform is read on
    // others, and emoji flags degrade to bare letters ("IE") on Windows. Flags are
    // a DISPLAY concern — rendered beside the title per-platform (renderTitleFlags)
    // "טיול ליפן: טוקיו · קיוטו · אוסקה" when the stops are cities of one country: it
    // names every stop and says where; "— הטיול הגדול" is for trips across countries
    const trip = (n) => (typeof DESTINATIONS !== 'undefined' && document.documentElement.lang !== 'en' ? DESTINATIONS.tripPhrase(n) : `טיול ל${n}`);
    const lands = [...new Set(destinations.map((d) => d.country || d.name))];
    const oneLand = lands.length === 1 && lands[0] && !names.includes(lands[0]);
    titleInput.value = names.length === 1 ? trip(names[0])
      : oneLand ? `${trip(lands[0])}: ${names.slice(0, 4).join(' · ')}`
        : `${names.slice(0, 3).join(' · ')} — הטיול הגדול`;
    titleWasAutofilled = true;
  }
  titleInput.addEventListener('input', () => { titleWasAutofilled = false; });

  function addDestination(d) {
    if (destinations.some((x) => x.name === d.name && x.country === d.country)) return;
    destinations.push(d);
    renderChips();
    autoTitle();
    destInput.value = '';
    suggBox.classList.remove('open');
    document.getElementById('err-1').textContent = ''; // the complaint was about this
    // with a mouse, the box stays ready for the next stop. On a phone, keeping focus
    // keeps the keyboard up over the chip that was just picked and the continue
    // button — the next stop is one tap on the box away.
    if (FINE_POINTER) destInput.focus(); else destInput.blur();
    scheduleSave(); // also covers programmatic adds (?dest= pre-fill)
  }

  // a locally-matched destination has a name and a country but no coordinates —
  // they arrive from the geocoder a moment later, and the trip is saved again once
  // they do. The AI works off the name either way, so nothing waits for this.
  function fillCoords(d) {
    // a whole country: its own point on land, at once, no geocoder (its answer for a
    // country is a coastal point, or nothing when the name has an apostrophe)
    const cc = COUNTRIES.ccByName(d.name);
    const pt = cc && (!d.country || COUNTRIES.ccByName(d.country) === cc) && COUNTRIES.pointByCc(cc);
    if (pt) { if (d.lat == null) { d.lat = pt[0]; d.lon = pt[1]; scheduleSave(); } return; }
    // the geocoder knows "צ׳ילה" with a geresh; the keyboard types an apostrophe
    GEO.searchPlaces(String(d.name || '').replace(/['’`]/g, '׳')).then((places) => {
      const hit = (places || []).find((p) => (p.country || p.name) === d.country) || (places || [])[0];
      if (hit && d.lat == null) { d.lat = hit.lat; d.lon = hit.lon; scheduleSave(); }
    }).catch(() => { /* coordinates are a nice-to-have, not a blocker */ });
  }

  function localOptionsHtml(hits) {
    return hits.map((d, i) => `
      <button type="button" class="autocomplete-item" data-local="${i}">
        <span class="ac-icon">${COUNTRIES.flagHtml(d.cc)}</span>
        <span class="ac-name">${TRIPMAKER.esc(d.name)}</span>
        <span class="ac-meta">${TRIPMAKER.esc(DESTINATIONS.subtitle(d))}</span>
      </button>`).join('');
  }

  // The curated index answers first — it knows the Hebrew spellings the geocoder
  // misses, and it always carries a country code, so the chip gets a flag and the
  // AI gets a country. The geocoder still runs behind it for everything else
  // (a village, a national park, a place nobody thought to list).
  function bindOptions(hits, places, q) {
    suggBox.querySelectorAll('.autocomplete-item').forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.free) {
          addDestination({ name: q, country: null, lat: null, lon: null });
        } else if (btn.dataset.local != null) {
          const d = hits[+btn.dataset.local];
          const dest = { name: d.name, country: d.country, lat: null, lon: null, cc: d.cc };
          addDestination(dest);
          fillCoords(dest);
        } else {
          const p = places[+btn.dataset.i];
          const country = p.isCountry ? p.name : p.country;
          const cc = COUNTRIES.ccByName(country);
          const pt = p.isCountry && COUNTRIES.pointByCc(cc);
          addDestination({ name: p.name, country, lat: pt ? pt[0] : p.lat, lon: pt ? pt[1] : p.lon, cc });
        }
      };
    });
  }

  const PIN_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';
  const FREE_TEXT_ITEM = (q) => `
    <button type="button" class="autocomplete-item free-text" data-free="1">
      <span class="ac-icon">${PIN_SVG}</span>
      <span class="ac-name">להוסיף "${TRIPMAKER.esc(q)}" כמו שהוא</span>
    </button>`;

  // On /plan the destination box is the one place to type while צפי asks "לאן טסים?"
  // (the chat's own composer waits until a place is in, js/plan-chat.js): a sentence
  // typed here ("שבוע ביוון עם הילדים", "לאן חם בפברואר?") is a message to צפי, not
  // a place to look up. Before, it found nothing, or Enter picked a stray geocoder hit.
  const CHAT_ON = () => document.documentElement.classList.contains('pc-on');
  const isMessage = (q) => CHAT_ON() && (window.PlanText.isSentence(q) || /[?？]$/.test(q));
  const SAY_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m21 3-11 10"/></svg>';
  function sayToChat(q) {
    destInput.value = '';
    suggBox.classList.remove('open');
    destInput.blur();
    document.dispatchEvent(new CustomEvent('plan:say', { detail: { text: q } }));
  }
  function showSay(q) {
    suggBox.innerHTML = `
      <button type="button" class="autocomplete-item say-item">
        <span class="ac-icon">${SAY_SVG}</span>
        <span class="ac-name">שולחים לצפי</span>
      </button>`;
    suggBox.classList.add('open');
    suggBox.querySelector('.say-item').onclick = () => sayToChat(q);
  }

  async function searchDestinations() {
    const q = destInput.value.trim();
    if (q.length < 2) { suggBox.classList.remove('open'); return; }
    if (isMessage(q)) { showSay(q); return; }
    const hits = DESTINATIONS.search(q, 4);
    const places = await GEO.searchPlaces(q).catch(() => []);
    if (destInput.value.trim() !== q) return; // stale response — user kept typing
    // the geocoder repeating what the index already offered is just a duplicate row
    const known = new Set(hits.map((d) => DESTINATIONS.normalize(d.name)));
    const extra = places.filter((p) => !known.has(DESTINATIONS.normalize(p.name)));
    const options = extra.map((p, i) => {
      const cc = p.isCountry ? COUNTRIES.ccByName(p.name) : null;
      return `
      <button type="button" class="autocomplete-item" data-i="${i}">
        <span class="ac-icon">${cc ? COUNTRIES.flagHtml(cc) : PIN_SVG}</span>
        <span class="ac-name">${TRIPMAKER.esc(p.name)}</span>
        <span class="ac-meta">${p.isCountry ? 'מדינה' : TRIPMAKER.esc([p.admin, p.country].filter(Boolean).join(', '))}</span>
      </button>`;
    }).join('');
    // free-text fallback appears only AFTER results loaded, so it can't be picked blindly
    // a sentence is a request for צפי, never a place: no "add as-is" for it
    suggBox.innerHTML = localOptionsHtml(hits) + options + (window.PlanText?.isSentence(q) ? '' : FREE_TEXT_ITEM(q));
    suggBox.classList.add('open');
    bindOptions(hits, extra, q);
  }

  // the index is in memory, so its suggestions can be on screen on the keystroke
  // itself; only the geocoder round-trip is worth debouncing
  function showLocalSuggestions(q) {
    const hits = DESTINATIONS.search(q, 4);
    if (!hits.length) return;
    suggBox.innerHTML = localOptionsHtml(hits);
    suggBox.classList.add('open');
    bindOptions(hits, [], q);
  }

  destInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const q = destInput.value.trim();
    if (q.length < 2) { suggBox.classList.remove('open'); return; }
    if (isMessage(q)) { showSay(q); return; }
    showLocalSuggestions(q);
    debounceTimer = setTimeout(searchDestinations, 280);
  });

  destInput.addEventListener('keydown', (e) => {
    const open = suggBox.classList.contains('open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (open) { e.preventDefault(); TRIPMAKER.acMove(suggBox, e.key === 'ArrowDown' ? 1 : -1); }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const q = destInput.value.trim();
      if (q && isMessage(q)) { clearTimeout(debounceTimer); sayToChat(q); return; }
      if (open) {
        (suggBox.querySelector('.autocomplete-item.active') || suggBox.querySelector('.autocomplete-item'))?.click();
      } else {
        // results not in yet — run the search now instead of adding raw text
        clearTimeout(debounceTimer);
        searchDestinations();
      }
    } else if (e.key === 'Escape') {
      suggBox.classList.remove('open');
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.autocomplete-wrap')) suggBox.classList.remove('open');
  });

  // ---- days stepper + range calendar ----
  // Two views of the same decision: dragging a range on the calendar sets how many
  // days the trip is, and nudging the number moves the return date to match. Dates
  // stay optional — with none picked the stepper alone decides the length.
  const daysSel = document.getElementById('f-days');
  const endHint = document.getElementById('end-date-hint');
  const PICK_HINT = 'בוחרים את יום היציאה, ואז את יום החזרה';
  let tripStart = null; // ISO, or null while the trip has no dates

  const datesPicker = DATEPICKER.create(document.getElementById('plan-dates'), {
    maxDays: DATEPICKER.MAX_DAYS,
    onChange: ({ start, end, days }) => {
      tripStart = start;
      if (days) daysSel.value = days; // already capped at maxDays by the picker
      updateEndHint(!end); // half a range: say so instead of showing a return date
      userTouched = true;
      scheduleSave();
      // the conversation with צפי (js/plan-chat.js) moves on when a range is whole
      document.dispatchEvent(new CustomEvent('plan:dates', { detail: { start, end, days } }));
    },
  });

  function clampDays() {
    daysSel.value = Math.min(Math.max(parseInt(daysSel.value, 10) || 1, 1), DATEPICKER.MAX_DAYS);
    // the stepper is authoritative when it's the one being moved — the calendar
    // follows it, which is what keeps the two from disagreeing
    if (tripStart) syncPickerToDays();
    updateEndHint();
  }
  function syncPickerToDays() {
    datesPicker.set(tripStart, TRIPMAKER.isoDate(endDate())); // silent: it would echo the number back
  }
  // DATEPICKER.parse, not new Date(iso): a bare "2026-09-14" is read as UTC midnight,
  // which west of Greenwich is the day before the one the traveller picked
  function endDate() {
    if (!tripStart) return null;
    const end = DATEPICKER.parse(tripStart);
    end.setDate(end.getDate() + (+daysSel.value) - 1);
    return end;
  }
  function updateEndHint(pending) {
    paintPresets();
    const end = endDate();
    if (!end) { endHint.textContent = PICK_HINT; return; }
    if (pending) { endHint.textContent = 'ועכשיו את יום החזרה'; return; }
    endHint.textContent = `${daysSel.value} ימים · חוזרים ב-`
      + end.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  // Every outside visitor who rage-clicked in this wizard did it here, in the same way:
  // landed on this step from the homepage with 4 days, and tapped "+" — a dozen, twenty
  // times — up to 10 or 16. So the usual lengths are one tap (the presets), holding a
  // button keeps stepping and speeds up, and tapping the number selects it, so typing
  // "14" replaces the 4 instead of making it 414.
  function stepDays(delta) { daysSel.value = +daysSel.value + delta; clampDays(); userTouched = true; scheduleSave(); }
  function holdToRepeat(btn, delta) {
    let wait = null, repeat = null, repeated = false;
    const stop = () => { clearTimeout(wait); clearInterval(repeat); wait = repeat = null; };
    btn.addEventListener('pointerdown', () => {
      repeated = false;
      stop();
      wait = setTimeout(() => {
        let n = 0;
        repeat = setInterval(() => { repeated = true; stepDays(delta); n++; if (n === 8) { clearInterval(repeat); repeat = setInterval(() => stepDays(delta), 45); } }, 110);
      }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    // the click that ends a hold is not one more step
    btn.addEventListener('click', () => { if (repeated) { repeated = false; return; } stepDays(delta); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press is ours, not the OS menu's
  }
  holdToRepeat(document.getElementById('days-minus'), -1);
  holdToRepeat(document.getElementById('days-plus'), 1);
  daysSel.addEventListener('change', clampDays);
  daysSel.addEventListener('focus', () => daysSel.select());
  const presets = document.getElementById('days-presets');
  // looked up on each call: updateEndHint can run before this block has
  function paintPresets() {
    document.getElementById('days-presets')?.querySelectorAll('.days-preset').forEach((b) => b.classList.toggle('active', +b.dataset.days === +daysSel.value));
  }
  presets?.addEventListener('click', (e) => {
    const b = e.target.closest('.days-preset');
    if (!b) return;
    daysSel.value = b.dataset.days;
    clampDays();
    userTouched = true;
    scheduleSave();
  });

  // ---- draft autosave: leave mid-creation, come back, continue ----
  // v3 covers steps 1-3 only — the itinerary itself lives on the server from the
  // moment it's built, so there's nothing heavier to keep here anymore
  const DRAFT_KEY = 'tripmaker_plan_draft';
  let curStep = 1;
  let draftTimer = null;

  function saveDraft() {
    if (!userTouched) return;  // programmatic changes alone never create a draft
    // no destinations = no draft, period. Anything else (auto-title, notes) restores
    // nothing visible and causes the phantom "continued from draft" banner.
    if (!destinations.length) { localStorage.removeItem(DRAFT_KEY); return; }
    const draft = {
      v: 3,
      savedAt: Date.now(),
      step: curStep,
      destinations,
      title: titleInput.value,
      titleWasAutofilled,
      days: daysSel.value,
      start: tripStart,
      interests: [...selectedInterests],
      aiNotes: document.getElementById('ai-notes').value,
    };
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* storage full — skip */ }
  }
  function scheduleSave() { clearTimeout(draftTimer); draftTimer = setTimeout(saveDraft, 600); emitState(); }

  // Every change to the trip-in-the-making passes through scheduleSave, so this is
  // where the wizard tells whoever is listening what the trip looks like now — the
  // admin preview of the new creation flow (js/plan-magic.js) draws its live preview
  // from it. Nobody listening costs one event.
  function snapshot() {
    return {
      step: curStep,
      destinations: destinations.map((d) => ({ ...d, cc: ccFor(d) || null })),
      days: parseInt(daysSel.value, 10) || 1,
      start: tripStart,
      end: tripStart ? TRIPMAKER.isoDate(endDate()) : null,
      interests: typeof selectedInterests !== 'undefined' ? [...selectedInterests] : [],
      notes: document.getElementById('ai-notes').value.trim(),
      title: titleInput.value.trim(),
    };
  }
  function emitState() {
    try { document.dispatchEvent(new CustomEvent('plan:state', { detail: snapshot() })); } catch { /* still initialising */ }
  }
  function clearDraft() { clearTimeout(draftTimer); localStorage.removeItem(DRAFT_KEY); }

  // drafts exist only after REAL user interaction — programmatic pre-fills
  // (?dest= from the homepage search) must not silently create one
  let userTouched = false;
  const draftBanner = document.getElementById('draft-banner');
  ['panel-1', 'panel-2', 'panel-3'].forEach((id) => {
    const p = document.getElementById(id);
    const onInteract = () => {
      userTouched = true;
      draftBanner.hidden = true; // started working → stop nagging about the old draft
      scheduleSave();
    };
    p.addEventListener('input', onInteract);
    p.addEventListener('click', onInteract);
  });

  // ---- wizard navigation (1 יעדים · 2 תאריכים · 3 סגנון) ----
  const panels = {};
  for (let i = 1; i <= 3; i++) panels[i] = document.getElementById('panel-' + i);
  function goStep(n) {
    // where people stop inside the wizard. Steps are cheap to reach and the drop
    // between them is invisible in pageviews — /plan is a single URL.
    if (n !== curStep) {
      TRIPMAKER.track?.('plan_step', {
        step: n, from: curStep,
        destinations: destinations.length,
        days: parseInt(daysSel.value, 10) || null,
        dates_picked: !!tripStart,
      });
    }
    curStep = n;
    scheduleSave();
    Object.entries(panels).forEach(([k, p]) => { p.style.display = +k === n ? '' : 'none'; });
    document.querySelectorAll('.wp-step').forEach((s) => {
      const sn = +s.dataset.step;
      s.classList.toggle('active', sn === n);
      s.classList.toggle('done', sn < n);
    });
    // the chat (plan-chat.js) scrolls itself; jumping to the top would lose the question
    if (!document.documentElement.classList.contains('pc-on')) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.getElementById('to-step-2').onclick = () => {
    const err = document.getElementById('err-1');
    err.textContent = '';
    if (!destinations.length && destInput.value.trim()) {
      // typed but never picked — a raw string isn't a real place, so ask for a pick
      err.textContent = 'בחרו יעד מהרשימה שנפתחת כדי שנדע בדיוק לאן';
      searchDestinations();
      return;
    }
    if (!destinations.length) { err.textContent = 'לאן נוסעים? הוסיפו לפחות יעד אחד'; return; }
    goStep(2);
  };
  document.getElementById('back-to-1').onclick = () => goStep(1);
  document.getElementById('to-step-3').onclick = () => goStep(3);
  document.getElementById('back-to-2').onclick = () => goStep(2);

  // ---- style ----
  const aiStatus = document.getElementById('ai-status');

  const INTERESTS = ['🍜 אוכל ומסעדות', '🥾 טבע והליכות', '🏛️ היסטוריה ותרבות', '🖼️ אמנות ומוזיאונים',
    '🏖️ חופים וים', '🌃 חיי לילה', '🛍️ קניות', '👨‍👩‍👧 מתאים לילדים', '💰 תקציב נמוך',
    '💎 יוקרתי ומפנק', '📸 נקודות צילום', '🧗 אקסטרים וספורט', '☕ בתי קפה', '🎶 מוזיקה והופעות'];
  const selectedInterests = new Set();
  const interestRow = document.getElementById('interest-row');
  INTERESTS.forEach((label) => {
    const clean = label.replace(/^[^ ]+ /, ''); // interest text without the emoji
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'interest-chip'; b.textContent = label;
    b.onclick = () => {
      b.classList.toggle('selected');
      if (selectedInterests.has(clean)) selectedInterests.delete(clean);
      else selectedInterests.add(clean);
    };
    interestRow.appendChild(b);
  });

  // ---- create (as a draft) ----

  // the AI path: the trip is created empty, with the style answers kept for the planning
  // chat, and marked `autobuild`: it opens on the chat's build screen, which builds the
  // whole route at once from these answers and lands on the itinerary — the questions
  // (flights, areas) come after, as changes to a route the traveller can already see.
  // Before 2026-11-16 the chat asked first, and most people left before it built anything
  // (routes/plan.js openingMessage has the numbers).
  const aiBtn = document.getElementById('ai-full');
  const aiLabel = aiBtn.textContent;
  const goManualBtn = document.getElementById('go-manual');
  const goManualLabel = goManualBtn.textContent;
  // One press makes one trip. The press is taken here, before the guest is asked for: until
  // Dec 27 2026 the button answered only once the guest had arrived, so people pressed again.
  // It is given back when the save fails, and not when it worked: the page is leaving.
  let making = false;
  function take() {
    making = true;
    aiBtn.disabled = goManualBtn.disabled = true;
  }
  function giveBack() {
    making = false;
    document.documentElement.classList.remove('tm-boot');
    aiBtn.disabled = goManualBtn.disabled = false;
    aiBtn.textContent = aiLabel;
    goManualBtn.textContent = goManualLabel;
    document.dispatchEvent(new CustomEvent('plan:free')); // the buttons can be pressed again
  }
  // back from the trip page into this one as it was left (the back-forward cache):
  // the build screen it held up through the move is not this page's any more
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !making) return;
    savingTrip = false;
    giveBack();
  });
  aiBtn.onclick = async () => {
    if (making || savingTrip) return;
    making = true;
    // asked here, on the tap, and not over the build screen a page later
    if (!(await TRIPMAKER.askAi().catch(() => false))) {
      making = false;
      // not now: the chat offers the trip that needs no AI (js/plan-chat.js Q.ready). In the
      // plain wizard the empty trip already stands under this button.
      document.dispatchEvent(new CustomEvent('plan:ai-no'));
      return;
    }
    const show = () => {
      take();
      aiBtn.textContent = 'פותחים את התכנון…';
      // the build screen goes up in this very frame and stays through the move to the
      // trip page, which paints the same screen first (lib/build-boot.js): the chat is
      // never seen again between the tap and the build
      document.documentElement.classList.add('tm-boot');
    };
    const go = async () => {
      show();
      return saveDraftTrip(buildTripPayload([]), {
        plan_state: {
          interests: [...selectedInterests], notes: document.getElementById('ai-notes').value.trim(), mode: 'manual', autobuild: true,
          // the conversation with צפי, carried into the trip's chat (js/plan-chat.js)
          intake: typeof PlanChat !== 'undefined' && PlanChat && PlanChat.transcript ? PlanChat.transcript() : undefined,
          // the chat builds on the place alone and leaves the rest to the route (trip.js tuneCard)
          quick: typeof PlanChat !== 'undefined' && !!PlanChat,
        },
        path: 'ai',
      });
    };
    show();
    TRIPMAKER.track?.('trip_create_attempt', {
      path: 'ai', signed_in: TRIPMAKER.account(), guest: TRIPMAKER.isGuest(), destinations: destinations.length,
    });
    withIdentity(go, 'create_trip_ai');
  };

  // No wall here any more. A visitor without an account becomes a guest (lib/guest.js)
  // and the trip is theirs to plan; the account is asked for when the trip is saved
  // and shared. The wall comes back only if even a guest cannot be minted — the
  // server refusing, the network gone — because a trip has to belong to someone.
  function withIdentity(go, reason) {
    const save = () => go().then((left) => { if (!left) giveBack(); }, giveBack);
    TRIPMAKER.ensureIdentity().then(save, () => { giveBack(); openAuthModal(save, 'register', reason); });
  }

  // A one-country trip is built as areas — the ones the traveller ticked, or the ones
  // the AI broke the country into — and those areas ARE the trip: promoting them to
  // destinations is what gives the trip page its area badges and per-area AI scope.
  // The server reports them in `plan`, already ordered. Coordinates come from the
  // cities it names alongside each one: a region label on its own geocodes to nothing,
  // or worse — "קנטו" resolves to Cork, Ireland.
  async function regionDestinations(plan) {
    if (destinations.length !== 1 || !Array.isArray(plan) || plan.length < 2) return null;
    const base = destinations[0];
    if (plan.every((b) => b.area === base.name)) return null;
    const out = [];
    for (const b of plan) {
      const city = (b.cities || [])[0];
      const hit = city ? (await GEO.searchPlaces(city).catch(() => []))[0] : null;
      out.push({
        name: b.area,
        country: base.country || base.name,
        lat: hit ? hit.lat : base.lat, // the country centroid still beats no map at all
        lon: hit ? hit.lon : base.lon,
        cc: base.cc,
      });
    }
    return out;
  }

  // a trip made without AI keeps this cover, so it shows the destination itself
  // or its country (the same curated photos the trip page uses), not a stranger's road trip
  function destCover() {
    const P = typeof DEST_PHOTOS !== 'undefined' ? DEST_PHOTOS : null; // a top-level const, not on window
    const hit = P && destinations[0] && P.find(destinations[0]);
    return hit ? P.img(hit.id, 1200) : DEFAULT_COVER;
  }

  function buildTripPayload(builtItems) {
    const days = +daysSel.value;
    const start = tripStart;
    // the very day the calendar and the hint show — anything that round-trips
    // through toISOString() hands the server the day before, east of Greenwich
    const end = start ? TRIPMAKER.isoDate(endDate()) : null;
    if (!titleInput.value.trim()) autoTitle();
    return {
      title: titleInput.value.trim(),
      destinations,
      description: null, // the AI writes one when it builds the itinerary
      cover_image: destCover(), // swapped for the AI's pick at build time
      start_date: start, end_date: end, days,
      emoji: '🧭',
      items: builtItems.sort((a, b) => a.day_number - b.day_number || String(a.time_label || '').localeCompare(String(b.time_label || ''))),
    };
  }

  // POST the draft and move to the trip page — into the planning chat on the AI path.
  // A failed save keeps the payload for a retry that costs nothing. → true once the page
  // is on its way out; anything else and the visitor is still here, with a retry on screen.
  let savingTrip = false;
  // The press this trip comes from, named: when the answer to the save was lost on the way
  // and it is sent again, the server gives back the trip it already made (routes/trips.js)
  // instead of a second one. The same plan is the same press until a trip came of it.
  let press = null;
  const pressOf = (payload) => {
    const plan = JSON.stringify(payload);
    if (!press || press.plan !== plan) press = { plan, id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join('') };
    return press.id;
  };
  async function saveDraftTrip(payload, { plan_state = null, path = '' } = {}) {
    if (savingTrip) return;
    savingTrip = true;
    try {
      const trip = await TRIPMAKER.api('/api/trips', {
        method: 'POST', body: JSON.stringify({ ...payload, draft: true, plan_state, press: pressOf(payload) }),
      });
      press = null;
      // the far side of the wall. Compare against trip_create_attempt: the gap
      // between the two is exactly what the account requirement costs.
      // followed immediately by location.href — must not sit in a batch
      const fromShared = takeSharedOrigin();
      TRIPMAKER.trackNow?.('trip_created', {
        path, destinations: destinations.length,
        days: payload.days || null, dates_picked: !!tripStart, from_shared: fromShared,
        ai_declined: path !== 'ai' && TRIPMAKER.aiDeclined(),
      });
      if (fromShared) TRIPMAKER.trackNow?.('viewer_started_plan', { from: fromShared, path, days: payload.days || null });
      clearDraft();
      // the AI path lands in the conversation; the manual path asked for the opposite —
      // an empty trip to fill by hand — and gets the trip page itself
      // the trip page keeps its loader up until the build screen is on (trip.js
      // tmCurtainOff): the planning chat never shows for a split second first
      if (plan_state && plan_state.autobuild) { try { sessionStorage.setItem('tm_build_curtain', trip.share_code); } catch { /* the chat may show for a moment */ } }
      location.href = '/trip/' + trip.share_code + (path === 'ai' ? '#plan' : '');
      return true;
    } catch (e) {
      savingTrip = false;
      document.documentElement.classList.remove('tm-boot');
      aiStatus.className = 'ai-status error';
      // a name that is no place (lib/real-place.js): sending it again would get the same
      // answer, so it leaves the list and the traveller hears which one it was
      if (e.unreal) {
        for (let i = destinations.length - 1; i >= 0; i--) if (e.unreal.includes(destinations[i].name.trim())) removeDestination(i);
        aiStatus.textContent = e.message;
        if (!destinations.length) document.getElementById('err-1').textContent = e.message;
        document.dispatchEvent(new CustomEvent('plan:unreal', { detail: { message: e.message } }));
        return;
      }
      aiStatus.innerHTML = `⚠️ הטיול עוד לא נוצר (${TRIPMAKER.esc(e.message)}) ` +
        `<button type="button" class="btn btn-amber" id="retry-save">ניסיון נוסף</button>`;
      document.getElementById('retry-save').onclick = () => {
        aiStatus.textContent = 'יוצרים את הטיול…';
        saveDraftTrip(payload, { plan_state, path });
      };
    }
  }

  // manual path: same creation moment, just with an empty itinerary — stops are
  // added on the trip page itself, which is the only manual builder now
  goManualBtn.onclick = () => {
    if (making || savingTrip) return;
    const show = () => { take(); goManualBtn.textContent = 'יוצרים את הטיול…'; };
    const go = async () => { show(); return saveDraftTrip(buildTripPayload([]), { path: 'manual' }); };
    show();
    TRIPMAKER.track?.('trip_create_attempt', {
      path: 'manual', signed_in: TRIPMAKER.account(), guest: TRIPMAKER.isGuest(), destinations: destinations.length,
    });
    withIdentity(go, 'create_trip_manual');
  };

  // ---- saved draft: OFFER to continue (never auto-restore, never auto-nag) ----
  function applyDraft(draft) {
    destinations = (Array.isArray(draft.destinations) ? draft.destinations : []).filter((d) => d && d.name);
    renderChips();
    titleInput.value = draft.title || '';
    titleWasAutofilled = !!draft.titleWasAutofilled;
    daysSel.value = Math.min(Math.max(parseInt(draft.days, 10) || 4, 1), DATEPICKER.MAX_DAYS);
    tripStart = draft.start || null;
    if (tripStart) syncPickerToDays(); else datesPicker.set(null, null);
    updateEndHint();
    document.getElementById('ai-notes').value = draft.aiNotes || '';
    (Array.isArray(draft.interests) ? draft.interests : []).forEach((name) => selectedInterests.add(name));
    interestRow.querySelectorAll('.interest-chip').forEach((b) => {
      b.classList.toggle('selected', selectedInterests.has(b.textContent.replace(/^[^ ]+ /, '')));
    });
    const step = Math.min(Math.max(parseInt(draft.step, 10) || 1, 1), 3);
    if (step > 1) goStep(step);
    userTouched = true; // continuing a draft counts as an active session
  }

  (function offerDraft() {
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { /* corrupt */ }
    // v1/v2 drafts carried a step-4 itinerary that no longer exists here — purge them
    if (!draft || draft.v !== 3) { if (draft) clearDraft(); return; }
    if (Date.now() - (draft.savedAt || 0) > 14 * 24 * 60 * 60 * 1000) { clearDraft(); return; }
    const draftDests = (Array.isArray(draft.destinations) ? draft.destinations : []).filter((d) => d && d.name);
    if (!draftDests.length) { clearDraft(); return; } // orphan draft — purge silently
    const dTitle = (draft.title || '').trim() || draftDests.map((d) => d.name).join(' · ');
    document.getElementById('draft-banner-text').textContent = `✍️ יש טיוטה שמורה (${dTitle}) — להמשיך ממנה?`;
    draftBanner.hidden = false;
    document.getElementById('draft-continue').onclick = () => {
      draftBanner.hidden = true;
      applyDraft(draft);
    };
    document.getElementById('draft-reset').onclick = () => {
      clearDraft();
      draftBanner.hidden = true;
    };
  })();

  // ---- arrived from someone else's shared trip ----
  // The trip page's "plan my own" links say which trip sent this person (?from=CODE).
  // Kept for a day, so a planner who looks around first still counts: when their own
  // trip is created below, viewer_started_plan closes the share loop link by link.
  const FROM_SHARED_KEY = 'tm_from_shared';
  (function rememberSharedOrigin() {
    const params = new URLSearchParams(location.search);
    const from = params.get('from');
    if (params.get('utm_source') !== 'shared_trip' || !/^[0-9A-Za-z_-]{3,24}$/.test(from || '')) return;
    try { localStorage.setItem(FROM_SHARED_KEY, JSON.stringify({ code: from, ts: Date.now() })); } catch { /* counted by visit_source only */ }
  })();
  function takeSharedOrigin() {
    try {
      const v = JSON.parse(localStorage.getItem(FROM_SHARED_KEY) || 'null');
      localStorage.removeItem(FROM_SHARED_KEY);
      return v && Date.now() - v.ts < 864e5 ? v.code : null;
    } catch { return null; }
  }

  // ---- AI request from the homepage ----
  // sessionStorage keeps a potentially long free-text request out of the URL. The
  // resolved destinations become normal chips, while the original request becomes
  // builder notes so preferences and constraints survive destination extraction.
  (function applyHomepageIntake() {
    const params = new URLSearchParams(location.search);
    if (params.get('intake') !== '1') return;
    history.replaceState(null, '', '/plan');
    let intake = null;
    try {
      intake = JSON.parse(sessionStorage.getItem('tripmaker_plan_intake') || 'null');
      sessionStorage.removeItem('tripmaker_plan_intake');
    } catch {
      sessionStorage.removeItem('tripmaker_plan_intake');
    }
    const incoming = (Array.isArray(intake?.destinations) ? intake.destinations : [])
      .filter((d) => d && String(d.name || '').trim())
      .slice(0, 6);
    if (!incoming.length) return;

    clearDraft();
    draftBanner.hidden = true;
    destinations = [];
    incoming.forEach((d) => {
      const dest = {
        name: String(d.name).trim().slice(0, 80),
        country: d.country ? String(d.country).trim().slice(0, 60) : null,
        lat: null,
        lon: null,
      };
      addDestination(dest);
      fillCoords(dest);
    });
    document.getElementById('ai-notes').value = String(intake.prompt || '').trim().slice(0, 500);
    goStep(2);
  })();

  // ---- ?combo= from the homepage popular strip ----
  // A multi-country route picked as one tile: every country becomes a chip at once,
  // with the route's usual length and its own name, and we land on step 2 the way a
  // single pick does. The id is resolved from the same list the tile was drawn
  // from, so an unknown id (a hand-edited URL) just opens an empty wizard.
  (function applyComboParam() {
    const params = new URLSearchParams(location.search);
    const id = (params.get('combo') || '').trim().slice(0, 40);
    if (!id) return;
    history.replaceState(null, '', '/plan'); // one-shot, like ?dest=
    const combo = typeof POPULAR !== 'undefined' ? POPULAR.combo(id) : null;
    if (!combo || destinations.length) return;
    POPULAR.chips(combo.dests).forEach((d) => { addDestination(d); fillCoords(d); });
    titleInput.value = combo.title; // the route's name, still the traveller's to change
    titleWasAutofilled = true;
    daysSel.value = combo.days;
    clampDays();
    goStep(2);
  })();

  // a sentence, not a place: 4+ words, or a number with words ("5 ימים", "בני 48"),
  // or anything a place name never is (a full stop mid-text, a question)
  window.PlanText = {
    isSentence(t) {
      const s = String(t || '').trim();
      const words = s.split(/\s+/).filter(Boolean).length;
      return words >= 4 || (words >= 2 && /\d/.test(s)) || /[.?!؟]\s+\S/.test(s) || s.length > 40;
    },
  };

  // ---- ?dest= from the homepage search ----
  // A pick off the destination index (?cc= present, and ?country= for a city) is
  // trusted as-is: the chip appears instantly and we land on step 2, while
  // coordinates fill in quietly in the background. Free text goes through the API —
  // only an EXACT match may auto-fill; anything else just pre-fills the search box
  // and opens suggestions.
  (function applyDestParam() {
    const params = new URLSearchParams(location.search);
    const raw = (params.get('dest') || '').trim();
    const q = raw.slice(0, 60);
    const cc = (params.get('cc') || '').trim().toLowerCase().slice(0, 2);
    const country = (params.get('country') || '').trim().slice(0, 60);
    if (!q && !params.get('start')) return;
    history.replaceState(null, '', '/plan'); // one-shot: a reload shouldn't re-add it
    if (destinations.length) return;
    // ?start=YYYY-MM-DD&days=N — the holiday pages (lib/seo-holidays.js) open the wizard on
    // the holiday's own dates. A past or malformed date is dropped; the length still applies.
    const days = parseInt(params.get('days'), 10);
    const start = (params.get('start') || '').trim();
    if (days >= 1 && days <= DATEPICKER.MAX_DAYS) daysSel.value = days;
    if (/^\d{4}-\d{2}-\d{2}$/.test(start) && start >= TRIPMAKER.isoDate(new Date())) tripStart = start;
    if (days || tripStart) { clampDays(); userTouched = true; scheduleSave(); }
    // a whole sentence ("5 ימים בהונג קונג לזוג…") is a request, not a place name: it
    // goes to צפי as the traveller's first message (js/plan-chat.js reads it), who pulls
    // out the place, the days and the rest. Never a destination chip of its own.
    // The same for a short one no place answers to ("סופ״ש רומנטי ברומא"), typed in the box on
    // /ai-trip-planner; the homepage search draws the same line (isAiFallback in js/home.js).
    const known = !cc && typeof DESTINATIONS !== 'undefined' ? DESTINATIONS.search(raw, 1)[0] : null;
    if (!cc && (window.PlanText?.isSentence(raw) || (!known && /\S\s+\S/.test(raw)))) { window.PLAN_SEED = raw.slice(0, 480); return; }
    if (!q) return; // /days-off knows when, not where
    if (cc && /^[a-z]{2}$/.test(cc)) {
      // the country name comes from the same index that produced the code, so it is
      // only trusted when the two actually agree — a hand-edited URL falls back to
      // treating the destination as a country of its own
      const cn = country && COUNTRIES.ccByName(country) === cc ? country : q;
      const dest = { name: q, country: cn, lat: null, lon: null, cc };
      addDestination(dest);
      goStep(2); // dest-context line in the panel shows what was picked
      fillCoords(dest);
      return;
    }
    // a name typed exactly as the index has it is a pick, with no geocoder to wait for
    if (known && known.name === q) {
      const dest = { name: known.name, country: known.country || known.name, lat: null, lon: null, cc: known.cc };
      addDestination(dest);
      goStep(2);
      fillCoords(dest);
      return;
    }
    GEO.searchPlaces(q)
      .then((places) => {
        const exact = (places || []).find((p) => p.name.trim().toLowerCase() === q.toLowerCase());
        if (exact) {
          const country = exact.isCountry ? exact.name : exact.country;
          addDestination({ name: exact.name, country, lat: exact.lat, lon: exact.lon, cc: COUNTRIES.ccByName(country) });
          goStep(2); // dest-context line in the panel shows what was picked
        } else {
          destInput.value = q;
          searchDestinations();
        }
      })
      .catch(() => { destInput.value = q; });
  })();

  // the first thing on this page is a question with one box to answer it in — with a
  // mouse and nothing restored, the cursor is already there. Not on a phone: a
  // keyboard nobody asked for would cover the page before it was read.
  // the handle the new creation flow (js/plan-magic.js) drives the wizard by: the same
  // add a pick from the list does, and the same step change the buttons make
  window.PlanWizard = {
    snapshot,
    add(d) { addDestination(d); if (d.lat == null) fillCoords(d); },
    remove: removeDestination,
    goStep,
    // the conversation with צפי (js/plan-chat.js) answers the same questions in its own
    // widgets and free text; these are the same writes the panels' own controls make
    setDays(n) { daysSel.value = n; clampDays(); userTouched = true; scheduleSave(); },
    clearDates() { tripStart = null; datesPicker.set(null, null); updateEndHint(); userTouched = true; scheduleSave(); },
    setInterests(list) {
      selectedInterests.clear();
      (list || []).forEach((x) => selectedInterests.add(x));
      interestRow.querySelectorAll('.interest-chip').forEach((b) => {
        const label = (b.querySelector('.mg-il') || b).textContent.replace(/^[^ ]+ /, '').trim();
        b.classList.toggle('selected', selectedInterests.has(label) || selectedInterests.has(b.textContent.replace(/^[^ ]+ /, '').trim()));
      });
      userTouched = true;
      scheduleSave();
    },
    setNotes(text) { document.getElementById('ai-notes').value = String(text || '').slice(0, 500); userTouched = true; scheduleSave(); },
    touch() { userTouched = true; scheduleSave(); },
    interests: INTERESTS,
    hasDraft: () => !draftBanner.hidden,
    continueDraft: () => document.getElementById('draft-continue').click(),
    dropDraft: () => document.getElementById('draft-reset').click(),
    forgetDraft: clearDraft, // the trip was made another way (a ready route, js/plan-chat.js)
    draftLabel: () => document.getElementById('draft-banner-text').textContent,
  };

  renderChips();
  if (FINE_POINTER && curStep === 1 && !destinations.length && draftBanner.hidden) destInput.focus({ preventScroll: true });
})();
