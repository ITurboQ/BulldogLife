# BULLDOG LIFE — delivery report and Google Play assessment

Version 1.0.0 (versionCode 1) · package `com.bulldoglife.app` · 28 August 2026

---

## 1. What was delivered

| Item | Where |
|---|---|
| Signed release bundle | `release/BulldogLife-1.0.0.aab` (56.4 MB) |
| Signed release APK (for sideloading and the scripts) | `release/BulldogLife-1.0.0.apk` |
| Signing key and passwords | `release/bulldoglife-release.keystore`, `release/keystore.properties` |
| Play listing texts | `release/info.txt` |
| Store icon (512), feature graphic (1024x500) | `release/store/` |
| Eight phone screenshots (1080x2400) | `release/store/screenshots/` |
| Demo recording of the full flow | `release/BulldogLife-demo.mp4` (100 s) |
| The plan the build followed | `PLAN.md` |

Six screens, all functional: first-run (welcome, coat, name), Home, Diary, Wardrobe, Profile, plus
Quests, the mood check-in and an item detail page. 23 wardrobe items, 6 coats, 4 care actions, 4
daily quests. No stubs, no placeholder screens, no seeded data.

---

## 2. What was actually verified, and how

Not "should work" — this is what was run.

| Check | Result |
|---|---|
| `tsc --noEmit`, TypeScript strict + `noUncheckedIndexedAccess` | clean |
| `tools/audit-motion.js` — 11 rules over 55 source files | clean |
| `jest` — 49 tests across domain and UI | all passing |
| Bundle signature (`jarsigner -verify`) | `jar verified`, certificate valid to 12 Jan 2054 |
| Permissions in the shipped APK (`aapt2 dump permissions`) | one entry, see §3.1 |
| `targetSdkVersion` | 36 |
| 16 KB page alignment of all 21 arm64 native libraries (`llvm-readelf`) | all `0x4000` |
| Walked screen by screen on a 1080x2400 emulator | every screen, both themes |

The emulator walk is the part that matters most, and it earned its place: the test suite was green
while four separate defects were still on screen.

### 2.1 Defects the emulator found that the suite did not

1. **Screens with `justifyContent` laid out wrong.** `Screen` applied the caller's layout to a
   container holding exactly one child, so `space-between` did nothing and the Welcome screen
   bunched at the top with dead space below it.
2. **The dog's face inverted in dark mode.** The brows, eyes and nose followed `colors.text`, which
   is near-white in the dark palette — drawn on the dog's own light coat, that produced a ghost
   face. The mascot's ink is now a fixed value, matching the app icon.
3. **Two wardrobe items rendered as blank tiles.** A `viewBox` with a large min-x drew nothing on
   Android; the bookshelf and the window light were the only two items living past x=110. The crop
   is now a `translate` on the artwork instead of a viewBox origin.
4. **Wardrobe thumbnails at wildly different scales**, because each slot's crop was a different
   size. Tightened per slot, with per-item boxes for the decor pieces.

None of these would have been caught by anything short of looking at the screen.

---

## 3. Google Play readiness, policy by policy

### 3.1 User Data / Data Safety — very strong

The shipped APK declares exactly one permission:

```
com.bulldoglife.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION
```

That is a signature-level permission AndroidX adds to every project for its own local broadcast
receivers. It grants access to nothing and is app-private. **There are no Android system
permissions at all** — no internet, no storage, no notifications, not even vibration.

`android.permission.INTERNET` is explicitly removed from the release manifest by
`tools/postprebuild.js`. The app is incapable of reaching the network at the OS level, so the Data
Safety declaration of "no data collected, no data shared" is not a claim a reviewer has to trust —
it is verifiable from the bundle. There are no third-party SDKs of any kind: no analytics, no ads,
no crash reporting.

Data deletion is available in-app (Profile → Your data → Reset everything), which satisfies the
deletion expectation without an account-deletion URL, because there are no accounts.

**Risk: very low.**

### 3.2 Privacy policy — the one hard blocker

Google Play requires a privacy policy URL in the Play Console **for every app**, including apps
that collect nothing. This is a Console field, not a code problem, and submission cannot proceed
without it.

Per instruction, no policy was written and none is included in this repository — the client is
providing their own (Nigeria). **Nothing else in this delivery blocks submission.** Everything the
policy needs to say is already true and documented in `release/info.txt`: no collection, no
sharing, no third parties, local storage only, deletion in-app.

**Action required by the client before submission.**

### 3.3 Monetisation and gambling — clean

No in-app purchases, no ads, no payments SDK, no external payment links. Love Coins are earned only
by caring for the dog at fixed, published rates and cannot be bought. Every reward in the app is a
constant — there is no randomness anywhere in `src/domain/economy.ts`, deliberately, so no part of
this is a loot mechanic. Play's Real-Money Gambling and loot-box disclosure policies do not engage.

**Risk: very low.**

### 3.4 Target API and technical requirements — met

