// Game configuration, monetization settings, skins, missions, and i18n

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
    skipInterstitialIfRewardedUsed: true,
    minScoreForRevive: 3,
    minCoinsForDoubleReward: 2,
    shopAdCoinReward: 40,
    shopAdCooldownSeconds: 45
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

export const SKINS = [
  {
    id: 'plasma',
    name: { tr: 'Plazma Mavi', en: 'Plasma Cyan' },
    perkLabel: { tr: 'Dengeli Başlangıç', en: 'Balanced Starter' },
    perks: {},
    price: 0,
    color: '#38f9d7',
    core: '#ffffff',
    glow: 'rgba(56, 249, 215, 0.75)',
    trail: '#4facfe'
  },
  {
    id: 'solar',
    name: { tr: 'Güneş Altını', en: 'Solar Gold' },
    perkLabel: { tr: '🧲 12 sn Başlangıç Mıknatısı', en: '🧲 12s Start Magnet' },
    perks: { startMagnetSec: 12 },
    price: 280,
    color: '#ffd166',
    core: '#fff9e6',
    glow: 'rgba(255, 209, 102, 0.8)',
    trail: '#ff7b00'
  },
  {
    id: 'sakura',
    name: { tr: 'Sakura Nabız', en: 'Sakura Pulse' },
    perkLabel: { tr: '🎯 +%15 Geniş Yakalama', en: '🎯 +15% Capture Zone' },
    perks: { captureBonusPx: 6 },
    price: 500,
    color: '#ff66b2',
    core: '#ffe6f2',
    glow: 'rgba(255, 102, 178, 0.8)',
    trail: '#c77dff'
  },
  {
    id: 'emerald',
    name: { tr: 'Zümrüt Nova', en: 'Emerald Nova' },
    perkLabel: { tr: '🛡 +1 Başlangıç Kalkanı', en: '🛡 +1 Start Shield' },
    perks: { startShield: 1 },
    price: 800,
    color: '#06d6a0',
    core: '#e6fff7',
    glow: 'rgba(6, 214, 160, 0.8)',
    trail: '#00bbf9'
  },
  {
    id: 'crimson',
    name: { tr: 'Kızıl Kuyruklu', en: 'Crimson Comet' },
    perkLabel: { tr: '🔥 2 PERFECT ile FEVER', en: '🔥 2-Perfect FEVER' },
    perks: { feverThreshold: 2 },
    price: 1200,
    color: '#ff4d6d',
    core: '#ffe5ec',
    glow: 'rgba(255, 77, 109, 0.85)',
    trail: '#ff9f1c'
  },
  {
    id: 'violet',
    name: { tr: 'Siber Mor', en: 'Cyber Violet' },
    perkLabel: { tr: '💎 +%50 Kristal + 10sn Mıknatıs', en: '💎 +50% Gems + 10s Magnet' },
    perks: { gemMultiplier: 1.5, startMagnetSec: 10 },
    price: 1750,
    color: '#9d4edd',
    core: '#f3e8ff',
    glow: 'rgba(157, 78, 221, 0.85)',
    trail: '#00f5d4'
  },
  {
    id: 'prism',
    name: { tr: 'Prizma Gökkuşağı', en: 'Prism Rainbow' },
    perkLabel: { tr: '👑 Kalkan + 12sn Mıknatıs + 10sn Fever', en: '👑 Shield + 12s Magnet + 10s Fever' },
    perks: { startShield: 1, startMagnetSec: 12, feverDuration: 10 },
    price: 2800,
    rainbow: true,
    color: '#ffffff',
    core: '#ffffff',
    glow: 'rgba(255, 255, 255, 0.85)',
    trail: '#38f9d7'
  },
  {
    id: 'eclipse',
    name: { tr: 'Kara Delik', en: 'Void Eclipse' },
    perkLabel: { tr: '🕳 Kalkan + 2-Perfect FEVER + +3 Bariyer', en: '🕳 Shield + 2-Hit FEVER + +3 Smash' },
    perks: { startShield: 1, feverThreshold: 2, smashBonus: 3 },
    price: 0,
    adUnlockRequired: 10, // Unlockable purely by watching 10 rewarded ads!
    color: '#111827',
    core: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.95)',
    trail: '#a855f7'
  }
];

