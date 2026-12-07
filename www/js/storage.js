// Persistent local storage for progression, skins, missions, settings, and ad telemetry

const STORAGE_KEY = 'orbit_pulse_save_v1';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultState() {
  return {
    lang: 'tr',
    muted: false,
    highScore: 0,
    coins: 25,
    totalGames: 0,
    unlockedSkins: ['plasma'],
    equippedSkin: 'plasma',
    skinAdProgress: {}, // e.g. { eclipse: 1 }
    pendingStartShield: false,
    pendingHeadstart: false,
    trialSkinId: null,
    upgrades: {
      feverDur: 0,
      magnetPower: 0,
      captureZone: 0
    },
    dailyStreak: {
      lastClaimDay: null,
      streakDay: 0
    },
    missionDay: getTodayKey(),
    missions: {
      gamesPlayed: 0,
      perfects: 0,
      bestRunScore: 0,
      coinsCollected: 0,
      feversTriggered: 0,
      tierClaims: {},
      claimed: [],
      masterChestClaimed: false
    },
    adTelemetry: {
      bannerImpressions: 0,
      interstitialImpressions: 0,
      rewardedImpressions: 0,
      gamesSinceInterstitial: 0,
      lastInterstitialAt: 0,
      lastShopAdAt: 0,
      ecpmRegion: 'US'
    }
  };
}

class StorageService {
  constructor() {
    this.data = this.load();
    this.ensureDailyMissions();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const mergedMissions = { ...base.missions, ...(parsed.missions || {}) };
      if (typeof mergedMissions.feversTriggered !== 'number') mergedMissions.feversTriggered = 0;
      if (typeof mergedMissions.masterChestClaimed !== 'boolean') mergedMissions.masterChestClaimed = false;
      if (!Array.isArray(mergedMissions.claimed)) mergedMissions.claimed = [];
      if (!mergedMissions.tierClaims || typeof mergedMissions.tierClaims !== 'object') {
        mergedMissions.tierClaims = {};
        const legacyMap = {
          play_25: 'play',
          perfect_50: 'perfect',
          score_60: 'score',
          coins_300: 'coins',
          fever_8: 'fever'
        };
        mergedMissions.claimed.forEach((cid) => {
          const mapped = legacyMap[cid];
          if (mapped) mergedMissions.tierClaims[mapped] = 3;
        });
      }
      return {
        ...base,
        ...parsed,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
        missions: mergedMissions,
        dailyStreak: { ...base.dailyStreak, ...(parsed.dailyStreak || {}) },
        adTelemetry: { ...base.adTelemetry, ...(parsed.adTelemetry || {}) },
        skinAdProgress: { ...(parsed.skinAdProgress || {}) }
      };
    } catch {
      return defaultState();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors in restricted webviews
    }
  }

  ensureDailyMissions() {
    const today = getTodayKey();
    if (this.data.missionDay !== today) {
      this.data.missionDay = today;
      this.data.missions = {
        gamesPlayed: 0,
        perfects: 0,
        bestRunScore: 0,
        coinsCollected: 0,
        feversTriggered: 0,
        tierClaims: {},
        claimed: [],
        masterChestClaimed: false
      };
      this.save();
    }
  }

  addCoins(amount) {
    this.data.coins = Math.max(0, this.data.coins + amount);
    this.save();
    return this.data.coins;
  }

  spendCoins(amount) {
    if (this.data.coins < amount) return false;
    this.data.coins -= amount;
    this.save();
    return true;
  }

  getUpgradeLevel(id) {
    return Math.min(5, Math.max(0, Number(this.data.upgrades?.[id] || 0)));
  }

  upgradeStat(id, cost) {
    const cur = this.getUpgradeLevel(id);
    if (cur >= 5 || !this.spendCoins(cost)) return false;
    if (!this.data.upgrades) this.data.upgrades = { feverDur: 0, magnetPower: 0, captureZone: 0 };
    this.data.upgrades[id] = cur + 1;
    this.save();
    return true;
  }

  recordRun({ score, coins, perfects, fevers = 0 }) {
    this.ensureDailyMissions();
    this.data.totalGames += 1;
    const isNewBest = score > this.data.highScore;
    if (isNewBest) {
      this.data.highScore = score;
    }
    this.data.coins += coins;
    this.data.missions.gamesPlayed += 1;
    this.data.missions.perfects += perfects;
    this.data.missions.coinsCollected += coins;
    this.data.missions.feversTriggered = (this.data.missions.feversTriggered || 0) + fevers;
    if (score > this.data.missions.bestRunScore) {
      this.data.missions.bestRunScore = score;
    }
    this.save();
    return isNewBest;
  }

  canClaimDaily() {
    return this.data.dailyStreak.lastClaimDay !== getTodayKey();
  }

  getNextDailyIndex() {
    const { lastClaimDay, streakDay } = this.data.dailyStreak;
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (lastClaimDay === today) {
      return Math.max(0, (streakDay - 1) % 7);
    }
    if (lastClaimDay === yesterday) {
      return streakDay % 7;
    }
    return 0;
  }

  claimDaily(baseCoins, multiplier = 1) {
    if (!this.canClaimDaily()) return 0;
    const idx = this.getNextDailyIndex();
    const reward = baseCoins * multiplier;
    this.data.dailyStreak.lastClaimDay = getTodayKey();
    this.data.dailyStreak.streakDay = idx + 1;
    this.data.coins += reward;
    this.save();
    return reward;
  }
}

export const storage = new StorageService();
