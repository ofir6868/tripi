/* The "לשאול את צפי" bubble as speech that comes out of the תכנון tab (Ofir, Dec 15:
   "שידמה בועת דיבור כזאת אבל שיהיה מחובר יפה").
   place(ask, dock, tab, variant) lays the bubble over the dock's end where the tab is and
   cuts it to a shape that grows out of the dock's top edge, so dock and bubble read as one
   piece of glass with one outline:
     flag  a bubble whose foot is as wide as the tab: it rises out of the tab with a
           soft inward curve on each side, and widens over the page into the bubble
     ear   (default, chosen from the shots) the dock itself rises over its end like a folder's tab
     neck  a bubble a little above the dock, joined to it by a short waisted neck
     tail  a classic bubble with a small tail pointing down at the tab, not touching
   The element holds .fill (the glass, cut with clip-path: path()), svg.rim with path.edge
   (the one outline around dock and bubble, drawn in place of the dock's own border) and
   path.glow (a warm line along the bubble's top), .body (face and words) and .hit (the
   tappable bubble). The element sits inside the dock, so the two move as one; while it
   is there the dock's own border gives way to the rim (trip.css), which draws the dock's
   plain outline (.dock-edge) while the ear is tucked and the outline round both (.edge)
   while it is up. path.beam is the travelling light the old pill had round its edge.
   Measures in CSS px from the elements' own rects, so it holds on any width; the shapes
   are drawn for a tab at the dock's left end and mirrored for the right. */
