// The draft that stopped, offered back (lib/draft-nudge.js): on the homepage and in the
// wizard, whoever has a recent draft sees it as one card — what is already planned, and
// a way straight back: to the route when days are built, to the planning chat when not.
// Guests too: their trips live on the token in this browser, and this card is how they
// find them again.
//
// "לא עכשיו" hides it for this draft for three days; a draft touched again since is a
// new reason to show it.
const DraftNudge = (() => {
  const HIDE_KEY = 'tripmaker_draft_nudge_hidden';
  const HIDE_MS = 3 * 24 * 60 * 60 * 1000;
  const hidden = () => {
    try { return JSON.parse(localStorage.getItem(HIDE_KEY) || '{}'); } catch { return {}; }
  };

  async function offer(anchor, { via, place = 'afterend', lead = '', card = false } = {}) {
    if (!anchor || !TRIPMAKER.token) return;
    let r;
    try { r = await TRIPMAKER.api('/api/my-drafts/waiting'); } catch { return; }
    const d = r && r.draft;
    if (!d) return;
    const h = hidden()[d.share_code];
    if (h && h.until > Date.now() && h.active === d.last_active) return;
    const esc = TRIPMAKER.esc;
    const el = document.createElement('a');
    el.href = `/trip/${encodeURIComponent(d.share_code)}${d.filled_days ? '' : '#plan'}`;
    if (card) {
      // the homepage shows it in the same card as the next trip (css/home.css .next-trip),
      // right under it: one look for "your trips", not a second kind of box further down
      const days = Math.max(+d.days || 1, 1);
      const filled = Math.min(+d.filled_days || 0, days);
      el.className = 'next-trip is-draft glass';
      el.innerHTML = `
        <span class="nt-thumb">${d.cover_image ? `<img src="${esc(d.cover_image)}" alt="" decoding="async" onerror="this.remove()">` : ''}<span aria-hidden="true">${esc(d.emoji || '✍️')}</span></span>
        <span class="nt-text">
          <small>טיוטה</small>
          <b>${esc(d.title || d.headline)}</b>
          <span>${!filled ? 'עוד לא נבנו ימים · להמשיך לתכנן' : filled < days ? `${filled} מתוך ${days} ימים במסלול` : 'המסלול מוכן · לפתוח'}</span>
        </span>
        <span class="nt-when"><b>${days}</b><small>${days === 1 ? 'יום' : 'ימים'}</small></span>
        <button type="button" class="dw-x nt-x" aria-label="לא עכשיו">✕</button>`;
    } else {
      el.className = 'draft-waiting glass';
      el.innerHTML = `
      <span class="dw-ic" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span>
      <span class="dw-text"><b>${esc((typeof lead === 'function' ? lead(d) : lead) || d.headline)}</b><small>${esc(d.line)}</small></span>
      <span class="dw-go">${d.filled_days ? 'לפתוח את המסלול' : 'להמשיך לתכנן'} ›</span>
      <button type="button" class="dw-x" aria-label="לא עכשיו">✕</button>`;
    }
    el.querySelector('.dw-x').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const all = hidden();
      all[d.share_code] = { until: Date.now() + HIDE_MS, active: d.last_active };
      try { localStorage.setItem(HIDE_KEY, JSON.stringify(all)); } catch { /* shown again next visit */ }
      el.remove();
      TRIPMAKER.track?.('draft_nudge_dismiss', { via, code: d.share_code });
    });
    el.addEventListener('click', () => TRIPMAKER.trackNow?.('draft_nudge_click', { via, code: d.share_code }));
    anchor.insertAdjacentElement(place, el);
    TRIPMAKER.track?.('draft_nudge_shown', { via, code: d.share_code, filled: d.filled_days, days: d.days });
  }

  return { offer };
})();