export const DAILY_REWARDS = [
  { day: 1, coins: 30 },
  { day: 2, coins: 50 },
  { day: 3, coins: 75 },
  { day: 4, coins: 100 },
  { day: 5, coins: 130 },
  { day: 6, coins: 175 },
  { day: 7, coins: 300, bonus: true }
];

export const DAILY_MASTER_CHEST_REWARD = 350;

export const DAILY_MISSIONS = [
  {
    id: 'play_25',
    type: 'gamesPlayed',
    target: 25,
    reward: 80,
    title: { tr: '25 oyun oyna', en: 'Play 25 games' }
  },
  {
    id: 'perfect_50',
    type: 'perfects',
    target: 50,
    reward: 120,
    title: { tr: 'Toplam 50 PERFECT atış yap', en: 'Land 50 PERFECT shots' }
  },
  {
    id: 'score_60',
    type: 'bestRunScore',
    target: 60,
    reward: 180,
    title: { tr: 'Tek oyunda 60 skora ulaş', en: 'Reach score 60 in one run' }
  },
  {
    id: 'coins_300',
    type: 'coinsCollected',
    target: 300,
    reward: 140,
    title: { tr: 'Toplam 300 enerji kristali topla', en: 'Collect 300 energy gems' }
  },
  {
    id: 'fever_8',
    type: 'feversTriggered',
    target: 8,
    reward: 200,
    title: { tr: '8 kez FEVER MODU aç', en: 'Trigger FEVER MODE 8 times' }
  }
];

