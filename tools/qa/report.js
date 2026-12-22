// report.md: what a reviewer reads first — the steps that could not be done, then every
// finding once with the screens it was seen on, then per scene what is only its own.
function markdown(rep) {
  const lines = [];
  lines.push(`# QA walk · ${rep.startedAt.slice(0, 16).replace('T', ' ')} UTC`);
  lines.push('');
  lines.push(`site ${rep.base} · engine ${rep.engine} · owner trip ${rep.ownerTrip || '—'} (deleted after)`);
  lines.push('');

  // a step that failed is a tap a traveller makes too: it never hides among the traces
  // (Dec 22: two of them had failed on every recorded night, under "step not done")
  const failed = rep.results.flatMap((r) => [...(r.error ? [r.error] : []), ...(r.broken || [])].map((b) => `- **${r.scene}**: ${b}`));
  lines.push(failed.length ? `## ✗ ${failed.length} failed steps` : '## ✓ every step was done', ...failed, '');

  const all = rep.results.flatMap((r) => r.findings.map((f) => ({ ...f, scene: r.scene })));
  const seen = new Map();
  for (const f of all) { const k = f.kind + f.detail; if (!seen.has(k)) seen.set(k, { ...f, on: new Set() }); seen.get(k).on.add(f.scene); }
  const kinds = {};
  for (const f of seen.values()) (kinds[f.kind] = kinds[f.kind] || []).push(f);
  lines.push(`**${seen.size} different findings** (${all.length} sightings): ${Object.entries(kinds).map(([k, n]) => `${k} ${n.length}`).join(', ') || 'none'}`);
  for (const [kind, list] of Object.entries(kinds).sort((a, b) => a[1].length - b[1].length)) {
    lines.push('', `### ${list[0].rule} ${kind}`);
    for (const f of list.slice(0, 15)) lines.push(`- ${f.detail} — ${f.where}${f.on.size > 1 ? ` and ${f.on.size - 1} more scenes` : ''}`);
    if (list.length > 15) lines.push(`- … ${list.length - 15} more in report.json`);
  }
  lines.push('');
  for (const r of rep.results) {
    lines.push(`## ${r.scene} \`${r.path}\`${r.webgl === false ? ' · no WebGL' : ''}`);
    for (const c of [...new Set(r.console)].slice(0, 8)) lines.push(`- console: ${c}`);
    for (const q of [...new Set(r.failedRequests)].slice(0, 8)) lines.push(`- request: ${q}`);
    for (const s of r.steps) lines.push(`- trace: ${s}`);
    lines.push(`- shots: ${r.shots.map((s) => s.file).join(', ')}`);
    lines.push('');
  }
  return lines.join('\n');
}
module.exports = { markdown };
