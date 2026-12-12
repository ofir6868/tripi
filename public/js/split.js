// /split — the free settle-up calculator (page text: lib/seo-split.js).
//
// The bill lives in the URL hash (#b=<base64url JSON>) and in localStorage, never on
// the server: a shared link opens the same bill for the whole group, nobody signs in,
// and nothing about a group's spending reaches us. Names arrive from the URL, so every
// name is put on the page as text (textContent / esc), never as markup.
//
// The math is the trip page's (computeMoney in public/js/trip-modals.js): every balance is
// what someone paid minus their shares; then the biggest debtor pays the biggest creditor
// until everyone is at zero — the fewest transfers that settle everything.
(() => {
  const MAX_PEOPLE = 20;
  const MAX_EXP = 200;
  const LS = 'tm_split_v1';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const track = (n, p) => { try { window.TRIPMAKER && TRIPMAKER.track(n, p); } catch { /* never breaks the page */ } };

  let state = { c: '₪', p: [], e: [] }; // e: [{ d, a, by, s:[idx] }]
  let started = false;

  // ---- encoding: compact JSON, UTF-8, base64url ----
  function encode(st) {
    const mask = (s) => s.reduce((m, i) => m | (1 << i), 0);
    const json = JSON.stringify({ v: 1, c: st.c, p: st.p, e: st.e.map((x) => [x.d, Math.round(x.a * 100), x.by, mask(x.s)]) });
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(str) {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
    const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    const p = (Array.isArray(o.p) ? o.p : []).map((n) => String(n).slice(0, 24)).filter(Boolean).slice(0, MAX_PEOPLE);
    const e = (Array.isArray(o.e) ? o.e : []).slice(0, MAX_EXP).map((x) => {
      const s = [];
      for (let i = 0; i < p.length; i++) if (+x[3] & (1 << i)) s.push(i);
      return { d: String(x[0] || '').slice(0, 40), a: Math.max(0, (+x[1] || 0) / 100), by: Math.min(Math.max(+x[2] || 0, 0), Math.max(p.length - 1, 0)), s };
    });
    return { c: ['₪', '$', '€', '£'].includes(o.c) ? o.c : '₪', p, e };
  }

  function money(n) {
    const v = Math.round((+n || 0) * 100) / 100;
    const whole = Math.abs(v - Math.round(v)) < 0.005;
    return state.c + v.toLocaleString('he-IL', whole ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // ---- the math ----
  function compute() {
    const net = state.p.map(() => 0);
    let spent = 0;
    let count = 0;
    for (const x of state.e) {
      if (!(x.a > 0) || !x.s.length || x.by >= state.p.length) continue;
      spent += x.a; count += 1;
      net[x.by] += x.a;
      for (const i of x.s) net[i] -= x.a / x.s.length;
    }
    const debtors = net.map((v, i) => ({ i, amt: -v })).filter((d) => d.amt > 0.009).sort((a, b) => b.amt - a.amt);
    const creditors = net.map((v, i) => ({ i, amt: v })).filter((d) => d.amt > 0.009).sort((a, b) => b.amt - a.amt);
    const transfers = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const pay = Math.min(debtors[i].amt, creditors[j].amt);
      if (pay >= 0.01) transfers.push({ from: debtors[i].i, to: creditors[j].i, amount: Math.round(pay * 100) / 100 });
      debtors[i].amt -= pay;
      creditors[j].amt -= pay;
      if (debtors[i].amt < 0.01) i += 1;
      if (creditors[j].amt < 0.01) j += 1;
    }
    return { net, transfers, spent, count };
  }

  // ---- saving ----
  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const code = encode(state);
      try { localStorage.setItem(LS, code); } catch { /* private mode */ }
      const empty = !state.p.length && !state.e.length;
      history.replaceState(null, '', location.pathname + location.search + (empty ? '' : '#b=' + code));
    }, 250);
  }
  function shareUrl() {
    return `${location.origin}/split?utm_source=whatsapp&utm_medium=share&utm_campaign=split#b=${encode(state)}`;
  }

  // ---- drawing ----
  function drawPeople() {
    const box = $('split-people');
    box.innerHTML = state.p.length
      ? state.p.map((n, i) => `<span class="split-person"><span>${esc(n)}</span><button type="button" data-del-person="${i}" aria-label="להסיר את ${esc(n)}">×</button></span>`).join('')
      : '<span class="split-empty">עוד אין אף אחד. מתחילים מהשם שלכם.</span>';
    $('split-add-person').hidden = state.p.length >= MAX_PEOPLE;
  }

  function drawExpenses() {
    const box = $('split-expenses');
    if (!state.p.length) {
      box.innerHTML = '<p class="split-empty">קודם מוסיפים לפחות שני אנשים.</p>';
      $('split-add-exp').hidden = true;
      return;
    }
    $('split-add-exp').hidden = state.e.length >= MAX_EXP;
    box.innerHTML = state.e.map((x, k) => `
      <div class="split-exp" data-k="${k}">
        <div class="split-exp-top">
          <input class="split-exp-d" data-f="d" maxlength="40" value="${esc(x.d)}" placeholder="על מה? (למשל: ארוחת ערב)" aria-label="תיאור ההוצאה">
          <input class="split-exp-a" data-f="a" inputmode="decimal" value="${x.a ? esc(String(x.a)) : ''}" placeholder="${esc(state.c)}0" aria-label="סכום">
          <button type="button" class="split-exp-del" data-del-exp="${k}" aria-label="למחוק את ההוצאה">×</button>
        </div>
        <div class="split-exp-meta">
          <label>שילם/ה
            <select data-f="by">${state.p.map((n, i) => `<option value="${i}"${i === x.by ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
          </label>
          <span class="split-among" role="group" aria-label="בין מי מתחלק">
            ${state.p.map((n, i) => `<button type="button" class="split-chip${x.s.includes(i) ? ' on' : ''}" data-among="${i}" aria-pressed="${x.s.includes(i)}">${esc(n)}</button>`).join('')}
          </span>
        </div>
      </div>`).join('') || '<p class="split-empty">עוד אין הוצאות.</p>';
  }

  function drawResult() {
    const r = compute();
    const box = $('split-result');
    if (!r.count) {
      box.innerHTML = '<p class="split-empty">כשתזינו הוצאות, כאן יופיע מי מעביר למי.</p>';
    } else if (!r.transfers.length) {
      box.innerHTML = `<div class="split-even"><strong>כולם מאוזנים</strong><span>${r.count} הוצאות, ${esc(money(r.spent))} בסך הכל, ואף אחד לא חייב לאף אחד.</span></div>`;
    } else {
      box.innerHTML = `
        <ol class="split-transfers">
          ${r.transfers.map((t) => `<li><span class="split-who">${esc(state.p[t.from])} <span aria-hidden="true">←</span><span class="sr-only"> מעביר/ה ל</span> ${esc(state.p[t.to])}</span><strong>${esc(money(t.amount))}</strong></li>`).join('')}
        </ol>
        <p class="split-sum">${r.transfers.length} ${r.transfers.length === 1 ? 'העברה סוגרת' : 'העברות סוגרות'} ${r.count} הוצאות · ${esc(money(r.spent))} בסך הכל</p>
        <details class="split-balances"><summary>כמה כל אחד שילם ומה החלק שלו</summary>
          <ul>${state.p.map((n, i) => `<li><span>${esc(n)}</span><span class="${r.net[i] >= 0 ? 'pos' : 'neg'}">${r.net[i] >= 0 ? 'מקבל/ת' : 'חייב/ת'} ${esc(money(Math.abs(r.net[i])))}</span></li>`).join('')}</ul>
        </details>`;
    }
    const ready = r.transfers.length > 0 || (r.count > 0);
    $('split-wa').disabled = !ready;
    $('split-copy').disabled = !ready;
  }

  function draw() { drawPeople(); drawExpenses(); drawResult(); $('split-cur').value = state.c; }
  function changed(redraw) {
    if (!started && state.e.some((x) => x.a > 0)) { started = true; track('split_tool_started', { people: state.p.length }); }
    if (redraw) draw(); else drawResult();
    save();
  }

  // ---- events ----
  $('split-add-person').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const inp = $('split-person-name');
    const n = inp.value.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!n || state.p.length >= MAX_PEOPLE) return;
    if (state.p.some((x) => x.toLowerCase() === n.toLowerCase())) { inp.select(); return; }
    state.p.push(n);
    // a new person joins the expenses already split "between everyone"
    const idx = state.p.length - 1;
    for (const x of state.e) if (x.s.length === idx) x.s.push(idx);
    inp.value = '';
    if (state.p.length >= 2 && !state.e.length) state.e.push({ d: '', a: 0, by: 0, s: state.p.map((_, i) => i) });
    changed(true);
    inp.focus();
  });

  $('split-people').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-del-person]');
    if (!b) return;
    const k = +b.dataset.delPerson;
    const paid = state.e.filter((x) => x.by === k && x.a > 0).length;
    if (paid && !confirm(`${state.p[k]} שילם/ה על ${paid} ${paid === 1 ? 'הוצאה' : 'הוצאות'}. להסיר ולמחוק אותן?`)) return;
    state.e = state.e.filter((x) => x.by !== k).map((x) => ({
      ...x,
      by: x.by > k ? x.by - 1 : x.by,
      s: x.s.filter((i) => i !== k).map((i) => (i > k ? i - 1 : i)),
    }));
    state.p.splice(k, 1);
    changed(true);
  });

  $('split-add-exp').addEventListener('click', () => {
    state.e.push({ d: '', a: 0, by: 0, s: state.p.map((_, i) => i) });
    changed(true);
    const rows = document.querySelectorAll('.split-exp-d');
    if (rows.length) rows[rows.length - 1].focus();
  });

  const box = $('split-expenses');
  box.addEventListener('input', (ev) => {
    const row = ev.target.closest('.split-exp');
    if (!row) return;
    const x = state.e[+row.dataset.k];
    const f = ev.target.dataset.f;
    if (f === 'd') x.d = ev.target.value.slice(0, 40);
    if (f === 'a') x.a = Math.max(0, parseFloat(ev.target.value.replace(/[^\d.]/g, '')) || 0);
    if (f === 'by') x.by = +ev.target.value;
    changed(false);
  });
  box.addEventListener('change', (ev) => {
    if (ev.target.dataset.f === 'by') { state.e[+ev.target.closest('.split-exp').dataset.k].by = +ev.target.value; changed(false); }
  });
  box.addEventListener('click', (ev) => {
    const del = ev.target.closest('[data-del-exp]');
    if (del) { state.e.splice(+del.dataset.delExp, 1); changed(true); return; }
    const chip = ev.target.closest('[data-among]');
    if (!chip) return;
    const x = state.e[+chip.closest('.split-exp').dataset.k];
    const i = +chip.dataset.among;
    if (x.s.includes(i)) { if (x.s.length > 1) x.s = x.s.filter((v) => v !== i); } else x.s = [...x.s, i].sort((a, b) => a - b);
    chip.classList.toggle('on', x.s.includes(i));
    chip.setAttribute('aria-pressed', String(x.s.includes(i)));
    changed(false);
  });

  $('split-cur').addEventListener('change', (ev) => { state.c = ev.target.value; changed(true); });

  function shareText() {
    const r = compute();
    const lines = r.transfers.length
      ? r.transfers.map((t) => `${state.p[t.from]} ← ${state.p[t.to]}: ${money(t.amount)}`)
      : ['כולם מאוזנים, אף אחד לא חייב לאף אחד.'];
    return `ההתחשבנות מהטיול 🧾\n\n${lines.join('\n')}\n\n${r.count} הוצאות · ${money(r.spent)} בסך הכל\nהחשבון המלא, אפשר לבדוק ולתקן:\n${shareUrl()}`;
  }
  $('split-wa').addEventListener('click', () => {
    track('split_shared', { method: 'whatsapp', people: state.p.length, expenses: state.e.length });
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText())}`, '_blank', 'noopener');
  });
  $('split-copy').addEventListener('click', async () => {
    const btn = $('split-copy');
    track('split_shared', { method: 'copy', people: state.p.length, expenses: state.e.length });
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'ההתחשבנות מהטיול', text: shareText() });
        return;
      }
      await navigator.clipboard.writeText(shareUrl());
      btn.textContent = 'הקישור הועתק';
    } catch { btn.textContent = 'לא הצלחתי להעתיק'; }
    setTimeout(() => { btn.textContent = 'העתקת קישור'; }, 2000);
  });
  $('split-reset').addEventListener('click', () => {
    if ((state.p.length || state.e.length) && !confirm('להתחיל חשבון חדש? החשבון הנוכחי יימחק מהדפדפן הזה.')) return;
    state = { c: state.c, p: [], e: [] };
    started = false;
    $('split-shared').hidden = true;
    changed(true);
  });
  document.querySelectorAll('[data-split-cta]').forEach((a) => a.addEventListener('click', () => {
    try { TRIPMAKER.trackNow('split_cta_clicked', { to: a.dataset.splitCta, shared: !$('split-shared').hidden }); } catch { /* */ }
  }));

  // ---- load: a shared link wins over this browser's last bill ----
  const m = location.hash.match(/[#&]b=([\w-]+)/);
  let fromLink = false;
  if (m) {
    // the link this browser wrote itself (a reload after sharing) is not "a bill from the group"
    let own = false;
    try { own = localStorage.getItem(LS) === m[1]; } catch { /* */ }
    try { state = decode(m[1]); fromLink = !own; } catch { /* a broken link opens an empty bill */ }
  } else {
    try { const saved = localStorage.getItem(LS); if (saved) state = decode(saved); } catch { /* */ }
  }
  if (fromLink && state.e.length) {
    $('split-shared').hidden = false;
    started = true;
    track('split_opened_shared', { people: state.p.length, expenses: state.e.length });
  }
  draw();
})();
