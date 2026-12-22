// The machine half of docs/ux-rules.md: what can be measured on a screen without taste.
// Each finding names its rule (R-number in docs/ux-rules.md), the screen, and enough of
// the elements involved to find them. A finding is a lead for the reviewer, not a
// verdict — an overlap can be a badge sitting on a photo on purpose.

async function runChecks(page, where) {
  const raw = await page.evaluate(() => {
    const out = [];
    const W = window.innerWidth;
    const H = window.innerHeight;
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return null;
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return null; // only what is on screen now
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return null;
      return r;
    };
    const desc = (el) => {
      const t = (el.innerText || el.getAttribute('aria-label') || el.alt || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const cls = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/).slice(0, 2).join('.');
      return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}${t ? ` "${t}"` : ''}`;
    };
    const onTop = (el, r) => {
      const x = Math.min(Math.max(r.left + r.width / 2, 0), W - 1);
      const y = Math.min(Math.max(r.top + r.height / 2, 0), H - 1);
      const hit = document.elementFromPoint(x, y);
      return !!hit && (hit === el || el.contains(hit) || hit.contains(el));
    };

    // R2 nothing overlaps: controls and headings whose boxes cross, both drawn
    const pieces = [...document.querySelectorAll('button, a, h1, h2, h3, [role=tab], input, select, textarea, .chip, .pill, [class*="badge"]')]
      .map((el) => ({ el, r: vis(el) })).filter((p) => p.r);
    // a heading is as wide as its words, not as its row: a ✕ at the row's far end is not on it
    for (const p of pieces) {
      if (!/^H[1-3]$/.test(p.el.tagName)) continue;
      const words = document.createRange(); words.selectNodeContents(p.el);
      const r = words.getBoundingClientRect();
      if (r.width > 2) p.r = r;
    }
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const a = pieces[i]; const b = pieces[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (x <= 2 || y <= 2) continue;
        const small = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
        if ((x * y) / small < 0.12) continue;
        // a fixed bar over scrolled content is normal; two things both visible is not
        const bar = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true; return false; };
        if (bar(a.el) !== bar(b.el) && (window.scrollY > 10 || a.el.closest('.action-bar') || b.el.closest('.action-bar'))) continue; // the dock always has the page behind it
        const fixedA = getComputedStyle(a.el).position === 'fixed' || a.el.closest('[style*="fixed"]');
        if (!onTop(a.el, a.r) || !onTop(b.el, b.r)) continue;
        out.push({ rule: 'R2', kind: 'overlap', detail: `${desc(a.el)} ⟷ ${desc(b.el)}${fixedA ? ' (fixed)' : ''}`, box: [Math.round(a.r.left), Math.round(a.r.top)] });
        if (out.length > 40) break;
      }
    }

    // R2 one family per row: siblings on one line with different heights or radii
    const parents = new Set(pieces.filter((p) => p.el.matches('button, a, .chip, .pill')).map((p) => p.el.parentElement));
    for (const par of parents) {
      if (!par) continue;
      // a tick, a drag grip and a way back are not buttons of the row they stand in
      const kids = [...par.children].filter((c) => c.matches('button, a, .chip, .pill') && !c.matches('.cl-check, .dv-grip, .crumb, .rd-sum, .mt-link, .dp-day') && vis(c) && onTop(c, c.getBoundingClientRect()));
      if (kids.length < 2) continue;
      const rows = {};
      for (const k of kids) { const r = k.getBoundingClientRect(); const key = Math.round((r.top + r.height / 2) / 6); (rows[key] = rows[key] || []).push({ k, r }); }
      for (const row of Object.values(rows)) {
        if (row.length < 2) continue;
        const hs = row.map((x) => Math.round(x.r.height));
        const radii = row.map((x) => getComputedStyle(x.k).borderRadius);
        const bgs = row.map((x) => { const cs = getComputedStyle(x.k); return cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.borderStyle === 'none' ? 'bare' : 'boxed'; });
        // a segmented control is one active segment among bare ones, on purpose
        if (row.some((x) => x.k.matches('.active, [aria-selected=true], [aria-pressed=true], [aria-current]'))) {
          const rest = row.filter((x) => !x.k.matches('.active, [aria-selected=true], [aria-pressed=true], [aria-current]'));
          if (rest.length < 2) continue;
          row.splice(0, row.length, ...rest);
          hs.splice(0, hs.length, ...rest.map((x) => Math.round(x.r.height)));
          radii.splice(0, radii.length, ...rest.map((x) => getComputedStyle(x.k).borderRadius));
          bgs.splice(0, bgs.length, ...rest.map((x) => { const cs = getComputedStyle(x.k); return cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.borderStyle === 'none' ? 'bare' : 'boxed'; }));
        }
        const hSpread = Math.max(...hs) - Math.min(...hs);
        if (hSpread > 4 || new Set(radii).size > 1 || new Set(bgs).size > 1) {
          out.push({ rule: 'R2', kind: 'mixed-row', detail: `${row.map((x) => desc(x.k)).join(' | ')} — heights ${hs.join('/')}, radius ${[...new Set(radii)].join(' vs ')}, ${[...new Set(bgs)].join('+')}` });
        }
      }
    }

    // R2 no dashed borders on anything a user taps or reads as a card
    for (const el of document.querySelectorAll('button, a, section, article, li, div')) {
      const r = vis(el); if (!r || r.width < 60) continue;
      if (getComputedStyle(el).borderTopStyle === 'dashed') { out.push({ rule: 'R2', kind: 'dashed', detail: desc(el) }); if (out.length > 60) break; }
    }

    // R8 Hebrew page, no English: visible text runs that are mostly Latin words
    const okLatin = /^(TRIP ?MAKER|TripMaker|AI|PDF|WhatsApp|Google|Maps|OK|km|GB|eSIM|Wi-?Fi|iPhone|PostHog|Booking|Airbnb|Expedia|Skyscanner|Waze|Uber|Bolt|[A-Z]{2,4}|[\w.-]+\.(com|co\.il|il)|https?:\S+)$/i;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const s = n.nodeValue.trim();
      if (s.length < 4 || seen.has(s)) continue;
      const el = n.parentElement; if (!el || el.closest('script,style,code,[lang="en"],[dir="ltr"] .brand,.copyable,.nc-name,.imp-text,.maplibregl-ctrl-attrib')) continue;
      if (!vis(el) || !onTop(el, el.getBoundingClientRect())) continue;
      const words = s.match(/[A-Za-z][A-Za-z'’-]{2,}/g) || [];
      const bad = words.filter((w) => !okLatin.test(w));
      const he = (s.match(/[֐-׿]/g) || []).length;
      if (bad.length >= 2 && bad.join('').length > he) { seen.add(s); out.push({ rule: 'R8', kind: 'english', detail: `${desc(el)}: "${s.slice(0, 80)}"` }); }
      if (seen.size > 12) break;
    }

    // R9 the page never scrolls sideways on a phone
    const sw = document.documentElement.scrollWidth;
    if (sw > W + 1) {
      const wide = [...document.querySelectorAll('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > W + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed' && !el.closest('[style*="overflow"], .scroller, [class*="scroll"], [class*="rail"], [class*="deck"]'); }).slice(0, 3);
      out.push({ rule: 'R9', kind: 'sideways', detail: `scrollWidth ${sw} > ${W}: ${wide.map(desc).join(', ')}` });
    }

    // R3 every picture arrives: broken or empty images on screen
    for (const img of document.images) {
      const r = vis(img); if (!r || r.width < 24) continue;
      if (img.complete && img.naturalWidth === 0) out.push({ rule: 'R3', kind: 'broken-image', detail: `${desc(img)} ${(img.currentSrc || img.src).slice(0, 90)}` });
    }

    // R6 limits are quiet until they matter
    const txt = document.body.innerText;
    const quota = txt.match(/[^\n]*((?:^|[\s(])מכסה|נשארו \d+|\d+ (בקשות|שאלות) (נותרו|ביום)|מגבלה יומית)[^\n]*/);
    if (quota) out.push({ rule: 'R6', kind: 'quota-talk', detail: quota[0].trim().slice(0, 100) });

    // R1 a "show more" that sits alone on its own line
    for (const el of document.querySelectorAll('button, a')) {
      const t = (el.innerText || '').trim();
      if (!/^(הצג|הצגת|לקרוא|קרא) ?עוד|^עוד…?$/.test(t)) continue;
      const r = vis(el); const p = el.parentElement; if (!r || !p) continue;
      const pr = p.getBoundingClientRect();
      if (pr.height < r.height * 1.6 && p.children.length === 1 && p.innerText.trim() === t) out.push({ rule: 'R4', kind: 'lonely-more', detail: desc(el) });
    }

    // R10 every control is big enough to hit with a thumb
    for (const p of pieces) {
      if (!p.el.matches('button, a, [role=tab]')) continue;
      if (p.el.closest('p, li > span, .maplibregl-ctrl-attrib')) continue; // links inside a sentence
      // a small mark with a ::before that reaches past it (inset: -9px) is a full-size target
      const pad = -parseFloat(getComputedStyle(p.el, '::before').top) || 0;
      if (p.r.width + 2 * Math.max(0, pad) < 28 && p.r.height + 2 * Math.max(0, pad) < 28) out.push({ rule: 'R10', kind: 'tiny-target', detail: `${desc(p.el)} ${Math.round(p.r.width)}×${Math.round(p.r.height)}` });
    }

    // R4 the first screen isn't empty: how much of the viewport holds something
    let painted = 0;
    for (let y = 40; y < H; y += 40) {
      const hit = document.elementFromPoint(W / 2, y);
      if (hit && hit !== document.body && hit !== document.documentElement && (hit.innerText || '').trim() || (hit && /IMG|CANVAS|VIDEO|svg/i.test(hit.tagName))) painted++;
    }
    const share = painted / Math.floor((H - 40) / 40);
    if (window.scrollY < 10 && share < 0.45) out.push({ rule: 'R4', kind: 'empty-fold', detail: `only ${Math.round(share * 100)}% of the first screen has content` });

    // ---- the owner's own complaints of December, measured (docs/ux-rules.md, the taste test) ----
    // what is in front of the person: an open sheet or window, else the open page, else the trip
    const front = [...document.querySelectorAll('.modal-backdrop.open .modal, .tp-sheet.open .tp-sheet-card, .trip-page:not([hidden]), #budget-page:not([hidden])')].filter(vis).pop() || document.body;
    const inFront = (el) => front.contains(el) && !el.closest('.site-header, .action-bar, .site-footer');
    const taps = pieces.filter((p) => p.el.matches('button, a, input, select, textarea') && inFront(p.el) && onTop(p.el, p.r));

    // R12 a sentence cut with "…" was written too long for its place ("שיכנס בלי שלוש נקודות",
    // Dec 21): our own words are shortened, a name someone else gave may be cut
    for (const el of front.querySelectorAll('*')) {
      if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      const cs = getComputedStyle(el);
      const one = cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1;
      const many = cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && el.scrollHeight > el.clientHeight + 2;
      if ((one || many) && vis(el) && onTop(el, el.getBoundingClientRect())) out.push({ rule: 'R12', kind: 'cut-text', detail: desc(el) });
      if (out.length > 90) break;
    }
    // R2 one accent: two filled orange buttons ask for two things at once
    const amber = taps.filter((p) => p.el.matches('.btn-amber, .rd-go, .mx-fab') && !p.el.matches('.is-quiet, :disabled'));
    if (amber.length > 1) out.push({ rule: 'R2', kind: 'two-accents', detail: amber.map((p) => desc(p.el)).join(' | ') });
    // R7 a sheet for one job that offers a dozen ("העריכה פה יותר מידי עמוסה בעין ונותנת יותר
    // מידי אופציות", Dec 21, on a sheet with 17): a calendar's days and a row of chips count once
    if (front !== document.body && !front.matches('.trip-page, #budget-page')) {
      const groups = new Set(taps.filter((p) => !p.el.matches('.modal-close, .tp-sheet-close')).map((p) => (p.el.parentElement.querySelectorAll(':scope > button, :scope > a').length > 2 ? p.el.parentElement : p.el.closest('.dp-grid, .cal-grid') || p.el)));
      if (groups.size > 9) out.push({ rule: 'R7', kind: 'too-many-choices', detail: `${groups.size} separate things to do in one sheet (${taps.length} targets)` });
    }
    // R12 the same act offered twice on one screen (the empty reminders page, Dec 22)
    const acts = {};
    for (const p of taps.filter((x) => x.el.matches('button, a'))) {
      const label = (p.el.getAttribute('aria-label') || p.el.innerText || '').trim().replace(/\s+/g, ' ').replace(/^[+＋]\s*/, '');
      if (label.length > 3) (acts[label] = acts[label] || []).push(p.el);
    }
    for (const [label, els] of Object.entries(acts)) {
      if (els.length > 1 && new Set(els.map((e) => e.className)).size > 1) out.push({ rule: 'R12', kind: 'same-action-twice', detail: `"${label.slice(0, 40)}" ×${els.length}` });
    }
    // R4 the trip first: on the trip's own page the first stop shows on the first screen
    const stop = front === document.body && window.scrollY < 10 && document.querySelector('.cal-devt[data-item]');
    if (stop) {
      const y = stop.getBoundingClientRect().top;
      if (y > H * 0.88) out.push({ rule: 'R4', kind: 'route-buried', detail: `the first stop starts ${(y / H).toFixed(1)} screens down` });
    }

    // R15 the top of the screen belongs to the phone and the header: an app on the Home
    // Screen draws under the clock (viewport-fit=cover), so nothing that can be tapped
    // or read sits in the status-bar inset, and nothing in the page starts under the
    // fixed header before anyone has scrolled (Ofir, Dec 15: the next-trip card tucked
    // under the header in the installed app)
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:1px;visibility:hidden;padding-top:env(safe-area-inset-top)';
    document.body.appendChild(probe);
    const inset = window.__qaInsetTop || parseFloat(getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
    if (inset > 0) {
      for (const p of pieces) {
        if (p.r.top < inset - 1 && p.r.bottom > 0) out.push({ rule: 'R15', kind: 'under-status-bar', detail: `${desc(p.el)} top ${Math.round(p.r.top)} < ${Math.round(inset)}` });
      }
    }
    // the clock's band is ink, not page: in Safari the hero's globe showed above the
    // floating header (Ofir, Dec 15: "רואים את הקצה של הגלובוס בכל דף")
    if (inset > 0 && W <= 640) {
      const bf = getComputedStyle(document.documentElement, '::before');
      const bh = bf.content === 'none' ? 0 : parseFloat(bf.height) || 0;
      if (bh < inset - 1) out.push({ rule: 'R15', kind: 'bare-status-bar', detail: `the band under the clock is ${Math.round(bh)}px, the inset ${Math.round(inset)}px` });
    }
    // below the dock is floor, not page: the dock floats, and in Safari the page ran on
    // behind the address bar under it (Ofir, Dec 15, the day strip under the dock)
    const dock = document.querySelector('.action-bar');
    const dr = dock && !dock.classList.contains('dock-veiled') && vis(dock);
    if (dr && dr.bottom < H - 2) {
      const af = getComputedStyle(document.documentElement, '::after');
      const fh = af.content === 'none' || af.opacity === '0' ? 0 : parseFloat(af.height) || 0;
      const need = H - (dr.top + dr.height / 2);
      if (fh < need - 1) out.push({ rule: 'R15', kind: 'below-dock', detail: `${Math.round(H - dr.bottom)}px of page below the dock, the floor covers ${Math.round(fh)}px of ${Math.round(need)}` });
    }
    const head = document.querySelector('.site-header');
    const hr = head && vis(head);
    if (hr && window.scrollY < 10) {
      const fixedUp = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const ps = getComputedStyle(e).position; if (ps === 'fixed' || ps === 'sticky') return true; } return false; };
      const flow = [...document.querySelectorAll('h1, h2, h3, a, button, input, .glass, [class*="card"]')]
        .filter((el) => !head.contains(el) && !el.contains(head) && !fixedUp(el));
      for (const el of flow) {
        const r = vis(el);
        if (!r || r.height > H * 0.9) continue; // a full-screen section behind everything is not "under" it
        const y = Math.min(r.bottom, hr.bottom) - Math.max(r.top, hr.top);
        const x = Math.min(r.right, hr.right) - Math.max(r.left, hr.left);
        if (y > 2 && x > 2) { out.push({ rule: 'R15', kind: 'under-header', detail: `${desc(el)} top ${Math.round(r.top)}, header ${Math.round(hr.top)}–${Math.round(hr.bottom)}${inset ? `, inset ${Math.round(inset)}` : ''}` }); if (out.length > 80) break; }
      }
    }

    return out;
  }).catch((e) => [{ rule: '-', kind: 'check-failed', detail: String(e.message).split('\n')[0] }]);
  return raw.map((f) => ({ where, ...f }));
}

module.exports = { runChecks };
