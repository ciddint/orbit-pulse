# Orbit Pulse — Workspace Rules & Project Context

## 1. Project Identity & Goal
- **Name:** Orbit Pulse (`com.orbitpulse.arcade`)
- **Type:** Pure hyper-casual one-tap neon arcade mobile game (HTML5 Canvas + Capacitor 6 Android + Google AdMob monetization + Google Play In-App Updates).
- **Current Stage:** Live in **Google Play Console Closed Testing (`Closed testing - Alpha`)**. Production AdMob IDs and signed release keystore are configured. Routine gameplay/UX polish deploys to GitHub Pages web preview first, then ships to Play Store via manual `.aab` builds.

## 2. Live URLs & Repository
- **GitHub Repo:** `https://github.com/ciddint/orbit-pulse`
- **Live Web Game (GitHub Pages):** `https://ciddint.github.io/orbit-pulse/` (current cache-bust query: `?v=21`)
- **Live Privacy Policy:** `https://ciddint.github.io/orbit-pulse/privacy.html`
- **Live `app-ads.txt`:** `https://ciddint.github.io/orbit-pulse/app-ads.txt`
- **Google Play Console App:** `com.orbitpulse.arcade` (App ID `4974856603526213403`, Developer ID `7186610435116280915`)
- **Closed Testing Google Group:** `orbit-pulse-arcade-testers@googlegroups.com`

## 3. Working Rules & User Preferences
- **Language:** Always respond to the user in **Turkish**.
- **Web-Only Updates by Default:** Do **NOT** trigger Android APK/AAB builds on routine updates. `.github/workflows/build-android.yml` is intentionally `workflow_dispatch` (manual only). Every push to `main` deploys `www/` to GitHub Pages via `.github/workflows/deploy-pages.yml`.
- **Android Build Only When Requested:** Only run `gh workflow run build-android.yml --repo ciddint/orbit-pulse --ref main` when the user explicitly asks for a new APK or AAB build. Always bump `versionCode`/`versionName` in `android/app/build.gradle` (and `version` in `package.json`), run `npx.cmd cap sync android`, and push the updated `android/` files explicitly before building.
- **Keep Web-Only Debug/Cheat Code Out of Android:** The web-only secret orb unlock code in `www/js/main.js` is guarded by `!window.Capacitor?.isNativePlatform?.()`. Avoid bundling web-only `?v=21` changes into Android unless you intend to keep or remove that secret code.
- **Windows Toolchain Quirks:**
  - PowerShell 5.1 blocks `npm.ps1` — always use `npm.cmd` and `npx.cmd`, and use `;` (not `&&`/`||`).
  - `git.exe` is NOT installed on this machine; `gh.exe` IS installed and authenticated as **`ciddint`** at:
    `C:\Users\cem\AppData\Local\Microsoft\WinGet\Packages\GitHub.cli_Microsoft.Winget.Source_8wekyb3d8bbwe\bin\gh.exe`
  - **Deploy changes to GitHub:** Run `node scripts/push-web.mjs "commit message" <explicit_file_paths...>` (uses `gh auth token` + GitHub Git Data API). Passing explicit paths is recommended to avoid re-uploading large assets. Note: `scripts/push-web.mjs` skips `android/` during full scans, so pass explicit paths when updating `android/` files.
  - **Local Preview Server:** Run `node dev-server.mjs` and open `http://127.0.0.1:5173`.
  - **GitHub Pages Glitch Note:** If a push-triggered `deploy-pages.yml` run fails transiently with `No artifacts named "github-pages" were found`, trigger a fresh `gh workflow run deploy-pages.yml --repo ciddint/orbit-pulse`.

