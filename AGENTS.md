# Orbit Pulse — Antigravity Workspace Rules & Project Context

## 1. Project Identity & Goal
- **Name:** Orbit Pulse (`com.orbitpulse.arcade`)
- **Type:** One-tap hyper-casual neon arcade mobile game (HTML5 Canvas + Capacitor Android + Google AdMob monetization).
- **Primary Goal:** Polish gameplay, retention, and AdMob monetization on the live web version first, then publish the signed `.aab` to Google Play Store.

## 2. Live URLs & Repository
- **GitHub Repo:** `https://github.com/ciddint/orbit-pulse`
- **Live Web Game (GitHub Pages):** `https://ciddint.github.io/orbit-pulse/`
- **Live Privacy Policy:** `https://ciddint.github.io/orbit-pulse/privacy.html`
- **Live `app-ads.txt`:** `https://ciddint.github.io/orbit-pulse/app-ads.txt`
- **Latest Beta APK Release:** `https://github.com/ciddint/orbit-pulse/releases/tag/v1.0.0-beta`

## 3. Working Rules & User Preferences
- **Language:** Always respond to the user in **Turkish**.
- **Web-Only Updates by Default:** Do **NOT** trigger Android APK/AAB builds on routine updates. `.github/workflows/build-android.yml` is intentionally set to `workflow_dispatch` (manual only). Every push to `main` automatically deploys `www/` to GitHub Pages in ~20 seconds via `.github/workflows/deploy-pages.yml`.
- **Android Build Only When Requested:** Only run `gh workflow run build-android.yml --repo ciddint/orbit-pulse` when the user explicitly asks for a new APK or AAB build (always run `npx.cmd cap sync android` first if `www/` changed).
- **Windows Toolchain Quirks:**
  - PowerShell blocks `npm.ps1` — always use `npm.cmd` and `npx.cmd`.
  - `git.exe` is NOT installed on this machine; `gh.exe` IS installed and authenticated as **`ciddint`** at:
    `C:\Users\cem\AppData\Local\Microsoft\WinGet\Packages\GitHub.cli_Microsoft.Winget.Source_8wekyb3d8bbwe\bin\gh.exe`
  - **Deploy changes to GitHub:** Run `node scripts/push-web.mjs "your commit message"` (uses `gh auth token` + GitHub Git Data API).
  - **Local Preview Server:** Run `node dev-server.mjs` and open `http://127.0.0.1:5173`.

## 4. Architecture & Key Files
- `www/index.html` — Mobile 9:16 shell, HUD, Home, Revive, Game Over, Shop, Missions + Master Chest, 7-Day Daily Streak, Revenue Panel, Ad Simulator, and 320×50 bottom banner slot.
- `www/css/style.css` — Responsive neon cosmic dark UI, Fever pulse border/banner animations, thin custom scrollbars.
- `www/js/config.js` — `ADMOB_CONFIG` (currently `testingMode: true` with Google Test IDs), `STAGE_PALETTES`, `SKINS` (with `perks`), `DAILY_REWARDS`, `DAILY_MASTER_CHEST_REWARD`, `DAILY_MISSIONS`, `I18N` (TR/EN).
- `www/js/game.js` — 60fps Canvas engine: one-tap orbit launch, aim beam lock, PERFECT combos, high-dopamine FEVER 2x, stackable shield charges (`shieldCharges`), Magnet & Shield power-ups, moving/unstable/blocker rings, score milestones (`10..150`), and `navigator.vibrate` haptics.
- `www/js/audio.js` — Zero-dependency Web Audio API procedural sound synthesizer (`playFever`, `playFeverExtend`, `playPerfect`, etc.).
- `www/js/adService.js` — Unified Capacitor `@capacitor-community/admob` + browser ad simulator + TR/EU/US eCPM telemetry.
- `www/js/storage.js` — `localStorage` persistence (`orbit_pulse_save_v1`) with daily mission/streak resets and save migration guards.
- `www/js/main.js` — UI bindings, Shop perks, Missions + Master Chest, Daily Streak, Revenue calculator.
- `www/privacy.html` & `www/app-ads.txt` — Bilingual Google Play privacy policy & AdMob verification file.
- `android/` — Generated Capacitor Android project (`APPLICATION_ID`, `AD_ID`, `VIBRATE`, portrait lock, custom 9:16 splash screens, padded adaptive icons).
- `store-kit/` — Play Store `512×512` icon, `1024×500` feature graphic, `1080×1920` splash cover, EN/TR ASO listings, Data Safety answers, viral Shorts/TikTok scripts.
- `MONETIZATION_AND_LAUNCH.md` — Full AdMob + Google Play release & growth guide.

## 5. Current Feature & Balance State
- **High-Dopamine FEVER 2x:** True 2x score & 2x gems, 95ms hit-stop, sub-bass + ascending arp audio, double shockwaves + 42 confetti sparks, neon speedlines, pulsing gold-magenta canvas & CSS frame, live HUD countdown banner, 140px auto-magnet, and `+1.2s` duration extension on every FEVER PERFECT shot.
- **8 Perked Skins:**
  - `plasma` (`0 ◆`): Balanced starter
  - `solar` (`280 ◆`): 12s Start Magnet
  - `sakura` (`500 ◆`): +15% Capture Zone (`+6px`)
  - `emerald` (`800 ◆`): +1 Start Shield (stacks with ad shield to `🛡×2`)
  - `crimson` (`1200 ◆`): 2-Perfect FEVER threshold
  - `violet` (`1750 ◆`): +50% Gems + 10s Start Magnet
  - `prism` (`2800 ◆`): +1 Shield + 12s Magnet + 10s Fever
  - `eclipse` (`10 Rewarded Ads`): +1 Shield + 2-Perfect FEVER + +3 Smash bonus
- **Shop Free Gems Ad:** `+40 ◆` with 45s cooldown.
- **Hard 5-Mission Daily Ladder + Master Chest:** 25 games (`+80 ◆`), 50 PERFECTs (`+120 ◆`), score 60 in one run (`+180 ◆`), 300 gems (`+140 ◆`), 8 FEVERs (`+200 ◆`), plus **Daily Master Chest** (`+350 ◆` normal / `+700 ◆` via rewarded ad).
- **7-Day Login Streak:** `30 -> 300 ◆` with 2x rewarded ad option.

## 6. Remaining Production Launch Steps
1. Create Google AdMob app + 3 ad units (Banner, Interstitial, Rewarded).
2. Replace test IDs in `android/app/src/main/res/values/strings.xml` (`admob_app_id`), `www/js/config.js` (`ADMOB_CONFIG` + `testingMode: false`), `capacitor.config.json` (`initializeForTesting: false`), and `www/app-ads.txt` (`pub-...`).
3. Configure GitHub release keystore secrets (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`), run `build-android.yml` manually to get signed `.aab`, and submit to Google Play Console.
