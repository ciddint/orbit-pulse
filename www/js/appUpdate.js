// Google Play In-App Updates Service (Capacitor @capawesome/capacitor-app-update)

import { I18N } from './config.js?v=21';

const UPDATE_AVAILABILITY_AVAILABLE = 2;
const INSTALL_STATUS_DOWNLOADED = 11;
const RESULT_CANCELED = 1;
const RESUME_CHECK_INTERVAL_MS = 15 * 60 * 1000;

export class AppUpdateService {
  constructor({ getLang, showToast, isPlaying } = {}) {
    this.getLang = getLang;
    this.showToast = showToast;
    this.isPlaying = isPlaying;
    this.plugin = null;
    this.checking = false;
    this.pendingComplete = false;
    this.listenerRegistered = false;
    this.dismissedVersion = null;
    this.lastCheckedAt = 0;
  }

  t(key) {
    const lang = this.getLang ? this.getLang() : 'tr';
    return (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
  }

  isSupported() {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null;
    return Boolean(
      cap &&
        typeof cap.isNativePlatform === 'function' &&
        cap.isNativePlatform() &&
        cap.Plugins?.AppUpdate
    );
  }

  async ensureListener() {
    if (this.listenerRegistered || !this.plugin?.addListener) return;
    this.listenerRegistered = true;
    try {
      await this.plugin.addListener('onFlexibleUpdateStateChange', (state) => {
        if (state?.installStatus === INSTALL_STATUS_DOWNLOADED) {
          this.pendingComplete = true;
          if (!this.isPlaying?.()) {
            this.maybeCompletePendingUpdate();
          } else if (this.showToast) {
            this.showToast(this.t('updateReadyToast'));
          }
        }
      });
    } catch (err) {
      this.listenerRegistered = false;
      console.warn('[AppUpdate] Listener setup failed:', err);
    }
  }

  async maybeCompletePendingUpdate() {
    if (!this.pendingComplete || !this.plugin?.completeFlexibleUpdate) return false;
    this.pendingComplete = false;
    try {
      if (this.showToast) this.showToast(this.t('updateApplyingToast'));
      await this.plugin.completeFlexibleUpdate();
      return true;
    } catch (err) {
      console.warn('[AppUpdate] completeFlexibleUpdate failed:', err);
      return false;
    }
  }

  async checkForUpdate({ force = false } = {}) {
    if (!this.isSupported() || this.checking) return;
    if (this.isPlaying?.()) return;

    const now = Date.now();
    if (!force && now - this.lastCheckedAt < RESUME_CHECK_INTERVAL_MS) return;

    this.plugin = window.Capacitor.Plugins.AppUpdate;
    this.checking = true;
    this.lastCheckedAt = now;

    try {
      const info = await this.plugin.getAppUpdateInfo();
      if (!info) return;

      if (info.installStatus === INSTALL_STATUS_DOWNLOADED) {
        this.pendingComplete = true;
        await this.maybeCompletePendingUpdate();
        return;
      }

      if (info.updateAvailability !== UPDATE_AVAILABILITY_AVAILABLE) return;

      const targetVersion = info.availableVersionCode || 'next';
      if (this.dismissedVersion === targetVersion) return;

      if (info.immediateUpdateAllowed) {
        const res = await this.plugin.performImmediateUpdate();
        if (res?.code === RESULT_CANCELED) {
          this.dismissedVersion = targetVersion;
        }
      } else if (info.flexibleUpdateAllowed) {
        await this.ensureListener();
        const res = await this.plugin.startFlexibleUpdate();
        if (res?.code === RESULT_CANCELED) {
          this.dismissedVersion = targetVersion;
        }
      }
    } catch (err) {
      // Expected on sideloaded debug APKs / emulators without Play Store listing
      console.warn('[AppUpdate] Update check skipped:', err?.message || err);
    } finally {
      this.checking = false;
    }
  }
}
