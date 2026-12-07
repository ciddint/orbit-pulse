// Orbit Pulse — App Controller, UI Flow, Shop, Missions & Ad Monetization Hooks

import { ADMOB_CONFIG, DAILY_MASTER_CHEST_REWARD, DAILY_MISSIONS, DAILY_REWARDS, I18N, SKINS } from './config.js';
import { storage } from './storage.js';
import { SoundEngine } from './audio.js';
import { AdService } from './adService.js';
import { OrbitGame } from './game.js';

const $ = (id) => document.getElementById(id);

const audio = new SoundEngine(storage.data.muted);

let reviveInterval = null;
let lastRunCoins = 0;
let doubledThisRun = false;
let toastTimer = null;

function getLang() {
  return storage.data.lang || 'tr';
}

function t(key) {
  const lang = getLang();
  return (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
}

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2100);
}

// Browser Ad Simulator Promise
function openAdSimulator({ type, durationSeconds = 3 }) {
  return new Promise((resolve) => {
    const modal = $('modal-ad-sim');
    const titleEl = $('ad-sim-title');
    const bodyEl = $('ad-sim-body');
    const fillEl = $('ad-sim-fill');
    const statusEl = $('ad-sim-status');
    const btnDone = $('btn-ad-sim-done');

    const isRewarded = type === 'rewarded';
    titleEl.textContent = isRewarded ? t('adSimTitle') : t('adSimInterstitial');
    bodyEl.textContent = t('adSimBody');
    btnDone.disabled = true;
    btnDone.textContent = isRewarded ? t('adSimClaim') : t('adSimSkip');
    fillEl.style.width = '0%';
    modal.classList.remove('hidden');

    const totalMs = durationSeconds * 1000;
    const start = performance.now();

    const tick = setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      fillEl.style.width = `${pct}%`;
      const rem = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));

      if (elapsed >= totalMs) {
        clearInterval(tick);
        statusEl.textContent = '✓ Ready';
        btnDone.disabled = false;
      } else {
        statusEl.textContent = `${t('adSimWait')} ${rem}s`;
      }
    }, 60);

    const onDone = () => {
      btnDone.removeEventListener('click', onDone);
      modal.classList.add('hidden');
      audio.playReward();
      resolve(true);
    };
    btnDone.addEventListener('click', onDone);
  });
}

const adService = new AdService({
  onSimulatorOpen: openAdSimulator,
  onTelemetryChange: () => {
    if (!$('modal-revenue').classList.contains('hidden')) {
      renderRevenueModal();
    }
  },
  getLang
});

const game = new OrbitGame($('game-canvas'), {
  audio,
  getLang,
  onHudUpdate: (hud) => {
    const scoreEl = $('hud-score');
    const feverFillEl = $('hud-fever-fill');
    const feverBannerEl = $('hud-fever-banner');
    scoreEl.textContent = hud.score;
    scoreEl.classList.toggle('fever-score', Boolean(hud.feverActive));
    $('hud-gems').textContent = hud.runCoins;
    feverFillEl.style.width = `${Math.round(hud.feverPct * 100)}%`;
    feverFillEl.classList.toggle('fever-hot', Boolean(hud.feverActive));
    $('stage-wrap').classList.toggle('fever-active', Boolean(hud.feverActive));
    feverBannerEl.classList.toggle('hidden', !hud.feverActive);
    if (hud.feverActive) {
      feverBannerEl.textContent = `${t('feverBanner')} • ${Number(hud.feverRemaining || 0).toFixed(1)}s`;
    }
    const shieldEl = $('hud-shield-badge');
    shieldEl.classList.toggle('hidden', hud.shieldCharges <= 0);
    shieldEl.textContent = hud.shieldCharges > 1 ? `🛡×${hud.shieldCharges}` : '🛡';
    $('hud-magnet-badge').classList.toggle('hidden', !hud.magnetActive);
    if (hud.score > 0) {
      $('tap-hint').classList.add('hidden');
    }
  },
  onRevivePrompt: () => {
    openReviveOverlay();
  },
  onGameOver: async ({ score, runCoins, perfects, fevers = 0, rewardedUsedInRun }) => {
    lastRunCoins = runCoins;
    doubledThisRun = false;
    $('stage-wrap').classList.remove('fever-active');
    $('hud-fever-banner').classList.add('hidden');

    const isNewBest = storage.recordRun({ score, coins: runCoins, perfects, fevers });
    updateGlobalCounters();

    // Smart Interstitial check before showing Game Over screen
    await adService.maybeShowInterstitial({ rewardedUsedInRun });

    $('hud').classList.add('hidden');
    $('go-score').textContent = score;
    $('go-best').textContent = storage.data.highScore;
    $('go-gems').textContent = runCoins;
    $('go-new-best').classList.toggle('hidden', !isNewBest);

    const canDouble = runCoins >= ADMOB_CONFIG.caps.minCoinsForDoubleReward;
    const dblBtn = $('btn-double-gems');
    dblBtn.classList.toggle('hidden', !canDouble);
    dblBtn.disabled = false;
    $('double-gems-label').textContent = `${t('doubleGems')} (+${runCoins})`;

    $('screen-gameover').classList.remove('hidden');
  }
});

