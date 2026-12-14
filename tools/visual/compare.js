#!/usr/bin/env node
// Lay two runs of shoot.js side by side: node compare.js <base dir> <head dir> <diff dir>
//
// A screen passes when its two pictures are the same size and differ in no more pixels
// than font smoothing can account for. pixelmatch's threshold (0.1) already forgives a
// pixel that moved a shade; on top of that a screen may have TOLERANCE pixels of real
// difference — a glyph edge drawn a hair differently on one paint — and not one more.
// A screen that one side could not shoot at all, a step that only one side could do, or
// a page error that only one side threw, is a difference too: "the button moved" is
// exactly the kind of change a screenshot of the page before the click would miss.
//
// Writes <diff dir>/report.md (also printed) and a diff picture for every screen that
// moved. Exit 1 when anything differs.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

const [baseDir, headDir, diffDir] = process.argv.slice(2).map((p) => p && path.resolve(p));
if (!baseDir || !headDir || !diffDir) { console.error('usage: compare.js <base> <head> <diff>'); process.exit(2); }
const TOLERANCE = +(process.env.VISUAL_TOLERANCE || 40);

const manifest = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const base = manifest(baseDir);
const head = manifest(headDir);
const key = (r) => `${r.viewport}/${r.scene}`;
const headBy = new Map(head.results.map((r) => [key(r), r]));

fs.mkdirSync(diffDir, { recursive: true });
const rows = [];
let bad = 0;
for (const b of base.results) {
  const h = headBy.get(key(b));
  headBy.delete(key(b));
  const name = key(b);
  if (!h) { bad++; rows.push([name, '✗', 'missing in the new version']); continue; }
  const notes = [];
  const onlyIn = (a, c) => a.filter((x) => !c.includes(x));
  const stepsGone = onlyIn(h.stepsFailed, b.stepsFailed);
  const stepsBack = onlyIn(b.stepsFailed, h.stepsFailed);
  if (stepsGone.length) notes.push(`step not possible in the new version: ${stepsGone.join('; ')}`);
  if (stepsBack.length) notes.push(`step now possible (was not before): ${stepsBack.join('; ')}`);
  const errNew = onlyIn(h.errors, b.errors);
  if (errNew.length) notes.push(`new page error: ${errNew.join(' | ')}`);
  if (b.failed || h.failed) {
    if (!(b.failed && h.failed)) { bad++; rows.push([name, '✗', `shot failed on one side: ${b.failed || h.failed}`]); continue; }
    rows.push([name, '–', `could not shoot on either side (${b.failed})`]);
    continue;
  }
  const A = PNG.sync.read(fs.readFileSync(path.join(baseDir, b.file)));
  const B = PNG.sync.read(fs.readFileSync(path.join(headDir, h.file)));
  if (A.width !== B.width || A.height !== B.height) {
    bad++;
    rows.push([name, '✗', `size ${A.width}×${A.height} → ${B.width}×${B.height}${notes.length ? '; ' + notes.join('; ') : ''}`]);
    // still show where they part: compare the overlapping top
    const w = Math.min(A.width, B.width); const hgt = Math.min(A.height, B.height);
    const crop = (img) => { const o = new PNG({ width: w, height: hgt }); PNG.bitblt(img, o, 0, 0, w, hgt, 0, 0); return o; };
    const D = new PNG({ width: w, height: hgt });
    pixelmatch(crop(A).data, crop(B).data, D.data, w, hgt, { threshold: 0.1 });
    fs.mkdirSync(path.dirname(path.join(diffDir, b.file)), { recursive: true });
    fs.writeFileSync(path.join(diffDir, b.file), PNG.sync.write(D));
    continue;
  }
  const D = new PNG({ width: A.width, height: A.height });
  const n = pixelmatch(A.data, B.data, D.data, A.width, A.height, { threshold: 0.1 });
  if (n > TOLERANCE || notes.some((x) => !x.startsWith('step now possible'))) {
    bad++;
    rows.push([name, '✗', `${n} px differ${notes.length ? '; ' + notes.join('; ') : ''}`]);
    fs.mkdirSync(path.dirname(path.join(diffDir, b.file)), { recursive: true });
    fs.writeFileSync(path.join(diffDir, b.file), PNG.sync.write(D));
  } else {
    rows.push([name, '✓', `${n} px${notes.length ? '; ' + notes.join('; ') : ''}`]);
  }
}
for (const [name] of headBy) rows.push([name, '+', 'new screen (no counterpart in the base)']);

const report = [
  `# Visual check: ${bad ? `${bad} screen(s) differ` : 'every screen matches'}`,
  '',
  `base: ${base.root}  ·  head: ${head.root}  ·  tolerance ${TOLERANCE} px`,
  '',
  '| screen | | |',
  '|---|---|---|',
  ...rows.map((r) => `| ${r[0]} | ${r[1]} | ${String(r[2]).replace(/\|/g, '\\|')} |`),
  '',
].join('\n');
fs.writeFileSync(path.join(diffDir, 'report.md'), report);
console.log(report);
process.exit(bad ? 1 : 0);
