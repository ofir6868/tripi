#!/usr/bin/env node
// The page components (web/src) → the scripts the pages load (public/js/ui).
//
// The front end moves to components one piece at a time, and the rule for every piece is
// that nobody can tell (tools/visual: every screen of main and of the branch, pixel by
// pixel). The components are written as React — JSX, function components, hooks — and
// compiled against Preact, which is the same API in a twentieth of the bytes: React and
// ReactDOM are ~60 kB gzipped, Preact with hooks ~5 kB, and these pages are opened on
// phones on mobile data first. `react` and `react-dom` are aliased to preact/compat, so
// a component or library written for React drops in as is.
//
// The output is committed. The site has no build step on purpose (PLAYBOOK §2): Vercel
// serves public/ as it is in git, and a deploy can't fail on a bundler. The price is
// that a change in web/src must be built before it is committed — `npm run check` here
// (and tools/check.js, when web/node_modules is installed) fails when public/js/ui is
// not what web/src builds to.
//
// One entry per page, each a plain classic script (IIFE) that hangs one global the
// page's existing scripts call — PlanUI on /plan, TripUI on the trip page — and is
// loaded with defer right before them.
const path = require('path');
const fs = require('fs');
const esbuild = require('esbuild');

const ENTRIES = {
  plan: 'src/plan/index.jsx',
  trip: 'src/trip/index.jsx',
};
const OUT = path.join(__dirname, '..', 'public', 'js', 'ui');
const CHECK = process.argv.includes('--check');

const BANNER = '// Built from web/src by web/build.js — edit the source there, then `npm run build` in web/.';

async function build(name, entry) {
  const r = await esbuild.build({
    entryPoints: [path.join(__dirname, entry)],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2019', 'safari13'],
    jsx: 'automatic',
    jsxImportSource: 'preact',
    alias: { react: 'preact/compat', 'react-dom': 'preact/compat', 'react/jsx-runtime': 'preact/jsx-runtime' },
    legalComments: 'none',
    charset: 'utf8',
    banner: { js: BANNER },
    write: false,
    logLevel: 'silent',
  });
  return { name, code: r.outputFiles[0].text };
}

(async () => {
  const built = await Promise.all(Object.entries(ENTRIES).map(([n, e]) => build(n, e)));
  let stale = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const { name, code } of built) {
    const file = path.join(OUT, `${name}.js`);
    const gz = require('zlib').gzipSync(code).length;
    if (CHECK) {
      const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (have !== code) { stale++; console.log(`✗ public/js/ui/${name}.js is not what web/src builds to — run npm run build in web/`); }
      else console.log(`✓ public/js/ui/${name}.js up to date (${(gz / 1024).toFixed(1)} kB gzipped)`);
    } else {
      fs.writeFileSync(file, code);
      console.log(`public/js/ui/${name}.js  ${(code.length / 1024).toFixed(1)} kB, ${(gz / 1024).toFixed(1)} kB gzipped`);
    }
  }
  process.exit(stale ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