function applyI18n() {
  const lang = getLang();
  document.documentElement.lang = lang;
  $('btn-lang').textContent = lang.toUpperCase();

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  updateStartShieldButton();
  updateMenuPerkPill();
  renderShop();
  renderMissions();
  renderDailyModal();
  renderRevenueModal();
}

function updateGlobalCounters() {
  $('menu-best').textContent = storage.data.highScore;
  $('menu-gems').textContent = storage.data.coins;
  $('shop-gems').textContent = storage.data.coins;
  updateMissionDot();
  updateDailyDot();
  updateStartShieldButton();
  updateMenuPerkPill();
}

function updateMenuPerkPill() {
  const lang = getLang();
  const skin = SKINS.find((s) => s.id === storage.data.equippedSkin) || SKINS[0];
  const perkText = (skin.perkLabel && (skin.perkLabel[lang] || skin.perkLabel.tr)) || '';
  const el = $('menu-perk-pill');
  if (el) {
    el.textContent = `${t('activePerkPrefix')}: ${perkText}`;
  }
}

function updateDailyDot() {
  $('daily-dot').classList.toggle('hidden', !storage.canClaimDaily());
}

function updateStartShieldButton() {
  const btn = $('btn-start-shield');
  const lbl = $('start-shield-label');
  const armed = Boolean(storage.data.pendingStartShield);
  btn.classList.toggle('armed', armed);
  lbl.textContent = armed ? t('shieldReady') : t('startShield');
}

function updateMissionDot() {
  storage.ensureDailyMissions();
  const m = storage.data.missions;
  const hasClaimable = DAILY_MISSIONS.some(
    (item) => (m[item.type] || 0) >= item.target && !m.claimed.includes(item.id)
  );
  const allCompleted = DAILY_MISSIONS.every((item) => (m[item.type] || 0) >= item.target);
  const masterReady = allCompleted && !m.masterChestClaimed;
  $('mission-dot').classList.toggle('hidden', !(hasClaimable || masterReady));
}

function updateMuteButtons() {
  const icon = storage.data.muted ? '🔇' : '🔊';
  $('btn-mute').textContent = icon;
  $('btn-hud-mute').textContent = icon;
}

function startRun() {
  audio.unlock();
  audio.playUi();
  const useShield = Boolean(storage.data.pendingStartShield);
  storage.data.pendingStartShield = false;
  storage.save();
  updateStartShieldButton();

  $('screen-menu').classList.add('hidden');
  $('screen-gameover').classList.add('hidden');
  $('screen-revive').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('tap-hint').classList.remove('hidden');

  game.setSkin(storage.data.equippedSkin);
  game.startNewRun({ startShield: useShield });
}

function goHome() {
  audio.playUi();
  $('stage-wrap').classList.remove('fever-active');
  $('hud-fever-banner').classList.add('hidden');
  $('screen-gameover').classList.add('hidden');
  $('screen-revive').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('screen-menu').classList.remove('hidden');
  game.state = 'MENU';
  game.setupDemoWorld();
  updateGlobalCounters();
}

