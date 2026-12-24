// /reset: the link from the "שכחתי סיסמה" mail (lib/password-reset.js). The secret is after
// the #, so it never reached a server. It is taken off the address bar before anything else,
// and kept only in this page's memory: a reload, or the way back to it, asks for a new link.
(() => {
  const token = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  // no link in the address: whoever came here wants to ask for one
  if (!token) { location.replace('/#forgot'); return; }

  const $ = (id) => document.getElementById(id);
  const form = $('reset-form'), pass = $('reset-pass'), error = $('reset-error'), button = $('reset-submit'), eye = $('reset-eye');

  eye.addEventListener('click', () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? 'הסתרת הסיסמה' : 'הצגת הסיסמה');
    pass.focus({ preventScroll: true });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    error.textContent = '';
    if (pass.value.length < 6) { error.textContent = 'הסיסמה צריכה לפחות 6 תווים'; pass.focus(); return; }
    button.disabled = true; button.classList.add('busy');
    try {
      // whoever is signed in here goes along: a guest's trips move into the account
      let mine = null; try { mine = localStorage.getItem('tripmaker_token'); } catch { /* no storage */ }
      const r = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(mine ? { authorization: `Bearer ${mine}` } : {}) },
        body: JSON.stringify({ token, password: pass.value }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.token) {
        localStorage.setItem('tripmaker_token', d.token);
        localStorage.setItem('tripmaker_user', JSON.stringify(d.user));
        location.replace('/my');
        return; // the button stays busy until the trips are here
      }
      if (d.over) { form.hidden = true; $('reset-over').hidden = false; return; }
      error.textContent = d.error || 'משהו השתבש. נסו שוב';
    } catch { error.textContent = 'אין חיבור. נסו שוב'; }
    button.disabled = false; button.classList.remove('busy');
  });
})();