## 4. Architecture & Key Files
- `www/index.html` — Mobile 9:16 shell, HUD, Home, Revive, Game Over, Orbs Gallery modal, in-app Privacy Policy modal, Ad Simulator, and 320×50 bottom banner slot (`?v=21`).
- `www/css/style.css` — Responsive neon cosmic dark UI, Fever animations (low-end mobile friendly, reduced blur/shadow cost).
- `www/js/config.js` — `ADMOB_CONFIG` (production IDs, `testingMode: false`, `enableBanner: true`, `enableInterstitial: false`), `STAGE_PALETTES`, 4 `SKINS` (pure cosmetic score-unlocked orbs), and `I18N` (TR/EN).
- `www/js/game.js` — 60fps Canvas engine: one-tap orbit launch, aim-beam lock, fast start, subtle aim-assist planet pull, wider capture radius, PERFECT combos, FEVER 2x mode with vibration (`navigator.vibrate`), moving/blocker rings, performance tuning for older phones (`DPR <= 1.5`, no heavy `shadowBlur`).
- `www/js/audio.js` — Zero-dependency Web Audio API synthesizer + background music (separate SFX and music mute toggles) + smooth cosmic power-down `playCrash()`.
- `www/js/adService.js` — Unified Capacitor `@capacitor-community/admob@6.2.0` + browser ad simulator.
- `www/js/appUpdate.js` — Google Play In-App Updates service via `@capawesome/capacitor-app-update@6.1.0` (native Android only; immediate update preferred with flexible update fallback and deferred apply on Game Over/Home).
- `www/js/storage.js` — `localStorage` persistence (`orbit_pulse_save_v1`) for high score, total games, unlocked/equipped orbs (`plasma`, `violet`, `prism`, `eclipse`), language, audio/music mutes, and ad telemetry.
- `www/js/main.js` — App controller, Orbs gallery, in-app Privacy modal, Revive countdown, `AppUpdateService` integration, keyboard controls (`Space`/`ArrowUp`), and web-only secret code (`orbit` or `Ctrl+Shift+U` to unlock all orbs).
- `www/privacy.html` & `www/app-ads.txt` — Bilingual privacy policy & AdMob verification (`pub-7064726414692689`).
- `android/` — Capacitor 6 Android project (`minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`, current `versionCode 4`, `versionName "1.0.2"`).
- `scripts/push-web.mjs` — GitHub Git Data API uploader (replaces `git push`).
- `.github/workflows/deploy-pages.yml` — Automatic GitHub Pages deployment for `www/`.
- `.github/workflows/build-android.yml` — Manual `workflow_dispatch` Android Debug APK & Signed Release AAB builder.
- `builds/` — Local downloaded release AAB copies (ignored by `push-web.mjs`, do not commit).
- `store-kit/` & `MONETIZATION_AND_LAUNCH.md` — Store graphics, ASO metadata, and launch documentation.

## 5. Current Feature, Monetization & Release State
- **Pure Skill Hyper-Casual Design:** Gems/coins, shop perks, daily missions, master chest, 7-day streak, league, and revenue panel were removed. Only **4 cosmetic score-unlocked orbs** remain, each changing the background & planet design:
  - `plasma` (`0`): Plazma Mavi / Plasma Cyan (`cosmos`)
  - `violet` (`200`): Siber Mor / Cyber Violet (`cyber`)
  - `prism` (`500`): Prizma Gökkuşağı / Prism Rainbow (`prism`)
  - `eclipse` (`1000`): Kara Delik / Void Eclipse (`eclipse`)
- **Production AdMob (`testingMode: false`, `initializeForTesting: false`):**
  - App ID (`android/app/src/main/res/values/strings.xml`): `ca-app-pub-7064726414692689~3673220228`
  - Android Banner (`enableBanner: true`): `ca-app-pub-7064726414692689/7420893540`
  - Android Rewarded (Revive only): `ca-app-pub-7064726414692689/3963709311`
  - Android Interstitial: **disabled for v1.0 launch** (`enableInterstitial: false`; test ID remains unused in config).
  - `www/app-ads.txt`: `google.com, pub-7064726414692689, DIRECT, f08c47fec0942fa0`
- **Google Play Release Status (`Closed testing - Alpha`, `Managed publishing off`):**
  - **`3 (1.0.1)`** — Approved & live (`Available to selected testers`, Dec 13, 2026). Includes fast start, FEVER vibration, low-end perf optimization, 200/500/1000 orb unlocks, aim-assist/larger capture, and cosmic power-down crash SFX.
  - **`4 (1.0.2)`** — Signed AAB built (Run `49028512991`, commit `217bf9e34299053d267ecb848b87639e62507be9`) and submitted to `Closed testing - Alpha` review on Dec 13, 2026. Adds Google Play In-App Updates (`@capawesome/capacitor-app-update@6.1.0`). Check Play Console to confirm whether review has completed and `4 (1.0.2)` is live.
- **Latest Web-Only Commit (`?v=21`):**
  - Commit `77ffe392a4b7026582bc6fdda78afae804219ff4` (Pages Run `50522206286` `success`): Added web-only secret code (`orbit` typed sequentially, Turkish Q safe, or `Ctrl+Shift+U`) to unlock all 4 orbs in `localStorage`. Not synced to Android.

## 6. Next Steps / Notes
1. Confirm `4 (1.0.2)` finished review on Google Play Console and monitor the 14-day Closed Testing requirement (~12+ testers) before applying for Production access.
2. Decide whether to keep or remove the web-only secret code (`orbit` / `Ctrl+Shift+U`) before the next Android build.
3. For any future Android update: bump `versionCode`/`versionName` in `android/app/build.gradle` and `package.json`, run `npx.cmd cap sync android`, push changed files to `main`, run `build-android.yml`, download `orbit-pulse-release-aab`, and upload in Play Console (browser automation cannot upload files directly on `play.google.com`).
4. Note: `www/js/config.js` still keeps an unused test `interstitialId` (disabled via `enableInterstitial: false`). Replace it with a real AdMob Interstitial unit ID before ever enabling interstitials.
