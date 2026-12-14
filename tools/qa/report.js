// report.md: what a reviewer reads first — per scene, the findings grouped by rule, the
// console errors, the steps that couldn't be done, and the picture files to open.
function markdown(rep) {
  const lines = [];
  lines.push(`# QA walk · ${rep.startedAt.slice(0, 16).replace('T', ' ')} UTC`);
  lines.push('');
  lines.push(`site ${rep.base} · engine ${rep.engine} · owner trip ${rep.ownerTrip || '—'} (deleted after)`);
  lines.push('');
  const all = rep.results.flatMap((r) => r.findings);
  const byKind = {};
  for (const f of all) byKind[f.kind] = (byKind[f.kind] || 0) + 1;
  lines.push(`**${all.length} findings**: ${Object.entries(byKind).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
  lines.push('');
  for (const r of rep.results) {
    lines.push(`## ${r.scene} \`${r.path}\`${r.error ? ` ✗ ${r.error}` : ''}${r.webgl === false ? ' · no WebGL' : ''}`);
    const uniq = [...new Map(r.findings.map((f) => [f.kind + f.detail, f])).values()];
    for (const f of uniq.slice(0, 25)) lines.push(`- ${f.rule} ${f.kind} (${f.where}): ${f.detail}`);
    if (uniq.length > 25) lines.push(`- … ${uniq.length - 25} more in report.json`);
    for (const c of [...new Set(r.console)].slice(0, 8)) lines.push(`- console: ${c}`);
    for (const q of [...new Set(r.failedRequests)].slice(0, 8)) lines.push(`- request: ${q}`);
    for (const s of r.steps) lines.push(`- step not done: ${s}`);
    lines.push(`- shots: ${r.shots.map((s) => s.file).join(', ')}`);
    lines.push('');
  }
  return lines.join('\n');
}
module.exports = { markdown };