export const I18N = {
  tr: {
    subtitle: 'TEK DOKUNUŞLA YÖRÜNGEDEN FIRLA',
    best: 'EN İYİ',
    play: 'OYNA',
    tapHint: 'HEDEF HİZALANINCA DOKUN',
    startShield: 'KALKANLA BAŞLA',
    shieldReady: 'KALKAN HAZIR',
    shop: 'MAĞAZA',
    missions: 'GÖREVLER',
    revenue: 'GELİR',
    reviveTitle: 'DEVAM ET?',
    reviveSub: 'Kalkan kazan & kaldığın yerden sürdür',
    watchContinue: 'REKLAM İZLE & DEVAM ET',
    noThanks: 'Hayır, teşekkürler',
    gameOver: 'OYUN BİTTİ',
    newBest: 'YENİ REKOR!',
    score: 'SKOR',
    gems: 'KRİSTAL',
    doubleGems: '2x KRİSTAL AL',
    doubledDone: '2x KRİSTAL ALINDI!',
    playAgain: 'TEKRAR OYNA',
    home: 'ANA MENÜ',
    shopTitle: 'KOSTÜM MAĞAZASI',
    freeCoinsBtn: 'REKLAM İZLE +40',
    equipped: 'SEÇİLİ',
    equip: 'SEÇ',
    buy: 'AL',
    watchUnlock: 'REKLAMLA AÇ',
    missionsTitle: 'GÜNLÜK GÖREVLER',
    claim: 'AL',
    claimed: 'ALINDI',
    revenueTitle: 'REKLAM GELİR PANELİ',
    revenueDesc: 'Test sırasında üretilen reklam gösterimleri ve bölge bazlı tahmini AdMob geliri (1.000 gösterim / eCPM).',
    adSimTitle: 'ÖDÜLLÜ REKLAM (SİMÜLASYON)',
    adSimInterstitial: 'GEÇİŞ REKLAMI (SİMÜLASYON)',
    adSimBody: 'Android APK/AAB oluşturduğunda burada gerçek Google AdMob videosu oynayacak.',
    adSimWait: 'Ödül için bekle:',
    adSimSkip: 'Kapat',
    adSimClaim: 'Ödülü Al',
    bannerLabel: 'AdMob Banner Alanı (320×50) — Güvenli Alt Şerit',
    fever: 'FEVER MODU!',
    perfect: 'MÜKEMMEL!',
    shieldSaved: 'KALKAN KURTARDI!',
    blockerSmash: 'BARİYER PARÇALANDI! +2',
    insufficientCoins: 'Yeterli kristal yok!',
    cooldownMsg: 'Biraz bekle:',
    dailyNav: 'HEDİYE',
    dailyTitle: '7 GÜNLÜK SERİ ÖDÜLÜ',
    dailySub: 'Her gün giriş yap, ödülleri katla!',
    dayLabel: 'GÜN',
    claimDaily2x: '2x ÖDÜL AL',
    claimDailyFree: 'Normal Al',
    dailyClaimedToday: 'Bugünkü ödül alındı! Yarın tekrar gel.',
    magnetActive: 'MIKNATIS AKTİF!',
    shieldPicked: 'KALKAN KAZANILDI!',
    privacyLink: 'Gizlilik Politikası',
    masterChestTitle: 'GÜNLÜK MASTER SANDIK',
    masterChestDesc: 'Tüm görevleri tamamla ve büyük ödülü aç!',
    masterChestClaim: 'SANDIĞI AÇ',
    masterChest2x: '2x SANDIK AÇ',
    milestoneHit: 'HEDEF AŞILDI!',
    activePerkPrefix: 'AKTİF GÜÇ',
    feverBanner: '🔥 FEVER 2x SKOR & KRİSTAL'
  },
  en: {
    subtitle: 'ONE-TAP ORBIT LAUNCHER',
    best: 'BEST',
    play: 'PLAY',
    tapHint: 'TAP WHEN AIM LOCKS ON TARGET',
    startShield: 'START WITH SHIELD',
    shieldReady: 'SHIELD ARMED',
    shop: 'SHOP',
    missions: 'MISSIONS',
    revenue: 'REVENUE',
    reviveTitle: 'SECOND CHANCE?',
    reviveSub: 'Get a shield & continue your run',
    watchContinue: 'WATCH AD & CONTINUE',
    noThanks: 'No thanks',
    gameOver: 'GAME OVER',
    newBest: 'NEW HIGH SCORE!',
    score: 'SCORE',
    gems: 'GEMS',
    doubleGems: 'GET 2x GEMS',
    doubledDone: '2x GEMS CLAIMED!',
    playAgain: 'PLAY AGAIN',
    home: 'HOME',
    shopTitle: 'ORB SKINS',
    freeCoinsBtn: 'WATCH AD +40',
    equipped: 'EQUIPPED',
    equip: 'EQUIP',
    buy: 'BUY',
    watchUnlock: 'WATCH TO UNLOCK',
    missionsTitle: 'DAILY MISSIONS',
    claim: 'CLAIM',
    claimed: 'DONE',
    revenueTitle: 'AD REVENUE TELEMETRY',
    revenueDesc: 'Live ad impressions triggered during testing and estimated AdMob earnings by target market eCPM.',
    adSimTitle: 'REWARDED AD (SIMULATOR)',
    adSimInterstitial: 'INTERSTITIAL AD (SIMULATOR)',
    adSimBody: 'Once built with Capacitor for Android, real Google AdMob video ads will play here.',
    adSimWait: 'Reward in:',
    adSimSkip: 'Close',
    adSimClaim: 'Claim Reward',
    bannerLabel: 'AdMob Banner Slot (320×50) — Policy-Safe Zone',
    fever: 'FEVER MODE!',
    perfect: 'PERFECT!',
    shieldSaved: 'SHIELD SAVED!',
    blockerSmash: 'SMASHED! +2',
    insufficientCoins: 'Not enough gems!',
    cooldownMsg: 'Cooldown:',
    dailyNav: 'DAILY',
    dailyTitle: '7-DAY LOGIN STREAK',
    dailySub: 'Return every day for bigger gem rewards!',
    dayLabel: 'DAY',
    claimDaily2x: 'CLAIM 2x REWARD',
    claimDailyFree: 'Claim Normal',
    dailyClaimedToday: 'Claimed for today! Come back tomorrow.',
    magnetActive: 'GEM MAGNET!',
    shieldPicked: 'SHIELD PICKED!',
    privacyLink: 'Privacy Policy',
    masterChestTitle: 'DAILY MASTER CHEST',
    masterChestDesc: 'Complete all 5 missions to unlock the mega reward!',
    masterChestClaim: 'OPEN CHEST',
    masterChest2x: 'OPEN 2x CHEST',
    milestoneHit: 'MILESTONE!',
    activePerkPrefix: 'ACTIVE BOOST',
    feverBanner: '🔥 FEVER 2x SCORE & GEMS'
  }
};