- `targetSdkVersion` 36, above the API 35 floor for new apps.
- All 21 arm64 native libraries are 16 KB page aligned, verified with `llvm-readelf` — this is the
  requirement that started rejecting new submissions on 1 November 2025.
- Signed with a 2048-bit RSA key valid until January 2054, well past Play's 2033 minimum.
- AAB is 56.4 MB, far inside the limit.
- Portrait-only, declared; edge-to-edge enabled for Android 15+.

**Risk: very low.**

### 3.5 Store listing and metadata — clean

- The listing icon is rendered from the same vector description as the launcher icon
  (`tools/generate-assets.js`), so the two cannot drift — a common cause of "misleading listing"
  rejections.
- All eight screenshots are of the real running app, captured by walking it (`npm run shots`), not
  mockups and not composited. Every number visible in them is the result of the taps that produced
  it.
- Short description 76 characters, long description descriptive and free of superlatives, keyword
  stuffing, competitor names, and any claim the app does not deliver.
- No emoji anywhere in the app or the listing.

**Risk: low.**

### 3.6 Content rating — Everyone

No violence, no sexual content, no profanity, no user-generated content, no social features, no
purchases, no location sharing. The IARC questionnaire should return Everyone / PEGI 3.

**Risk: very low.** Note that the questionnaire still has to be completed in the Console.

### 3.7 Two decisions that need the client's input

**Target audience.** If the age range selected in the Console includes under-13, the app enters the
Designed for Families programme, which adds a self-certification step and a stricter content and
ads review. The app would pass — no ads, no data collection, age-appropriate content — but it is
extra review surface. Selecting 13+ is the faster path; a virtual pet app plausibly sits either way.

**Category.** `release/info.txt` proposes Games / Simulation, which is where users search for
virtual pets. Lifestyle is also defensible and skips the IARC games questionnaire. Games is the
better commercial choice.

### 3.8 The requirement that is not about the app at all

If the Play developer account is a **personal** account created after 13 November 2023, Google
requires a closed test with at least **12 testers running the app for 14 continuous days** before
production access is granted. This has nothing to do with the code and cannot be shortened. On an
organisation account, or a personal account older than that date, it does not apply.

This is, realistically, the longest pole in getting this app publicly listed.

---

## 4. Assessment

**Chance of passing review once submitted: high — I would put it around 90–95%.**

The reasoning, plainly:

What makes this app unusually safe for review is that the risky surfaces simply are not there. Most
rejections in this category come from a Data Safety form that disagrees with what the binary does,
an ad SDK that pulls in an advertising ID, a permission nobody can justify, a listing that promises
more than the app delivers, or a target API below the floor. This build has no network permission,
no SDKs, no accounts, no purchases, screenshots taken from the app itself, and a target API above
the requirement. A reviewer opening the bundle finds nothing to ask about.

The residual 5–10% is the ordinary noise of automated review: an occasional false positive on a
first submission from a new developer account, or a Data Safety form filled in inconsistently with
the listing text. Both are fixable in a day.

**What must happen before submission:**

1. **Supply the privacy policy URL** (client). This is the only blocker.
2. Complete the Data Safety form as "no data collected, no data shared" — the wording is already
   drafted in `release/info.txt`.
3. Complete the IARC content rating questionnaire.
4. Decide the target age range (§3.7) and the category.
5. If the developer account is a new personal one, budget for the 12-tester / 14-day closed test.

**What I would not change to get approved.** Nothing in the app is shaped around review — the
absence of network access, accounts, ads and randomised rewards is what the app actually is, and
that is why the compliance story is short.

---

## 5. Deviations from the original brief

Three, all deliberate and all recorded in `PLAN.md`:

| Brief said | Built | Why |
|---|---|---|
| Heart button scales to 1.08x and springs back | Presses scale **down** to 0.97, timing only, no spring | The client's note bans bouncy, springy motion and overrides the brief. Machine-enforced by `tools/audit-motion.js` |
| Charts via `victory-native` or `react-native-gifted-charts` | Two hand-built `react-native-svg` charts | Skia and `react-native-linear-gradient` are both native build risk in an Expo project whose deliverable is a clean local AAB, and neither library lets the no-overshoot rule be enforced inside its own animation code |
| Optional `/backend` FastAPI scaffold | Not included | The forward-compatibility requirement is the repository pattern, which is met. An unrunnable Python folder inside a Play submission adds noise and nothing else |

---

## 6. Known limitations

- **The screenshot and demo scripts are coordinate-driven.** They target a 1080x2400 screen and
  will need their taps adjusted if a layout moves. This is called out in both scripts.
- **The wardrobe is drawn, not photographed.** Twenty-three items in flat vector shapes is a
  deliberate art direction, not a placeholder, but it is a stylised look rather than a rich one.
- **One dog.** The data model has a single pet row by design; multiple pets would be a schema
  change, not a screen.
- **The keystore is committed**, because uploading without regenerating signing material was a
  delivery requirement. If this becomes a real listing, move to Play App Signing and treat this key
  as burned.
