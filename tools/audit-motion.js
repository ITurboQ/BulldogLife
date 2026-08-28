/**
 * Motion, permission and privacy audit.
 *
 * This build has a handful of rules that are easy to state, easy to satisfy today, and very easy to
 * break in six months with one convenient import. Each one is a check here that fails loudly:
 *
 *   1. No spring physics anywhere. The client rules out bouncy, springy motion, and `withSpring` is
 *      the single import that would reintroduce it.
 *   2. No transform overshoot. A scale above 1.0 is a bounce even when timing drives it — which is
 *      why the heart button presses down rather than up. See PLAN.md §2.5.
 *   3. No network calls. The app must work in airplane mode and collect nothing; `fetch`, `axios`
 *      and `XMLHttpRequest` are the ways that quietly stops being true.
 *   4. No account or auth surface. No login, no sign-up, no OAuth, no email field.
 *   5. No camera, location, contacts, media library or advertising-id code paths.
 *   6. No emoji in UI strings — the brief is explicit, and one slipping into a label is invisible
 *      in review until it ships. Every glyph in this app is a Lucide icon or an SVG path.
 *   7. Every hex colour lives in the theme layer.
 *   8. `app.json` requests zero permissions and still blocks the ones it is supposed to block.
 *
 * Run with `npm run audit:motion`. Exits non-zero on any violation.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SOURCE_DIRS = [path.join(ROOT, 'src'), path.join(ROOT, 'app')];

function walk(dir) {
  const files = [];
  if (!fs.existsSync(dir)) return files;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const violations = [];

function report(file, line, rule, detail) {
  violations.push({
    file: path.relative(ROOT, file),
    line,
    rule,
    detail: String(detail).trim().slice(0, 110),
  });
}

/* ------------------------------------------------------------------ *
 * Line-level rules
 * ------------------------------------------------------------------ */

