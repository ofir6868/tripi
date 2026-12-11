// The home page's motion: the hero's destination slides (photo, the word in the headline
// and the place label change together), the one primary button, the sample trip that
// plays day after day, and sections that rise in as they scroll into view.
//
// Everything here is decoration over markup that already reads on its own: with scripts
// off the hero shows its first photo and word, the sample shows its first day, and every
// section is visible. Reduced motion (the OS setting, or the accessibility menu's "stop
// animations", which sets html.aaa-motion) keeps the first slide and the first day still.
(function () {
  'use strict';
  const reduced = () =>
    document.documentElement.classList.contains('aaa-motion') ||
    (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---- the primary button: empty box → the planner, text → what Enter would do ----
  const go = document.getElementById('hx-go');
  const input = document.getElementById('search-input');
  if (go && input) {
    go.addEventListener('click', () => {
      if (!input.value.trim()) { location.href = '/plan'; return; }
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });
    // the small "יאללה!" button is hidden on this page, but home.js still marks it busy
    // while the AI writes the trip: show that on the button people actually pressed
    const small = document.getElementById('prompt-submit');
    if (small && 'MutationObserver' in window) {
      new MutationObserver(() => { go.disabled = small.disabled; })
        .observe(small, { attributes: true, attributeFilter: ['disabled'] });
    }
  }

  // ---- "or say it in a sentence": a chip types its sentence and presses the button ----
  document.querySelectorAll('.hx-try-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!go || !input || go.disabled) return;
      input.value = chip.textContent.trim();
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (window.TRIPMAKER && TRIPMAKER.track) TRIPMAKER.track('home_try_chip', { text: input.value });
      go.click();
    });
  });

  // ---- hero slides ----
  const slides = [...document.querySelectorAll('.hx-slide')];
  const word = document.querySelector('.hx-word');
  const place = document.querySelector('.hx-place span');
  let at = 0;
  function fill(img) {
    if (!img.dataset.src || img.src) return;
    const base = img.dataset.src + '?auto=format&fit=crop&q=62';
    img.srcset = [640, 960, 1280, 1600].map((w) => `${base}&w=${w} ${w}w`).join(', ');
    img.sizes = '100vw';
    img.src = `${base}&w=960`;
  }
  function show(i) {
    const next = slides[i];
    if (!next || !next.complete || !next.naturalWidth) return false; // not loaded yet: stay
    slides[at].classList.remove('is-on');
    next.classList.add('is-on');
    at = i;
    if (word) {
      word.classList.remove('is-in');
      void word.offsetWidth; // restart the word's rise
      word.textContent = next.dataset.word;
      word.classList.add('is-in');
    }
    if (place) place.textContent = next.dataset.place;
    return true;
  }
  if (slides.length > 1 && !reduced()) {
    // after load, so the extra photos never slow the first one down
    const start = () => {
      slides.slice(1).forEach(fill);
      setInterval(() => {
        if (document.hidden) return;
        show((at + 1) % slides.length);
      }, 4200);
    };
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, { once: true });
  }

  // ---- the sample trip, one day after another ----
  const DAYS = [
    [['09:00', '🏛️', 'הקולוסיאום והפורום', 4], '🚶 12 דק׳', ['12:30', '🍝', 'קרבונרה בטרסטוורה', 3], '🚕 9 דק׳', ['16:00', '⛲', 'מזרקת טרווי', 4]],
    [['08:30', '⛪', 'מוזיאוני הוותיקן', 4], '🚶 15 דק׳', ['13:00', '🍕', 'פיצה בפראטי', 2], '🚌 20 דק׳', ['17:30', '🌅', 'שקיעה בגני בורגזה', 4]],
    [['09:30', '🏛️', 'הפנתיאון', 3], '🚶 6 דק׳', ['11:00', '☕', 'אספרסו בפיאצה נבונה', 4], '🚕 35 דק׳', ['17:00', '✈️', 'לשדה התעופה', 1]],
  ];
  const TOASTS = ['💸 נועה שילמה €84 · כל אחד €21', '👍 דניאל הצביע לגני בורגזה', '💸 עומר שילם €36 על פיצה'];
  const phone = document.querySelector('.hx-phone');
  const list = phone && phone.querySelector('.ph-stops');
  const dayTabs = phone ? [...phone.querySelectorAll('.ph-day')] : [];
  const toast = phone && phone.querySelector('.ph-toast');
  let day = 0;
  let timer = null;
  function renderDay(d) {
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    list.innerHTML = DAYS[d].map((s, i) => typeof s === 'string'
      ? `<li class="ph-leg" style="--i:${i}">${esc(s)}</li>`
      : `<li style="--i:${i}"><span class="ph-t">${s[0]}</span><span class="ph-e">${s[1]}</span><span class="ph-n">${esc(s[2])}</span><span class="ph-v">👍 ${s[3]}</span></li>`).join('');
    dayTabs.forEach((t, i) => t.classList.toggle('is-on', i === d));
    if (toast) {
      toast.classList.remove('is-in');
      toast.textContent = TOASTS[d];
      setTimeout(() => toast.classList.add('is-in'), 1400);
    }
    phone.classList.remove('is-drawn');
    void phone.offsetWidth;
    phone.classList.add('is-drawn');
  }
  if (phone && list && !reduced() && 'IntersectionObserver' in window) {
    // plays only while it is on screen: no point animating a phone nobody is looking at
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && !timer) {
          renderDay(day);
          timer = setInterval(() => { day = (day + 1) % DAYS.length; renderDay(day); }, 4800);
        } else if (!e.isIntersecting && timer) {
          clearInterval(timer); timer = null;
        }
      });
    }, { threshold: 0.35 }).observe(phone);
  } else if (phone) {
    phone.classList.add('is-drawn');
    if (toast) toast.classList.add('is-in');
  }

  // ---- sections rise in as they arrive ----
  const items = document.querySelectorAll('[data-reveal]');
  if (!reduced() && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('hx-reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }
})();
