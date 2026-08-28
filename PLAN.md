# BULLDOG LIFE — build plan

*A little dog. A little world. A lot of love.*

This is the plan the build follows. It is written before the code and updated only when a decision
actually changes. Section numbers are referenced from source comments, so a reader who asks "why is
it done this way" has somewhere to land.

---

## 1. What is being built

A cozy, offline, single-player virtual bulldog companion. You choose a dog, name it, care for it
with four heart-shaped actions, log how your day felt, and watch two simple charts fill up with
your own real data. Coins earned from care buy clothes and toys in a wardrobe you actually equip.

It is **not** the larger BULLDOG LIFE game concept — no open world, no mini-games, no multiplayer,
no room building. Those are listed in §12 as explicitly out of scope.

Non-negotiable: every button does the thing its label says. No placeholders, no "coming soon",
no seeded fake data in the shipped build.

---

## 2. Constraints, and where they come from

### 2.1 From the client note (highest priority — overrides the brief on conflict)

| Instruction | How it is satisfied |
|---|---|
| Write a detailed plan and follow it | This file |
| No jumping or springy animation | §2.5 — springs are banned and machine-checked |
| Do not create a privacy policy | No policy file is authored; `release/info.txt` keeps the client's own line untouched |
| Use Lucide icons | `lucide-react-native` is the only icon source; no emoji, no icon fonts |
| Main goal: pass Google Play review | §11 drives every compliance decision; §13 is the closing assessment |
| Screenshots and a demo video | §10.1 — both are scripted, not hand-captured |

### 2.2 Hard compliance rules

- No account, no sign-up, no login. The app opens straight into content.
- No network calls of any kind. No analytics, no ads, no crash reporting.
- No camera, location, contacts, microphone, or media-library access.
- No payments, no IAP, no crypto, no gambling-adjacent mechanics. Love Coins are earned only by
  caring for the dog; they cannot be bought, and there is no randomised reward.
- No emoji anywhere in UI copy.
- All in-app text is English.
- Ships as an AAB signed with a keystore committed to the repo, buildable locally.

### 2.3 The strongest compliance move

The release manifest **removes `android.permission.INTERNET`**. The app is then incapable of
reaching the network at the OS level, which turns "collects no data" from a claim in the listing
into something a reviewer can verify from the bundle. Debug builds keep it so Metro can serve JS.

### 2.4 Permissions in the shipped bundle

Zero. No notifications, no vibration, no storage. Everything else is explicitly blocked in
`app.json` so no transitive dependency can reintroduce one.

### 2.5 Motion rules

The client bans bouncy motion, so:

- **No springs.** `withSpring`, `stiffness`, `damping`, `Easing.bounce/elastic/back` are banned.
- **No overshoot.** Any transform scale above `1.0` is a bounce even under timing, so it is banned
  too. This deliberately contradicts the brief's "scale up to 1.08x then spring back" heart button:
  presses scale **down** to 0.97 and return. The client note wins.
- Entrances fade and rise with `Easing.out(Easing.cubic)`. Charts draw in once.
- The idle bulldog breathes between `0.985` and `1.0` over 2.6 s — slow enough to read as breathing,
  never as a bounce.

`tools/audit-motion.js` fails the build on every one of these.

---

## 3. Stack

| Concern | Choice |
|---|---|
| Framework | Expo SDK 54.0.8, React Native 0.81, TypeScript strict |
| Navigation | `expo-router` — tabs + stack for first-run |
| Storage | `expo-sqlite` behind a repository layer |
| State | React Context (`PetProvider`, `ThemeProvider`) + hooks |
| Icons | `lucide-react-native` |
| Drawing | `react-native-svg` — the bulldog, its outfits, and both charts |
| Animation | `react-native-reanimated`, timing only |
| Type | Fraunces (display) + Nunito (body), fetched at build time, bundled into the APK |

### 3.1 Deviation: charts are hand-drawn, not a chart library

The brief offers `victory-native` or `react-native-gifted-charts`. Neither ships:

- `victory-native` v37+ requires `@shopify/react-native-skia` — a large extra native dependency for
  two small charts.
- `react-native-gifted-charts` depends on `react-native-linear-gradient`, which is the bare-RN
  module rather than the Expo one, and is a known prebuild conflict in an Expo project.

Both add native build risk to a milestone whose entire purpose is a clean local AAB, and neither
lets me guarantee the no-overshoot rule inside its own animation code. The two charts needed here —
a stacked bar chart and a 1–5 line chart — are about 120 lines each in `react-native-svg`, which is
already a dependency of the icon library. They are built in `src/components/charts/`, share one
axis/scale helper, and animate with the project's own `useDrawIn`. Documented here rather than done
quietly.

### 3.2 Deviation: no `/backend` folder