// Revive 5-second countdown flow
function openReviveOverlay() {
  clearInterval(reviveInterval);
  const overlay = $('screen-revive');
  const countEl = $('revive-count');
  const ringEl = $('revive-progress');
  overlay.classList.remove('hidden');

  const totalMs = 5000;
  const start = performance.now();
  const circumference = 264;

  reviveInterval = setInterval(() => {
    const elapsed = performance.now() - start;
    const rem = Math.max(0, totalMs - elapsed);
    countEl.textContent = Math.ceil(rem / 1000);
    ringEl.style.strokeDashoffset = String(circumference * (1 - rem / totalMs));

    if (rem <= 0) {
      clearInterval(reviveInterval);
      overlay.classList.add('hidden');
      game.finishGameOver();
    }
  }, 60);
}

function renderShop() {
  const grid = $('shop-grid');
  grid.innerHTML = '';
  const lang = getLang();

  SKINS.forEach((skin) => {
    const unlocked = storage.data.unlockedSkins.includes(skin.id);
    const equipped = storage.data.equippedSkin === skin.id;

    const card = document.createElement('div');
    card.className = `skin-card${equipped ? ' equipped' : ''}`;

    const preview = document.createElement('div');
    preview.className = 'skin-preview';
    if (skin.rainbow) {
      preview.style.background = 'conic-gradient(#ff4d6d, #ffd166, #06d6a0, #4facfe, #9d4edd, #ff4d6d)';
    } else {
      preview.style.background = `radial-gradient(circle at 35% 35%, ${skin.core}, ${skin.color} 65%)`;
    }
    preview.style.boxShadow = `0 0 18px ${skin.glow}`;

    const name = document.createElement('div');
    name.className = 'skin-name';
    name.textContent = skin.name[lang] || skin.name.tr;

    const perk = document.createElement('div');
    perk.className = 'skin-perk';
    perk.textContent = (skin.perkLabel && (skin.perkLabel[lang] || skin.perkLabel.tr)) || '';

    const btn = document.createElement('button');
    if (equipped) {
      btn.className = 'skin-btn equipped';
      btn.textContent = t('equipped');
    } else if (unlocked) {
      btn.className = 'skin-btn';
      btn.textContent = t('equip');
      btn.addEventListener('click', () => {
        storage.data.equippedSkin = skin.id;
        storage.save();
        game.setSkin(skin.id);
        audio.playUi();
        updateMenuPerkPill();
        renderShop();
      });
    } else if (skin.adUnlockRequired) {
      const prog = storage.data.skinAdProgress[skin.id] || 0;
      btn.className = 'skin-btn buy';
      btn.textContent = `AD ${prog}/${skin.adUnlockRequired}`;
      btn.addEventListener('click', async () => {
        const ok = await adService.showRewarded(`skin_${skin.id}`);
        if (!ok) return;
        const next = (storage.data.skinAdProgress[skin.id] || 0) + 1;
        storage.data.skinAdProgress[skin.id] = next;
        if (next >= skin.adUnlockRequired) {
          storage.data.unlockedSkins.push(skin.id);
          storage.data.equippedSkin = skin.id;
          game.setSkin(skin.id);
          updateMenuPerkPill();
        }
        storage.save();
        renderShop();
      });
    } else {
      btn.className = 'skin-btn buy';
      btn.textContent = `◆ ${skin.price}`;
      btn.addEventListener('click', () => {
        if (!storage.spendCoins(skin.price)) {
          showToast(t('insufficientCoins'));
          return;
        }
        storage.data.unlockedSkins.push(skin.id);
        storage.data.equippedSkin = skin.id;
        storage.save();
        game.setSkin(skin.id);
        audio.playReward();
        updateGlobalCounters();
        renderShop();
      });
    }

    card.append(preview, name, perk, btn);
    grid.appendChild(card);
  });
}

