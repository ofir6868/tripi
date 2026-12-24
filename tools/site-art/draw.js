// Pictures of צפי (TripMaker's compass mascot) for the site itself, drawn by the free
// drawing chain in tools/social/ai-art.js (Cloudflare first, then the fallbacks):
//
//   tzafi   — the character alone, on a flat magenta background, for the app's empty,
//             waiting and error screens. tools/site-art/cutout.js keys the magenta out
//             and writes small transparent webp files to public/img/tzafi/.
//   months  — one scene per month for the "לאן לטוס החודש" pages (lib/seo-months.js):
//             צפי small, in a place that is in season that month.
//
// The reference picture (tzafi-ref.png) is the master drawing from the Instagram posts
// (tools/social/ai-posts.js MASCOT), so the character is the same one everywhere.
// Runs in GitHub Actions (.github/workflows/holiday-art.yml, input "set"), where the
// Cloudflare secrets live; a picture already drawn is kept by the hash of its request.
//   node tools/site-art/draw.js --out <dir> --set tzafi|friend|months [name ...] [--seeds 7,11]
const fs = require('fs');
const path = require('path');
const { draw } = require('../social/ai-art');

const REF = path.join(__dirname, 'tzafi-ref.png');
const TZAFI = 'a small cute round compass character: its round body is a polished warm-brass compass case with engraved compass tick marks around a dark navy-teal glass face, '
  + 'big glossy expressive cartoon eyes and a small mouth on the glass face, a bright amber-orange compass needle shaped like an arrow sticking straight up from the top of its head like a cowlick (no ring or loop on top), '
  + 'short stubby brass arms with white cartoon gloves, short brass legs with mint-green sneakers, a tiny mint-green backpack';
const LOOK = '3D animated feature film style, Pixar-like, soft studio lighting, clean, adorable, highly detailed materials, two matching big round open eyes with dark pupils, no text, no letters, no logos, no watermark';

// Alone, for cutting out: a flat key colour that appears nowhere on the character.
const alone = (pose) => `The cute compass character from image 0 (${TZAFI}), exactly the same design and colors, ${pose}. `
  + `Full body, centered, the whole character and its props inside the frame with margin around them, on a perfectly flat solid magenta (#FF00FF) chroma key background, no floor, no shadow, no gradient, nothing else in the image. ${LOOK}`;

const TZAFI_POSES = {
  // greetings (plan page title, the chat in /plan, trip recommendations); the chat avatar is its face cropped
  hello: alone('standing and waving hello with one gloved hand raised high, the other hand on its hip, big warm friendly smile, eyes looking at the viewer'),
  // a trip is ready / shared (public/js/trip.js)
  cheer: alone('jumping happily in the air with both gloved arms raised up in celebration, eyes squeezed into happy arcs, wide open joyful smile, a few small confetti pieces around it'),
  // the AI is working out a trip (public/js/trip-plan.js)
  think: alone('standing and thinking, one gloved hand on its chin, eyes looking up and to the side, a small curious smile, a tiny glowing light bulb floating above its needle'),
  // the AI is building the route (public/js/trip-plan.js, estimate ready)
  map: alone('standing and holding a light blue unfolded paper map open in front of it with both hands, a dotted orange route and two red pins drawn on the map, looking at the viewer with an excited smile'),
  // the build screen (public/js/trip-plan.js showOverlay): it is drawing your route
  build: alone('sitting cross-legged and happily drawing a dotted route with a big orange pencil on a light blue unfolded paper map spread on its lap, focused and cheerful'),
  // no trips yet (public/js/my.js): an open suitcase, ready to be packed
  empty: alone('standing next to an open empty teal suitcase, holding a tiny paper airplane up in one gloved hand, excited hopeful smile'),
  // a trip or page that isn't there: the map upside down
  lost: alone('holding a light blue paper map upside down in both hands and looking at it confused, one eyebrow raised, a small question-mark-free puzzled smile'),
  // something failed: a sheepish shrug
  oops: alone('sheepish apologetic smile, one gloved hand rubbing the back of its head, a small unplugged orange cable dangling from its other hand'),
};

// One wide scene a month (1344x768, the page hero is a wide band cropped from the middle).
const scene = (what) => `The cute compass character from image 0 (${TZAFI}), exactly the same design and colors but in a new pose, ${what}. `
  + 'Wide establishing shot, the character is small (about a fifth of the frame height) and stands in the center of the frame, the place around it is clearly visible, detailed and beautiful. '
  + '3D animated feature film still, stylized Pixar-like render, soft global illumination, cinematic lighting, rich saturated colors, two matching big round open eyes with dark pupils, only one compass character in the whole image, no text, no letters, no signs with writing, no logos, no watermark';

