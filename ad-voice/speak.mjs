// The ad's voice: one request per take, the whole script in each, so a take keeps one tone.
// Reads GEMINI_API_KEY from the environment and never prints it. Free quota only: few calls, one retry.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('GEMINI_API_KEY is not set'); process.exit(1); }
const jobs = JSON.parse(readFileSync(new URL('./jobs.json', import.meta.url), 'utf8'));
const out = new URL('./out/', import.meta.url); mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
for (const t of jobs.takes) {
  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: t.text || jobs.text, speech_metadata: { style: t.style || jobs.style } }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: t.voice } } }
  });
  let done = false;
  for (let n = 0; n < 2 && !done; n++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${t.model || jobs.model}:generateContent`, {
      method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body
    });
    const j = await r.json().catch(() => ({}));
    const data = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData)?.inlineData;
    if (r.ok && data) {
      writeFileSync(new URL(`${t.id}.wav`, out), Buffer.from(data.data, 'base64'));
      console.log(t.id, 'ok', data.mimeType, j.usageMetadata?.totalTokenCount ?? ''); done = true;
    } else {
      console.log(t.id, r.status, j.error?.status || j.candidates?.[0]?.finishReason || 'no audio', String(j.error?.message || '').replaceAll(key, '***').slice(0, 300));
      if (r.status !== 429 && r.status < 500) break;
      if (!n) await wait(65000);
    }
  }
  if (!done) bad++;
}
process.exit(bad === jobs.takes.length ? 1 : 0);
