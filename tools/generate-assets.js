/* eslint-disable no-bitwise */
/**
 * Bulldog Life asset generator.
 *
 * Renders every image the project ships — the app icon, the Android adaptive foreground, the
 * splash mark, the favicon, the Play Store icon and the feature graphic — from one vector
 * description straight to PNG. No image libraries, no binary blobs authored by hand: run
 * `npm run assets` and every file is reproduced byte for byte.
 *
 * There is exactly one `drawBulldog`. The launcher icon, the adaptive foreground, the splash, the
 * favicon and the store banner all call it, so the mascot cannot drift between the build and the
 * listing — Play compares them, and a mismatch is a "misleading listing" rejection. The in-app
 * mark in `src/components/bulldog/` is drawn from the same proportions, listed in §Geometry below.
 *
 * Palette is duplicated from `src/theme/tokens.ts` because this script runs on plain Node with no
 * TypeScript loader. The values are asserted against the theme file at the end of the run, so the
 * two cannot silently diverge.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const { loadFont, drawText } = require('./lib/truetype');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const STORE = path.join(ROOT, 'release', 'store');

/* ------------------------------------------------------------------ *
 * Palette — must match src/theme/tokens.ts
 * ------------------------------------------------------------------ */

const COLORS = {
  accent: '#E7C9C6',
  gold: '#D4B98C',
  surface: '#FFFDFA',
  surfaceAlt: '#F5EBDD',
  text: '#3E332B',
  brownDeep: '#7A6553',
  background: '#FBF7F2',
  white: '#FFFDFA',
};

/* ------------------------------------------------------------------ *
 * PNG encoder
 * ------------------------------------------------------------------ */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([length, typeAndData, crc]);
}

function encodePng(canvas) {
  const { width, height, pixels } = canvas;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);

  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter: none
    Buffer.from(pixels.buffer, pixels.byteOffset + y * stride, stride).copy(
      raw,
      y * (stride + 1) + 1,
    );
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------------------------------------------ *
 * Canvas
 * ------------------------------------------------------------------ */

function createCanvas(width, height) {
  return { width, height, pixels: new Uint8Array(width * height * 4) };
}

function hexToRgb(hex) {
  const value = hex.replace('#', '');
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

/** Source-over alpha compositing, so overlapping shapes blend rather than punch holes. */
function blendPixel(canvas, x, y, color, alpha) {
  if (alpha <= 0) return;
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;

  const index = (y * canvas.width + x) * 4;
  const pixels = canvas.pixels;
  const a = Math.min(1, alpha);

  const dstA = pixels[index + 3] / 255;
  const outA = a + dstA * (1 - a);
  if (outA <= 0) return;

  pixels[index] = Math.round((color.r * a + pixels[index] * dstA * (1 - a)) / outA);
  pixels[index + 1] = Math.round((color.g * a + pixels[index + 1] * dstA * (1 - a)) / outA);
  pixels[index + 2] = Math.round((color.b * a + pixels[index + 2] * dstA * (1 - a)) / outA);
  pixels[index + 3] = Math.round(outA * 255);
}

/**
 * Anti-aliased shape fill.
 *
 * Every primitive goes through here with a signed-distance function: negative inside, positive
 * outside. Sampling the distance across one pixel gives smooth edges without a 4x supersample,
 * which matters when the feature graphic is 1024x500.
 */
function fillShape(canvas, hex, sdf, alpha = 1) {
  const color = hexToRgb(hex);

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const distance = sdf(x + 0.5, y + 0.5);
      if (distance > 1) continue;
      const coverage = Math.min(1, Math.max(0, 0.5 - distance));
      if (coverage > 0) blendPixel(canvas, x, y, color, coverage * alpha);
    }
  }
}

/**
 * A diagonal two-stop gradient, optionally clipped to a shape.
 *
 * The clip is what lets the splash mark and the favicon be the same warm badge as the launcher
 * icon on any background — a white-on-transparent mascot would vanish against the warm white
 * splash, which is exactly the kind of thing you only notice on the device.
 */
function fillGradient(canvas, startHex, endHex, sdf = null) {
  const start = hexToRgb(startHex);
  const end = hexToRgb(endHex);
  const span = canvas.width + canvas.height;

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const coverage = sdf ? Math.min(1, Math.max(0, 0.5 - sdf(x + 0.5, y + 0.5))) : 1;
      if (coverage <= 0) continue;

      const t = (x + y) / span;
      blendPixel(
        canvas,
        x,
        y,
        {
          r: Math.round(start.r + (end.r - start.r) * t),
          g: Math.round(start.g + (end.g - start.g) * t),
          b: Math.round(start.b + (end.b - start.b) * t),
        },
        coverage,
      );
    }
  }
}

function circleSdf(cx, cy, radius) {
  return (x, y) => Math.hypot(x - cx, y - cy) - radius;
}

function ellipseSdf(cx, cy, rx, ry) {
  // Good enough for a mascot: scale to a unit circle, then undo the scale on the distance.
  return (x, y) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return (Math.hypot(dx, dy) - 1) * Math.min(rx, ry);
  };
}

