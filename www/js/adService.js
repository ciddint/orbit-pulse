// Unified AdMob Service: Native Capacitor @capacitor-community/admob + Browser Ad Simulator

import { ADMOB_CONFIG, I18N } from './config.js?v=14';
import { storage } from './storage.js?v=14';

function getPlatformIds() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  return isIOS ? ADMOB_CONFIG.ios : ADMOB_CONFIG.android;
}

export class AdService {
  constructor({ onSimulatorOpen, onTelemetryChange, getLang }) {
    this.onSimulatorOpen = onSimulatorOpen;
    this.onTelemetryChange = onTelemetryChange;
    this.getLang = getLang;
    this.nativePlugin = null;
    this.isNative = false;
    this.initialized = false;
    this.bannerTimer = null;
  }

  t(key) {
    const lang = this.getLang ? this.getLang() : 'tr';
    return (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    const cap = window.Capacitor;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && cap.Plugins?.AdMob) {
      this.nativePlugin = cap.Plugins.AdMob;
      this.isNative = true;
      document.getElementById('banner-slot')?.classList.add('native-banner');
      try {
        await this.nativePlugin.initialize({
          initializeForTesting: ADMOB_CONFIG.testingMode
        });
        if (ADMOB_CONFIG.caps.enableBanner !== false) {
          await this.showBanner();
        }
        if (ADMOB_CONFIG.caps.enableInterstitial) {
          this.preloadInterstitial();
        }
        this.preloadRewarded();
      } catch (err) {
        console.warn('[AdService] Native AdMob init fallback:', err);
        this.isNative = false;
      }
    }

    // Track banner refresh impression every 45s (standard AdMob banner refresh)
    this.recordImpression('banner');
    this.bannerTimer = setInterval(() => {
      this.recordImpression('banner');
    }, 45000);
  }

  recordImpression(type) {
    const tel = storage.data.adTelemetry;
    if (type === 'banner') tel.bannerImpressions += 1;
    if (type === 'interstitial') tel.interstitialImpressions += 1;
    if (type === 'rewarded') tel.rewardedImpressions += 1;
    storage.save();
    if (this.onTelemetryChange) this.onTelemetryChange(tel);
  }

  async showBanner() {
    if (!this.isNative || !this.nativePlugin) return;
    const ids = getPlatformIds();
    try {
      await this.nativePlugin.showBanner({
        adId: ids.bannerId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: ADMOB_CONFIG.testingMode
      });
    } catch (e) {
      console.warn('[AdService] showBanner failed:', e);
    }
  }

  async preloadInterstitial() {
    if (!this.isNative || !this.nativePlugin) return;
    const ids = getPlatformIds();
    try {
      await this.nativePlugin.prepareInterstitial({
        adId: ids.interstitialId,
        isTesting: ADMOB_CONFIG.testingMode
      });
    } catch (e) {
      console.warn('[AdService] prepareInterstitial failed:', e);
    }
  }

  async preloadRewarded() {
    if (!this.isNative || !this.nativePlugin) return;
    const ids = getPlatformIds();
    try {
      await this.nativePlugin.prepareRewardVideoAd({
        adId: ids.rewardedId,
        isTesting: ADMOB_CONFIG.testingMode
      });
    } catch (e) {
      console.warn('[AdService] prepareRewardVideoAd failed:', e);
    }
  }

  // Smart interstitial frequency capping (disabled for v1.0 launch when enableInterstitial is false)
  async maybeShowInterstitial({ rewardedUsedInRun = false, score = 0, totalGames = 0 } = {}) {
    const caps = ADMOB_CONFIG.caps;
    if (!caps.enableInterstitial) {
      return false;
    }

    const tel = storage.data.adTelemetry;
    tel.gamesSinceInterstitial += 1;
    storage.save();

    if (
      totalGames < (caps.minTotalGamesBeforeInterstitial || 0) ||
      score < (caps.minScoreForInterstitial || 0)
    ) {
      return false;
    }

    if (caps.skipInterstitialIfRewardedUsed && rewardedUsedInRun) {
      return false;
    }

    const secondsSinceLast = (Date.now() - (tel.lastInterstitialAt || 0)) / 1000;
    if (
      tel.gamesSinceInterstitial < caps.minGamesBetweenInterstitial ||
      secondsSinceLast < caps.minSecondsBetweenInterstitial
    ) {
      return false;
    }

    tel.gamesSinceInterstitial = 0;
    tel.lastInterstitialAt = Date.now();
    storage.save();

    if (this.isNative && this.nativePlugin) {
      try {
        await this.nativePlugin.showInterstitial();
        this.recordImpression('interstitial');
        this.preloadInterstitial();
        return true;
      } catch (e) {
        console.warn('[AdService] showInterstitial failed:', e);
        this.preloadInterstitial();
        return false;
      }
    }

    // Browser simulator mode
    if (this.onSimulatorOpen) {
      await this.onSimulatorOpen({ type: 'interstitial', durationSeconds: 2 });
      this.recordImpression('interstitial');
      return true;
    }
    return false;
  }

  // Rewarded video ad — highest eCPM & user-initiated!
  async showRewarded(placementName = 'reward') {
    if (this.isNative && this.nativePlugin) {
      try {
        const result = await this.nativePlugin.showRewardVideoAd();
        this.recordImpression('rewarded');
        this.preloadRewarded();
        return Boolean(result && (result.amount > 0 || result.type));
      } catch (e) {
        console.warn(`[AdService] showRewarded (${placementName}) failed:`, e);
        this.preloadRewarded();
        return false;
      }
    }

    // Browser simulator mode
    if (this.onSimulatorOpen) {
      const completed = await this.onSimulatorOpen({
        type: 'rewarded',
        placementName,
        durationSeconds: 3
      });
      if (completed) {
        this.recordImpression('rewarded');
      }
      return completed;
    }
    return true;
  }

  getEstimatedSessionRevenueUSD(regionKey = null) {
    const tel = storage.data.adTelemetry;
    const region = regionKey || tel.ecpmRegion || 'US';
    const ecpm = ADMOB_CONFIG.ecpmPresets[region] || ADMOB_CONFIG.ecpmPresets.US;
    const bannerRev = (tel.bannerImpressions / 1000) * ecpm.banner;
    const interRev = (tel.interstitialImpressions / 1000) * ecpm.interstitial;
    const rewRev = (tel.rewardedImpressions / 1000) * ecpm.rewarded;
    return {
      bannerRev,
      interRev,
      rewRev,
      total: bannerRev + interRev + rewRev,
      ecpm
    };
  }
}