function renderMissions() {
  storage.ensureDailyMissions();
  const list = $('missions-list');
  list.innerHTML = '';
  const lang = getLang();
  const m = storage.data.missions;

  DAILY_MISSIONS.forEach((item) => {
    const val = Math.min(item.target, m[item.type] || 0);
    const done = val >= item.target;
    const claimed = m.claimed.includes(item.id);
    const pct = Math.round((val / item.target) * 100);

    const row = document.createElement('div');
    row.className = 'mission-row';

    const info = document.createElement('div');
    info.className = 'mission-info';
    info.innerHTML = `
      <div class="mission-title">${item.title[lang] || item.title.tr}</div>
      <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
      <div class="mission-meta">${val} / ${item.target} • ◆ +${item.reward}</div>
    `;

    const btn = document.createElement('button');
    btn.className = `mission-claim${done && !claimed ? ' ready' : ''}`;
    btn.disabled = !done || claimed;
    btn.textContent = claimed ? t('claimed') : done ? `${t('claim')} +${item.reward}` : `${val}/${item.target}`;

    if (done && !claimed) {
      btn.addEventListener('click', () => {
        storage.data.missions.claimed.push(item.id);
        storage.addCoins(item.reward);
        audio.playReward();
        updateGlobalCounters();
        renderMissions();
      });
    }

    row.append(info, btn);
    list.appendChild(row);
  });

  // Update Daily Master Chest state
  const completedCount = DAILY_MISSIONS.filter((item) => (m[item.type] || 0) >= item.target).length;
  const allDone = completedCount === DAILY_MISSIONS.length;
  const chestBox = $('master-chest-box');
  chestBox.classList.toggle('ready', allDone && !m.masterChestClaimed);
  chestBox.classList.toggle('claimed', Boolean(m.masterChestClaimed));
  $('mc-progress-badge').textContent = m.masterChestClaimed
    ? `✓ ${t('claimed')}`
    : `${completedCount}/${DAILY_MISSIONS.length} • ◆ +${DAILY_MASTER_CHEST_REWARD}`;
  $('mc-actions').classList.toggle('hidden', !allDone || Boolean(m.masterChestClaimed));
  $('mc-2x-label').textContent = `${t('masterChest2x')} (+${DAILY_MASTER_CHEST_REWARD * 2})`;
  $('btn-master-chest-free').textContent = `${t('masterChestClaim')} (+${DAILY_MASTER_CHEST_REWARD})`;
}

function renderDailyModal() {
  const grid = $('daily-grid');
  grid.innerHTML = '';
  const canClaim = storage.canClaimDaily();
  const nextIdx = storage.getNextDailyIndex();

  DAILY_REWARDS.forEach((item, idx) => {
    const tile = document.createElement('div');
    const isClaimed = canClaim ? idx < nextIdx : idx <= nextIdx;
    const isCurrent = canClaim && idx === nextIdx;
    tile.className = `daily-tile${item.bonus ? ' day7' : ''}${isCurrent ? ' current' : ''}${isClaimed ? ' claimed' : ''}`;
    tile.innerHTML = `
      <span class="daily-day-lbl">${t('dayLabel')} ${item.day}</span>
      <span class="daily-val">${isClaimed ? '✓' : `◆ ${item.coins}`}</span>
    `;
    grid.appendChild(tile);
  });

  const todayReward = DAILY_REWARDS[nextIdx] || DAILY_REWARDS[0];
  $('daily-actions').classList.toggle('hidden', !canClaim);
  $('daily-done-msg').classList.toggle('hidden', canClaim);
  $('daily-2x-label').textContent = `${t('claimDaily2x')} (+${todayReward.coins * 2})`;
  $('btn-daily-claim-free').textContent = `${t('claimDailyFree')} (+${todayReward.coins})`;
}

