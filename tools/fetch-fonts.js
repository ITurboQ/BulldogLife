/**
 * Downloads the type system into `assets/fonts/`, with licences.
 *
 * This runs at BUILD time only, and only when the files are not already there. The shipped app
 * never touches the network: `expo-font`'s config plugin copies these `.ttf` files into the native
 * project at prebuild, and Android loads them out of the APK.
 *
 *   npm run fonts
 *
 * The Google Fonts CSS API chooses a format from the user agent. React Native can only load
 * TrueType, and of the obvious "old browser" strings only one actually yields it — an ancient IE
 * gets EOT and an old Firefox gets WOFF, both useless here. An old Android WebKit gets
 * `format('truetype')` static instances, which is what we need for families upstream now publishes
 * as variable.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const FONT_DIR = path.join(__dirname, '..', 'assets', 'fonts');

/** Old Android WebKit => the CSS API answers with `format('truetype')` URLs. */
const LEGACY_UA =
  'Mozilla/5.0 (Linux; U; Android 4.3; en-us; Nexus 4 Build/JWR66Y) ' +
  'AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30';

/**
 * Two families, because the brief asks for warmth and a little luxury at the same time.
 *
 * Fraunces is a soft old-style serif with a slight wobble to it — it carries the "cozy, a little
 * bit luxury" half of the mood in headings, where there are few enough words to afford character.
 * Nunito is a rounded-but-adult sans that stays legible at 12 px, which is the other half: rounded
 * without being childish. Body copy, numbers and labels are all Nunito.
 *
 * All app copy is English, so the latin subset is enough.
 */
const FAMILIES = [
  {
    css: 'Fraunces:wght@600;700',
    ofl: 'fraunces',
    files: { 600: 'Fraunces-SemiBold.ttf', 700: 'Fraunces-Bold.ttf' },
  },
  {
    css: 'Nunito:wght@400;500;600;700',
    ofl: 'nunito',
    files: {
      400: 'Nunito-Regular.ttf',
      500: 'Nunito-Medium.ttf',
      600: 'Nunito-SemiBold.ttf',
      700: 'Nunito-Bold.ttf',
    },
  },
];

function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': LEGACY_UA, ...headers } }, (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          get(res.headers.location, headers).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`${url} -> HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', reject);
  });
}

/**
 * Maps `font-weight: 600` to its `.ttf` URL by walking the `@font-face` blocks in the CSS.
 *
 * The API emits one block per weight per subset. We only asked for latin, but it still returns the
 * blocks in a fixed order, so the weight declared inside each block is the only reliable key.
 */
function parseFaces(css) {
  const faces = new Map();

  for (const block of css.split('@font-face')) {
    const weight = /font-weight:\s*(\d+)/.exec(block);
    const url = /src:\s*url\((https:[^)]+\.ttf)\)/.exec(block);
    if (weight && url) faces.set(Number(weight[1]), url[1]);
  }

  return faces;
}

async function fetchFamily(family) {
  const wanted = Object.entries(family.files);
  const missing = wanted.filter(([, file]) => !fs.existsSync(path.join(FONT_DIR, file)));

  if (missing.length === 0) {
    console.log(`  ${family.css.split(':')[0].padEnd(10)} already present`);
    return;
  }

  const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family.css)}&display=swap`;
  const css = (await get(cssUrl)).toString('utf8');
  const faces = parseFaces(css);

  for (const [weight, file] of missing) {
    const url = faces.get(Number(weight));
    if (!url) {
      throw new Error(
        `${family.css}: weight ${weight} came back without a TrueType url. ` +
          'Upstream may have gone variable-only for this family.',
      );
    }
    fs.writeFileSync(path.join(FONT_DIR, file), await get(url));
    console.log(`  ${file}`);
  }

  const oflUrl = `https://raw.githubusercontent.com/google/fonts/main/ofl/${family.ofl}/OFL.txt`;
  const oflFile = path.join(FONT_DIR, `OFL-${family.ofl}.txt`);
  if (!fs.existsSync(oflFile)) {
    fs.writeFileSync(oflFile, await get(oflUrl));
    console.log(`  OFL-${family.ofl}.txt`);
  }
}

async function main() {
  fs.mkdirSync(FONT_DIR, { recursive: true });
  console.log('BULLDOG LIFE fonts');

  for (const family of FAMILIES) {
    await fetchFamily(family);
  }

  console.log('Fonts ready. They are bundled into the APK at prebuild; the app makes no requests.');
}

main().catch((error) => {
  console.error(`fetch-fonts: ${error.message}`);
  process.exit(1);
});
