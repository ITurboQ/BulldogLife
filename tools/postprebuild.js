/**
 * Post-prebuild patches.
 *
 * `expo prebuild` regenerates `android/` from `app.json`, which means anything hand-edited inside
 * it is temporary. The changes below are required for a release build and cannot be expressed in
 * `app.json`, so they are applied here and re-applied automatically every time the native project
 * is regenerated:
 *
 *   1. Release signing — wire `android/keystore.properties` into a real `release` signing config,
 *      replacing the debug key React Native leaves in place. An AAB signed with the debug key is
 *      an instant Play rejection, and the failure only shows up after upload.
 *
 *   2. A pinned SDK path, so a machine with both `ANDROID_HOME` and `ANDROID_SDK_ROOT` set to
 *      different directories still builds — preferring an ASCII path, because the NDK's clang
 *      cannot compile from a directory containing non-Latin characters.
 *
 *   3. Remove INTERNET from the release manifest. This app makes no network calls at all, so the
 *      shipped build declares no networking permission. That turns "works offline, collects
 *      nothing" from a claim in the listing into something enforced by the OS, and it is the
 *      strongest possible support for the Data Safety declaration. Debug keeps the permission,
 *      because Metro needs it to serve the bundle during development.
 *
 * Every edit is idempotent: running this twice changes nothing the second time. See PLAN.md §10.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ANDROID = path.join(ROOT, 'android');
const KEYSTORE_FILE = 'bulldoglife-release.keystore';

const BACKSLASH = String.fromCharCode(92);

function fail(message) {
  console.error(`postprebuild: ${message}`);
  process.exit(1);
}

/* ------------------------------------------------------------------ *
 * 1. Copy the keystore and its properties into the native project
 * ------------------------------------------------------------------ */

function installKeystore() {
  const propsSource = path.join(ROOT, 'release', 'keystore.properties');
  const keystoreSource = path.join(ROOT, 'release', KEYSTORE_FILE);

  if (!fs.existsSync(propsSource) || !fs.existsSync(keystoreSource)) {
    console.warn('postprebuild: no release keystore in release/ — the release build cannot sign.');
    console.warn('             See README.md, "Generate a release keystore".');
    return false;
  }

  fs.copyFileSync(propsSource, path.join(ANDROID, 'keystore.properties'));
  fs.copyFileSync(keystoreSource, path.join(ANDROID, 'app', KEYSTORE_FILE));
  console.log(`  keystore            android/keystore.properties + app/${KEYSTORE_FILE}`);
  return true;
}

/* ------------------------------------------------------------------ *
 * 2. Patch app/build.gradle with the release signing config
 * ------------------------------------------------------------------ */

const SIGNING_MARKER = '// Bulldog Life release signing';

const SIGNING_BLOCK = `        ${SIGNING_MARKER}
        release {
            def keystorePropertiesFile = rootProject.file("keystore.properties")
            if (keystorePropertiesFile.exists()) {
                def keystoreProperties = new Properties()
                keystorePropertiesFile.withInputStream { keystoreProperties.load(it) }
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            } else {
                // Never fall back to the debug key: Play rejects a bundle signed with it, and the
                // rejection arrives long after the build appeared to succeed.
                throw new GradleException("keystore.properties is missing. Run: npm run prebuild")
            }
        }
`;

