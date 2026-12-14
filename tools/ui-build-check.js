// public/js/ui is built from web/src and committed (web/build.js). A component edited in
// web/src and committed without a build ships the OLD component — silently, since the
// page still works. This fails when the two disagree. It needs the build's own tools
// (`npm ci` in web/ once); on a machine without them it says so and passes, because the
// syntax pass above still covers the committed files.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const WEB = path.join(__dirname, '..', 'web');
if (!fs.existsSync(path.join(WEB, 'node_modules', 'esbuild'))) {
  console.log('ui build: skipped (run `npm ci` in web/ to check that public/js/ui matches web/src)');
  process.exit(0);
}
const r = spawnSync(process.execPath, ['build.js', '--check'], { cwd: WEB, encoding: 'utf8' });
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
console.log(r.status === 0 ? 'ui build: public/js/ui matches web/src' : 'ui build: public/js/ui is stale');
process.exit(r.status === 0 ? 0 : 1);
