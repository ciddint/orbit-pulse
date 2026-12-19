// Orbit Pulse — Pure Hyper-Casual App Controller, Orbs Gallery & Ad Monetization

import {
  I18N,
  SKINS
} from './config.js?v=21';
import { storage } from './storage.js?v=21';
import { SoundEngine } from './audio.js?v=21';
import { AdService } from './adService.js?v=21';
import { OrbitGame } from './game.js?v=21';
import { AppUpdateService } from './appUpdate.js?v=21';

const $ = (id) => document.getElementById(id);

const audio = new SoundEngine(storage.data.muted, storage.data.musicMuted);

let reviveInterval = null;
let toastTimer = null;
let displayedHudScore = 0;
let targetHudScore = 0;
let scoreRollRaf = null;
let lastHudFeverActive = null;
let lastHudFeverPct = -1;
let lastHudFeverText = '';
let lastHudShield = -1;
let lastHudMagnet = null;

function fmtScore(n) {
  return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString(getLang() === 'tr' ? 'tr-TR' : 'en-US');
}

function animateHudScoreTo(nextScore) {
  const scoreEl = $('hud-score');
  if (!scoreEl) return;
  if (nextScore <= 0) {
    displayedHudScore = 0;
    targetHudScore = 0;
    scoreEl.textContent = '0';
    return;
  }
  const increased = nextScore > targetHudScore;
  targetHudScore = nextScore;
  if (increased) {
    scoreEl.classList.remove('score-pop');
    requestAnimationFrame(() => scoreEl.classList.add('score-pop'));
  }
  if (scoreRollRaf) return;
  const step = () => {
    const diff = targetHudScore - displayedHudScore;
    if (Math.abs(diff) <= 1) {
      displayedHudScore = targetHudScore;
      scoreEl.textContent = fmtScore(displayedHudScore);
      scoreRollRaf = null;
      return;
    }
    displayedHudScore += Math.ceil(diff * 0.32);
    scoreEl.textContent = fmtScore(displayedHudScore);
    scoreRollRaf = requestAnimationFrame(step);
  };
  scoreRollRaf = requestAnimationFrame(step);
}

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
        statusEl.textContent = t('adSimReady');
        btnDone.disabled = false;
      } else {
        const waitKey = isRewarded ? 'adSimWait' : 'adSimWaitInter';
        statusEl.textContent = `${t(waitKey)} ${rem}s`;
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
  getLang
});

const appUpdateService = new AppUpdateService({
  getLang,
  showToast,
  isPlaying: () => game.state === 'ORBITING' || game.state === 'FLYING' || game.state === 'WARPING'
});

