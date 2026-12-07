// Orbit Pulse — 60fps Hyper-Casual One-Tap Arcade Canvas Engine

import { ADMOB_CONFIG, SKINS, STAGE_PALETTES, I18N } from './config.js';

const WORLD_WIDTH = 420;
const ORB_RADIUS = 11;
const LAUNCH_SPEED = 940;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function angleDiff(a, b) {
  return Math.abs(normalizeAngle(a - b));
}

export class OrbitGame {
  constructor(canvas, { audio, onHudUpdate, onRevivePrompt, onGameOver, getLang }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;
    this.onRevivePrompt = onRevivePrompt;
    this.onGameOver = onGameOver;
    this.getLang = getLang;

    this.width = WORLD_WIDTH;
    this.height = 740;
    this.scale = 1;
    this.offsetX = 0;

    this.state = 'MENU'; // MENU | ORBITING | FLYING | WARPING | DYING | PAUSED_REVIVE | GAMEOVER
    this.skin = SKINS[0];
    this.upgrades = {};
    this.time = 0;
    this.lastFrame = 0;
    this.rafId = null;

    // Run stats
    this.score = 0;
    this.runCoins = 0;
    this.perfectsInRun = 0;
    this.feversInRun = 0;
    this.combo = 0;
    this.feverCharge = 0; // 0..threshold
    this.feverTimer = 0;
    this.magnetTimer = 0;
    this.shieldCharges = 0;
    this.nextMilestoneIdx = 0;
    this.reviveUsed = false;
    this.rewardedUsedInRun = false;
    this.bestScoreToBeat = 0;
    this.bestBeatenInRun = false;
    this.challengeTarget = 0;
    this.challengeBeatenInRun = false;
    this.nearMissPending = false;
    this.warpStepsLeft = 0;
    this.warpStepTimer = 0;

    // World entities
    this.rings = [];
    this.currentRing = null;
    this.targetRing = null;
    this.gems = [];
    this.powerups = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.stars = [];
    this.speedLines = [];
    this.trail = [];

    // Orb state
    this.orb = {
      x: WORLD_WIDTH / 2,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      orbitDir: 1
    };

    // Camera & juice
    this.cameraY = 0;
    this.targetCameraY = 0;
    this.shake = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this.hitStopTimer = 0;
    this.feverSparksTimer = 0;
    this.feverHudTick = 0;
    this.deathTimer = 0;
    this.hueShift = 0;

    this.initStars();
    this.resize();
    this.setupDemoWorld();
  }

  t(key) {
    const lang = this.getLang ? this.getLang() : 'tr';
    return (I18N[lang] && I18N[lang][key]) || I18N.tr[key] || key;
  }

  vibrate(pattern) {
    if (this.audio?.muted) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  setSkin(skinId) {
    this.skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
  }

  getPerks() {
    return (this.skin && this.skin.perks) || {};
  }

  getFeverThreshold() {
    return this.getPerks().feverThreshold || 3;
  }

  getFeverDuration() {
    const base = this.getPerks().feverDuration || 7.0;
    return base + (this.upgrades?.feverDur || 0) * 0.4;
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 65; i++) {
      this.stars.push({
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * 1200,
        r: 0.7 + Math.random() * 1.9,
        alpha: 0.25 + Math.random() * 0.65,
        depth: 0.15 + Math.random() * 0.55,
        twinkle: Math.random() * Math.PI * 2
      });
    }
    this.speedLines = [];
    for (let i = 0; i < 18; i++) {
      this.speedLines.push({
        x: Math.random() * WORLD_WIDTH,
        y: Math.random() * 900,
        len: 45 + Math.random() * 95,
        speed: 680 + Math.random() * 620,
        color: i % 2 === 0 ? 'rgba(255, 234, 0, 0.35)' : 'rgba(255, 60, 172, 0.32)'
      });
    }
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    this.scale = rect.width / WORLD_WIDTH;
    this.height = rect.height / this.scale;
    this.ctx.setTransform(dpr * this.scale, 0, 0, dpr * this.scale, 0, 0);
  }

  getPalette() {
    const idx = Math.floor(this.score / 10) % STAGE_PALETTES.length;
    return STAGE_PALETTES[idx];
  }

  setupDemoWorld() {
    this.rings = [];
    this.gems = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.trail = [];
    this.score = 0;

    const r0 = this.createRing(WORLD_WIDTH / 2, 0, 0, true);
    const r1 = this.createNextRingFrom(r0, 1);
    const r2 = this.createNextRingFrom(r1, 2);
    this.rings.push(r0, r1, r2);
    this.currentRing = r0;
    this.targetRing = r1;

    this.orb.angle = -Math.PI / 2;
    this.orb.orbitDir = 1;
    this.positionOrbOnCurrentRing();

    this.cameraY = r0.y - this.height * 0.75;
    this.targetCameraY = this.cameraY;
  }

  startNewRun({ startShield = false, headstart = false, bestScore = 0, challengeScore = 0, upgrades = {} } = {}) {
    const perks = this.getPerks();
    this.upgrades = upgrades || {};
    this.score = 0;
    this.runCoins = 0;
    this.perfectsInRun = 0;
    this.feversInRun = 0;
    this.combo = 0;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.magnetTimer = perks.startMagnetSec || 0;
    this.shieldCharges = (perks.startShield || 0) + (startShield ? 1 : 0);
    this.nextMilestoneIdx = 0;
    this.reviveUsed = false;
    this.rewardedUsedInRun = false;
    this.bestScoreToBeat = bestScore >= 5 ? bestScore : 0;
    this.bestBeatenInRun = false;
    this.challengeTarget = challengeScore > 0 ? challengeScore : 0;
    this.challengeBeatenInRun = false;
    this.nearMissPending = false;
    this.warpStepsLeft = 0;
    this.warpStepTimer = 0;
    this.shake = 0;
    this.flashAlpha = 0;
    this.trail = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.gems = [];
    this.powerups = [];
    this.rings = [];

    const r0 = this.createRing(WORLD_WIDTH / 2, 0, 0, true);
    const r1 = this.createNextRingFrom(r0, 1);
    const r2 = this.createNextRingFrom(r1, 2);
    const r3 = this.createNextRingFrom(r2, 3);
    this.rings.push(r0, r1, r2, r3);
    this.currentRing = r0;
    this.targetRing = r1;
    this.spawnGemsBetween(r0, r1, 1);
    this.spawnGemsBetween(r1, r2, 2);

    this.orb.angle = Math.PI * 0.35; // Start slightly off-angle so player sees rotation immediately
    this.orb.orbitDir = 1;
    this.positionOrbOnCurrentRing();

    this.cameraY = r0.y - this.height * 0.75;
    this.targetCameraY = this.cameraY;
    this.state = 'ORBITING';

    this.audio.setPulseState({ score: 0, combo: 0, fever: false });
    this.audio.startPulse();

    if (this.shieldCharges > 0 || this.magnetTimer > 0) {
      const tags = [];
      if (this.shieldCharges > 0) tags.push(this.shieldCharges > 1 ? `🛡×${this.shieldCharges}` : '🛡');
      if (this.magnetTimer > 0) tags.push(`🧲 ${Math.round(this.magnetTimer)}s`);
      this.addPopup(r0.x, r0.y - 54, tags.join('  '), '#38f9d7', 1.0);
    }

    if (headstart) {
      this.startWarpSequence(ADMOB_CONFIG.caps.headstartRings || 8, true);
    }

    this.emitHud();
  }