const DEBUG_CONFIG = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
`;

const RELEASE_USING_DEBUG_KEY = `        release {
            // Caution! In production, you need to generate your own keystore file.
            // see https://reactnative.dev/docs/signed-apk-android.
            signingConfig signingConfigs.debug`;

function patchBuildGradle() {
  const gradlePath = path.join(ANDROID, 'app', 'build.gradle');
  let source = fs.readFileSync(gradlePath, 'utf8');

  if (source.includes(SIGNING_MARKER)) {
    console.log('  build.gradle        release signing already configured');
    return;
  }

  if (!source.includes(DEBUG_CONFIG)) {
    fail('app/build.gradle signingConfigs block does not match what this script expects.');
  }
  if (!source.includes(RELEASE_USING_DEBUG_KEY)) {
    fail('app/build.gradle release buildType does not match what this script expects.');
  }

  source = source.replace(DEBUG_CONFIG, DEBUG_CONFIG + SIGNING_BLOCK);
  source = source.replace(
    RELEASE_USING_DEBUG_KEY,
    `        release {
            signingConfig signingConfigs.release`,
  );

  fs.writeFileSync(gradlePath, source);
  console.log('  build.gradle        release now signs with the release keystore');
}

/* ------------------------------------------------------------------ *
 * 3. Pin the SDK location in local.properties
 * ------------------------------------------------------------------ */

/**
 * Gradle refuses to configure when `ANDROID_HOME` and `ANDROID_SDK_ROOT` point at different
 * directories — a common state on a machine where Android Studio has been installed more than
 * once. `local.properties` takes precedence over both, so writing it once removes the ambiguity
 * rather than requiring whoever builds this to repair their environment first.
 *
 * The file is machine-specific and gitignored, and an existing one is never overwritten.
 */
function writeLocalProperties() {
  const target = path.join(ANDROID, 'local.properties');

  if (fs.existsSync(target)) {
    console.log('  local.properties    already present, left alone');
    return;
  }

  const candidates = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, 'C:/Android/Sdk'];
  const existing = candidates.filter((dir) => dir && fs.existsSync(dir));

  if (existing.length === 0) {
    console.warn('postprebuild: no Android SDK found — skipping local.properties.');
    console.warn('             Set ANDROID_HOME, or write android/local.properties by hand.');
    return;
  }

  // Prefer an SDK whose path is pure ASCII. The NDK's clang toolchain cannot handle a non-ASCII
  // path — on a machine whose Windows username is not Latin, the CMake step fails with
  // "unable to execute command: unspecified system_category error", which points at nothing
  // useful. If both SDKs are non-ASCII the build will fail later, so it is called out here.
  const ascii = existing.filter(isAsciiPath);
  const chosen = ascii[0] ?? existing[0];

  if (ascii.length === 0) {
    console.warn(`postprebuild: the only Android SDK found is at a non-ASCII path (${chosen}).`);
    console.warn('             The NDK cannot build native code from such a path. Install the SDK');
    console.warn('             somewhere like C:/Android/Sdk and point ANDROID_HOME at it.');
  } else if (existing.length > 1 && chosen !== existing[0]) {
    console.log(`  sdk choice          using ${chosen} (ASCII path required by the NDK)`);
  }

  // Gradle properties treat a backslash as an escape character. Forward slashes avoid the problem
  // and are what Android Studio itself writes on Windows.
  const sdkDir = chosen.split(BACKSLASH).join('/');
  fs.writeFileSync(target, `sdk.dir=${sdkDir}\n`);
  console.log(`  local.properties    sdk.dir=${sdkDir}`);
}

/** True when every character is plain ASCII — what the NDK toolchain requires of its own path. */
function isAsciiPath(dir) {
  // eslint-disable-next-line no-control-regex
  return /^[ -~]*$/.test(dir);
}

/* ------------------------------------------------------------------ *
 * 4. Strip INTERNET from the release manifest
 * ------------------------------------------------------------------ */

const RELEASE_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!--
      Bulldog Life makes no network requests. React Native adds INTERNET to every project by
      default because Metro needs it in development; the release build removes it again, so the
      shipped app is incapable of reaching the network at the operating-system level.

      This is what makes the "no data collected" Data Safety declaration verifiable rather than
      merely asserted, and it is why the app behaves identically in airplane mode.

      Debug builds keep the permission — without it the Metro bundler cannot serve the JS bundle.
    -->
    <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />

</manifest>
`;

function writeReleaseManifest() {
  const dir = path.join(ANDROID, 'app', 'src', 'release');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'AndroidManifest.xml'), RELEASE_MANIFEST);
  console.log('  release manifest    INTERNET removed from the release build');
}

/* ------------------------------------------------------------------ *
 * Run
 * ------------------------------------------------------------------ */

function main() {
  if (!fs.existsSync(ANDROID)) {
    fail('android/ does not exist — run `npx expo prebuild --platform android` first.');
  }

  console.log('Bulldog Life post-prebuild');

  const hasKeystore = installKeystore();
  patchBuildGradle();
  writeLocalProperties();
  writeReleaseManifest();

  console.log(
    hasKeystore
      ? 'Ready. Build with: cd android && ./gradlew bundleRelease'
      : 'Native project patched, but no keystore was installed — see README.md.',
  );
}

main();