const game = new OrbitGame($('game-canvas'), {
  audio,
  getLang,
  onHudUpdate: (hud) => {
    const scoreEl = $('hud-score');
    const feverFillEl = $('hud-fever-fill');
    const feverBannerEl = $('hud-fever-banner');
    const multEl = $('hud-mult-badge');
    const feverActive = Boolean(hud.feverActive);
    const feverPct = Math.round(hud.feverPct * 100);

    animateHudScoreTo(hud.score);
    if (lastHudFeverActive !== feverActive) {
      lastHudFeverActive = feverActive;
      scoreEl.classList.toggle('fever-score', feverActive);
      feverFillEl.classList.toggle('fever-hot', feverActive);
      feverBannerEl.classList.toggle('hidden', !feverActive);
      if (!feverActive) lastHudFeverText = '';
    }
    if (lastHudFeverPct !== feverPct) {
      lastHudFeverPct = feverPct;
      feverFillEl.style.width = `${feverPct}%`;
    }
    if (feverActive) {
      const nextText = `${t('feverBanner')} • ${Number(hud.feverRemaining || 0).toFixed(1)}s`;
      if (lastHudFeverText !== nextText) {
        lastHudFeverText = nextText;
        feverBannerEl.textContent = nextText;
      }
    }
    if (multEl && !multEl.classList.contains('hidden')) {
      multEl.classList.add('hidden');
    }
    if (lastHudShield !== hud.shieldCharges) {
      lastHudShield = hud.shieldCharges;
      const shieldEl = $('hud-shield-badge');
      shieldEl.classList.toggle('hidden', hud.shieldCharges <= 0);
      shieldEl.textContent = hud.shieldCharges > 1 ? `🛡×${hud.shieldCharges}` : '🛡';
    }
    if (lastHudMagnet !== Boolean(hud.magnetActive)) {
      lastHudMagnet = Boolean(hud.magnetActive);
      const magEl = $('hud-magnet-badge');
      if (magEl) magEl.classList.toggle('hidden', !lastHudMagnet);
    }
    if (hud.score > 0) {
      const tapHintEl = $('tap-hint');
      if (tapHintEl && !tapHintEl.classList.contains('hidden')) {
        tapHintEl.classList.add('hidden');
      }
    }
  },
  onRevivePrompt: ({ score }) => {
    openReviveOverlay({ score });
  },
  onGameOver: async ({ score, rewardedUsedInRun }) => {
    $('stage-wrap').classList.remove('fever-active');
    $('hud-fever-banner').classList.add('hidden');

    const prevBest = storage.data.highScore;
    const isNewBest = storage.recordRun({ score });
    const newlyUnlocked = storage.syncScoreUnlocks(SKINS);
    updateGlobalCounters();

    // Smart Interstitial check before showing Game Over screen
    await adService.maybeShowInterstitial({
      rewardedUsedInRun,
      score,
      totalGames: storage.data.totalGames
    });

    $('hud').classList.add('hidden');
    $('go-score').textContent = fmtScore(score);
    $('go-best').textContent = fmtScore(storage.data.highScore);
    $('go-new-best').classList.toggle('hidden', !isNewBest);

    const unlockEl = $('go-unlock-pill');
    if (newlyUnlocked.length > 0) {
      const topOrb = newlyUnlocked[newlyUnlocked.length - 1];
      const lang = getLang();
      unlockEl.textContent = t('newOrbUnlocked').replace('{name}', topOrb.name[lang] || topOrb.name.tr);
      unlockEl.classList.remove('hidden');
    } else {
      unlockEl.classList.add('hidden');
    }

    renderNearGoal({ score, isNewBest, prevBest });
    $('screen-gameover').classList.remove('hidden');
    appUpdateService.maybeCompletePendingUpdate();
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

  renderShop();
  renderPrivacyModal();
}

function updateGlobalCounters() {
  $('menu-best').textContent = fmtScore(storage.data.highScore);
}

function renderNearGoal({ score, isNewBest, prevBest }) {
  const box = $('go-near-goal');
  const txt = $('go-near-text');
  const fill = $('go-near-fill');
  if (!box || !txt || !fill) return;
  const lang = getLang();

  // Priority 1: Close to beating High Score
  if (!isNewBest && prevBest >= 6 && prevBest - score > 0 && prevBest - score <= 12) {
    const rem = prevBest - score;
    txt.textContent = t('nearBest').replace('{n}', fmtScore(rem));
    fill.style.width = `${Math.min(96, Math.round((score / prevBest) * 100))}%`;
    box.classList.remove('hidden');
    return;
  }

  // Priority 3: Close to unlocking next score-based Orb
  const nextOrb = SKINS.find(
    (s) => s.unlockScore != null && !storage.data.unlockedSkins.includes(s.id) && s.unlockScore > storage.data.highScore
  );
  if (nextOrb && nextOrb.unlockScore - storage.data.highScore <= Math.max(30, Math.round(nextOrb.unlockScore * 0.18))) {
    const rem = nextOrb.unlockScore - storage.data.highScore;
    txt.textContent = t('nearSkinScore')
      .replace('{n}', fmtScore(rem))
      .replace('{name}', nextOrb.name[lang] || nextOrb.name.tr);
    fill.style.width = `${Math.min(96, Math.round((storage.data.highScore / nextOrb.unlockScore) * 100))}%`;
    box.classList.remove('hidden');
    return;
  }

  box.classList.add('hidden');
}

function updateMuteButtons() {
  const icon = storage.data.muted ? '🔇' : '🔊';
  $('btn-mute').textContent = icon;
  $('btn-hud-mute').textContent = icon;
  $('btn-mute').classList.toggle('muted-off', Boolean(storage.data.muted));
  $('btn-hud-mute').classList.toggle('muted-off', Boolean(storage.data.muted));
}

function updateMusicButtons() {
  const isMuted = Boolean(storage.data.musicMuted);
  if ($('btn-music')) {
    $('btn-music').textContent = '🎵';
    $('btn-music').classList.toggle('muted-off', isMuted);
  }
  if ($('btn-hud-music')) {
    $('btn-hud-music').textContent = '🎵';
    $('btn-hud-music').classList.toggle('muted-off', isMuted);
  }
}

function startRun() {
  audio.unlock();
  audio.playUi();

  $('screen-menu').classList.add('hidden');
  $('screen-gameover').classList.add('hidden');
  $('screen-revive').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('tap-hint').classList.remove('hidden');

  game.setSkin(storage.data.equippedSkin);
  game.startNewRun({
    startShield: false,
    bestScore: storage.data.highScore
  });
}

function goHome() {
  audio.stopPulse();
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
  appUpdateService.maybeCompletePendingUpdate();
}

// High-tension Revive 5-second countdown flow
function openReviveOverlay({ score = 0 } = {}) {
  clearInterval(reviveInterval);
  const overlay = $('screen-revive');
  const countEl = $('revive-count');
  const ringEl = $('revive-progress');
  const hookEl = $('revive-hook');
  const lang = getLang();

  if (hookEl) {
    const best = storage.data.highScore;
    const nextOrb = SKINS.find(
      (s) => s.unlockScore != null && !storage.data.unlockedSkins.includes(s.id) && s.unlockScore > score
    );
    if (best >= 6 && score > best) {
      hookEl.textContent = t('reviveHookNewBest');
      hookEl.classList.remove('hidden');
    } else if (best >= 6 && best - score <= 10 && best - score >= 0) {
      hookEl.textContent = t('reviveHookBest').replace('{n}', fmtScore(Math.max(1, best - score)));
      hookEl.classList.remove('hidden');
    } else if (nextOrb && nextOrb.unlockScore - score <= Math.max(25, Math.round(nextOrb.unlockScore * 0.15))) {
      hookEl.textContent = t('reviveHookSkin')
        .replace('{n}', fmtScore(nextOrb.unlockScore - score))
        .replace('{name}', nextOrb.name[lang] || nextOrb.name.tr);
      hookEl.classList.remove('hidden');
    } else {
      hookEl.classList.add('hidden');
    }
  }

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
    const unlocked = skin.unlockScore === 0 || storage.data.unlockedSkins.includes(skin.id);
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

    const themeTag = document.createElement('div');
    themeTag.className = 'skin-perk';
    themeTag.textContent = (skin.themeLabel && (skin.themeLabel[lang] || skin.themeLabel.tr)) || '';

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
        renderShop();
      });
    } else {
      btn.className = 'skin-btn locked';
      btn.disabled = true;
      btn.textContent = `🔒 ${t('unlockAtScore').replace('{n}', fmtScore(skin.unlockScore))}`;
    }

    card.append(preview, name, themeTag, btn);
    grid.appendChild(card);
  });
}