function roundedRectSdf(x0, y0, x1, y1, radius) {
  const halfW = (x1 - x0) / 2;
  const halfH = (y1 - y0) / 2;
  const cx = x0 + halfW;
  const cy = y0 + halfH;

  return (x, y) => {
    const dx = Math.abs(x - cx) - (halfW - radius);
    const dy = Math.abs(y - cy) - (halfH - radius);
    const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
    return outside + Math.min(Math.max(dx, dy), 0) - radius;
  };
}

function segmentSdf(ax, ay, bx, by, thickness) {
  return (x, y) => {
    const abx = bx - ax;
    const aby = by - ay;
    const apx = x - ax;
    const apy = y - ay;
    const lengthSq = abx * abx + aby * aby;
    const t = lengthSq === 0 ? 0 : Math.min(1, Math.max(0, (apx * abx + apy * aby) / lengthSq));
    return Math.hypot(apx - abx * t, apy - aby * t) - thickness / 2;
  };
}

/** An arc of a circle clipped to an angular range — the jowl curves under the muzzle. */
function arcSdf(cx, cy, radius, thickness, fromAngle, toAngle) {
  return (x, y) => {
    let angle = Math.atan2(y - cy, x - cx);
    if (angle < fromAngle) angle += Math.PI * 2;
    if (angle > toAngle) return 1e9;
    return Math.abs(Math.hypot(x - cx, y - cy) - radius) - thickness / 2;
  };
}

function unionSdf(...shapes) {
  return (x, y) => Math.min(...shapes.map((shape) => shape(x, y)));
}

/* ------------------------------------------------------------------ *
 * The mark
 *
 * Geometry — every number is a fraction of `size`, measured from the centre. The in-app SVG mascot
 * in `src/components/bulldog/geometry.ts` uses this same table, which is why the icon on the home
 * screen and the dog inside the app read as the same animal.
 *
 *   head      x +/-0.42   y -0.30 .. +0.30   corner 0.22
 *   ears      x  0.30..0.55 (mirrored)  y -0.34 .. +0.08   corner 0.11
 *   muzzle    x +/-0.29   y +0.02 .. +0.35   corner 0.16
 *   eyes      r 0.047     at (+/-0.20, -0.06)
 *   brow      (+/-0.28,-0.20) to (+/-0.12,-0.15)   thickness 0.026
 *   nose      x +/-0.09   y +0.055 .. +0.15  corner 0.045
 *   mouth     stem to +0.19, then two jowl arcs of r 0.08 centred at (+/-0.08, +0.19)
 *
 * A bulldog is four things: a head wider than it is tall, ears that break the silhouette at the
 * sides, a muzzle heavy enough to hang below the chin, and a scowling brow. Those four are what
 * has to survive at 48 px, so everything else is left out.
 *
 * The ears are drawn in the head colour and deliberately protrude past the head's own edge — that
 * protrusion against the background is what makes them ears. An earlier version tucked them inside
 * the head outline and the mark read as a bear.
 * ------------------------------------------------------------------ */

function drawBulldog(canvas, cx, cy, size, options = {}) {
  const {
    head = COLORS.surface,
    muzzle = COLORS.surfaceAlt,
    detail = COLORS.text,
  } = options;

  const s = (fraction) => size * fraction;
  const stroke = s(0.026);

  // Ears first, so the head's rounded corners sit on top of them and the joint disappears.
  fillShape(
    canvas,
    head,
    unionSdf(
      roundedRectSdf(cx - s(0.55), cy - s(0.34), cx - s(0.3), cy + s(0.08), s(0.11)),
      roundedRectSdf(cx + s(0.3), cy - s(0.34), cx + s(0.55), cy + s(0.08), s(0.11)),
    ),
  );

  // The muzzle hangs below the chin, so it is drawn before the head and then again after, letting
  // the head cover its top edge while the bulge below stays part of the silhouette.
  const muzzleShape = roundedRectSdf(cx - s(0.29), cy + s(0.02), cx + s(0.29), cy + s(0.35), s(0.16));
  fillShape(canvas, head, muzzleShape);

  fillShape(
    canvas,
    head,
    roundedRectSdf(cx - s(0.42), cy - s(0.3), cx + s(0.42), cy + s(0.3), s(0.22)),
  );

  // A shade darker than the head — the only modelling in the mark, and enough to stop the face
  // reading as a flat blob at large sizes.
  fillShape(canvas, muzzle, muzzleShape);

  // Brow: two short strokes, outer end high, inner end low. That angle is the whole scowl.
  fillShape(
    canvas,
    detail,
    unionSdf(
      segmentSdf(cx - s(0.28), cy - s(0.2), cx - s(0.12), cy - s(0.15), stroke),
      segmentSdf(cx + s(0.28), cy - s(0.2), cx + s(0.12), cy - s(0.15), stroke),
    ),
  );

  fillShape(
    canvas,
    detail,
    unionSdf(
      circleSdf(cx - s(0.2), cy - s(0.06), s(0.047)),
      circleSdf(cx + s(0.2), cy - s(0.06), s(0.047)),
    ),
  );

  fillShape(
    canvas,
    detail,
    unionSdf(
      roundedRectSdf(cx - s(0.09), cy + s(0.055), cx + s(0.09), cy + s(0.15), s(0.045)),
      segmentSdf(cx, cy + s(0.15), cx, cy + s(0.19), stroke),
      arcSdf(cx - s(0.08), cy + s(0.19), s(0.08), stroke, 0, Math.PI),
      arcSdf(cx + s(0.08), cy + s(0.19), s(0.08), stroke, 0, Math.PI),
    ),
  );
}

