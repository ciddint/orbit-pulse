// Game configuration, monetization settings, pure-skill orbs, leagues, and i18n

export const ADMOB_CONFIG = {
  // Set to false and replace IDs with your real AdMob Ad Unit IDs before Play Store release!
  testingMode: true,
  android: {
    // Official Google AdMob Test IDs (safe during development)
    bannerId: 'ca-app-pub-3940256099942544/6300978111',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712',
    rewardedId: 'ca-app-pub-3940256099942544/5224354917'
  },
  ios: {
    bannerId: 'ca-app-pub-3940256099942544/2934735716',
    interstitialId: 'ca-app-pub-3940256099942544/4411468910',
    rewardedId: 'ca-app-pub-3940256099942544/1712485313'
  },
  caps: {
    minGamesBetweenInterstitial: 3,
    minSecondsBetweenInterstitial: 45,
    minTotalGamesBeforeInterstitial: 5,
    minScoreForInterstitial: 5,
    skipInterstitialIfRewardedUsed: true,
    minScoreForRevive: 3
  },
  // Realistic benchmark eCPMs (USD per 1,000 impressions) for creator revenue simulation
  ecpmPresets: {
    TR: { label: 'Türkiye (TR)', banner: 0.25, interstitial: 2.2, rewarded: 4.5 },
    EU: { label: 'Avrupa (DE/FR/NL)', banner: 0.9, interstitial: 7.5, rewarded: 14.0 },
    US: { label: 'ABD / Global Tier-1', banner: 1.6, interstitial: 13.5, rewarded: 24.0 }
  }
};

export const STAGE_PALETTES = [
  { name: 'Cosmic Cyan', bgTop: '#060917', bgBottom: '#0f1730', accent: '#38f9d7', ring: '#4facfe', danger: '#ff4d6d' },
  { name: 'Synthwave', bgTop: '#120621', bgBottom: '#250c3d', accent: '#f72585', ring: '#7209b7', danger: '#ffbe0b' },
  { name: 'Solar Flare', bgTop: '#190b06', bgBottom: '#2e150b', accent: '#ff9e00', ring: '#ff5400', danger: '#00f5d4' },
  { name: 'Emerald Pulse', bgTop: '#041410', bgBottom: '#0a2920', accent: '#00f5a0', ring: '#00d9f5', danger: '#ff477e' },
  { name: 'Hyper Nova', bgTop: '#160512', bgBottom: '#2d0924', accent: '#ff3cac', ring: '#784ba0', danger: '#ffe600' }
];

// 100% pure-skill cosmetic orbs (zero pay-to-win stats; unlocked by score milestones or ads)
export const SKINS = [
  {
    id: 'plasma',
    name: { tr: 'Plazma Mavi', en: 'Plasma Cyan' },
    unlockScore: 0,
    color: '#38f9d7',
    core: '#ffffff',
    glow: 'rgba(56, 249, 215, 0.75)',
    trail: '#4facfe'
  },
  {
    id: 'solar',
    name: { tr: 'Güneş Altını', en: 'Solar Gold' },
    unlockScore: 15,
    color: '#ffd166',
    core: '#fff9e6',
    glow: 'rgba(255, 209, 102, 0.8)',
    trail: '#ff7b00'
  },
  {
    id: 'sakura',
    name: { tr: 'Sakura Nabız', en: 'Sakura Pulse' },
    unlockScore: 30,
    color: '#ff66b2',
    core: '#ffe6f2',
    glow: 'rgba(255, 102, 178, 0.8)',
    trail: '#c77dff'
  },
  {
    id: 'emerald',
    name: { tr: 'Zümrüt Nova', en: 'Emerald Nova' },
    unlockScore: 50,
    color: '#06d6a0',
    core: '#e6fff7',
    glow: 'rgba(6, 214, 160, 0.8)',
    trail: '#00bbf9'
  },
  {
    id: 'crimson',
    name: { tr: 'Kızıl Kuyruklu', en: 'Crimson Comet' },
    unlockScore: 80,
    color: '#ff4d6d',
    core: '#ffe5ec',
    glow: 'rgba(255, 77, 109, 0.85)',
    trail: '#ff9f1c'
  },
  {
    id: 'violet',
    name: { tr: 'Siber Mor', en: 'Cyber Violet' },
    unlockScore: 120,
    color: '#9d4edd',
    core: '#f3e8ff',
    glow: 'rgba(157, 78, 221, 0.85)',
    trail: '#00f5d4'
  },
  {
    id: 'prism',
    name: { tr: 'Prizma Gökkuşağı', en: 'Prism Rainbow' },
    unlockScore: 160,
    rainbow: true,
    color: '#ffffff',
    core: '#ffffff',
    glow: 'rgba(255, 255, 255, 0.85)',
    trail: '#38f9d7'
  },
  {
    id: 'eclipse',
    name: { tr: 'Kara Delik', en: 'Void Eclipse' },
    unlockScore: null,
    adUnlockRequired: 5,
    color: '#111827',
    core: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.95)',
    trail: '#a855f7'
  }
];

