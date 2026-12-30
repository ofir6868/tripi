// /plan as a conversation with Tzafi (צפי), the TripMaker compass.
//
// Before 2026-12-12 the wizard was three form panels and an "AI" button. Now the
// traveller plans WITH someone: Tzafi greets, asks one thing at a time, and each
// question comes with a small widget in the chat (destination search, calendar,
// day presets, who's coming, style tiles, budget) so the trip is set up in a few
// taps. Typing works too — one sentence ("a week in Greece with the kids") fills
// whatever it can, and Tzafi only asks what is still missing.
//
// This file is a SKIN, like plan-magic.js: plan.js still owns the state, the
// draft, the validation and the create call. The widgets are plan.js's own
// controls, moved into the chat (a moved node keeps its listeners), and the rest
// goes through window.PlanWizard. Who/pace/budget answers have no field of their
// own in plan.js, so they ride in the notes as tagged lines ("נוסעים: זוג") the
// planner reads, and come back from a draft the same way.
//
// Since 2026-12-14 Tzafi asks one thing: where. The moment a place is picked the
// trip is built — four days, no dates, unless a typed sentence said otherwise — and
// dates, who and budget are asked on the built route itself (trip.js tuneCard), as
// changes to a trip the traveller can already see. Before, a destination was followed
// by "זהו, ממשיכים" and four more questions (dates, who, style, budget) and a summary,
// and the walk on 2026-12-14 counted six taps between "Lisbon" and the first stop.
// The same rule as the wizard's autobuild (PLAYBOOK "המסלול קודם לשאלות"): first show,
// then ask.
const PlanChat = (() => {
  const html = document.documentElement;
  const shell = document.querySelector('.wizard-shell');
  const panel1 = document.getElementById('panel-1');
  // plan.html paints the chat before any script runs (class pc-on and the section are in
  // the markup); if the chat can't start, the plain wizard comes back instead of a chat
  // that never answers
  if (typeof PlanWizard === 'undefined' || typeof TRIPMAKER === 'undefined' || !shell || !panel1) {
    html.classList.remove('pc-on');
    document.querySelector('.pc-chat[data-static]')?.remove();
    return null;
  }

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EN = () => window.TM_LANG === 'en' || html.lang === 'en';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const FACE = '/img/tzafi/friend-face-2ffff6f0.webp';
  const SEND_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="m21 3-11 10"/></svg>';
  const EDIT_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';

  html.classList.add('pc-on');

  // ---------------------------------------------------------------- the controls

  const C = {
    picker: panel1.querySelector('.dest-picker'),
    inspo: panel1.querySelector('.mg-inspo'),
    err1: $('err-1'),
    to2: $('to-step-2'),
    dates: $('plan-dates'),
    hint: $('end-date-hint'),
    presets: $('days-presets'),
    stepper: document.querySelector('#panel-2 .stepper'),
    interests: $('interest-row'),
    title: $('f-title'),
    status: $('ai-status'),
    ai: $('ai-full'),
    manual: $('go-manual'),
  };
  // where a control waits while its question isn't on screen
  const dock = document.createElement('div');
  dock.className = 'pc-dock';
  dock.hidden = true;
  shell.append(dock);
  function park() {
    Object.values(C).forEach((el) => { if (el && el !== C.to2 && !dock.contains(el)) dock.append(el); });
  }

  // budget has a question of its own — its two tiles would only ask it twice
  const BUDGET_TILES = ['תקציב נמוך', 'יוקרתי ומפנק'];
  C.interests?.querySelectorAll('.interest-chip').forEach((b) => {
    if (BUDGET_TILES.some((t) => b.textContent.includes(t))) b.classList.add('pc-hide');
  });

  // ---------------------------------------------------------------- answers

  const WHO = [['🧍', 'לבד'], ['💑', 'זוג'], ['👯', 'חברים'], ['👨‍👩‍👧', 'משפחה עם ילדים'], ['🧑‍🤝‍🧑', 'קבוצה גדולה']];
  const PACE = [['🐢', 'רגוע ונינוח'], ['⚖️', 'מאוזן'], ['⚡', 'אינטנסיבי']];
  const BUDGET = [['💸', 'חסכוני'], ['👌', 'באמצע'], ['💎', 'מפנק']];
  const TAGS = { who: 'נוסעים', pace: 'קצב', budget: 'תקציב' };
  const pref = { who: '', pace: '', budget: '' };
  let base = ''; // the traveller's own words, for the planner
  let whenWord = ''; // a month or season they named, before any dates
  const done = { dest: false, when: false, days: false, who: false, style: false, budget: false };

  function writeNotes() {
    const tags = Object.keys(TAGS).filter((k) => pref[k]).map((k) => `${TAGS[k]}: ${pref[k]}`);
    PlanWizard.setNotes([...tags, base.trim()].filter(Boolean).join('\n'));
  }
  function readNotes(text) {
    const rest = [];
    String(text || '').split('\n').forEach((line) => {
      const m = /^(נוסעים|קצב|תקציב): (.+)$/.exec(line.trim());
      const key = m && Object.keys(TAGS).find((k) => TAGS[k] === m[1]);
      if (key) pref[key] = m[2]; else rest.push(line);
    });
    base = rest.join('\n').trim();
  }
  const emo = (list, label) => (list.find(([, l]) => l === label) || [''])[0];
  function setInterest(label, on) {
    const cur = new Set(PlanWizard.snapshot().interests);
    if (on) cur.add(label); else cur.delete(label);
    PlanWizard.setInterests([...cur]);
  }
  const daysLabel = (n) => (n === 1 ? 'יום אחד' : n > 10 ? `${n} יום` : `${n} ימים`); // Hebrew: "21 יום", not "21 ימים"
  function fmtDay(iso) {
    const d = typeof DATEPICKER !== 'undefined' ? DATEPICKER.parse(iso) : new Date(iso);
    return d ? d.toLocaleDateString(EN() ? 'en-GB' : 'he-IL', { day: 'numeric', month: 'short' }) : iso;
  }
  const place = (name) => (typeof DESTINATIONS !== 'undefined' && DESTINATIONS.displayName ? DESTINATIONS.displayName(name) : name);
  function destLine(snap) {
    return snap.destinations.map((d) => `${d.cc && typeof COUNTRIES !== 'undefined' ? COUNTRIES.flagHtml(d.cc) + ' ' : ''}${esc(place(d.name))}`).join(' · ');
  }
  function whenLine(snap) {
    if (snap.start && snap.end) return `${fmtDay(snap.start)} – ${fmtDay(snap.end)} · ${daysLabel(snap.days)}`;
    if (whenWord && !EN()) return `${daysLabel(snap.days)} · ${whenWord}`;
    return `${daysLabel(snap.days)} · עוד בלי תאריכים`;
  }


  // ---------------------------------------------------------------- the chat

  // the page's own copy (plan.html) is adopted as it is: the greeting and the first
  // question are already on screen, so they are not typed out a second time
  const painted = document.querySelector('.pc-chat[data-static]');
  const chat = painted || document.createElement('section');
  if (!painted) {
  chat.className = 'pc-chat';
  chat.setAttribute('aria-label', 'תכנון הטיול בשיחה עם צפי');
  chat.innerHTML = `
    <header class="pc-head">
      <span class="pc-av-wrap"><img class="pc-av" src="${FACE}" alt="" width="46" height="46"></span>
      <span class="pc-who"><b>צפי</b><small>עוזר AI לתכנון טיולים</small></span>
    </header>
    <button type="button" class="pc-live" hidden aria-label="לתצוגת הטיול שנבנה">
      <span class="pc-live-img" aria-hidden="true"></span>
      <span class="pc-live-txt"><b></b><small></small></span>
      <span class="pc-live-vibes" aria-hidden="true"></span>
    </button>
    <div class="pc-log" role="log" aria-live="polite" aria-relevant="additions"></div>
    <form class="pc-compose" autocomplete="off">
      <input type="text" maxlength="300" enterkeyhint="send" placeholder="כתבו לצפי… למשל: שבוע ביוון עם הילדים" aria-label="הודעה לצפי">
      <button type="submit" class="pc-send" aria-label="שליחה לצפי">${SEND_SVG}</button>
    </form>`;
  panel1.before(chat);
  }
  const log = chat.querySelector('.pc-log');
  const form = chat.querySelector('.pc-compose');
  const input = form.querySelector('input');


  // On a phone the top of the page belongs to the globe (plan-magic.js): Tzafi's opening
  // lines must not scroll it away before the traveller has even looked at it. Nothing
  // here moves the page until they do something themselves — a touch, a key, a scroll;
  // the composer is pinned in sight below the greeting, so they can start right away.
  // (2026-12-14: on a slow phone the page slid down to the chat while the globe was
  // still loading, and the globe was never seen.)
  let handsOn = matchMedia('(min-width: 1000px)').matches;
  if (!handsOn) {
    const kinds = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    const on = () => { handsOn = true; kinds.forEach((k) => removeEventListener(k, on, true)); };
    kinds.forEach((k) => addEventListener(k, on, { capture: true, passive: true }));
    // ...and then the page does go down to the chat, on its own, once the globe has had
    // its moment: it fades in, plays for a little under two seconds, and the page glides
    // down to Tzafi's question (Ofir, Dec 14: delay it, don't drop it). A slow globe gets
    // seven seconds at most; a traveller who already touched, typed or scrolled is left
    // where they are.
    let glided = false;
    const glide = () => {
      if (glided || handsOn || scrollY > 40) return;
      glided = true;
      const q = chat.querySelector('[data-q="dest"]') || log.lastElementChild;
      const target = q?.closest('.pc-msgs')?.lastElementChild || q;
      handsOn = true;
      reveal(target, q);
      handsOn = false;
    };
    const after = (ms) => setTimeout(glide, ms);
    document.addEventListener('plan:globe-ready', () => after(1800), { once: true });
    after(7000);
  }

  // While the page is up at the globe watching a route being drawn (tourGlobe below),
  // nothing scrolls it back down; what would have been revealed waits for the way back.
  let touring = false;
  let pending = null;

  // keep what's new in view, above the composer — never past the question it answers
  function reveal(el, top = null) {
    if (touring) { if (el) pending = [el, top]; return; }
    if (!el || !el.isConnected || !handsOn) return;
    const r = el.getBoundingClientRect();
    const t = (top && top.isConnected ? top : el).getBoundingClientRect().top;
    const bottomGap = form.getBoundingClientRect().height + 18;
    // on phones the trip strip is pinned under the header: the question has to stop
    // below it, or Tzafi's "who's coming?" sits hidden behind the strip
    const strip = document.querySelector('.pc-live');
    const stripH = strip && !strip.hidden && !strip.classList.contains('is-tucked') ? strip.getBoundingClientRect().height : 0;
    const clearTop = stripH ? 74 + stripH + 14 : 86;
    const by = Math.min(r.bottom - (innerHeight - bottomGap), t - clearTop);
    if (by > 4) window.scrollBy({ top: by, behavior: REDUCED ? 'auto' : 'smooth' });
  }

  function tzafiGroup() {
    const last = log.lastElementChild;
    if (last && last.classList.contains('pc-tz')) return last.querySelector('.pc-msgs');
    const row = document.createElement('div');
    row.className = 'pc-row pc-tz';
    row.innerHTML = `<img class="pc-mini" src="${FACE}" alt="" width="30" height="30"><div class="pc-msgs"></div>`;
    log.append(row);
    return row.querySelector('.pc-msgs');
  }
  // what was said, in order, for the trip's own chat: the build hands it over and the
  // conversation carries on there (routes/plan.js openingMessage) instead of starting again
  const transcript = [];
  const plain = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
  function record(role, h) {
    const text = plain(h);
    if (!text) return;
    const last = transcript[transcript.length - 1];
    // Tzafi's consecutive lines are one message there, as they are one group here
    if (last && last.role === role && role === 'ai' && last.text.length + text.length < 380) last.text += '\n' + text;
    else transcript.push({ role, text: text.slice(0, 400) });
    if (transcript.length > 24) transcript.shift();
  }
  let started = false;
  async function typeOut(text, { quiet = false } = {}) {
    const g = tzafiGroup();
    const p = document.createElement('p');
    p.className = 'pc-b';
    if (started && !REDUCED) {
      p.classList.add('pc-typing');
      p.innerHTML = '<i></i><i></i><i></i>';
      p.setAttribute('aria-hidden', 'true');
      g.append(p);
      reveal(p);
      await sleep(Math.min(420 + text.length * 9, 1100));
      p.classList.remove('pc-typing');
      p.removeAttribute('aria-hidden');
    } else g.append(p);
    p.innerHTML = text;
    if (!quiet) record('ai', text);
    reveal(p);
    return p;
  }
  // everything Tzafi says goes through one queue, so messages never interleave
  let queue = Promise.resolve();
  const later = (fn) => { queue = queue.then(fn).catch((e) => console.error(e)); return queue; };
  // (a line that depends on what is being fetched is a function, asked when its turn comes)
  const say = (...texts) => later(async () => { for (const t of texts) await typeOut(typeof t === 'function' ? t() : t); });

  function userSays(htmlStr) {
    const row = document.createElement('div');
    row.className = 'pc-row pc-me';
    row.innerHTML = `<p class="pc-b">${htmlStr}</p>`;
    record('user', htmlStr);
    log.append(row);
    reveal(row);
  }

  // ---------------------------------------------------------------- questions

  let current = null;
  let widget = null;
  let askId = 0;
  let mountedOnce = false;
  let destBase = 0; // how many places the trip held when "where?" was put
  function dropWidget() {
    stopCountdown();
    park();
    if (widget) {
      // the widget was all the row still showed (a question asked again has no text, and
      // the greeting above the first one folds away once a place is named): the row goes
      // with it, or Tzafi's face stays behind with nothing beside it
      const g = widget.parentElement;
      widget.remove();
      if (g && ![...g.children].some((c) => !c.hidden && !c.classList.contains('pc-fold'))) g.closest('.pc-tz')?.remove();
    }
    widget = null;
  }
  function chips(list, cls = '') {
    return `<div class="pc-chips ${cls}">${list.map(([e, l]) => `<button type="button" class="pc-chip" data-v="${esc(l)}">${e ? `<span aria-hidden="true">${e}</span> ` : ''}${esc(l)}</button>`).join('')}</div>`;
  }
  function mountWidget(build) {
    const g = tzafiGroup();
    const w = document.createElement('div');
    w.className = 'pc-w';
    g.append(w);
    widget = w;
    build(w);
    requestAnimationFrame(() => {
      // the first question shows on load: leave the page where it is if it's already in sight
      const first = !mountedOnce;
      mountedOnce = true;
      if (first && w.getBoundingClientRect().top < innerHeight * 0.7) return;
      reveal(w, w.previousElementSibling);
    });
    return w;
  }

  // The build starts only on a tap of its button. It used to start by itself: a bar
  // filled on the button and the trip took off when it was full (a 3.4s clock after a
  // place was tapped). On 2026-12-14 the owner called that the opposite of good UX, the
  // step moving on without anyone asking, so there is no clock any more.
  //
  // What stays is a nudge: when the button has waited 6s with nobody touching the
  // page, it pulses softly and one quiet line under it says it is ready. Nothing
  // moves and nothing starts; any touch, key or scroll calls it off.
  const NUDGE_MS = 6000;
  let nudge = null; // { timer, shown }
  function stopCountdown() {
    if (!nudge) return;
    clearTimeout(nudge.timer);
    nudge.timer = null;
  }
  function clearNudge() {
    stopCountdown();
    C.ai?.classList.remove('is-nudge');
    C.ai?.parentElement?.querySelector('.pc-nudge')?.remove();
  }
  function armNudge() {
    stopCountdown();
    const id = askId;
    nudge = nudge && nudge.ask === id ? nudge : { ask: id, shown: false };
    if (nudge.shown) return; // once per ask: a second nudge is nagging
    nudge.timer = setTimeout(() => {
      if (id !== askId || current !== 'launch' || document.hidden || !C.ai || C.ai.disabled) return;
      nudge.shown = true;
      // the glow alone: צפי already said "אפשר לבנות" just above, a line under the
      // button would only say it again (ux-rules R16)
      C.ai.classList.add('is-nudge');
      TRIPMAKER.track?.('build_nudge_shown', { days: PlanWizard.snapshot().days });
    }, NUDGE_MS);
  }
  // any sign of life restarts the wait (until the nudge has been shown once)
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((ev) =>
    addEventListener(ev, () => { if (current === 'launch' && nudge && !nudge.shown) armNudge(); }, { capture: true, passive: true }));
  addEventListener('scroll', () => { if (current === 'launch' && nudge && !nudge.shown) armNudge(); }, { passive: true });
  C.ai?.addEventListener('click', () => {
    if (current !== 'launch' && current !== 'ready') return;
    const nudged = !!(nudge && nudge.shown);
    TRIPMAKER.track?.('build_started', { source: current === 'ready' ? 'after-no' : nudged ? 'nudge-tap' : 'tap', days: PlanWizard.snapshot().days });
    clearNudge();
  });

  // The day chips fit the trip (Ofir, Dec 14: three countries "won't be over in two
  // weeks"): a city is a short break, a country a week or two, several countries a long
  // trip. The default is set only while the traveller hasn't chosen a length themselves.
  let daysChosen = false;
  // how far the trip is from home (Tel Aviv): a whole country across the world is not a
  // five-day trip, and a city a long flight away is not a weekend (Dec 15: the chips are
  // the likeliest answer, "10 ימים / שבועיים / 3 שבועות" for Thailand)
  // within a short flight: Europe, the Mediterranean, the Caucasus, the Gulf
  const NEAR_CC = new Set('al ad am at az ba be bg by ch cy cz de dk ee eg es fi fo fr gb ge gr hr hu ie is it jo li lt lu lv ma mc md me mk mt nl no pl pt ro rs se si sk sm tn tr ua va xk ae bh qa om sa'.split(' '));
  function farFromHome(ds) {
    const R = Math.PI / 180;
    return ds.some((d) => {
      const lat = d.lat == null ? NaN : +d.lat, lon = d.lon == null ? NaN : +d.lon;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        const cc = String(d.cc || (d.country && typeof COUNTRIES !== 'undefined' && COUNTRIES.ccByName ? COUNTRIES.ccByName(d.country) : '') || '').toLowerCase();
        return !!cc && !NEAR_CC.has(cc);
      }
      const a = Math.sin((lat - 32.08) * R / 2) ** 2 + Math.cos(32.08 * R) * Math.cos(lat * R) * Math.sin((lon - 34.78) * R / 2) ** 2;
      return 12742 * Math.asin(Math.sqrt(a)) > 4000;
    });
  }
  function dayScale(snap) {
    const ds = snap.destinations;
    const countries = new Set(ds.map((d) => d.cc || d.country || d.name)).size;
    const wholeCountry = ds.some((d) => d.kind === 'country' || (d.country && d.name === d.country));
    const far = farFromHome(ds);
    if (countries >= 3) return { list: [14, 30, 60, 120, 180], def: 21 };
    if (countries === 2) return { list: [10, 14, 21, 30, 60], def: 14 };
    if (wholeCountry || ds.length >= 3) return far ? { list: [7, 10, 14, 21, 30], def: 14 } : { list: [5, 7, 10, 14, 21], def: 7 };
    if (ds.length === 2) return far ? { list: [5, 7, 10, 14, 21], def: 10 } : { list: [4, 5, 7, 10, 14], def: 7 };
    return far ? { list: [4, 5, 7, 10, 14], def: 7 } : { list: [2, 3, 4, 5, 7], def: 4 };
  }
  // a chip says a length the way people say it: שבוע, שבועיים, חודש
  const chipDays = (n) => ({ 7: 'שבוע', 14: 'שבועיים', 21: '3 שבועות', 30: 'חודש', 45: 'חודש וחצי', 60: 'חודשיים', 90: '3 חודשים', 120: '4 חודשים', 180: 'חצי שנה', 365: 'שנה' }[n] || daysLabel(n));

  function moreDest() {
    done.dest = false;
    userSays('רגע, עוד יעד');
    ask('dest', { lead: ['בטח, לאן עוד?'], again: true });
  }
  const Q = {
    dest: {
      text: () => 'לאן טסים?',
      build(w) {
        w.append(C.picker);
        if (C.inspo) w.append(C.inspo);
        w.append(C.err1);
        // back here for one more place: the ones already picked can go as they are
        if (PlanWizard.snapshot().destinations.length) {
          w.insertAdjacentHTML('beforeend', '<div class="pc-actions"><button type="button" class="btn btn-amber pc-go">בונים את המסלול</button></div>');
          w.querySelector('.pc-go').onclick = () => C.to2.click();
        }
        setTimeout(() => { if (matchMedia('(min-width: 1000px)').matches) $('f-dest-search')?.focus({ preventScroll: true }); }, 60);
      },
    },
    launch: {
      // nothing starts by itself: Tzafi says what the button does, and waits for it
      // "a week in Sicily" already said how long: the length is not asked back, only shown to change
      text: () => (daysChosen
        ? 'אפשר לבנות. תאריכים, מי נוסע ותקציב נסדר אחר כך, על המסלול עצמו.'
        : 'כמה ימים יש לכם? תאריכים, מי נוסע ותקציב נסדר אחר כך, על המסלול עצמו.'),
      build(w) {
        const scale = dayScale(PlanWizard.snapshot());
        if (!daysChosen && PlanWizard.snapshot().days !== scale.def) PlanWizard.setDays(scale.def);
        const days = PlanWizard.snapshot().days;
        const list = [...new Set([...scale.list, days])].sort((a, b) => a - b);
        w.insertAdjacentHTML('beforeend', `<div class="pc-sub">כמה ימים?</div>
          <div class="pc-chips pc-days">${list.map((n) => `<button type="button" class="pc-chip${n === days ? ' is-on' : ''}" data-n="${n}">${esc(chipDays(n))}</button>`).join('')}<label class="pc-chip pc-days-other"><input type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" enterkeyhint="done" placeholder="אחר" aria-label="מספר ימים אחר (עד שנה)"><span class="pc-days-unit" aria-hidden="true">ימים</span></label></div>`);
        const chips = [...w.querySelectorAll('.pc-days .pc-chip')];
        const other = w.querySelector('.pc-days-other');
        const box = other.querySelector('input');
        const pick = (el) => chips.forEach((x) => x.classList.toggle('is-on', x === el));
        chips.filter((b) => b.dataset.n).forEach((b) => {
          b.onclick = () => {
            PlanWizard.setDays(+b.dataset.n);
            daysChosen = true;
            box.value = ''; other.classList.remove('has-n');
            pick(b);
          };
        });
        // any number of days, typed in place of the last chip (Ofir, Dec 15): the same
        // row, the phone's number pad, up to a year like the server's own limit
        box.oninput = () => {
          box.value = box.value.replace(/\D/g, '').slice(0, 3);
          const n = Math.min(parseInt(box.value, 10) || 0, DATEPICKER.MAX_DAYS);
          other.classList.toggle('has-n', n > 0);
          if (!n) return;
          PlanWizard.setDays(n);
          daysChosen = true;
          pick(other);
        };
        box.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } };
        box.onblur = () => {
          const n = parseInt(box.value, 10) || 0;
          if (n > DATEPICKER.MAX_DAYS) box.value = String(DATEPICKER.MAX_DAYS);
          if (!n) { box.value = ''; other.classList.remove('has-n'); }
        };
        w.append(C.status, C.ai);
        clearNudge();
        nudge = null;
        TRIPMAKER.track?.('build_button_shown', { days: PlanWizard.snapshot().days });
        requestAnimationFrame(armNudge);
        const row = document.createElement('div');
        row.className = 'pc-launch-more';
        row.insertAdjacentHTML('beforeend', '<button type="button" class="pc-skip pc-more">＋ רגע, עוד יעד</button>');
        // "או טיול ריק שבונים לבד" is gone from here (Ofir, Dec 14): Tzafi builds the trip
        w.append(row);
        row.querySelector('.pc-more').onclick = moreDest;
      },
    },
    // After "לא עכשיו" on the AI sheet. The build button alone asked the same thing again:
    // one visitor said no to it seven times in two hours and left with nothing (Dec 28 2026).
    // So the trip that needs no AI comes first: the guides' own routes for the places they
    // chose, which open at once, and an empty trip where no guide goes there. The AI stays
    // one quiet line, for whoever meant "not yet": it is never asked again by itself.
    ready: {
      load: () => readyRoutes().then((r) => { routes = r; }),
      text: () => (!routes.length ? 'אין בעיה, בלי AI. פותחים טיול ריק, ומוסיפים אליו מה שרוצים.'
        : routes.length > 1 ? 'אין בעיה, בלי AI. יש לי מסלולים מוכנים:'
          : `אין בעיה, בלי AI. יש לי מסלול מוכן ${toPlace(routes[0].name)}:`),
      build(w) {
        const one = routes.length === 1;
        w.innerHTML = `
          ${routes.length ? `<div class="pc-routes">${routes.map((r) => `
            <button type="button" class="pc-route" data-slug="${esc(r.slug)}">
              <span class="pc-route-img"${r.photo ? ` style="background-image:url('${esc(r.photo)}')"` : ''} aria-hidden="true"></span>
              <span class="pc-route-txt"><b>${esc(r.name)} · ${daysLabel(r.days)}</b><small>${r.places.map(esc).join(' · ')}</small></span>
              ${one ? '' : GO_SVG}
            </button>`).join('')}</div>` : ''}
          ${routes.length > 1 ? '' : `<button type="button" class="btn btn-amber pc-ready-go" data-do="${one ? 'route' : 'empty'}">${one ? 'לפתוח את המסלול' : 'לפתוח טיול ריק'}</button>`}
          <div class="pc-launch-more">
            ${routes.length ? '<button type="button" class="pc-skip" data-do="empty">טיול ריק</button>' : '<button type="button" class="pc-skip" data-do="dest">＋ עוד יעד</button>'}
            ${TRIPMAKER.asksAi ? '<button type="button" class="pc-skip" data-do="ai">לבנות עם AI</button>' : ''}
          </div>`;
        w.append(C.status);
        const free = () => { w.classList.remove('is-off'); w.querySelectorAll('.is-busy').forEach((b) => b.classList.remove('is-busy')); };
        const hold = (b) => { C.status.textContent = ''; C.status.className = 'ai-status'; w.classList.add('is-off'); b.classList.add('is-busy'); };
        const chose = (choice, more = {}) => TRIPMAKER.trackNow?.('ai_declined_choice', { choice, routes: routes.length, ...more });
        w.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b || w.classList.contains('is-off') || !(b.dataset.do || b.dataset.slug)) return;
          const act = b.dataset.do || 'route';
          if (act === 'route') {
            const slug = b.dataset.slug || routes[0].slug;
            hold(b);
            chose('guide', { guide: slug });
            TRIPMAKER.openReadyTrip('guides', slug, 'plan').then(PlanWizard.forgetDraft, (err) => {
              free();
              C.status.className = 'ai-status error';
              C.status.textContent = err.message;
            });
          } else if (act === 'empty') {
            hold(b);
            chose('empty');
            C.manual.click(); // js/plan.js makes it, and says so here if it could not
          } else if (act === 'dest') moreDest();
          else {
            chose('ai');
            // the days were never asked when the "no" came to a typed message: they are asked now
            if (launchSaid) C.ai.click(); else ask('launch');
          }
        });
        freeReady = free;
        TRIPMAKER.track?.('ai_declined_offer', { routes: routes.length, guides: routes.map((r) => r.slug).join(','), destinations: PlanWizard.snapshot().destinations.length });
      },
    },
  };
  const STEP_OF = { dest: 1, launch: 3, ready: 3 };
  const GO_SVG = '<svg class="ic pc-route-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  let freeReady = () => {};
  document.addEventListener('plan:free', () => freeReady());
  addEventListener('pageshow', (e) => { if (e.persisted) freeReady(); }); // back from the trip
  document.addEventListener('plan:ai-no', () => { if (current !== 'ready' && done.dest) ask('ready'); });

  // the ready routes for the places chosen (routes/guide-trips.js), asked for as the AI
  // sheet opens so they are here when it closes. None on the English site: they are written
  // in Hebrew. A slow or failed answer is the empty trip.
  let routes = [];
  let routesFor = { key: null, got: null };
  function readyRoutes() {
    if (EN()) return Promise.resolve([]);
    const key = new URLSearchParams(PlanWizard.snapshot().destinations.map((d) => ['d', `${d.name}|${d.country || ''}`])).toString();
    if (routesFor.key !== key) {
      const got = fetch(`/api/guides/ready?${key}`).then((r) => r.json()).then((r) => (Array.isArray(r.routes) ? r.routes : []));
      routesFor = { key, got: Promise.race([got, sleep(4000).then(() => [])]).catch(() => { routesFor.key = null; return []; }) };
    }
    return routesFor.got;
  }
  C.ai?.addEventListener('click', () => { if (!TRIPMAKER.aiOk()) readyRoutes(); });
  const toPlace = (name) => (typeof DESTINATIONS !== 'undefined' && DESTINATIONS.tripPhrase ? DESTINATIONS.tripPhrase(name).replace(/^טיול /, '') : `ל${name}`);

  let launchSaid = false; // "מוכן לבנות…" was said once: after "רגע, עוד יעד" only the reaction and the card come back
  let paintedQ = false; // "לאן נוסעים?" is already on screen (plan.html) and not yet followed up
  function ask(phase, { lead = [], again = false } = {}) {
    dropWidget();
    current = phase;
    // one box to type in at a time: while "לאן טסים?" is open, its own box (places as
    // you type, a sentence goes to צפי, js/plan.js) is it, and the composer waits for
    // the next question (weak-screens 1: two boxes asked for the destination at once)
    chat.classList.toggle('pc-ask-dest', phase === 'dest');
    const id = ++askId;
    const step = STEP_OF[phase];
    // what's already picked is set aside BEFORE the step changes: goStep announces the
    // state at once, and with the old count still here the places already chosen read
    // as a new pick and were answered again on their own (Ofir, Dec 14: "רגע, עוד יעד"
    // replayed the same three countries)
    if (phase === 'dest') destBase = PlanWizard.snapshot().destinations.length;
    if (PlanWizard.snapshot().step !== step && !(phase === 'dest' && PlanWizard.snapshot().step === 1)) PlanWizard.goStep(step);
    // the same question after a message that didn't answer it: the widget comes back
    // under the reply, without asking it all over again
    const shown = phase === 'dest' && paintedQ && !again;
    paintedQ = false;
    const told = phase === 'launch' && launchSaid;
    if (phase === 'launch') launchSaid = true;
    if (Q[phase].load) later(() => Q[phase].load());
    say(...lead, ...(again || shown || told ? [] : [Q[phase].text]));
    later(() => { if (id === askId) mountWidget(Q[phase].build); });
  }
  function next(lead = [], { reask = false } = {}) {
    // someone with no AI (a no in the app, or switched off in the settings) is not put before its button again
    const phase = !done.dest ? 'dest' : TRIPMAKER.aiDeclined(864e5) ? 'ready' : 'launch';
    // the same question again after a reply that answered it (or part of it): only the
    // reply and the widget, never the same bubble twice
    ask(phase, { lead, again: !reask && phase === current && lead.length > 0 });
  }

  // ---------------------------------------------------------------- answering

  function answerDest() {
    if (current !== 'dest') return;
    const snap = PlanWizard.snapshot();
    if (!snap.destinations.length) return;
    offerDone();
    done.dest = true;
    dropWidget();
    userSays(destLine(snap));
    next([reactDest(snap)]);
  }
  function reactDest(snap) {
    const n = snap.destinations.length;
    if (n > 1) return `${n} יעדים בטיול אחד. אני אוהב טיולים כאלה.`;
    const name = snap.destinations[0].name;
    const phrase = typeof DESTINATIONS !== 'undefined' && DESTINATIONS.tripPhrase ? DESTINATIONS.tripPhrase(name) : name;
    return `${phrase}. בחירה טובה.`;
  }

  // ---------------------------------------------------------------- the trip, live (phones)
  // On a phone the preview card sits above the conversation, out of sight once you
  // scroll down to chat. A slim strip pinned at the top of the chat keeps the trip
  // that's being built in view; a tap goes back up to the full card.
  const live = chat.querySelector('.pc-live');
  const liveImg = live.querySelector('.pc-live-img');
  // It floats under the header (fixed — so it lives on <body>: the chat's glass
  // backdrop would pin a fixed child to the chat) and only while the preview card it
  // stands for is out of sight: with both on screen it was the same card twice, and in
  // the chat's flow it pushed the conversation down (Ofir, Dec 14).
  if (!matchMedia('(min-width: 1000px)').matches) {
    document.body.append(live);
    const card = document.querySelector('.mg-preview');
    if (card && 'IntersectionObserver' in window) {
      live.classList.add('is-tucked');
      new IntersectionObserver(([e]) => live.classList.toggle('is-tucked', e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' }).observe(card);
    }
  }
  const ICON_OF = Object.fromEntries((PlanWizard.interests || []).map((x) => { const i = x.indexOf(' '); return [x.slice(i + 1), x.slice(0, i)]; }));
  let liveSig = '';
  function renderLive() {
    const snap = PlanWizard.snapshot();
    live.hidden = !snap.destinations.length;
    if (live.hidden) return;
    const who = pref.who ? ` · ${pref.who}` : '';
    const sig = JSON.stringify([snap.destinations.map((d) => d.name), snap.days, snap.start, snap.end, snap.interests, pref, whenWord]);
    if (sig === liveSig) return;
    const first = !liveSig;
    liveSig = sig;
    live.querySelector('b').innerHTML = destLine(snap);
    live.querySelector('small').textContent = whenLine(snap) + who;
    live.querySelector('.pc-live-vibes').textContent = ''; // the line says it in words; no emoji strip
    if (!first) { live.classList.remove('is-bump'); void live.offsetWidth; live.classList.add('is-bump'); }
  }
  function liveCover() {
    const imgs = document.querySelectorAll('.mg-cover-imgs img');
    const src = imgs.length ? imgs[imgs.length - 1].currentSrc || imgs[imgs.length - 1].src : '';
    liveImg.style.backgroundImage = src ? `url("${src.replace(/"/g, '%22')}")` : '';
  }
  const coverBox = document.querySelector('.mg-cover-imgs');
  if (coverBox && typeof MutationObserver !== 'undefined') new MutationObserver(liveCover).observe(coverBox, { childList: true });
  live.addEventListener('click', () => {
    const card = document.querySelector('.mg-preview') || document.querySelector('.wizard-shell');
    card?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  });
  document.addEventListener('plan:state', () => requestAnimationFrame(renderLive));

  // ---------------------------------------------------------------- once a place is chosen
  // Tzafi's hello and "where to?" have done their job once there is a destination: they
  // fold away (smoothly — they are above the reader, nothing jumps) and the chat starts
  // at the traveller's own choice (Ofir, Dec 14).
  const greet = [...(log.querySelector('.pc-row.pc-tz')?.querySelectorAll(':scope .pc-msgs > .pc-b') || [])].slice(0, 2);
  let greetGone = false;
  function foldGreeting(animate) {
    if (greetGone || !greet.length) return;
    greetGone = true;
    const row = greet[0].closest('.pc-row');
    const targets = () => {
      const rest = [...row.querySelector('.pc-msgs').children].filter((c) => !greet.includes(c));
      return rest.length ? greet : [row];
    };
    const fold = (els) => els.forEach((el) => {
      if (!animate || REDUCED) { el.hidden = true; return; }
      el.style.height = `${el.offsetHeight}px`;
      el.style.overflow = 'hidden';
      void el.offsetHeight;
      el.classList.add('pc-fold');
      el.addEventListener('transitionend', () => { el.hidden = true; el.classList.remove('pc-fold'); el.style.height = ''; }, { once: true });
      setTimeout(() => { el.hidden = true; }, 700);
    });
    fold(targets());
  }

  // On a phone the globe is up above the chat: a destination chosen down here would
  // draw its route out of sight. So the page goes up to watch the line fly from home to
  // the place, then back down to Tzafi's next question (Ofir, Dec 14: "שיעלה כדי להציג את
  // האפקט… וירד חזרה לצ'אט"). A touch, a key or a scroll on the way cancels the return
  // and leaves the page where it is; the same places never take the trip twice.
  const keyOf = (snap) => snap.destinations.map((d) => d.name).join('|');
  let lastKey = keyOf(PlanWizard.snapshot());
  if (lastKey) foldGreeting(false);
  let toured = new Set(lastKey ? [lastKey] : []);
  function tourGlobe() {
    if (matchMedia('(min-width: 1000px)').matches || REDUCED) return;
    if (document.querySelector('.mg-stage.is-flat')) return; // no globe, no route to watch
    touring = true;
    pending = null;
    const t0 = performance.now();
    let back = 0;
    const stop = () => {
      touring = false;
      kinds.forEach((k) => removeEventListener(k, cancel, true));
      document.removeEventListener('plan:globe-settled', settled);
      clearTimeout(back);
    };
    const kinds = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    const cancel = () => { stop(); pending = null; };
    setTimeout(() => kinds.forEach((k) => addEventListener(k, cancel, { capture: true, passive: true })), 200);
    if (scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' });
    const home = () => {
      const p = pending;
      stop();
      handsOn = true;
      const target = p?.[0] && p[0].isConnected ? p : [log.lastElementChild, null];
      reveal(...target);
      pending = null;
    };
    // the camera glides for ~2.6s and the route draws on the way (plan-magic.js); the page
    // goes back down once the view there is drawn in full and has been seen for a moment,
    // not on a clock that left while the sharp picture was still coming in (Ofir, Dec 15:
    // "השכבה באיכות נטענת לאט… ומיד חזרה למטה"). A globe that never says so: 8s at most.
    const settled = () => {
      clearTimeout(back);
      const gone = performance.now() - t0;
      back = setTimeout(home, Math.min(Math.max(1000, 3300 - gone), Math.max(0, 8000 - gone)));
    };
    document.addEventListener('plan:globe-settled', settled, { once: true });
    back = setTimeout(home, 8000);
  }
  document.addEventListener('plan:state', (e) => {
    const key = keyOf(e.detail);
    if (!key || key === lastKey) { lastKey = key; return; }
    const first = !lastKey;
    lastKey = key;
    foldGreeting(true);
    // the first places only: once the route is on the globe, a country added after it
    // stays in the chat (Ofir, Dec 16: a big trip went up to the globe and back down on
    // every country, one at a time)
    if (first && !toured.has(key)) { toured.add(key); tourGlobe(); }
  });

  // plan.js's own signals: a place picked while "where?" is open answers it (the chip
  // shows for a beat first), and so does step 2 — the build button's own checks passed
  let absorbing = false; // a typed message answers for itself
  let pickTimer = 0;
  document.addEventListener('plan:state', (e) => {
    if (absorbing || done.dest || current !== 'dest' || !e.detail.destinations.length) return;
    if (e.detail.step < 2 && e.detail.destinations.length <= destBase) return;
    // back for more places: each pick joins the list and the question stays open, so a
    // long trip takes its countries in a row; the button under the picker moves on
    if (e.detail.step < 2 && destBase > 0) return;
    clearTimeout(pickTimer);
    pickTimer = setTimeout(() => { if (!absorbing && !done.dest && current === 'dest') answerDest(); }, e.detail.step >= 2 ? 0 : 450);
  });
  // a tap anywhere in the chat is the traveller at work: plan.js saves drafts only then
  chat.addEventListener('input', () => PlanWizard.touch());
  chat.addEventListener('click', (e) => { if (e.target.closest('button, .dp-day, .interest-chip')) PlanWizard.touch(); });

  // ---------------------------------------------------------------- free text

  const NUM = { אחד: 1, שניים: 2, שני: 2, שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, חמישה: 5, חמש: 5, שישה: 6, שש: 6, שבעה: 7, שבע: 7, שמונה: 8, תשעה: 9, תשע: 9, עשרה: 10, עשר: 10 };
  const MONTHS = /(ינואר|פברואר|מרץ|מרס|אפריל|מאי|יוני|יולי|אוגוסט|ספטמבר|אוקטובר|נובמבר|דצמבר|january|february|march|april|june|july|august|september|october|november|december|פסח|סוכות|חנוכה|קיץ|חורף|אביב|סתיו|summer|winter|spring|autumn)/i;
  const INTEREST_WORDS = [
    [/אוכל|מסעד|אוכל רחוב|קולינר|\bfood|restaurant/i, 'אוכל ומסעדות'],
    [/טבע|טרק|הליכ|מסלולי|\bhik|nature|trek/i, 'טבע והליכות'],
    [/היסטור|תרבות|עתיק|history|culture|ancient/i, 'היסטוריה ותרבות'],
    [/מוזיאו|אמנות|גלרי|museum|\bart\b|galler/i, 'אמנות ומוזיאונים'],
    [/חוף|חופים|(^|\s)ים(\s|$)|beach|\bsea\b/i, 'חופים וים'],
    [/חיי לילה|מסיבות|(^|\s)[בול]?ברים|מועדונ|nightlife|party|bars|clubs/i, 'חיי לילה'],
    [/קניות|שופינג|shopping/i, 'קניות'],
    [/צילום|אינסטגרמ|photo/i, 'נקודות צילום'],
    [/אקסטרים|ספורט|גלישה|סקי|צלילה|extreme|sport|ski|surf|div(e|ing)/i, 'אקסטרים וספורט'],
    [/בתי קפה|קפה|coffee|cafe/i, 'בתי קפה'],
    [/הופעות|מוזיקה|קונצרט|music|concert|gig/i, 'מוזיקה והופעות'],
  ];
  function parse(text) {
    const s = ` ${text.toLowerCase().replace(/[״"]/g, '"')} `;
    const out = { interests: [] };
    let m;
    if ((m = /(\d{1,3})\s*(ימים|יום|לילות|לילה|days?|nights?)/.exec(s))) out.days = +m[1] + (/לילו?ת|לילה|night/.test(m[2]) ? 1 : 0);
    else if ((m = new RegExp(`(${Object.keys(NUM).join('|')})\\s+(ימים|לילות)`).exec(s))) out.days = NUM[m[1]] + (m[2] === 'לילות' ? 1 : 0);
    else if (/סופ"ש|סוף שבוע|weekend/.test(s)) out.days = 3;
    else if (/\sל?שנה שלמה|\sלשנה(\s|$)|a whole year|for a year/.test(s)) out.days = 365;
    else if (/חצי שנה|half a year|six months|6 months/.test(s)) out.days = 180;
    else if (/חודש וחצי|month and a half/.test(s)) out.days = 45;
    else if (/חודשיים|two months/.test(s)) out.days = 60;
    else if ((m = new RegExp(`(\\d{1,2}|${Object.keys(NUM).join('|')})\\s*(חודשים|months)`).exec(s))) out.days = 30 * (+m[1] || NUM[m[1]]);
    else if ((m = new RegExp(`(\\d{1,2}|${Object.keys(NUM).join('|')})\\s*(שבועות|weeks)`).exec(s))) out.days = 7 * (+m[1] || NUM[m[1]]);
    else if (/שבועיים|two weeks|fortnight/.test(s)) out.days = 14;
    else if (/(\sל?חודש שלם|\sל?חודש ימים|\sלחודש\s|\sחודש(\s|$)|a month|one month)/.test(s)) out.days = 30;
    else if (/\sל?שבוע(\s|$)|a week|one week/.test(s)) out.days = 7;
    // a trip is up to a year (lib/trip-length.js): a longer wish is kept to say so
    if (out.days) { out.asked = out.days; out.days = Math.min(Math.max(out.days, 1), DATEPICKER.MAX_DAYS); }

    if (/משפח|ילד|הילדים|תינוק|kids|family|children|toddler/.test(s)) out.who = 'משפחה עם ילדים';
    else if (/קבוצ|group/.test(s)) out.who = 'קבוצה גדולה';
    else if (/חברים|חברות|חבר'ה|friends/.test(s)) out.who = 'חברים';
    else if (/זוג|אשתי|בעלי|בת הזוג|בן הזוג|ירח דבש|couple|wife|husband|partner|honeymoon/.test(s)) out.who = 'זוג';
    else if (/לבד|סולו|solo|alone|by myself/.test(s)) out.who = 'לבד';

    if (/זול|חסכונ|תקציב נמוך|בתקציב|cheap|budget|low.cost/.test(s)) out.budget = 'חסכוני';
    else if (/יוקר|מפנק|לוקסוס|luxury|fancy|5 כוכבים/.test(s)) out.budget = 'מפנק';

    if (/רגוע|נינוח|לאט|relax|slow|chill/.test(s)) out.pace = 'רגוע ונינוח';
    else if (/אינטנסיב|לראות הכל|intense|packed|see everything/.test(s)) out.pace = 'אינטנסיבי';

    // "בלי מוזיאונים" asks for the opposite of the museums chip; the words themselves still go to the AI
    const wanted = s.replace(/(^|[\s,.])(בלי|ללא|לא (?:אוהבים|אוהב|אוהבת|רוצים|רוצה|מתים על)|without|no) (?:(?:הרבה|יותר מדי|too many|many) )?[^\s,.]+(?: (?:ו(?:בלי |לא )?|or |and )[^\s,.]+)?/g, '$1');
    INTEREST_WORDS.forEach(([re, label]) => { if (re.test(wanted)) out.interests.push(label); });
    if (out.who === 'משפחה עם ילדים') out.interests.push('מתאים לילדים');
    out.month = (MONTHS.exec(s) || [])[1] || null;
    return out;
  }

  // place names straight from the destination index: an exact hit only, longest
  // phrase first, with Hebrew's glued prepositions taken off ("ליוון" → יוון)
  function findPlaces(text) {
    if (typeof DESTINATIONS === 'undefined') return [];
    const words = text.replace(/[.,!?;:()"״׳'\-–]/g, ' ').split(/\s+/).filter(Boolean);
    const used = new Array(words.length).fill(false);
    const found = [];
    const norm = (q) => DESTINATIONS.normalize(q);
    const tryQ = (q) => {
      if (q.length < 3) return null;
      const h = DESTINATIONS.search(q, 1)[0];
      if (!h) return null;
      // the same letters AND the same words: "בא לי" is not באלי
      const words = (x) => String(x).trim().split(/\s+/).length;
      if (norm(h.name) === norm(q) && words(h.name) === words(q)) return h;
      if (/^[a-z ]+$/i.test(q) && EN() && String(DESTINATIONS.displayName(h.name)).toLowerCase() === q.toLowerCase()) return h;
      return null;
    };
    for (let n = 3; n >= 1; n--) {
      for (let i = 0; i + n <= words.length; i++) {
        if (used.slice(i, i + n).some(Boolean)) continue;
        const phrase = words.slice(i, i + n).join(' ');
        const cands = [phrase];
        if (/^(ול|וב|ומ|שב|של)/.test(phrase)) cands.push(phrase.slice(2));
        if (/^[לבומה]/.test(phrase)) cands.push(phrase.slice(1));
        for (const q of cands) {
          const h = tryQ(q);
          if (h && !found.some((f) => f.name === h.name)) {
            found.push(h);
            for (let j = i; j < i + n; j++) used[j] = true;
            break;
          }
        }
      }
    }
    return withoutCoveredCountries(found.map((h) => ({ name: h.name, country: h.kind === 'country' ? h.name : (h.country || h.name), lat: h.lat ?? null, lon: h.lon ?? null, cc: h.cc || null }))).slice(0, 6);
  }
  // "שבועיים ביפן, טוקיו קיוטו ואוסקה": the cities say where in Japan, so Japan is not a
  // stop of its own. Kept, it took the first four days as "יפן" with every place pinned
  // to the whole country, and the title lost Osaka (Dec 19, beside a competitor that got
  // it right). A country stays only when none of its cities is named.
  function withoutCoveredCountries(list) {
    const isCountry = (d) => d.name === d.country;
    const sameLand = (a, b) => (a.cc && b.cc ? a.cc === b.cc : a.country === b.country);
    return list.filter((d) => !isCountry(d) || !list.some((o) => o !== d && !isCountry(o) && sameLand(o, d)));
  }
  async function resolveRemote(text) {
    try {
      const r = await TRIPMAKER.api('/api/ai/resolve-trip-prompt', { method: 'POST', body: JSON.stringify({ prompt: text }) });
      return (Array.isArray(r?.destinations) ? r.destinations : []).filter((d) => d && d.name).slice(0, 6)
        .map((d) => ({ name: String(d.name).slice(0, 80), country: d.country ? String(d.country).slice(0, 60) : null, lat: null, lon: null, cc: typeof COUNTRIES !== 'undefined' ? COUNTRIES.ccByName(d.country || d.name) : null }));
      places = withoutCoveredCountries(places);
    } catch { return []; }
  }

  // The model reads the message too (routes/ai.js plan-chat-read): what no pattern
  // catches, and an answer when the traveller asked something. The patterns above stay
  // as the floor — no network, a slow answer, a refusal — so the chat never stalls.
  async function readRemote(text) {
    if (TRIPMAKER.aiDeclined()) return null; // no AI: the patterns read what they can
    const snap = PlanWizard.snapshot();
    const body = { message: text, known: {
      destinations: snap.destinations.map((d) => d.name),
      days: done.days ? snap.days : null, who: pref.who || null, budget: pref.budget || null,
    } };
    try {
      return await Promise.race([
        TRIPMAKER.api('/api/ai/plan-chat-read', { method: 'POST', body: JSON.stringify(body) }),
        // a slow answer is given up on, but not while the person is reading the AI question
        sleep(9500).then(async () => { if (!TRIPMAKER._aiAsk) return null; await TRIPMAKER._aiAsk; await sleep(9500); return null; }),
      ]);
    } catch { return null; }
  }
  // three dots under Tzafi while the model reads; gone the moment it answers
  function thinking() {
    if (REDUCED) return () => {};
    const p = document.createElement('p');
    p.className = 'pc-b pc-typing';
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<i></i><i></i><i></i>';
    tzafiGroup().append(p);
    reveal(p);
    return () => p.remove();
  }
  // the model's reading, where it has one, over the patterns' — it sees "לא בקיץ" and
  // "בתקציב גבוה" for what they are
  function merged(local, ai) {
    if (!ai) return local;
    const out = { ...local };
    ['days', 'month', 'who', 'budget', 'pace'].forEach((k) => { out[k] = ai[k] || (k === 'days' ? local.days : null) || null; });
    if (out.days) { out.asked = Math.max(+out.days, local.asked || 0); out.days = Math.min(Math.max(+out.days, 1), DATEPICKER.MAX_DAYS); }
    out.interests = Array.isArray(ai.interests) ? ai.interests.slice() : local.interests;
    if (out.who === 'משפחה עם ילדים' && !out.interests.includes('מתאים לילדים')) out.interests.push('מתאים לילדים');
    return out;
  }

  // what one message (or the homepage sentence) gave us; returns the pieces caught
  async function absorb(text, { remote = true, onRemote = null, ai = null } = {}) {
    absorbing = true;
    try { return await absorbInner(text, remote, onRemote, ai); } finally { absorbing = false; }
  }
  async function absorbInner(text, remote, onRemote, ai) {
    const got = [];
    const snap0 = PlanWizard.snapshot();
    let places = findPlaces(text).filter((d) => !snap0.destinations.some((x) => x.name === d.name));
    if (!places.length && ai && Array.isArray(ai.destinations) && ai.destinations.length) {
      places = ai.destinations.filter((d) => d && d.name && !snap0.destinations.some((x) => x.name === d.name)).slice(0, 6)
        .map((d) => ({ name: String(d.name).slice(0, 80), country: d.country ? String(d.country).slice(0, 60) : null, lat: null, lon: null, cc: typeof COUNTRIES !== 'undefined' ? COUNTRIES.ccByName(d.country || d.name) : null }));
      places = withoutCoveredCountries(places);
    }
    if (!places.length && !snap0.destinations.length && remote && !ai) {
      const shown = onRemote ? onRemote() : null;
      places = await resolveRemote(text);
      if (shown) await shown;
    }
    places = withoutCoveredCountries(places);
    places.forEach((d) => PlanWizard.add({ ...d }));
    // a country picked before, now narrowed to its cities in words, steps aside too
    // (after the cities are in, so the list is never empty on the way)
    if (places.length) {
      const all = [...snap0.destinations, ...places];
      const keep = withoutCoveredCountries(all);
      for (let i = snap0.destinations.length - 1; i >= 0; i--) if (!keep.includes(all[i])) PlanWizard.remove(i);
    }
    if (places.length) got.push(places.map((d) => place(d.name)).join(' · '));
    const p = merged(parse(text), ai);
    if (p.days) {
      PlanWizard.setDays(p.days); done.days = true; daysChosen = true;
      got.push(p.asked > p.days ? `${daysLabel(p.days)} (המקסימום כרגע, ביקשתם ${p.asked})` : daysLabel(p.days));
    }
    if (p.month) whenWord = p.month;
    if (p.month && !done.when) { done.when = true; got.push(p.month); }
    if (p.who) { pref.who = p.who; done.who = true; got.push(p.who); }
    if (p.budget) {
      pref.budget = p.budget; done.budget = true; got.push(`תקציב ${p.budget}`);
      setInterest('תקציב נמוך', p.budget === 'חסכוני');
      setInterest('יוקרתי ומפנק', p.budget === 'מפנק');
    }
    if (p.pace) { pref.pace = p.pace; got.push(`קצב ${p.pace}`); }
    if (p.interests.length) {
      PlanWizard.setInterests([...new Set([...PlanWizard.snapshot().interests, ...p.interests])]);
      done.style = true;
      got.push(...p.interests.filter((x) => x !== 'מתאים לילדים'));
    }
    const snap = PlanWizard.snapshot();
    if (snap.destinations.length && !done.dest) {
      done.dest = true;
      if (snap.step < 2) PlanWizard.goStep(2);
    }
    return got;
  }

  // the server refused a name that is no place, and plan.js took it off the list: what is
  // left is offered for building again, and with nothing left the question comes back
  document.addEventListener('plan:unreal', (e) => {
    const left = PlanWizard.snapshot().destinations.length;
    done.dest = left > 0;
    C.status.textContent = ''; C.status.className = 'ai-status'; // said in the chat, not twice
    ask(left ? 'launch' : 'dest', { lead: [esc(e.detail.message)], again: true });
  });

  // a sentence typed in the destination box is said here, as if typed in the composer
  document.addEventListener('plan:say', (e) => {
    const text = String(e.detail?.text || '').trim();
    if (!text || busy) return;
    input.value = text;
    form.requestSubmit();
  });

  let busy = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    input.value = '';
    offerDone();
    userSays(esc(text));
    PlanWizard.touch();
    await queue;
    const stop = thinking();
    const ai = await readRemote(text);
    stop();
    // a "no" given over this very message is not followed by a second question over it
    const got = await absorb(text, { ai, remote: !TRIPMAKER.aiDeclined(), onRemote: () => later(() => typeOut('רגע, בודק…', { quiet: true })) });
    // a question to צפי ("מה הכי שווה לאכול שם?") is answered here, not a wish for the
    // trip: it stays out of the notes the build reads and out of the summary's "ביקשתם"
    // a name that is no place ("טיול לגיא כרמי"): said out loud, and kept out of the notes
    // the route is built from. The model's own line was written as if it were a trip.
    const unreal = (ai && Array.isArray(ai.unreal) && ai.unreal) || [];
    const kept = unreal.reduce((t, n) => t.split(n).join(' '), text).replace(/\s+/g, ' ').trim();
    const question = !got.length && !unreal.length && ((ai && ai.reply) || (!ai && /[?？]\s*$/.test(text)));
    if (!question && !(unreal.length && !got.length)) base = [base, kept].filter(Boolean).join('\n').slice(-480);
    writeNotes();
    busy = false;
    const snap = PlanWizard.snapshot();
    const lead = [];
    if (ai && ai.reply && !unreal.length) lead.push(esc(ai.reply));
    if (got.length) lead.push(`קלטתי: ${got.map(esc).join(' · ')}`);
    if (unreal.length) lead.push(`לא מצאתי מקום בשם ${unreal.map((n) => `"${esc(n)}"`).join(', ')}. כתבו לי עיר, אזור או מדינה.`);
    else if (got.length) { /* said above */ }
    else if (!snap.destinations.length) lead.push('לא הבנתי לאן טסים. כתבו לי שם של עיר או מדינה, או בחרו מהרשימה.');
    else if (TRIPMAKER.aiDeclined()) lead.push('בלי AI אני מבין רק יעד ומספר ימים.');
    else if (!(ai && ai.reply)) lead.push('רשמתי, אתחשב בזה כשאבנה את הטיול.');
    TRIPMAKER.track?.('plan_chat_text', { caught: got.length, has_dest: snap.destinations.length > 0, ai: !!ai, replied: !!(ai && ai.reply) });
    // after an answer to a side question the open question comes back in words, so the
    // widget under the reply doesn't read as a leftover
    next(lead, { reask: question });
  });

  // ---------------------------------------------------------------- opening

  let offer = null;
  function offerDone() { if (offer) { offer.remove(); offer = null; } }

  function deriveFromSnapshot() {
    const snap = PlanWizard.snapshot();
    readNotes(snap.notes);
    whenWord = parse(base).month || '';
    // a place that is already in (the homepage's pick, a draft taken up) is the answer
    // to the one question there is: the trip goes on to be built
    if (snap.destinations.length) done.dest = true;
    if (snap.start && snap.end) { done.when = true; done.days = true; }
    if (snap.interests.some((x) => !BUDGET_TILES.includes(x)) || pref.pace) done.style = true;
    if (pref.who) done.who = true;
    if (pref.budget) done.budget = true;
    return snap;
  }

  async function open() {
    park();
    const snap = deriveFromSnapshot();
    if (painted) {
      // already on screen: they count as said, for the trip's own chat later
      log.querySelectorAll('.pc-b').forEach((p) => record('ai', p.innerHTML));
      paintedQ = true;
    } else {
      say('היי, אני צפי. בואו נבנה לכם מסלול שלם, יום אחרי יום.');
      await queue;
    }

    // a saved draft from last time: offered, never forced — and shown at once, like the
    // greeting above it (no typing dots on the way in). Not to someone who has just chosen a
    // place on the way here: that is the trip they want now. Offered beside it, the draft
    // reopened "לאן טסים?" as a question already answered, and "בונים את המסלול" under it did
    // nothing when pressed (until Dec 28 2026). A whole sentence that came with the link counts
    // the same: with a draft in the way it was dropped without a word (until Dec 30 2026).
    if (PlanWizard.hasDraft() && !done.dest && !window.PLAN_SEED) {
      const m = /\((.+)\)/.exec(PlanWizard.draftLabel() || '');
      await say(m ? `יש לכם טיוטה שמורה מהפעם הקודמת: ${esc(m[1])}. נמשיך ממנה?` : 'יש לכם טיוטה שמורה מהפעם הקודמת. נמשיך ממנה?');
      started = true;
      offer = document.createElement('div');
      offer.className = 'pc-w';
      offer.innerHTML = chips([['', 'ממשיכים מהטיוטה'], ['', 'מתחילים מחדש']]);
      tzafiGroup().append(offer);
      const [goOn, fresh] = offer.querySelectorAll('.pc-chip');
      goOn.onclick = () => {
        offerDone();
        userSays('ממשיכים מהטיוטה');
        absorbing = true; // the restore's own state event is not a fresh answer
        try { PlanWizard.continueDraft(); } finally { absorbing = false; }
        Object.keys(done).forEach((k) => { done[k] = false; });
        deriveFromSnapshot();
        next(['ממשיכים מאיפה שעצרנו.']);
      };
      fresh.onclick = () => { offerDone(); userSays('מתחילים מחדש'); PlanWizard.dropDraft(); ask('dest', { again: true }); };
      // the destination question still waits underneath — typing or picking skips the offer
      ask('dest');
      return;
    }

    started = true;

    // the homepage sentence: shown as what the traveller said, and read for everything in it
    if (base && snap.destinations.length) {
      userSays(esc(base));
      const before = snap.destinations.length;
      const stop = thinking();
      const ai = await readRemote(base);
      stop();
      // the homepage already resolved the places; the model only adds the rest
      const got = await absorb(base, { remote: false, ai: ai && { ...ai, destinations: [] } });
      const extra = PlanWizard.snapshot().destinations.length > before ? 1 : 0;
      const all = [destLine(PlanWizard.snapshot()), ...got.slice(extra).map(esc)];
      writeNotes();
      next([`קלטתי: ${all.join(' · ')}`]);
      return;
    }
    // a sentence typed on another page (?dest=…) is the traveller's first message:
    // sent as if typed here, so the model reads the place, the days and the rest
    if (window.PLAN_SEED && !snap.destinations.length) {
      const seed = window.PLAN_SEED; window.PLAN_SEED = '';
      input.value = seed;
      form.requestSubmit();
      return;
    }
    // a place that came with the link answers the question already on screen
    // (picked on the homepage: a choice already, so the build may go by itself as before)
    if (done.dest) { if (painted) userSays(destLine(snap)); next([reactDest(snap)]); return; }
    next();
  }

  // the page title says who plans with you
  function dressCopy() {
    const h1 = document.querySelector('.wizard-shell > h1');
    if (h1) h1.innerHTML = EN() ? 'Plan your trip <span class="mg-shine">with Tzafi</span>' : 'מתכננים <span class="mg-shine">עם צפי</span>';
    const sub = document.querySelector('.wizard-shell > .page-sub');
    if (sub) sub.textContent = 'בוחרים לאן, וצופים בטיול שלכם נבנה מול העיניים.';
  }

  dressCopy();
  open();
  return { ask, get phase() { return current; }, transcript: () => transcript.map((m) => ({ ...m })) };
})();