(function () {
  const H = 44; // the bubble's height

  function measure(ask) {
    const body = ask.querySelector('.body');
    body.style.position = 'absolute';
    return { bodyW: body.offsetWidth, bodyH: body.offsetHeight, body };
  }

  // the dock's own outline from where the bubble's foot leaves its top line, round the far
  // side and back up the near side
  function dockOutline(E, Dw, Dh, R) {
    return ` L${Dw - R},${E} A${R},${R} 0 0 1 ${Dw},${E + R} L${Dw},${E + Dh - R} A${R},${R} 0 0 1 ${Dw - R},${E + Dh} L${R},${E + Dh} A${R},${R} 0 0 1 0,${E + Dh - R} Z`;
  }

  function shapeFlag(D, T, m, R) {
    const pad = 16, Hb = H, g = 12, f = 6, rt = Hb / 2, rb = 14;
    const nw = Math.max(48, Math.round(T.right - D.left)); // the foot: the tab's width
    const bw = Math.max(nw + 2 * rb + f, Math.round(m.bodyW + pad * 2));
    const E = Hb + g;
    const top = `M0,${E} L0,${rt} A${rt},${rt} 0 0 1 ${rt},0 L${bw - rt},0 A${rt},${rt} 0 0 1 ${bw},${rt}`;
    const under = ` L${bw},${Hb - rb} Q${bw},${Hb} ${bw - rb},${Hb} L${nw + f},${Hb} Q${nw},${Hb} ${nw},${Hb + f} L${nw},${E - f} Q${nw},${E} ${nw + f},${E}`;
    return {
      E, fill: top + under + ' Z', edge: top + under + dockOutline(E, D.width, D.height, R),
      glow: `M0,${rt + 6} L0,${rt} A${rt},${rt} 0 0 1 ${rt},0 L${bw - rt},0 A${rt},${rt} 0 0 1 ${bw},${rt}`,
      hit: [0, 0, bw, E], bodyX: (bw - m.bodyW) / 2, bodyY: (Hb - m.bodyH) / 2,
    };
  }

  function shapeEar(D, T, m, R) {
    const pad = 14, rt = 20, fr = 14, E = H;
    const bw = Math.max(m.bodyW + pad * 2, Math.min(T.width + 8, 120));
    const top = `M0,${E} L0,${rt} Q0,0 ${rt},0 L${bw - rt},0 Q${bw},0 ${bw},${rt}`;
    const under = ` L${bw},${E - fr} Q${bw},${E} ${bw + fr},${E}`;
    return {
      E, fill: top + under + ' Z', edge: top + under + dockOutline(E, D.width, D.height, R),
      glow: `M0,${rt + 6} L0,${rt} Q0,0 ${rt},0 L${bw - rt},0 Q${bw},0 ${bw},${rt}`,
      // the travelling light: up out of the dock's side, over the ear, down its curve and a
      // little way along the dock's top line, where it runs out
      beam: `M0,${E + 10} ` + top.slice(top.indexOf('L')) + under + ` L${bw + fr + 70},${E}`,
      hit: [0, 0, bw, E], bodyX: (bw - m.bodyW) / 2, bodyY: (E - m.bodyH) / 2,
    };
  }

  // the floating ones keep the dock's own border: their edge is only their own outline
  function shapeNeck(D, T, m) {
    const pad = 16, r = 20, g = 12, nb = 34, nt = 24, f = 7;
    const bw = m.bodyW + pad * 2, B = H - 4, E = B + g;
    const c = T.left + T.width / 2 - D.left;
    const L = Math.max(0, Math.min(c - 34, D.width - bw)), Rr = L + bw;
    const d = [
      `M${c - nb / 2 - f},${E}`, `Q${c - nb / 2},${E} ${c - nb / 2},${E - f}`,
      `C${c - nb / 2},${B + 3} ${c - nt / 2},${B + 4} ${c - nt / 2 - 2},${B}`,
      `L${L + r},${B}`, `Q${L},${B} ${L},${B - r}`, `L${L},${r}`, `Q${L},0 ${L + r},0`,
      `L${Rr - r},0`, `Q${Rr},0 ${Rr},${r}`, `L${Rr},${B - r}`, `Q${Rr},${B} ${Rr - r},${B}`,
      `L${c + nt / 2 + 2},${B}`, `C${c + nt / 2},${B + 4} ${c + nb / 2},${B + 3} ${c + nb / 2},${E - f}`,
      `Q${c + nb / 2},${E} ${c + nb / 2 + f},${E}`,
    ].join(' ');
    return { E, fill: d + ' Z', edge: d, glow: '', hit: [L, 0, bw, B], bodyX: L + (bw - m.bodyW) / 2, bodyY: (B - m.bodyH) / 2, own: true };
  }

  function shapeTail(D, T, m) {
    const pad = 16, bh = H - 4, r = bh / 2, g = 10, tw = 14;
    const bw = m.bodyW + pad * 2, E = bh + g;
    const c = T.left + T.width / 2 - D.left;
    const L = Math.max(0, Math.min(c - 30, D.width - bw)), Rr = L + bw;
    const d = `M${L + r},0 L${Rr - r},0 A${r},${r} 0 0 1 ${Rr - r},${bh} L${c + tw / 2},${bh} L${c},${E - 2} L${c - tw / 2},${bh} L${L + r},${bh} A${r},${r} 0 0 1 ${L + r},0 Z`;
    return { E, fill: d, edge: d, glow: '', hit: [L, 0, bw, bh], bodyX: L + (bw - m.bodyW) / 2, bodyY: (bh - m.bodyH) / 2, own: true };
  }

  // the dock's own rounded outline, for while the ear is down
  function dockRect(E, W, Dh, R) {
    return `M${R},${E} L${W - R},${E} A${R},${R} 0 0 1 ${W},${E + R} L${W},${E + Dh - R} A${R},${R} 0 0 1 ${W - R},${E + Dh} L${R},${E + Dh} A${R},${R} 0 0 1 0,${E + Dh - R} L0,${E + R} A${R},${R} 0 0 1 ${R},${E} Z`;
  }

  // The element lives inside the dock (trip.js mounts it there), absolutely placed on the
  // dock's bottom edge, so it moves with the dock in the same frame whatever Safari's bars
  // do. place() only draws: the height, the cut and the outline, in the dock's own
  // coordinates. It returns a key of what it measured, so the caller can skip redrawing
  // when nothing changed.
  function place(ask, dock, tab, variant) {
    const D = dock.getBoundingClientRect();
    const T = tab.getBoundingClientRect();
    const m = measure(ask);
    const kind = String(variant || 'ear').split('-')[0];
    const side = T.left + T.width / 2 < D.left + D.width / 2 ? 'left' : 'right';
    // shapes are drawn for a tab at the left end: a tab on the right is measured as its mirror
    const Tm = side === 'left' ? T : { left: D.left + (D.right - T.right), right: D.left + (D.right - T.left), width: T.width };
    const R = parseFloat(getComputedStyle(dock).borderBottomLeftRadius) || 24;
    const s = kind === 'tail' ? shapeTail(D, Tm, m) : kind === 'neck' ? shapeNeck(D, Tm, m)
      : kind === 'ear' ? shapeEar(D, Tm, m, R) : shapeFlag(D, Tm, m, R);
    const W = D.width;
    const mx = (d) => (side === 'left' || !d ? d : mirrorPath(d, W));
    ask.style.height = (s.E + D.height) + 'px';
    ask.style.setProperty('--ask-e', s.E + 'px');
    ask.classList.toggle('side-right', side === 'right');
    ask.classList.toggle('ask-own', !!s.own);
    const fill = ask.querySelector('.fill');
    const fd = mx(s.fill);
    fill.style.clipPath = `path('${fd}')`;
    fill.style.webkitClipPath = `path('${fd}')`;
    // the bubble is the dock's glass: the same tint
    const cs = getComputedStyle(dock);
    fill.style.backgroundColor = cs.backgroundColor;
    fill.style.backgroundImage = cs.backgroundImage;
    const set = (sel, d) => { const el = ask.querySelector(sel); if (el) el.setAttribute('d', d || ''); };
    set('svg.rim path.edge', mx(s.edge));
    set('svg.rim path.dock-edge', s.own ? '' : dockRect(s.E, W, D.height, R));
    set('svg.rim path.glow', mx(s.glow));
    ask.querySelectorAll('svg.rim path.beam').forEach((b) => b.setAttribute('d', mx(s.beam) || ''));
    const [hx, hy, hw, hh] = s.hit;
    const hit = ask.querySelector('.hit');
    if (hit) Object.assign(hit.style, { left: (side === 'left' ? hx : W - hx - hw) + 'px', top: hy + 'px', width: hw + 'px', height: hh + 'px' });
    m.body.style.left = (side === 'left' ? s.bodyX : W - s.bodyX - m.bodyW) + 'px';
    m.body.style.top = s.bodyY + 'px';
    return s;
  }

  // what place() depends on: when this hasn't changed, the drawing still holds
  function key(ask, dock, tab, variant) {
    const D = dock.getBoundingClientRect();
    const T = tab.getBoundingClientRect();
    const b = ask.querySelector('.body');
    return [Math.round(D.width), Math.round(D.height), Math.round(T.left - D.left), Math.round(T.width), b ? b.offsetWidth : 0, variant].join('|');
  }

  function release() {}

  // x → w - x for every x in a path of M/L/Q/C/A/Z commands with absolute numbers
  function mirrorPath(d, w) {
    return d.replace(/([MLQCA])([^MLQCAZ]*)/g, (all, cmd, args) => {
      const n = args.trim().split(/[ ,]+/).filter(Boolean).map(Number);
      if (cmd === 'A') return `A${n[0]},${n[1]} ${n[2]} ${n[3]} ${n[4] ? 0 : 1} ${w - n[5]},${n[6]} `;
      const out = [];
      for (let i = 0; i < n.length; i += 2) out.push(`${w - n[i]},${n[i + 1]}`);
      return `${cmd}${out.join(' ')} `;
    }).trim();
  }

  window.AskShape = { place, key, release, mirrorPath };
})();