const WHAT = {
  january: 'relaxing in a small hammock between two palm trees on a quiet tropical beach in southern Thailand, wooden longtail boats on turquoise water and tall limestone cliffs behind, bright sunny day',
  february: 'skiing happily down a snowy mountain slope in a pine forest, wearing tiny ski goggles pushed up on its head, a little wooden ski village with snowy roofs in the valley below, blue sky',
  march: 'standing on the wooden deck of a small traditional junk boat in Ha Long Bay, Vietnam, dozens of green limestone islands rising from calm emerald water, soft morning mist',
  april: 'riding a small bicycle along a path between colorful rows of red, yellow and pink tulip fields in the Netherlands, a traditional windmill behind, spring sky with white clouds',
  may: 'standing next to a yellow vintage tram (its roof destination board blank, no lettering) on a steep cobblestone street in Lisbon, purple jacaranda trees in bloom, pastel houses with tiled facades, warm late afternoon light',
  june: 'sitting on the old stone city walls of Dubrovnik, Croatia, looking at terracotta rooftops and the bright blue Adriatic sea, sunny early summer day',
  july: 'hiking on a green alpine meadow full of wildflowers in the Swiss Alps, a turquoise lake and snowy peaks behind, a small wooden chalet, clear summer sky',
  august: 'standing on black volcanic rocks in front of a huge waterfall in Iceland with a rainbow in the mist, wearing a tiny yellow raincoat, green moss everywhere',
  september: 'standing on a whitewashed terrace in Oia, Santorini at sunset, blue domes and white houses on the cliff, the Aegean sea glowing orange and pink',
  october: 'standing on a mountain trail in Nepal with colorful prayer flags fluttering above, the snowy Himalaya peaks shining behind in clear autumn light',
  november: 'walking on a stone path through a Japanese temple garden in Kyoto in autumn, bright red and orange maple trees, a wooden temple and a small pond',
  december: 'standing in a festive Christmas market in Vienna at night, wooden stalls with warm lights, a big lit tree, gentle snowfall, holding a small cup of hot chocolate',
};

const MONTHS = Object.fromEntries(Object.entries(WHAT).map(([k, w]) => [k, scene(w)]));

// צפי's face since 19.12.2026: the compass mascot became a person — an Israeli friend who has
// already done the big trip. A portrait, not a cartoon: it is the avatar where he speaks.
// Drawn from words alone (no reference picture), in an editorial illustration style of our own.
const FRIEND_BASE = 'head-and-shoulders portrait of a friendly Israeli man about 27 years old who has backpacked around the world, '
  + 'a warm genuine relaxed half-smile, kind confident eyes looking straight at the viewer, short dark hair a little messy, light stubble, sun-tanned skin, '
  + 'wearing a faded olive-green crew-neck t-shirt and a thin dark cord necklace with a small brass compass pendant';
const FRIEND_BG = 'centered, the face in the middle of the frame with space around the head, plain solid deep navy (#1F233C) background, no text, no letters, no logo, no watermark';
const FRIEND = {
  flat: `A ${FRIEND_BASE}. Modern flat editorial illustration, soft gouache texture and fine grain, simple clean shapes, warm limited palette, gentle light from the side, ${FRIEND_BG}`,
  paint: `A ${FRIEND_BASE}. Painterly digital portrait, loose confident brush strokes, warm natural skin tones, soft rim light, calm and trustworthy, ${FRIEND_BG}`,
};

