/* The "לשאול את צפי" bubble as speech that comes out of the תכנון tab (Ofir, Dec 15:
   "שידמה בועת דיבור כזאת אבל שיהיה מחובר יפה").
   place(ask, dock, tab, variant) lays the bubble over the dock and cuts it to a shape that
   grows out of the dock's top edge, so the two read as one piece of glass:
     ear   the dock rises over the tab like a folder's tab: the bubble's outer side is the
           dock's own side going on up, its inner corner meets the dock with a soft inward
           curve, and the dock gives up its rounded corner there
     neck  a bubble a little above the dock, joined to it by a short waisted neck
     tail  a classic bubble with a small tail pointing down at the tab, not touching
   The glass is .fill (clip-path: path()), the outline is the svg path.edge drawn over it.
   Measurements are in CSS px from the elements' own rects, so it holds on any width. */
(function () {
  const H = 46; // the bubble's height

  function measure(ask) {
    const body = ask.querySelector('.body');
    body.style.position = 'absolute';
    return { bodyW: body.offsetWidth, bodyH: body.offsetHeight, body };
  }

  function shapeEar(D, T, m, side) {
    // side 'left': the tab sits at the dock's left end (Hebrew: the last tab)
    const pad = 14, rt = 20, fr = 14;
    const bw = Math.max(m.bodyW + pad * 2, Math.min(T.width + 8, 120));
    const w = bw + fr, h = H + 1;
    // drawn for the left end; mirrored for the right
    const d = `M0,${h} L0,${rt} Q0,0 ${rt},0 L${bw - rt},0 Q${bw},0 ${bw},${rt} L${bw},${H - fr} Q${bw},${H} ${bw + fr},${H} L${w},${h} Z`;
    const edge = `M0,${h} L0,${rt} Q0,0 ${rt},0 L${bw - rt},0 Q${bw},0 ${bw},${rt} L${bw},${H - fr} Q${bw},${H} ${bw + fr},${H}`;
    const x = side === 'left' ? D.left : D.right - w;
    return { x, y: D.top - H, w, h, d, edge, mirror: side !== 'left', bodyX: (bw - m.bodyW) / 2, bodyY: (H - m.bodyH) / 2 };
  }

  function shapeNeck(D, T, m) {
    const pad = 16, r = 20, g = 12, nb = 34, nt = 24, f = 7;
    const bw = m.bodyW + pad * 2, bh = H - 4;
    const cx0 = T.left + T.width / 2;
    let bx = Math.max(D.left, Math.min(cx0 - 34, D.right - bw)); // the neck near the bubble's outer end
    const x0 = Math.min(bx, cx0 - nb / 2 - f) - 1, x1 = Math.max(bx + bw, cx0 + nb / 2 + f) + 1;
    const w = x1 - x0, h = bh + g + 1;
    const L = bx - x0, R = L + bw, c = cx0 - x0, B = bh, Y = bh + g;
    const d = [
      `M${c - nb / 2 - f},${Y + 1}`, `L${c - nb / 2 - f},${Y}`,
      `Q${c - nb / 2},${Y} ${c - nb / 2},${Y - f}`,
      `C${c - nb / 2},${B + 3} ${c - nt / 2},${B + 4} ${c - nt / 2 - 2},${B}`,
      `L${L + r},${B}`, `Q${L},${B} ${L},${B - r}`, `L${L},${r}`, `Q${L},0 ${L + r},0`,
      `L${R - r},0`, `Q${R},0 ${R},${r}`, `L${R},${B - r}`, `Q${R},${B} ${R - r},${B}`,
      `L${c + nt / 2 + 2},${B}`,
      `C${c + nt / 2},${B + 4} ${c + nb / 2},${B + 3} ${c + nb / 2},${Y - f}`,
      `Q${c + nb / 2},${Y} ${c + nb / 2 + f},${Y}`, `L${c + nb / 2 + f},${Y + 1}`, 'Z',
    ].join(' ');
    const edge = d.replace(/^M[^L]+L/, 'M').replace(/ L[^ ]+ Z$/, '');
    return { x: x0, y: D.top - Y, w, h, d, edge, bodyX: L + (bw - m.bodyW) / 2, bodyY: (B - m.bodyH) / 2 };
  }

  function shapeTail(D, T, m) {
    const pad = 16, bh = H - 4, r = bh / 2, g = 10, tw = 14;
    const bw = m.bodyW + pad * 2;
    const cx0 = T.left + T.width / 2;
    const bx = Math.max(D.left, Math.min(cx0 - 30, D.right - bw));
    const c = cx0 - bx, Y = bh + g - 2;
    const d = `M${r},0 L${bw - r},0 A${r},${r} 0 0 1 ${bw - r},${bh} L${c + tw / 2},${bh} L${c},${Y} L${c - tw / 2},${bh} L${r},${bh} A${r},${r} 0 0 1 ${r},0 Z`;
    return { x: bx, y: D.top - Y - 2, w: bw, h: Y, d, edge: d, bodyX: (bw - m.bodyW) / 2, bodyY: (bh - m.bodyH) / 2 };
  }

  function place(ask, dock, tab, variant) {
    const D = dock.getBoundingClientRect();
    const T = tab.getBoundingClientRect();
    const m = measure(ask);
    const kind = String(variant || 'ear').split('-')[0];
    const side = T.left + T.width / 2 < D.left + D.width / 2 ? 'left' : 'right';
    const s = kind === 'tail' ? shapeTail(D, T, m) : kind === 'neck' ? shapeNeck(D, T, m) : shapeEar(D, T, m, side);
    Object.assign(ask.style, { left: s.x + 'px', top: s.y + 'px', width: s.w + 'px', height: s.h + 'px' });
    const fill = ask.querySelector('.fill');
    // clip-path can't take a transform, so a mirrored shape is mirrored in its numbers
    const dPath = s.mirror ? mirrorPath(s.d, s.w) : s.d;
    fill.style.clipPath = `path('${dPath}')`;
    fill.style.webkitClipPath = `path('${dPath}')`;
    const edge = ask.querySelector('svg.rim path.edge');
    edge.setAttribute('d', s.mirror ? mirrorPath(s.edge, s.w) : s.edge);
    m.body.style.left = (s.mirror ? s.w - s.bodyX - m.bodyW : s.bodyX) + 'px';
    m.body.style.top = s.bodyY + 'px';
    dock.classList.toggle('ask-ear-left', kind === 'ear' && side === 'left');
    dock.classList.toggle('ask-ear-right', kind === 'ear' && side === 'right');
    return s;
  }

  // x → w - x for every x in a path of M/L/Q/C/A/Z commands with absolute numbers
  function mirrorPath(d, w) {
    return d.replace(/([MLQCA])([^MLQCAZ]*)/g, (all, cmd, args) => {
      const n = args.trim().split(/[ ,]+/).filter(Boolean).map(Number);
      if (cmd === 'A') { // rx ry rot large sweep x y
        return `A${n[0]},${n[1]} ${n[2]} ${n[3]} ${n[4] ? 0 : 1} ${w - n[5]},${n[6]} `;
      }
      const out = [];
      for (let i = 0; i < n.length; i += 2) out.push(`${w - n[i]},${n[i + 1]}`);
      return `${cmd}${out.join(' ')} `;
    }).trim();
  }

  window.AskShape = { place, mirrorPath };
})();
