// Persistent local storage for high score, score-unlocked orbs, settings, and ad telemetry

const STORAGE_KEY = 'orbit_pulse_save_v1';

function defaultState() {
  return {
    lang: 'tr',
    muted: false,
    musicMuted: false,
    scoreScaleVersion: 2,
    highScore: 0,
    totalGames: 0,
    runStats: { stages: [0, 0, 0, 0, 0], miss: 0, blocker: 0, timeout: 0 },
    unlockedSkins: ['plasma'],
    equippedSkin: 'plasma',
    skinAdProgress: {}, // e.g. { eclipse: 1 }
    pendingStartShield: false,
    adTelemetry: {
      bannerImpressions: 0,
      interstitialImpressions: 0,
      rewardedImpressions: 0,
      gamesSinceInterstitial: 0,
      lastInterstitialAt: 0,
      ecpmRegion: 'US'
    }
  };
}

class StorageService {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const validOrbIds = new Set(['plasma', 'violet', 'prism', 'eclipse']);
      const unlocked = Array.isArray(parsed.unlockedSkins)
        ? [...new Set(parsed.unlockedSkins.filter((id) => validOrbIds.has(id)))]
        : ['plasma'];
      if (!unlocked.includes('plasma')) unlocked.unshift('plasma');
      const equipped = unlocked.includes(parsed.equippedSkin) ? parsed.equippedSkin : 'plasma';

      let highScore = Math.max(0, Number(parsed.highScore || 0));
      if (!parsed.scoreScaleVersion && highScore > 120) {
        highScore = Math.max(12, Math.round(highScore / 12));
      }

      const stats = parsed.runStats;
      const count = (n) => Number.isSafeInteger(n) && n > 0 ? n : 0;
      return {
        lang: parsed.lang === 'en' ? 'en' : 'tr',
        muted: Boolean(parsed.muted),
        musicMuted: Boolean(parsed.musicMuted),
        scoreScaleVersion: 2,
        highScore,
        totalGames: Math.max(0, Number(parsed.totalGames || 0)),
        runStats: {
          stages: base.runStats.stages.map((_, i) => count(stats?.stages?.[i])),
          miss: count(stats?.miss),
          blocker: count(stats?.blocker),
          timeout: count(stats?.timeout)
        },
        unlockedSkins: unlocked,
        equippedSkin: equipped,
        skinAdProgress: { ...(parsed.skinAdProgress || {}) },
        pendingStartShield: Boolean(parsed.pendingStartShield),
        adTelemetry: {
          ...base.adTelemetry,
          ...(parsed.adTelemetry || {})
        }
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

  recordRun({ score, rings, reason }) {
    this.data.totalGames += 1;
    // Count only completed runs, so a rewarded revive never counts as two losses.
    const stats = this.data.runStats;
    const stage = rings === 0 ? 0 : rings < 3 ? 1 : rings < 7 ? 2 : rings < 11 ? 3 : 4;
    stats.stages[stage]++;
    stats[reason === 'blocker' || reason === 'timeout' ? reason : 'miss']++;
    const isNewBest = score > this.data.highScore;
    if (isNewBest) {
      this.data.highScore = score;
    }
    this.save();
    return isNewBest;
  }

  syncScoreUnlocks(skins) {
    const newlyUnlocked = [];
    let changed = false;
    for (const skin of skins) {
      if (skin.unlockScore != null && this.data.highScore >= skin.unlockScore) {
        if (!this.data.unlockedSkins.includes(skin.id)) {
          this.data.unlockedSkins.push(skin.id);
          if (skin.unlockScore > 0) {
            newlyUnlocked.push(skin);
          }
          changed = true;
        }
      }
    }
    if (changed) {
      this.save();
    }
    return newlyUnlocked;
  }
}

export const storage = new StorageService();