export const LEAGUES = [
  { id: 'bronze', minScore: 0, icon: '🥉', color: '#cd7f32', name: { tr: 'Bronz Yörünge', en: 'Bronze Orbit' } },
  { id: 'silver', minScore: 15, icon: '🥈', color: '#cbd5e1', name: { tr: 'Gümüş Nabız', en: 'Silver Pulse' } },
  { id: 'gold', minScore: 35, icon: '🥇', color: '#ffd166', name: { tr: 'Altın Yıldız', en: 'Gold Star' } },
  { id: 'emerald', minScore: 60, icon: '💠', color: '#06d6a0', name: { tr: 'Zümrüt Nebula', en: 'Emerald Nebula' } },
  { id: 'nova', minScore: 100, icon: '🌟', color: '#c77dff', name: { tr: 'Nova Ustası', en: 'Nova Master' } },
  { id: 'legend', minScore: 150, icon: '👑', color: '#ff4d6d', name: { tr: 'Kozmik Efsane', en: 'Cosmic Legend' } }
];

export const LEAGUE_RIVALS = [
  { name: 'AstroKaan', score: 220 },
  { name: 'Nebula_X', score: 175 },
  { name: 'VortexTR', score: 145 },
  { name: 'StarPulse', score: 118 },
  { name: 'NovaEce', score: 96 },
  { name: 'LunaDrift', score: 78 },
  { name: 'Krypton99', score: 62 },
  { name: 'HyperMert', score: 49 },
  { name: 'OrionAce', score: 38 },
  { name: 'CosmoDeniz', score: 29 },
  { name: 'SolarAlp', score: 22 },
  { name: 'OrbitBot', score: 16 },
  { name: 'PixelYigit', score: 11 },
  { name: 'SparkZey', score: 7 },
  { name: 'Rookie7', score: 5 }
];

