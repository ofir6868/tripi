// Draws the hero picture of each Israeli-holiday page (lib/seo-holidays.js) with the free
// drawing chain in tools/social/ai-art.js (Cloudflare, then free fallbacks): the holiday's own look (a seder table, a lit
// hanukkiah, a sukkah) set in a European place the page recommends. No text in the picture:
// the page sets its Hebrew title in HTML on top.
//
// Runs in GitHub Actions (.github/workflows/holiday-art.yml), where the Cloudflare secrets
// live. The pictures come back as the run's artifact; a person looks at them, and the
// chosen ones are compressed into public/img/holidays/ by hand.
//   node tools/holidays/draw-art.js --out <dir> [slug ...] [--seeds 7,11]
const path = require('path');
const { draw } = require('../social/ai-art');

const STYLE = 'Photorealistic travel photograph, natural light, shallow depth of field, rich warm colors, wide landscape composition with calm empty space in the upper third, no people facing the camera, no text, no letters, no signs, no watermark.';

const ART = {
  pesach: 'A Passover seder table set outdoors on a rooftop terrace in Rome at golden hour: a round seder plate, a stack of matzah under an embroidered cloth, glasses of red wine, spring flowers in a small vase; behind it the domes and terracotta rooftops of Rome and the dome of Saint Peter in soft spring evening light.',
  'long-weekends': 'A Shavuot breakfast on a balcony in Athens in late spring: a cheesecake, white cheeses, fresh figs and cherries, a bundle of golden wheat stalks and white flowers on a wooden table; behind it the Acropolis and the Parthenon on the hill under a clear blue sky.',
  summer: 'Summer holiday by an alpine lake in the Dolomites: a wooden pier, two children\'s inflatable rings and a picnic basket on the pier, turquoise clear water, green meadows and dramatic jagged mountain peaks under a bright blue summer sky.',
  tishrei: 'A small decorated sukkah on a seaside terrace in Crete at sunset: a roof of green palm branches, colorful paper chains and hanging pomegranates and lemons inside, a table with a lulav and an etrog in a silver box; behind it the calm Mediterranean sea and white Greek houses glowing in warm sunset light.',
  hanukkah: 'A brass Hanukkah hanukkiah with exactly nine candles: eight candles standing in one straight horizontal row at the same height, plus one taller shamash candle raised above the row in the center, all nine candles lit with small flames, standing on a windowsill at night (not a seven-branch menorah); outside the window a snowy European old town, Prague rooftops and church spires covered in snow, falling snowflakes, warm glowing windows, deep blue evening sky.',
  // The page hero is a full-width band (about 4:1 on a desktop, nearly square on a phone,
  // with the floating header over its top), so the hanukkiah is drawn small and low in a
  // wide frame: centered, it fits the phone crop, and the sky above sits under the header.
  'hanukkah-wide': 'A wide panoramic night view through a large window: a small brass Hanukkah hanukkiah stands in the center of the frame on the windowsill, in the lower half of the picture. It holds exactly nine lit candles: a taller shamash candle in the middle, raised above the others, with exactly four candles to its left and exactly four candles to its right, the eight side candles in one straight horizontal row at the same height (not a seven-branch menorah). The upper half of the picture is open deep blue evening sky with falling snowflakes above a snowy European old town, Prague rooftops and church spires covered in snow, warm glowing windows.',
};
// Sizes other than the usual 1344x768.
const SIZE = { 'hanukkah-wide': [2048, 768] };

async function main() {
  const args = process.argv.slice(2);
  const out = args[args.indexOf('--out') + 1];
  if (!out || args.indexOf('--out') < 0) throw new Error('usage: draw-art.js --out <dir> [slug ...] [--seeds 7,11]');
  const si = args.indexOf('--seeds');
  const seeds = si >= 0 ? args[si + 1].split(',').map(Number) : [7];
  const oi = args.indexOf('--out');
  const skip = new Set([oi, oi + 1, ...(si >= 0 ? [si, si + 1] : [])]);
  const picked = args.filter((a, i) => !skip.has(i));
  const slugs = picked.length ? picked : Object.keys(ART);
  for (const slug of slugs) {
    if (!ART[slug]) throw new Error(`no picture prompt for "${slug}"`);
    for (const seed of seeds) {
      const [width, height] = SIZE[slug] || [1344, 768];
      const { file, cached } = await draw({ prompt: `${ART[slug]} ${STYLE}`, width, height, seed }, { dir: path.join(out, 'cache') });
      const named = path.join(out, `${slug}-s${seed}${path.extname(file)}`);
      require('fs').copyFileSync(file, named);
      console.log(`${slug} seed ${seed}: ${path.basename(named)}${cached ? ' (kept)' : ''}`);
    }
  }
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { ART };
