// המלצות — a chat with the AI about the area, answered with recommendation cards that
// drop straight into the itinerary. For an editor, an explicit "add / remove / move X",
// "we booked the Hilton" or a ticket handed over with the + comes back as a proposal
// card instead — the planning chat's card, stops and hotels/budget/dates alike, written
// on approval through /recs/apply, reversible through /recs/undo. The model tells a
// question from a request by the words; there is no switch to set.
//
// ask() is one call to POST /api/trips/code/:code/recs: the server runs the model,
// verifies every place it names (an unverified one never reaches this file) and finds
// a photo where Wikipedia has one. This side keeps the thread per trip, renders the
// cards, and turns ➕ into the page's own addItem — with the verified coordinates and
// place_id riding along, so the stop pins without a second geocode. "תבחרו בשבילי"
// lands on the emptiest day in the card's area.
const TripRecs = (() => {
  const esc = (s) => TRIPMAKER.esc(s);
  const IMG = (id, w = 720) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

  // one photo per place, shared with the wizard (js/dest-photos.js)
  const DEST_PHOTO = DEST_PHOTOS.byName;
  const GENERIC = DEST_PHOTOS.generic;

  const CAT_EMOJI = {
    'אטרקציה': '🎡', 'אוכל': '🍜', 'טבע': '🌿', 'ים': '🏖️', 'תרבות': '🎭',
    'קניות': '🛍️', 'לינה': '🏨', 'נוף': '🌄', 'חיי לילה': '🌙',
  };
  const AREA_COLORS = ['#ff964a', '#5cdec8', '#c9a7ff', '#7fb8ff', '#ff9db1', '#ffd166'];
  const DOW = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

  const ICON = {
    plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>',
    map: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    send: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4Z"/></svg>',
    copy: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  };

  // =================================================================
  //  ASK — the server answers; a place without a photo gets the destination's
  // =================================================================

  // The opening line names the preferences the trip carries, when it has any. Not
  // decoration: those chips now steer the prompt behind every answer here
  // (lib/trips.js tripPrefsBlock), and a traveller who ticked "חיי לילה" in the wizard
  // had no way to tell whether anyone had read it.
  const interestsOf = (ctx) => ((ctx.trip.plan_state && ctx.trip.plan_state.interests) || []).slice(0, 4);
  const WELCOME = (d, interests = []) => `היי! אני מכיר את ${esc(d)} די טוב 😊 ` +
    (interests.length
      ? `אני זוכר שאתם אחרי ${esc(interests.join(', '))} — אתאים לזה את ההמלצות. `
      : '') +
    'שאלו אותי על מקומות, אוכל, טבע, ערב בחוץ או תכנון של יום שלם — וכל המלצה שתאהבו נכנסת לטיול בלחיצה.';

  const QUICK = (d) => [
    `מה חובה לראות ב${d}?`, 'איפה אוכלים טוב?', 'תכננו לי יום שלם', 'טבע ונופים באזור', 'מה עושים בערב?', 'טיפים למקומיים',
  ];

  // A card the server could not picture gets its own place's photo — never the trip's.
  // It used to fall back to the trip's country and cover, so on a Thailand · China ·
  // Japan trip the Forbidden City wore a Krabi longtail boat (Ofir, 2026-12-15). Now:
  // the card's area by name; else the trip destination that area names, or the one
  // nearest the card's pin; else, on a one-country trip, that country; else a neutral
  // travel photo. A plain photo beats a wrong one.
  const R = Math.PI / 180;
  const km = (a, b) => {
    const x = (b.lon - a.lon) * R * Math.cos(((a.lat + b.lat) / 2) * R), y = (b.lat - a.lat) * R;
    return Math.sqrt(x * x + y * y) * 6371;
  };
  function fallbackPhoto(card, ctx) {
    const area = typeof card === 'string' ? card : card && card.area;
    if (area && DEST_PHOTO[area]) return IMG(DEST_PHOTO[area]);
    const dests = (ctx.trip.destinations || []).filter((d) => d && d.name);
    let dest = area ? dests.find((d) => d.name === area || d.country === area) : null;
    if (!dest && card && Number.isFinite(card.lat) && Number.isFinite(card.lon)) {
      const placed = dests.filter((d) => Number.isFinite(d.lat) && Number.isFinite(d.lon));
      if (placed.length) dest = placed.reduce((b, d) => (km(card, d) < km(card, b) ? d : b));
    }
    const found = dest && DEST_PHOTOS.find(dest);
    if (found) return IMG(found.id);
    const countries = new Set(dests.map((d) => d.country).filter(Boolean));
    const ofCountry = !dest && countries.size <= 1 && DEST_PHOTOS.find({ name: null, country: ctx.trip.country });
    if (ofCountry) return IMG(ofCountry.id);
    const key = String((card && card.title) || area || '');
    let h = 0;
    for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return IMG(GENERIC[h % GENERIC.length]);
  }

  // an editor's explicit change request comes back as a proposal — stops (ops) and
  // hotels / budget / dates (actions) on the same card the planning chat uses, written
  // only on approval. `files`: documents read on the device (TripPlan.attachments).
  // `videoWait`: the video link whose caption the last answer asked for (Instagram keeps
  // its captions closed) — the server reads this turn as that caption
  async function ask(question, ctx, history, files = [], turnId = null, videoWait = null) {
    const r = await TRIPMAKER.api(`/api/trips/code/${ctx.trip.share_code}/recs`, {
      method: 'POST',
      body: JSON.stringify({ message: question, history, attachments: files, turn_id: turnId, ...(videoWait ? { video_wait: videoWait } : {}) }),
    });
    const cards = (r.cards || []).map((c) => fromServerCard(c, ctx));
    // what the turn looked up rides on the payload, where the planning chat keeps it too
    const out = { kind: cards.length ? 'places' : 'text', text: r.text, cards, remaining: r.remaining, files: r.files, payload: r.tools && r.tools.length ? { tools: r.tools } : {} };
    if (r.video_wait) out.video_wait = r.video_wait;
    if ((Array.isArray(r.ops) && r.ops.length) || (Array.isArray(r.actions) && r.actions.length)) {
      out.payload = { ops: r.ops || [], actions: r.actions || [], changes: r.changes || [], decision: 'pending', undo: null, undoActions: null };
    }
    return out;
  }

  // =================================================================
  //  THREAD (persists per trip, in this browser)
  // =================================================================

  const threadKey = (ctx) => `tripmaker_recs_${ctx.trip.share_code}`;
  function loadThread(ctx) {
    let msgs;
    try { msgs = JSON.parse(localStorage.getItem(threadKey(ctx)) || '[]'); } catch { return []; }
    // a card kept from before 2026-12-15 may wear the trip's photo rather than its own
    // place's: a stand-in (an Unsplash id, never a photo the server vouched for) is
    // chosen again by today's rule
    for (const m of Array.isArray(msgs) ? msgs : []) {
      for (const c of (m && Array.isArray(m.cards) ? m.cards : [])) {
        if (c && !c.credit && Array.isArray(c.photos) && c.photos.length === 1 && /^https:\/\/images\.unsplash\.com\//.test(c.photos[0])) {
          c.photos = [fallbackPhoto(c, ctx)];
        }
      }
    }
    return Array.isArray(msgs) ? msgs : [];
  }
  function saveThread(ctx, msgs) {
    try { localStorage.setItem(threadKey(ctx), JSON.stringify(msgs.slice(-40))); } catch { /* full or private — the chat still works */ }
  }

  // a message handed over from outside the chat — the trip page's bottom ask bar
  // types it and the chat sends it as its own first turn, so the traveller lands on a
  // conversation already under way. Held until the chat has painted (and, on a
  // re-open, sent by the fresh paint), so the order of open() and say() doesn't matter.
  let queued = null;
  let flush = null; // the painted chat's "send whatever is queued"
  function say(text) {
    queued = String(text || '').trim() || null;
    flush?.();
  }

  // =================================================================
  //  RENDER
  // =================================================================

  // A card that has no photo of its own wears the destination's, marked "להמחשה" like a
  // stop does (lib/generic-photos.js) — and in one strip a stand-in is shown once: two
  // places side by side in the same Shibuya crossing read as that being them (Dec 22).
  // A later card with the same stand-in keeps its emoji tile instead.
  function stripHtml(cards, i) {
    const used = new Set();
    return `<div class="rec-strip">${cards.map((c, j) => {
      const own = !!c.credit;
      const photo = c.photos && c.photos[0];
      const dup = !own && photo && used.has(photo);
      if (!own && photo) used.add(photo);
      return cardHtml(c, i, j, { bare: dup, illus: !own && !dup && !!photo });
    }).join('')}</div>`;
  }
  function cardHtml(c, i, j, { bare = false, illus = false } = {}) {
    const em = CAT_EMOJI[c.cat] || '📍';
    return `
      <article class="rec-card" data-i="${i}" data-j="${j}">
        <div class="rec-media${bare ? ' is-bare' : ''}" data-emoji="${em}" title="${!bare && c.photos.length > 1 ? 'לחיצה לתמונה הבאה' : ''}">
          ${bare ? '' : `<img src="${esc(c.photos[0])}" alt="" loading="lazy" onerror="this.style.opacity=0">`}
          ${illus ? '<span class="rec-illus">להמחשה</span>' : ''}
          ${c.photos.length > 1 ? `<span class="rec-dots">${c.photos.map((_, k) => `<i${k === 0 ? ' class="on"' : ''}></i>`).join('')}</span>` : ''}
          <span class="rec-cat">${em} ${esc(c.cat)}</span>
          ${c.credit ? `<span class="credit-i rec-credit" role="button" tabindex="0" aria-label="קרדיט לתמונה" data-credit="${esc(c.credit)}">i</span>` : ''}
        </div>
        <div class="rec-body">
          <h4 class="rec-title">${esc(c.title)}</h4>
          <p class="rec-blurb">${esc(c.blurb)}</p>
          <div class="rec-meta">
            ${c.time ? `<span>🕘 ${esc(c.time)}</span>` : ''}
            <span>⏱ ${esc(c.dur)}</span><span>💸 ${esc(c.cost)}</span><span>📍 ${esc(c.area)}</span>
          </div>
        </div>
        <div class="rec-actions">
          <a class="rec-map" href="${TRIPMAKER.mapsSearchUrl(c.place_query || `${c.title} ${c.area}`, c.google_place_id)}" target="_blank" rel="noopener">${ICON.map} מפה</a>
          ${c.added
            ? `<span class="rec-added">✓ נוסף ליום ${c.added}</span>`
            : `<button type="button" class="rec-add">${ICON.plus} הוספה לטיול</button>`}
        </div>
      </article>`;
  }

  // The card that stands between a gallery visitor and this chat. The recommendations
  // are only worth anything if they have somewhere to go, and on someone else's trip
  // they don't — so instead of letting the visitor ask three questions and then meet a
  // toast telling them they may not keep any of the answers, the way in is the first
  // thing under the AI's opening line. The opening line still comes first, signed in or
  // not: it is what makes anyone want the trip in the first place.
  function unlockCardHtml(ctx) {
    const draft = !!ctx.trip.is_draft;   // still being planned — there is nothing to copy yet
    const join = !!ctx.inviteToken;      // invited to co-plan: joining beats copying
    const head = join ? 'הוזמנתם לתכנן את הטיול הזה' : draft ? 'הטיול עוד בתכנון' : 'הטיול הזה עדיין לא שלכם';
    const text = draft
      ? 'מי שבונה אותו עוד לא סיים, ולכן אי אפשר להעתיק אותו לעצמכם כרגע. כשהטיול יהיה מוכן — השיחה כאן נפתחת.'
      : join
        ? 'רגע של הרשמה ואתם משתתפים מלאים: אפשר לשאול כאן כל דבר, וכל המלצה נכנסת למסלול בלחיצה.'
        : 'אפשר לקרוא אותו כמה שרוצים — אבל כדי לשאול כאן ולהכניס המלצות למסלול צריך עותק משלכם. לחיצה אחת, והשיחה ממשיכה מכאן בדיוק, באותו מסך.';
    const foot = draft ? '' : join
      ? '<div class="pc-foot"><button type="button" class="btn btn-amber pc-unlock-join">הרשמה והצטרפות</button></div>'
      : `<div class="pc-foot"><button type="button" class="btn btn-amber pc-unlock-cta">${ICON.copy} העתקת הטיול אליי</button></div>`;
    return `
      <div class="chat-msg ai" id="recs-unlock">
        <span class="chat-avatar tz" aria-hidden="true"></span>
        <div class="chat-col">
          <div class="plan-card pc-unlock">
            <div class="pc-head">${esc(head)}</div>
            <p class="pc-text-p">${esc(text)}</p>
            ${foot}
            ${draft || join ? '' : '<div class="pc-note">חינם · נשמר ב"הטיולים שלי" · התחנות, המלונות והתאריכים עוברים איתו</div>'}
          </div>
        </div>
      </div>`;
  }

  function msgHtml(m, i, latestApplied) {
    if (m.role === 'user') return `<div class="chat-msg user"><div class="chat-bubble">${ChatUI.userText(m.text)}</div>${TripPlan.sentFilesHtml(m.files)}</div>`;
    if (m.quota) return TripPlan.quotaMsgHtml(m, TripPlan.referral()); // the day's allowance is spent — the gentle card
    const cards = m.cards || [];
    const p = m.payload || {};
    return `
      <div class="chat-msg ai" data-i="${i}">
        <span class="chat-avatar tz" aria-hidden="true"></span>
        <div class="chat-col">
          ${ChatUI.workHtml(p.tools)}
          ${m.html ? `<div class="chat-bubble">${m.html}</div>` : m.text ? `<div class="chat-bubble chat-md">${ChatUI.md(m.text)}</div>` : ''}
          ${cards.length ? stripHtml(cards, i) : ''}
          ${cards.filter((c) => !c.added).length >= 2
            ? `<button type="button" class="rec-add-all" data-i="${i}">${ICON.plus} הוספת כולם ליום אחד</button>` : ''}
          ${p.changes ? TripPlan.changeCardHtml(m, latestApplied) : ''}
          ${p.imported ? ChatUI.importedHtml(p.imported) : ''}
          ${m.text && i >= 0 && !m.html ? ChatUI.actionsHtml() : ''}
        </div>
      </div>`;
  }

  // the empty thread: a greeting that reads as the start of something, and the first
  // questions as cards to tap — the shape every assistant opens on, instead of a bubble
  // and a row of chips the eye has already learned to skip
  function heroHtml(mainDest, interests, locked) {
    return `
      <div class="chat-hero">
        <img class="ch-tzafi" src="/img/tzafi/friend-face-2ffff6f0.webp" alt="" width="64" height="64" decoding="async">
        <h3 class="ch-title">היי! אני מכיר את ${esc(mainDest)} די טוב</h3>
        <p class="ch-sub">${interests.length ? `אני זוכר שאתם אחרי ${esc(interests.join(', '))} — אתאים לזה את ההמלצות. ` : ''}שאלו אותי על מקומות, אוכל או ערב בחוץ, או בקשו שינוי במסלול.</p>
        ${locked ? '' : `<div class="ch-grid">${QUICK(mainDest).slice(0, 4).map((q) => `<button type="button" class="ch-card chat-chip-q">${esc(q)}</button>`).join('')}</div>`}
      </div>`;
  }

  function render(slots, ctx) {
    const { page, body, foot } = slots;
    page.classList.add('page-chat');
    flush = null; // a chat painted earlier is gone — nothing handed over reaches it
    const mainDest = ctx.dests[0] || ctx.trip.destination || 'האזור';
    let msgs = loadThread(ctx);
    // proposal cards need a stable id to answer to — local, monotonic, survives a reload
    let nextId = msgs.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
    msgs.forEach((m) => { if (!m.id) m.id = nextId++; });
    let turn = msgs.filter((m) => m.role === 'user').length;
    let busy = false;
    let busySince = 0;
    // a question typed while the last one is being answered waits on screen and goes out
    // when the answer lands (the same rule as the planning chat — a send is never dead)
    let nextQ = null;
    // a visitor reading someone else's trip: the composer is shut and the way to open
    // it is the card at the top of the thread. It stays on screen the whole time rather
    // than being hidden, so the moment the copy lands there is nothing to go looking for
    let locked = !ctx.canEdit;

    body.innerHTML = '<div class="chat-thread" id="chat-thread"></div>';
    const thread = body.querySelector('#chat-thread');
    let input = null;
    let attach = null; // the + beside the composer (editors only)

    let box = null;
    const PLACEHOLDER = ctx.canEdit ? 'שאלו את צפי, או בקשו שינוי בטיול…' : `שאלו את צפי על ${mainDest}…`;
    function paintFoot() {
      foot.innerHTML = '';
      if (locked) {
        foot.innerHTML = `
          <div class="chat-dock"><form class="chat-pill chat-locked" id="chat-form">
            <textarea class="cp-input" rows="1" placeholder="העתיקו את הטיול כדי לשוחח עם צפי" disabled></textarea>
            <button type="submit" class="cp-send" aria-label="שליחה" disabled><span class="cp-send-ic">${ChatUI.ICON.up}</span></button>
          </form></div>`;
        input = null;
        return;
      }
      // the quick questions sit in the hero while the thread is empty, and move down to
      // the chip row once a conversation is under way
      foot.innerHTML = `<div class="chat-chips" id="chat-chips"${msgs.length ? '' : ' hidden'}>${QUICK(mainDest).map((q) =>
        `<button type="button" class="chat-chip">${esc(q)}</button>`).join('')}</div>`;
      box = ChatUI.composer(foot, { id: 'chat', placeholder: PLACEHOLDER, maxLength: 2800, onSend: (v) => send(v) });
      input = box.input;
      foot.querySelectorAll('.chat-chip').forEach((b) => { b.onclick = () => send(b.textContent); });
      // a ticket or a booking handed to the chat — read on the device, sent as text —
      // for someone whose trip it can land on; the + menu also holds the pasted plan
      // and the connectors
      attach = ctx.canEdit ? TripPlan.attachments(box.form, {
        button: false,
        // a document handed to the chat is a document of the trip: it lands in מסמכים too
        stash: (file, text) => (typeof TripDocs !== 'undefined' ? TripDocs.stash(ctx, file, text) : Promise.resolve(false)),
        onState: (st) => box.setPlusState('has-files', st.hasFiles),
        onChange: () => {
          box.setPlaceholder(attach.count() ? 'מה לעשות עם זה? (אפשר גם לשלוח ככה)' : PLACEHOLDER);
          if (!attach.reading() && nextQ) { const q = nextQ; nextQ = null; send(q); }
        },
      }) : null;
      box.plus.onclick = () => ChatUI.plusMenu(box.plus, [
        attach && TripPages.canSnap ? { icon: ChatUI.ICON.camera, label: 'צילום', sub: attach.left() === 0 ? 'ניצלתם את שלושת הקבצים להיום' : 'כרטיס מודפס, שלט, תפריט — ישר מהמצלמה', disabled: attach.left() === 0, onClick: () => attach.snap() } : null,
        attach ? { icon: ChatUI.ICON.clip, label: 'צירוף מסמך', sub: attach.left() === 0 ? 'ניצלתם את שלושת הקבצים להיום' : 'כרטיס טיסה, אישור מלון, צילום מסך', disabled: attach.left() === 0, onClick: () => attach.open() } : null,
        ctx.canEdit ? ChatUI.videoItem(box, (v) => send(v)) : null,
        ctx.canEdit ? { icon: ChatUI.ICON.import, label: 'ייבוא תוכנית', sub: 'טקסט מ-AI אחר או מחבר — בונה או מתקן לפיו', onClick: () => ChatUI.importSheet(ctx, { onDone: imported }) } : null,
        ctx.canEdit && !TM_APP ? { icon: ChatUI.ICON.plug, label: 'חיבורים', sub: 'יומן, Gmail, Drive — לקריאה, באישורכם', onClick: () => ChatUI.connectorsSheet(ctx) } : null,
        !ctx.canEdit ? { icon: ChatUI.ICON.copy, label: 'העתקת הטיול אליי', sub: 'כדי לשאול, לשנות ולהוסיף תחנות', onClick: () => thread.querySelector('.pc-unlock-cta, .pc-unlock-join')?.click() } : null,
      ]);
    }
    if (slots.tools && ctx.canEdit) {
      slots.tools.innerHTML = `<button type="button" class="btn btn-ghost tp-tool-import" aria-label="ייבוא תוכנית" title="ייבוא תוכנית מ-AI אחר">${ChatUI.ICON.import}<span>ייבוא</span></button>`;
      slots.tools.querySelector('.tp-tool-import').onclick = () => ChatUI.importSheet(ctx, { onDone: imported });
    }
    const downBtn = ChatUI.scrollButton(body);
    let stopPoll = null;
    let liveSteps = [];
    function startPoll(id) {
      stopPoll?.();
      liveSteps = [];
      stopPoll = ChatUI.progressPoll(id, (steps) => { liveSteps = steps; ChatUI.paintWork(thread.querySelector('.chat-wait .chat-work'), steps); });
    }
    function endPoll() { stopPoll?.(); stopPoll = null; liveSteps = []; }

    // a plan pasted in and written to the trip (ChatUI.importSheet): the itinerary and
    // the hotels come back whole, and the import's summary joins this thread
    function imported(r, mode, err) {
      if (!r) {
        if (err && err.quota) { msgs.push(TripPlan.quotaMsg(err.quota)); paint(); TripPlan.loadReferral().then(paint); }
        return;
      }
      if (r.items) ctx.replaceItems(r.items);
      if (r.side) ctx.applySide?.(r.side);
      if (r.message) msgs.push({ id: nextId++, role: 'ai', text: r.message.text, payload: r.message.payload || {} });
      saveThread(ctx, msgs);
      paint();
      paintFoot();
      TripPages.toast(mode === 'fix' ? 'המסלול תוקן לפי התוכנית ✓' : 'המסלול נבנה מהתוכנית ✓', 'ok');
    }

    let painted = 0;
    const scroller = TripPlan.arrival(body, thread);
    const latestApplied = () => {
      for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].payload && msgs[i].payload.decision === 'applied') return msgs[i].id;
      return null;
    };

    function paint() {
      const la = latestApplied();
      const empty = !msgs.length && !busy && !nextQ;
      thread.classList.toggle('is-empty', empty);
      thread.innerHTML = (empty
        ? heroHtml(mainDest, interestsOf(ctx), locked)
        : msgHtml({ role: 'ai', html: WELCOME(mainDest, interestsOf(ctx)) }, -1))
        + (locked ? unlockCardHtml(ctx) : '')
        // a decision line is for the model's history only — the card already shows it
        + msgs.map((m, i) => (m.quiet ? '' : msgHtml(m, i, la))).join('');
      thread.querySelectorAll('.chat-chip-q').forEach((b) => { b.onclick = () => send(b.textContent); });
      const chips = foot.querySelector('#chat-chips');
      if (chips) chips.hidden = empty;
      if (busy && !busySince) busySince = Date.now();
      if (!busy) busySince = 0;
      if (busy) thread.insertAdjacentHTML('beforeend', `
        <div class="chat-msg ai chat-in chat-wait"><span class="chat-avatar tz" aria-hidden="true"></span>
          <div class="chat-col">${ChatUI.workHtml(liveSteps, { live: true })}<div class="chat-bubble chat-typing" aria-label="חושב…"><i></i><i></i><i></i></div>
          ${TripPlan.waitNoteHtml(busySince)}</div></div>`);
      if (nextQ) thread.insertAdjacentHTML('beforeend', `
        <div class="chat-msg user chat-in chat-pending"><div class="chat-bubble">${ChatUI.userText(nextQ)}</div>
          <small class="chat-pending-note">יישלח ברגע שאסיים לענות</small></div>`);
      box?.setBusy(busy);
      painted = scroller.settle(msgs, painted, true);
      downBtn.check();
    }

    // the proposal card's buttons: the ops (or the recorded inverse) go to the server,
    // and the decision is written into the thread in the traveller's words, so the next
    // question's history carries it — quietly: the card already says applied / rejected,
    // and a bubble repeating it under the card was noise (2026-11-03)
    async function decide(id, decision, btn) {
      const m = msgs.find((x) => x.id === id);
      if (!m || !m.payload || busy) return;
      btn.disabled = true;
      const base = `/api/trips/code/${ctx.trip.share_code}/recs`;
      const titles = (m.payload.changes || []).map((c) => c.title).join(', ');
      const was = m.payload.decision;
      if (decision !== 'undo') { m.payload.decision = 'deciding'; m.payload.deciding = decision; paint(); }
      try {
        if (decision === 'accept') {
          const r = await TRIPMAKER.api(`${base}/apply`, { method: 'POST', body: JSON.stringify({ ops: m.payload.ops || [], actions: m.payload.actions || [] }) });
          const a = r.applied || {};
          const changed = (a.added + a.updated + a.removed + (a.actions || 0)) > 0;
          // a change the trip already had is done, not refused (it just has no undo)
          m.payload.decision = changed || a.already ? 'applied' : 'rejected';
          m.payload.applied = a;
          m.payload.skipped = r.skipped || null;
          m.payload.undo = changed ? r.undo : null;
          m.payload.undoActions = changed ? r.undo_actions : null;
          if (r.items) ctx.replaceItems(r.items);
          if (r.side) ctx.applySide?.(r.side);
          msgs.push({ id: nextId++, role: 'user', quiet: true, text: `✓ אישרתי את השינויים${titles ? ': ' + titles : ''}` });
          TripPages.toast('הטיול עודכן ✓', 'ok');
        } else if (decision === 'reject') {
          m.payload.decision = 'rejected';
          msgs.push({ id: nextId++, role: 'user', quiet: true, text: `לא עכשיו — בלי ${titles || 'ההצעה הזו'}` });
        } else {
          const r = await TRIPMAKER.api(`${base}/undo`, { method: 'POST', body: JSON.stringify({ undo: m.payload.undo, undo_actions: m.payload.undoActions }) });
          m.payload.decision = 'undone';
          m.payload.undo = null;
          m.payload.undoActions = null;
          if (r.items) ctx.replaceItems(r.items);
          if (r.side) ctx.applySide?.(r.side);
          TripPages.toast('השינוי בוטל');
        }
        TRIPMAKER.track?.('recs_decide', { code: ctx.trip.share_code, decision });
      } catch (err) {
        m.payload.decision = was;
        paint();
        TripPages.toast((err && err.message) || 'לא הצלחתי — נסו שוב');
        return;
      }
      saveThread(ctx, msgs);
      paint();
    }

    // The copy, taken without leaving this screen: the wait happens inside the card,
    // the ✓ lands in it, and only then does it go and the composer open. Nothing here is
    // allowed to look like a new page — the whole point is that the conversation the
    // visitor started is the conversation they keep.
    let unlocking = false;
    async function unlockFlow(btn) {
      if (unlocking) return; // one copy per visitor, however many times the card is tapped
      unlocking = true;
      const card = btn.closest('.pc-unlock');
      const msg = card.closest('.chat-msg');
      const cardFoot = card.querySelector('.pc-foot');
      const back = cardFoot.innerHTML;
      cardFoot.className = 'pc-foot pc-busy';
      cardFoot.innerHTML = '<span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span>מעתיקים את הטיול אליכם…';
      try {
        await ctx.cloneInPlace();
      } catch (err) {
        unlocking = false;
        cardFoot.className = 'pc-foot';
        cardFoot.innerHTML = back;
        TripPages.toast((err && err.message) || 'ההעתקה נכשלה — נסו שוב');
        return;
      }
      card.classList.add('pc-done');
      cardFoot.className = 'pc-foot pc-ok';
      cardFoot.innerHTML = `${ICON.check} הטיול שלכם — אפשר להמשיך`;
      TRIPMAKER.track?.('recs_unlocked', { code: ctx.trip.share_code });
      setTimeout(() => {
        msg.classList.add('chat-gone');
        setTimeout(() => {
          locked = false;
          // the copy is theirs to change: ask for a change and it comes back as a proposal
          paint();
          paintFoot();
          box?.focus();
        }, 320);
      }, 950);
    }

    // one delegated handler for everything inside the thread
    thread.addEventListener('click', (e) => {
      if (TripPlan.handleCardClick(e, ctx)) return;
      const msgEl = e.target.closest('.chat-msg.ai');
      if (msgEl && e.target.closest('.ca-btn') && ChatUI.handleActionClick(e, msgs[+msgEl.dataset.i]?.text)) return;
      const unlockBtn = e.target.closest('.pc-unlock-cta');
      if (unlockBtn) {
        // the copy lands in this browser's guest when nobody signed up — the chat goes on
        // in place, and the sign-up waits for saving the trip
        TRIPMAKER.withIdentity(() => unlockFlow(unlockBtn), 'recs_unlock');
        return;
      }
      if (e.target.closest('.pc-unlock-join')) { ctx.requireSignup(); return; }
      const accept = e.target.closest('.pc-accept');
      if (accept) { decide(+accept.dataset.id, 'accept', accept); return; }
      const reject = e.target.closest('.pc-reject');
      if (reject) { decide(+reject.dataset.id, 'reject', reject); return; }
      const undo = e.target.closest('.pc-undo');
      if (undo) { decide(+undo.dataset.id, 'undo', undo); return; }
      const media = e.target.closest('.rec-media');
      if (media) { cyclePhoto(media); return; }
      const add = e.target.closest('.rec-add');
      if (add) {
        const el = add.closest('.rec-card');
        const m = msgs[+el.dataset.i];
        const c = m && m.cards[+el.dataset.j];
        if (c) addRecs(ctx, [c], (day) => { c.added = day; saveThread(ctx, msgs); paint(); });
        return;
      }
      const all = e.target.closest('.rec-add-all');
      if (all) {
        const m = msgs[+all.dataset.i];
        const cards = m ? m.cards.filter((c) => !c.added) : [];
        if (cards.length) addRecs(ctx, cards, (day) => { cards.forEach((c) => { c.added = day; }); saveThread(ctx, msgs); paint(); });
      }
    });

    function cyclePhoto(media) {
      const el = media.closest('.rec-card');
      cyclePhotoOf(media, msgs[+el.dataset.i]?.cards[+el.dataset.j]);
    }

    async function send(text) {
      let q = text.trim();
      if (locked) return;
      const files = attach ? attach.list() : [];
      if (!q && !files.length) {
        if (attach && attach.reading()) TripPages.toast('רגע — עוד קוראים את הקובץ במכשיר');
        return;
      }
      if (attach && attach.reading()) {
        TripPages.toast('רגע — עוד קוראים את הקובץ, ואז אשלח');
        nextQ = nextQ || q || ' ';
        return;
      }
      if (busy) {
        nextQ = nextQ ? `${nextQ}\n${q}` : (q || ' ');
        box?.clear();
        paint();
        return;
      }
      if (!q) q = files.length === 1 ? `צירפתי קובץ: ${files[0].name}` : `צירפתי ${files.length} קבצים`;
      // the server meters questions per user, so a question needs a user
      if (!TRIPMAKER.user) {
        msgs.push({ role: 'user', text: q });
        msgs.push({ role: 'ai', html: `כדי לשאול צריך להיות מחוברים — זה לוקח רגע. <button type="button" class="chat-login">התחברות</button>` });
        paint();
        thread.querySelector('.chat-login:last-of-type')?.addEventListener('click', () => openAuthModal(() => location.reload(), 'login', 'recs_chat'));
        return;
      }
      // what the model sees of the conversation: the last turns, text only
      const history = msgs.filter((m) => m.text).slice(-8).map((m) => ({ role: m.role, text: m.text }));
      const mine = { id: nextId++, role: 'user', text: q, files: files.length ? files.map((f) => ({ name: f.name, kind: f.kind })) : undefined };
      msgs.push(mine);
      turn++;
      busy = true;
      box?.clear();
      paint();
      const turnId = ChatUI.turnId();
      startPoll(turnId);
      try {
        const prevAi = msgs.slice(0, -1).reverse().find((m) => m.role === 'ai');
        const reply = await ask(text.trim(), ctx, history, files, turnId, prevAi && prevAi.video_wait);
        endPoll();
        if (attach) attach.clear();
        if (reply.files) mine.files = reply.files; // how each one was read, for the bubble
        delete reply.files;
        TripPlan.lastOne(reply.remaining, 'recs');
        msgs.push({ id: nextId++, role: 'ai', ...reply });
      } catch (err) {
        endPoll();
        if (err && err.quota) {
          busy = false;
          if (nextQ) { box?.set(nextQ); nextQ = null; }
          msgs.push(TripPlan.quotaMsg(err.quota));
          paint();
          TripPlan.loadReferral().then(paint); // the referral numbers fill the card as they arrive
          return; // never stored: tomorrow it isn't true anymore
        }
        msgs.push({ role: 'ai', text: (err && err.message) || 'משהו השתבש בדרך — נסו לשאול שוב בעוד רגע.' });
      }
      busy = false;
      saveThread(ctx, msgs);
      paint();
      TRIPMAKER.track?.('recs_ask', { code: ctx.trip.share_code });
      if (nextQ) { const q2 = nextQ; nextQ = null; send(q2); }
    }

    paintFoot();
    paint();
    TripPlan.startWaitTicker(thread);
    flush = () => {
      if (!queued) return;
      const q = queued;
      queued = null;
      send(q);
    };
    flush();
  }

  // the card's photo carousel: one tap, next photo
  function cyclePhotoOf(media, c) {
    if (!c || c.photos.length < 2) return;
    const dots = [...media.querySelectorAll('.rec-dots i')];
    const cur = dots.findIndex((d) => d.classList.contains('on'));
    const next = (cur + 1) % c.photos.length;
    const img = media.querySelector('img');
    if (!img) return;
    img.style.opacity = '';
    img.src = c.photos[next];
    dots.forEach((d, k) => d.classList.toggle('on', k === next));
  }

  // a server card → the shape the renderer and the day picker work with
  function fromServerCard(c, ctx) {
    return {
      title: c.title, blurb: c.blurb, cat: c.category, dur: c.duration, cost: c.cost,
      time: c.time || null, area: c.area, place_query: c.place_query || null,
      lat: c.lat ?? null, lon: c.lon ?? null, google_place_id: c.google_place_id || null,
      osm_type: c.osm_type || null, osm_id: c.osm_id || null,
      photos: c.photos && c.photos.length ? c.photos : [fallbackPhoto({ area: c.area, title: c.title, lat: c.lat ?? null, lon: c.lon ?? null }, ctx)],
      credit: c.photo_credit || null, added: c.added || null,
    };
  }

  // =================================================================
  //  ADD TO TRIP — the "מתי?" day picker, or "תבחרו בשבילי"
  // =================================================================

  function addRecs(ctx, cards, onAdded) {
    if (!ctx.canEdit) {
      if (ctx.inviteToken) { ctx.requireSignup(); return; }
      TripPages.toast('רק משתתפי הטיול מוסיפים תחנות — שכפלו את הטיול כדי לערוך אותו');
      return;
    }
    openWhen(ctx, cards, async (day, why) => {
      let stays;
      try { stays = await cardsToDay(ctx, cards, day); } catch {
        TripPages.toast('ההוספה נכשלה — נסו שוב');
        return;
      }
      onAdded(day);
      TripPages.toast(stays === cards.length
        ? `נשמר במלונות כרעיון ללילה ${Math.min(day, TripModals.nightCount(ctx.state))} ✓`
        : `${cards.length > 1 ? 'נוספו' : 'נוסף'} ליום ${day}${why ? ' — ' + why : ''} ✓`, 'ok');
      TRIPMAKER.track?.('recs_add', { code: ctx.trip.share_code, count: cards.length, auto: !!why });
    });
  }

  // the cards, written into one day. Returns how many went to the hotels page instead
  async function cardsToDay(ctx, cards, day) {
    let stays = 0;
    for (const c of cards) {
      // a hotel is never a stop: it is saved as an idea for that night on the hotels
      // page, and the itinerary and the map show it as where the day ends
      if (c.cat === 'לינה' && typeof TripModals !== 'undefined' && TripModals.nightCount(ctx.state) > 0) {
        await TripModals.saveStayIdea(ctx.state, { name: c.title, night: day, lat: c.lat, lon: c.lon });
        stays++;
        continue;
      }
      await ctx.addItem({
        day_number: day, title: c.title, category: c.cat, area: c.area, note: c.blurb,
        time_label: c.time || null, place_query: c.place_query || `${c.title}, ${c.area}`,
        lat: c.lat, lon: c.lon, google_place_id: c.google_place_id,
        osm_type: c.osm_type || null, osm_id: c.osm_id || null,
      });
    }
    if (stays) ctx.applySide?.({ hotels: ctx.state.hotels });
    return stays;
  }

  // =================================================================
  //  ADD A STOP TO ONE DAY — "+ הוספת תחנה ליום N" (2026-12-15)
  // =================================================================
  // Its own sheet, over the itinerary, not the המלצות tab: that tab carried the whole
  // earlier conversation and its general chips, and a question about one day got lost
  // in it (Ofir: "קצת מבלבל בגלל הקונטקסט הקודם והצ׳יפים הקודמים"). Here it starts
  // empty — three chips fitted to the day, the composer already saying "תוסיף ליום N ",
  // and צפי's answer in the sheet as cards that go straight into that day. The turn is
  // an ordinary /recs turn (same quota, same last-one and out messages), asked with no
  // history, and both sides of it are kept in the המלצות thread for later. Once a stop
  // lands on the day the page closes the sheet and shows it (trip.js, dayAddLanded).
  // The sheet says what it is for (Ofir, Dec 15: "זה לא צריך להיות קרוי הוספת תחנה אם הוא
  // מציע יום רגוע יותר"): the caller names it — adding a stop, changing the day, a rainy-day
  // swap — and the title, the field's label and the manual link follow that one purpose.
  function dayAdd(ctx, { day, city = '', dateText = '', text = '', chips = [], manual = null, autoSend = false,
    title = '', sub = '', ask: askLabel = '', manualLabel = 'להוסיף ידנית, בלי צפי' }) {
    const items = [];            // this sheet's own turns, shown here only
    let busy = false;
    let stopPoll = null;
    const base = `/api/trips/code/${ctx.trip.share_code}/recs`;
    // both sides of a turn go into the המלצות thread too, under fresh ids
    const keep = (...ms) => {
      const all = loadThread(ctx);
      let id = all.reduce((m, x) => Math.max(m, x.id || 0), 0) + 1;
      for (const m of ms) { if (!m.transient) { m.id = id++; all.push(m); } }
      saveThread(ctx, all);
    };
    const rekeep = (m) => {
      if (!m.id) return;
      const all = loadThread(ctx);
      const k = all.findIndex((x) => x.id === m.id);
      if (k >= 0) { all[k] = m; saveThread(ctx, all); }
    };
    TripPages.sheet('day-add-sheet', {
      title: title ? esc(title) : `הוספת תחנה ליום ${day}${city ? ` · ${esc(city)}` : ''}`,
      sub: esc(sub || dateText),
      cls: 'day-add-card',
      html: `
        <div class="das-thread" aria-live="polite"></div>
        <div class="das-chips">${chips.map((c, i) => `<button type="button" class="chat-chip das-chip" data-i="${i}">${esc(c.label)}</button>`).join('')}</div>
        <form class="das-form">
          <textarea class="das-input" rows="1" maxlength="2800" enterkeyhint="send" aria-label="${esc(askLabel || `מה להוסיף ליום ${day}`)}"></textarea>
          <button type="submit" class="das-send" aria-label="שליחה">${ChatUI.ICON.up}</button>
        </form>
        ${manual ? `<div class="das-foot"><button type="button" class="das-manual">${esc(manualLabel)}</button></div>` : ''}`,
      onOpen: (body) => {
        const thread = body.querySelector('.das-thread');
        const chipRow = body.querySelector('.das-chips');
        const form = body.querySelector('.das-form');
        const input = body.querySelector('.das-input');
        const grow = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 120)}px`; };
        input.value = text;
        grow();
        input.addEventListener('input', grow);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer: coarse)').matches && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
        });
        // autoSend: the ask is already the traveller's (a tap on "חלופה מקורה", trip-rain.js) — send it
        if (autoSend) setTimeout(() => send(text), 0);
        else requestAnimationFrame(() => { input.focus(); try { input.setSelectionRange(text.length, text.length); } catch (_) { /* */ } });

        const paint = (scroll) => {
          thread.innerHTML = items.map((m, i) => {
            if (m.wait) return `<div class="chat-msg ai chat-wait"><span class="chat-avatar tz" aria-hidden="true"></span><div class="chat-col"><div class="chat-work"></div><div class="chat-bubble"><span class="chat-typing" aria-hidden="true"><i></i><i></i><i></i></span></div></div></div>`;
            if (m.role === 'user') return `<div class="chat-msg user"><div class="chat-bubble">${ChatUI.userText(m.text)}</div></div>`;
            if (m.quota) return TripPlan.quotaMsgHtml(m, TripPlan.referral());
            const cards = m.cards || [];
            const p = m.payload || {};
            return `
              <div class="chat-msg ai" data-i="${i}">
                <span class="chat-avatar tz" aria-hidden="true"></span>
                <div class="chat-col">
                  ${m.html ? `<div class="chat-bubble">${m.html}</div>` : m.text ? `<div class="chat-bubble chat-md">${ChatUI.md(m.text)}</div>` : ''}
                  ${cards.length ? stripHtml(cards, i) : ''}
                  ${p.changes ? TripPlan.changeCardHtml(m, null) : ''}
                </div>
              </div>`;
          }).join('');
          // a card here goes to this day, and says so
          thread.querySelectorAll('.rec-add').forEach((b) => { b.innerHTML = `${ICON.plus} הוספה ליום ${day}`; });
          chipRow.hidden = items.length > 0;
          if (scroll) {
            const last = thread.lastElementChild;
            last?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        };

        async function send(q) {
          q = String(q || '').trim();
          if (!q || busy) return;
          if (!TRIPMAKER.user) {
            items.push({ role: 'user', text: q }, { role: 'ai', html: 'כדי לשאול צריך להיות מחוברים — זה לוקח רגע. <button type="button" class="chat-login">התחברות</button>' });
            paint(true);
            thread.querySelector('.chat-login')?.addEventListener('click', () => openAuthModal(() => location.reload(), 'login', 'day_add'));
            return;
          }
          const mine = { role: 'user', text: q };
          items.push(mine, { wait: true });
          busy = true;
          input.value = '';
          grow();
          form.classList.add('is-busy');
          paint(true);
          const turnId = ChatUI.turnId();
          stopPoll = ChatUI.progressPoll(turnId, (steps) => ChatUI.paintWork(thread.querySelector('.chat-wait .chat-work'), steps));
          let reply;
          try {
            const prevAi = items.slice(0, -2).reverse().find((m) => m.role === 'ai');
            reply = await ask(q, ctx, [], [], turnId, prevAi && prevAi.video_wait);
            delete reply.files;
            TripPlan.lastOne(reply.remaining, 'recs');
          } catch (err) {
            if (err && err.quota) {
              reply = TripPlan.quotaMsg(err.quota);
              TripPlan.loadReferral().then(() => paint());
            } else {
              reply = { role: 'ai', text: (err && err.message) || 'משהו השתבש בדרך — נסו שוב בעוד רגע.' };
            }
          }
          stopPoll?.(); stopPoll = null;
          items.pop(); // the wait
          const ai = { role: 'ai', ...reply };
          items.push(ai);
          busy = false;
          form.classList.remove('is-busy');
          keep(mine, ai);
          paint(true);
          TRIPMAKER.track?.('recs_ask', { code: ctx.trip.share_code, from: 'day-add' });
        }
        form.onsubmit = (e) => { e.preventDefault(); send(input.value); };
        chipRow.querySelectorAll('.das-chip').forEach((b) => { b.onclick = () => send(chips[+b.dataset.i].text); });
        body.querySelector('.das-manual')?.addEventListener('click', () => TripPages.closeSheet(() => manual()));

        thread.addEventListener('click', async (e) => {
          if (TripPlan.handleCardClick(e, ctx)) return;
          const media = e.target.closest('.rec-media');
          const cardEl = e.target.closest('.rec-card');
          if (media && cardEl && !e.target.closest('.credit-i')) {
            cyclePhotoOf(media, items[+cardEl.dataset.i]?.cards?.[+cardEl.dataset.j]);
            return;
          }
          const add = e.target.closest('.rec-add');
          if (add && cardEl) {
            const m = items[+cardEl.dataset.i];
            const c = m && m.cards && m.cards[+cardEl.dataset.j];
            if (!c) return;
            add.disabled = true;
            try { await cardsToDay(ctx, [c], day); } catch {
              add.disabled = false;
              TripPages.toast('ההוספה נכשלה — נסו שוב');
              return;
            }
            c.added = day;
            rekeep(m);
            paint();
            TRIPMAKER.track?.('recs_add', { code: ctx.trip.share_code, count: 1, from: 'day-add' });
            return;
          }
          const acc = e.target.closest('.pc-accept');
          const rej = e.target.closest('.pc-reject');
          if (!acc && !rej) return;
          const msgEl = e.target.closest('.chat-msg.ai');
          const m = msgEl && items[+msgEl.dataset.i];
          if (!m || !m.payload) return;
          (acc || rej).disabled = true;
          if (rej) { m.payload.decision = 'rejected'; rekeep(m); paint(); return; }
          m.payload.decision = 'deciding'; m.payload.deciding = 'accept';
          paint();
          try {
            const r = await TRIPMAKER.api(`${base}/apply`, { method: 'POST', body: JSON.stringify({ ops: m.payload.ops || [], actions: m.payload.actions || [] }) });
            const a = r.applied || {};
            const changed = (a.added + a.updated + a.removed + (a.actions || 0)) > 0;
            m.payload.decision = changed || a.already ? 'applied' : 'rejected';
            m.payload.applied = a;
            m.payload.skipped = r.skipped || null;
            m.payload.undo = changed ? r.undo : null;
            m.payload.undoActions = changed ? r.undo_actions : null;
            rekeep(m);
            paint();
            if (r.side) ctx.applySide?.(r.side);
            if (r.items) ctx.replaceItems(r.items); // a stop on this day closes the sheet
            TripPages.toast('הטיול עודכן ✓', 'ok');
          } catch (err) {
            m.payload.decision = 'pending';
            paint();
            TripPages.toast((err && err.message) || 'לא הצלחתי — נסו שוב');
          }
        });
      },
    });
  }

  const countLabel = (n) => n === 0 ? 'פנוי' : n === 1 ? 'תחנה אחת' : n === 2 ? 'שתי תחנות' : `${n} תחנות`;

  // the emptiest day in the card's area (or in the whole trip when no day is there yet)
  function pickDay(ctx, card, counts) {
    const days = Array.from({ length: ctx.trip.days }, (_, i) => i + 1);
    const inArea = days.filter((d) => ctx.defaultArea(d) === card.area);
    const pool = inArea.length ? inArea : days;
    let best = pool[0];
    for (const d of pool) if ((counts[d] || 0) < (counts[best] || 0)) best = d;
    return { day: best, why: inArea.length ? `היום הכי פנוי ב${card.area}` : 'היום הכי פנוי בטיול' };
  }

  function openWhen(ctx, cards, onPick) {
    const { trip } = ctx;
    const hasDates = !!trip.start_date;
    const counts = {};
    const byDay = {};
    for (const it of ctx.state.items) {
      counts[it.day_number] = (counts[it.day_number] || 0) + 1;
      (byDay[it.day_number] = byDay[it.day_number] || []).push(it);
    }
    const areas = [...new Set(Array.from({ length: trip.days }, (_, i) => ctx.defaultArea(i + 1)).filter(Boolean))];
    const multi = areas.length > 1;
    const color = (a) => AREA_COLORS[areas.indexOf(a) % AREA_COLORS.length];

    const cells = [];
    for (let d = 1; d <= trip.days; d++) {
      const date = ctx.dayDate(d);
      const area = ctx.defaultArea(d);
      const n = counts[d] || 0;
      const styles = [];
      if (d === 1 && date) styles.push(`grid-column-start:${date.getDay() + 1}`);
      if (multi && area) styles.push(`--area-c:${color(area)}`);
      const dateLabel = !date ? '' : (d === 1 || date.getDate() === 1)
        ? date.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' }) : date.getDate();
      cells.push(`
        <button type="button" class="cal-cell wc-day${n ? '' : ' free'}${multi && area ? ' has-area' : ''}"
          data-day="${d}" aria-label="יום ${d}${area ? ` · ${esc(area)}` : ''} · ${countLabel(n)}"
          ${styles.length ? ` style="${styles.join(';')}"` : ''}>
          <span class="cc-head"><span class="cc-num">${d}</span><span class="cc-date">${dateLabel}</span></span>
          ${multi && area ? `<span class="cc-area">${esc(area)}</span>` : ''}
          <span class="cc-dots" aria-hidden="true">${(byDay[d] || []).slice(0, 4).map((it) =>
            `<i${it.category === 'נסיעה' ? ' class="travel"' : ''}></i>`).join('')}${n > 4 ? '<em>+</em>' : ''}</span>
        </button>`);
    }

    const one = cards.length === 1;
    TripPages.sheet('when-sheet', {
      title: 'מתי להוסיף?',
      sub: one ? esc(cards[0].title) : `${cards.length} תחנות — כולן ליום אחד`,
      cls: 'when-card',
      html: `
        ${hasDates ? `<div class="cal-dow-row" aria-hidden="true">${DOW.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
        <div class="cal-grid wc-grid">${cells.join('')}</div>
        <div class="wc-why" aria-live="polite"></div>
        <div class="wc-foot">
          <button type="button" class="btn btn-amber wc-confirm" disabled>בחרו יום למעלה</button>
          <button type="button" class="btn btn-ghost wc-auto">✨ תבחרו בשבילי</button>
        </div>`,
      onOpen: (body) => {
        const confirm = body.querySelector('.wc-confirm');
        const why = body.querySelector('.wc-why');
        let picked = null;
        const select = (d, reason) => {
          picked = d;
          body.querySelectorAll('.wc-day').forEach((c) => c.classList.toggle('sel', +c.dataset.day === d));
          confirm.disabled = false;
          confirm.textContent = `${one ? 'הוספה' : 'הוספת הכול'} ליום ${d}`;
          why.textContent = reason || '';
        };
        body.querySelectorAll('.wc-day').forEach((c) => { c.onclick = () => select(+c.dataset.day); });
        confirm.onclick = () => { if (picked) TripPages.closeSheet(() => onPick(picked)); };
        body.querySelector('.wc-auto').onclick = () => {
          const { day, why: reason } = pickDay(ctx, cards[0], counts);
          select(day, reason);
          body.querySelector(`.wc-day[data-day="${day}"]`)?.scrollIntoView({ block: 'nearest' });
          // a beat to see the choice land, then it goes in
          setTimeout(() => TripPages.closeSheet(() => onPick(day, reason)), 520);
        };
      },
    });
  }

  // the planning chat (trip-plan.js) shows the same cards and adds them the same way
  return { render, ask, cardHtml, stripHtml, fromServerCard, cyclePhotoOf, addRecs, say, dayAdd, ICON };
})();
