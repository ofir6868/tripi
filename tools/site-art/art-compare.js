// Draws the same two test pictures (צפי drawing a route, and the January month scene)
// through each provider of the drawing chain (tools/social/ai-art.js), each on its own,
// to compare them side by side and keep the chain in order of quality.
// Runs in GitHub Actions: holiday-art.yml with set = compare.
//   node tools/site-art/art-compare.js --out <dir> [provider ...]
// "space:<Space name>" tests one Hugging Face Space alone; "chain" runs the real order.
const fs = require('fs');
const path = require('path');
const { draw, resetDown } = require('../social/ai-art');
const { TZAFI_POSES, MONTHS } = require('./draw');

const REF = path.join(__dirname, 'tzafi-ref.png');
const TESTS = {
  build: { prompt: TZAFI_POSES.build, width: 768, height: 768, seed: 7, refs: [REF] },
  january: { prompt: MONTHS.january, width: 1344, height: 768, seed: 7, refs: [REF] },
};
const ALL = ['cloudflare', 'space:black-forest-labs/FLUX.2-klein-9B', 'space:black-forest-labs/FLUX.2-klein-4B',
  'space:black-forest-labs/flux-3-image-klein', 'cpu'];

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--out');
  const out = path.join(args[i + 1] || 'compare-out', 'compare');
  const which = args.filter((a, k) => a !== '--out' && k !== i + 1);
  fs.mkdirSync(out, { recursive: true });
  const rows = [];
  for (const p of which.length ? which : ALL) {
    resetDown();
    const [provider, space] = p.split(':');
    if (space) process.env.ART_SPACES = space; else delete process.env.ART_SPACES;
    const tag = p.replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '');
    for (const [name, spec] of Object.entries(TESTS)) {
      const t0 = Date.now();
      try {
        // "chain" = the real order, as every workflow uses it
        const r = await draw(spec, { dir: path.join(out, 'cache', tag), providers: provider === 'chain' ? undefined : [provider] });
        const file = path.join(out, `${name}-${tag}${path.extname(r.file)}`);
        fs.copyFileSync(r.file, file);
        rows.push(`${tag}\t${name}\tok (${r.provider})\t${Math.round((Date.now() - t0) / 1000)}s`);
      } catch (e) {
        rows.push(`${tag}\t${name}\tFAILED\t${e.message.slice(0, 200)}`);
      }
      console.log(rows[rows.length - 1]);
    }
  }
  fs.writeFileSync(path.join(out, 'results.tsv'), rows.join('\n') + '\n');
}
main().catch((e) => { console.error(e.message); process.exit(1); });