export const I18N = {
  tr: {
    subtitle: 'TEK DOKUNUŞLA YÖRÜNGEDEN FIRLA',
    best: 'EN İYİ',
    play: 'OYNA',
    tapHint: 'HEDEF HİZALANINCA DOKUN',
    startShield: 'KALKANLA BAŞLA',
    shieldReady: 'KALKAN HAZIR',
    skinsNav: 'KÜRELER',
    leagueNav: 'LİG',
    skinsTitle: 'KOZMİK KÜRELER',
    reviveTitle: 'DEVAM ET?',
    reviveSub: '🛡 Kalkan + 3 Temiz Halka + Fever Desteği',
    reviveHookBest: '🔥 REKORUNA SADECE {n} PUAN KALDI!',
    reviveHookNewBest: '👑 YENİ REKOR TURU! SERİYİ SÜRDÜR!',
    reviveHookSkin: '✨ {name} KÜRESİNE {n} PUAN KALDI!',
    reviveGracePopup: '🛡 KALKAN + 3 TEMİZ HALKA!',
    watchContinue: 'REKLAM İZLE & DEVAM ET',
    noThanks: 'Hayır, teşekkürler',
    gameOver: 'OYUN BİTTİ',
    newBest: 'YENİ REKOR!',
    score: 'SKOR',
    playAgain: 'TEKRAR OYNA',
    home: 'ANA MENÜ',
    equipped: 'SEÇİLİ',
    equip: 'SEÇ',
    unlockAtScore: 'SKOR {n}',
    newOrbUnlocked: '✨ YENİ KÜRE AÇILDI: {name}!',
    revenueTitle: 'REKLAM GELİR PANELİ',
    revenueDesc: 'Test sırasında üretilen reklam gösterimleri ve bölge bazlı tahmini AdMob geliri (1.000 gösterim / eCPM).',
    adSimTitle: 'ÖDÜLLÜ REKLAM (SİMÜLASYON)',
    adSimInterstitial: 'GEÇİŞ REKLAMI (SİMÜLASYON)',
    adSimBody: 'Android APK/AAB oluşturduğunda burada gerçek Google AdMob videosu oynayacak.',
    adSimWait: 'Ödül için bekle:',
    adSimWaitInter: 'Kapatılabilir:',
    adSimReady: '✓ Hazır',
    adSimSkip: 'Kapat',
    adSimClaim: 'Ödülü Al',
    revSessionEst: 'Test Oturumu Tahmini',
    revDauLabel: 'Günlük Aktif Oyuncu (DAU)',
    revMonthlyEst: 'Tahmini Aylık Gelir',
    bannerLabel: 'AdMob Banner Alanı (320×50) — Güvenli Alt Şerit',
    fever: 'FEVER MODU!',
    perfect: 'MÜKEMMEL!',
    shieldSaved: 'KALKAN KURTARDI!',
    shieldPicked: 'KALKAN KAZANILDI!',
    privacyLink: 'Gizlilik Politikası',
    milestoneHit: 'HEDEF AŞILDI!',
    feverBanner: '🔥 FEVER 2x SKOR',
    lockNow: 'ŞİMDİ!',
    doubleSkip: '⚡ SÜPER SIÇRAMA!',
    nearMiss: '⚡ KIL PAYI!',
    warpGate: '⚡ HİPER GEÇİT!',
    bossShattered: '👑 ÇEKİRDEK PARÇALANDI!',
    gravityRing: 'ÇEKİM',
    recordLine: '👑 REKOR',
    challengeLine: '⚔️ HEDEF',
    challengeCleared: '🏆 MEYDAN OKUMA TAMAM!',
    challengeBanner: '⚔️ MEYDAN OKUMA: {n} SKORU GEÇ!',
    challengeBtn: '⚔️ MEYDAN OKU',
    challengeCopied: 'Meydan okuma linki kopyalandı!',
    leagueTitle: 'KOZMİK LİG',
    leagueYou: 'SEN',
    leagueNext: 'Üst lige {n} puan kaldı',
    leagueMax: 'Zirvedesin! Kozmik Efsane',
    nearChallenge: '⚔️ Meydan okumaya sadece {n} puan kaldı!',
    nearBest: '🔥 Yeni rekora sadece {n} puan kalmıştı!',
    nearSkinScore: '✨ {name} küresine sadece {n} puan kaldı!',
    nearLeague: '🏆 {name} ligine {n} puan kaldı!'
  },
  en: {
    subtitle: 'ONE-TAP ORBIT LAUNCHER',
    best: 'BEST',
    play: 'PLAY',
    tapHint: 'TAP WHEN AIM LOCKS ON TARGET',
    startShield: 'START WITH SHIELD',
    shieldReady: 'SHIELD ARMED',
    skinsNav: 'ORBS',
    leagueNav: 'LEAGUE',
    skinsTitle: 'COSMIC ORBS',
    reviveTitle: 'SECOND CHANCE?',
    reviveSub: '🛡 Shield + 3 Clean Rings + Fever Boost',
    reviveHookBest: '🔥 ONLY {n} PTS FROM YOUR BEST!',
    reviveHookNewBest: '👑 NEW BEST RUN! KEEP GOING!',
    reviveHookSkin: '✨ ONLY {n} PTS TO UNLOCK {name}!',
    reviveGracePopup: '🛡 SHIELD + 3 CLEAN RINGS!',
    watchContinue: 'WATCH AD & CONTINUE',
    noThanks: 'No thanks',
    gameOver: 'GAME OVER',
    newBest: 'NEW HIGH SCORE!',
    score: 'SCORE',
    playAgain: 'PLAY AGAIN',
    home: 'HOME',
    equipped: 'EQUIPPED',
    equip: 'EQUIP',
    unlockAtScore: 'SCORE {n}',
    newOrbUnlocked: '✨ NEW ORB UNLOCKED: {name}!',
    revenueTitle: 'AD REVENUE TELEMETRY',
    revenueDesc: 'Live ad impressions triggered during testing and estimated AdMob earnings by target market eCPM.',
    adSimTitle: 'REWARDED AD (SIMULATOR)',
    adSimInterstitial: 'INTERSTITIAL AD (SIMULATOR)',
    adSimBody: 'Once built with Capacitor for Android, real Google AdMob video ads will play here.',
    adSimWait: 'Reward in:',
    adSimWaitInter: 'Close in:',
    adSimReady: '✓ Ready',
    adSimSkip: 'Close',
    adSimClaim: 'Claim Reward',
    revSessionEst: 'Estimated Session Revenue',
    revDauLabel: 'Daily Active Users (DAU)',
    revMonthlyEst: 'Projected Monthly Revenue',
    bannerLabel: 'AdMob Banner Slot (320×50) — Policy-Safe Zone',
    fever: 'FEVER MODE!',
    perfect: 'PERFECT!',
    shieldSaved: 'SHIELD SAVED!',
    shieldPicked: 'SHIELD PICKED!',
    privacyLink: 'Privacy Policy',
    milestoneHit: 'MILESTONE!',
    feverBanner: '🔥 FEVER 2x SCORE',
    lockNow: 'LOCK!',
    doubleSkip: '⚡ DOUBLE SKIP!',
    nearMiss: '⚡ CLOSE CALL!',
    warpGate: '⚡ WARP GATE!',
    bossShattered: '👑 CORE SHATTERED!',
    gravityRing: 'GRAVITY',
    recordLine: '👑 BEST',
    challengeLine: '⚔️ TARGET',
    challengeCleared: '🏆 CHALLENGE CLEARED!',
    challengeBanner: '⚔️ CHALLENGE: BEAT SCORE {n}!',
    challengeBtn: '⚔️ CHALLENGE',
    challengeCopied: 'Challenge link copied!',
    leagueTitle: 'COSMIC LEAGUE',
    leagueYou: 'YOU',
    leagueNext: '{n} pts to next league',
    leagueMax: 'Top tier! Cosmic Legend',
    nearChallenge: '⚔️ Only {n} pts away from winning the Challenge!',
    nearBest: '🔥 Only {n} pts away from a New Best!',
    nearSkinScore: '✨ Only {n} pts away from {name}!',
    nearLeague: '🏆 {n} pts to reach {name}!'
  }
};