The brief lists a FastAPI scaffold as "future-ready, not built/run in this milestone" and optional.
The actual forward-compatibility requirement is the repository pattern, which is met: every screen
talks to a repository, never to SQLite directly, so swapping in HTTP later touches only
`src/data/repositories/`. Shipping an unused, unrunnable Python folder inside the app repo would add
noise to a Play submission and nothing else. Skipped on purpose.

---

## 4. Design system — soft romantic minimalism

Cozy, warm, a little luxury, calm. Not childish, not neon, not cluttered.

### 4.1 Light palette

| Role | Value |
|---|---|
| Background | `#FBF7F2` warm white |
| Surface | `#FFFDFA` / cream `#F5EBDD` |
| Sunken | `#EFE1CE` soft beige |
| Primary accent | `#E7C9C6` powder pink (deep variant for text-on-light) |
| Secondary accent | `#B79C86` muted brown |
| Gold | `#D4B98C`, used sparingly |
| Text | `#3E332B` deep warm brown |
| Text muted | `#8A7C6E` taupe |

### 4.2 Dark palette

A warm charcoal ground, not a black invert; beige and gold lifted in saturation so they still read
as warm at low brightness. Every dark value is picked against the dark ground, never derived from
its light twin.

### 4.3 The heart button

The interface signature. A real heart **path** in SVG — not a rotated-square approximation — filled
in warm beige with the label beneath it. Reserved for primary actions only: the four care actions on
Home, and the primary call to action in the first-run flow. Filters, chips, sort toggles and back
buttons are plain rounded rectangles, or hearts would become noise.

Hearts are not scattered as decoration. The one exception is the mood scale, where the 1–5 rating is
five hearts — that is the rating control itself, not ornament, and it keeps the app off emoji.

### 4.4 Layout

Generous whitespace, 16–24 px radii, soft shadows, one purpose per screen. Content is capped at
640 px and the wardrobe grid moves 2 to 3 columns above a 700 px breakpoint, so a tablet gets a
layout rather than a stretched phone.

### 4.5 Icon and mascot

One original bulldog-head mark, generated from a single vector description in
`tools/generate-assets.js`. The launcher icon, the adaptive foreground, the splash mark, the
favicon, the in-app branding and the store feature graphic all come from that one description, and
the store icon is a byte copy of `assets/icon.png` so the listing and the build cannot drift.

---

## 5. Data model

SQLite, one file, created and migrated on first open (`src/data/db.ts`).

```
pet            id=1 singleton | name | variant | created_at | coins | xp
log_entry      id | kind (feed|walk|play|rest) | created_at | day (YYYY-MM-DD)
mood_entry     day PK | rating 1..5 | created_at
item_state     item_id PK | owned | favorite | equipped | acquired_at
quest_state    day + quest_id PK | claimed
settings       key PK | value          (theme mode, onboarding complete)
```

The item **catalog** is static content in `src/content/catalog.ts` (id, name, category, cost, slot,
colours). Only per-user state lives in the database, so adding items later is a content change and
never a migration.

### 5.1 Economy

- Care actions award Love Coins: feed 6, walk 8, play 7, rest 4.
- Each action has a cooldown of 30 minutes per kind. This is the only thing standing between the
  economy and a user tapping FEED two hundred times, and it makes the Diary charts mean something.
  A cooldown shows as a quiet countdown on the button, never as a paywall or a timer to skip.
- Quests pay 10 coins each on claim. Four per day, all deterministic — no randomised rewards, which
  keeps the app clearly outside Play's gambling and loot-box policy.
- XP: 10 per action. Level = `floor(xp / 100) + 1`.

### 5.2 Derived stats

Totals per action kind, longest care streak and current streak are computed from `log_entry` in
`src/domain/stats.ts`. They are never stored, so they cannot disagree with the log the charts draw.

---

## 6. Screens

1. **Welcome / first-run** (`/welcome` → `/setup/choose` → `/setup/name`)
   "WELCOME HOME" → choose one of six original coat variants → name your friend →
   "Your little world starts here." Runs once; afterwards the app opens on Home.

2. **Home** (`/(tabs)`)
   The bulldog in its equipped outfit, breathing. Name, level, XP to next level, coin balance.
   Four heart actions: FEED, WALK, PLAY, REST. Each one plays a short state change, writes a
   timestamped log entry and pays coins. Empty state before the first tap:
   "Say hello to [name] with your first heart tap."

3. **Diary** (`/(tabs)/diary`)
   Day / Week / Month toggle.
   - Chart 1: stacked bar chart, count of each care action per day.
   - Chart 2: mood line chart from manual 1–5 heart-scale check-ins (`/mood`).
   Loading, empty and error states, with retry on error. A window holding fewer than two mood
   readings shows a single-reading summary instead of a degenerate one-point line.

