// Illustrations for the Instagram posts, drawn by a FLUX.2 model on Cloudflare Workers AI.
//
// Why this service: its free allowance (10,000 "neurons" a day, reset at 00:00 UTC) pays
// for about 40 slides a day with FLUX.2 [klein] 4B at 1088x1360, and the model takes up
// to four reference pictures, which is how the mascot looks the same in every post.
// Nothing here can cost money on a Workers Free account: past the allowance the API
// answers with an error, and the run stops with a plain message.
//
// Needs two repository secrets: CF_ACCOUNT_ID and CF_AI_TOKEN (an API token with the
// "Workers AI" permission). Every picture is kept by a hash of its request (model,
// prompt, size, seed, references), so a run that redraws text never pays for art again.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MODELS = {
  klein4: '@cf/black-forest-labs/flux-2-klein-4b',
  klein9: '@cf/black-forest-labs/flux-2-klein-9b',
};

const keyOf = (spec, refBufs) => crypto.createHash('sha1')
  .update(JSON.stringify([spec.model, spec.prompt, spec.width, spec.height, spec.seed]))
  .update(Buffer.concat(refBufs.map((b) => crypto.createHash('sha1').update(b).digest())))
  .digest('hex').slice(0, 16);

// spec: { prompt, model: 'klein4'|'klein9', width, height, seed, refs: [file paths ≤ 512px] }
async function draw(spec, { dir }) {
  const s = { model: 'klein4', width: 1088, height: 1360, seed: 7, refs: [], ...spec };
  const refBufs = s.refs.map((f) => fs.readFileSync(f));
  const key = keyOf(s, refBufs);
  fs.mkdirSync(dir, { recursive: true });
  const hit = ['jpg', 'png', 'webp'].map((e) => path.join(dir, `${key}.${e}`)).find((f) => fs.existsSync(f));
  if (hit) return { file: hit, cached: true };

  const account = process.env.CF_ACCOUNT_ID, token = process.env.CF_AI_TOKEN;
  if (!account || !token) throw new Error('חסר חיבור ל-Cloudflare: צריך להוסיף לריפו את הסודות CF_ACCOUNT_ID ו-CF_AI_TOKEN');
  const model = MODELS[s.model];
  if (!model) throw new Error(`unknown model "${s.model}"`);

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
    if (res.ok || (res.status !== 429 && res.status < 500 && !/flagged/i.test(body.toString('utf8')))) break;
    await new Promise((r) => setTimeout(r, 4000 * attempt));
  }
  const type = res.headers.get('content-type') || '';
  let img = null;
  if (res.ok && type.startsWith('image/')) img = body;
  else if (res.ok) {
    const j = JSON.parse(body.toString('utf8'));
    const b64 = j?.result?.image || j?.image;
    if (b64) img = Buffer.from(b64, 'base64');
  }
  if (!img) {
    const msg = body.toString('utf8').slice(0, 400);
    // keep the service's own words in the log: a daily-allowance stop and a short busy spell look alike
    console.error(`Workers AI ${res.status}: ${msg}`);
    if (/daily|neuron|quota/i.test(msg)) throw new Error('נגמרה המכסה היומית החינמית של Cloudflare. היא אמורה להתחדש ב-02:00 בלילה, ולפעמים מתעכבת כמה שעות.');
    if (res.status === 429 || /limit/i.test(msg)) throw new Error('Cloudflare עמוס כרגע (הגבלת קצב). כדאי לנסות שוב בעוד כמה דקות.');
    throw new Error(`Workers AI ${res.status}: ${msg}`);
  }
  const ext = img[0] === 0x89 ? 'png' : img[0] === 0xff ? 'jpg' : 'webp';
  const file = path.join(dir, `${key}.${ext}`);
  fs.writeFileSync(file, img);
  fs.writeFileSync(path.join(dir, `${key}.json`), JSON.stringify({ model, prompt: s.prompt, width: s.width, height: s.height, seed: s.seed, refs: s.refs.map((f) => path.basename(f)) }, null, 2));
  return { file, cached: false };
}

module.exports = { draw, MODELS };