/* ------------------------------------------------------------------ *
 * Assets
 * ------------------------------------------------------------------ */

/** The launcher icon: the mascot on a warm badge, the same badge the splash and favicon use. */
function renderBadge(size) {
  const canvas = createCanvas(size, size);

  // A rounded square rather than the full bleed, so the mark keeps its shape when a launcher
  // applies its own mask on top.
  fillGradient(canvas, COLORS.accent, COLORS.gold, roundedRectSdf(0, 0, size, size, size * 0.22));

  // A soft light source behind the mascot, so it does not float on a flat field.
  fillShape(canvas, COLORS.white, circleSdf(size * 0.36, size * 0.3, size * 0.4), 0.16);

  drawBulldog(canvas, size / 2, size * 0.5, size * 0.72);
  return canvas;
}

/**
 * The Android adaptive foreground.
 *
 * Transparent, and drawn at 62% of the canvas: a launcher can crop to a circle, and anything
 * outside the safe zone is the launcher's to eat. The background colour comes from `app.json`, so
 * the mascot is drawn in its own colours here rather than in white-on-nothing.
 */
function renderAdaptiveForeground(size) {
  const canvas = createCanvas(size, size);
  drawBulldog(canvas, size / 2, size / 2, size * 0.55);
  return canvas;
}

function renderFeatureGraphic() {
  const width = 1024;
  const height = 500;
  const canvas = createCanvas(width, height);

  fillGradient(canvas, COLORS.accent, COLORS.gold);
  fillShape(canvas, COLORS.white, circleSdf(width * 0.18, height * 0.3, height * 0.62), 0.18);

  drawBulldog(canvas, 208, 250, 300);

  const display = loadFont(path.join(ASSETS, 'fonts', 'Fraunces-Bold.ttf'));
  const body = loadFont(path.join(ASSETS, 'fonts', 'Nunito-Regular.ttf'));

  const plot = (hex, alpha = 1) => {
    const color = hexToRgb(hex);
    return (x, y, coverage) => blendPixel(canvas, x, y, color, coverage * alpha);
  };

  drawText(display, 'BULLDOG LIFE', {
    x: 410,
    y: 245,
    size: 74,
    letterSpacing: 1,
    width,
    height,
    plot: plot(COLORS.text),
  });

  drawText(body, 'A little dog. A little world. A lot of love.', {
    x: 414,
    y: 300,
    size: 29,
    width,
    height,
    plot: plot(COLORS.brownDeep),
  });

  drawText(body, 'Offline. No account. No ads.', {
    x: 414,
    y: 356,
    size: 24,
    width,
    height,
    plot: plot(COLORS.brownDeep, 0.75),
  });

  return canvas;
}

/* ------------------------------------------------------------------ *
 * Run
 * ------------------------------------------------------------------ */

function write(file, canvas) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(canvas));
  console.log(`  ${path.relative(ROOT, file).replace(/\\/g, '/')}  ${canvas.width}x${canvas.height}`);
}

/**
 * The palette above is a copy. This makes it a checked copy: if a colour is retuned in the theme
 * and not here, the icon would quietly stop matching the app, and that is precisely the drift Play
 * looks for between a listing and a build.
 */
function assertPaletteMatchesTheme() {
  const tokens = fs.readFileSync(path.join(ROOT, 'src', 'theme', 'tokens.ts'), 'utf8');
  const missing = Object.entries(COLORS).filter(([, hex]) => !tokens.includes(hex));

  if (missing.length > 0) {
    console.error('generate-assets: these colours are no longer in src/theme/tokens.ts:');
    for (const [name, hex] of missing) console.error(`  ${name} ${hex}`);
    process.exit(1);
  }
}

function main() {
  console.log('Bulldog Life assets');
  assertPaletteMatchesTheme();

  write(path.join(ASSETS, 'icon.png'), renderBadge(1024));
  write(path.join(ASSETS, 'adaptive-icon.png'), renderAdaptiveForeground(432));
  write(path.join(ASSETS, 'splash-icon.png'), renderBadge(512));
  write(path.join(ASSETS, 'favicon.png'), renderBadge(48));

  // Play wants exactly 512x512 for the listing icon. Same `renderBadge`, so the listing and the
  // launcher cannot show different animals.
  write(path.join(STORE, 'icon-512.png'), renderBadge(512));
  write(path.join(STORE, 'feature-graphic.png'), renderFeatureGraphic());

  console.log('Done. Screenshots come from the emulator: npm run shots');
}

main();
