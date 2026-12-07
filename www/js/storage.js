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

function getMissionWeekForDays(days) {
  return Math.min(10, Math.floor(Math.max(0, Number(days) || 0) / 7) + 1);
}

function defaultState() {
  return {
    lang: 'tr',
    muted: false,
    highScore: 0,
    coins: 25,
    totalGames: 0,
    missionDaysCompleted: 0,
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
      week: 1,
      claimed: [],
      dayCounted: false,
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
      const missionDaysCompleted = Math.max(0, Number(parsed.missionDaysCompleted || 0));
      const mergedMissions = { ...base.missions, ...(parsed.missions || {}) };
      if (typeof mergedMissions.feversTriggered !== 'number') mergedMissions.feversTriggered = 0;
      if (typeof mergedMissions.masterChestClaimed !== 'boolean') mergedMissions.masterChestClaimed = false;
      if (typeof mergedMissions.dayCounted !== 'boolean') mergedMissions.dayCounted = false;
      const validIds = new Set(['play', 'perfect', 'score', 'coins', 'fever']);
      mergedMissions.claimed = Array.isArray(mergedMissions.claimed)
        ? mergedMissions.claimed.filter((id) => validIds.has(id))
        : [];
      delete mergedMissions.tierClaims;
      const rawWeek = Number(mergedMissions.week);
      mergedMissions.week =
        Number.isFinite(rawWeek) && rawWeek >= 1 && rawWeek <= 10
          ? Math.floor(rawWeek)
          : getMissionWeekForDays(missionDaysCompleted);

      return {
        ...base,
        ...parsed,
        missionDaysCompleted,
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
      const nextWeek = getMissionWeekForDays(this.data.missionDaysCompleted);
      this.data.missions = {
        gamesPlayed: 0,
        perfects: 0,
        bestRunScore: 0,
        coinsCollected: 0,
        feversTriggered: 0,
        week: nextWeek,
        claimed: [],
        dayCounted: false,
        masterChestClaimed: false
      };
      this.save();
    }
  }

  markMissionDayCompleteIfAllDone(allDone) {
    this.ensureDailyMissions();
    if (!allDone || this.data.missions.dayCounted) return 0;
    const prevWeek = this.data.missions.week || 1;
    this.data.missions.dayCounted = true;
    this.data.missionDaysCompleted = (this.data.missionDaysCompleted || 0) + 1;
    this.save();
    const nextWeek = getMissionWeekForDays(this.data.missionDaysCompleted);
    return nextWeek > prevWeek ? nextWeek : 0;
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