  revive() {
    this.reviveUsed = true;
    this.rewardedUsedInRun = true;
    this.shieldCharges = Math.max(1, this.shieldCharges + 1);
    this.state = 'ORBITING';
    this.trail = [];
    // Reset unstable timer on current ring if any
    if (this.currentRing) {
      this.currentRing.life = this.currentRing.maxLife;
    }
    // Place orb safely facing opposite of target so player gets a calm breath
    const toTarget = Math.atan2(this.targetRing.y - this.currentRing.y, this.targetRing.x - this.currentRing.x);
    this.orb.angle = normalizeAngle(toTarget + Math.PI);
    this.positionOrbOnCurrentRing();
    this.spawnShockwave(this.currentRing.x, this.currentRing.y, '#38f9d7', 85);
    this.addPopup(this.currentRing.x, this.currentRing.y - 50, this.t('shieldReady'), '#38f9d7');
    this.audio.playReward();
    this.audio.setPulseState({ score: this.score, combo: this.combo, fever: this.feverTimer > 0 });
    this.audio.startPulse();
    this.emitHud();
  }

  createRing(x, y, index, isStart = false) {
    // Difficulty scales smoothly with index
    const diff = Math.min(1, index / 35);

    // Special ring archetypes
    let kind = 'normal';
    if (!isStart && index > 0 && index % 25 === 0) {
      kind = 'boss';
    } else if (!isStart && index >= 18 && index % 14 === 0) {
      kind = 'warp';
    } else if (!isStart && index >= 15 && Math.random() < 0.22) {
      kind = 'gravity';
    }

    const radius = isStart
      ? 38
      : kind === 'boss'
        ? 42
        : clamp(38 - diff * 13 + (Math.random() * 4 - 2), 24, 38);
    const orbitSpeed = isStart ? 2.15 : 2.15 + diff * 1.45;

    // Horizontal motion after score 4 (not on boss or warp rings)
    let moveAmp = 0;
    let moveSpeed = 0;
    if (!isStart && kind === 'normal' && index >= 4 && Math.random() < clamp(0.28 + diff * 0.45, 0, 0.72)) {
      moveAmp = 34 + Math.random() * (42 + diff * 22);
      moveSpeed = 1.15 + Math.random() * (0.95 + diff * 0.7);
    }

    // Rotating blocker arcs after score 8 (boss rings get 3 armor arcs with wide gaps)
    const blockers = [];
    if (kind === 'boss') {
      const baseAngle = Math.random() * Math.PI * 2;
      const speed = 1.45 * (Math.random() < 0.5 ? 1 : -1);
      for (let i = 0; i < 3; i++) {
        blockers.push({
          angle: baseAngle + (i * Math.PI * 2) / 3,
          arc: 0.62,
          speed,
          radius: radius + 18
        });
      }
    } else if (!isStart && kind !== 'warp' && index >= 8 && Math.random() < clamp(0.26 + diff * 0.4, 0, 0.65)) {
      const count = index >= 20 && Math.random() < 0.38 ? 2 : 1;
      const arcSize = clamp(0.82 + diff * 0.38, 0.82, 1.18);
      const speed = (1.3 + Math.random() * 1.2) * (Math.random() < 0.5 ? 1 : -1);
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        blockers.push({
          angle: baseAngle + (i * Math.PI * 2) / count,
          arc: arcSize,
          speed,
          radius: radius + 17
        });
      }
    }

    // Golden bonus ring occasionally
    const isBonus = !isStart && kind === 'normal' && index >= 3 && index % 6 === 0;

    // Shrinking unstable timer on higher scores (gives 5.8s to jump)
    const maxLife = !isStart && kind === 'normal' && index >= 12 && Math.random() < 0.35 ? 5.8 : 0;

