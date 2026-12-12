// The one drawing engine for every illustration (Instagram slides, צפי, month pages,
// holiday pages). It is a chain of free providers, tried in order until one draws:
//
//   cloudflare  FLUX.2 [klein] on Cloudflare Workers AI: the primary. Fast and sharp;
//               its free allowance (10,000 "neurons" a day) pays for about 40 slides.
//               Past the allowance it answers 4006 and costs nothing; once it does, the
//               chain skips it for the rest of the run.
//   space       the same FLUX.2 [klein] model on its maker's public Hugging Face Space
//               (black-forest-labs), called anonymously through its Gradio API: a free
//               GPU queue with a small daily quota per caller (tools/social/art-space.py).
//   cpu         the same FLUX.2 [klein] 4B again, run on the GitHub Actions machine
//               itself by stable-diffusion.cpp (tools/social/art-cpu.sh). Slow (minutes
//               a picture) but it has no quota at all: the repository is public, so the
//               minutes are free. The last resort that always draws.
//
// One model family everywhere, each taking the same prompt, seed and reference
// pictures, so צפי stays the same character whichever provider drew him.
// ART_PROVIDERS="space,cpu" (comma list) changes the order or drops one for a run.
//
// Nothing here can cost money: Cloudflare is on Workers Free (past the allowance it
// refuses), the Space and the runner are free. Secrets: CF_ACCOUNT_ID and CF_AI_TOKEN
// (Workers AI token) for Cloudflare; the others need none.
//
// Every picture is kept by a hash of its request (model, prompt, size, seed, references),
// so a run that redraws text never pays for art again; <hash>.json next to it records
// which provider drew it. ART_UPGRADE=1 redraws kept pictures that a fallback drew, once
// the provider first in the chain is back.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const MODELS = {
  klein4: '@cf/black-forest-labs/flux-2-klein-4b',
  klein9: '@cf/black-forest-labs/flux-2-klein-9b',
};

const keyOf = (spec, refBufs) => crypto.createHash('sha1')
  .update(JSON.stringify([spec.model, spec.prompt, spec.width, spec.height, spec.seed]))
  .update(Buffer.concat(refBufs.map((b) => crypto.createHash('sha1').update(b).digest())))
  .digest('hex').slice(0, 16);

// An error that means "this provider can't draw today" (allowance, quota, down): the chain
// moves on and stops asking it for this run.
class Unavailable extends Error {}
const down = new Map(); // provider -> reason, for this run

const extOf = (img) => (img[0] === 0x89 ? 'png' : img[0] === 0xff ? 'jpg' : 'webp');

// ---- cloudflare ---------------------------------------------------------------------
async function cloudflare(s, refBufs) {
  const account = process.env.CF_ACCOUNT_ID, token = process.env.CF_AI_TOKEN;
  if (!account || !token) throw new Unavailable('no CF_ACCOUNT_ID / CF_AI_TOKEN');
  const model = MODELS[s.model];
  const form = new FormData();
  form.append('prompt', s.prompt);
  form.append('width', String(s.width));
  form.append('height', String(s.height));
  form.append('seed', String(s.seed));
  refBufs.forEach((b, i) => form.append(`input_image_${i}`, new Blob([b], { type: 'image/png' }), `ref${i}.png`));

  let res, body;
  for (let attempt = 1; attempt <= 3; attempt++) {
    // a picture the service's safety check flags is drawn again with the next seed
    if (attempt > 1 && /flagged/i.test(body?.toString('utf8') || '')) form.set('seed', String(s.seed + attempt - 1));
    res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form,
    });
    body = Buffer.from(await res.arrayBuffer());
    const txt = body.toString('utf8');
    if (/4006|daily free allocation|neuron/i.test(txt)) break; // the allowance: retrying won't help
    if (res.ok || (res.status !== 429 && res.status < 500 && !/flagged/i.test(txt))) break;
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
  const type = res.headers.get('content-type') || '';
  if (res.ok && type.startsWith('image/')) return { img: body, engine: model };
  if (res.ok) {
    const b64 = JSON.parse(body.toString('utf8'))?.result?.image;
    if (b64) return { img: Buffer.from(b64, 'base64'), engine: model };
  }
  const msg = body.toString('utf8').slice(0, 300);
  if (/4006|daily free allocation|neuron|quota/i.test(msg)) throw new Unavailable(`daily allowance used (${res.status})`);
  if (res.status === 429 || res.status >= 500) throw new Unavailable(`busy (${res.status})`);
  throw new Error(`Workers AI ${res.status}: ${msg}`);
}

