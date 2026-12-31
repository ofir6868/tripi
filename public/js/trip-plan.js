// תכנון — the planning chat of a draft trip, the tab that becomes המלצות once the trip
// is saved.
//
// The conversation and the trip's planning memory live on the server (routes/plan.js);
// this side paints the thread, sends turns, and shows what each turn did to the trip
// as a change card — stops, hotels, budget, dates. The AI decides per turn whether
// the card waits for אישור or is already done and offers ביטול; the card looks the
// same either way. Every itinerary change comes back as the full item list and goes
// through the page's own replaceItems, so the trip behind the chat is always the one
// the AI just wrote; hotels, budget and dates come back the same way (applySide).
//
// The + beside the composer attaches a document (attachments(), below, shared with
// המלצות): a ticket, a booking, a screenshot. It is read HERE, on the device — the
// מסמכים page's own ladder (doc-text.js) — and the chat sends the text it found, not
// the file. Only a photo the device could not read goes as a reduced copy.
const TripPlan = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const ICON = {
    send: TripRecs.ICON.send,
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    undo: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/></svg>',
    plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    clip: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m21.4 11.1-8.9 8.9a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.8 1.8 0 0 1-2.6-2.6l8.5-8.5"/></svg>',
    // the מסלול tab's own glyph: the button points at a tab the traveller is about to meet
    route: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6"/></svg>',
  };
  const KIND = {
    add: { em: '<svg class="ic" viewBox="0 0 24 24" style="color:var(--amber)"><path d="M5 12h14"/><path d="M12 5v14"/></svg>', label: 'הוספה' }, update: { em: '✏️', label: 'שינוי' }, delete: { em: '🗑️', label: 'הסרה' },
    // beyond the stops (lib/plan-actions.js): a hotel, the budget frame, the dates
    hotel: { em: '🏨', label: 'מלון' }, hotel_delete: { em: '🏨', label: 'הסרת מלון' }, budget: { em: '💰', label: 'תקציב' }, dates: { em: '📅', label: 'תאריכים' },
    // a timed push with the document a tap away (lib/moments.js)
    moment: { em: '⏰', label: 'תזכורת' },
    // the trip's own name, description and destinations
    trip: { em: '🧭', label: 'פרטי הטיול' },
    // a flight / train / bus / ferry and its ticket, written into the leg (lib/transit.js)
    leg: { em: '🎫', label: 'כרטיס' },
  };
  const FILL_CHIP = 'להשלים את שאר הימים';
  // a long trip is built a week at a time (routes/plan.js BUILD_WHOLE_MAX / BUILD_WEEK):
  // the next week is this chip, and the waiting screen counts a week, not the month
  const NEXT_WEEK_CHIP = 'לבנות את השבוע הבא';
  const BUILD_WHOLE_MAX = 10;
  const BUILD_WEEK = 7;
  const BUILD_FIRST = 5;

  const api = (ctx, path, opts) => TRIPMAKER.api(`/api/trips/code/${ctx.trip.share_code}/plan${path}`, opts);
  const WA = (text) => window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(text), '_blank', 'noopener');

  // =================================================================
  //  THE FIRST SECONDS — nothing on screen may wait for the model
  // =================================================================
  //
  // A fresh trip's chat used to open on three dots and stay there: the opening turn is
  // minted on the first load, and for a multi-country or a whole-country trip that load
  // waits for the clarifying question (a strong-model call, seconds). The traveller had
  // just tapped "start planning" and saw nothing answer — the taps that followed were
  // rage clicks in the data. But the opening's first sentence is fixed text the server
  // writes word for word (routes/plan.js, openingMessage: `hello`), so it is painted the
  // moment the chat opens, and only the question after it is waited for — inside the
  // same bubble, which grows into the full message when it lands.
  const listNames = (names) => (names.length > 1
    ? `${names.slice(0, -1).join(', ')} ו${names[names.length - 1]}`
    : names[0] || '');
  function openingHello(trip) {
    // a trip planned in the conversation on /plan opens on that conversation, not on a
    // second hello (routes/plan.js openingMessage)
    if ((trip.plan_state?.intake || []).length) return '';
    const names = (Array.isArray(trip.destinations) ? trip.destinations : []).filter((d) => d && d.name).map((d) => d.name);
    const where = listNames(names) || trip.destination || '';
    return where ? `היי, זה צפי! מתכננים יחד את הטיול ל${where} — ${trip.days} ימים.` : '';
  }

  // What a long wait says, by how long it has been. Three dots are enough for a second;
  // after that, silence reads as a hang — and a hang is what gets tapped again. Every
  // line is true at every stage (a turn reads the trip, checks places on the map, and
  // writes), so no line promises a step that is not happening.
  const WAIT_LINES = [
    [5, 'חושב על זה…'],
    [12, 'עובר על המסלול ובודק מקומות במפה…'],
    [25, 'לוקח קצת יותר מהרגיל — עוד רגע'],
    [60, 'עדיין עובד על זה. אפשר להציץ במסלול בינתיים — לא אאבד את ההודעה'],
  ];
  const waitLine = (since, lines = WAIT_LINES) => {
    const s = (Date.now() - since) / 1000;
    let text = '';
    for (const [at, line] of lines) if (s >= at) text = line;
    return text;
  };

  // the line under the dots, and the one ticker per chat that keeps it current — both
  // chats use them, so a wait reads the same in תכנון and in המלצות
  const OPENING_LINES = [[3, 'מכין לכם שאלה ראשונה…'], [12, 'עוד רגע…'], [30, 'לוקח יותר מהרגיל — אם זה נתקע, רעננו את הדף']];
  const waitNoteHtml = (since, kind = '') =>
    `<small class="chat-wait-note" data-since="${since}"${kind ? ` data-kind="${kind}"` : ''}>${esc(since ? waitLine(since, kind === 'opening' ? OPENING_LINES : WAIT_LINES) : '')}</small>`;
  function startWaitTicker(thread) {
    const ticker = setInterval(() => {
      if (!thread.isConnected) { clearInterval(ticker); return; }
      thread.querySelectorAll('.chat-wait-note').forEach((el) => {
        const since = +el.dataset.since;
        if (!since) return;
        const line = waitLine(since, el.dataset.kind === 'opening' ? OPENING_LINES : WAIT_LINES);
        if (el.textContent !== line) el.textContent = line;
      });
    }, 1000);
  }

  // The trip page asks for the thread as it starts, beside its own request for the trip,
  // instead of after it: on a fresh trip that GET is the one that mints the opening, so
  // it is worth the head start. A failed prefetch is not an answer — load() asks again.
  let prefetched = null;
  function prefetch(code) {
    const promise = TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(code)}/plan`);
    promise.catch(() => {}); // unhandled until load() picks it up
    prefetched = { code, promise, at: Date.now() };
  }
  function takePrefetch(code) {
    const p = prefetched;
    prefetched = null;
    return p && p.code === code && Date.now() - p.at < 60000 ? p.promise : null;
  }
  // The thread as it last came in, kept on this device per trip: opening the tab paints
  // it at once and the fresh copy replaces it a moment later (Dec 14, Ofir: the tab sat
  // on Tzafi's dots for a second every time). The last 40 messages, the stage with them.
  const cacheKey = (code) => `tm_plan_thread_${code}`;
  function readCache(code) {
    try { const c = JSON.parse(localStorage.getItem(cacheKey(code)) || 'null'); return c && Array.isArray(c.messages) && c.messages.length ? c : null; } catch { return null; }
  }
  function writeCache(code, r) {
    try { localStorage.setItem(cacheKey(code), JSON.stringify({ state: r.state, messages: (r.messages || []).slice(-40) })); } catch { /* a full device keeps the dots */ }
  }
  const AREA_COLORS = ['#ff964a', '#5cdec8', '#c9a7ff', '#7fb8ff', '#ff9db1', '#ffd166'];

  // =================================================================
  //  CARDS SHARED WITH המלצות: the day's quota is spent, and "bring your friends"
  // =================================================================
  //
  // A quota is not an error, so it never reads as one: the AI says it ran out for
  // today, that the trip is fine — planning goes on by hand and it is back tomorrow —
  // and, only then, that sharing the app with three friends doubles the daily
  // allowance for good. The progress ("2 מתוך 3 נרשמו") comes from /api/me/referral.

  const QUOTA_LINES = {
    plan: 'ניצלנו להיום את מכסת הודעות התכנון שלי 🙏',
    files: 'ניצלנו להיום את שלושת הקבצים שאני יכול לקרוא 🙏 — אפשר לכתוב לי את הפרטים במילים',
    recs: 'ניצלנו להיום את מכסת השאלות שלי 🙏',
    build: 'ניצלנו להיום את מכסת הבניות שלי 🙏',
    edit: 'ניצלנו להיום את מכסת השינויים החכמים 🙏',
  };
  const quotaMsg = (kind) => ({ role: 'ai', quota: kind, payload: {}, transient: true });

  // The day's allowance restarts at midnight UTC (lib/quota.js) — said in the traveller's
  // own clock: 02:00 in an Israeli winter, 03:00 in summer.
  function resetClock() {
    const n = new Date();
    const at = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1));
    const hhmm = at.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    return at.getHours() < 6 ? `הלילה ב-${hhmm}` : `מחר ב-${hhmm}`;
  }

  // Nothing about the daily allowance is said while there's plenty of it. One line, once,
  // when a single message is left — so the last one isn't a surprise; the card above
  // takes over once it is spent. `remaining` is what the server counts after this call.
  const LAST_ONE = {
    plan: 'נשארה לכם עוד הודעת תכנון אחת להיום',
    recs: 'נשארה לכם עוד שאלה אחת להיום',
  };
  function lastOne(remaining, kind) {
    if (remaining !== 1 || !LAST_ONE[kind]) return;
    TripPages.toast(`${LAST_ONE[kind]} · המכסה מתחדשת ${resetClock()}`);
  }

  function quotaMsgHtml(m, referral) {
    const bonus = referral && referral.bonus;
    const r = referral || {};
    const progress = referral && !bonus
      ? `<div class="qc-progress"><i style="--w:${Math.min(100, Math.round(100 * (r.referred || 0) / (r.needed || 3)))}%"></i></div>
         <small class="qc-count">${r.referred ? `נרשמו עד עכשיו ${r.referred} מתוך ${r.needed}` : `עדיין לא נרשם אף אחד — ${r.needed} חברים והמכסה מוכפלת`}</small>`
      : '';
    return `
      <div class="chat-msg ai">
        <span class="chat-avatar tz" aria-hidden="true"></span>
        <div class="chat-col">
          <div class="chat-bubble">${esc(QUOTA_LINES[m.quota] || QUOTA_LINES.plan)} זה בסדר גמור — הטיול לא הולך לשום מקום: אפשר להמשיך לתכנן ידנית בדף הטיול, ואני חוזר עם מכסה חדשה ${resetClock()}.${
            bonus ? ' המכסה שלכם כבר כפולה 💛' : ' ואם מתחשק לכם: שתפו את TRIP MAKER עם שלושה חברים — כשהם נרשמים דרך הקישור שלכם, המכסה היומית שלכם מוכפלת, לתמיד.'}</div>
          <div class="plan-card pc-quota">
            ${progress}
            <div class="pc-foot">
              ${bonus ? '' : `<button type="button" class="btn btn-amber qc-wa" ${referral ? '' : 'disabled'}>${TRIPMAKER.waIcon || '📱'} שיתוף בוואטסאפ</button>`}
              <button type="button" class="btn btn-ghost qc-manual">להמשיך ידנית ›</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  const inviteLink = (trip) => `${location.origin}/trip/${trip.share_code}?join=${trip.invite_token}`;
  function inviteHtml(trip) {
    if (!trip.invite_token) return '';
    return `
      <div class="plan-card pc-invite">
        <div class="pc-head">נראה שהטיול מתגבש יפה</div>
        <p class="pc-text-p">רוצים להזמין חברים לתכנן איתכם? הם נכנסים בקישור, נרשמים בשנייה — ועורכים את הטיול יחד אתכם.</p>
        <div class="pc-foot">
          <button type="button" class="btn btn-amber ic-wa">${TRIPMAKER.waIcon || '📱'} הזמנה בוואטסאפ</button>
          <button type="button" class="btn btn-ghost ic-copy">העתקת קישור</button>
        </div>
      </div>`;
  }

  // The milestone's panel: the basics are settled, the dock has just arrived, and there
  // are exactly two ways on — the trip's own page (this button) or another turn here
  // (a chip under the composer, a suggestion like any other). One button and nothing
  // else: the message above it already said the whole thing.
  const unlockedHtml = () =>
    `<div class="plan-card pc-unlocked"><button type="button" class="btn btn-amber pu-go">${ICON.route} עבור לדף המסלול</button></div>`;

  // the referral numbers, fetched once per page and refreshed when a card needs them
  let referralInfo = null;
  async function loadReferral() {
    try { referralInfo = await TRIPMAKER.api('/api/me/referral'); } catch { referralInfo = referralInfo || null; }
    return referralInfo;
  }

  // one delegated handler both chats route their card clicks through; returns true
  // when the click was one of ours
  function handleCardClick(e, ctx) {
    const trip = ctx.trip;
    if (e.target.closest('.qc-manual')) { TripPages.close(); return true; }
    if (e.target.closest('.qc-wa')) {
      const link = referralInfo && referralInfo.link;
      if (!link) return true;
      WA(`אני מתכנן/ת טיול עם TRIP MAKER 🧭 — מתכנן טיולים בעברית, עם AI שבונה את המסלול איתך, צעד אחר צעד.\nנסו גם אתם: ${link}`);
      TRIPMAKER.track?.('referral_share', { code: trip.share_code });
      return true;
    }
    if (e.target.closest('.ic-wa')) {
      WA(`${trip.emoji || '🧭'} בואו לתכנן איתי את "${trip.title}"!\nנכנסים לקישור, נרשמים בשנייה — ועורכים את הטיול יחד:\n${inviteLink(trip)}`);
      TRIPMAKER.track?.('plan_invite', { code: trip.share_code, via: 'wa' });
      return true;
    }
    const copy = e.target.closest('.ic-copy');
    if (copy) {
      TRIPMAKER.copy(inviteLink(trip)).then(() => TripPages.toast('קישור ההזמנה הועתק ✓', 'ok'));
      return true;
    }
    return false;
  }

  // How a repaint moves the thread. Both chats repaint the whole list on every change,
  // so the helper remembers how many messages were on screen: the ones past that count
  // are new — they get the arrival animation, and the viewport goes to the START of the
  // first new AI message (a long answer scrolled to its end loses the traveller; the
  // bottom is right only when the new part fits). A first paint (history) just lands.
  function arrival(body, thread) {
    let first = true;
    return {
      settle(msgs, painted, ready) {
        // the "thinking" bubble is not a message: it never counts, and never animates twice
        const nodes = [...thread.children].filter((el) => !el.classList.contains('chat-wait'));
        const fresh = nodes.slice(painted);
        if (first || !ready) {
          // history lands on its end; the greeting of an empty thread lands on its top —
          // taller than the screen and scrolled to its end, it hid its orb under the header
          body.scrollTop = thread.classList.contains('is-empty') ? 0 : body.scrollHeight;
          first = !ready;
          return nodes.length;
        }
        fresh.forEach((el, k) => { el.classList.add('chat-in'); el.style.animationDelay = `${Math.min(k, 4) * 90}ms`; });
        const firstAi = fresh.find((el) => el.classList.contains('ai') && !el.querySelector('.chat-typing')) || fresh[0];
        const bottom = body.scrollHeight - body.clientHeight;
        const top = firstAi ? Math.max(0, firstAi.offsetTop - thread.offsetTop - 8) : bottom;
        body.scrollTo({ top: Math.min(top, bottom), behavior: 'smooth' });
        return nodes.length;
      },
    };
  }

  // =================================================================
  //  DOCUMENTS HANDED TO THE CHAT — read on the device, sent as text
  // =================================================================
  //
  // The + in the composer. A file is read right here with doc-text.js (a PDF's text
  // layer, the platform's OCR, tesseract in WASM — whatever this device affords), and
  // what goes to the server is the text, under the message. A photo the device could
  // not read is shrunk to a small JPEG and sent instead, which the model reads at its
  // cheapest setting. Three documents a day per user — the server counts; the button
  // says how many are left so a fourth pick is refused here, not after the upload.

  const FILE_ACCEPT = 'image/*,application/pdf,.pdf';
  const FILE_MAX_BYTES = 25 * 1024 * 1024;
  const FILE_IMAGE_MAX = 380 * 1024;   // the reduced copy's data URL, bytes (lib/attachments.js caps at 400k)
  const FILE_TEXT_MAX = 4000;          // chars sent per document (the server keeps 3000)
  const FILE_ENOUGH_LETTERS = 60;      // text this long is a read; shorter means the picture goes too
  const letters = (t) => (String(t || '').match(/[A-Za-z֐-׿0-9]/g) || []).length;
  const fileEmoji = (kind) => (kind === 'pdf' ? '📕' : '🖼️');

  // the names under the travellers' bubble — what went with that turn. How each was
  // read (text, a reduced image, the name alone) is the machinery's business, not
  // theirs: the chat answers either way, and the rest is noise under a bubble.
  function sentFilesHtml(files) {
    if (!Array.isArray(files) || !files.length) return '';
    return `<div class="chat-sent-files">${files.map((f) =>
      `<span class="csf">${fileEmoji(f.kind)} ${esc(f.name)}</span>`).join('')}</div>`;
  }

  // an image, shrunk for the model: long edge ≤ 1024px as JPEG; smaller again when
  // that is still over the cap; null when even that fails (the name goes alone)
  function shrinkImage(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      const done = (v) => { URL.revokeObjectURL(url); resolve(v); };
      img.onload = () => {
        try {
          for (const [edge, q] of [[1024, .6], [800, .5], [640, .45]]) {
            const k = Math.min(1, edge / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * k));
            c.height = Math.max(1, Math.round(img.height * k));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            const data = c.toDataURL('image/jpeg', q);
            c.width = c.height = 0;
            if (data.length <= FILE_IMAGE_MAX) return done(data);
          }
          done(null);
        } catch { done(null); }
      };
      img.onerror = () => done(null);
      img.src = url;
    });
  }

  // mounts the + button into `form` and the chips strip above it. `remaining` is how
  // many documents the day still allows (null: unknown or unlimited); `stash(file,
  // text)` is where a read document is also kept — the trip's מסמכים (TripDocs.stash).
  // `button: false` mounts no button of its own — the composer's + menu (ChatUI) opens
  // the picker through open() instead, and shows the state through onState()
  function attachments(form, { max = 3, remaining = null, onChange, stash = null, button = true, onState = null } = {}) {
    const strip = document.createElement('div');
    strip.className = 'chat-files';
    strip.hidden = true;
    form.before(strip);
    const btn = button ? document.createElement('button') : null;
    if (btn) {
      btn.type = 'button';
      btn.className = 'chat-plus';
      btn.innerHTML = ICON.plus;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = FILE_ACCEPT;
    input.multiple = true;
    input.hidden = true;
    if (btn) form.prepend(btn);
    form.append(input);
    let items = [];
    let n = 0;
    let left = remaining;

    function paintBtn() {
      onState?.({ spent: left === 0, hasFiles: items.length > 0, left });
      if (!btn) return;
      btn.classList.toggle('is-spent', left === 0);
      btn.classList.toggle('has-files', items.length > 0);
      btn.title = left === 0 ? 'ניצלתם את שלושת הקבצים להיום — מחר שוב' : 'צירוף כרטיס טיסה, הזמנת מלון או צילום מסך';
      btn.setAttribute('aria-label', btn.title);
    }
    function setRemaining(v) { left = v === undefined ? left : v; paintBtn(); }

    // the chip says the name and, while the device is still reading, that it is;
    // which rung read it and what goes to the model are not the traveller's concern
    function chipHtml(it) {
      return `<span class="cf-chip is-${it.status}" data-id="${it.id}">
        <span class="cf-ic" aria-hidden="true">${it.image ? `<img src="${it.image}" alt="">` : fileEmoji(it.kind)}</span>
        <span class="cf-body"><span class="cf-name">${esc(it.name)}</span>${it.status === 'reading' ? '<small class="cf-note">קוראים…</small>' : ''}</span>
        <button type="button" class="cf-x" aria-label="הסרת ${esc(it.name)}">✕</button></span>`;
    }
    function paint() {
      strip.hidden = !items.length;
      strip.innerHTML = items.map(chipHtml).join('');
      strip.querySelectorAll('.cf-x').forEach((x) => {
        x.onclick = () => { items = items.filter((it) => it.id !== +x.parentElement.dataset.id); paint(); onChange?.(); };
      });
      paintBtn();
    }
    async function read(it) {
      let out = { text: '', via: 'none' };
      try {
        if (typeof DocText !== 'undefined') out = await DocText.extract(it.file);
      } catch { /* a document we can't read is sent by name */ }
      if (!items.includes(it)) return; // removed while reading
      it.text = String(out.text || '').slice(0, FILE_TEXT_MAX);
      const enough = letters(it.text) >= FILE_ENOUGH_LETTERS;
      if (!enough && it.kind === 'image') it.image = await shrinkImage(it.file);
      if (!items.includes(it)) return;
      it.status = 'ready';
      paint();
      onChange?.();
      // kept with the trip's documents too, filed by what was just read — in the
      // background, and never a reason the turn waits
      if (stash) stash(it.file, out.text).catch?.(() => {});
    }

    function pick(files) {
      for (const f of files) {
        if (items.length >= max) { TripPages.toast(`עד ${max} קבצים בהודעה אחת`); break; }
        if (left != null && items.length >= left) { TripPages.toast(left ? `נשארו ${left} קבצים להיום` : 'ניצלתם את שלושת הקבצים להיום — מחר שוב'); break; }
        if (f.size > FILE_MAX_BYTES) { TripPages.toast(`${f.name}: גדול מדי (עד 25MB)`); continue; }
        const kind = f.type === 'application/pdf' || /\.pdf$/i.test(f.name) ? 'pdf' : /^image\//.test(f.type) ? 'image' : null;
        if (!kind) { TripPages.toast('אפשר לצרף תמונות וקובצי PDF'); continue; }
        const it = { id: ++n, file: f, name: f.name, kind, status: 'reading', text: '', image: null };
        items.push(it);
        paint();
        read(it);
      }
      onChange?.();
    }

    const open = () => {
      if (left === 0) { TripPages.toast('ניצלתם את שלושת הקבצים להיום — אפשר לכתוב את הפרטים במילים'); return; }
      input.click();
    };
    // a photo taken now — a printed ticket, a sign, a menu — joins the same queue
    const snap = () => {
      if (left === 0) { TripPages.toast('ניצלתם את שלושת הקבצים להיום — אפשר לכתוב את הפרטים במילים'); return; }
      TripPages.snap((f) => pick([f]));
    };
    if (btn) btn.onclick = open;
    input.onchange = () => { pick([...input.files]); input.value = ''; };
    paintBtn();

    return {
      pick, setRemaining, open, snap,
      left: () => left,
      count: () => items.length,
      reading: () => items.some((it) => it.status === 'reading'),
      // what goes with the next turn: name, kind, the text — the image only when the
      // text was not enough. The chips stay until the turn has landed (clear()).
      list: () => items.filter((it) => it.status === 'ready').map((it) => ({ name: it.name, kind: it.kind, text: it.text, image: it.text && letters(it.text) >= FILE_ENOUGH_LETTERS ? null : it.image })),
      clear: () => { items = []; paint(); },
    };
  }

  // =================================================================
  //  RENDER
  // =================================================================

  function changeCardHtml(m, latestApplied) {
    const p = m.payload || {};
    const changes = p.changes || [];
    if (!changes.length) return '';
    const done = p.decision === 'applied';
    // what the server could not write, in its words — a refusal with no reason reads as
    // the AI not doing what it said (2026-11-01). And a change that asked for what the
    // trip already was is not a failure: it says so instead of "not done".
    const skipped = Array.isArray(p.skipped) ? p.skipped : [];
    const reasons = skipped.map((x) => `<div class="pc-note">${esc(x.title ? x.title + ' — ' : '')}${esc(x.reason || '')}</div>`).join('');
    const a = p.applied || {};
    const onlyAlready = done && a.already && !(a.added || a.updated || a.removed || a.actions);
    const side = changes.some((c) => ['hotel', 'hotel_delete', 'budget', 'dates', 'moment', 'trip'].includes(c.kind));
    const where = side ? 'בטיול' : 'במסלול';
    const head = {
      pending: `שינויים מוצעים ${where}`, deciding: `שינויים מוצעים ${where}`, applied: `שינויים שבוצעו ${where}`,
      rejected: skipped.length ? 'שינויים שלא נכנסו' : 'הצעה שלא בוצעה', undone: 'שינויים שבוטלו',
    }[p.decision] || 'שינויים';
    const rows = changes.map((c) => {
      const k = KIND[c.kind] || KIND.update;
      const detail = c.changes && c.changes.length ? ` — ${c.changes.join(', ')}` : ((c.kind === 'hotel' || c.kind === 'moment' || c.kind === 'leg') && c.note ? c.note : '');
      return `<li class="pc-row pc-${c.kind}"><span class="pc-em" aria-hidden="true">${k.em}</span>
        <span class="pc-text"><b>${esc(c.title || '')}</b>${c.when ? `<small>${esc(c.when)}</small>` : ''}${detail ? `<span class="pc-detail">${esc(detail)}</span>` : ''}</span></li>`;
    }).join('');
    let foot = '';
    if (onlyAlready) {
      foot = '<div class="pc-note">כבר היה כך בטיול — אין מה לשנות</div>';
    } else if (p.decision === 'deciding') {
      // the tap landed: the buttons are gone and the card says what is happening
      // until the server answers — nothing else on screen moves yet
      foot = `<div class="pc-foot pc-busy"><span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span>${p.deciding === 'accept' ? 'מכניסים למסלול…' : 'רגע…'}</div>`;
    } else if (p.decision === 'pending') {
      foot = `<div class="pc-foot">
        <button type="button" class="btn btn-amber pc-accept" data-id="${m.id}">${ICON.check} אישור</button>
        <button type="button" class="btn btn-ghost pc-reject" data-id="${m.id}">לא עכשיו</button></div>`;
    } else if (done && latestApplied === m.id && (p.undo || p.undoActions)) {
      foot = `<div class="pc-foot"><button type="button" class="pc-undo" data-id="${m.id}">${ICON.undo} ביטול השינוי</button></div>`;
    } else if (p.decision === 'rejected') {
      foot = reasons ? '' : '<div class="pc-note">לא בוצע</div>';
    } else if (p.decision === 'undone') {
      foot = '<div class="pc-note">בוטל — המסלול חזר לקדמותו</div>';
    }
    return `<div class="plan-card pc-${p.decision || 'pending'}"><div class="pc-head">${esc(head)}</div><ul class="pc-list">${rows}</ul>${reasons}${foot}</div>`;
  }

  function msgHtml(m, i, latestApplied, ctx) {
    // a receipt — the line a tap on a card writes so the model hears the decision — is
    // for the model only: on screen the card itself already shows what happened, and an
    // "✓ אישרנו" bubble under it is the app telling the traveller what they just did
    if (m.role === 'user') return m.payload && m.payload.receipt
      ? ''
      : `<div class="chat-msg user"><div class="chat-bubble">${ChatUI.userText(m.text)}</div>${sentFilesHtml(m.payload && m.payload.files)}</div>`;
    if (m.quota) return quotaMsgHtml(m, referralInfo);
    const cards = m.cards || [];
    const p = m.payload || {};
    return `
      <div class="chat-msg ai" data-i="${i}">
        <span class="chat-avatar tz" aria-hidden="true"></span>
        <div class="chat-col">
          ${ChatUI.workHtml(p.tools)}
          ${m.text ? `<div class="chat-bubble chat-md">${ChatUI.md(m.text)}</div>` : ''}
          ${cards.length ? TripRecs.stripHtml(cards, i) : ''}
          ${changeCardHtml(m, latestApplied)}
          ${p.unlocked ? unlockedHtml() : ''}
          ${p.built ? `<div class="plan-card pc-applied"><div class="pc-head">${p.built.to ? `ימים ${p.built.from}–${p.built.to} נבנו` : p.built.fill ? 'הימים הושלמו' : 'הטיול נבנה'} — ${p.built.count} תחנות</div></div>` : ''}
          ${p.imported ? ChatUI.importedHtml(p.imported) : ''}
          ${p.invite ? inviteHtml(ctx.trip) : ''}
          ${m.text && !m.transient ? ChatUI.actionsHtml() : ''}
        </div>
      </div>`;
  }

  // =================================================================
  //  THE AREA CALENDAR — the split the AI proposed, painted by hand
  // =================================================================
  //
  // While the areas are being settled, the AI's day→area split is drawn on a month
  // calendar under the thread: pick an area, tap days to repaint them, confirm. The
  // confirmation is a normal turn ("מאשרים את החלוקה: …"), so the AI hears it the way
  // it hears everything else and moves on to the flights.

  function areaCalendarHtml(ctx, dayAreas, palette, selected) {
    const trip = ctx.trip;
    const color = (name) => AREA_COLORS[Math.max(palette.findIndex((a) => a.area === name), 0) % AREA_COLORS.length];
    const cell = (d, label) => `<button type="button" class="cal-cell has-area rc-day" data-d="${d}" style="--area-c:${color(dayAreas[d])}" aria-label="יום ${d + 1} · ${esc(dayAreas[d])}">` +
      `<span class="cc-head"><span class="cc-num">${label}</span></span><span class="cc-area">${esc(dayAreas[d])}</span></button>`;
    let grid = '';
    const start = trip.start_date ? new Date(trip.start_date) : null;
    if (start) {
      let monthKey = null, cells = '';
      const flush = () => { if (cells) grid += `<div class="cal-grid rc-grid">${cells}</div>`; cells = ''; };
      for (let d = 0; d < dayAreas.length; d++) {
        const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        if (key !== monthKey) {
          flush();
          monthKey = key;
          grid += `<div class="rc-month">${date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })}</div>`;
          cells += '<span class="rc-pad"></span>'.repeat(date.getDay());
        }
        cells += cell(d, String(date.getDate()));
      }
      flush();
    } else {
      grid = `<div class="cal-grid rc-grid">${dayAreas.map((_, d) => cell(d, 'יום ' + (d + 1))).join('')}</div>`;
    }
    return `
      <div class="plan-card pc-areas" id="plan-areas">
        <div class="pc-head">חלוקת הימים לאזורים 🗺️</div>
        <div class="region-cal">${grid}</div>
        <div class="region-palette"><span class="rp-hint">בוחרים אזור ומקישים על ימים כדי לצבוע:</span>${palette.map((a) =>
          `<button type="button" class="rp-area${a.area === selected ? ' selected' : ''}" data-a="${esc(a.area)}"><i style="background:${color(a.area)}"></i>${esc(a.area)}</button>`).join('')}</div>
        <div class="pc-foot"><button type="button" class="btn btn-amber pa-confirm">${ICON.check} מאשרים את החלוקה</button></div>
      </div>`;
  }

  // consecutive same-area days → blocks; an area returning later yields separate blocks
  function blocksOf(dayAreas, palette) {
    const blocks = [];
    dayAreas.forEach((area, i) => {
      const last = blocks[blocks.length - 1];
      if (last && last.area === area) last.to = i + 1;
      else blocks.push({ area, from: i + 1, to: i + 1, cities: (palette.find((a) => a.area === area) || {}).cities || [] });
    });
    return blocks;
  }

  // =================================================================
  //  THE FLIGHTS CARD — the stage that used to be five questions
  // =================================================================
  //
  // Settling the flights was the one part of the conversation that was never a
  // conversation: where do you fly from, when do you land, is there a connection, and the
  // same again for the way back — five turns, five model calls, and every answer a
  // sentence the model had to turn back into a stop. None of it is free text. It is two
  // airports, a day, two hours nobody always knows, and sometimes a stopover.
  //
  // So it is a card: filled in advance (the model's airports, or the ones the server
  // worked out from the trip — lib/flights.js), every field editable, hours optional, and
  // one button that writes the flights into the itinerary. The airport picker answers off
  // the index in memory (public/js/airports.js), so it is instant and keyless.
  //
  // The card's element is kept across repaints rather than re-rendered into the thread:
  // an hour someone is halfway through typing must survive the AI's next message.

  const FLIGHT_KIND = { out: 'טיסת הלוך', inner: 'טיסה פנימית', return: 'טיסת חזור' };
  const FL_X = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  // what the field shows for an airport: the index's own words for a code we know, and
  // the traveller's own words for one we don't
  const airportText = (a) => {
    if (!a) return '';
    const k = AIRPORTS.byCode(a.code);
    return k ? `${k.city}${k.name ? ` · ${k.name}` : ''} (${k.code})` : (a.name || '');
  };

  // a typed field → the airport it names, or the words themselves. Never a fuzzy best
  // guess: a half-typed field is not an airport until somebody picks one.
  function resolveAirport(typed, cur) {
    const q = String(typed || '').trim();
    if (!q) return { code: '', name: '' };
    if (cur && cur.code && airportText(cur) === q) return { code: cur.code, name: cur.name };
    const hit = AIRPORTS.exact(q);
    return hit ? { code: hit.code, name: hit.city } : { code: '', name: q.slice(0, 60) };
  }

  // one closer for every airport dropdown this file opens — a listener per field would
  // pile up with every rebuild of the card
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.pc-flights .autocomplete-list.open').forEach((list) => {
      if (!list.parentNode.contains(e.target)) list.classList.remove('open');
    });
  });

  // The airport picker. The index is in memory, so it answers on the keystroke itself —
  // no debounce, no network, and no free-text row: a name it doesn't know is simply kept
  // as typed (resolveAirport), which is what somebody flying from a field we never heard
  // of actually means.
  function attachAirportPicker(input, onPick) {
    const wrap = document.createElement('div');
    wrap.className = 'autocomplete-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    const list = document.createElement('div');
    list.className = 'autocomplete-list glass';
    wrap.appendChild(list);
    let hits = [];
    const close = () => list.classList.remove('open');
    const open = () => {
      hits = AIRPORTS.search(input.value.trim(), 6);
      if (!hits.length) { close(); return; }
      list.innerHTML = hits.map((a, i) => `
        <button type="button" class="autocomplete-item" data-i="${i}">
          <span class="ac-icon">✈️</span>
          <span class="ac-name">${esc(a.city)}${a.name ? ` · ${esc(a.name)}` : ''}</span>
          <span class="ac-meta">${esc(a.country)} · ${esc(a.code)}</span>
        </button>`).join('');
      list.classList.add('open');
      list.querySelectorAll('.autocomplete-item').forEach((b) => {
        b.onclick = () => {
          const a = hits[+b.dataset.i];
          input.value = airportText({ code: a.code });
          close();
          onPick({ code: a.code, name: a.city });
        };
      });
    };
    input.addEventListener('input', open);
    input.addEventListener('focus', () => { if (input.value.trim().length >= 2) open(); });
    input.addEventListener('keydown', (e) => {
      const isOpen = list.classList.contains('open');
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && isOpen) {
        e.preventDefault();
        TRIPMAKER.acMove(list, e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter' && isOpen) {
        const act = list.querySelector('.autocomplete-item.active') || list.querySelector('.autocomplete-item');
        if (act) { e.preventDefault(); act.click(); }
      } else if (e.key === 'Escape') close();
    });
  }

  function flightDayOptions(ctx, day) {
    let out = '';
    for (let n = 1; n <= ctx.trip.days; n++) {
      const d = ctx.dayDate ? ctx.dayDate(n) : null;
      const date = d ? ` · ${d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}` : '';
      out += `<option value="${n}"${n === day ? ' selected' : ''}>יום ${n}${date}</option>`;
    }
    return out;
  }

  const flTime = (label, cls, val, i, k) =>
    `<label class="fl-time"><span>${label}</span>${TripPages.timeHtml(val, `class="${cls}" data-i="${i}"${k != null ? ` data-k="${k}"` : ''}`)}</label>`;

  // the id is the leg and the side it belongs to, so every field on the card carries a
  // label a tap or a screen reader can reach it by
  const flAir = (label, side, a, i, k) => {
    const id = `fl-${i}-${side}${k != null ? `-${k}` : ''}`;
    return `
    <div class="fl-air-field">
      <label for="${id}">${label}</label>
      <input type="text" id="${id}" class="fl-air" data-i="${i}"${k != null ? ` data-k="${k}"` : ''} data-side="${side}"
        value="${esc(airportText(a))}" placeholder="עיר, שדה תעופה או קוד…" maxlength="60" autocomplete="off">
    </div>`;
  };

  function flightLegHtml(ctx, leg, i) {
    const stops = leg.stops.map((s, k) => `
      <div class="fl-stop">
        ${flAir('עצירת ביניים', 'stop', s, i, k)}
        ${flTime('נחיתה', 'fl-t-sarrive', s.arrive, i, k)}
        ${flTime('המראה', 'fl-t-sdepart', s.depart, i, k)}
        <button type="button" class="fl-x" data-act="stop-del" data-i="${i}" data-k="${k}" aria-label="הסרת עצירת הביניים">${FL_X}</button>
      </div>`).join('');
    return `
      <div class="fl-leg">
        <div class="fl-leg-head">
          <span class="fl-kind">${esc(FLIGHT_KIND[leg.kind] || 'טיסה')}</span>
          <select class="fl-day" data-i="${i}" aria-label="יום הטיסה">${flightDayOptions(ctx, leg.day)}</select>
          <button type="button" class="fl-x fl-leg-x" data-act="leg-del" data-i="${i}" aria-label="הסרת הטיסה">${FL_X}</button>
        </div>
        <div class="fl-row fl-airports">${flAir('ממריאים מ', 'from', leg.from, i)}${flAir('נוחתים ב', 'to', leg.to, i)}</div>
        <div class="fl-row fl-times">${flTime('המראה', 'fl-t-depart', leg.depart, i)}${flTime('נחיתה', 'fl-t-arrive', leg.arrive, i)}</div>
        ${stops}
        ${leg.stops.length < 2 ? `<button type="button" class="fl-add" data-act="stop-add" data-i="${i}">+ עצירת ביניים</button>` : ''}
      </div>`;
  }

  // a message handed over from outside — the trip page's bottom ask bar (see
  // TripRecs.say): held until the thread has loaded, since a turn can't go out before
  // the conversation it belongs to is on screen
  let queued = null;
  let flush = null;
  function say(text) {
    queued = String(text || '').trim() || null;
    flush?.();
  }

  function render(slots, ctx) {
    const { page, body, foot } = slots;
    page.classList.add('page-chat', 'page-plan');
    flush = null; // a chat painted earlier is gone — nothing handed over reaches it
    let msgs = [];
    let state = ctx.trip.plan_state || { stage: 'clarify' };
    let busy = false;
    let loaded = false;
    // a turn typed while the previous one is still being answered: it waits on screen,
    // marked as waiting, and goes out the moment the answer lands — the send button is
    // never a dead tap
    let nextQ = null;
    // since when the chat has been waiting, for the line under the dots
    let busySince = 0;

    // A trip whose chat never opened gets its first sentence now (see openingHello);
    // anything else — a thread that exists — waits for its history behind the dots.
    const hello = !(ctx.trip.plan_state || {}).opened ? openingHello(ctx.trip) : '';
    const openedAt = Date.now();
    body.innerHTML = `<div class="chat-thread" id="plan-thread"><div class="chat-msg ai${hello ? ' chat-in' : ''}"><span class="chat-avatar tz" aria-hidden="true"></span>${hello
      ? `<div class="chat-col"><div class="chat-bubble">${esc(hello)} <span class="chat-typing chat-typing-inline" aria-label="כותב…"><i></i><i></i><i></i></span></div>${waitNoteHtml(openedAt, 'opening')}</div>`
      : '<div class="chat-bubble chat-typing" aria-label="טוען…"><i></i><i></i><i></i></div>'}</div></div>`;
    // The composer floats over the thread, in the trip page's ask-bar clothes (glass, a
    // beam of light around the rim) — without the typing placeholder: that one invites
    // on the itinerary, and a chat already under way needs no inviting. The chips sit
    // above it: they are the one-tap answers to the last question.
    foot.innerHTML = '<div class="chat-chips" id="plan-chips"></div>';
    // the composer: one pill, the + for everything that is not typing (ChatUI)
    const PLACEHOLDER = 'כתבו לצפי מה תרצו…';
    const box = ChatUI.composer(foot, { id: 'plan', placeholder: PLACEHOLDER, maxLength: 2800, onSend: (v) => send(v) });
    const thread = body.querySelector('#plan-thread');
    const chips = foot.querySelector('#plan-chips');
    const input = box.input;
    const form = box.form;
    // a ticket, a booking, a screenshot — read on the device, sent as text; picked
    // from the + menu, which also holds the pasted plan and the connectors
    const attach = attachments(form, {
      button: false,
      stash: (file, text) => (typeof TripDocs !== 'undefined' ? TripDocs.stash(ctx, file, text) : Promise.resolve(false)),
      onState: (st) => box.setPlusState('has-files', st.hasFiles),
      onChange: () => {
        box.setPlaceholder(attach.count() ? 'מה לעשות עם זה? (אפשר גם לשלוח ככה)' : PLACEHOLDER);
        if (!attach.reading()) drainNext(); // a send that waited for the reading goes now
      },
    });
    box.plus.onclick = () => ChatUI.plusMenu(box.plus, [
      TripPages.canSnap ? { icon: ChatUI.ICON.camera, label: 'צילום', sub: attach.left() === 0 ? 'ניצלתם את שלושת הקבצים להיום' : 'כרטיס מודפס, שלט, תפריט — ישר מהמצלמה', disabled: attach.left() === 0, onClick: () => attach.snap() } : null,
      { icon: ChatUI.ICON.clip, label: 'צירוף מסמך', sub: attach.left() === 0 ? 'ניצלתם את שלושת הקבצים להיום' : 'כרטיס טיסה, אישור מלון, צילום מסך', disabled: attach.left() === 0, onClick: () => attach.open() },
      ChatUI.videoItem(box, (v) => send(v)),
      { icon: ChatUI.ICON.import, label: 'ייבוא תוכנית', sub: 'טקסט מ-AI אחר או מחבר — בונה או מתקן לפיו', onClick: () => ChatUI.importSheet(ctx, { onDone: imported }) },
      TM_APP ? null : { icon: ChatUI.ICON.plug, label: 'חיבורים', sub: 'יומן, Gmail, Drive — לקריאה, באישורכם', onClick: () => ChatUI.connectorsSheet(ctx) },
    ]);
    // the header's one tool: the import, a tap away but out of the conversation's way
    if (slots.tools) {
      slots.tools.innerHTML = `<button type="button" class="btn btn-ghost tp-tool-import" aria-label="ייבוא תוכנית" title="ייבוא תוכנית מ-AI אחר">${ChatUI.ICON.import}<span>ייבוא</span></button>`;
      slots.tools.querySelector('.tp-tool-import').onclick = () => ChatUI.importSheet(ctx, { onDone: imported });
    }
    const downBtn = ChatUI.scrollButton(body);
    // the live row under the dots while a turn works: what it is checking right now
    let stopPoll = null;
    let liveSteps = [];
    function startPoll(id) {
      stopPoll?.();
      liveSteps = [];
      stopPoll = ChatUI.progressPoll(id, (steps) => { liveSteps = steps; ChatUI.paintWork(thread.querySelector('.chat-wait .chat-work'), steps); });
    }
    function endPoll() { stopPoll?.(); stopPoll = null; liveSteps = []; }
    // what a new turn does to the viewport: a long answer must not be scrolled past —
    // the thread lands with the START of the newest message in view (the bottom only
    // when it fits), and only the newly arrived messages animate in
    let painted = 0;
    let deciding = false;
    // the dock owes an entrance: the milestone message goes up first, and the tabs
    // arrive under it a beat later, so the two read as one sentence
    let dockOwed = false;
    function milestone(row) {
      if (!row) return;
      msgs.push(shape(row));
      dockOwed = true;
    }
    const scroller = TripPlan.arrival(body, thread);

    const latestApplied = () => {
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (msgs[i].role === 'ai' && msgs[i].payload && msgs[i].payload.decision === 'applied') return msgs[i].id;
      }
      return null;
    };

    function paintChips() {
      const last = msgs[msgs.length - 1];
      const sugg = last && last.role === 'ai' && !busy ? (last.payload?.suggestions || []) : [];
      // the one chip that acts: offered once the days are being settled, and never while
      // a proposal is still waiting for a word
      const waiting = msgs.some((m) => m.role === 'ai' && m.payload && m.payload.decision === 'pending');
      const moreWeeks = !!(last?.payload?.built && last.payload.built.more);
      const fill = !busy && loaded && !waiting && (state.stage === 'days' || state.stage === 'done') && (!(last?.payload?.built) || moreWeeks)
        // a finished route with every day full has nothing to fill: the chip only confused
        && (moreWeeks || state.stage !== 'done' || !ctx.items || typeof TripDayRecs === 'undefined' || TripDayRecs.hasFreeDays(ctx.items(), ctx.trip.days));
      // choose is the one stage that offers a fork rather than a shortcut — שלב אחרי שלב
      // או בבת אחת — so its suggestions are not suggestions: they ARE the question the
      // message just asked, and they get painted as the choice, wide and loud, instead
      // of two quiet chips that scroll away with the rest
      // Only while they fit as buttons in one phone row, though: a side question asked before
      // the fork ("מה כתוב בתפריט?") brings three long suggestions, and as equal thirds their
      // words were painted over each other (Dec 27). Those are the ordinary scrolling chips.
      const longest = Math.max(0, ...sugg.map((q) => String(q).length));
      const choosing = state.stage === 'choose' && sugg.length > 1 && sugg.length * longest <= 34;
      // flight hours arrive weeks after the flights do — the card comes back on a chip,
      // instead of the traveller having to describe the change in words
      const reopenFlights = !busy && loaded && !flightsOpen && state.flights && state.flights.confirmed && state.stage !== 'flights';
      chips.className = choosing ? 'chat-chips chips-choice' : 'chat-chips';
      chips.innerHTML = sugg.map((q) => `<button type="button" class="chat-chip${choosing ? ' chip-choice' : ''}">${esc(q)}</button>`).join('') +
        (fill ? `<button type="button" class="chat-chip chip-build" id="plan-fill">${esc(moreWeeks ? NEXT_WEEK_CHIP : FILL_CHIP)}</button>` : '') +
        (reopenFlights ? '<button type="button" class="chat-chip chip-flights" id="plan-flights-edit">עדכון הטיסות</button>' : '');
      chips.querySelectorAll('.chat-chip:not(.chip-build):not(.chip-flights)').forEach((b) => { b.onclick = () => send(b.textContent); });
      chips.querySelector('#plan-fill')?.addEventListener('click', () => build(true));
      chips.querySelector('#plan-flights-edit')?.addEventListener('click', () => { flightsOpen = true; paint(); });
      chips.hidden = !chips.children.length;
    }

    // the calendar card's own state: one area per day, and the area being painted
    let dayAreas = null, palette = [], paintArea = null, paintedFrom = null;
    function syncCalendar() {
      const areas = state.areas || [];
      // the card is for choosing between areas: with one area (however many blocks the
      // AI cut it into) there is nothing to paint, so it stays off
      const distinct = [...new Map(areas.map((a) => [a.area, a])).values()];
      const show = loaded && !busy && state.stage === 'areas' && distinct.length >= 2;
      if (!show) { dayAreas = null; return; }
      const key = JSON.stringify(areas);
      if (paintedFrom === key && dayAreas) return; // the traveller's painting survives repaints
      paintedFrom = key;
      palette = distinct;
      dayAreas = new Array(ctx.trip.days).fill(palette[0].area);
      areas.forEach((a) => { for (let d = a.from; d <= a.to && d <= ctx.trip.days; d++) dayAreas[d - 1] = a.area; });
      paintArea = palette[0].area;
    }

    // the flights card's own state. `flightCard` is a live element, not markup: a repaint
    // re-appends it, so an hour half-typed into it survives the AI's next message.
    let flightLegs = null;
    let flightCard = null;
    let flightsFrom = null;
    let flightsBusy = false;
    let flightsOpen = false; // reopened from the chip, after the flights were settled

    function syncFlights() {
      const f = state.flights;
      const show = loaded && f && ((state.stage === 'flights' && !f.confirmed) || flightsOpen);
      if (!show) { flightLegs = null; flightCard = null; flightsFrom = null; return; }
      const key = JSON.stringify(f.legs) + (flightsOpen ? '|open' : '');
      if (flightsFrom === key && flightCard) return; // what is typed in the card stays
      flightsFrom = key;
      flightLegs = JSON.parse(JSON.stringify(f.legs || []));
      flightCard = document.createElement('div');
      flightCard.className = 'plan-card pc-flights';
      renderFlightCard();
    }

    function renderFlightCard() {
      if (!flightCard) return;
      const legs = flightLegs || [];
      flightCard.innerHTML = `
        <div class="pc-head">✈️ הטיסות</div>
        <p class="pc-text-p">${flightsOpen
          ? 'מה שתשנו כאן יחליף את תחנות הטיסה שבמסלול.'
          : 'מילאתי הצעה לפי היעדים שלכם — תקנו מה שצריך. שעות הן לא חובה, ואפשר להוסיף עצירות ביניים.'}</p>
        <div class="fl-legs">${legs.map((l, i) => flightLegHtml(ctx, l, i)).join('')
          || '<p class="pc-note">אין כאן טיסות — אפשר להוסיף אחת, או לדלג.</p>'}</div>
        <button type="button" class="fl-add fl-add-leg" data-act="leg-add">+ טיסה נוספת</button>
        <div class="pc-foot">
          <button type="button" class="btn btn-amber fl-save"${flightsBusy ? ' disabled' : ''}>${ICON.check} ${flightsOpen ? 'עדכון הטיסות' : 'שומרים את הטיסות'}</button>
          <button type="button" class="btn btn-ghost fl-skip"${flightsBusy ? ' disabled' : ''}>${flightsOpen ? 'ביטול' : 'אין לנו טיסות עדיין'}</button>
        </div>`;
      // the picker is attached per field, and a rebuild makes new fields — so it is
      // attached here rather than once, and the pick writes straight into the model
      flightCard.querySelectorAll('.fl-air').forEach((input) => {
        attachAirportPicker(input, (picked) => {
          const leg = flightLegs[+input.dataset.i];
          if (!leg) return;
          if (input.dataset.side === 'stop') Object.assign(leg.stops[+input.dataset.k] || {}, picked);
          else leg[input.dataset.side] = picked;
        });
      });
    }

    // The card is the truth about what is typed in it; flightLegs is the truth about its
    // structure. Read before anything rebuilds the markup, and before saving.
    function readFlightCard() {
      if (!flightCard || !flightLegs) return;
      const legOf = (el) => flightLegs[+el.dataset.i];
      flightCard.querySelectorAll('.fl-day').forEach((sel) => { if (legOf(sel)) legOf(sel).day = +sel.value; });
      const times = [
        ['.fl-t-depart', (leg, el) => { leg.depart = el.value; }],
        ['.fl-t-arrive', (leg, el) => { leg.arrive = el.value; }],
        ['.fl-t-sarrive', (leg, el) => { if (leg.stops[+el.dataset.k]) leg.stops[+el.dataset.k].arrive = el.value; }],
        ['.fl-t-sdepart', (leg, el) => { if (leg.stops[+el.dataset.k]) leg.stops[+el.dataset.k].depart = el.value; }],
      ];
      for (const [sel, apply] of times) {
        flightCard.querySelectorAll(sel).forEach((el) => { const leg = legOf(el); if (leg) apply(leg, el); });
      }
      flightCard.querySelectorAll('.fl-air').forEach((input) => {
        const leg = legOf(input);
        if (!leg) return;
        if (input.dataset.side === 'stop') {
          const stop = leg.stops[+input.dataset.k];
          if (stop) Object.assign(stop, resolveAirport(input.value, stop));
        } else {
          leg[input.dataset.side] = resolveAirport(input.value, leg[input.dataset.side]);
        }
      });
    }

    // add / remove a leg or a stopover: read what is on screen, change the shape, redraw
    function editFlights(fn) {
      readFlightCard();
      fn();
      renderFlightCard();
    }

    function addLeg() {
      // a new leg starts where the trip currently is — the last flight that was not the
      // way home, since chaining off the return leg would start it back at TLV. One end
      // pre-filled, so only the other has to be typed.
      const prior = [...flightLegs].reverse().find((l) => l.kind !== 'return');
      const last = flightLegs[flightLegs.length - 1];
      flightLegs.push({
        kind: 'inner',
        day: Math.min((prior ? prior.day : (last ? last.day : 0)) + 1, ctx.trip.days),
        from: prior ? { ...prior.to } : { code: '', name: '' },
        to: { code: '', name: '' },
        depart: '', arrive: '', stops: [],
      });
    }

    async function saveFlights() {
      if (flightsBusy || busy || !flightLegs) return;
      readFlightCard();
      const legs = flightLegs;
      const named = (a) => !!(a && (a.code || a.name));
      if (!legs.length || legs.some((l) => !named(l.from) || !named(l.to))) {
        TripPages.toast('לכל טיסה צריך שדה תעופה בשני הקצוות');
        return;
      }
      flightsBusy = true;
      busy = true;
      renderFlightCard();
      paint();
      try {
        const r = await api(ctx, '/flights', { method: 'POST', body: JSON.stringify({ legs }) });
        state = r.state;
        ctx.trip.plan_state = state;
        if (r.items) ctx.replaceItems(r.items);
        if (r.side) ctx.applySide?.(r.side);
        if (r.said) msgs.push({ role: 'user', text: r.said, payload: { receipt: true } });
        if (r.follow) msgs.push(shape(r.follow));
        milestone(r.milestone);
        flightsOpen = false;
        flightLegs = null;
        flightCard = null;
        flightsFrom = null;
        flightsBusy = false;
        busy = false;
        paint();
        if (r.quota) { outOfQuota(r.quota); return; }
        drainNext();
        TripPages.toast('הטיסות נכנסו למסלול ✓', 'ok');
        TRIPMAKER.track?.('plan_flights', { code: ctx.trip.share_code, legs: legs.length });
      } catch (err) {
        flightsBusy = false;
        busy = false;
        renderFlightCard();
        paint();
        TripPages.toast((err && err.message) || 'לא הצלחתי לשמור את הטיסות');
      }
    }

    // "אין לנו טיסות עדיין" — the stage moves on and nothing is written. Reopened from
    // the chip, the same button is a plain ביטול and touches nothing at all.
    async function skipFlights() {
      if (flightsBusy || busy) return;
      if (flightsOpen) {
        flightsOpen = false;
        flightLegs = null;
        flightCard = null;
        flightsFrom = null;
        paint();
        return;
      }
      flightsBusy = true;
      busy = true;
      renderFlightCard();
      paint();
      try {
        const r = await api(ctx, '/flights', { method: 'POST', body: JSON.stringify({ skip: true }) });
        state = r.state;
        ctx.trip.plan_state = state;
        if (r.items) ctx.replaceItems(r.items);
        if (r.said) msgs.push({ role: 'user', text: r.said, payload: { receipt: true } });
        if (r.follow) msgs.push(shape(r.follow));
        milestone(r.milestone);
        flightLegs = null;
        flightCard = null;
        flightsFrom = null;
        flightsBusy = false;
        busy = false;
        paint();
        if (r.quota) outOfQuota(r.quota);
        else drainNext();
      } catch (err) {
        flightsBusy = false;
        busy = false;
        renderFlightCard();
        paint();
        TripPages.toast((err && err.message) || 'לא הצלחתי — נסו שוב');
      }
    }

    // the opening sentence painted before the thread arrived, kept until it does: a paint
    // before load (the composer's own first paint) must not blank the chat back to nothing
    const placeholder = thread.innerHTML;
    // the opening grows once: the stored message starts with the very sentence already on
    // screen, so that part stays put and only the rest fades in after it
    let grown = !hello;
    const pendingHtml = () => `
      <div class="chat-msg user chat-in chat-pending"><div class="chat-bubble">${ChatUI.userText(nextQ)}</div>
        <small class="chat-pending-note">יישלח ברגע שאסיים לענות</small></div>`;
    function growOpening() {
      if (grown || !loaded) return;
      grown = true;
      const bubble = thread.querySelector('.chat-msg.ai .chat-bubble');
      const text = msgs[0] && msgs[0].role === 'ai' ? msgs[0].text || '' : '';
      if (!bubble || !text.startsWith(hello)) return;
      bubble.innerHTML = `${esc(hello)} <span class="chat-rest">${esc(text.slice(hello.length).trim())}</span>`;
    }

    function paint() {
      if (busy && !busySince) busySince = Date.now();
      if (!busy) busySince = 0;
      const la = latestApplied();
      syncCalendar();
      syncFlights();
      if (!loaded && !msgs.length) {
        if (!thread.querySelector('.chat-msg.ai')) thread.innerHTML = placeholder; // never re-animate it
        thread.querySelector('.chat-pending')?.remove();
        if (nextQ) thread.insertAdjacentHTML('beforeend', pendingHtml());
        paintChips();
        return;
      }
      thread.innerHTML = msgs.map((m, i) => msgHtml(m, i, la, ctx)).join('') +
        (dayAreas ? areaCalendarHtml(ctx, dayAreas, palette, paintArea) : '');
      // re-appended, never re-rendered: the element holds what is typed in it. Its two
      // buttons are the one thing a repaint does touch — they follow `busy`, so the card
      // never offers a save while the chat is mid-turn.
      if (flightCard) {
        thread.appendChild(flightCard);
        flightCard.querySelectorAll('.fl-save, .fl-skip').forEach((b) => { b.disabled = busy || flightsBusy; });
      }
      // while a card shows its own "מכניסים למסלול…" the thinking bubble would be saying
      // the same thing twice — it waits until the card has flipped
      if (busy && !deciding) thread.insertAdjacentHTML('beforeend', `
        <div class="chat-msg ai chat-in chat-wait"><span class="chat-avatar tz" aria-hidden="true"></span>
          <div class="chat-col">${ChatUI.workHtml(liveSteps, { live: true })}<div class="chat-bubble chat-typing" aria-label="חושב…"><i></i><i></i><i></i></div>
          ${waitNoteHtml(busySince)}</div></div>`);
      // the turn typed ahead sits under the dots, plainly not sent yet
      if (nextQ) thread.insertAdjacentHTML('beforeend', pendingHtml());
      box.setBusy(busy);
      box.setPlaceholder(busy ? 'אפשר כבר לכתוב — אשלח כשאסיים' : attach.count() ? 'מה לעשות עם זה? (אפשר גם לשלוח ככה)' : PLACEHOLDER);
      paintChips();
      growOpening();
      painted = scroller.settle(msgs, painted, loaded);
      downBtn.check();
      if (dockOwed) {
        dockOwed = false;
        // the picks for the free days are due now, with everything the conversation just
        // settled behind them — the server started the pass as it wrote the milestone, and
        // this is the page joining it, so the itinerary one tap away is already filling
        TripDayRecs.start();
        // the message lands first, the tabs arrive under it a beat later, and only then
        // does the thread settle on the panel: a normal turn scrolls to the START of the
        // new answer, and here the end of it — the two ways on — is the whole point
        setTimeout(() => {
          TripPages.revealDock({ spark: true });
          setTimeout(() => body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' }), 700);
        }, 500);
      }
    }

    // the day's allowance is spent: the gentle card, with the referral numbers filled
    // in as soon as they arrive
    async function outOfQuota(kind) {
      msgs.push(quotaMsg(kind));
      paint();
      await loadReferral();
      paint();
      TRIPMAKER.track?.('quota_hit', { code: ctx.trip.share_code, kind });
    }

    async function confirmAreas() {
      const blocks = blocksOf(dayAreas, palette);
      if (blocks.length > 12) { TripPages.toast('יותר מדי מעברים בין אזורים — כדאי לאחד ימים סמוכים'); return; }
      try {
        // the server reads the split in the model's shape (day_from/day_to)
        const areas = blocks.map((b) => ({ area: b.area, day_from: b.from, day_to: b.to, cities: b.cities }));
        const r = await api(ctx, '', { method: 'PATCH', body: JSON.stringify({ areas }) });
        state = r.state;
        ctx.trip.plan_state = state;
      } catch (err) { TripPages.toast(err.message || 'לא הצלחתי לשמור את החלוקה'); return; }
      dayAreas = null;
      send('מאשרים את החלוקה: ' + blocks.map((b) => `${b.area} ימים ${b.from}–${b.to}`).join(', '), { receipt: true });
    }

    // A card whose place is already a stop says on which day — the thread comes from the
    // server, and a ➕ pressed before a reload must not be offered again after it.
    const sameSpot = (c, it) => (c.google_place_id && c.google_place_id === it.google_place_id)
      || (c.place_query && c.place_query === it.place_query)
      || (Number.isFinite(c.lat) && Number.isFinite(+it.lat) && it.lat !== null
        && Math.abs(c.lat - it.lat) < 0.0005 && Math.abs(c.lon - it.lon) < 0.0005);
    const shape = (row) => ({
      ...row,
      cards: (row.payload?.cards || []).map((c) => {
        const card = TripRecs.fromServerCard(c, ctx);
        const stop = !card.added && ctx.items ? ctx.items().find((it) => it.category !== 'נסיעה' && sameSpot(card, it)) : null;
        if (stop) card.added = stop.day_number;
        return card;
      }),
    });

    async function load() {
      try {
        const early = takePrefetch(ctx.trip.share_code);
        const r = early ? await early.catch(() => api(ctx, '')) : await api(ctx, '');
        state = r.state;
        ctx.trip.plan_state = state;
        msgs = (r.messages || []).map(shape);
        writeCache(ctx.trip.share_code, r);
        if (r.files_remaining !== undefined) attach.setRemaining(r.files_remaining);
        loaded = true;
      } catch (err) {
        msgs = [{ role: 'ai', text: (err && err.message) || 'לא הצלחתי לטעון את התכנון — נסו לרענן', payload: {} }];
        // nothing can be sent into a thread that did not load: what was typed goes back
        if (nextQ) { box.set(nextQ); nextQ = null; }
      }
      paint();
      flush = () => {
        if (!queued || !loaded) return;
        const q = queued;
        queued = null;
        send(q);
      };
      flush();
      drainNext();
      if (loaded && autobuildDue()) autobuild();
      else {
        window.tmCurtainOff?.();
        if (loaded && fillNextDue()) build(true);
      }
    }

    // the turn typed ahead goes out once the chat is free again — never while a card is
    // still deciding, a build is running, or the thread has not loaded
    function drainNext() {
      if (!nextQ || busy || !loaded || building) return;
      const q = nextQ;
      nextQ = null;
      send(q);
    }

    startWaitTicker(thread);

    // =================================================================
    //  TURNS
    // =================================================================

    async function send(text, { receipt = false } = {}) {
      let q = text.trim();
      // the documents in the strip go with this turn — once they are read. A send while
      // one is still being read waits for it (a second tap is not a second send).
      const files = receipt ? [] : attach.list();
      if (!q && !files.length) {
        if (!receipt && attach.reading()) TripPages.toast('רגע — עוד קוראים את הקובץ במכשיר');
        return;
      }
      if (!receipt && attach.reading()) {
        TripPages.toast('רגע — עוד קוראים את הקובץ, ואז אשלח');
        nextQ = nextQ || q || ' ';
        return;
      }
      // mid-turn, or before the thread is in: the message waits on screen instead of the
      // tap doing nothing. One waits at a time; a second one joins it as a new line.
      if (busy || !loaded || building) {
        if (receipt) return;
        nextQ = nextQ ? `${nextQ}\n${q}` : (q || ' ');
        box.clear();
        paint();
        return;
      }
      if (!q) q = files.length === 1 ? `צירפתי קובץ: ${files[0].name}` : `צירפתי ${files.length} קבצים`;
      const mine = { role: 'user', text: q, payload: receipt ? { receipt: true } : (files.length ? { files: files.map((f) => ({ name: f.name, kind: f.kind })) } : {}) };
      msgs.push(mine);
      busy = true;
      box.clear();
      paint();
      const turn = ChatUI.turnId();
      startPoll(turn);
      try {
        const r = await api(ctx, '', { method: 'POST', body: JSON.stringify({ message: text.trim(), receipt, attachments: files, turn_id: turn }) });
        endPoll();
        attach.clear();
        if (r.sent) Object.assign(mine, r.sent); // the stored row says how each file was read
        if (r.files_remaining !== undefined) attach.setRemaining(r.files_remaining);
        lastOne(r.remaining, 'plan');
        if (r.side) ctx.applySide?.(r.side);
        state = r.state;
        ctx.trip.plan_state = state;
        if (r.approved_message_id) {
          const m = msgs.find((x) => x.id === r.approved_message_id);
          if (m) m.payload = { ...m.payload, decision: 'applied', undo: true };
        }
        msgs.push(shape(r.message));
        milestone(r.milestone);
        if (r.items) ctx.replaceItems(r.items);
        await promoteAreas();
        TRIPMAKER.track?.('plan_turn', { code: ctx.trip.share_code, stage: state.stage, files: files.length });
        busy = false;
        paint();
        if (r.message.payload && r.message.payload.build === 'once') build(false);
        else drainNext();
      } catch (err) {
        endPoll();
        busy = false;
        // what was typed ahead goes back into the box rather than out after a failure
        if (nextQ) { box.set(nextQ); nextQ = null; }
        if (err && err.quota) { outOfQuota(err.quota); return; }
        msgs.push({ role: 'ai', text: (err && err.message) || 'משהו השתבש בדרך — נסו שוב בעוד רגע.', payload: {}, transient: true });
        paint();
      }
    }

    // a tap on the card is an answer: the server writes (or refuses) the proposal, then
    // hears the decision as a turn and comes back with the next step — so the thread
    // shows the traveller's "✓ אישרתי…" and the AI's reply, exactly like a typed one
    async function decide(id, decision, btn) {
      if (busy) return;
      btn.disabled = true;
      const answered = decision !== 'undo';
      const target = msgs.find((m) => m.id === id);
      const was = target && target.payload ? target.payload.decision : null;
      if (target && answered) { target.payload = { ...target.payload, decision: 'deciding', deciding: decision }; busy = true; deciding = true; paint(); }
      try {
        const r = await api(ctx, '/decide', { method: 'POST', body: JSON.stringify({ message_id: id, decision }) });
        deciding = false;
        const i = msgs.findIndex((m) => m.id === id);
        if (i !== -1) msgs[i] = shape(r.message);
        if (r.said) msgs.push({ role: 'user', text: r.said, payload: { receipt: true } });
        if (r.state) { state = r.state; ctx.trip.plan_state = state; }
        if (r.approved_message_id) {
          const m = msgs.find((x) => x.id === r.approved_message_id);
          if (m) m.payload = { ...m.payload, decision: 'applied', undo: true };
        }
        if (r.follow) msgs.push(shape(r.follow));
        milestone(r.milestone);
        if (r.items) ctx.replaceItems(r.items);
        if (r.side) ctx.applySide?.(r.side);
        busy = false;
        if (r.quota) { outOfQuota(r.quota); return; }
        TripPages.toast(decision === 'accept' ? 'הטיול עודכן ✓' : decision === 'undo' ? 'השינוי בוטל' : 'ההצעה נדחתה', decision === 'accept' ? 'ok' : undefined);
        TRIPMAKER.track?.('plan_decide', { code: ctx.trip.share_code, decision });
        await promoteAreas();
        if (r.follow && r.follow.payload && r.follow.payload.build === 'once') { paint(); build(false); return; }
      } catch (err) {
        busy = false;
        deciding = false;
        if (target && was) target.payload = { ...target.payload, decision: was };
        TripPages.toast((err && err.message) || 'לא הצלחתי — נסו שוב');
      }
      paint();
      drainNext();
    }

    // the areas the conversation settled become the trip's destinations — with
    // coordinates the browser geocodes from each area's first city, exactly as the
    // wizard did — so the calendar colors, the map and the per-area editor all see them
    let promoting = false;
    async function promoteAreas(plan) {
      const areas = plan || state.areas || [];
      const trip = ctx.trip;
      const base = (trip.destinations || [])[0];
      if (promoting || !base || (trip.destinations || []).length !== 1 || areas.length < 2) return;
      const names = [...new Set(areas.map((a) => a.area))];
      if (names.length < 2 || names.every((n) => n === base.name)) return;
      promoting = true;
      try {
        const dests = [];
        for (const name of names) {
          const city = (areas.find((a) => a.area === name)?.cities || [])[0];
          const hit = city && typeof GEO !== 'undefined' ? (await GEO.searchPlaces(city).catch(() => []))[0] : null;
          dests.push({ name, country: base.country || base.name, lat: hit ? hit.lat : base.lat, lon: hit ? hit.lon : base.lon });
        }
        const updated = await TRIPMAKER.api('/api/trips/' + trip.id, { method: 'PATCH', body: JSON.stringify({ destinations: dests }) });
        ctx.setDestinations(updated.destinations || dests);
      } catch { /* the areas still live in the plan state; the trip page catches up on reload */ }
      promoting = false;
    }

    // =================================================================
    //  THE BUILD — "בבת אחת", or filling the rest around the anchors
    // =================================================================

    let building = false;
    async function build(fill, { auto = false } = {}) {
      if (building) return false;
      // the route is already writing the next days behind the page (trip.js buildRest):
      // a second build of the same days would write them twice
      if (fill && ctx.restBusy && ctx.restBusy()) {
        TripPages.toast('הימים הבאים כבר נבנים ברקע — הם יופיעו במסלול בעוד רגע', 'ok');
        return false;
      }
      building = true;
      const long = ctx.trip.days > BUILD_WHOLE_MAX;
      const span = long ? (fill ? BUILD_WEEK : BUILD_FIRST) : ctx.trip.days;
      // leaving before the route is written (the button at the top, the last card, a
      // destination with no deck): the trip page as it stands, told that a build is on its
      // way so it shows the days coming the way a long trip's next week comes (trip.js
      // routeBuilding). The build itself goes on: its request is keepalive, and the route
      // writes the trip whether or not anyone is still holding the answer. A trip's first
      // build is left without leaving the page: the trip is under this screen already, and
      // loading it again was another empty wait of up to eight seconds on a slow phone.
      let exited = false;
      const exit = (why) => {
        exited = true;
        document.removeEventListener('visibilitychange', onHide);
        if (auto) { ctx.showBuild({ why }); lift(); return; }
        try {
          sessionStorage.setItem('tm_route_building_' + ctx.trip.share_code, JSON.stringify({
            t: Date.now() - overlay.seconds() * 1000, count: (ctx.items && ctx.items().length) || 0,
            days: span, fill, auto, why,
          }));
        } catch { /* the page opens on what it has, and the days show on the next visit */ }
        landOnRoute();
      };
      const overlay = showOverlay(long ? (fill ? 'את השבוע הבא' : 'את הימים הראשונים') : fill ? 'את שאר הימים' : 'את הטיול',
        { days: span, long: long && !fill ? ctx.trip.days : 0, exit });
      // the screen goes off once the trip page under it has been drawn as it now stands
      const lift = () => setTimeout(() => {
        const el = document.querySelector('.ai-overlay');
        if (el) el.classList.add('lifting');
        document.querySelector('.bs-exit')?.classList.add('lifting');
        setTimeout(() => overlay.remove(), 240);
      }, 60); // the deck has left by now: any longer and the screen stands empty
      const before = lastBuiltId();
      // Whoever walks away mid-build is the number this screen exists to shrink, so it is
      // counted: how many seconds in, and whether the tab was closed or only set aside.
      // And a traveller who went to another tab finds the news in this one's title.
      const title0 = document.title;
      let left = false;
      const onHide = () => {
        if (document.visibilityState !== 'hidden' || left) return;
        left = true;
        TRIPMAKER.trackNow?.('plan_build_left', { code: ctx.trip.share_code, fill, auto, seconds: overlay.seconds(), days: ctx.trip.days });
      };
      document.addEventListener('visibilitychange', onHide);
      TRIPMAKER.track?.('plan_build_start', { code: ctx.trip.share_code, fill, auto, days: ctx.trip.days });
      try {
        let r;
        if (auto) r = await FirstBuild.start(ctx.trip, { ask: true, building: ctx.building }).done;
        else try {
          r = await api(ctx, '/build', { method: 'POST', body: JSON.stringify({ fill, auto }), keepalive: true });
        } catch (err) {
          // a long build outlives the hops in front of the server: Cloudflare cuts the wait
          // at 100 s (524), a phone drops its connection, a proxy answers 502 — while the
          // route keeps going and writes the trip. On 2026-11-02 a 4-day Rome build landed
          // at 55 s behind a "שגיאה 502" that never went away. So a failure that did not
          // come from the route itself waits for the build to show up before it is believed.
          if (!err || err.quota || !(err.relayed || !err.status)) throw err;
          // (over the deck of places nothing is said: the swipes are the waiting —
          // Ofir, 2026-12-15: "אין מה לכתוב יותר בזמן הטעינה")
          if (!overlay.deckShown()) overlay.say('הבנייה עדיין רצה — מחכים לה… ✈️');
          r = await awaitBuilt(before);
          if (!r) throw err;
        }
        // (left for the trip page already: the days are on it — trip.js routeBuilding)
        if (exited) {
          if (r.state) { state = r.state; ctx.trip.plan_state = state; }
          building = false;
          await promoteAreas(r.plan);
          return true;
        }
        overlay.done();
        // The route's first screen should open with its photos (Ofir, 2026-12-14: "עדיף
        // לטעון עוד כמה שניות ושיהיה במבט הראשון את התמונות במסלול"): while the screen
        // still stands, the first day's photos are asked for and decoded, and the trip
        // and its cover are read once so the page that opens finds them warm. Four
        // seconds at most; what is not in by then fades in on the route.
        if (!overlay.deckShown()) overlay.say('המסלול מוכן — מסדרים את התמונות של היום הראשון… ✈️');
        const warm = warmRoute(r.items || []);
        if (document.visibilityState === 'hidden') document.title = '✓ המסלול מוכן · ' + title0;
        // (a build that found its days already written by another page answers with the
        // route alone: nothing of the thread changed here)
        if (r.state) { state = r.state; ctx.trip.plan_state = state; }
        if (r.plan) await promoteAreas(r.plan);
        TRIPMAKER.track?.('plan_build', { code: ctx.trip.share_code, fill, auto, count: (r.items || []).length, seconds: overlay.seconds(), away: left, days: ctx.trip.days, part: r.part ? r.part.to : 0, ...(r.timing ? { t_model: r.timing.ai, t_places: r.timing.places, t_road: r.timing.road, t_hours: r.timing.hours, photon: r.timing.photon, photon_bad: r.timing.photon_bad } : {}) });
        // the free days' picks are only started here, never waited for: the trip opens
        // the moment its route exists, and the picks land on the itinerary in their own
        // block (trip-dayrecs.js blockHtml holds its room with three quiet cards) while
        // the route is already being read (Ofir, 2026-12-15: "אין מה לחכות להמלצות
        // שיתחיל בלי המלצות ויטען אחרי שהטיול נוצר"). The start is one short call that
        // the server answers as soon as its pass is under way; the page asks again on open.
        if (TripDayRecs.hasFreeDays(r.items, ctx.trip.days)) {
          await Promise.race([
            TripDayRecs.prepare(ctx.trip, { waitMs: 0 }).catch(() => null),
            new Promise((ok) => setTimeout(ok, 1500)),
          ]);
        }
        await warm;
        // the itinerary is the point now: land on its days, the chat stays a tab away —
        // after the traveller's tap when the deck of places is up (overlay.ready). The
        // button comes only now, when everything is in: a tap on it leaves at once.
        // (its button says the route is ready: no line under the title repeats it)
        const waiting = overlay.ready();
        await waiting;
        // the page is about to go: its going is not someone walking away mid-build (every
        // landing used to count as one in plan_build_left)
        document.removeEventListener('visibilitychange', onHide);
        if (auto) { building = false; ctx.landBuild(r); lift(); return true; }
        landOnRoute();
        return true;
      } catch (err) {
        building = false;
        // on the trip page already: it says so there, with the way to try again
        if (exited) return true;
        // a trip with no route has one screen that can say what happened and go on from
        // there: its own page, where the days should have been
        if (auto && !(err && (err.quota || err.aiOff))) { document.removeEventListener('visibilitychange', onHide); ctx.showBuild({ why: 'failed', failed: true }); lift(); return true; }
        overlay.remove();
        document.removeEventListener('visibilitychange', onHide);
        TRIPMAKER.track?.('plan_build_failed', { code: ctx.trip.share_code, fill, auto, seconds: overlay.seconds(), status: (err && err.status) || 0, quota: !!(err && err.quota) });
        if (err && err.quota) { outOfQuota(err.quota); return false; }
        msgs.push({ role: 'ai', text: '⚠️ ' + ((err && err.message) || 'הבנייה נכשלה — נסו שוב'), payload: {}, transient: true });
        paint();
        return false;
      }
    }

    // ---- the wizard's trip: built before anything is asked (routes/plan.js AUTOBUILD_TEXT) ----
    // Whether it runs already is the server's to say, not this tab's (first-build.js): a
    // reload in the middle never gets here, the trip page shows that build instead.
    // "the next week", asked for from the route itself (trip.js paintNextWeek): the page
    // came here to build it, so it starts without a second tap. The mark is read once.
    const fillNextDue = () => {
      let due = false;
      try { due = sessionStorage.getItem('tm_fill_next') === ctx.trip.share_code; sessionStorage.removeItem('tm_fill_next'); } catch { /* no mark */ }
      return due && !!state && state.stage === 'done' && ctx.trip.days > BUILD_WHOLE_MAX;
    };
    // ...and never over a route that exists. The automatic build replaces the trip's stops,
    // and on 2026-11-30 it ran twice more on a 24-day China trip that was already built
    // and edited: the thread came back from the phone's offline copy as it stood before
    // the first build (public/sw.js answered a dropped request from its cache), said
    // "not built yet", and the traveller's days were wiped to five, twice in ten minutes.
    // What the thread says is no longer enough: the page must be holding an empty trip,
    // and the server refuses an automatic build over stops as well (routes/plan.js).
    const hasRoute = () => !!(ctx.items && ctx.items().length);
    const autobuildDue = () => !!(state && state.autobuild && state.stage !== 'done' && !lastBuiltId() && !hasRoute());
    const autobuild = () => build(false, { auto: true });

    // what the route opens on, made ready behind the build screen (see build())
    function warmRoute(items) {
      const code = ctx.trip.share_code;
      const days = items.map((it) => +it.day_number).filter((d) => d > 0);
      const first = days.length ? Math.min(...days) : 1;
      const ids = items.filter((it) => +it.day_number === first).map((it) => it.id).filter(Boolean);
      // TripPhotos is a const global, not a property of window: `window.TripPhotos` was
      // always undefined, so a new trip opened with none of its photos warmed
      const photos = typeof TripPhotos !== 'undefined' && TripPhotos.prewarm
        ? TripPhotos.prewarm(code, ids, 4000).catch(() => 0) : Promise.resolve(0);
      const deadline = new Promise((ok) => setTimeout(ok, 4000));
      // the trip itself (the page asks for it first thing) and its cover, decoded
      const trip = TRIPMAKER.api(`/api/trips/code/${encodeURIComponent(code)}`).then((t) => {
        const src = t && t.trip ? t.trip.cover_image : t && t.cover_image;
        if (!src) return;
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        return img.decode ? img.decode().catch(() => {}) : null;
      }).catch(() => {});
      return Promise.race([Promise.all([photos, trip]), deadline]);
    }

    // A full load of the trip page, scrolled to the days (trip.js reads the mark). Not a
    // #route hash: from /trip/CODE#plan that is a same-page hash change, and the page — still
    // veiled, still holding the empty draft — would never reload.
    function landOnRoute() {
      if (landing) return; // a second tap, or the build's own end after a tap
      landing = true;
      try { sessionStorage.setItem('tm_land_route', ctx.trip.share_code); } catch { /* lands at the top */ }
      const url = `/trip/${ctx.trip.share_code}`;
      // from /trip/CODE (no hash) the same address is a reload the browser may sit on
      // without a sign; replace() always loads, and a stalled load gets one more push
      const go = () => { if (location.pathname + location.search === url && !location.hash) location.reload(); else location.replace(url); };
      go();
      setTimeout(go, 8000); // still here: the load stalled — ask once more
    }
    let landing = false;

    // the newest "built" message in the thread — the mark a finished build leaves
    function lastBuiltId(list) {
      const rows = list || msgs;
      for (let i = rows.length - 1; i >= 0; i--) {
        if (rows[i].payload && rows[i].payload.built && rows[i].id) return String(rows[i].id);
      }
      return null;
    }

    // after the request was lost on the way: read the thread until a build newer than
    // the one before shows up (the route's own limit is 300 s), or give up and say so
    async function awaitBuilt(before) {
      const until = Date.now() + 5 * 60 * 1000;
      while (Date.now() < until) {
        await new Promise((ok) => setTimeout(ok, 5000));
        try {
          const r = await api(ctx, '');
          const id = lastBuiltId(r.messages || []);
          if (id && id !== before) {
            const t = await TRIPMAKER.api(`/api/trips/code/${ctx.trip.share_code}`).catch(() => ({}));
            return { state: r.state, plan: null, items: t.items || [] };
          }
        } catch { /* the network may still be coming back — keep reading */ }
      }
      return null;
    }

    // How long a build takes, said out loud. The model writes the days in about twenty
    // seconds; then every place it named is looked up on the map, one polite request at a
    // time (lib/places.js), and that is most of the wait: a 4-day Rome landed at 55 s, a
    // 7-day Tel Aviv at 117 s. The first stranger to meet the automatic build (Nov 18)
    // watched a compass and a line of quips for 69 seconds — no clock, no bar, nothing
    // that said how far along it was — and left 48 seconds before their route was ready.
    // So the screen now says roughly how long, shows how far, and names the step it is on.
    //
    // 2026-11-29: the lookups were most of the wait because the geocoder was mostly not
    // answering (lib/places.js) — with that fixed a 6-day Barcelona landed in 26 s, half
    // of it the model. The estimate follows what builds take now; a clock that promises
    // two minutes for half a minute's work reads as a reason to leave.
    const buildEstimate = (days) => Math.min(120, Math.max(25, 14 + 4 * (days || 4)));
    // how long a build really takes here, per day of trip, from the last few builds on
    // this browser (the estimate above is the screen's promise, kept generous on purpose).
    // A first visit goes by Dec 2026's measure: ~7–11 s for four days.
    const BUILD_PACE = 'tm_build_pace';
    // Dec 19: the days are written side by side (routes/ai.js aiWriteBlock), so a build
    // takes about as long for four days as for a week: what it took here last time, and on
    // a first visit the median of the real builds since Dec 1 (27 s; 21–38 s for half of
    // them). The old per-day pace said 8 s for four days, so the deck asked "is there time?"
    // and was told no on every first build — it reached nobody but the owner's own phone.
    const BUILD_SECS = 'tm_build_secs';
    function typicalBuild() {
      let secs = 24;
      try { const v = +localStorage.getItem(BUILD_SECS); if (v > 3 && v < 300) secs = v; } catch { /* first-visit pace */ }
      return secs;
    }
    function rememberBuild(days, secs) {
      if (!(secs > 0)) return;
      try {
        const old = +localStorage.getItem(BUILD_SECS);
        localStorage.setItem(BUILD_SECS, String(old > 0 ? +(old * 0.6 + secs * 0.4).toFixed(1) : +secs.toFixed(1)));
        localStorage.removeItem(BUILD_PACE);
      } catch { /* the next build goes by the default */ }
    }
    // the deck's question: what they want to see there — the destination by name when the
    // trip has one or two, the trip itself when it has more
    function pickTitle() {
      const names = (Array.isArray(ctx.trip.destinations) ? ctx.trip.destinations : []).filter((d) => d && d.name).map((d) => d.name);
      const where = names.length && names.length <= 2 ? listNames(names) : names.length ? '' : (ctx.trip.destination || '');
      return where ? `מה בא לכם לראות ב${where}?` : 'מה בא לכם לראות בטיול?';
    }
    // opts.days — a build's screen: the estimate, the bar, the steps and the deck of the
    // destination's places. Without it (waiting on a build another load started) only the
    // title and the quips show. The screen itself is a component (web/src/trip/build.jsx):
    // one state draws all of it, so no line, bar or deck is ever left half way.
    function showOverlay(label, opts = {}) {
      const est = opts.days ? buildEstimate(opts.days) : 0;
      // under the build screen the page opened with (lib/build-boot.js): solid, and on at
      // once, so when that screen lifts there is only this one under it — never the chat
      const booted = document.documentElement.classList.contains('tm-boot');
      // the deck shows only while the build has at least ~5 seconds still to run by the
      // last builds' pace (typicalBuild); a build that is nearly done gets the plain screen
      const started = Date.now();
      const typical = typicalBuild();
      const screen = TripUI.buildScreen({
        label, est, long: opts.long || 0, code: ctx.trip.share_code, booted, deck: !!est,
        worth: (finished) => !finished && typical - (Date.now() - started) / 1000 >= 5,
        pick: pickTitle(), exit: opts.exit || null,
      });
      // the screen held for this one (trip.js) lifts off once this one has been drawn
      // (or half a second later, when the browser is too busy to hand out frames: it stood over
      // the finished screen and its way out for as long as it took, Dec 31)
      if (booted) {
        requestAnimationFrame(() => requestAnimationFrame(() => window.tmCurtainOff?.()));
        setTimeout(() => window.tmCurtainOff?.(), 500);
      }
      else window.tmCurtainOff?.();
      return {
        ...screen,
        done: () => {
          if (opts.days) rememberBuild(opts.days, (Date.now() - started) / 1000);
          screen.done();
        },
      };
    }

    // =================================================================
    //  WIRING
    // =================================================================

    thread.addEventListener('click', (e) => {
      if (handleCardClick(e, ctx)) return;
      const msgEl = e.target.closest('.chat-msg.ai');
      if (msgEl && e.target.closest('.ca-btn') && ChatUI.handleActionClick(e, msgs[+msgEl.dataset.i]?.text)) return;
      // "עבור לדף המסלול" — the chat closes the way its own back button closes it, so
      // the history entry it holds goes with it
      if (e.target.closest('.pu-go')) { TripPages.close(); return; }
      const day = e.target.closest('.rc-day');
      if (day && dayAreas) { dayAreas[+day.dataset.d] = paintArea; paint(); return; }
      const pal = e.target.closest('.rp-area');
      if (pal) { paintArea = pal.dataset.a; paint(); return; }
      if (e.target.closest('.pa-confirm')) { confirmAreas(); return; }
      const fl = e.target.closest('.fl-x, .fl-add, .fl-save, .fl-skip');
      if (fl) {
        if (fl.classList.contains('fl-save')) { saveFlights(); return; }
        if (fl.classList.contains('fl-skip')) { skipFlights(); return; }
        const i = +fl.dataset.i;
        const k = +fl.dataset.k;
        if (fl.dataset.act === 'leg-add') editFlights(addLeg);
        else if (fl.dataset.act === 'leg-del') editFlights(() => flightLegs.splice(i, 1));
        else if (fl.dataset.act === 'stop-add') editFlights(() => flightLegs[i].stops.push({ code: '', name: '', arrive: '', depart: '' }));
        else if (fl.dataset.act === 'stop-del') editFlights(() => flightLegs[i].stops.splice(k, 1));
        return;
      }
      const media = e.target.closest('.rec-media');
      if (media) {
        const el = media.closest('.rec-card');
        TripRecs.cyclePhotoOf(media, msgs[+el.dataset.i]?.cards[+el.dataset.j]);
        return;
      }
      const add = e.target.closest('.rec-add');
      if (add) {
        const el = add.closest('.rec-card');
        const c = msgs[+el.dataset.i]?.cards[+el.dataset.j];
        if (c) TripRecs.addRecs(ctx, [c], (day) => { c.added = day; paint(); });
        return;
      }
      const accept = e.target.closest('.pc-accept');
      if (accept) { decide(+accept.dataset.id, 'accept', accept); return; }
      const reject = e.target.closest('.pc-reject');
      if (reject) { decide(+reject.dataset.id, 'reject', reject); return; }
      const undo = e.target.closest('.pc-undo');
      if (undo) decide(+undo.dataset.id, 'undo', undo);
    });
    // a plan pasted in and written to the trip (ChatUI.importSheet): the itinerary, the
    // hotels and the memory come back whole, and the import's own message joins the thread
    function imported(r, mode, err) {
      if (!r) { if (err && err.quota) outOfQuota(err.quota); return; }
      if (r.state) { state = r.state; ctx.trip.plan_state = state; }
      if (r.items) ctx.replaceItems(r.items);
      if (r.side) ctx.applySide?.(r.side);
      if (r.message) msgs.push(shape(r.message));
      paint();
      promoteAreas(r.plan || undefined);
      TripPages.toast(mode === 'fix' ? 'המסלול תוקן לפי התוכנית ✓' : 'המסלול נבנה מהתוכנית ✓', 'ok');
    }

    paint();
    // the thread this device saw last goes up now; load() puts the fresh one in its place
    const cached = readCache(ctx.trip.share_code);
    if (cached) {
      try {
        msgs = cached.messages.map(shape);
        if (cached.state) state = cached.state;
        paint();
      } catch { msgs = []; }
    }
    load();
  }

  // the quota card and its handler are shared with the recommendations chat
  return { render, prefetch, waitNoteHtml, startWaitTicker, arrival, say, quotaMsg, quotaMsgHtml, lastOne, handleCardClick, loadReferral, referral: () => referralInfo, changeCardHtml, attachments, sentFilesHtml };
})();