function renderRevenueModal() {
  const tel = storage.data.adTelemetry;
  const region = tel.ecpmRegion || 'US';

  document.querySelectorAll('.region-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.region === region);
  });

  $('tel-banner').textContent = tel.bannerImpressions;
  $('tel-inter').textContent = tel.interstitialImpressions;
  $('tel-rewarded').textContent = tel.rewardedImpressions;

  const est = adService.getEstimatedSessionRevenueUSD(region);
  $('tel-session-usd').textContent = `$${est.total.toFixed(4)}`;

  // Realistic Hyper-Casual Monthly Revenue Projection
  // Conservative benchmark per DAU/day: 10 banner, 2.2 interstitial, 1.8 rewarded impressions
  const dau = Number($('proj-dau-slider').value || 5000);
  $('proj-dau-val').textContent = dau.toLocaleString('tr-TR');

  const ecpm = est.ecpm;
  const dailyPerUserUSD =
    (10 / 1000) * ecpm.banner +
    (2.2 / 1000) * ecpm.interstitial +
    (1.8 / 1000) * ecpm.rewarded;
  const monthlyUSD = dau * dailyPerUserUSD * 30;

  $('proj-monthly-usd').textContent = `$${Math.round(monthlyUSD).toLocaleString('en-US')}`;
  $('proj-ecpm-info').innerHTML = `eCPM (${region})<br>Rew: $${ecpm.rewarded} • Int: $${ecpm.interstitial}`;
}

