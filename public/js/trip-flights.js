// Flights for one leg of the trip: the cheapest ones that fit, with the filters a
// traveller actually uses, opened from a flight in the transport tab.
//
// The leg says what it can: the route from its title ("טיסה מסיאול לג׳ג׳ו"), an airport
// its note names ("יוצאים מגימפו"), the day from the trip's dates and the travellers
// from the budget. Everything stays editable, and the search runs by itself as soon as
// the route and the day are known.
//
// The prices come from /api/flights/search (lib/flight-search.js), already in shekels.
// Nothing is booked here: the button opens the same flight on Google Flights, and an
// editor can write the flight they picked back onto the leg (hour, flight number,
// price), so the trip remembers what they chose.
const TripFlights = (() => {
  const esc = (s) => TRIPMAKER.esc(String(s == null ? '' : s));
  const ils = (n) => `₪${Math.round(+n || 0).toLocaleString('he-IL')}`;
  const pad = (n) => String(n).padStart(2, '0');
  const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoOf(new Date());
  const hm = (min) => { const h = Math.floor(min / 60); const m = min % 60; return h ? `${h}:${pad(m)} שע׳` : `${m} דק׳`; };
  const dayName = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('he-IL', { weekday: 'short' });
  const dayNum = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
  const longDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
  const track = (ev, props) => { try { window.posthog?.capture?.(ev, props); } catch { /* analytics never breaks the sheet */ } };

  const CABINS = [['ECONOMY', 'תיירים'], ['PREMIUM_ECONOMY', 'פרימיום'], ['BUSINESS', 'עסקים'], ['FIRST', 'ראשונה']];
  const TIMES = [['morning', 'בוקר', 5, 12], ['noon', 'צהריים', 12, 17], ['evening', 'ערב', 17, 21], ['night', 'לילה', 21, 29]];
  const PAGE = 12;

  let S = null; // the open sheet's state

  // Cities served by more than one airport search as the city (lib/flight-search.js
  // takes the same codes): Seoul to Jeju is almost all from Gimpo, and nobody should
  // have to know that to see the cheap flights.
  const METRO = {
    LON: 'לונדון', PAR: 'פריז', ROM: 'רומא', MIL: 'מילאנו', SEL: 'סיאול', TYO: 'טוקיו', NYC: 'ניו יורק',
    BKK: 'בנגקוק', IST: 'איסטנבול', OSA: 'אוסקה', STO: 'שטוקהולם', BUE: 'בואנוס איירס', SAO: 'סאו פאולו',
    WAS: 'וושינגטון', CHI: 'שיקגו', BJS: "בייג'ינג", SHA: 'שנגחאי', BER: 'ברלין', MOW: 'מוסקבה',
  };
  const sameCity = (a) => AIRPORTS.search(a.city, 8).filter((x) => x.city === a.city);
  function metroOf(a) {
    if (!a) return null;
    // BKK and IST are an airport's own code as well; those stay the airport
    const code = Object.keys(METRO).find((k) => METRO[k] === a.city && !AIRPORTS.byCode(k));
    return code && sameCity(a).length > 1 ? code : null;
  }
  // what the search sends for an airport we resolved: the city when the leg didn't say which
  const codeFor = (a) => (a ? (!a.named && metroOf(a)) || a.code : null);
  const labelOf = (code) => {
    if (!code) return '';
    const a = AIRPORTS.byCode(code);
    if (METRO[code] && !a) return `${METRO[code]} · כל השדות (${code})`;
    return a ? `${AIRPORTS.label(a)} (${a.code})` : code;
  };

  // ---------- reading the leg ----------

  // "טיסה פנימית מג׳ג׳ו לבוסאן" → { from: CJU, to: PUS }. Hebrew glues "from" and "to"
  // onto the name (מ־, ל־), so every split of the words into "מX … לY …" is tried, the
  // longest names first, until both ends name an airport. "טיסה לבנגקוק מתל אביב" too.
  const FILLER = new Set(['טיסה', 'טיסות', 'פנימית', 'ישירה', 'ישיר', 'חזרה', 'הלוך', 'המשך', 'בחזרה', 'הביתה']);
  function parseLeg(text, note) {
    const w = String(text || '').replace(/[()[\],.:·–—-]/g, ' ').split(/\s+/).filter((x) => x && !FILLER.has(x));
    const name = (a, b) => w.slice(a, b).join(' ').slice(1);
    const tryPair = (fi, ti, fromFirst) => {
      const fEnd = fromFirst ? ti : w.length;
      const tEnd = fromFirst ? w.length : fi;
      for (let fe = fEnd; fe > fi; fe--) {
        const from = airportFor(name(fi, fe), note);
        if (!from) continue;
        for (let te = tEnd; te > ti; te--) {
          const to = airportFor(name(ti, te), note);
          if (to && to.code !== from.code) return { from, to };
        }
      }
      return null;
    };
    for (let i = 0; i < w.length; i++) {
      for (let j = i + 1; j < w.length; j++) {
        if (w[i][0] === 'מ' && w[j][0] === 'ל') { const r = tryPair(i, j, true); if (r) return r; }
        if (w[i][0] === 'ל' && w[j][0] === 'מ') { const r = tryPair(j, i, false); if (r) return r; }
      }
    }
    return { from: null, to: null };
  }

  // a place name to an airport: its exact name or code, else a confident prefix match;
  // an airport the note names ("מגימפו", "GMP") wins over the city's main one
  function airportFor(word, note) {
    if (!word || typeof AIRPORTS === 'undefined') return null;
    const v = String(word).trim();
    if (v.length < 2) return null;
    let hit = AIRPORTS.exact(v);
    if (!hit) {
      const s = AIRPORTS.search(v, 1)[0];
      hit = s && s.score - s.pop * 8 >= 750 ? s : null;
    }
    if (!hit) return null;
    const n = String(note || '');
    const named = AIRPORTS.search(hit.city, 8).filter((a) => a.city === hit.city)
      .find((a) => (a.name && n.includes(a.name)) || new RegExp(`(^|[^A-Z])${a.code}([^A-Z]|$)`).test(n));
    return named ? { ...named, named: true } : hit;
  }

  // how many fly: the budget's count when they set one, the people on the trip when more
  // than the organizer joined, and otherwise what they told צפי when planning ("זוג",
  // "לבד") — a couple's trip opened by one of them is still two seats, not one
  function travellers(state) {
    const set = +(state.budget && state.budget.travelers);
    const joined = (state.participants || []).length;
    let n = set || (joined > 1 ? joined : 0);
    if (!n) {
      const ps = (state.trip && state.trip.plan_state) || {};
      const said = [...(ps.facts || []), ...(ps.intake || []).filter((m) => m.role === 'user').map((m) => m.text)].join(' ');
      n = /(^|[^א-ת])(לבד|סולו)([^א-ת]|$)/.test(said) ? 1 : 2;
    }
    return Math.min(Math.max(n, 1), 9);
  }

  function dateOfDay(state, day) {
    const s = state.trip.start_date;
    if (!s || !day) return '';
    const d = new Date(String(s).slice(0, 10) + 'T12:00:00');
    d.setDate(d.getDate() + day - 1);
    return isoOf(d);
  }

  // the trip's first destination as an airport: its name, else the airport nearest a stop
  function firstDestination(state) {
    const t = state.trip;
    const dests = Array.isArray(t.destinations) ? t.destinations.filter((d) => d && d.name) : [];
    const name = dests[0]?.name || t.destination;
    const byName = name ? airportFor(String(name).split(',')[0]) : null;
    if (byName) return byName;
    const stop = state.items.find((it) => it.lat != null && it.lon != null);
    return stop ? AIRPORTS.near(+stop.lat, +stop.lon, { max: 1 })[0] || null : null;
  }

  // ---------- the sheet ----------

  // { ctx: { state, canEdit, saveItem, addItem? }, item?, route?, onSaved? }
  // route: a leg the trip needs and doesn't have yet — { from, to } as place names (a
  // city, "תל אביב") and the trip's day it falls on. "שמירה בטיול" then adds it as a
  // new leg on that day (ctx.addItem), so picking a flight closes it (js/ui trip ready).
  function open({ ctx, item = null, route = null, onSaved = null }) {
    const st = ctx.state;
    let from = null; let to = null; let date = '';
    if (!item && route) {
      from = airportFor(String(route.from || '').split(',')[0]) || (route.from === 'תל אביב' ? AIRPORTS.byCode('TLV') : null);
      to = airportFor(String(route.to || '').split(',')[0]) || (route.to === 'תל אביב' ? AIRPORTS.byCode('TLV') : null);
      date = dateOfDay(st, route.day || 1);
    } else if (item) {
      ({ from, to } = parseLeg(item.title, item.note));
      if (!from || !to) {
        const n = parseLeg(item.note, item.note);
        from = from || n.from; to = to || n.to;
      }
      // a trip with no dates yet keeps the flight's day in the note (saveToTrip)
      const m = /(^|[^\d.])(\d{1,2})\.(\d{1,2})\.(20\d{2})(?![\d.])/.exec(String(item.note || ''));
      date = dateOfDay(st, item.day_number) || (m ? `${m[4]}-${pad(+m[3])}-${pad(+m[2])}` : '');
    } else {
      from = AIRPORTS.byCode('TLV');
      to = firstDestination(st);
      date = dateOfDay(st, 1);
    }
    if (date && date < today()) date = '';
    S = {
      ctx, item, onSaved,
      q: { from: codeFor(from), to: codeFor(to), date, adults: travellers(st), children: 0, infants: 0, cabin: 'ECONOMY' },
      route: !item && route ? route : null,
      res: null, loading: false, err: null, days: null, daysKey: '', seq: 0,
      sort: 'price', f: { direct: false, bag: false, times: new Set(), air: new Set() }, shown: PAGE, openKey: null,
    };
    const title = item ? esc(item.title) : 'חיפוש טיסות';
    TripPages.sheet('flight-sheet', {
      title: `<span class="tf-plane" aria-hidden="true">✈️</span> ${title}`,
      sub: 'הטיסות הזולות שמתאימות לכם, בשקלים',
      cls: 'tf-sheet',
      html: shell(),
      onOpen: (body) => { S.body = body; wire(); fillQuery(); go(); },
    });
    track('flight_sheet_open', { from: S.q.from, to: S.q.to, from_leg: !!item, from_ready: !!(route && route.src === 'ready') });
  }

  function shell() {
    return `<div class="tf">
      <div class="tf-q">
        <div class="tf-route">
          <label class="tf-field"><span>מ־</span><input data-ap="from" autocomplete="off" placeholder="עיר או שדה"></label>
          <button type="button" class="tf-swap" aria-label="החלפת כיוון">⇄</button>
          <label class="tf-field"><span>אל</span><input data-ap="to" autocomplete="off" placeholder="עיר או שדה"></label>
          <div class="tf-ac" role="listbox" hidden></div>
        </div>
        <div class="tf-row">
          <label class="tf-field tf-date"><span>תאריך</span><input type="date" min="${today()}"></label>
          <button type="button" class="tf-field tf-paxbtn" aria-expanded="false"><span>נוסעים ומחלקה</span><b></b></button>
        </div>
        <div class="tf-pax" hidden></div>
      </div>
      <div class="tf-days" hidden></div>
      <div class="tf-results"></div>
    </div>`;
  }

  const $ = (sel) => S.body.querySelector(sel);

  function fillQuery() {
    const q = S.q;
    for (const k of ['from', 'to']) $(`[data-ap="${k}"]`).value = labelOf(q[k]);
    $('.tf-date input').value = q.date || '';
    const pax = q.adults + q.children + q.infants;
    $('.tf-paxbtn b').textContent = `${pax} ${pax === 1 ? 'נוסע' : 'נוסעים'} · ${CABINS.find((c) => c[0] === q.cabin)[1]}`;
  }

  function wire() {
    // airports: type, pick from the list; a typed code or exact name counts on blur
    const ac = $('.tf-ac');
    let acFor = null;
    const pick = (k, code) => {
      S.q[k] = code; ac.hidden = true; acFor = null;
      fillQuery(); go();
    };
    S.body.querySelectorAll('[data-ap]').forEach((inp) => {
      const k = inp.dataset.ap;
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('input', () => {
        const hits = AIRPORTS.search(inp.value, 6);
        acFor = k;
        // a city with several airports is offered whole first, then each airport
        const rows = [];
        for (const a of hits) {
          const m = metroOf(a);
          if (m && !rows.some((r) => r.code === m)) rows.push({ code: m, label: `${a.city} · כל השדות`, sub: a.country });
          if (m !== a.code) rows.push({ code: a.code, label: AIRPORTS.label(a), sub: a.country });
        }
        ac.innerHTML = rows.slice(0, 7).map((r) => `<button type="button" role="option" data-code="${r.code}"><b>${esc(r.label)}</b><small>${esc(r.sub)}</small><span dir="ltr">${r.code}</span></button>`).join('');
        ac.hidden = !rows.length;
        ac.dataset.side = k;
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); const b = ac.querySelector('button'); if (!ac.hidden && b) pick(k, b.dataset.code); }
        if (e.key === 'Escape' && !ac.hidden) { e.stopPropagation(); ac.hidden = true; }
      });
      inp.addEventListener('blur', () => setTimeout(() => {
        if (acFor === k && !ac.matches(':hover')) { ac.hidden = true; }
        if (inp.value === labelOf(S.q[k])) return;
        const a = AIRPORTS.exact(inp.value);
        if (a && a.code !== S.q[k]) pick(k, a.code); else fillQuery();
      }, 160));
    });
    ac.addEventListener('mousedown', (e) => e.preventDefault()); // keep the field's focus until the pick lands
    ac.addEventListener('click', (e) => { const b = e.target.closest('[data-code]'); if (b && acFor) pick(acFor, b.dataset.code); });

    $('.tf-swap').onclick = () => { [S.q.from, S.q.to] = [S.q.to, S.q.from]; fillQuery(); go(); };
    $('.tf-date input').addEventListener('change', (e) => { S.q.date = e.target.value; go(); });

    const paxBtn = $('.tf-paxbtn');
    paxBtn.onclick = () => {
      const p = $('.tf-pax');
      p.hidden = !p.hidden;
      paxBtn.setAttribute('aria-expanded', String(!p.hidden));
      if (!p.hidden) renderPax();
    };

    S.body.addEventListener('click', onClick);
  }

  function renderPax() {
    const q = S.q;
    const row = (k, label, sub, min, max) => `
      <div class="tf-step"><span><b>${label}</b><small>${sub}</small></span>
        <button type="button" data-step="${k}" data-d="-1" ${q[k] <= min ? 'disabled' : ''} aria-label="פחות">−</button>
        <output>${q[k]}</output>
        <button type="button" data-step="${k}" data-d="1" ${q[k] >= max || q.adults + q.children + q.infants >= 9 ? 'disabled' : ''} aria-label="יותר">+</button>
      </div>`;
    $('.tf-pax').innerHTML = `
      ${row('adults', 'מבוגרים', 'מגיל 12', 1, 9)}
      ${row('children', 'ילדים', 'גיל 2–11', 0, 8)}
      ${row('infants', 'תינוקות', 'עד גיל 2, על הברכיים', 0, q.adults)}
      <div class="tf-chips tf-cabins">${CABINS.map(([c, l]) => `<button type="button" class="tf-chip${q.cabin === c ? ' on' : ''}" data-cabin="${c}">${l}</button>`).join('')}</div>
      <button type="button" class="btn btn-amber tf-paxdone">עדכון החיפוש</button>`;
  }

  // ---------- searching ----------

  const ready = () => S.q.from && S.q.to && S.q.from !== S.q.to && S.q.date && S.q.date >= today();
  const qs = (q) => new URLSearchParams({ from: q.from, to: q.to, date: q.date, adults: q.adults, children: q.children, infants: q.infants, cabin: q.cabin }).toString();

  async function go() {
    if (!S) return;
    S.openKey = null; S.shown = PAGE;
    if (!ready()) { S.res = null; S.err = null; S.loading = false; renderDays(); render(); return; }
    const seq = ++S.seq;
    S.loading = true; S.err = null;
    render();
    try {
      const r = await TRIPMAKER.api(`/api/flights/search?${qs(S.q)}`);
      if (!S || seq !== S.seq) return;
      S.res = r;
      // a filter that no longer has anything to say about the new list is dropped
      const airs = new Set((r.results || []).flatMap((j) => j.carriers.map((c) => c.code)));
      S.f.air = new Set([...S.f.air].filter((c) => airs.has(c)));
      track('flight_search', { from: S.q.from, to: S.q.to, results: (r.results || []).length, ok: !!r.ok });
    } catch (e) {
      if (!S || seq !== S.seq) return;
      S.res = null; S.err = e.message || 'החיפוש לא הצליח';
    }
    S.loading = false;
    render();
    loadDays();
  }

  // the week around the day: what the same flight costs a day or three either side
  async function loadDays() {
    if (!S || !ready()) return;
    const key = `${S.q.from}:${S.q.to}:${S.q.adults}:${S.q.children}:${S.q.infants}:${S.q.cabin}`;
    const inWindow = S.days && S.daysKey === key && S.days.some((d) => d.date === S.q.date);
    if (inWindow) { renderDays(); return; }
    S.daysKey = key; S.days = null; renderDays();
    try {
      const r = await TRIPMAKER.api(`/api/flights/days?${qs(S.q)}`);
      if (!S || S.daysKey !== key) return;
      S.days = r.ok ? r.days : [];
    } catch { if (S && S.daysKey === key) S.days = []; }
    renderDays();
  }

  function renderDays() {
    const el = $('.tf-days');
    if (!ready()) { el.hidden = true; return; }
    el.hidden = false;
    if (!S.days) {
      el.innerHTML = Array.from({ length: 7 }, () => '<span class="tf-day sk"></span>').join('');
      return;
    }
    const priced = S.days.filter((d) => d.ok && d.price);
    if (priced.length < 2) { el.hidden = true; return; }
    const low = Math.min(...priced.map((d) => d.price));
    el.innerHTML = S.days.map((d) => `
      <button type="button" class="tf-day${d.date === S.q.date ? ' on' : ''}${d.price === low ? ' low' : ''}" data-day="${d.date}" ${d.ok ? '' : 'disabled'}>
        <small>${esc(dayName(d.date))}</small><span>${esc(dayNum(d.date))}</span>
        <b>${d.price ? ils(d.price) : '—'}</b>
      </button>`).join('');
    el.querySelector('.tf-day.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  // ---------- results ----------

  const hourOf = (j) => +String(j.depart || '0').slice(0, 2);
  const inTime = (j, key) => {
    const [, , a, b] = TIMES.find((t) => t[0] === key);
    const h = hourOf(j);
    return (h >= a && h < b) || (h + 24 >= a && h + 24 < b);
  };

  function visible() {
    const f = S.f;
    let list = (S.res && S.res.results) || [];
    if (f.direct) list = list.filter((j) => j.stops === 0);
    if (f.bag) list = list.filter((j) => j.checkedBag);
    if (f.times.size) list = list.filter((j) => [...f.times].some((t) => inTime(j, t)));
    if (f.air.size) list = list.filter((j) => j.carriers.some((c) => f.air.has(c.code)));
    const by = {
      price: (a, b) => a.price - b.price || a.minutes - b.minutes,
      fast: (a, b) => a.minutes - b.minutes || a.price - b.price,
      early: (a, b) => (a.departDate + a.depart).localeCompare(b.departDate + b.depart) || a.price - b.price,
    }[S.sort];
    return [...list].sort(by);
  }

  function render() {
    const el = $('.tf-results');
    const q = S.q;
    if (!ready()) {
      const why = !q.from || !q.to ? 'בחרו מאיפה ולאן' : q.from === q.to ? 'המוצא והיעד זהים' : !q.date ? 'בחרו תאריך' : 'התאריך כבר עבר — בחרו תאריך אחר';
      el.innerHTML = `<p class="tf-empty">${why}, והטיסות הזולות יופיעו כאן.</p>`;
      return;
    }
    if (S.loading) {
      el.innerHTML = `<p class="tf-sum">מחפשים טיסות ל${esc(longDate(q.date))}…</p>${Array.from({ length: 4 }, () => '<div class="tf-card sk"></div>').join('')}`;
      return;
    }
    const r = S.res;
    const all = (r && r.results) || [];
    if (!r || !r.ok || !all.length) {
      const msg = S.err ? `${esc(S.err)}.`
        : r && r.ok && r.recent ? 'אין לנו מחיר אחרון ליום הזה. את הטיסות והמחירים של היום רואים באתרי החיפוש:'
        : r && r.ok ? 'לא מצאנו טיסות במסלול הזה ביום הזה. שווה לבדוק יום לפני או אחרי, או שדה תעופה סמוך.'
          : 'לא הצלחנו להביא מחירים כרגע. אפשר לבדוק את אותו מסלול ותאריך באתרי החיפוש:';
      el.innerHTML = `<p class="tf-empty">${msg}</p>${linksHtml(r, true)}`;
      return;
    }
    const list = visible();
    const cheapest = all.reduce((m, j) => (j.price < m.price ? j : m), all[0]);
    const fastest = all.reduce((m, j) => (j.minutes < m.minutes ? j : m), all[0]);
    const direct = all.filter((j) => j.stops === 0);
    const per = q.children || q.infants ? 'למבוגר' : 'לנוסע';
    const filtered = list.length < all.length;
    // a cached source (r.recent) has the cheapest ticket found lately for the day, not
    // every flight: no sorting or filters to offer, and the summary says what it is
    if (r.recent) {
      el.innerHTML = `
      <p class="tf-sum">הזול שנמצא ליום הזה ביומיים האחרונים${direct.length && direct.length < all.length ? ` · ישירה מ־${ils(Math.min(...direct.map((j) => j.perAdult || j.price)))}` : ''}</p>
      ${all.map((j) => cardHtml(j, { cheapest: j === cheapest, fastest: false, per })).join('')}
      ${linksHtml(r, false)}`;
      return;
    }
    el.innerHTML = `
      <div class="tf-seg" role="tablist">
        ${[['price', 'הכי זול'], ['fast', 'הכי קצר'], ['early', 'הכי מוקדם']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${S.sort === k}" data-sort="${k}">${l}</button>`).join('')}
      </div>
      ${filtersHtml(all)}
      <p class="tf-sum">${filtered ? `${list.length} מתוך ${all.length} טיסות` : `${all.length} טיסות`} · הכי זולה ${ils(cheapest.perAdult || cheapest.price)} ${per}${direct.length && direct.length < all.length ? ` · ישירה מ־${ils(Math.min(...direct.map((j) => j.perAdult || j.price)))}` : ''}</p>
      ${usualHtml(r)}
      ${list.length ? list.slice(0, S.shown).map((j) => cardHtml(j, { cheapest: j === cheapest, fastest: j === fastest && fastest !== cheapest, per })).join('')
        : '<p class="tf-empty">אין טיסות שעונות על כל הסינונים. <button type="button" class="tf-link" data-clear>ניקוי הסינון</button></p>'}
      ${list.length > S.shown ? `<button type="button" class="btn btn-ghost tf-moreres">עוד ${Math.min(PAGE, list.length - S.shown)} טיסות</button>` : ''}
      ${linksHtml(r, false)}`;
  }

  // live Google prices carry Google's read of the day against the route's usual range
  function usualHtml(r) {
    const i = r && r.insights;
    if (!i || !i.level) return '';
    const word = { low: 'זול מהרגיל', typical: 'מחיר רגיל', high: 'יקר מהרגיל' }[i.level];
    if (!word) return '';
    const range = Array.isArray(i.typical) ? ` · בדרך כלל ${ils(i.typical[0])}–${ils(i.typical[1])}` : '';
    return `<p class="tf-sum tf-usual tf-usual-${esc(i.level)}">${word} לקו הזה${range}</p>`;
  }

  function filtersHtml(all) {
    const f = S.f;
    const chips = [];
    const nDirect = all.filter((j) => j.stops === 0).length;
    if (nDirect && nDirect < all.length) chips.push(`<button type="button" class="tf-chip${f.direct ? ' on' : ''}" data-f="direct">ישירות בלבד</button>`);
    const nBag = all.filter((j) => j.checkedBag).length;
    if (nBag && nBag < all.length) chips.push(`<button type="button" class="tf-chip${f.bag ? ' on' : ''}" data-f="bag">כולל מזוודה</button>`);
    for (const [k, l] of TIMES) if (all.some((j) => inTime(j, k))) chips.push(`<button type="button" class="tf-chip${f.times.has(k) ? ' on' : ''}" data-time="${k}">${l}</button>`);
    const count = new Map();
    for (const j of all) for (const c of j.carriers) { const e = count.get(c.code) || { ...c, n: 0 }; e.n++; count.set(c.code, e); }
    const airs = [...count.values()].sort((a, b) => b.n - a.n).slice(0, 8);
    if (airs.length > 1) {
      for (const a of airs) chips.push(`<button type="button" class="tf-chip tf-airchip${f.air.has(a.code) ? ' on' : ''}" data-air="${a.code}">${a.logo ? `<img src="${esc(a.logo)}" alt="" loading="lazy">` : ''}${esc(a.name || a.code)}</button>`);
    }
    return chips.length ? `<div class="tf-chips tf-filters">${chips.join('')}</div>` : '';
  }

  const plusDays = (j) => {
    if (!j.arriveDate || !j.departDate || j.arriveDate === j.departDate) return 0;
    return Math.round((new Date(j.arriveDate + 'T12:00:00') - new Date(j.departDate + 'T12:00:00')) / 864e5);
  };
  const stopsText = (j) => (j.stops === 0 ? 'ישירה' : j.stops === 1 ? `עצירה ב־${j.via[0] || ''}` : `${j.stops} עצירות`);
  const airlineName = (j) => [...new Set(j.carriers.map((c) => c.name || c.code))].join(' + ');

  function cardHtml(j, { cheapest, fastest, per }) {
    const open = S.openKey === j.key;
    const pd = plusDays(j);
    const logo = j.carriers[0] && j.carriers[0].logo;
    const total = j.price;
    const pax = S.q.adults + S.q.children + S.q.infants;
    const tags = [
      j.checkedBag ? `<span class="ok">מזוודה כלולה${j.checkedKg ? ` · ${j.checkedKg} ק״ג` : ''}</span>` : j.cabinBag ? '<span>תיק יד בלבד</span>' : '',
      j.refundable ? '<span class="ok">ניתן לביטול</span>' : '',
      j.overnight ? '<span class="warn">לילה בקונקשן</span>' : '',
      j.seatsLeft && j.seatsLeft <= 4 ? `<span class="warn">נשארו ${j.seatsLeft} מקומות</span>` : '',
    ].filter(Boolean).join('');
    return `
      <article class="tf-card${open ? ' open' : ''}${cheapest ? ' best' : ''}" data-key="${esc(j.key)}">
        ${cheapest ? '<span class="tf-badge">הכי זולה</span>' : fastest ? '<span class="tf-badge fast">הכי קצרה</span>' : ''}
        <button type="button" class="tf-main" aria-expanded="${open}">
          <span class="tf-air">${logo ? `<img src="${esc(logo)}" alt="" loading="lazy">` : '<i aria-hidden="true">✈</i>'}<span><b>${esc(airlineName(j))}</b><small dir="ltr">${esc(j.flightNumbers.join(' · '))}</small></span></span>
          <span class="tf-times">
            <span class="tf-t"><b dir="ltr">${esc(j.depart)}</b><small dir="ltr">${esc(j.from)}</small></span>
            <span class="tf-line"><small>${j.minutes ? hm(j.minutes) : ''}</small><i class="${j.stops ? 'stops' : ''}" aria-hidden="true"></i><small>${esc(stopsText(j))}</small></span>
            <span class="tf-t"><b dir="ltr">${esc(j.arrive)}${pd ? `<sup>+${pd}</sup>` : ''}</b><small dir="ltr">${esc(j.to)}</small></span>
          </span>
          <span class="tf-price"><b>${ils(j.perAdult || total)}</b><small>${per}${pax > 1 ? ` · ${ils(total)} לכולם` : ''}</small></span>
        </button>
        ${tags ? `<div class="tf-tags">${tags}</div>` : ''}
        ${open ? detailHtml(j) : ''}
      </article>`;
  }

  function detailHtml(j) {
    const segs = j.segments.map((s, i) => {
      const lay = i > 0 ? layover(j.segments[i - 1], s) : '';
      return `${lay ? `<li class="tf-lay">החלפת מטוס ב־<span dir="ltr">${esc(s.from)}</span> · ${lay}</li>` : ''}
        <li><b dir="ltr">${esc(s.depart)} ${esc(s.from)} → ${esc(s.arrive)} ${esc(s.to)}</b>
          <small>${esc(s.carrier || '')} <span dir="ltr">${esc(s.flight || '')}</span>${s.operatedBy ? ` · מופעלת ע״י ${esc(s.operatedBy)}` : ''} · ${hm(s.minutes)}</small></li>`;
    }).join('');
    const canSave = S.ctx.canEdit && (S.item ? typeof S.ctx.saveItem === 'function' : !!S.route && typeof S.ctx.addItem === 'function');
    return `<div class="tf-detail">
      <p class="tf-when">${esc(longDate(j.departDate || S.q.date))}${j.fare && /[a-z]/.test(j.fare) ? ` · <span dir="ltr">${esc(j.fare)}</span>` : ''}</p>
      <ol class="tf-segs">${segs}</ol>
      <div class="tf-acts">
        <a class="btn btn-amber" href="${esc(bookUrl(j))}" target="_blank" rel="noopener" data-book>בדיקה והזמנה</a>
        ${canSave ? '<button type="button" class="btn btn-ghost" data-save>שמירה בטיול</button>' : ''}
      </div>
      <p class="tf-fine">${j.recent ? 'זה המחיר הזול שנמצא לאחרונה. באתר ההזמנה רואים את המחיר העדכני ואת כל הטיסות.' : 'ההזמנה נעשית באתר חיצוני. המחיר שם עשוי להשתנות מעט עד ההזמנה.'}</p>
    </div>`;
  }

  function layover(a, b) {
    const t0 = new Date(`${a.arriveDate}T${a.arrive}:00`);
    const t1 = new Date(`${b.departDate}T${b.depart}:00`);
    const min = Math.round((t1 - t0) / 6e4);
    return min > 0 ? `${hm(min)} המתנה` : '';
  }

  // the same flight on Google Flights: the route, the day, the passengers and the airline
  function bookUrl(j) {
    if (j.book) return j.book; // the same route and day, searched live where the price came from
    const q = S.q;
    const pax = [`${q.adults} adults`, q.children ? `${q.children} children` : '', q.infants ? `${q.infants} infants` : ''].filter(Boolean).join(' ');
    const text = `Flights from ${j.from || q.from} to ${j.to || q.to} on ${j.departDate || q.date} one way ${pax} ${j.stops === 0 ? 'nonstop ' : ''}on ${j.carriers.map((c) => c.name || c.code).join(' ')} ${j.flightNumbers[0] || ''}`;
    return `https://www.google.com/travel/flights?q=${encodeURIComponent(text.replace(/\s+/g, ' ').trim())}&hl=iw&curr=ILS`;
  }

  function linksHtml(r, prominent) {
    const L = r && r.links;
    if (!L) return '';
    const a = (href, label) => `<a href="${esc(href)}" target="_blank" rel="noopener"${prominent ? ' class="btn btn-ghost"' : ''}>${label}</a>`;
    const at = r.at ? new Date(r.at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : '';
    return prominent
      ? `<div class="tf-acts tf-ext">${a(L.google, 'Google Flights')}${a(L.skyscanner, 'Skyscanner')}${a(L.kayak, 'Kayak')}</div>`
      : `<p class="tf-foot">המחירים בשקלים, כולל מסים, כפי שהם ${at ? `ב־${at}` : 'ברגע החיפוש'}. להשוואה: ${a(L.google, 'Google Flights')} · ${a(L.skyscanner, 'Skyscanner')} · ${a(L.kayak, 'Kayak')}</p>`;
  }

  // ---------- taps ----------

  function onClick(e) {
    const t = e.target;
    const step = t.closest('[data-step]');
    if (step) {
      const k = step.dataset.step;
      S.q[k] += +step.dataset.d;
      S.q.infants = Math.min(S.q.infants, S.q.adults);
      fillQuery(); renderPax();
      return;
    }
    const cab = t.closest('[data-cabin]');
    if (cab) { S.q.cabin = cab.dataset.cabin; fillQuery(); renderPax(); return; }
    if (t.closest('.tf-paxdone')) {
      $('.tf-pax').hidden = true; $('.tf-paxbtn').setAttribute('aria-expanded', 'false');
      go(); return;
    }
    const day = t.closest('[data-day]');
    if (day) { S.q.date = day.dataset.day; fillQuery(); go(); return; }
    const sort = t.closest('[data-sort]');
    if (sort) { S.sort = sort.dataset.sort; S.shown = PAGE; render(); return; }
    const f = t.closest('[data-f]');
    if (f) { S.f[f.dataset.f] = !S.f[f.dataset.f]; S.shown = PAGE; render(); return; }
    const tm = t.closest('[data-time]');
    if (tm) { toggle(S.f.times, tm.dataset.time); S.shown = PAGE; render(); return; }
    const air = t.closest('[data-air]');
    if (air) { toggle(S.f.air, air.dataset.air); S.shown = PAGE; render(); return; }
    if (t.closest('[data-clear]')) { S.f = { direct: false, bag: false, times: new Set(), air: new Set() }; render(); return; }
    if (t.closest('.tf-moreres')) { S.shown += PAGE; render(); return; }
    const main = t.closest('.tf-main');
    if (main) {
      const key = main.closest('.tf-card').dataset.key;
      S.openKey = S.openKey === key ? null : key;
      render();
      S.body.querySelector(`.tf-card[data-key="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (t.closest('[data-book]')) {
      const j = journeyOf(t);
      track('flight_book_click', { from: S.q.from, to: S.q.to, price: j && Math.round(j.perAdult || j.price), carrier: j && j.carriers[0]?.code });
      return;
    }
    const save = t.closest('[data-save]');
    if (save) { saveToTrip(journeyOf(t), save); }
  }

  const toggle = (set, v) => { if (set.has(v)) set.delete(v); else set.add(v); };
  const journeyOf = (el) => {
    const key = el.closest('.tf-card')?.dataset.key;
    return ((S.res && S.res.results) || []).find((j) => j.key === key) || null;
  };

  // write the picked flight onto the leg: its hour, what it is, and what it cost when found
  async function saveToTrip(j, btn) {
    if (!j || (!S.item && !S.route)) return;
    const { ctx, route } = S;
    // a leg the trip didn't have yet: it is written on the route's day, named the way צפי
    // names one ("טיסה מטוקיו לתל אביב"), and the flight lands on it like on any other
    const item = S.item || { day_number: route.day || 1, title: `טיסה מ${route.from} ל${route.to}`, category: 'נסיעה', note: '' };
    const pd = plusDays(j);
    const found = new Date().toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
    // the day goes in the note when the trip's own day can't say it: no dates yet, or a
    // date outside the trip
    const flightDay = j.departDate || S.q.date;
    const own = dateOfDay(ctx.state, item.day_number);
    const startIso = ctx.state.trip.start_date ? String(ctx.state.trip.start_date).slice(0, 10) : '';
    const endIso = startIso ? dateOfDay(ctx.state, ctx.state.trip.days) : '';
    const sayDay = flightDay && own !== flightDay && !(startIso && flightDay >= startIso && flightDay <= endIso);
    const [fy, fm, fd] = String(flightDay || '').split('-');
    const note = [
      sayDay ? `${+fd}.${+fm}.${fy}` : '',
      `${airlineName(j)} ${j.flightNumbers.join(' + ')}`,
      `${j.from} ${j.depart} → ${j.to} ${j.arrive}${pd ? ` (+${pd})` : ''}`,
      `${stopsText(j)}${j.minutes ? `, ${hm(j.minutes)}` : ''}`,
      j.checkedBag ? 'כולל מזוודה' : j.cabinBag ? 'תיק יד בלבד' : '',
      `${ils(j.perAdult || j.price)} ${S.q.children || S.q.infants ? 'למבוגר' : 'לנוסע'} (נמצא ב־${found})`,
    ].filter(Boolean).join(' · ');
    const patch = { time_label: j.depart, note: note.slice(0, 500) };
    // the stop's price is per person in the trip's currency; a shekel price only lands
    // where the trip counts in shekels, and stays in the note otherwise
    if (TripModals.curOf(ctx.state) === 'ILS') patch.cost = Math.round(j.perAdult || j.price);
    // a day picked off the strip moves the leg, when that day is still inside the trip
    const start = ctx.state.trip.start_date;
    if (start && j.departDate) {
      const d = Math.round((new Date(j.departDate + 'T12:00:00') - new Date(String(start).slice(0, 10) + 'T12:00:00')) / 864e5) + 1;
      if (d >= 1 && d <= ctx.state.trip.days && d !== item.day_number) patch.day_number = d;
    }
    btn.disabled = true;
    btn.textContent = 'שומרים…';
    try {
      if (S.item) await ctx.saveItem(item, patch);
      else await ctx.addItem({ day_number: patch.day_number || item.day_number, title: item.title, category: 'נסיעה', time_label: patch.time_label, note: patch.note, ...(patch.cost ? { cost: patch.cost } : {}) });
      track('flight_saved', { from: S.q.from, to: S.q.to, price: patch.cost || null, new_leg: !S.item });
      TripPages.toast('הטיסה נשמרה בטיול', 'ok');
      const done = S.onSaved;
      TripPages.closeSheet(() => done?.());
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'שמירה בטיול';
      TripPages.toast(e.message || 'השמירה לא הצליחה', 'err');
    }
  }

  // the sheet is gone (back, ✕, a tap outside): stop answering for it
  window.addEventListener('popstate', () => {
    if (S && !document.querySelector('#flight-sheet.open')) S = null;
  });

  return { open, parseLeg, airportFor };
})();
