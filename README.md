# BULLDOG LIFE

*A little dog. A little world. A lot of love.*

A cozy, offline virtual bulldog companion for Android. Choose a dog, name it, look after it with
four heart-shaped actions, log how your days felt, and watch two simple charts fill up with your own
real data. Coins earned from care unlock a wardrobe you actually put on the dog.

No account. No ads. No trackers. No network permission in the shipped build.

---

## What it does

| Screen | Purpose |
|---|---|
| **Welcome / setup** | Pick one of six original coats, name your friend. Runs once. |
| **Home** | The dog in its outfit, level, coins, and the four heart actions: FEED, WALK, PLAY, REST. |
| **Diary** | Day / Week / Month toggle over two charts: care actions stacked per day, and a 1-5 mood line from your own check-ins. |
| **Wardrobe** | 23 items in four categories, with search, filters, sort and favourites. Buy with coins, tap to wear. |
| **Profile** | Totals, streaks, join date, theme preference, and the one destructive action in the app. |
| **Quests** | Four daily checklist items, measured against the real care log. |

Every button does what its label says. Nothing is stubbed, and no fake data ships.

---

## Running it

```bash
npm install
npm run fonts      # once — downloads Fraunces + Nunito into assets/fonts
npm run assets     # renders every PNG from the vector mascot description
npm start          # Expo dev server
```

### Building the release AAB

```bash
npm run prebuild                    # expo prebuild + tools/postprebuild.js
cd android && ./gradlew bundleRelease
```

The bundle lands at `android/app/build/outputs/bundle/release/app-release.aab` and a copy is kept in
`release/`.

**Requirements on this machine**

- **JDK 21.** The system JDK here is 8 and cannot build it. Use Android Studio's bundled runtime:
  `JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"`.
- **The SDK at an ASCII path** — `C:\Android\Sdk`. The NDK's clang cannot compile from a directory
  containing non-Latin characters, and this machine's user profile is Cyrillic. `postprebuild.js`
  pins `sdk.dir` accordingly and warns if it cannot find an ASCII SDK.

### Screenshots and demo

```bash
npm run shots     # installs the release APK on a running emulator, walks the app, writes release/store/screenshots
npm run demo      # records the full flow to release/BulldogLife-demo.mp4
```

Both drive the app through `adb shell input` against a 1080x2400 emulator. They are scripted so the
store assets can be regenerated after any change rather than re-captured by hand.

---

## Quality gates

```bash
npm run verify    # tsc --noEmit && node tools/audit-motion.js && jest
```

`tools/audit-motion.js` is the interesting one. It fails the build on:

- `withSpring`, spring config keys, and bouncing easings — the client ruled out springy motion
- any transform scale above `1.0`, because an overshoot is a bounce even under timing
- `fetch`, `axios`, `XMLHttpRequest`, `WebSocket` — the app must have no network layer at all
- sign-in / sign-up / OAuth symbols
- camera, location, contacts, media-library, notification and advertising-ID APIs
- emoji in any source string
- hex colours outside `src/theme/`
- `Alert.alert`
- `flex: 1` on a screen container (see below)
- `app.json` requesting any permission, or failing to block the ones it must block

That last layout rule exists because of a real bug: inside a ScrollView's content container,
`flex: 1` means a zero flex-basis with nothing to grow into, so fixed-height children still paint
while every line of text silently disappears. The test suite was green at the time.

**The suite is not the sign-off.** Every release is installed on the emulator and walked screen by
screen before it ships.

---

## How it is put together

```
src/
  theme/        tokens.ts — the only hex literals in the project — plus ThemeProvider and itemPalette
  components/
    ui/         Text, Card, Button, HeartButton, Chip, Field, ConfirmSheet, Screen, Progress, states, motion
    bulldog/    geometry.ts, Bulldog.tsx, outfits.tsx, ItemPreview.tsx
    charts/     BarChart, LineChart, scale.ts
  content/      catalog.ts — the 23 items, as static content
  data/         db.ts and six repositories
  domain/       types, dates, economy, stats, quests — pure functions, unit tested
  features/pet/ PetProvider — the one place UI reads and mutates the dog
  hooks/        useAsync (loading/empty/error), useLayout (responsive)
app/            expo-router routes only; screens stay thin
tools/          fonts, asset generator, post-prebuild patches, the audit, screenshot and demo scripts
```

Screens never touch a repository. They call `care('walk')` or `buy(item)` on the provider, which
means the coin balance in the Home header, the wardrobe grid and the quest list cannot disagree
about how many coins there are.

Storage sits behind a repository interface, so pointing it at an HTTP API later touches
`src/data/repositories/` and nothing else.

### The mascot is generated, not drawn

`tools/generate-assets.js` renders the launcher icon, adaptive foreground, splash mark, favicon,
Play listing icon and feature graphic from **one** vector description, straight to PNG with no image
libraries. `src/components/bulldog/geometry.ts` carries the same proportion table, so the dog in the
app and the icon on the home screen are the same animal. The generator asserts its palette against
`src/theme/tokens.ts` and fails if they have drifted.

---

## Privacy and permissions

The release build requests **zero** permissions. `tools/postprebuild.js` strips
`android.permission.INTERNET` from the release manifest, so the shipped app is incapable of making a
network request at the operating-system level. Debug builds keep it, because Metro needs it.

Everything — the dog, the care log, mood check-ins, the wardrobe, the theme — lives in one SQLite
file on the device. "Reset everything" in Profile erases it.

No privacy policy is included in this repository: the client provides their own.

---

## Signing

The release key is delivered **alongside** this repository, in `release/`, and is deliberately not
committed — a signing key in git history is a key in every clone and every backup of every clone,
forever, and this repository is public.

```
release/bulldoglife-release.keystore
release/keystore.properties
```

`tools/postprebuild.js` copies both into `android/` on every prebuild, so the release build signs
with the real key rather than the debug one. Without them the Gradle release build fails loudly
rather than quietly producing a debug-signed bundle, which Play rejects on upload.

**Back these two files up somewhere private.** Losing them means the app can never be updated on
Play under the same package name again.

`release/keystore.properties.example` documents the shape. To generate an equivalent key:

```bash
keytool -genkeypair -v \
  -keystore release/bulldoglife-release.keystore \
  -alias bulldoglife -keyalg RSA -keysize 2048 -validity 10000
```

Play requires the certificate to stay valid past 22 October 2033; 10000 days from today clears that
comfortably.

---

## Deliberate deviations from the original brief

| Brief said | What was built | Why |
|---|---|---|
| Heart button scales to 1.08x and springs back | Presses scale **down** to 0.97, no spring | The client's note bans bouncy, springy motion, and it overrides the brief |
| `victory-native` or `react-native-gifted-charts` | Two hand-built `react-native-svg` charts | Skia and `react-native-linear-gradient` are both native build risk in an Expo project whose whole point is a clean local AAB; neither lets the no-overshoot rule be enforced inside its own animation code |
| Optional `/backend` FastAPI scaffold | Not included | The forward-compatibility requirement is the repository pattern, which is met. An unrunnable Python folder inside a Play submission adds noise and nothing else |

All three are recorded with reasoning in `PLAN.md` §2.5, §3.1 and §3.2.
