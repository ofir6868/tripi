#!/usr/bin/env node
// The planning chat (צפי), tried the way a traveller tries it — on the live site.
//
// tools/ai-eval/run.js measures the builder's structure; this one measures the chat's
// usefulness. Each scenario is a person who doesn't know what צפי can do: a guest
// opens a trip from the wizard (optionally built, like the wizard's autobuild), then
// sends the messages real people send — vague, precise, edits, flights, hotels, visas,
// slang, typos, off-topic. Every answer is recorded whole, with the tools it ran, the
// changes it carried and what became of them, so a person can judge it. The automatic
// flags only point at the obvious failures (a tool that failed, "not available", an
// edit asked for and nothing written, a change written that nobody asked for).
//
//   node tools/ai-eval/chat-live.js [--base https://tripmaker.co.il] [--out dir] [--keep] [id …]
//
// Every request is marked as ours (lib/test-traffic.js), so it spends no Google quota: places
// are checked on the free road, and a build can take a few seconds longer than a traveller's.
// Costs real model calls (one strong-model turn per message, one build per built
// scenario) and creates guest rows. Test trips are titled "בדיקה" and deleted at the end
// unless --keep. Runs where the live site is reachable (a GitHub Actions runner:
// .github/workflows/chat-eval.yml).
const fs = require('fs');
const path = require('path');
const SCENARIOS = require('./chat-cases');

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : d; };
const BASE = opt('--base', 'https://tripmaker.co.il').replace(/\/$/, '');
const OUT = opt('--out', path.join(process.cwd(), 'chat-eval-out'));
const KEEP = args.includes('--keep');
const only = args.filter((a, i) => !a.startsWith('--') && !['--base', '--out'].includes(args[i - 1]));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(pathname, { method = 'GET', body, token, timeoutMs = 150000 } = {}) {
  const t0 = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(BASE + pathname, {
        method,
        headers: { 'content-type': 'application/json', 'x-tripmaker-test': '1', ...(token ? { authorization: 'Bearer ' + token } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await r.text();
      let json = null;
      try { json = JSON.parse(text); } catch { /* not json */ }
      if (r.status === 429 && json && /יותר מדי/.test(json.error || '') && attempt < 2) { await sleep(20000); continue; }
      return { status: r.status, json, text: json ? null : text.slice(0, 300), ms: Date.now() - t0 };
    } catch (err) {
      if (attempt < 1 && /fetch failed|ECONNRESET/.test(err.message)) { await sleep(3000); continue; }
      return { status: 0, json: null, text: String(err.message), ms: Date.now() - t0 };
    }
  }
  return { status: 0, json: null, text: 'gave up', ms: Date.now() - t0 };
}

const NOT_AVAILABLE = /(לא זמין|לא הצלחתי|אין לי גישה|לא יכול לחפש|אינני יכול|לא מסוגל|נסו שוב)/;
const ASKED_CHANGE = /^(תוסיף|תוסיפי|תזיז|תוריד|תמחק|תחליף|תשנה|תקצר|תאריך|תעביר|תכניס|תשים|תבנה|תסדר|תקבע|תעדכן|הוסף|שנה|תתאים)/;

function flagsFor(turn, r) {
  const f = [];
  const msg = r.json && r.json.message;
  if (r.status !== 200 || !msg) { f.push(`http ${r.status}: ${(r.json && r.json.error) || r.text || ''}`); return f; }
  const p = msg.payload || {};
  const tools = p.tools || [];
  const failed = tools.filter((t) => t.status === 'failed');
  if (failed.length) f.push(`tool failed: ${failed.map((t) => t.tool).join(',')}`);
  if (NOT_AVAILABLE.test(msg.text || '')) f.push('says unavailable');
  // a build that starts counts as the change carried (the route answers build: 'once')
  const changes = (p.changes || []).length + (p.build ? 1 : 0);
  const wants = turn.change === true || (turn.change !== false && ASKED_CHANGE.test(turn.say.trim()));
  // "already on day 3" is an honest answer to an add, not a change it dropped
  const already = /כבר (מופיע|נמצא|יש|במסלול|קיים)/.test(msg.text || '');
  if (wants && !changes) f.push(already ? 'already there (no change needed)' : 'asked a change, none carried');
  // a proposal card has its own אישור: a yes chip beside it is the same button twice
  if (p.decision === 'pending' && (p.suggestions || []).some((c) => /^(מאשר|כן|סבבה|אישור)/.test(c))) f.push('yes chip beside a proposal card');
  if (turn.change === false && changes) f.push(`changed unasked (${changes})`);
  if (p.decision === 'rejected') f.push(`change rejected${p.skipped ? ': ' + p.skipped.map((s) => s.reason).join('; ') : ''}`);
  if ((msg.text || '').split(/\s+/).length > 130) f.push('long answer');
  return f;
}

function summarizeMsg(m) {
  if (!m) return null;
  const p = m.payload || {};
  return {
    text: m.text,
    tools: (p.tools || []).map((t) => `${t.label}${t.detail ? ' · ' + t.detail : ''}${t.status === 'failed' ? ' ✗' : ''}`),
    changes: (p.changes || []).map((c) => c.title),
    decision: p.decision || null,
    skipped: p.skipped || null,
    cards: (p.cards || []).map((c) => c.title || c.name).filter(Boolean),
    suggestions: p.suggestions || [],
    extra: Object.keys(p).filter((k) => p[k] != null && p[k] !== false && !['tools', 'changes', 'decision', 'skipped', 'cards', 'suggestions', 'ops', 'actions', 'undo', 'undoActions', 'applied'].includes(k)),
  };
}

// day → the stops' titles, short, to read what a rebuild put where
const summarizeDays = (items) => {
  const by = new Map();
  for (const it of items) { if (!by.has(it.day_number)) by.set(it.day_number, []); by.get(it.day_number).push(`${it.title}${it.area ? ' (' + it.area + ')' : ''}${it.lat != null ? ` 📍${(+it.lat).toFixed(4)},${(+it.lon).toFixed(4)}` : ' (no pin)'}`); }
  return [...by.keys()].sort((x, y) => x - y).map((d) => `${d}: ${by.get(d).slice(0, 4).join(' · ')}`);
};

async function runScenario(sc) {
  const log = { id: sc.id, title: sc.title, why: sc.why, turns: [], setup: {} };
  const g = await api('/api/auth/guest', { method: 'POST', body: {} });
  if (!g.json || !g.json.token) { log.setup.error = `guest: ${g.status} ${(g.json && g.json.error) || g.text}`; return log; }
  const token = g.json.token;
  const t = await api('/api/trips', {
    method: 'POST', token,
    body: {
      title: 'בדיקה — ' + sc.title, destinations: sc.dests, start_date: sc.start || null, end_date: sc.end || null,
      days: sc.days, emoji: '🧭', items: [], description: null, draft: true,
      plan_state: { interests: sc.interests || [], notes: sc.notes || '', mode: 'manual', autobuild: !!sc.build },
    },
  });
  if (!t.json || !t.json.share_code) { log.setup.error = `trip: ${t.status} ${(t.json && t.json.error) || t.text}`; return log; }
  const code = t.json.share_code;
  const tripId = t.json.id;
  log.setup.code = code;
  const open = await api(`/api/trips/code/${code}/plan`, { token });
  log.setup.opening = open.json ? (open.json.messages || []).map((m) => m.text) : `${open.status} ${open.text}`;
  if (sc.build) {
    const b = await api(`/api/trips/code/${code}/plan/build`, { method: 'POST', token, body: { auto: true }, timeoutMs: 330000 });
    log.setup.build = b.json && b.json.items
      ? { ms: b.ms, stops: b.json.items.length, ...(sc.pins ? { days: summarizeDays(b.json.items) } : {}), plan: (b.json.plan || []).map((p) => `${p.area} ${p.from}-${p.to}`), chips: (b.json.message && b.json.message.payload && b.json.message.payload.suggestions) || [] }
      : { ms: b.ms, error: `${b.status} ${(b.json && b.json.error) || b.text}` };
  }
  for (const turn of sc.turns) {
    const route = turn.recs ? `/api/trips/code/${code}/recs` : `/api/trips/code/${code}/plan`;
    const body = turn.recs
      ? { message: turn.say, history: log.turns.filter((x) => x.recs).flatMap((x) => [{ role: 'user', text: x.say }, { role: 'ai', text: (x.reply && x.reply.text) || '' }]) }
      : { message: turn.say, turn_id: 'eval' + Math.random().toString(36).slice(2, 12) };
    const r = await api(route, { method: 'POST', token, body, timeoutMs: 150000 });
    let reply;
    let flags;
    if (turn.recs) {
      const j = r.json || {};
      reply = r.status === 200 ? { text: j.text || j.answer || JSON.stringify(j).slice(0, 600), tools: (j.tools || []).map((x) => `${x.label}${x.status === 'failed' ? ' ✗' : ''}`), changes: (j.changes || j.ops || []).length, raw: Object.keys(j) } : null;
      flags = r.status !== 200 ? [`http ${r.status}: ${(j && j.error) || r.text}`] : [];
      if (reply && NOT_AVAILABLE.test(reply.text || '')) flags.push('says unavailable');
      if (reply && reply.tools.some((x) => x.endsWith('✗'))) flags.push('tool failed');
    } else {
      reply = summarizeMsg(r.json && r.json.message);
      flags = flagsFor(turn, r);
      if (r.json && r.json.state) log.stage = r.json.state.stage;
      if (r.json && Array.isArray(r.json.items)) log.stops = r.json.items.length;
      // a change that was made at once, with no card: where its stops stand on the map
      if (turn.pins && r.json && Array.isArray(r.json.items) && reply) reply.text += `  \n🗺 ${summarizeDays(r.json.items).join(' | ')}`;
    }
    // `approve: true` presses the card's אישור like a person would, and records what it did
    let approved = null;
    if (turn.approve && r.json && r.json.message && r.json.message.payload && r.json.message.payload.decision === 'pending') {
      const before = log.stops;
      const d = await api(`/api/trips/code/${code}/plan/decide`, { method: 'POST', token, body: { message_id: r.json.message.id, decision: 'accept' }, timeoutMs: 200000 });
      const mp = (d.json && d.json.message && d.json.message.payload) || {};
      approved = { status: d.status, ms: d.ms, decision: mp.decision || null, applied: mp.applied || null, skipped: mp.skipped || null,
        areas: d.json && d.json.state ? (d.json.state.areas || []).map((a) => `${a.area} ${a.from}-${a.to}`) : null,
        stops: d.json && Array.isArray(d.json.items) ? `${before} → ${d.json.items.length}` : null,
        days: d.json && Array.isArray(d.json.items) ? summarizeDays(d.json.items) : null,
        follow: d.json && d.json.follow ? d.json.follow.text : null };
      if (Array.isArray(d.json && d.json.items)) log.stops = d.json.items.length;
      if (mp.decision !== 'applied') flags.push('approval not applied: ' + (mp.decision || d.status));
    } else if (turn.approve) flags.push('no card to approve');
    log.turns.push({ say: turn.say, recs: !!turn.recs, good: turn.good, ms: r.ms, reply, flags, approved });
    process.stdout.write(`  ${sc.id}: ${turn.say.slice(0, 40)} → ${flags.length ? '⚠ ' + flags.join(' | ') : 'ok'} (${Math.round(r.ms / 1000)}s)\n`);
  }
  if (!KEEP) {
    const d = await api(`/api/trips/${tripId}`, { method: 'DELETE', token });
    log.setup.deleted = d.status === 200;
  }
  return log;
}

function markdown(logs) {
  const out = [`# צפי — בדיקה חיה (${new Date().toISOString().slice(0, 16)}Z, ${BASE})`, ''];
  let n = 0; let flagged = 0;
  for (const l of logs) {
    out.push(`## ${l.id} — ${l.title}`, '', `_${l.why || ''}_`, '');
    if (l.setup.error) { out.push(`**setup failed:** ${l.setup.error}`, ''); continue; }
    if (l.setup.build) out.push(`build: ${JSON.stringify(l.setup.build)}`, '');
    for (const t of l.turns) {
      n++; if (t.flags.length) flagged++;
      out.push(`**👤 ${t.say}**${t.recs ? ' _(המלצות)_' : ''}  `);
      if (t.good) out.push(`_תשובה טובה:_ ${t.good}  `);
      const r = t.reply || {};
      if (r.tools && r.tools.length) out.push(`🛠 ${r.tools.join(' · ')}  `);
      out.push(`🧭 ${r.text || '(אין תשובה)'}  `);
      if (Array.isArray(r.changes) && r.changes.length) out.push(`✏️ ${r.changes.join(' · ')} → ${r.decision}${r.skipped ? ' ' + JSON.stringify(r.skipped) : ''}  `);
      if (r.cards && r.cards.length) out.push(`🃏 ${r.cards.join(' · ')}  `);
      if (r.suggestions && r.suggestions.length) out.push(`💬 ${r.suggestions.join(' / ')}  `);
      if (r.extra && r.extra.length) out.push(`➕ ${r.extra.join(', ')}  `);
      if (t.approved) {
        const a = t.approved;
        out.push(`👍 אישור: ${a.decision || a.status}${a.applied ? ' ' + JSON.stringify(a.applied) : ''}${a.skipped ? ' ' + JSON.stringify(a.skipped) : ''} · ${Math.round(a.ms / 1000)}s${a.stops ? ' · תחנות ' + a.stops : ''}  `);
        if (a.areas) out.push(`🗺 ${a.areas.join(' · ')}  `);
        if (a.days) out.push(...a.days.map((d) => `· ${d}  `));
        if (a.follow) out.push(`🧭↩ ${a.follow}  `);
      }
      out.push(`${t.flags.length ? '⚠️ ' + t.flags.join(' | ') : '✓ אין דגל אוטומטי'} · ${Math.round(t.ms / 1000)}s`, '');
    }
  }
  out.splice(1, 0, `${n} הודעות, ${flagged} עם דגל אוטומטי.`, '');
  return out.join('\n');
}

(async () => {
  const list = SCENARIOS.filter((s) => !only.length || only.includes(s.id));
  fs.mkdirSync(OUT, { recursive: true });
  const logs = [];
  // three at a time: a turn is a minute at worst, and the guest mint allows ten a quarter-hour
  for (let i = 0; i < list.length; i += 3) {
    const batch = await Promise.all(list.slice(i, i + 3).map((s) => runScenario(s).catch((e) => ({ id: s.id, title: s.title, setup: { error: e.message }, turns: [] }))));
    logs.push(...batch);
    fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(logs, null, 1));
    fs.writeFileSync(path.join(OUT, 'results.md'), markdown(logs));
  }
  console.log(`done: ${logs.length} scenarios → ${OUT}`);
})();
