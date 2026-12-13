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
const PlanChat = (() => {
  if (typeof PlanWizard === 'undefined' || typeof TRIPMAKER === 'undefined') return null;
  const html = document.documentElement;
  const shell = document.querySelector('.wizard-shell');
  const panel1 = document.getElementById('panel-1');
  if (!shell || !panel1) return null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EN = () => window.TM_LANG === 'en' || html.lang === 'en';
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const FACE = '/img/tzafi/face-c01502dd.webp';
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
  let datesOpen = false;
  let whenWord = ''; // a month or season they named, before any dates
  const done = { dest: false, when: false, days: false, who: false, style: false, budget: false };
  const ORDER = ['dest', 'when', 'days', 'who', 'style', 'budget', 'review'];
  const STEP_OF = { dest: 1, when: 2, days: 2, who: 3, style: 3, budget: 3, review: 3 };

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
  function interestEmoji(label) {
    const hit = (PlanWizard.interests || []).find((x) => x.endsWith(' ' + label));
    return hit ? hit.slice(0, hit.indexOf(' ')) : '';
  }
  const daysLabel = (n) => (n === 1 ? 'יום אחד' : `${n} ימים`);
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
  function styleLine(snap) {
    const list = snap.interests.filter((x) => !BUDGET_TILES.includes(x));
    const parts = list.map((x) => `${interestEmoji(x)} ${x}`.trim());
    if (pref.pace) parts.push(`${emo(PACE, pref.pace)} ${pref.pace}`);
    return parts.join(' · ');
  }

  // ---------------------------------------------------------------- the chat

  const STEPS = [['dest', 'לאן'], ['when', 'מתי'], ['who', 'מי'], ['style', 'סגנון'], ['budget', 'תקציב']];
  const chat = document.createElement('section');
  chat.className = 'pc-chat';
  chat.setAttribute('aria-label', 'תכנון הטיול בשיחה עם צפי');
  chat.innerHTML = `
    <header class="pc-head">
      <span class="pc-av-wrap"><img class="pc-av" src="${FACE}" alt="" width="46" height="46"><i class="pc-online" aria-hidden="true"></i></span>
      <span class="pc-who"><b>צפי</b><small>מתכנן הטיולים שלכם</small></span>
    </header>
    <nav class="pc-steps" aria-label="מה כבר סגרנו">
      ${STEPS.map(([k, l]) => `<button type="button" class="pc-step" data-k="${k}" disabled><i aria-hidden="true"></i><span>${l}</span></button>`).join('')}
    </nav>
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
  const log = chat.querySelector('.pc-log');
  const form = chat.querySelector('.pc-compose');
  const input = form.querySelector('input');

  function renderSteps() {
    chat.querySelectorAll('.pc-step').forEach((b) => {
      const k = b.dataset.k;
      const ok = k === 'when' ? done.when && done.days : done[k];
      b.classList.toggle('is-done', !!ok);
      b.classList.toggle('is-now', current === k || (k === 'when' && current === 'days'));
      b.disabled = !ok;
    });
  }
  chat.querySelector('.pc-steps').addEventListener('click', (e) => {
    const b = e.target.closest('.pc-step');
    if (b && !b.disabled) edit(b.dataset.k);
  });

  // keep what's new in view, above the composer — never past the question it answers
  function reveal(el, top = null) {
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    const t = (top && top.isConnected ? top : el).getBoundingClientRect().top;
    const bottomGap = form.getBoundingClientRect().height + 18;
    // on phones the trip strip is pinned under the header: the question has to stop
    // below it, or Tzafi's "who's coming?" sits hidden behind the strip
    const strip = chat.querySelector('.pc-live');
    const stripH = strip && !strip.hidden ? strip.getBoundingClientRect().height : 0;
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
  const say = (...texts) => later(async () => { for (const t of texts) await typeOut(t); });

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
  function dropWidget() {
    park();
    if (widget) widget.remove();
    widget = null;
  }
  function chips(list, cls = '') {
    return `<div class="pc-chips ${cls}">${list.map(([e, l]) => `<button type="button" class="pc-chip" data-v="${esc(l)}"><span aria-hidden="true">${e}</span> ${esc(l)}</button>`).join('')}</div>`;
  }
  function mountWidget(build) {
    const g = tzafiGroup();
    const w = document.createElement('div');
    w.className = 'pc-w';
    g.append(w);
    widget = w;
    build(w);
    // in a hurry: once we know where, every later question can be skipped in one tap
    if (done.dest && current !== 'review' && current !== 'dest') {
      w.insertAdjacentHTML('beforeend', '<button type="button" class="pc-skip">⚡ לדלג ישר לסיכום</button>');
      w.querySelector('.pc-skip').onclick = skipToReview;
    }
    requestAnimationFrame(() => {
      // the first question shows on load: leave the page where it is if it's already in sight
      const first = !mountedOnce;
      mountedOnce = true;
      if (first && w.getBoundingClientRect().top < innerHeight * 0.7) return;
      reveal(w, w.previousElementSibling);
    });
    return w;
  }

  const Q = {
    dest: {
      text: () => 'לאן נוסעים? חפשו יעד, בחרו תמונה, או פשוט כתבו לי למטה מה בא לכם.',
      build(w) {
        w.append(C.picker);
        if (C.inspo) w.append(C.inspo);
        w.append(C.err1);
        w.insertAdjacentHTML('beforeend', '<div class="pc-actions"><button type="button" class="btn btn-amber pc-go">זהו, ממשיכים ›</button></div>');
        w.querySelector('.pc-go').onclick = () => C.to2.click();
        setTimeout(() => { if (matchMedia('(min-width: 1000px)').matches) $('f-dest-search')?.focus({ preventScroll: true }); }, 60);
      },
    },
    when: {
      text: () => 'מתי יוצאים? בחרו בלוח את יום היציאה, ואז את יום החזרה.',
      build(w) {
        w.insertAdjacentHTML('beforeend', chips([['🤷', 'עוד לא סגרנו תאריכים']], 'pc-chips-top'));
        w.append(C.dates, C.hint);
        w.querySelector('.pc-chip').onclick = () => answerWhen(null);
      },
    },
    days: {
      text: () => (datesOpen ? 'אין בעיה, נוסיף תאריכים אחר כך. כמה ימים בערך?' : 'כמה ימים?'),
      build(w) {
        w.append(C.presets);
        const row = document.createElement('div');
        row.className = 'pc-actions pc-days-row';
        row.append(C.stepper);
        row.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-amber pc-go">זהו ›</button>');
        w.append(row);
        row.querySelector('.pc-go').onclick = () => answerDays();
      },
    },
    who: {
      text: () => 'מי מצטרף לטיול?',
      build(w) {
        w.insertAdjacentHTML('beforeend', chips(WHO));
        w.querySelectorAll('.pc-chip').forEach((b) => { b.onclick = () => answerWho(b.dataset.v); });
      },
    },
    style: {
      text: () => 'מה הכי כיף לכם בטיול? אפשר לבחור כמה שרוצים, וגם את הקצב.',
      build(w) {
        w.append(C.interests);
        w.insertAdjacentHTML('beforeend', `<div class="pc-sub">באיזה קצב?</div>${chips(PACE, 'pc-pace')}
          <div class="pc-actions"><button type="button" class="btn btn-amber pc-go">ממשיכים ›</button></div>`);
        const paceBtns = [...w.querySelectorAll('.pc-pace .pc-chip')];
        const sync = () => paceBtns.forEach((b) => b.classList.toggle('is-on', b.dataset.v === pref.pace));
        paceBtns.forEach((b) => { b.onclick = () => { pref.pace = pref.pace === b.dataset.v ? '' : b.dataset.v; sync(); writeNotes(); }; });
        sync();
        w.querySelector('.pc-go').onclick = () => answerStyle();
      },
    },
    budget: {
      text: () => 'ואיך עם התקציב?',
      build(w) {
        w.insertAdjacentHTML('beforeend', chips(BUDGET));
        w.querySelectorAll('.pc-chip').forEach((b) => { b.onclick = () => answerBudget(b.dataset.v); });
      },
    },
    review: {
      text: () => 'זהו, יש לי כל מה שצריך ✨ ככה הטיול שלכם נראה:',
      build(w) { buildReview(w); },
    },
  };

  function ask(phase, { lead = [], again = false } = {}) {
    dropWidget();
    current = phase;
    const id = ++askId;
    const step = STEP_OF[phase];
    if (PlanWizard.snapshot().step !== step && !(phase === 'dest' && PlanWizard.snapshot().step === 1)) PlanWizard.goStep(step);
    renderSteps();
    // the same question after a message that didn't answer it: the widget comes back
    // under the reply, without asking it all over again
    say(...lead, ...(again ? [] : [Q[phase].text()]));
    later(() => { if (id === askId) mountWidget(Q[phase].build); });
  }
  function next(lead = [], { reask = false } = {}) {
    const phase = ORDER.find((p) => p === 'review' || !done[p]);
    ask(phase, { lead, again: !reask && phase === current && phase !== 'review' && lead.length > 0 });
  }
  function edit(k) {
    if (k === 'when') { done.when = false; done.days = false; datesOpen = false; } else done[k] = false;
    if (k === 'dest') PlanWizard.goStep(1);
    ask(k, { lead: ['בטח, משנים 👌'] });
  }

  // ---------------------------------------------------------------- answering

  function answerDest() {
    if (current !== 'dest') return;
    const snap = PlanWizard.snapshot();
    if (!snap.destinations.length) return;
    done.dest = true;
    dropWidget();
    userSays(destLine(snap));
    next([reactDest(snap)]);
  }
  function reactDest(snap) {
    const n = snap.destinations.length;
    if (n > 1) return `${n} יעדים בטיול אחד — אני אוהב את זה ✨`;
    const name = snap.destinations[0].name;
    const phrase = typeof DESTINATIONS !== 'undefined' && DESTINATIONS.tripPhrase ? DESTINATIONS.tripPhrase(name) : name;
    return `${phrase} — בחירה מעולה 😍`;
  }
  function answerWhen(dates) {
    if (current !== 'when') return;
    done.when = true;
    dropWidget();
    if (dates) {
      datesOpen = false;
      done.days = true;
      userSays(esc(`${fmtDay(dates.start)} – ${fmtDay(dates.end)}`));
      next([`${daysLabel(dates.days)}, מעולה. רשמתי ✍️`]);
    } else {
      datesOpen = true;
      PlanWizard.clearDates();
      userSays('עוד לא סגרנו תאריכים');
      next();
    }
  }
  function skipToReview() {
    if (!done.when) { datesOpen = true; PlanWizard.clearDates(); }
    Object.keys(done).forEach((k) => { done[k] = true; });
    writeNotes();
    PlanWizard.touch();
    dropWidget();
    userSays('לדלג ישר לסיכום');
    ask('review', { lead: ['סגור, את השאר אני משלים לבד 👌'] });
  }
  function answerDays() {
    if (current !== 'days') return;
    done.days = true;
    dropWidget();
    userSays(esc(daysLabel(PlanWizard.snapshot().days)));
    next();
  }
  function answerWho(label) {
    if (current !== 'who') return;
    pref.who = label;
    done.who = true;
    if (label === 'משפחה עם ילדים') setInterest('מתאים לילדים', true);
    writeNotes();
    dropWidget();
    userSays(`${emo(WHO, label)} ${esc(label)}`);
    next(label === 'משפחה עם ילדים' ? ['אכניס גם עצירות שמתאימות לילדים 👍'] : []);
  }
  function answerStyle() {
    if (current !== 'style') return;
    done.style = true;
    writeNotes();
    PlanWizard.touch();
    dropWidget();
    userSays(esc(styleLine(PlanWizard.snapshot()) || 'בלי העדפות מיוחדות'));
    next();
  }
  function answerBudget(label) {
    if (current !== 'budget') return;
    pref.budget = label;
    done.budget = true;
    setInterest('תקציב נמוך', label === 'חסכוני');
    setInterest('יוקרתי ומפנק', label === 'מפנק');
    writeNotes();
    dropWidget();
    userSays(`${emo(BUDGET, label)} ${esc(label)}`);
    next();
  }

  // the end of the conversation: everything on one card, each line editable,
  // and the button that builds
  function buildReview(w) {
    const snap = PlanWizard.snapshot();
    const rows = [
      ['dest', '🌍', 'לאן', destLine(snap)],
      ['when', '📅', 'מתי', esc(whenLine(snap))],
      ['who', '👥', 'מי', esc(pref.who ? `${emo(WHO, pref.who)} ${pref.who}` : '')],
      ['style', '✨', 'סגנון', esc(styleLine(snap))],
      ['budget', '💰', 'תקציב', esc(pref.budget ? `${emo(BUDGET, pref.budget)} ${pref.budget}` : '')],
    ];
    w.innerHTML = `
      <div class="pc-sum">
        ${rows.map(([k, e, l, v]) => `<div class="pc-sum-row">
          <span class="pc-sum-e" aria-hidden="true">${e}</span>
          <span class="pc-sum-l">${l}</span>
          <span class="pc-sum-v">${v || '<span class="pc-dim">צפי יחליט</span>'}</span>
          <button type="button" class="pc-sum-edit" data-k="${k}" aria-label="לשנות" title="לשנות">${EDIT_SVG}</button>
        </div>`).join('')}
        ${base ? `<div class="pc-sum-row pc-sum-note"><span class="pc-sum-e" aria-hidden="true">📝</span><span class="pc-sum-l">ביקשתם</span><span class="pc-sum-v">${esc(base.length > 160 ? base.slice(0, 157) + '…' : base)}</span></div>` : ''}
      </div>
      <label class="pc-title-l" for="f-title">שם לטיול <small>(לא חובה)</small></label>`;
    w.append(C.title);
    w.insertAdjacentHTML('beforeend', '<p class="pc-hint">רוצים להוסיף משהו? כתבו לי למטה. ואם הכל נכון — בונים.</p>');
    w.append(C.status, C.ai, C.manual);
    w.querySelectorAll('.pc-sum-edit').forEach((b) => { b.onclick = () => edit(b.dataset.k); });
  }

  // ---------------------------------------------------------------- the trip, live (phones)
  // On a phone the preview card sits above the conversation, out of sight once you
  // scroll down to chat. A slim strip pinned at the top of the chat keeps the trip
  // that's being built in view; a tap goes back up to the full card.
  const live = chat.querySelector('.pc-live');
  const liveImg = live.querySelector('.pc-live-img');
  const ICON_OF = Object.fromEntries((PlanWizard.interests || []).map((x) => { const i = x.indexOf(' '); return [x.slice(i + 1), x.slice(0, i)]; }));
  let liveSig = '';
  function renderLive() {
    const snap = PlanWizard.snapshot();
    live.hidden = !snap.destinations.length;
    if (live.hidden) return;
    const who = pref.who ? ` · ${emo(WHO, pref.who)}` : '';
    const sig = JSON.stringify([snap.destinations.map((d) => d.name), snap.days, snap.start, snap.end, snap.interests, pref, whenWord]);
    if (sig === liveSig) return;
    const first = !liveSig;
    liveSig = sig;
    live.querySelector('b').innerHTML = destLine(snap);
    live.querySelector('small').textContent = whenLine(snap) + who;
    live.querySelector('.pc-live-vibes').textContent = snap.interests.map((k) => ICON_OF[k] || '').join('');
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

  // plan.js's own signals: step 2 means the destinations passed its checks
  let absorbing = false; // a typed message answers for itself
  document.addEventListener('plan:state', (e) => {
    if (!absorbing && !done.dest && current === 'dest' && e.detail.step >= 2 && e.detail.destinations.length) answerDest();
  });
  document.addEventListener('plan:dates', (e) => {
    const d = e.detail || {};
    if (current === 'when' && d.start && d.end) answerWhen(d);
  });
  C.presets?.addEventListener('click', (e) => {
    if (e.target.closest('.days-preset') && current === 'days') setTimeout(answerDays, 120);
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
    [/חיי לילה|מסיבות|ברים|מועדונ|nightlife|party|bars|clubs/i, 'חיי לילה'],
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
    if ((m = /(\d{1,2})\s*(ימים|יום|לילות|לילה|days?|nights?)/.exec(s))) out.days = +m[1] + (/לילו?ת|לילה|night/.test(m[2]) ? 1 : 0);
    else if ((m = new RegExp(`(${Object.keys(NUM).join('|')})\\s+(ימים|לילות)`).exec(s))) out.days = NUM[m[1]] + (m[2] === 'לילות' ? 1 : 0);
    else if (/סופ"ש|סוף שבוע|weekend/.test(s)) out.days = 3;
    else if (/(3|שלושה) שבועות|three weeks|3 weeks/.test(s)) out.days = 21;
    else if (/שבועיים|two weeks|2 weeks|fortnight/.test(s)) out.days = 14;
    else if (/(\sל?חודש שלם|\sל?חודש ימים|\sלחודש\s|a month|one month)/.test(s)) out.days = 30;
    else if (/\sל?שבוע(\s|$)|a week|one week/.test(s)) out.days = 7;
    if (out.days) out.days = Math.min(Math.max(out.days, 1), 60);

    if (/משפח|ילד|הילדים|תינוק|kids|family|children|toddler/.test(s)) out.who = 'משפחה עם ילדים';
    else if (/קבוצ|group/.test(s)) out.who = 'קבוצה גדולה';
    else if (/חברים|חברות|חבר'ה|friends/.test(s)) out.who = 'חברים';
    else if (/זוג|אשתי|בעלי|בת הזוג|בן הזוג|ירח דבש|couple|wife|husband|partner|honeymoon/.test(s)) out.who = 'זוג';
    else if (/לבד|סולו|solo|alone|by myself/.test(s)) out.who = 'לבד';

    if (/זול|חסכונ|תקציב נמוך|בתקציב|cheap|budget|low.cost/.test(s)) out.budget = 'חסכוני';
    else if (/יוקר|מפנק|לוקסוס|luxury|fancy|5 כוכבים/.test(s)) out.budget = 'מפנק';

    if (/רגוע|נינוח|לאט|relax|slow|chill/.test(s)) out.pace = 'רגוע ונינוח';
    else if (/אינטנסיב|לראות הכל|intense|packed|see everything/.test(s)) out.pace = 'אינטנסיבי';

    INTEREST_WORDS.forEach(([re, label]) => { if (re.test(s)) out.interests.push(label); });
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
    return found.slice(0, 6).map((h) => ({ name: h.name, country: h.kind === 'country' ? h.name : (h.country || h.name), lat: h.lat ?? null, lon: h.lon ?? null, cc: h.cc || null }));
  }
  async function resolveRemote(text) {
    try {
      const r = await TRIPMAKER.api('/api/ai/resolve-trip-prompt', { method: 'POST', body: JSON.stringify({ prompt: text }) });
      return (Array.isArray(r?.destinations) ? r.destinations : []).filter((d) => d && d.name).slice(0, 6)
        .map((d) => ({ name: String(d.name).slice(0, 80), country: d.country ? String(d.country).slice(0, 60) : null, lat: null, lon: null, cc: typeof COUNTRIES !== 'undefined' ? COUNTRIES.ccByName(d.country || d.name) : null }));
    } catch { return []; }
  }

  // The model reads the message too (routes/ai.js plan-chat-read): what no pattern
  // catches, and an answer when the traveller asked something. The patterns above stay
  // as the floor — no network, a slow answer, a refusal — so the chat never stalls.
  async function readRemote(text) {
    const snap = PlanWizard.snapshot();
    const body = { message: text, known: {
      destinations: snap.destinations.map((d) => d.name),
      days: done.days ? snap.days : null, who: pref.who || null, budget: pref.budget || null,
    } };
    try {
      return await Promise.race([
        TRIPMAKER.api('/api/ai/plan-chat-read', { method: 'POST', body: JSON.stringify(body) }),
        sleep(9500).then(() => null),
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
    }
    if (!places.length && !snap0.destinations.length && remote && !ai) {
      const shown = onRemote ? onRemote() : null;
      places = await resolveRemote(text);
      if (shown) await shown;
    }
    places.forEach((d) => PlanWizard.add({ ...d }));
    if (places.length) got.push(places.map((d) => place(d.name)).join(' · '));
    const p = merged(parse(text), ai);
    if (p.days) { PlanWizard.setDays(p.days); done.days = true; got.push(daysLabel(p.days)); }
    if (p.month) whenWord = p.month;
    if (p.month && !done.when) { done.when = true; datesOpen = true; got.push(p.month); }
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
    const got = await absorb(text, { ai, onRemote: () => later(() => typeOut('רגע, בודק…', { quiet: true })) });
    // a question to צפי ("מה הכי שווה לאכול שם?") is answered here, not a wish for the
    // trip: it stays out of the notes the build reads and out of the summary's "ביקשתם"
    const question = !got.length && ((ai && ai.reply) || (!ai && /[?？]\s*$/.test(text)));
    if (!question) base = [base, text].filter(Boolean).join('\n').slice(-480);
    writeNotes();
    busy = false;
    const snap = PlanWizard.snapshot();
    const lead = [];
    if (ai && ai.reply) lead.push(esc(ai.reply));
    if (got.length) lead.push(`קלטתי: ${got.map(esc).join(' · ')} 👍`);
    else if (!snap.destinations.length) lead.push('לא הצלחתי להבין לאן נוסעים 🤔 כתבו לי שם של עיר או מדינה, או בחרו מהרשימה.');
    else if (!(ai && ai.reply)) lead.push('רשמתי, ואתחשב בזה כשאבנה את הטיול 👍');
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
    if (snap.destinations.length && snap.step >= 2) done.dest = true;
    if (snap.start && snap.end) { done.when = true; done.days = true; }
    if (snap.step >= 3) {
      done.when = true; done.days = true;
      if (!snap.start) datesOpen = true;
      if (snap.interests.some((x) => !BUDGET_TILES.includes(x)) || pref.pace) done.style = true;
    }
    if (pref.who) done.who = true;
    if (pref.budget) done.budget = true;
    return snap;
  }

  async function open() {
    park();
    const snap = deriveFromSnapshot();
    say('היי, אני צפי 👋', 'נבנה יחד את הטיול שלכם בשיחה קצרה — כמה שאלות, ואני מרכיב מסלול שלם, יום אחרי יום.');
    await queue;
    started = true;

    // a saved draft from last time: offered, never forced
    if (PlanWizard.hasDraft()) {
      const m = /\((.+)\)/.exec(PlanWizard.draftLabel() || '');
      await say(m ? `יש לכם טיוטה שמורה מהפעם הקודמת: ${esc(m[1])}. נמשיך ממנה?` : 'יש לכם טיוטה שמורה מהפעם הקודמת. נמשיך ממנה?');
      offer = document.createElement('div');
      offer.className = 'pc-w';
      offer.innerHTML = chips([['✍️', 'ממשיכים מהטיוטה'], ['🆕', 'מתחילים מחדש']]);
      tzafiGroup().append(offer);
      const [goOn, fresh] = offer.querySelectorAll('.pc-chip');
      goOn.onclick = () => {
        offerDone();
        userSays('ממשיכים מהטיוטה');
        absorbing = true; // the restore's own state event is not a fresh answer
        try { PlanWizard.continueDraft(); } finally { absorbing = false; }
        Object.keys(done).forEach((k) => { done[k] = false; });
        deriveFromSnapshot();
        next(['מעולה, הנה איפה שעצרנו 👇']);
      };
      fresh.onclick = () => { offerDone(); userSays('מתחילים מחדש'); PlanWizard.dropDraft(); next(); };
      // the destination question still waits underneath — typing or picking skips the offer
      ask('dest');
      return;
    }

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
      next([`קלטתי: ${all.join(' · ')} 👍`]);
      return;
    }
    if (done.dest) { next([reactDest(snap)]); return; }
    next();
  }

  // plan-magic's take-off speaks for Tzafi too; the page title says who plans with you
  function dressCopy() {
    const h1 = document.querySelector('.wizard-shell > h1');
    if (h1) h1.innerHTML = EN() ? 'Plan your trip <span class="mg-shine">with Tzafi</span>' : 'מתכננים <span class="mg-shine">עם צפי</span>';
    const sub = document.querySelector('.wizard-shell > .page-sub');
    if (sub) sub.textContent = 'שיחה קצרה, וצופים בטיול שלכם נבנה מול העיניים.';
  }

  dressCopy();
  open();
  return { ask, edit, get phase() { return current; }, transcript: () => transcript.map((m) => ({ ...m })) };
})();