// Event Bindings
function bindEvents() {
  const canvas = $('game-canvas');

  // Instant zero-latency tap on canvas
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.handleTap();
  });

  // Keyboard support for desktop testing
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (game.state === 'ORBITING') {
        e.preventDefault();
        game.handleTap();
      }
    }
  });

  window.addEventListener('resize', () => game.resize());

  $('btn-play').addEventListener('click', startRun);
  $('btn-retry').addEventListener('click', startRun);
  $('btn-go-home').addEventListener('click', goHome);

  $('btn-go-shop').addEventListener('click', () => {
    audio.playUi();
    renderShop();
    $('modal-shop').classList.remove('hidden');
  });

  $('btn-open-shop').addEventListener('click', () => {
    audio.playUi();
    renderShop();
    $('modal-shop').classList.remove('hidden');
  });

  $('btn-open-missions').addEventListener('click', () => {
    audio.playUi();
    renderMissions();
    $('modal-missions').classList.remove('hidden');
  });

  $('btn-master-chest-free').addEventListener('click', () => {
    storage.ensureDailyMissions();
    const m = storage.data.missions;
    const allDone = DAILY_MISSIONS.every((item) => (m[item.type] || 0) >= item.target);
    if (!allDone || m.masterChestClaimed) return;
    m.masterChestClaimed = true;
    storage.addCoins(DAILY_MASTER_CHEST_REWARD);
    audio.playReward();
    updateGlobalCounters();
    renderMissions();
    showToast(`+${DAILY_MASTER_CHEST_REWARD} ◆`);
  });

  $('btn-master-chest-2x').addEventListener('click', async () => {
    storage.ensureDailyMissions();
    const m = storage.data.missions;
    const allDone = DAILY_MISSIONS.every((item) => (m[item.type] || 0) >= item.target);
    if (!allDone || m.masterChestClaimed) return;
    const ok = await adService.showRewarded('daily_master_chest_2x');
    if (!ok) return;
    m.masterChestClaimed = true;
    const total = DAILY_MASTER_CHEST_REWARD * 2;
    storage.addCoins(total);
    audio.playReward();
    updateGlobalCounters();
    renderMissions();
    showToast(`+${total} ◆`);
  });

  $('btn-open-daily').addEventListener('click', () => {
    audio.playUi();
    renderDailyModal();
    $('modal-daily').classList.remove('hidden');
  });

  $('btn-daily-claim-free').addEventListener('click', () => {
    if (!storage.canClaimDaily()) return;
    const nextIdx = storage.getNextDailyIndex();
    const reward = storage.claimDaily(DAILY_REWARDS[nextIdx].coins, 1);
    audio.playReward();
    updateGlobalCounters();
    renderDailyModal();
    showToast(`+${reward} ◆`);
  });

  $('btn-daily-claim-2x').addEventListener('click', async () => {
    if (!storage.canClaimDaily()) return;
    const nextIdx = storage.getNextDailyIndex();
    const ok = await adService.showRewarded('daily_streak_2x');
    if (!ok) return;
    const reward = storage.claimDaily(DAILY_REWARDS[nextIdx].coins, 2);
    audio.playReward();
    updateGlobalCounters();
    renderDailyModal();
    showToast(`+${reward} ◆`);
  });

  $('btn-revenue').addEventListener('click', () => {
    audio.playUi();
    renderRevenueModal();
    $('modal-revenue').classList.remove('hidden');
  });

  document.querySelectorAll('.close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playUi();
      const target = btn.getAttribute('data-close');
      if (target) $(target).classList.add('hidden');
    });
  });

  // Language switcher (TR / EN)
  $('btn-lang').addEventListener('click', () => {
    storage.data.lang = getLang() === 'tr' ? 'en' : 'tr';
    storage.save();
    audio.playUi();
    applyI18n();
  });

  // Mute toggles
  const toggleMute = () => {
    storage.data.muted = !storage.data.muted;
    storage.save();
    audio.setMuted(storage.data.muted);
    updateMuteButtons();
    if (!storage.data.muted) audio.playUi();
  };
  $('btn-mute').addEventListener('click', toggleMute);
  $('btn-hud-mute').addEventListener('click', toggleMute);

  // Rewarded Ad: Start with Shield
  $('btn-start-shield').addEventListener('click', async () => {
    if (storage.data.pendingStartShield) return;
    audio.playUi();
    const ok = await adService.showRewarded('start_shield');
    if (ok) {
      storage.data.pendingStartShield = true;
      storage.save();
      updateStartShieldButton();
      showToast(t('shieldReady'));
    }
  });

  // Rewarded Ad: Second Chance Revive
  $('btn-revive-watch').addEventListener('click', async () => {
    clearInterval(reviveInterval);
    $('screen-revive').classList.add('hidden');
    const ok = await adService.showRewarded('revive');
    if (ok) {
      game.revive();
    } else {
      game.finishGameOver();
    }
  });

  $('btn-revive-skip').addEventListener('click', () => {
    clearInterval(reviveInterval);
    $('screen-revive').classList.add('hidden');
    game.finishGameOver();
  });

  // Rewarded Ad: 2x Gems on Game Over
  $('btn-double-gems').addEventListener('click', async () => {
    if (doubledThisRun || lastRunCoins <= 0) return;
    const ok = await adService.showRewarded('double_gems');
    if (ok) {
      doubledThisRun = true;
      storage.addCoins(lastRunCoins);
      updateGlobalCounters();
      $('go-gems').textContent = String(lastRunCoins * 2);
      $('double-gems-label').textContent = t('doubledDone');
      $('btn-double-gems').disabled = true;
    }
  });

  // Rewarded Ad: Shop Free +50 Gems
  $('btn-shop-free-coins').addEventListener('click', async () => {
    const now = Date.now();
    const waitSec =
      ADMOB_CONFIG.caps.shopAdCooldownSeconds -
      Math.floor((now - (storage.data.adTelemetry.lastShopAdAt || 0)) / 1000);
    if (waitSec > 0) {
      showToast(`${t('cooldownMsg')} ${waitSec}s`);
      return;
    }
    const ok = await adService.showRewarded('shop_free_gems');
    if (ok) {
      storage.data.adTelemetry.lastShopAdAt = Date.now();
      storage.addCoins(ADMOB_CONFIG.caps.shopAdCoinReward);
      updateGlobalCounters();
      renderShop();
      showToast(`+${ADMOB_CONFIG.caps.shopAdCoinReward} ◆`);
    }
  });

  // Revenue region tabs & DAU slider
  document.querySelectorAll('.region-btn').forEach((b) => {
    b.addEventListener('click', () => {
      storage.data.adTelemetry.ecpmRegion = b.dataset.region;
      storage.save();
      renderRevenueModal();
    });
  });

  $('proj-dau-slider').addEventListener('input', renderRevenueModal);
}

// Boot
async function init() {
  game.setSkin(storage.data.equippedSkin);
  updateMuteButtons();
  updateGlobalCounters();
  applyI18n();
  bindEvents();
  game.start();
  await adService.init();
}

init();
