// Right-to-left names on the vector map (map-style.js registers it, MapLibre's workers run it).
//
// MapLibre writes a string glyph by glyph from left to right, so without a plugin Hebrew comes
// out backwards. The usual plugin is a compiled ICU, 150 kB for every script there is. The map
// writes place names in Hebrew or in Latin letters and nothing else, so this does that much
// of the bidi algorithm: a line that has Hebrew reads from the right, and Latin words and
// numbers inside it keep their own direction. Arabic isn't joined here, as it wasn't before
// (every place has a Latin name, and that is the one shown).
(() => {
  const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
  const LTR = /[A-Za-z0-9\u00c0-\u024f\u0370-\u052f\u1e00-\u1eff]/;
  const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '«': '»', '»': '«' };

  // one line in reading order → the same line in the order it is drawn, as [char, index] pairs
  function visual(line) {
    if (!line.some(([c]) => RTL.test(c))) return line;
    // runs: a Latin or numeric stretch holds the spaces and signs between its own letters
    const runs = [];
    for (let i = 0; i < line.length;) {
      if (!LTR.test(line[i][0])) { runs.push([[MIRROR[line[i][0]] || line[i][0], line[i][1]]]); i++; continue; }
      let end = i;
      for (let j = i; j < line.length && !RTL.test(line[j][0]); j++) if (LTR.test(line[j][0])) end = j;
      runs.push(line.slice(i, end + 1));
      i = end + 1;
    }
    return runs.reverse().flat();
  }

  function lines(text, breaks) {
    const all = Array.from(text).reduce((acc, c) => { acc.list.push([c, acc.at]); acc.at += c.length; return acc; }, { list: [], at: 0 }).list;
    const out = [];
    let from = 0;
    for (const to of [...new Set([...breaks, text.length])].sort((a, b) => a - b)) {
      const part = all.filter(([, at]) => at >= from && at < to);
      if (part.length) out.push(visual(part));
      from = to;
    }
    return out;
  }

  const api = {
    applyArabicShaping: (s) => s,
    processBidirectionalText: (text, breaks) => lines(text, breaks).map((l) => l.map(([c]) => c).join('')),
    processStyledBidirectionalText: (text, styles, breaks) => lines(text, breaks)
      .map((l) => [l.map(([c]) => c).join(''), l.flatMap(([c, at]) => Array(c.length).fill(styles[at]))]),
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else if (typeof self !== 'undefined' && self.registerRTLTextPlugin) self.registerRTLTextPlugin(api);
})();
