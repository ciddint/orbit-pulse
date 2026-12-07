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
    minTotalGamesBeforeInterstitial: 5,
    minScoreForInterstitial: 5,
    skipInterstitialIfRewardedUsed: true,
    minScoreForRevive: 3,
    minCoinsForDoubleReward: 2,
    shopAdCoinReward: 40,
    shopAdCooldownSeconds: 45,
    headstartCost: 50,
    headstartRings: 8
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
    id: 'play',
    type: 'gamesPlayed',
    baseTarget: 35,
    weekTargetStep: 10,
    baseReward: 80,
    weekRewardStep: 20,
    title: { tr: '{t} oyun oyna', en: 'Play {t} games' }
  },
  {
    id: 'perfect',
    type: 'perfects',
    baseTarget: 80,
    weekTargetStep: 25,
    baseReward: 120,
    weekRewardStep: 30,
    title: { tr: 'Toplam {t} PERFECT atış yap', en: 'Land {t} PERFECT shots' }
  },
  {
    id: 'score',
    type: 'bestRunScore',
    baseTarget: 85,
    weekTargetStep: 20,
    baseReward: 180,
    weekRewardStep: 40,
    title: { tr: 'Tek oyunda {t} skora ulaş', en: 'Reach score {t} in one run' }
  },
  {
    id: 'coins',
    type: 'coinsCollected',
    baseTarget: 450,
    weekTargetStep: 150,
    baseReward: 140,
    weekRewardStep: 35,
    title: { tr: 'Toplam {t} enerji kristali topla', en: 'Collect {t} energy gems' }
  },
  {
    id: 'fever',
    type: 'feversTriggered',
    baseTarget: 12,
    weekTargetStep: 4,
    baseReward: 200,
    weekRewardStep: 45,
    title: { tr: '{t} kez FEVER MODU aç', en: 'Trigger FEVER MODE {t} times' }
  }
];

export function getMissionSpec(mission, week = 1) {
  const w = Math.max(0, Math.min(9, Math.floor(week) - 1));
  return {
    target: mission.baseTarget + w * mission.weekTargetStep,
    reward: mission.baseReward + w * mission.weekRewardStep
  };
}

export function getMasterChestReward(week = 1) {
  const w = Math.max(0, Math.min(9, Math.floor(week) - 1));
  return DAILY_MASTER_CHEST_REWARD + w * 75;
}

export const UPGRADES = [
  {
    id: 'feverDur',
    icon: '🔥',
    costs: [120, 240, 420, 680, 1000],
    name: { tr: 'Fever Çekirdeği', en: 'Fever Core' },
    desc: { tr: 'Seviye başına +0.4sn FEVER süresi', en: '+0.4s FEVER duration per level' }
  },
  {
    id: 'magnetPower',
    icon: '🧲',
    costs: [120, 240, 420, 680, 1000],
    name: { tr: 'Kristal Çekimi', en: 'Gem Tractor' },
    desc: { tr: 'Seviye başına +22px çekim & +%10 kristal şansı', en: '+22px pull & +10% gem spawn per level' }
  },
  {
    id: 'captureZone',
    icon: '🎯',
    costs: [150, 300, 500, 780, 1150],
    name: { tr: 'Yakalama Alanı', en: 'Orbit Stabilizer' },
    desc: { tr: 'Seviye başına +1.8px daha geniş halka yakalama', en: '+1.8px wider ring capture per level' }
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
    masterChestDesc: 'Tüm 5 günlük görevi tamamla ve büyük ödülü aç!',
    masterChestClaim: 'SANDIĞI AÇ',
    masterChest2x: '2x SANDIK AÇ',
    missionWeekBadge: 'HAFTA {w} • {d}/7 GÜN',
    missionWeekMaxBadge: 'HAFTA {w} • MAKS ZORLUK',
    missionWeekHint: '7 gün tüm görevleri tamamla → Hafta {next} daha zor görevler & yüksek ödüller açılır!',
    missionWeekNextUnlocked: '🔥 Hafta {w} açıldı! Yarın yeni zorluk başlıyor!',
    milestoneHit: 'HEDEF AŞILDI!',
    activePerkPrefix: 'AKTİF GÜÇ',
    feverBanner: '🔥 FEVER 2x SKOR & KRİSTAL',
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
    tabSkins: '✨ KOSTÜMLER',
    tabLab: '🧪 LABORATUVAR',
    labUpgrade: 'GELİŞTİR',
    labMax: 'MAKS',
    labTitle: 'YÖRÜNGE LABORATUVARI',
    headstartBtn: 'WARP +8',
    headstartArmed: 'WARP HAZIR',
    leagueTitle: 'KOZMİK LİG',
    leagueYou: 'SEN',
    leagueNext: 'Üst lige {n} puan kaldı',
    leagueMax: 'Zirvedesin! Kozmik Efsane',
    luckyTrialBtn: '🎁 1 TUR ÜCRETSİZ DENE:',
    luckyTrialActive: '🎁 DENEME AKTİF:',
    tierBronze: 'BRONZ',
    tierSilver: 'GÜMÜŞ',
    tierGold: 'ALTIN',
    tierMax: 'TAMAMLANDI',
    nearChallenge: '⚔️ Meydan okumaya sadece {n} puan kaldı!',
    nearBest: '🔥 Yeni rekora sadece {n} puan kalmıştı!',
    nearSkin: '✨ {name} kostümüne {n} ◆ kaldı!',
    nearMission: '🎯 "{title}" görevine çok az kaldı ({cur}/{tgt})!'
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
    masterChestDesc: 'Complete all 5 daily missions to unlock the mega reward!',
    masterChestClaim: 'OPEN CHEST',
    masterChest2x: 'OPEN 2x CHEST',
    missionWeekBadge: 'WEEK {w} • DAY {d}/7',
    missionWeekMaxBadge: 'WEEK {w} • MAX TIER',
    missionWeekHint: 'Clear all 5 missions on 7 days → Unlock Week {next} harder targets & bigger rewards!',
    missionWeekNextUnlocked: '🔥 Week {w} unlocked! Higher targets start tomorrow!',
    milestoneHit: 'MILESTONE!',
    activePerkPrefix: 'ACTIVE BOOST',
    feverBanner: '🔥 FEVER 2x SCORE & GEMS',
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
    tabSkins: '✨ SKINS',
    tabLab: '🧪 ORBIT LAB',
    labUpgrade: 'UPGRADE',
    labMax: 'MAX',
    labTitle: 'ORBIT LAB MODULES',
    headstartBtn: 'WARP +8',
    headstartArmed: 'WARP ARMED',
    leagueTitle: 'COSMIC LEAGUE',
    leagueYou: 'YOU',
    leagueNext: '{n} pts to next league',
    leagueMax: 'Top tier! Cosmic Legend',
    luckyTrialBtn: '🎁 FREE 1-RUN TRIAL:',
    luckyTrialActive: '🎁 TRIAL ACTIVE:',
    tierBronze: 'BRONZE',
    tierSilver: 'SILVER',
    tierGold: 'GOLD',
    tierMax: 'MASTERED',
    nearChallenge: '⚔️ Only {n} pts away from winning the Challenge!',
    nearBest: '🔥 Only {n} pts away from a New Best!',
    nearSkin: '✨ Only {n} ◆ away from {name}!',
    nearMission: '🎯 Almost done: "{title}" ({cur}/{tgt})!'
  }
};
