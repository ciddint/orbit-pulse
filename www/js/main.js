// Orbit Pulse — Pure Hyper-Casual App Controller, Orbs Gallery, Cosmic League & Ad Monetization

import {
  ADMOB_CONFIG,
  I18N,
  LEAGUES,
  LEAGUE_RIVALS,
  SKINS
} from './config.js';
import { storage } from './storage.js';
import { SoundEngine } from './audio.js';
import { AdService } from './adService.js';
import { OrbitGame } from './game.js';

const $ = (id) => document.getElementById(id);

const audio = new SoundEngine(storage.data.muted);

let reviveInterval = null;
let toastTimer = null;
let activeChallengeScore = 0;
let displayedHudScore = 0;
let targetHudScore = 0;
let scoreRollRaf = null;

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
    void scoreEl.offsetWidth;
    scoreEl.classList.add('score-pop');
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

try {
  const params = new URLSearchParams(window.location.search);
  const ch = Number(params.get('challenge') || 0);
  if (Number.isFinite(ch) && ch >= 3 && ch <= 9999) {
    activeChallengeScore = Math.floor(ch);
  }
} catch {
  // Ignore URL parse issues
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
    const multEl = $('hud-mult-badge');
    animateHudScoreTo(hud.score);
    scoreEl.classList.toggle('fever-score', Boolean(hud.feverActive));
    feverFillEl.style.width = `${Math.round(hud.feverPct * 100)}%`;
    feverFillEl.classList.toggle('fever-hot', Boolean(hud.feverActive));
    $('stage-wrap').classList.toggle('fever-active', Boolean(hud.feverActive));
    feverBannerEl.classList.toggle('hidden', !hud.feverActive);
    if (hud.feverActive) {
      feverBannerEl.textContent = `${t('feverBanner')} • ${Number(hud.feverRemaining || 0).toFixed(1)}s`;
    }
    if (multEl) {
      const m = hud.multiplier || 1;
      multEl.classList.toggle('hidden', m <= 1);
      multEl.classList.toggle('m3', m === 3);
      multEl.classList.toggle('m4', m >= 4);
      if (m > 1) multEl.textContent = `${m}x`;
    }
    const shieldEl = $('hud-shield-badge');
    shieldEl.classList.toggle('hidden', hud.shieldCharges <= 0);
    shieldEl.textContent = hud.shieldCharges > 1 ? `🛡×${hud.shieldCharges}` : '🛡';
    const magEl = $('hud-magnet-badge');
    if (magEl) magEl.classList.toggle('hidden', !hud.magnetActive);
    if (hud.score > 0) {
      $('tap-hint').classList.add('hidden');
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
  updateLeagueBadge();
  updateChallengeBanner();
  renderShop();
  renderRevenueModal();
  renderLeagueModal();
}

function getPlayerLeague(score = storage.data.highScore) {
  let idx = 0;
  for (let i = 0; i < LEAGUES.length; i++) {
    if (score >= LEAGUES[i].minScore) idx = i;
  }
  return { league: LEAGUES[idx], next: LEAGUES[idx + 1] || null, idx };
}

function updateLeagueBadge() {
  const lang = getLang();
  const { league } = getPlayerLeague();
  const iconEl = $('menu-league-icon');
  const nameEl = $('menu-league-name');
  if (iconEl) iconEl.textContent = league.icon;
  if (nameEl) {
    nameEl.textContent = league.name[lang] || league.name.tr;
    nameEl.style.color = league.color;
  }
}

function updateChallengeBanner() {
  const el = $('challenge-banner');
  if (!el) return;
  if (activeChallengeScore > 0) {
    el.textContent = t('challengeBanner').replace('{n}', fmtScore(activeChallengeScore));
    el.classList.remove('hidden');
  } else {
    el.classList.add('hidden');
  }
}

function updateGlobalCounters() {
  $('menu-best').textContent = fmtScore(storage.data.highScore);
  updateStartShieldButton();
  updateLeagueBadge();
}

function updateStartShieldButton() {
  const btn = $('btn-start-shield');
  const lbl = $('start-shield-label');
  const armed = Boolean(storage.data.pendingStartShield);
  btn.classList.toggle('armed', armed);
  lbl.textContent = armed ? t('shieldReady') : t('startShield');
}

function renderNearGoal({ score, isNewBest, prevBest }) {
  const box = $('go-near-goal');
  const txt = $('go-near-text');
  const fill = $('go-near-fill');
  if (!box || !txt || !fill) return;
  const lang = getLang();

  // Priority 1: Close to active challenge
  const chWin = Math.max(150, Math.round(activeChallengeScore * 0.3));
  if (activeChallengeScore > 0 && score < activeChallengeScore && activeChallengeScore - score <= chWin) {
    const rem = activeChallengeScore - score;
    txt.textContent = t('nearChallenge').replace('{n}', fmtScore(rem));
    fill.style.width = `${Math.min(96, Math.round((score / activeChallengeScore) * 100))}%`;
    box.classList.remove('hidden');
    return;
  }

  // Priority 2: Close to beating High Score
  const bestWin = Math.max(150, Math.round(prevBest * 0.28));
  if (!isNewBest && prevBest >= 50 && prevBest - score > 0 && prevBest - score <= bestWin) {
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
  if (nextOrb && nextOrb.unlockScore - storage.data.highScore <= Math.max(200, Math.round(nextOrb.unlockScore * 0.35))) {
    const rem = nextOrb.unlockScore - storage.data.highScore;
    txt.textContent = t('nearSkinScore')
      .replace('{n}', fmtScore(rem))
      .replace('{name}', nextOrb.name[lang] || nextOrb.name.tr);
    fill.style.width = `${Math.min(96, Math.round((storage.data.highScore / nextOrb.unlockScore) * 100))}%`;
    box.classList.remove('hidden');
    return;
  }

  // Priority 4: Progress toward next Cosmic League
  const { league, next } = getPlayerLeague(storage.data.highScore);
  if (next) {
    const rem = Math.max(1, next.minScore - storage.data.highScore);
    const span = Math.max(1, next.minScore - league.minScore);
    txt.textContent = t('nearLeague')
      .replace('{n}', fmtScore(rem))
      .replace('{name}', `${next.icon} ${next.name[lang] || next.name.tr}`);
    fill.style.width = `${Math.min(96, Math.round(((storage.data.highScore - league.minScore) / span) * 100))}%`;
    box.classList.remove('hidden');
    return;
  }

  box.classList.add('hidden');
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
  game.startNewRun({
    startShield: useShield,
    bestScore: storage.data.highScore,
    challengeScore: activeChallengeScore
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
    const bestWin = Math.max(150, Math.round(best * 0.25));
    if (best >= 50 && score > best) {
      hookEl.textContent = t('reviveHookNewBest');
      hookEl.classList.remove('hidden');
    } else if (best >= 50 && best - score <= bestWin && best - score >= 0) {
      hookEl.textContent = t('reviveHookBest').replace('{n}', fmtScore(Math.max(1, best - score)));
      hookEl.classList.remove('hidden');
    } else if (nextOrb && nextOrb.unlockScore - score <= Math.max(160, Math.round(nextOrb.unlockScore * 0.25))) {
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
        }
        storage.save();
        renderShop();
      });
    } else {
      btn.className = 'skin-btn locked';
      btn.disabled = true;
      btn.textContent = `🔒 ${t('unlockAtScore').replace('{n}', fmtScore(skin.unlockScore))}`;
    }

    card.append(preview, name, btn);
    grid.appendChild(card);
  });
}