// ---- space / cpu: helpers that write the picture to a file ---------------------------
function viaFile(cmd, args, s, refFiles, label, { timeout }) {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'art-'));
  const out = path.join(tmp, 'out.png');
  const promptFile = path.join(tmp, 'prompt.txt');
  fs.writeFileSync(promptFile, s.prompt);
  const env = {
    ...process.env, ART_PROMPT_FILE: promptFile, ART_OUT: out, ART_W: String(s.width), ART_H: String(s.height),
    ART_SEED: String(s.seed), ART_MODEL: s.model, ART_REFS: refFiles.join('\n'),
  };
  let log = '';
  try {
    log = execFileSync(cmd, args, { env, timeout, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
  } catch (e) {
    const said = `${e.stdout || ''}${e.stderr || ''}`.trim().split('\n').slice(-3).join(' | ').slice(0, 300);
    // exit 75 (EX_TEMPFAIL) = the provider is out of quota / down today
    if (e.status === 75 || e.signal) throw new Unavailable(said || `${label} unavailable`);
    throw new Error(`${label}: ${said || e.message}`);
  } finally {
    if (!fs.existsSync(out)) fs.rmSync(tmp, { recursive: true, force: true });
  }
  const img = fs.readFileSync(out);
  fs.rmSync(tmp, { recursive: true, force: true });
  const engine = (log.match(/^engine: (.+)$/m) || [])[1] || label;
  return { img, engine };
}

const PROVIDERS = {
  cloudflare,
  space: (s, refBufs, refFiles) => viaFile('python3', [path.join(__dirname, 'art-space.py')], s, refFiles, 'space', { timeout: 10 * 60e3 }),
  cpu: (s, refBufs, refFiles) => viaFile('bash', [path.join(__dirname, 'art-cpu.sh')], s, refFiles, 'cpu', { timeout: 40 * 60e3 }),
};
const ORDER = () => (process.env.ART_PROVIDERS || 'cloudflare,space,cpu').split(',').map((x) => x.trim()).filter(Boolean);

// spec: { prompt, model: 'klein4'|'klein9', width, height, seed, refs: [file paths ≤ 512px] }
// returns { file, cached, provider }
async function draw(spec, { dir, providers } = {}) {
  const s = { model: 'klein4', width: 1088, height: 1360, seed: 7, refs: [], ...spec };
  if (!MODELS[s.model]) throw new Error(`unknown model "${s.model}"`);
  const refBufs = s.refs.map((f) => fs.readFileSync(f));
  const key = keyOf(s, refBufs);
  fs.mkdirSync(dir, { recursive: true });
  const order = providers || ORDER();
  const hit = ['jpg', 'png', 'webp'].map((e) => path.join(dir, `${key}.${e}`)).find((f) => fs.existsSync(f));
  if (hit) {
    let by = 'cloudflare';
    try { by = JSON.parse(fs.readFileSync(path.join(dir, `${key}.json`), 'utf8')).provider || by; } catch { /* older pictures: cloudflare */ }
    // A picture the CPU last resort drew is smaller and plainer, so each later run tries
    // the better providers again and keeps the CPU one only if they still can't draw.
    // ART_UPGRADE=1 does the same for anything the first provider didn't draw.
    const better = order.slice(0, Math.max(0, order.indexOf(by))).filter((n) => n !== 'cpu' && !down.has(n));
    const upgrade = better.length && (by === 'cpu' || (process.env.ART_UPGRADE === '1' && by !== order[0]));
    if (!upgrade) return { file: hit, cached: true, provider: by };
    try {
      return await drawWith(s, refBufs, key, dir, better);
    } catch {
      return { file: hit, cached: true, provider: by };
    }
  }
  return drawWith(s, refBufs, key, dir, order);
}

async function drawWith(s, refBufs, key, dir, order) {
  const tried = [];
  for (const name of order) {
    const run = PROVIDERS[name];
    if (!run) throw new Error(`unknown art provider "${name}" (ART_PROVIDERS)`);
    if (down.has(name)) { tried.push(`${name}: ${down.get(name)}`); continue; }
    const t0 = Date.now();
    try {
      const { img, engine } = await run(s, refBufs, s.refs);
      for (const e of ['jpg', 'png', 'webp']) fs.rmSync(path.join(dir, `${key}.${e}`), { force: true });
      const file = path.join(dir, `${key}.${extOf(img)}`);
      fs.writeFileSync(file, img);
      fs.writeFileSync(path.join(dir, `${key}.json`), JSON.stringify({
        provider: name, engine, model: MODELS[s.model], prompt: s.prompt, width: s.width, height: s.height, seed: s.seed,
        refs: s.refs.map((f) => path.basename(f)), drawn: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000),
      }, null, 2));
      console.log(`art ${key}: drawn by ${name} (${engine}) in ${Math.round((Date.now() - t0) / 1000)}s`);
      return { file, cached: false, provider: name };
    } catch (e) {
      if (!(e instanceof Unavailable)) console.error(`art ${key}: ${name} failed: ${e.message}`);
      else console.log(`art ${key}: ${name} can't draw now (${e.message}), trying the next one`);
      down.set(name, e.message.slice(0, 160));
      tried.push(`${name}: ${e.message.slice(0, 160)}`);
    }
  }
  console.error(`art ${key}: no provider drew it:\n  ${tried.join('\n  ')}`);
  throw new Error('אף שירות ציור לא הצליח לצייר עכשיו (Cloudflare, Hugging Face והמחשב של GitHub). כדאי לנסות שוב מאוחר יותר.');
}

// forget which providers refused in this run (art-compare.js tests each one afresh)
const resetDown = () => down.clear();

module.exports = { draw, MODELS, PROVIDERS, resetDown };