const LINE_RULES = [
  {
    rule: 'no-spring',
    pattern:
      /\bwithSpring\b|\buseSpring\b|\bstiffness\s*:|\bdamping\s*:|\bovershootClamping\b|\bEasing\.(bounce|elastic|back)\b/,
    message: 'spring or bounce motion',
  },
  {
    rule: 'no-network',
    // `fetch(` with a word boundary, so `prefetch(` and `refetch(` do not trip it.
    pattern: /(^|[^.\w])fetch\s*\(|\baxios\b|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b/,
    message: 'network call',
  },
  {
    rule: 'no-accounts',
    pattern: /\b(signIn|signUp|logIn|loginWith|OAuth|firebaseAuth|createUserWithEmail)\b/,
    message: 'authentication surface',
  },
  {
    rule: 'no-restricted-apis',
    pattern:
      /\bexpo-camera\b|\bexpo-location\b|\bexpo-contacts\b|\bexpo-media-library\b|\bexpo-image-picker\b|\bexpo-tracking-transparency\b|\bexpo-notifications\b|\bgetAdvertisingId\b/,
    message: 'restricted device API',
  },
  {
    rule: 'no-default-alert',
    pattern: /\bAlert\.alert\s*\(/,
    message: 'default system alert (use ConfirmSheet)',
  },
  {
    /*
     * A screen body styled `flex: 1` collapses to nothing.
     *
     * `flex: 1` means `flexBasis: 0` plus `flexGrow: 1`. Every screen's outer View sits inside the
     * animated wrapper in `Screen`, and inside a ScrollView's content container — both of which
     * size themselves to their content. A zero basis with nothing to grow into is zero height, and
     * the failure is silent and very specific: fixed-height children (buttons, cards) still paint,
     * while every line of text disappears. Use `flexGrow: 1` for a screen container.
     */
    rule: 'no-collapsing-body',
    pattern: /\b(body|inner|content|screen)\s*:\s*\{\s*flex\s*:\s*1\b/,
    message: 'screen container uses flex: 1 (use flexGrow: 1)',
  },
];

/** Emoji and pictographs. The app uses Lucide line icons and SVG paths for every glyph it draws. */
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{1F000}-\u{1F0FF}]/u;

/** Hex colours are allowed in the theme folder and nowhere else. */
const HEX_COLOR = /#[0-9a-fA-F]{3,8}\b/;

function isThemeFile(file) {
  return path.relative(ROOT, file).replace(/\\/g, '/').startsWith('src/theme/');
}

for (const dir of SOURCE_DIRS) {
  for (const file of walk(dir)) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);

    lines.forEach((text, index) => {
      const lineNumber = index + 1;
      const trimmed = text.trim();
      const isComment =
        trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*');

      for (const { rule, pattern, message } of LINE_RULES) {
        // Comments are allowed to name a banned API — this file's own header does.
        if (!isComment && pattern.test(text)) {
          report(file, lineNumber, rule, `${message}: ${trimmed}`);
        }
      }

      if (EMOJI.test(text)) report(file, lineNumber, 'no-emoji', trimmed);

      if (!isThemeFile(file) && !isComment && HEX_COLOR.test(text)) {
        report(file, lineNumber, 'colour-outside-theme', trimmed);
      }

      // A scale above 1 is an overshoot even when timing drives it.
      const scale = /\bscale\s*:\s*([0-9]*\.?[0-9]+)/.exec(text);
      if (scale && Number.parseFloat(scale[1]) > 1) {
        report(file, lineNumber, 'no-overshoot', `scale ${scale[1]} > 1: ${trimmed}`);
      }

      const activeScale = /activeScale\s*=\s*\{?\s*([0-9]*\.?[0-9]+)/.exec(text);
      if (activeScale && Number.parseFloat(activeScale[1]) > 1) {
        report(file, lineNumber, 'no-overshoot', `activeScale ${activeScale[1]} > 1: ${trimmed}`);
      }
    });
  }
}

/* ------------------------------------------------------------------ *
 * app.json rules
 * ------------------------------------------------------------------ */

const APP_JSON = path.join(ROOT, 'app.json');
const appConfig = JSON.parse(fs.readFileSync(APP_JSON, 'utf8')).expo;

/*
 * Zero. Not "few" — zero.
 *
 * The app has no notifications, no haptics and no file access, so there is nothing left to ask
 * for. An empty permission list is the single most persuasive line on a Data Safety form, and the
 * only way to keep it empty is to fail the build the moment something adds to it.
 */
const ALLOWED_PERMISSIONS = [];

const MUST_BLOCK = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.READ_CONTACTS',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'com.google.android.gms.permission.AD_ID',
];

for (const permission of appConfig.android?.permissions ?? []) {
  if (!ALLOWED_PERMISSIONS.includes(permission)) {
    report(APP_JSON, 0, 'permission-not-allowed', permission);
  }
}

const blocked = appConfig.android?.blockedPermissions ?? [];
for (const permission of MUST_BLOCK) {
  if (!blocked.includes(permission)) {
    report(APP_JSON, 0, 'permission-not-blocked', permission);
  }
}

/*
 * Colours in `app.json` — the adaptive icon background, the splash — are seen before the app has
 * drawn a single pixel of its own. They have to be the app's colours, so they are checked against
 * the theme the same way every other hex in the project is.
 */
const TOKENS = fs.readFileSync(path.join(ROOT, 'src', 'theme', 'tokens.ts'), 'utf8');
for (const match of JSON.stringify(appConfig).matchAll(/#[0-9a-fA-F]{6}/g)) {
  if (!TOKENS.includes(match[0].toUpperCase()) && !TOKENS.includes(match[0].toLowerCase())) {
    report(APP_JSON, 0, 'colour-outside-theme', `${match[0]} is not in src/theme/tokens.ts`);
  }
}

/* ------------------------------------------------------------------ *
 * Result
 * ------------------------------------------------------------------ */

if (violations.length === 0) {
  const fileCount = SOURCE_DIRS.reduce((total, dir) => total + walk(dir).length, 0);
  console.log(`audit: clean — ${fileCount} source files, ${LINE_RULES.length + 5} rules.`);
  process.exit(0);
}

console.error(`audit: ${violations.length} violation(s)\n`);
for (const violation of violations) {
  console.error(`  ${violation.rule.padEnd(22)} ${violation.file}:${violation.line}`);
  console.error(`  ${' '.repeat(22)} ${violation.detail}\n`);
}
process.exit(1);