    return {
      index,
      kind,
      baseX: clamp(x, 78 + moveAmp, WORLD_WIDTH - 78 - moveAmp),
      x: clamp(x, 78 + moveAmp, WORLD_WIDTH - 78 - moveAmp),
      y,
      radius,
      orbitSpeed,
      moveAmp,
      moveSpeed,
      movePhase: Math.random() * Math.PI * 2,
      blockers,
      isBonus,
      maxLife,
      life: maxLife,
      pulse: Math.random() * Math.PI * 2,
      captured: isStart
    };
  }

  createNextRingFrom(prevRing, index) {
    const gapY = 185 + Math.random() * 58; // 185..243 vertical distance
    // Alternate left/right somewhat so shots stay interesting
    let targetX;
    if (index === 1) {
      targetX = WORLD_WIDTH / 2 + (Math.random() < 0.5 ? -55 : 55);
    } else {
      const minX = 82;
      const maxX = WORLD_WIDTH - 82;
      // Avoid stacking directly vertically too often
      for (let tries = 0; tries < 5; tries++) {
        targetX = minX + Math.random() * (maxX - minX);
        if (Math.abs(targetX - prevRing.baseX) > 48) break;
      }
    }
    return this.createRing(targetX, prevRing.y - gapY, index, false);
  }

  spawnGemsBetween(r1, r2, index) {
    const gemSpawnChance = clamp(0.72 + (this.upgrades?.magnetPower || 0) * 0.06, 0.72, 0.96);
    if (Math.random() > gemSpawnChance && index > 1) return;
    const count = r2.isBonus ? 3 : Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : 0.35 + (i / (count - 1)) * 0.3;
      const gx = lerp(r1.baseX, r2.baseX, t) + (Math.random() * 18 - 9);
      const gy = lerp(r1.y, r2.y, t);
      this.gems.push({
        x: gx,
        y: gy,
        r: 8,
        value: r2.isBonus ? 2 : 1,
        collected: false,
        phase: Math.random() * Math.PI * 2
      });
    }

    // Occasionally spawn a rare Magnet or Shield power-up orb
    if (index >= 4 && index % 5 === 0 && Math.random() < 0.7) {
      const kind = this.shieldCharges === 0 && Math.random() < 0.5 ? 'shield' : 'magnet';
      const px = clamp((r1.baseX + r2.baseX) / 2 + (Math.random() * 54 - 27), 56, WORLD_WIDTH - 56);
      const py = (r1.y + r2.y) / 2;
      this.powerups.push({
        x: px,
        y: py,
        r: 13,
        kind,
        collected: false,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  positionOrbOnCurrentRing() {
    if (!this.currentRing) return;
    const dist = this.currentRing.radius + 17;
    this.orb.x = this.currentRing.x + Math.cos(this.orb.angle) * dist;
    this.orb.y = this.currentRing.y + Math.sin(this.orb.angle) * dist;
  }

  handleTap() {
    if (this.state !== 'ORBITING') return;
    this.audio.unlock();
    this.audio.playLaunch(this.feverTimer > 0);
    this.vibrate(8);

    // Launch radially outward along current orb angle
    const angle = this.orb.angle;
    this.orb.vx = Math.cos(angle) * LAUNCH_SPEED;
    this.orb.vy = Math.sin(angle) * LAUNCH_SPEED;
    this.nearMissPending = false;
    this.state = 'FLYING';
    this.trail = [];

    // Launch particles
    this.spawnBurst(this.orb.x, this.orb.y, this.getOrbColor(), 10, 140);
  }

  startWarpSequence(steps, isHeadstart = false) {
    this.state = 'WARPING';
    this.warpStepsLeft = steps;
    this.warpStepTimer = 0.02;
    this.trail = [];
    this.flashColor = '#38f9d7';
    this.flashAlpha = 0.3;
    this.audio.playWarp();
    this.vibrate([16, 20, 24]);
    this.addPopup(
      this.currentRing.x,
      this.currentRing.y - 62,
      isHeadstart ? `🚀 ${this.t('warpGate')}` : this.t('warpGate'),
      '#38f9d7',
      1.2
    );
  }

  advanceWarpStep() {
    if (this.warpStepsLeft <= 0) {
      this.state = 'ORBITING';
      const toTarget = Math.atan2(this.targetRing.y - this.currentRing.y, this.targetRing.x - this.currentRing.x);
      this.orb.angle = normalizeAngle(toTarget + Math.PI);
      this.positionOrbOnCurrentRing();
      this.trail = [];
      this.spawnShockwave(this.currentRing.x, this.currentRing.y, '#38f9d7', 90);
      this.emitHud();
      return;
    }

    this.warpStepsLeft -= 1;
    const nextRing = this.rings.find((r) => r.index === this.currentRing.index + 1) || this.targetRing;
    if (!nextRing) {
      this.warpStepsLeft = 0;
      this.state = 'ORBITING';
      return;
    }

    nextRing.captured = true;
    nextRing.blockers = [];
    this.currentRing = nextRing;
    this.orb.x = nextRing.x;
    this.orb.y = nextRing.y;
    this.trail.push({ x: nextRing.x, y: nextRing.y, life: 0.25 });
    if (this.trail.length > 18) this.trail.shift();

    this.score += 1;
    this.runCoins += 1;
    this.spawnBurst(nextRing.x, nextRing.y, '#38f9d7', 8, 170);

    while (this.rings[this.rings.length - 1].index < this.currentRing.index + 3) {
      const prev = this.rings[this.rings.length - 1];
      const next = this.createNextRingFrom(prev, prev.index + 1);
      this.rings.push(next);
      this.spawnGemsBetween(prev, next, next.index);
    }

    this.targetRing = this.rings.find((r) => r.index === this.currentRing.index + 1) || this.rings[this.rings.length - 1];
    this.rings = this.rings.filter((r) => r.index >= this.currentRing.index - 1);
    this.gems = this.gems.filter((g) => !g.collected && g.y < this.currentRing.y + 250);
    this.powerups = this.powerups.filter((pu) => !pu.collected && pu.y < this.currentRing.y + 250);
    this.targetCameraY = this.currentRing.y - this.height * 0.75;
    this.audio.setPulseState({ score: this.score, combo: this.combo, fever: this.feverTimer > 0 });
    this.emitHud();
  }

  getOrbColor() {
    if (this.feverTimer > 0) return '#ffea00';
    if (this.skin.rainbow) {
      return `hsl(${Math.floor(this.hueShift) % 360}, 95%, 65%)`;
    }
    return this.skin.color;
  }

  start() {
    if (this.rafId) return;
    this.lastFrame = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  update(rawDt) {
    let dt = rawDt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      dt = rawDt * 0.18;
    }
    this.time += dt;
    this.hueShift += dt * 160;

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);

    // Update rings (movement + blockers + pulse)
    for (const ring of this.rings) {
      ring.pulse += dt * 3;
      if (ring.moveAmp > 0) {
        ring.movePhase += dt * ring.moveSpeed;
        ring.x = ring.baseX + Math.sin(ring.movePhase) * ring.moveAmp;
      }
      for (const b of ring.blockers) {
        b.angle = normalizeAngle(b.angle + dt * b.speed);
      }
    }

    // Fever & magnet countdowns
    if (this.feverTimer > 0 && (this.state === 'ORBITING' || this.state === 'FLYING')) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      for (const sl of this.speedLines) {
        sl.y += sl.speed * dt;
        if (sl.y > this.height + 40) {
          sl.y = -sl.len - Math.random() * 60;
          sl.x = Math.random() * WORLD_WIDTH;
        }
      }
      this.feverSparksTimer += dt;
      if (this.feverSparksTimer >= 0.04) {
        this.feverSparksTimer = 0;
        this.spawnBurst(
          this.orb.x,
          this.orb.y,
          Math.random() < 0.5 ? '#ffea00' : '#ff3cac',
          2,
          95
        );
      }
      this.feverHudTick += rawDt;
      if (this.feverTimer === 0 || this.feverHudTick >= 0.1) {
        this.feverHudTick = 0;
        if (this.feverTimer === 0) this.feverCharge = 0;
        this.emitHud();
      }
    }
    if (this.magnetTimer > 0 && (this.state === 'ORBITING' || this.state === 'FLYING')) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.magnetTimer === 0) {
        this.emitHud();
      }
    }

    if (this.state === 'MENU') {
      // Gentle idle animation in background
      this.orb.angle = normalizeAngle(this.orb.angle + dt * 1.8);
      this.positionOrbOnCurrentRing();
    } else if (this.state === 'WARPING') {
      for (const sl of this.speedLines) {
        sl.y += sl.speed * 1.35 * dt;
        if (sl.y > this.height + 40) {
          sl.y = -sl.len - Math.random() * 60;
          sl.x = Math.random() * WORLD_WIDTH;
        }
      }
      this.warpStepTimer -= dt;
      if (this.warpStepTimer <= 0) {
        this.warpStepTimer = 0.095;
        this.advanceWarpStep();
      }
    } else if (this.state === 'ORBITING') {
      const feverMult = this.feverTimer > 0 ? 0.92 : 1;
      const lockMult = this.currentRing.index < 2 && this.isAimLocked() ? 0.62 : 1;
      this.orb.angle = normalizeAngle(
        this.orb.angle + dt * this.currentRing.orbitSpeed * feverMult * lockMult * this.orb.orbitDir
      );
      this.positionOrbOnCurrentRing();

      // Unstable ring timer
      if (this.currentRing.maxLife > 0) {
        this.currentRing.life -= dt;
        if (this.currentRing.life <= 0) {
          this.triggerCrash('timeout');
        }
      }
    } else if (this.state === 'FLYING') {
      this.updateFlying(dt);
    } else if (this.state === 'DYING') {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) {
        if (!this.reviveUsed && this.score >= 3 && this.onRevivePrompt) {
          this.state = 'PAUSED_REVIVE';
          this.audio.stopPulse();
          this.onRevivePrompt({ score: this.score, runCoins: this.runCoins });
        } else {
          this.finishGameOver();
        }
      }
    }

    // Smooth camera follow
    this.cameraY = lerp(this.cameraY, this.targetCameraY, 1 - Math.exp(-7.5 * dt));

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r = lerp(s.r, s.maxR, 1 - Math.exp(-9 * dt));
      s.alpha -= dt * 2.2;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }

    // Update floating text popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 48 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  updateFlying(dt) {
    // Sub-step physics so fast orb never tunnels through rings, blockers, or gems
    const steps = 4;
    const stepDt = dt / steps;
    const isFever = this.feverTimer > 0;

    for (let s = 0; s < steps; s++) {
      this.orb.x += this.orb.vx * stepDt;
      this.orb.y += this.orb.vy * stepDt;

      // Record trail
      if (s % 2 === 0) {
        this.trail.push({ x: this.orb.x, y: this.orb.y, life: 0.24 });
        if (this.trail.length > 26) this.trail.shift();
      }

      // Gravity well attraction on gravity rings
      for (const ring of this.rings) {
        if (ring.kind !== 'gravity' || ring === this.currentRing || ring.index <= this.currentRing.index) continue;
        const gdx = ring.x - this.orb.x;
        const gdy = ring.y - this.orb.y;
        const gdist = Math.hypot(gdx, gdy);
        if (gdist > 1 && gdist < ring.radius + 118) {
          const pull = 520 * stepDt;
          this.orb.vx += (gdx / gdist) * pull;
          this.orb.vy += (gdy / gdist) * pull;
        }
      }

      // Check gems with slight magnet pull (strong when Magnet power-up or Fever is active)
      const bonusMagnet = (this.upgrades?.magnetPower || 0) * 22;
      for (const g of this.gems) {
        if (g.collected) continue;
        const dx = g.x - this.orb.x;
        const dy = g.y - this.orb.y;
        const dist = Math.hypot(dx, dy);
        const magnetDist = this.magnetTimer > 0 ? 185 + bonusMagnet : isFever ? 140 + bonusMagnet : 42 + bonusMagnet;
        if (dist < magnetDist) {
          g.x = lerp(g.x, this.orb.x, this.magnetTimer > 0 || isFever ? 0.48 : 0.35);
          g.y = lerp(g.y, this.orb.y, this.magnetTimer > 0 || isFever ? 0.48 : 0.35);
        }
        if (dist < ORB_RADIUS + g.r + 9) {
          g.collected = true;
          const gemMult = this.getPerks().gemMultiplier || 1;
          const gain = Math.max(1, Math.round(g.value * (isFever ? 2 : 1) * gemMult));
          this.runCoins += gain;
          this.audio.playGem();
          this.spawnBurst(g.x, g.y, '#ffd166', 10, 120);
          this.addPopup(g.x, g.y - 10, `+${gain}`, '#ffd166');
          this.emitHud();
        }
      }

      // Check floating power-ups
      for (const pu of this.powerups) {
        if (pu.collected) continue;
        const dist = Math.hypot(pu.x - this.orb.x, pu.y - this.orb.y);
        if (dist < ORB_RADIUS + pu.r + 12) {
          pu.collected = true;
          this.audio.playReward();
          this.vibrate([14, 20, 18]);
          if (pu.kind === 'shield') {
            this.shieldCharges = Math.min(3, this.shieldCharges + 1);
            this.spawnBurst(pu.x, pu.y, '#38f9d7', 16, 180);
            this.addPopup(pu.x, pu.y - 18, this.t('shieldPicked'), '#38f9d7');
          } else {
            this.magnetTimer = Math.max(this.magnetTimer, 8.5);
            this.spawnBurst(pu.x, pu.y, '#c77dff', 16, 180);
            this.addPopup(pu.x, pu.y - 18, this.t('magnetActive'), '#c77dff');
          }
          this.emitHud();
        }
      }

      // Check blockers on targetRing
      const tRing = this.targetRing;
      if (tRing && tRing.blockers.length > 0) {
        const dx = this.orb.x - tRing.x;
        const dy = this.orb.y - tRing.y;
        const dist = Math.hypot(dx, dy);
        for (let bi = tRing.blockers.length - 1; bi >= 0; bi--) {
          const b = tRing.blockers[bi];
          const hitAngle = Math.atan2(dy, dx);
          const radDiff = Math.abs(dist - b.radius);
          const angDiff = angleDiff(hitAngle, b.angle);
          if (radDiff <= ORB_RADIUS + 5 && angDiff <= b.arc / 2 + 0.08) {
            if (isFever || this.shieldCharges > 0) {
              // Smash blocker!
              if (!isFever && this.shieldCharges > 0) {
                this.shieldCharges -= 1;
              }
              tRing.blockers.splice(bi, 1);
              const smashPts = this.getPerks().smashBonus || 2;
              this.score += smashPts;
              this.shake = 10;
              this.audio.playPerfect(this.combo + 2);
              this.spawnBurst(this.orb.x, this.orb.y, '#ff4d6d', 20, 240);
              this.addPopup(this.orb.x, this.orb.y - 24, `+${smashPts} 💥`, '#ffbe0b');
              this.emitHud();
            } else {
              this.triggerCrash('blocker');
              return;
            }
          } else if (radDiff <= ORB_RADIUS + 18 && angDiff <= b.arc / 2 + 0.24) {
            this.nearMissPending = true;
          }
        }
      }

      // Check capture on targetRing (or any upcoming ring above!)
      const captureBonus = (this.getPerks().captureBonusPx || 0) + (this.upgrades?.captureZone || 0) * 1.8;
      const candidates = this.rings.filter((r) => r !== this.currentRing && r.index > this.currentRing.index);
      for (const ring of candidates) {
        const dx = this.orb.x - ring.x;
        const dy = this.orb.y - ring.y;
        const dist = Math.hypot(dx, dy);
        const captureRadius = ring.radius + ORB_RADIUS + (isFever ? 16 : 7) + captureBonus;

        if (dist <= captureRadius) {
          this.captureRing(ring);
          return;
        }
      }

      // Out of bounds check
      if (
        this.orb.x < -36 ||
        this.orb.x > WORLD_WIDTH + 36 ||
        this.orb.y < this.targetRing.y - 310 ||
        this.orb.y > this.currentRing.y + 260
      ) {
        if (this.shieldCharges > 0) {
          // Shield saves from a missed shot!
          this.shieldCharges -= 1;
          this.state = 'ORBITING';
          this.trail = [];
          this.positionOrbOnCurrentRing();
          this.shake = 8;
          this.spawnShockwave(this.currentRing.x, this.currentRing.y, '#38f9d7', 80);
          this.addPopup(this.currentRing.x, this.currentRing.y - 46, this.t('shieldSaved'), '#38f9d7');
          this.audio.playReward();
          this.emitHud();
          return;
        }
        this.triggerCrash('miss');
        return;
      }
    }

    // Decay trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
  }

  captureRing(ring) {
    const isFever = this.feverTimer > 0;
    // Measure shot accuracy: perpendicular distance from ring center to flight line
    const speed = Math.hypot(this.orb.vx, this.orb.vy) || 1;
    const ux = this.orb.vx / speed;
    const uy = this.orb.vy / speed;
    const rx = ring.x - this.orb.x;
    const ry = ring.y - this.orb.y;
    const perpDist = Math.abs(rx * uy - ry * ux);
    const isPerfect = perpDist <= ring.radius * 0.48;

    const isDoubleSkip = ring.index - this.currentRing.index > 1;
    const skippedBonus = isDoubleSkip ? 4 : 0;

    let points = 1 + skippedBonus;
    if (isPerfect) {
      this.combo += 1;
      this.perfectsInRun += 1;
      points += 1;
      if (isFever) points *= 2; // True 2x score multiplier during FEVER!
      const bonusGems = ring.isBonus ? 3 : 1;
      this.runCoins += bonusGems;

      if (!isFever) {
        const threshold = this.getFeverThreshold();
        this.feverCharge += 1;
        if (this.feverCharge >= threshold) {
          this.feverTimer = this.getFeverDuration();
          this.feverCharge = threshold;
          this.feversInRun += 1;
          this.hitStopTimer = 0.095;
          this.shake = 16;
          this.flashColor = '#ffea00';
          this.flashAlpha = 0.42;
          this.audio.playFever();
          this.vibrate([24, 28, 36, 28, 44]);
          this.spawnShockwave(ring.x, ring.y, '#ffea00', ring.radius + 140);
          this.spawnShockwave(ring.x, ring.y, '#ff3cac', ring.radius + 95);
          this.spawnBurst(ring.x, ring.y, '#ffea00', 18, 290);
          this.spawnBurst(ring.x, ring.y, '#ff3cac', 14, 250);
          this.spawnBurst(ring.x, ring.y, '#38f9d7', 10, 220);
          this.addPopup(ring.x, ring.y - 74, '🔥 FEVER 2x!', '#ffea00', 1.38);
        }
      } else {
        // Landing a PERFECT while in Fever extends Fever duration!
        this.feverTimer = Math.min(this.getFeverDuration(), this.feverTimer + 1.2);
        this.audio.playFeverExtend();
        this.addPopup(ring.x, ring.y - 72, '+1.2s 🔥', '#ff3cac', 1.05);
      }

      this.shake = Math.max(this.shake, 7);
      this.spawnShockwave(ring.x, ring.y, '#ffea00', ring.radius + 78);
      this.spawnBurst(this.orb.x, this.orb.y, '#ffea00', 22, 220);
      const comboLabel = this.combo > 1 ? `${this.t('perfect')} x${this.combo}` : this.t('perfect');
      this.addPopup(ring.x, ring.y - 42, comboLabel, '#ffea00', 1.1);
      this.audio.playPerfect(this.combo);
      this.vibrate([14, 20, 20]);
    } else {
      if (isFever) {
        points *= 2;
      } else {
        this.combo = 0;
        this.feverCharge = Math.max(0, this.feverCharge - 1);
      }
      this.shake = 3.5;
      this.spawnShockwave(ring.x, ring.y, this.getPalette().accent, ring.radius + 54);
      this.spawnBurst(this.orb.x, this.orb.y, this.getOrbColor(), 14, 160);
      this.addPopup(ring.x, ring.y - 36, `+${points}`, isFever ? '#ffea00' : '#ffffff', isFever ? 1.1 : 0.95);
      this.audio.playCapture();
      this.vibrate(12);
    }

    if (ring.isBonus) {
      this.runCoins += 3;
      this.addPopup(ring.x, ring.y + 42, '+3 ★', '#ffd166', 1.0);
    }

    if (isDoubleSkip) {
      this.runCoins += 3;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.055);
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 95);
      this.addPopup(ring.x, ring.y - 62, `${this.t('doubleSkip')} +3 ◆`, '#ffd166', 1.12);
    }

    if (this.nearMissPending) {
      this.nearMissPending = false;
      this.runCoins += 2;
      this.audio.playGraze();
      this.spawnBurst(this.orb.x, this.orb.y, '#38f9d7', 14, 180);
      this.addPopup(this.orb.x, this.orb.y - 26, `${this.t('nearMiss')} +2 ◆`, '#38f9d7', 0.98);
    }

    if (ring.kind === 'boss') {
      ring.blockers = [];
      points += 5;
      this.runCoins += 20;
      this.hitStopTimer = 0.08;
      this.shake = 14;
      this.flashColor = '#ffd166';
      this.flashAlpha = 0.35;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 135);
      this.spawnBurst(ring.x, ring.y, '#ffd166', 24, 270);
      this.spawnBurst(ring.x, ring.y, '#ff4d6d', 16, 230);
      this.audio.playBossSmash();
      this.addPopup(ring.x, ring.y - 72, `${this.t('bossShattered')} +20 ◆`, '#ffd166', 1.15);
    }

    this.score += points;
    ring.captured = true;
    this.currentRing = ring;

    // Best score & challenge milestones celebration
    if (this.bestScoreToBeat > 0 && !this.bestBeatenInRun && this.score > this.bestScoreToBeat) {
      this.bestBeatenInRun = true;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 115);
      this.addPopup(ring.x, ring.y - 92, `👑 ${this.t('newBest')}`, '#ffd166', 1.18);
      this.audio.playReward();
    }
    if (this.challengeTarget > 0 && !this.challengeBeatenInRun && this.score >= this.challengeTarget) {
      this.challengeBeatenInRun = true;
      this.runCoins += 25;
      this.spawnShockwave(ring.x, ring.y, '#ff3cac', ring.radius + 125);
      this.addPopup(ring.x, ring.y - 98, `${this.t('challengeCleared')} +25 ◆`, '#ff3cac', 1.16);
      this.audio.playReward();
    }

    // Mid-run milestone bonus bursts (10, 25, 50, 75, 100, 150)
    const MILESTONES = [
      { score: 10, reward: 5 },
      { score: 25, reward: 12 },
      { score: 50, reward: 25 },
      { score: 75, reward: 40 },
      { score: 100, reward: 60 },
      { score: 150, reward: 100 }
    ];
    while (this.nextMilestoneIdx < MILESTONES.length && this.score >= MILESTONES[this.nextMilestoneIdx].score) {
      const ms = MILESTONES[this.nextMilestoneIdx];
      this.nextMilestoneIdx += 1;
      this.runCoins += ms.reward;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 115);
      this.spawnBurst(ring.x, ring.y, '#ffd166', 26, 260);
      this.addPopup(ring.x, ring.y - 84, `★ ${ms.score} ${this.t('milestoneHit')} +${ms.reward} ◆`, '#ffd166', 1.08);
      this.audio.playReward();
    }

    // Set orb cleanly onto the captured ring from the entry angle
    this.orb.angle = Math.atan2(this.orb.y - ring.y, this.orb.x - ring.x);
    this.orb.orbitDir = this.orb.orbitDir * -1; // Alternate spin for dynamic rhythm
    this.positionOrbOnCurrentRing();
    this.trail = [];
    this.state = 'ORBITING';

    // Ensure at least 3 rings ahead so Double-Skip & Warp previews are visible
    const lastRing = this.rings[this.rings.length - 1];
    while (this.rings[this.rings.length - 1].index < this.currentRing.index + 3) {
      const prev = this.rings[this.rings.length - 1];
      const next = this.createNextRingFrom(prev, prev.index + 1);
      this.rings.push(next);
      this.spawnGemsBetween(prev, next, next.index);
    }

    // Update targetRing
    this.targetRing = this.rings.find((r) => r.index === this.currentRing.index + 1) || lastRing;

    // Prune old offscreen rings, gems & powerups
    this.rings = this.rings.filter((r) => r.index >= this.currentRing.index - 1);
    this.gems = this.gems.filter((g) => !g.collected && g.y < this.currentRing.y + 250);
    this.powerups = this.powerups.filter((pu) => !pu.collected && pu.y < this.currentRing.y + 250);

    // Move camera up smoothly
    this.targetCameraY = this.currentRing.y - this.height * 0.75;
    this.audio.setPulseState({ score: this.score, combo: this.combo, fever: this.feverTimer > 0 });

    if (ring.kind === 'warp') {
      this.startWarpSequence(3, false);
    }

    this.emitHud();
  }

  triggerCrash() {
    if (this.state === 'DYING' || this.state === 'GAMEOVER') return;
    this.state = 'DYING';
    this.deathTimer = 0.42;
    this.shake = 16;
    this.flashColor = '#ff4d6d';
    this.flashAlpha = 0.35;
    this.spawnBurst(this.orb.x, this.orb.y, '#ff4d6d', 30, 280);
    this.spawnBurst(this.orb.x, this.orb.y, this.getOrbColor(), 16, 200);
    this.audio.playCrash();
    this.vibrate([40, 28, 65]);
  }

  finishGameOver() {
    this.state = 'GAMEOVER';
    this.audio.stopPulse();
    if (this.onGameOver) {
      this.onGameOver({
        score: this.score,
        runCoins: this.runCoins,
        perfects: this.perfectsInRun,
        fevers: this.feversInRun,
        rewardedUsedInRun: this.rewardedUsedInRun
      });
    }
  }

  spawnBurst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.85) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.32 + Math.random() * 0.35,
        maxLife: 0.67
      });
    }
  }

  spawnShockwave(x, y, color, maxR) {
    this.shockwaves.push({ x, y, r: 16, maxR, color, alpha: 0.9 });
  }

  addPopup(x, y, text, color, scale = 1) {
    this.popups.push({ x, y, text, color, scale, life: 0.85, maxLife: 0.85 });
  }

  emitHud() {
    if (this.onHudUpdate) {
      const feverThreshold = this.getFeverThreshold();
      const feverDuration = this.getFeverDuration();
      this.onHudUpdate({
        score: this.score,
        runCoins: this.runCoins,
        combo: this.combo,
        feverCharge: this.feverCharge,
        feverActive: this.feverTimer > 0,
        feverRemaining: this.feverTimer,
        feverPct: this.feverTimer > 0 ? this.feverTimer / feverDuration : this.feverCharge / feverThreshold,
        shieldCharges: this.shieldCharges,
        magnetActive: this.magnetTimer > 0
      });
    }
  }

  // Check if current radial aim line intersects targetRing capture zone
  isAimLocked(ring = this.targetRing) {
    if (this.state !== 'ORBITING' || !ring) return false;
    const dx = ring.x - this.orb.x;
    const dy = ring.y - this.orb.y;
    const ax = Math.cos(this.orb.angle);
    const ay = Math.sin(this.orb.angle);
    const proj = dx * ax + dy * ay;
    if (proj <= 0) return false;
    const perp = Math.abs(dx * ay - dy * ax);
    const captureBonus = (this.getPerks().captureBonusPx || 0) + (this.upgrades?.captureZone || 0) * 1.8;
    return perp <= ring.radius + ORB_RADIUS + 4 + captureBonus;
  }

  getSkipLockRing() {
    if (this.state !== 'ORBITING' || !this.currentRing) return null;
    if (this.isAimLocked(this.targetRing)) return null;
    const skipRing = this.rings.find((r) => r.index === this.currentRing.index + 2);
    if (!skipRing || !this.isAimLocked(skipRing)) return null;
    return skipRing;
  }

  render() {
    const ctx = this.ctx;
    const pal = this.getPalette();

    // Background cosmic gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, this.height);

    // Subtle ambient nebula glow
    const neb = ctx.createRadialGradient(
      WORLD_WIDTH * 0.5,
      this.height * 0.32,
      20,
      WORLD_WIDTH * 0.5,
      this.height * 0.32,
      300
    );
    neb.addColorStop(0, this.feverTimer > 0 ? 'rgba(255, 234, 0, 0.22)' : 'rgba(79, 172, 254, 0.10)');
    neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, WORLD_WIDTH, this.height);

    // Hyper-speed neon streaks during FEVER MODE or WARPING
    if (this.feverTimer > 0 || this.state === 'WARPING') {
      ctx.save();
      ctx.lineWidth = 2;
      for (const sl of this.speedLines) {
        ctx.strokeStyle = sl.color;
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.lineTo(sl.x, sl.y + sl.len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Parallax starfield
    for (const st of this.stars) {
      const sy = ((st.y - this.cameraY * st.depth) % (this.height + 60) + (this.height + 60)) % (this.height + 60) - 30;
      const tw = 0.65 + 0.35 * Math.sin(this.time * 2.5 + st.twinkle);
      ctx.fillStyle = `rgba(255, 255, 255, ${(st.alpha * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(st.x, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    // Apply screen shake + world camera
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    ctx.translate(sx, -this.cameraY + sy);

    // Subtle guide line between currentRing and targetRing
    if (this.currentRing && this.targetRing) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 9]);
      ctx.beginPath();
      ctx.moveTo(this.currentRing.x, this.currentRing.y);
      ctx.lineTo(this.targetRing.x, this.targetRing.y);
      ctx.stroke();
      ctx.restore();
    }

    // Record & Challenge horizon lines in world space
    if (this.state !== 'MENU' && this.targetRing) {
      if (this.bestScoreToBeat > 0 && !this.bestBeatenInRun && this.bestScoreToBeat - this.score <= 6) {
        const ly = this.targetRing.y - this.targetRing.radius - 24;
        this.drawHorizonLine(
          ctx,
          ly,
          '#ffd166',
          `${this.t('recordLine')}: ${this.bestScoreToBeat} (-${Math.max(1, this.bestScoreToBeat - this.score)})`
        );
      }
      if (this.challengeTarget > 0 && !this.challengeBeatenInRun && this.challengeTarget - this.score <= 8) {
        const ly = this.targetRing.y - this.targetRing.radius - 42;
        this.drawHorizonLine(
          ctx,
          ly,
          '#ff3cac',
          `${this.t('challengeLine')}: ${this.challengeTarget} (-${Math.max(1, this.challengeTarget - this.score)})`
        );
      }
    }

    // Render shockwaves
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = clamp(sw.alpha, 0, 1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Render gems
    for (const g of this.gems) {
      if (g.collected) continue;
      const bob = Math.sin(this.time * 4 + g.phase) * 3;
      ctx.save();
      ctx.translate(g.x, g.y + bob);
      ctx.rotate(this.time * 2.2 + g.phase);
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(0, -g.r);
      ctx.lineTo(g.r * 0.78, 0);
      ctx.lineTo(0, g.r);
      ctx.lineTo(-g.r * 0.78, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render floating power-ups
    for (const pu of this.powerups) {
      if (pu.collected) continue;
      const bob = Math.sin(this.time * 4.5 + pu.phase) * 4;
      const col = pu.kind === 'shield' ? '#38f9d7' : '#c77dff';
      ctx.save();
      ctx.translate(pu.x, pu.y + bob);
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(10, 16, 36, 0.85)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(pu.kind === 'shield' ? '🛡' : '🧲', 0, 1);
      ctx.restore();
    }

    // Render rings
    for (const ring of this.rings) {
      this.drawRing(ctx, ring, pal);
    }

    // Render aim beam while orbiting
    if (this.state === 'ORBITING') {
      this.drawAimBeam(ctx);
    }

    // Render orb trail
    const orbColor = this.getOrbColor();
    for (let i = 0; i < this.trail.length; i++) {
      const tr = this.trail[i];
      const pct = i / this.trail.length;
      ctx.save();
      ctx.globalAlpha = pct * 0.65;
      ctx.fillStyle = this.feverTimer > 0 ? '#ffea00' : this.skin.trail;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, ORB_RADIUS * pct * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render player orb
    if (this.state !== 'DYING' && this.state !== 'GAMEOVER' && this.state !== 'PAUSED_REVIVE') {
      this.drawOrb(ctx, orbColor);
    }

    // Render particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render floating popups
    for (const pop of this.popups) {
      ctx.save();
      const alpha = clamp(pop.life / (pop.maxLife * 0.5), 0, 1);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${Math.round(18 * pop.scale)}px "Inter", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();

    // Screen flash overlay
    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, WORLD_WIDTH, this.height);
      ctx.restore();
    }

    // Pulsing golden-magenta border aura during FEVER MODE
    if (this.feverTimer > 0) {
      ctx.save();
      const pulse = 0.45 + 0.35 * Math.sin(this.time * 14);
      ctx.strokeStyle = `rgba(255, 214, 10, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, WORLD_WIDTH - 6, this.height - 6);
      ctx.restore();
    }
  }

  drawHorizonLine(ctx, y, color, label) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(WORLD_WIDTH - 14, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.92;
    ctx.font = '800 10px "Inter", system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(label, WORLD_WIDTH - 18, y - 5);
    ctx.restore();
  }

  drawRing(ctx, ring, pal) {
    const isCurrent = ring === this.currentRing;
    const isTarget = ring === this.targetRing;
    const primary =
      ring.kind === 'boss'
        ? '#ff4d6d'
        : ring.kind === 'warp'
          ? '#00f5d4'
          : ring.kind === 'gravity'
            ? '#c77dff'
            : ring.isBonus
              ? '#ffd166'
              : isTarget
                ? pal.accent
                : pal.ring;

    ctx.save();
    ctx.translate(ring.x, ring.y);

    // Gravity well rings
    if (ring.kind === 'gravity' && !ring.captured) {
      const wave = ((this.time * 1.4) % 1);
      const wr = ring.radius + 12 + wave * 34;
      ctx.strokeStyle = `rgba(199, 125, 255, ${(1 - wave) * 0.45})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, wr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer orbit track for current ring
    if (isCurrent) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius + 17, 0, Math.PI * 2);
      ctx.stroke();

      // Unstable countdown ring
      if (ring.maxLife > 0) {
        const pct = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.strokeStyle = pct < 0.35 ? '#ff4d6d' : '#ffbe0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, ring.radius + 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }
    }

    // Target subtle breathing aura
    if (isTarget) {
      const auraR = ring.radius + 8 + Math.sin(ring.pulse) * 3.5;
      ctx.strokeStyle = primary;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Planet body fill
    const grad = ctx.createRadialGradient(-ring.radius * 0.3, -ring.radius * 0.3, 4, 0, 0, ring.radius);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.55, 'rgba(15,23,48,0.88)');
    grad.addColorStop(1, 'rgba(7,10,24,0.96)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.fill();

    // Glowing ring outline
    ctx.shadowColor = primary;
    ctx.shadowBlur = isTarget ? 18 : 10;
    ctx.strokeStyle = primary;
    ctx.lineWidth = isTarget ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Bullseye center dot (shows where PERFECT zone is)
    ctx.fillStyle = ring.isBonus ? '#ffd166' : isTarget ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, isTarget ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Bonus / Special ring markers
    if (ring.kind === 'boss' && !ring.captured) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑 +20 ◆', 0, -ring.radius - 12);
    } else if (ring.kind === 'warp' && !ring.captured) {
      ctx.fillStyle = '#00f5d4';
      ctx.font = '800 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ WARP ×3', 0, -ring.radius - 10);
    } else if (ring.kind === 'gravity' && !ring.captured) {
      ctx.fillStyle = '#c77dff';
      ctx.font = '800 10px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🌀 ${this.t('gravityRing')}`, 0, -ring.radius - 10);
    } else if (ring.isBonus && !ring.captured) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★2x', 0, -ring.radius - 10);
    }

    // Rotating hazard blockers
    for (const b of ring.blockers) {
      ctx.save();
      ctx.strokeStyle = pal.danger;
      ctx.shadowColor = pal.danger;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, b.angle - b.arc / 2, b.angle + b.arc / 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  drawAimBeam(ctx) {
    const locked = this.isAimLocked();
    const skipRing = locked ? null : this.getSkipLockRing();
    const ax = Math.cos(this.orb.angle);
    const ay = Math.sin(this.orb.angle);

    let len = 76;
    if (locked && this.targetRing) {
      const d = Math.hypot(this.targetRing.x - this.orb.x, this.targetRing.y - this.orb.y);
      len = clamp(d - this.targetRing.radius - 4, 88, 185);
    } else if (skipRing) {
      const d = Math.hypot(skipRing.x - this.orb.x, skipRing.y - this.orb.y);
      len = clamp(d - skipRing.radius - 4, 130, 240);
    }

    const x1 = this.orb.x + ax * (ORB_RADIUS + 4);
    const y1 = this.orb.y + ay * (ORB_RADIUS + 4);
    const x2 = this.orb.x + ax * (ORB_RADIUS + len);
    const y2 = this.orb.y + ay * (ORB_RADIUS + len);

    ctx.save();
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    if (locked) {
      grad.addColorStop(0, 'rgba(56, 249, 215, 0.98)');
      grad.addColorStop(1, 'rgba(56, 249, 215, 0.15)');
    } else if (skipRing) {
      grad.addColorStop(0, 'rgba(255, 209, 102, 0.96)');
      grad.addColorStop(1, 'rgba(255, 209, 102, 0.15)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = locked || skipRing ? 3.5 : 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Directional chevron tip so radial launch direction is unmistakable
    ctx.setLineDash([]);
    const tipColor = locked ? '#38f9d7' : skipRing ? '#ffd166' : 'rgba(255, 255, 255, 0.5)';
    ctx.strokeStyle = tipColor;
    ctx.lineWidth = locked || skipRing ? 2.5 : 1.8;
    const tipAngle = Math.atan2(ay, ax);
    ctx.beginPath();
    ctx.moveTo(x2 - Math.cos(tipAngle - 0.5) * 8, y2 - Math.sin(tipAngle - 0.5) * 8);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(tipAngle + 0.5) * 8, y2 - Math.sin(tipAngle + 0.5) * 8);
    ctx.stroke();

    // Pulsing reticle on locked target or skip ring
    const lockTarget = locked ? this.targetRing : skipRing;
    if (lockTarget) {
      const col = locked ? '#38f9d7' : '#ffd166';
      const r = lockTarget.radius + 10 + Math.sin(this.time * 12) * 2.5;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const a0 = i * (Math.PI / 2) + 0.28;
        ctx.beginPath();
        ctx.arc(lockTarget.x, lockTarget.y, r, a0, a0 + 0.42);
        ctx.stroke();
      }
      if (locked && this.score < 3) {
        ctx.font = '900 11px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#38f9d7';
        ctx.textAlign = 'center';
        ctx.fillText(this.t('lockNow'), lockTarget.x, lockTarget.y + lockTarget.radius + 22);
      } else if (skipRing) {
        ctx.font = '900 10px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ SKIP', skipRing.x, skipRing.y + skipRing.radius + 20);
      }
    }

    ctx.restore();
  }

  drawOrb(ctx, orbColor) {
    ctx.save();
    ctx.translate(this.orb.x, this.orb.y);

    // Shield bubble if active
    if (this.shieldCharges > 0) {
      ctx.strokeStyle = this.shieldCharges > 1 ? '#ffd166' : '#38f9d7';
      ctx.fillStyle = this.shieldCharges > 1 ? 'rgba(255, 209, 102, 0.16)' : 'rgba(56, 249, 215, 0.14)';
      ctx.lineWidth = this.shieldCharges > 1 ? 2.8 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, ORB_RADIUS + 8 + Math.sin(this.time * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Fever aura
    if (this.feverTimer > 0) {
      ctx.shadowColor = '#ffea00';
      ctx.shadowBlur = 24;
    } else {
      ctx.shadowColor = this.skin.glow;
      ctx.shadowBlur = 16;
    }

    ctx.fillStyle = orbColor;
    ctx.beginPath();
    ctx.arc(0, 0, ORB_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright core
    ctx.shadowBlur = 0;
    ctx.fillStyle = this.feverTimer > 0 ? '#ffffff' : this.skin.core;
    ctx.beginPath();
    ctx.arc(0, 0, ORB_RADIUS * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