4. **Wardrobe & Shop** (`/(tabs)/wardrobe`)
   Grid by category (Clothes, Accessories, Toys, Decor) with search, category chips, sort by name /
   cost / owned, and a Favorites filter with its own empty state. Tapping an unowned item spends
   coins to unlock it; tapping an owned item equips or unequips it in its slot.

5. **Profile** (`/(tabs)/profile`)
   Name, level, coins, join date, owned and favourited counts, totals per action, current and
   longest streak. Settings: dark mode toggle, and "Reset everything" behind a confirmation sheet —
   the only destructive action in the app.

6. **Quests** (`/quests`, bonus)
   Four daily checklist items, completion computed from today's real log, coins claimed once per
   day per quest.

Plus `/mood` — the check-in sheet — and `/item/[itemId]` for the item detail with buy/equip/favourite.

---

## 7. Architecture

```
src/
  theme/        tokens.ts (the only hex literals in the project), ThemeProvider
  components/
    ui/         Text, Card, Button, HeartButton, Chip, Field, ConfirmSheet, Screen, states, motion
    bulldog/    Bulldog.tsx (SVG mascot + outfit layers), coat variants
    charts/     BarChart, LineChart, scale.ts
  content/      catalog.ts, variants.ts, quests.ts
  data/         db.ts, repositories/{pet,log,mood,item,quest,settings}Repository.ts
  domain/       types, dates, economy, stats, quests — pure functions, unit tested
  features/pet/ PetProvider — the one place UI reads and mutates pet state
  hooks/        useAsync (loading/empty/error), useLayout (responsive)
app/            expo-router routes only; screens stay thin
```

View components stay dumb; hooks and the provider own everything that talks to a repository.

---

## 8. Cross-cutting requirements

- Loading / empty / error on every data-driven screen, not just the easy ones.
- All state persists across restart: identity, coins, xp, items, logs, moods, quests, theme.
- Cold start tested in airplane mode (trivially true — there is no network layer).
- No dead ends: every empty state offers the action that fills it.
- Responsive: wardrobe reflows to three columns and charts widen on tablets.

---

## 9. Quality gates

`npm run verify` must be green before any build:

1. `tsc --noEmit` — strict TypeScript.
2. `node tools/audit-motion.js` — springs, overshoot, network calls, auth surfaces, restricted
   device APIs, emoji, hex colours outside the theme, and the `app.json` permission policy.
3. `jest` — domain logic (economy, stats, streaks, quests, dates) and UI smoke tests that assert
   each screen renders its states.

Then, per hard experience: **build the APK and walk every screen on the emulator.** A green suite
once hid a layout bug that erased every line of text on screen, so the audit carries a rule against
`flex: 1` on a screen container and the sign-off is visual, not just numeric.

---

## 10. Build pipeline

```
npm run fonts      # once — downloads Fraunces + Nunito into assets/fonts
npm run assets     # renders every PNG from the vector mascot description
npm run prebuild   # expo prebuild + tools/postprebuild.js
cd android && ./gradlew bundleRelease
```

`tools/postprebuild.js` re-applies, idempotently, everything that cannot live in `app.json`:
release signing from `release/keystore.properties`, a pinned ASCII `sdk.dir` (the NDK cannot compile
from this machine's Cyrillic user path), and the INTERNET-stripping release manifest.

JDK 21 comes from Android Studio's bundled `jbr`; the system JDK on this machine is 8 and cannot
build it.

### 10.1 Screenshots and demo

- `npm run shots` — installs the release APK on the emulator, walks the app, and writes Play-sized
  store screenshots to `release/store/`.
- `npm run demo` — records a screen capture of the full flow (first run, care actions, charts
  filling, a wardrobe purchase, profile stats) to `release/BulldogLife-demo.mp4`.

Both are scripted so they can be reproduced after any change, rather than captured by hand once.

---

## 11. Play readiness checklist

- [ ] Signed AAB, release key, key committed with the repo so it can be uploaded as-is
- [ ] `versionCode` 1, `versionName` 1.0.0, target SDK 36
- [ ] Zero permissions in the merged release manifest — verified by unzipping the AAB
- [ ] Data Safety: nothing collected, nothing shared, deletion available in-app
- [ ] Content rating: Everyone — no violence, no purchases, no user-generated content sharing
- [ ] Store listing icon byte-identical to `assets/icon.png`
- [ ] No mention of a privacy policy in the deliverables (client provides their own)
- [ ] `release/info.txt` filled per the client template, their policy line untouched

---

## 12. Out of scope

Open-world map and locations, mini-games, multiplayer and gifting, room decoration, cloud save,
accounts, any social feature. All belong to the larger concept, not this build.

---

## 13. Closing

Ends with a written assessment of the app's chances of passing Google Play review, section by
section against the policies that actually reject apps of this type.