function renderLeagueModal() {
  const list = $('league-list');
  if (!list) return;
  const lang = getLang();
  const best = storage.data.highScore;
  const { league, next } = getPlayerLeague(best);

  $('league-modal-icon').textContent = league.icon;
  $('league-modal-name').textContent = league.name[lang] || league.name.tr;
  $('league-modal-name').style.color = league.color;

  if (next) {
    const rem = Math.max(1, next.minScore - best);
    const span = Math.max(1, next.minScore - league.minScore);
    const pct = Math.min(100, Math.round(((best - league.minScore) / span) * 100));
    $('league-modal-next').textContent = `${t('leagueNext').replace('{n}', fmtScore(rem))} (${next.icon} ${next.name[lang] || next.name.tr})`;
    $('league-modal-fill').style.width = `${pct}%`;
  } else {
    $('league-modal-next').textContent = t('leagueMax');
    $('league-modal-fill').style.width = '100%';
  }

  const entries = [
    ...LEAGUE_RIVALS.map((r) => ({ ...r, isYou: false })),
    { name: `👑 ${t('leagueYou')}`, score: best, isYou: true }
  ].sort((a, b) => b.score - a.score || (a.isYou ? -1 : 1));

  list.innerHTML = '';
  entries.forEach((entry, i) => {
    const row = document.createElement('div');
    row.className = `league-row${entry.isYou ? ' is-you' : ''}`;
    row.innerHTML = `
      <div><span class="league-rank">#${i + 1}</span> ${entry.name}</div>
      <strong>${fmtScore(entry.score)}</strong>
    `;
    list.appendChild(row);
  });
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

  // Keyboard support for desktop testing & ultra-fast retry
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      if (game.state === 'ORBITING') {
        e.preventDefault();
        game.handleTap();
      } else if (!$('screen-gameover').classList.contains('hidden')) {
        e.preventDefault();
        startRun();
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

  const openLeague = () => {
    audio.playUi();
    renderLeagueModal();
    $('modal-league').classList.remove('hidden');
  };
  $('btn-open-league').addEventListener('click', openLeague);
  $('btn-open-league-nav').addEventListener('click', openLeague);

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

  // Share Challenge Link
  $('btn-share-challenge').addEventListener('click', async () => {
    const best = Math.max(50, storage.data.highScore || 100);
    const url = `https://ciddint.github.io/orbit-pulse/?challenge=${best}`;
    audio.playUi();
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Orbit Pulse', text: t('challengeBanner').replace('{n}', best), url });
        return;
      }
    } catch {
      // User cancelled share or unsupported, fallback to clipboard
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(t('challengeCopied'));
        return;
      }
    } catch {
      // Fallback below
    }
    window.prompt('Challenge Link:', url);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.stopPulse();
    } else if (game.state === 'ORBITING' || game.state === 'FLYING' || game.state === 'WARPING') {
      audio.startPulse();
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
  storage.syncScoreUnlocks(SKINS);
  game.setSkin(storage.data.equippedSkin);
  updateMuteButtons();
  updateGlobalCounters();
  applyI18n();
  bindEvents();
  game.start();
  await adService.init();
}

init();
