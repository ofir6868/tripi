const fs = require('fs'); const { draw } = require('../ai-art'); const S = JSON.parse(fs.readFileSync(__dirname + '/specs.json'));
(async () => { fs.mkdirSync('/tmp/art', { recursive: true });
  for (const s of S) for (const seed of s.seeds || [s.seed, s.seed + 1]) for (const [tag, providers, model] of [['cf9', ['cloudflare'], 'klein9'], ['sp', ['space'], 'klein9']]) {
    try { const r = await draw({ prompt: s.prompt, width: s.width, height: s.height, seed, model, refs: (s.refs || ['ref.png']).map((f) => `${__dirname}/${f}`) }, { dir: '/tmp/art-cache', providers }); fs.copyFileSync(r.file, `/tmp/art/${s.name}-${tag}-${seed}.${r.file.split('.').pop()}`); } catch (e) { console.log(s.name, tag, e.message.slice(0, 200)); }
  } })();
