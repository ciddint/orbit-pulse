// Game configuration, monetization settings, pure-skill orbs, and i18n

export const ADMOB_CONFIG = {
  // Production Google AdMob IDs for Google Play release
  testingMode: false,
  android: {
    bannerId: 'ca-app-pub-7064726414692689/7420893540',
    interstitialId: 'ca-app-pub-3940256099942544/1033173712', // Disabled for v1.0 (enableInterstitial: false)
    rewardedId: 'ca-app-pub-7064726414692689/3963709311'
  },
  ios: {
    bannerId: 'ca-app-pub-3940256099942544/2934735716',
    interstitialId: 'ca-app-pub-3940256099942544/4411468910',
    rewardedId: 'ca-app-pub-3940256099942544/1712485313'
  },
  caps: {
    enableBanner: true,
    enableInterstitial: false, // Disabled for v1.0 launch: zero forced full-screen ads!
    minGamesBetweenInterstitial: 3,
    minSecondsBetweenInterstitial: 45,
    minTotalGamesBeforeInterstitial: 5,
    minScoreForInterstitial: 8,
    skipInterstitialIfRewardedUsed: true,
    minScoreForRevive: 4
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

// 4 Prestige Cosmetic Orbs — each transforms the playfield background & planet architecture
export const SKINS = [
  {
    id: 'plasma',
    name: { tr: 'Plazma Mavi', en: 'Plasma Cyan' },
    theme: 'cosmos',
    themeLabel: { tr: '🌌 Kozmik Uzay & Neon Gezegenler', en: '🌌 Cosmic Space & Neon Planets' },
    unlockScore: 0,
    color: '#38f9d7',
    core: '#ffffff',
    glow: 'rgba(56, 249, 215, 0.75)',
    trail: '#4facfe'
  },
  {
    id: 'violet',
    name: { tr: 'Siber Mor', en: 'Cyber Violet' },
    theme: 'cyber',
    themeLabel: { tr: '🪐 Neon Halkalı Gezegenler & Synthwave', en: '🪐 Neon Ringed Planets & Synthwave' },
    unlockScore: 50,
    color: '#9d4edd',
    core: '#f3e8ff',
    glow: 'rgba(157, 78, 221, 0.85)',
    trail: '#00f5d4'
  },
  {
    id: 'prism',
    name: { tr: 'Prizma Gökkuşağı', en: 'Prism Rainbow' },
    theme: 'prism',
    themeLabel: { tr: '✨ İnci Gezegenler & Prizma Nebulası', en: '✨ Pearl Planets & Prism Nebula' },
    unlockScore: 250,
    rainbow: true,
    color: '#ffffff',
    core: '#ffffff',
    glow: 'rgba(255, 255, 255, 0.85)',
    trail: '#38f9d7'
  },
  {
    id: 'eclipse',
    name: { tr: 'Kara Delik', en: 'Void Eclipse' },
    theme: 'eclipse',
    themeLabel: { tr: '🕳 Olay Ufku & Kara Delik Gezegenler', en: '🕳 Event Horizon & Singularity Planets' },
    unlockScore: 750,
    color: '#111827',
    core: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.95)',
    trail: '#a855f7'
  }
];

export const I18N = {
  tr: {
    subtitle: 'TEK DOKUNUŞLA YÖRÜNGEDEN FIRLA',
    best: 'EN İYİ',
    play: 'OYNA',
    guideHint: '“ŞİMDİ” YAZINCA DOKUN',
    rings: 'GEZEGEN',
    perfectHits: 'MÜKEMMEL',
    longestCombo: 'EN UZUN SERİ',
    stats: 'İstatistikler',
    close: 'Kapat',
    runCount: 'Kaydedilen tur',
    endedAfter: 'Tur bittiğinde ulaşılan gezegen sayısı',
    miss: 'Iska',
    blocker: 'Engele çarpma',
    timeout: 'Süre doldu',
    statsNote: 'Bu özet, bu sürümden itibaren bu tarayıcıda tamamlanan turları kapsar.',
    progress: '{name} için rekor hedefi',
    tapHint: 'HEDEF HİZALANINCA DOKUN',
    startShield: 'KALKANLA BAŞLA',
    shieldReady: 'KALKAN HAZIR',
    skinsNav: 'KÜRELER',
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
    adSimTitle: 'ÖDÜLLÜ REKLAM (SİMÜLASYON)',
    adSimInterstitial: 'GEÇİŞ REKLAMI (SİMÜLASYON)',
    adSimBody: 'Android APK/AAB oluşturduğunda burada gerçek Google AdMob videosu oynayacak.',
    adSimWait: 'Ödül için bekle:',
    adSimWaitInter: 'Kapatılabilir:',
    adSimReady: '✓ Hazır',
    adSimSkip: 'Kapat',
    adSimClaim: 'Ödülü Al',
    bannerLabel: 'AdMob Banner Alanı (320×50) — Güvenli Alt Şerit',
    fever: 'FEVER MODU!',
    perfect: 'MÜKEMMEL!',
    bullseye: '🎯 TAM MERKEZ!',
    hypeGreat: 'SÜPER!',
    hypeUnstoppable: '⚡ DURDURULAMAZ!',
    hypeGodlike: '🌌 EFSANEVİ!',
    hyperVacuum: '🧲 HİPER VAKUM!',
    instantFever: '🔥 ANINDA FEVER!',
    shockwaveBlast: '💥 ŞOK DALGASI!',
    blockerShatter: '💥 PARÇALANDI!',
    shieldSaved: 'KALKAN KURTARDI!',
    shieldPicked: 'KALKAN KAZANILDI!',
    privacyLink: 'Gizlilik Politikası',
    privacyTitle: 'GİZLİLİK POLİTİKASI',
    privacySections: [
      {
        h: '1. Kişisel Veri Toplama',
        p: 'Orbit Pulse hesap oluşturma veya giriş gerektirmez; adınız, e-posta adresiniz ya da kişisel iletişim bilgileriniz sunucularımızda toplanmaz ve saklanmaz.'
      },
      {
        h: '2. Cihazda Yerel Depolama',
        p: 'En yüksek skorunuz, tur istatistikleriniz, açtığınız kozmik küreler, dil seçiminiz ile ses ve müzik tercihleriniz yalnızca cihazınızda (localStorage) tutulur.'
      },
      {
        h: '3. Reklamlar (Google AdMob)',
        p: 'Oyunu ücretsiz sunabilmek için mobil sürümde Google AdMob alt şerit (banner) ve isteğe bağlı ödüllü reklamlar kullanılır. AdMob; reklam sunumu ve dolandırıcılık önleme için cihaz reklam kimliği (Advertising ID) ve yaklaşık IP tabanlı konum gibi verileri işleyebilir. Cihaz ayarlarından (Ayarlar → Google → Reklamlar) reklam kişiselleştirmesini istediğiniz zaman kapatabilirsiniz.'
      },
      {
        h: '4. Çocukların Gizliliği',
        p: 'Oyun genel kitleye yöneliktir ve 13 yaş altındaki çocuklardan bilerek kişisel veri toplamaz.'
      }
    ],
    milestoneHit: 'HEDEF AŞILDI!',
    feverBanner: '🔥 FEVER 2x SKOR',
    lockNow: 'ŞİMDİ!',
    doubleSkip: '⚡ SÜPER SIÇRAMA!',
    nearMiss: '⚡ KIL PAYI!',
    warpGate: '⚡ HİPER GEÇİT!',
    bossShattered: '👑 ÇEKİRDEK PARÇALANDI!',
    gravityRing: 'ÇEKİM',
    recordLine: '👑 REKOR',
    nearBest: '🔥 Yeni rekora sadece {n} puan kalmıştı!',
    nearSkinScore: '✨ {name} küresine sadece {n} puan kaldı!',
    updateReadyToast: '⬆️ Güncelleme indirildi, tur bitince yüklenecek!',
    updateApplyingToast: '⬆️ Yeni sürüm uygulanıyor...',
    secretOrbsUnlocked: '🔓 Gizli kod aktif: Tüm kozmik küreler açıldı!'
  },
  en: {
    subtitle: 'ONE-TAP ORBIT LAUNCHER',
    best: 'BEST',
    play: 'PLAY',
    guideHint: 'TAP WHEN YOU SEE “LOCK!”',
    rings: 'PLANETS',
    perfectHits: 'PERFECTS',
    longestCombo: 'BEST COMBO',
    stats: 'Statistics',
    close: 'Close',
    runCount: 'Runs recorded',
    endedAfter: 'Planets reached before the run ended',
    miss: 'Missed target',
    blocker: 'Hit a blocker',
    timeout: 'Time ran out',
    statsNote: 'This summary only includes runs completed in this browser starting with this version.',
    progress: 'Best score needed for {name}',
    tapHint: 'TAP WHEN AIM LOCKS ON TARGET',
    startShield: 'START WITH SHIELD',
    shieldReady: 'SHIELD ARMED',
    skinsNav: 'ORBS',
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
    adSimTitle: 'REWARDED AD (SIMULATOR)',
    adSimInterstitial: 'INTERSTITIAL AD (SIMULATOR)',
    adSimBody: 'Once built with Capacitor for Android, real Google AdMob video ads will play here.',
    adSimWait: 'Reward in:',
    adSimWaitInter: 'Close in:',
    adSimReady: '✓ Ready',
    adSimSkip: 'Close',
    adSimClaim: 'Claim Reward',
    bannerLabel: 'AdMob Banner Slot (320×50) — Policy-Safe Zone',
    fever: 'FEVER MODE!',
    perfect: 'PERFECT!',
    bullseye: '🎯 BULLSEYE!',
    hypeGreat: 'GREAT!',
    hypeUnstoppable: '⚡ UNSTOPPABLE!',
    hypeGodlike: '🌌 GODLIKE!',
    hyperVacuum: '🧲 HYPER VACUUM!',
    instantFever: '🔥 INSTANT FEVER!',
    shockwaveBlast: '💥 SHOCKWAVE!',
    blockerShatter: '💥 SHATTERED!',
    shieldSaved: 'SHIELD SAVED!',
    shieldPicked: 'SHIELD PICKED!',
    privacyLink: 'Privacy Policy',
    privacyTitle: 'PRIVACY POLICY',
    privacySections: [
      {
        h: '1. No Account or Personal Data Collection',
        p: 'Orbit Pulse does not require account registration and does not collect or store your name, email address, or personal contact details on our servers.'
      },
      {
        h: '2. Local Device Storage',
        p: 'Your high score, run statistics, unlocked cosmic orbs, language preference, and sound & music settings are stored locally on your device via localStorage.'
      },
      {
        h: '3. Advertising (Google AdMob)',
        p: 'To keep Orbit Pulse free to play, the mobile app displays Google AdMob banner ads and optional rewarded ads. Google AdMob may process device identifiers (such as the Google Advertising ID), approximate IP-based location, and ad interaction metrics. You can limit ad personalization anytime in Android Settings (Settings → Google → Ads).'
      },
      {
        h: '4. Children’s Privacy',
        p: 'Orbit Pulse is intended for a general audience and does not knowingly collect personal information from children under 13.'
      }
    ],
    milestoneHit: 'MILESTONE!',
    feverBanner: '🔥 FEVER 2x SCORE',
    lockNow: 'LOCK!',
    doubleSkip: '⚡ DOUBLE SKIP!',
    nearMiss: '⚡ CLOSE CALL!',
    warpGate: '⚡ WARP GATE!',
    bossShattered: '👑 CORE SHATTERED!',
    gravityRing: 'GRAVITY',
    recordLine: '👑 BEST',
    nearBest: '🔥 Only {n} pts away from a New Best!',
    nearSkinScore: '✨ Only {n} pts away from {name}!',
    updateReadyToast: '⬆️ Update downloaded — applying after this run!',
    updateApplyingToast: '⬆️ Installing new update...',
    secretOrbsUnlocked: '🔓 Secret code active: All cosmic orbs unlocked!'
  }
};