// Drafts for the App Store pictures: places edge to edge, and things alone on a key colour
const PHOTO = 'Award-winning travel photograph, photorealistic, shot on a full frame camera, razor sharp, bright and vivid natural colors, clean simple composition with one clear subject and lots of open sky, no people, no text, no letters, no logo, no watermark, no frame';
const KEY = 'isolated in the center, the whole object inside the frame with margin around it, on a perfectly flat solid magenta (#FF00FF) chroma key background, no floor, no shadow, no gradient, nothing else in the image, no text, no letters, no logo';
const TOY = 'Premium 3D render, glossy smooth rounded toy-like shapes, big and chunky, joyful bright saturated candy colors, soft studio light with crisp highlights, extremely clean, high-end app advertising style';
const STORE = {
  lagoon: { w: 1920, h: 832, p: `Wide view of a breathtaking crystal clear turquoise lagoon in southern Thailand, glowing aqua water with the white sandy bottom visible, two tall green limestone cliffs at the far left and far right, open bright blue sky with a few white clouds in the middle, brilliant midday sun. ${PHOTO}` },
  santorini: { w: 896, h: 1936, p: `Vertical view of Oia, Santorini at golden hour, white houses and bright blue domes cascading down the cliff in the lower half, deep blue sea, enormous glowing sky from vivid pink to orange and soft violet filling the whole upper half. ${PHOTO}` },
  fuji: { w: 896, h: 1936, p: `Vertical view of snow capped Mount Fuji under a deep clear blue sky filling the whole upper half, a calm bright blue lake in the middle, dense pink cherry blossom trees in full bloom along the shore at the bottom, sunny spring morning. ${PHOTO}` },
  oia: { w: 896, h: 1936, p: `Vertical view of Oia, Santorini at golden hour. The white houses and bright blue church domes glow in warm light exactly in the middle of the picture, spread from the left edge to the right edge. Above them an enormous glowing sky in vivid pink, peach and orange fills the upper half. Below the houses a calm violet sea fills the lower part. ${PHOTO}` },
  sakura: { w: 896, h: 1936, p: `Vertical view of snow capped Mount Fuji exactly in the middle of the picture, very large, spread from the left edge to the right edge, with masses of vivid pink cherry blossom in full bloom around its foot from edge to edge. Above it a clean bright sky blue sky fills the whole upper half. Below, soft pink blossom fills the lower part. Sunny spring morning, joyful pink and blue. ${PHOTO}` },
  blossom: { w: 1024, h: 1024, p: `A lush branch of pink cherry blossom in full bloom entering from the right side, photorealistic, sharp, sunlit, isolated on a perfectly flat solid green (#00FF00) chroma key background, no shadow, nothing else in the image, no text` },
  bougain: { w: 1024, h: 1024, p: `A lush hanging branch full of vivid red and coral bougainvillea flowers with green leaves, photorealistic, sharp, sunlit, isolated on a perfectly flat solid green (#00FF00) chroma key background, no shadow, nothing else in the image, no text` },
  boat: { w: 1344, h: 768, p: `A traditional wooden Thai longtail boat seen from the front three-quarter, long curved bow decorated with colorful ribbons in yellow, orange and blue, photorealistic, sharp, sunlit, ${KEY}` },
  plane: { w: 1024, h: 1024, p: `One giant cute passenger airplane, white body with a bright orange tail and orange engines and turquoise stripes, seen from the front three-quarter below, flying up to the right, ${TOY}, ${KEY}` },
  globe: { w: 1024, h: 1024, p: `One giant glossy globe of the Earth, turquoise oceans and bright lime green continents raised in relief, a small orange airplane circling it leaving a white curved trail, ${TOY}, ${KEY}` },
  suitcase: { w: 1024, h: 1024, p: `One giant open bright orange suitcase with a tropical paradise bursting out of it: a turquoise wave, white sand, two tall green palm trees and a yellow sun umbrella, ${TOY}, ${KEY}` },
};

const SETS = {
  store: { prompts: Object.fromEntries(Object.entries(STORE).map(([k, v]) => [k, v.p])), sizes: STORE, refs: [] },
  tzafi: { prompts: TZAFI_POSES, width: 768, height: 768 },
  friend: { prompts: FRIEND, width: 768, height: 768, refs: [] },
  months: { prompts: MONTHS, width: 1344, height: 768 },
};

async function main() {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const out = opt('--out'), setName = opt('--set');
  const set = SETS[setName];
  if (!out || !set) throw new Error('usage: draw.js --out <dir> --set tzafi|friend|months [name ...] [--seeds 7,11]');
  const seeds = (opt('--seeds') || '7').split(',').map(Number);
  const flags = new Set(['--out', '--set', '--seeds']);
  const names = args.filter((a, i) => !flags.has(a) && !flags.has(args[i - 1]));
  const pick = names.length ? names : Object.keys(set.prompts);
  const dir = path.join(out, setName);
  fs.mkdirSync(dir, { recursive: true });
  let failed = 0;
  for (const name of pick) {
    if (!set.prompts[name]) throw new Error(`no ${setName} prompt "${name}"`);
    for (const seed of seeds) {
      // one picture that no provider can draw doesn't stop the others
      try {
        const { file, cached, provider } = await draw({ prompt: set.prompts[name], width: set.sizes ? set.sizes[name].w : set.width, height: set.sizes ? set.sizes[name].h : set.height, seed, refs: set.refs || [REF] }, { dir: path.join(out, 'cache') });
        const named = path.join(dir, `${name}-s${seed}${path.extname(file)}`);
        fs.copyFileSync(file, named);
        console.log(`${setName}/${name} seed ${seed}: ${path.basename(named)} by ${provider}${cached ? ' (kept)' : ''}`);
      } catch (e) {
        failed++;
        console.error(`${setName}/${name} seed ${seed}: ${e.message}`);
      }
    }
  }
  if (failed) throw new Error(`${failed} picture(s) not drawn`);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { TZAFI_POSES, MONTHS, MONTH_SCENES: WHAT };