function renderPrivacyModal() {
  const body = $('privacy-body');
  if (!body) return;
  const lang = getLang();
  const sections = (I18N[lang] && I18N[lang].privacySections) || I18N.tr.privacySections || [];
  body.innerHTML = '';
  sections.forEach((sec) => {
    const box = document.createElement('div');
    box.className = 'privacy-section';
    const h = document.createElement('h4');
    h.textContent = sec.h;
    const p = document.createElement('p');
    p.textContent = sec.p;
    box.append(h, p);
    body.appendChild(box);
  });
}

// Event Bindings
function bindEvents() {
  const canvas = $('game-canvas');

  // Instant zero-latency tap on canvas
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.handleTap();
  });

  // Keyboard support for desktop testing, ultra-fast retry, & web-only secret orb unlock
  let secretKeyBuffer = '';
  let secretKeyLastAt = 0;

  const unlockAllOrbsWebOnly = () => {
    const cap = window.Capacitor;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return;
    for (const skin of SKINS) {
      if (!storage.data.unlockedSkins.includes(skin.id)) {
        storage.data.unlockedSkins.push(skin.id);
      }
    }
    storage.save();
    renderShop();
    audio.unlock();
    audio.playReward();
    showToast(t('secretOrbsUnlocked'));
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (game.state === 'ORBITING') {
        e.preventDefault();
        game.handleTap();
      } else if (!$('screen-gameover').classList.contains('hidden')) {
        e.preventDefault();
        startRun();
      }
      return;
    }

    if (e.repeat) return;

    // Web-only secret shortcut (Ctrl+Shift+U) or typing "orbit"
    if (e.ctrlKey && e.shiftKey && e.code === 'KeyU') {
      e.preventDefault();
      unlockAllOrbsWebOnly();
      return;
    }

    if (!e.ctrlKey && !e.altKey && !e.metaKey) {
      const now = performance.now();
      if (now - secretKeyLastAt > 3000) secretKeyBuffer = '';
      secretKeyLastAt = now;

      const codeMap = { KeyO: 'o', KeyR: 'r', KeyB: 'b', KeyI: 'i', KeyT: 't' };
      const ch = codeMap[e.code] || (e.key === 'İ' || e.key === 'i' || e.key === 'ı' ? 'i' : e.key.toLowerCase());
      if (ch.length === 1) {
        secretKeyBuffer = (secretKeyBuffer + ch).slice(-10);
        if (secretKeyBuffer.endsWith('orbit')) {
          secretKeyBuffer = '';
          unlockAllOrbsWebOnly();
        }
      }
    }
  });

  window.addEventListener('resize', () => game.resize());

  $('btn-play').addEventListener('click', startRun);
  $('btn-retry').addEventListener('click', startRun);
  $('btn-go-home').addEventListener('click', goHome);

  const openOrbs = () => {
    audio.playUi();
    renderShop();
    $('modal-shop').classList.remove('hidden');
  };
  $('btn-go-shop').addEventListener('click', openOrbs);
  $('btn-open-shop').addEventListener('click', openOrbs);

  $('btn-open-privacy').addEventListener('click', () => {
    audio.playUi();
    renderPrivacyModal();
    $('modal-privacy').classList.remove('hidden');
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

  // Music toggles (independent of SFX)
  const toggleMusic = () => {
    storage.data.musicMuted = !storage.data.musicMuted;
    storage.save();
    audio.setMusicMuted(storage.data.musicMuted);
    updateMusicButtons();
    if (!storage.data.muted) audio.playUi();
    if (!storage.data.musicMuted && (game.state === 'ORBITING' || game.state === 'FLYING' || game.state === 'WARPING')) {
      audio.startPulse();
    }
  };
  if ($('btn-music')) $('btn-music').addEventListener('click', toggleMusic);
  if ($('btn-hud-music')) $('btn-hud-music').addEventListener('click', toggleMusic);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.stopPulse();
    } else if (game.state === 'ORBITING' || game.state === 'FLYING' || game.state === 'WARPING') {
      audio.startPulse();
    } else {
      appUpdateService.checkForUpdate();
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
}

// Boot
async function init() {
  storage.syncScoreUnlocks(SKINS);
  game.setSkin(storage.data.equippedSkin);
  updateMuteButtons();
  updateMusicButtons();
  updateGlobalCounters();
  applyI18n();
  bindEvents();
  game.start();
  await adService.init();
  setTimeout(() => {
    appUpdateService.checkForUpdate({ force: true });
  }, 600);
}

init();
