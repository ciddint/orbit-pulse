// Orbit Pulse — 60fps Hyper-Casual One-Tap Arcade Canvas Engine

import { SKINS, STAGE_PALETTES, I18N } from './config.js?v=22';

const WORLD_WIDTH = 420;
const ORB_RADIUS = 11;
const LAUNCH_SPEED = 1020;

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
    this.time = 0;
    this.lastFrame = 0;
    this.rafId = null;

    // Run stats
    this.score = 0;
    this.ringsCaptured = 0;
    this.perfectsInRun = 0;
    this.longestCombo = 0;
    this.feversInRun = 0;
    this.combo = 0;
    this.feverCharge = 0; // 0..3
    this.feverTimer = 0;
    this.magnetTimer = 0;
    this.shieldCharges = 0;
    this.nextMilestoneIdx = 0;
    this.reviveUsed = false;
    this.rewardedUsedInRun = false;
    this.postReviveGraceRings = 0;
    this.bestScoreToBeat = 0;
    this.bestBeatenInRun = false;
    this.nearMissPending = false;
    this.sparkStreakInFlight = 0;
    this.feverRainTimer = 0;
    this.warpStepsLeft = 0;
    this.warpStepTimer = 0;

    // World entities
    this.rings = [];
    this.currentRing = null;
    this.targetRing = null;
    this.sparks = [];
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
    this._bgCache = null;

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
    if (this.audio && typeof this.audio.setTheme === 'function') {
      this.audio.setTheme(this.getThemeId());
    }
  }

  getFeverThreshold() {
    return 3;
  }

  getFeverDuration() {
    return 7.0;
  }

  getScoreMultiplier() {
    return this.feverTimer > 0 ? 2 : 1;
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
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    this.scale = rect.width / WORLD_WIDTH;
    this.height = rect.height / this.scale;
    this._bgCache = null;
    this.ctx.setTransform(dpr * this.scale, 0, 0, dpr * this.scale, 0, 0);
  }

  getThemeId() {
    return (this.skin && this.skin.theme) || 'cosmos';
  }

  getPalette() {
    const theme = this.getThemeId();
    if (theme === 'cyber') {
      return {
        name: 'Cyber Grid',
        bgTop: '#0b041a',
        bgBottom: '#1c0836',
        accent: '#00f5d4',
        ring: '#9d4edd',
        danger: '#ff4d6d'
      };
    }
    if (theme === 'prism') {
      const h = Math.floor(this.hueShift * 0.25) % 360;
      return {
        name: 'Prism Aurora',
        bgTop: '#07061a',
        bgBottom: '#170a2e',
        accent: `hsl(${h}, 95%, 68%)`,
        ring: `hsl(${(h + 75) % 360}, 90%, 66%)`,
        danger: '#ff4d6d'
      };
    }
    if (theme === 'eclipse') {
      return {
        name: 'Event Horizon',
        bgTop: '#040208',
        bgBottom: '#14030f',
        accent: '#f43f5e',
        ring: '#a855f7',
        danger: '#ffbe0b'
      };
    }
    const idx = Math.floor(this.ringsCaptured / 8) % STAGE_PALETTES.length;
    return STAGE_PALETTES[idx];
  }

  setupDemoWorld() {
    this.rings = [];
    this.sparks = [];
    this.powerups = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.trail = [];
    this.score = 0;
    this.ringsCaptured = 0;

    this.feverTimer = this.shieldCharges = this.magnetTimer = this.combo = 0;
    this.flashAlpha = this.shake = 0;
    // createRing keeps gameplay planets clear of the screen edges. The showcase
    // uses its own translated coordinate system with the planet at the origin.
    const r0 = this.createRing(WORLD_WIDTH / 2, 0, 0, true);
    r0.x = r0.baseX = 0;
    this.rings.push(r0);
    this.currentRing = r0;
    this.targetRing = null;

    this.orb.angle = -Math.PI / 2;
    this.orb.orbitDir = 1;
    this.positionOrbOnCurrentRing();

    this.cameraY = r0.y - this.height * 0.75;
    this.targetCameraY = this.cameraY;
  }

  startNewRun({ startShield = false, bestScore = 0, guided = false } = {}) {
    this.guided = guided;
    this.longestCombo = 0;
    this.crashReason = null;
    this.score = 0;
    this.ringsCaptured = 0;
    this.perfectsInRun = 0;
    this.feversInRun = 0;
    this.combo = 0;
    this.feverCharge = 0;
    this.feverTimer = 0;
    this.magnetTimer = 0;
    this.shieldCharges = startShield ? 1 : 0;
    this.nextMilestoneIdx = 0;
    this.reviveUsed = false;
    this.rewardedUsedInRun = false;
    this.postReviveGraceRings = 0;
    this.bestScoreToBeat = bestScore >= 6 ? bestScore : 0;
    this.bestBeatenInRun = false;
    this.nearMissPending = false;
    this.sparkStreakInFlight = 0;
    this.warpStepsLeft = 0;
    this.warpStepTimer = 0;
    this.shake = 0;
    this.flashAlpha = 0;
    this.trail = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.sparks = [];
    this.powerups = [];
    this.rings = [];

    const r0 = this.createRing(WORLD_WIDTH / 2, 0, 0, true);
    const r1 = this.createNextRingFrom(r0, 1);
    const r2 = this.createNextRingFrom(r1, 2);
    const r3 = this.createNextRingFrom(r2, 3);
    this.rings.push(r0, r1, r2, r3);
    this.currentRing = r0;
    this.targetRing = r1;
    this.spawnSparksBetween(r0, r1, 1);
    this.spawnSparksBetween(r1, r2, 2);
    this.spawnSparksBetween(r2, r3, 3);

    const toFirstTarget = Math.atan2(r1.y - r0.y, r1.x - r0.x);
    this.orb.orbitDir = 1;
    this.orb.angle = normalizeAngle(toFirstTarget - this.orb.orbitDir * 1.15); // ~66 deg (~0.53s) lead-in to first target
    this.positionOrbOnCurrentRing();

    this.cameraY = r0.y - this.height * 0.75;
    this.targetCameraY = this.cameraY;
    this.state = 'ORBITING';

    this.audio.setPulseState({ score: 0, combo: 0, fever: false });
    this.audio.startPulse();

    if (this.shieldCharges > 0) {
      this.addPopup(r0.x, r0.y - 54, '🛡', '#38f9d7', 1.0);
    }

    this.emitHud();
  }

  revive() {
    this.reviveUsed = true;
    this.rewardedUsedInRun = true;
    this.shieldCharges = Math.max(1, this.shieldCharges + 1);
    this.postReviveGraceRings = 3;
    this.state = 'ORBITING';
    this.trail = [];

    // Clear hazards on current + next 2 rings for a clean, empowering comeback runway
    if (this.currentRing) {
      this.currentRing.life = this.currentRing.maxLife;
    }
    this.rings.forEach((r) => {
      if (r.index > this.currentRing.index && r.index <= this.currentRing.index + 2) {
        r.kind = 'normal';
        r.blockers = [];
        r.moveAmp = 0;
        r.maxLife = 0;
        r.life = 0;
        r.radius = Math.max(32, r.radius);
      }
    });

    // Prime Fever to 1 PERFECT away if not already active
    if (this.feverTimer <= 0) {
      this.feverCharge = Math.max(this.feverCharge, this.getFeverThreshold() - 1);
    }

    // Place orb ~95 deg behind target so revive feels snappy yet calm
    const toTarget = Math.atan2(this.targetRing.y - this.currentRing.y, this.targetRing.x - this.currentRing.x);
    this.orb.angle = normalizeAngle(toTarget - this.orb.orbitDir * 1.65);
    this.positionOrbOnCurrentRing();
    this.spawnShockwave(this.currentRing.x, this.currentRing.y, '#38f9d7', 95);
    this.addPopup(this.currentRing.x, this.currentRing.y - 52, this.t('reviveGracePopup'), '#38f9d7', 0.98);
    this.audio.playReward();
    this.audio.setPulseState({ score: this.score, combo: this.combo, fever: this.feverTimer > 0 });
    this.audio.startPulse();
    this.emitHud();
  }

  createRing(x, y, index, isStart = false) {
    // Difficulty scales smoothly over 42 rings
    const diff = Math.min(1, index / 42);

    // Post-Revive Grace guarantees clean, fair comeback rings
    if (!isStart && this.postReviveGraceRings > 0) {
      this.postReviveGraceRings -= 1;
      const radius = clamp(39 - diff * 9, 32, 39);
      return {
        index,
        kind: 'normal',
        baseX: clamp(x, 78, WORLD_WIDTH - 78),
        x: clamp(x, 78, WORLD_WIDTH - 78),
        y,
        radius,
        orbitSpeed: 2.1 + diff * 1.1,
        moveAmp: 0,
        moveSpeed: 0,
        movePhase: 0,
        blockers: [],
        isBonus: false,
        isFlow: false,
        maxLife: 0,
        life: 0,
        pulse: Math.random() * Math.PI * 2,
        captured: false
      };
    }

    // Periodic 3-ring "Good Run" flow windows (calm large planets + extra stars to build momentum)
    const isFlow = !isStart && index >= 12 && index % 12 >= 1 && index % 12 <= 3;

    // Special ring archetypes
    let kind = 'normal';
    if (!isStart && index > 0 && index % 25 === 0) {
      kind = 'boss';
    } else if (!isStart && !isFlow && index >= 18 && index % 14 === 0) {
      kind = 'warp';
    } else if (!isStart && !isFlow && index >= 15 && Math.random() < 0.22) {
      kind = 'gravity';
    }

    const radius = isStart
      ? 39
      : kind === 'boss'
        ? 42
        : isFlow
          ? clamp(38 - diff * 7, 31, 39)
          : clamp(39 - diff * 12 + (Math.random() * 4 - 2), 26, 39);
    const orbitSpeed = isStart ? 2.1 : 2.1 + diff * 1.3;

    // Horizontal motion starts gently after score 7 (never during Flow windows or boss/warp)
    let moveAmp = 0;
    let moveSpeed = 0;
    if (!isStart && !isFlow && kind === 'normal' && index >= 7 && Math.random() < clamp(0.25 + diff * 0.42, 0, 0.68)) {
      moveAmp = 34 + Math.random() * (40 + diff * 20);
      moveSpeed = 1.1 + Math.random() * (0.9 + diff * 0.65);
    }

    // Rotating blocker arcs start after score 11 (skipped during Flow windows)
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
    } else if (!isStart && !isFlow && kind !== 'warp' && index >= 11 && Math.random() < clamp(0.24 + diff * 0.38, 0, 0.62)) {
      const count = index >= 22 && Math.random() < 0.36 ? 2 : 1;
      const arcSize = clamp(0.8 + diff * 0.36, 0.8, 1.16);
      const speed = (1.25 + Math.random() * 1.15) * (Math.random() < 0.5 ? 1 : -1);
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
    const maxLife = !isStart && !isFlow && kind === 'normal' && index >= 13 && Math.random() < 0.3 ? 5.8 : 0;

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
      isFlow,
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

  spawnSparksBetween(r1, r2, index) {
    // Clean, restrained 1-3 stars placed strictly once along the flight path (never self-multiplying!)
    if (r2.isFlow || Math.random() <= 0.78 || index === 1 || r2.isBonus) {
      const count = r2.isBonus ? 3 : r2.isFlow ? 2 : Math.random() < 0.38 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : 0.34 + (i / (count - 1)) * 0.32;
        const sx = clamp(lerp(r1.baseX, r2.baseX, t) + (Math.random() * 14 - 7), 40, WORLD_WIDTH - 40);
        const sy = lerp(r1.y, r2.y, t);
        this.sparks.push({
          x: sx,
          y: sy,
          r: 5.5,
          gold: Boolean(r2.isBonus || r2.isFlow),
          collected: false,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    // Rewarding in-run pickup (Shield or Vacuum Magnet) on cadence & start of flow windows
    if ((index >= 5 && index % 7 === 0 && Math.random() < 0.62) || (r2.isFlow && index % 12 === 1 && Math.random() < 0.55)) {
      const kind = this.shieldCharges === 0 && Math.random() < 0.6 ? 'shield' : 'magnet';
      const px = clamp((r1.baseX + r2.baseX) / 2 + (Math.random() * 44 - 22), 56, WORLD_WIDTH - 56);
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

  activateFever(x, y) {
    const threshold = this.getFeverThreshold();
    this.feverTimer = this.getFeverDuration();
    this.feverCharge = threshold;
    this.feversInRun += 1;
    this.hitStopTimer = 0.075;
    this.shake = 12;
    this.flashColor = '#ffea00';
    this.flashAlpha = 0.28;
    this.audio.playFever();
    this.vibrate([35, 30, 55, 30, 85]);
    this.spawnShockwave(x, y, '#ffea00', 135);
    this.spawnShockwave(x, y, '#ff3cac', 92);
    this.spawnBurst(x, y, '#ffea00', 14, 240);
    this.spawnBurst(x, y, '#ff3cac', 10, 210);
    this.addPopup(x, y - 62, '🔥 FEVER 2x!', '#ffea00', 1.22);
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
    this.sparkStreakInFlight = 0;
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

    this.ringsCaptured += 1;
    this.score += 2 * this.getScoreMultiplier();
    this.spawnBurst(nextRing.x, nextRing.y, '#38f9d7', 10, 170);

    while (this.rings[this.rings.length - 1].index < this.currentRing.index + 3) {
      const prev = this.rings[this.rings.length - 1];
      const next = this.createNextRingFrom(prev, prev.index + 1);
      this.rings.push(next);
      this.spawnSparksBetween(prev, next, next.index);
    }

    this.targetRing = this.rings.find((r) => r.index === this.currentRing.index + 1) || this.rings[this.rings.length - 1];
    this.rings = this.rings.filter((r) => r.index >= this.currentRing.index - 1);
    this.sparks = this.sparks.filter((sp) => !sp.collected && sp.y < this.currentRing.y + 280);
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

    // Fever & Hyper-Vacuum countdowns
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
      if (this.feverSparksTimer >= 0.08) {
        this.feverSparksTimer = 0;
        this.spawnBurst(
          this.orb.x,
          this.orb.y,
          Math.random() < 0.5 ? '#ffea00' : '#ff3cac',
          1,
          95
        );
      }
      this.feverHudTick += rawDt;
      if (this.feverTimer === 0 || this.feverHudTick >= 0.15) {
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
      this.orb.angle = normalizeAngle(this.orb.angle + dt * 0.94);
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
      this.updateSparkVacuum(dt);
    } else if (this.state === 'ORBITING') {
      const feverMult = this.feverTimer > 0 ? 0.92 : 1;
      const early = this.ringsCaptured < (this.guided ? 3 : 2);
      const lockMult = early && this.isAimLocked() ? (this.guided ? 0.42 : 0.62) : 1;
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
        if (!this.reviveUsed && this.ringsCaptured >= 3 && this.onRevivePrompt) {
          this.state = 'PAUSED_REVIVE';
          this.audio.stopPulse();
          this.onRevivePrompt({ score: this.score });
        } else {
          this.finishGameOver();
        }
      }
    }

    // Snappy smooth camera follow
    this.cameraY = lerp(this.cameraY, this.targetCameraY, 1 - Math.exp(-9.5 * dt));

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

  updateSparkVacuum(dt) {
    const isFever = this.feverTimer > 0;
    const isMagnet = this.magnetTimer > 0;
    const pullRadius = isMagnet ? 175 : isFever ? 130 : 48;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      if (sp.collected) {
        this.sparks.splice(i, 1);
        continue;
      }

      const dx = this.orb.x - sp.x;
      const dy = this.orb.y - sp.y;
      const dist = Math.hypot(dx, dy);

      if (dist < pullRadius) {
        const pullStrength = isMagnet || isFever ? 15 : 11;
        const factor = 1 - Math.exp(-pullStrength * dt);
        sp.x = lerp(sp.x, this.orb.x, factor);
        sp.y = lerp(sp.y, this.orb.y, factor);
      }

      if (dist < ORB_RADIUS + sp.r + 8) {
        sp.collected = true;
        this.sparks.splice(i, 1);
        const gain = (sp.gold ? 2 : 1) * this.getScoreMultiplier();
        this.score += gain;
        this.sparkStreakInFlight = Math.min(6, this.sparkStreakInFlight + 1);
        this.audio.playSpark(this.sparkStreakInFlight);
        this.spawnBurst(sp.x, sp.y, sp.gold ? '#ffd166' : '#38f9d7', 5, 105);
        this.emitHud();
      }
    }
  }

  updateFlying(dt) {
    // Sub-step physics so fast orb never tunnels through rings, blockers, or sparks
    const steps = 4;
    const stepDt = dt / steps;
    const isFever = this.feverTimer > 0;
    const maxTrail = isFever || this.combo >= 3 ? 38 : 26;

    for (let s = 0; s < steps; s++) {
      this.orb.x += this.orb.vx * stepDt;
      this.orb.y += this.orb.vy * stepDt;

      // Record trail
      if (s % 2 === 0) {
        this.trail.push({ x: this.orb.x, y: this.orb.y, life: 0.28 });
        if (this.trail.length > maxTrail) this.trail.shift();
      }

      // Subtle invisible aim-assist gravity pull on upcoming planets (+ stronger pull on gravity wells)
      for (const ring of this.rings) {
        if (ring === this.currentRing || ring.index <= this.currentRing.index) continue;
        const gdx = ring.x - this.orb.x;
        const gdy = ring.y - this.orb.y;
        const gdist = Math.hypot(gdx, gdy);
        const isGrav = ring.kind === 'gravity';
        const pullRange = ring.radius + (isGrav ? 120 : 88);
        if (gdist > 1 && gdist < pullRange) {
          if (isGrav) {
            const pull = 580 * stepDt;
            this.orb.vx += (gdx / gdist) * pull;
            this.orb.vy += (gdy / gdist) * pull;
          } else if (gdx * this.orb.vx + gdy * this.orb.vy > 0) {
            const falloff = 1 - gdist / pullRange;
            const pull = (260 + falloff * 240) * stepDt;
            this.orb.vx += (gdx / gdist) * pull;
            this.orb.vy += (gdy / gdist) * pull;
          }
        }
      }

      this.updateSparkVacuum(stepDt);

      // Check floating in-run pickups (Shield & Vacuum Magnet)
      for (const pu of this.powerups) {
        if (pu.collected) continue;
        const dist = Math.hypot(pu.x - this.orb.x, pu.y - this.orb.y);
        if (dist < ORB_RADIUS + pu.r + 12) {
          pu.collected = true;
          this.vibrate([12, 18, 16]);
          if (pu.kind === 'shield') {
            this.shieldCharges = Math.min(2, this.shieldCharges + 1);
            this.audio.playReward();
            this.spawnBurst(pu.x, pu.y, '#38f9d7', 14, 170);
            this.addPopup(pu.x, pu.y - 18, this.t('shieldPicked'), '#38f9d7', 0.96);
          } else {
            this.magnetTimer = Math.max(this.magnetTimer, 8.0);
            this.audio.playReward();
            this.spawnBurst(pu.x, pu.y, '#c77dff', 14, 170);
            this.addPopup(pu.x, pu.y - 18, this.t('hyperVacuum'), '#c77dff', 0.96);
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
              if (!isFever && this.shieldCharges > 0) {
                this.shieldCharges -= 1;
              }
              tRing.blockers.splice(bi, 1);
              const smashPts = 3 * this.getScoreMultiplier();
              this.score += smashPts;
              this.shake = 9;
              this.audio.playPerfect(this.combo + 2);
              this.spawnBurst(this.orb.x, this.orb.y, '#ff4d6d', 16, 220);
              this.addPopup(this.orb.x, this.orb.y - 24, `+${smashPts} 💥`, '#ffbe0b', 0.98);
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
      for (const ring of this.rings) {
        if (ring.index <= this.currentRing.index) continue;
        const dx = this.orb.x - ring.x;
        const dy = this.orb.y - ring.y;
        const dist = Math.hypot(dx, dy);
        const captureRadius = ring.radius + ORB_RADIUS + (isFever ? 22 : 15);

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
    this.ringsCaptured += 1;

    // Measure shot accuracy: perpendicular distance from ring center to flight line
    const speed = Math.hypot(this.orb.vx, this.orb.vy) || 1;
    const ux = this.orb.vx / speed;
    const uy = this.orb.vy / speed;
    const rx = ring.x - this.orb.x;
    const ry = ring.y - this.orb.y;
    const perpDist = Math.abs(rx * uy - ry * ux);
    const isBullseye = perpDist <= ring.radius * 0.22;
    const isPerfect = perpDist <= ring.radius * 0.48;

    const isDoubleSkip = ring.index - this.currentRing.index > 1;
    let basePoints = isBullseye ? 3 : isPerfect ? 2 : 1;

    let feverJustTriggered = false;

    if (isPerfect) {
      this.combo += 1;
      this.longestCombo = Math.max(this.longestCombo, this.combo);
      this.perfectsInRun += 1;

      if (!isFever) {
        const threshold = this.getFeverThreshold();
        this.feverCharge = Math.min(threshold, this.feverCharge + 1);
        if (this.feverCharge >= threshold) {
          feverJustTriggered = true;
          this.activateFever(ring.x, ring.y);
        }
      } else {
        this.feverTimer = Math.min(this.getFeverDuration(), this.feverTimer + 1.2);
        this.audio.playFeverExtend();
      }

      const mult = isFever ? 2 : 1;
      const hitPts = basePoints * mult;

      if (isBullseye) {
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
        this.shake = Math.max(this.shake, 7.5);
        this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 82);
        this.spawnBurst(ring.x, ring.y, '#ffd166', 18, 210);
        if (!feverJustTriggered) {
          this.addPopup(ring.x, ring.y - 42, `${this.t('bullseye')} +${hitPts}`, '#ffd166', 1.08);
        }
        this.audio.playBullseye(this.combo);
        if (!feverJustTriggered) {
          this.vibrate([14, 18, 22]);
        }
      } else {
        this.shake = Math.max(this.shake, 5.5);
        this.spawnShockwave(ring.x, ring.y, '#ffea00', ring.radius + 68);
        this.spawnBurst(this.orb.x, this.orb.y, '#ffea00', 16, 190);
        if (!feverJustTriggered) {
          const comboLabel =
            this.combo > 1 ? `${this.t('perfect')} x${this.combo}` : `${this.t('perfect')} +${hitPts}`;
          this.addPopup(ring.x, ring.y - 42, comboLabel, '#ffea00', 1.04);
        }
        this.audio.playPerfect(this.combo);
        if (!feverJustTriggered) {
          this.vibrate([12, 18]);
        }
      }

      basePoints = hitPts;
    } else {
      if (!isFever) {
        this.combo = 0;
        this.feverCharge = Math.max(0, this.feverCharge - 1);
      }
      const hitPts = basePoints * (isFever ? 2 : 1);
      this.shake = 3;
      this.spawnShockwave(ring.x, ring.y, this.getPalette().accent, ring.radius + 50);
      this.spawnBurst(this.orb.x, this.orb.y, this.getOrbColor(), 12, 150);
      this.addPopup(ring.x, ring.y - 36, `+${hitPts}`, isFever ? '#ffea00' : '#ffffff', 0.95);
      this.audio.playCapture();
      this.vibrate(10);
      basePoints = hitPts;
    }

    const mult = isFever ? 2 : 1;
    let points = basePoints;

    if (ring.isBonus) {
      const bonusPts = 3 * mult;
      points += bonusPts;
      this.addPopup(ring.x, ring.y + 40, `+${bonusPts} ★`, '#ffd166', 0.96);
    }

    if (isDoubleSkip) {
      points += 4 * mult;
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 88);
      this.addPopup(ring.x, ring.y - (feverJustTriggered ? 32 : 66), `${this.t('doubleSkip')} +${4 * mult}`, '#ffd166', 1.05);
    }

    if (this.nearMissPending) {
      this.nearMissPending = false;
      const grazePts = 2 * mult;
      points += grazePts;
      this.audio.playGraze();
      this.spawnBurst(this.orb.x, this.orb.y, '#38f9d7', 12, 160);
      this.addPopup(this.orb.x, this.orb.y - 24, `${this.t('nearMiss')} +${grazePts}`, '#38f9d7', 0.94);
    }

    if (ring.kind === 'boss') {
      ring.blockers = [];
      const bossPts = 12 * mult;
      points += bossPts;
      this.hitStopTimer = 0.07;
      this.shake = 12;
      this.flashColor = '#ffd166';
      this.flashAlpha = 0.25;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 125);
      this.spawnBurst(ring.x, ring.y, '#ffd166', 22, 240);
      this.spawnBurst(ring.x, ring.y, '#ff4d6d', 14, 210);
      this.audio.playBossSmash();
      this.addPopup(ring.x, ring.y - 72, `${this.t('bossShattered')} +${bossPts}`, '#ffd166', 1.1);
    }

    this.score += points;
    ring.captured = true;
    this.currentRing = ring;

    // Best score milestone celebration
    if (this.bestScoreToBeat > 0 && !this.bestBeatenInRun && this.score > this.bestScoreToBeat) {
      this.bestBeatenInRun = true;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 115);
      this.addPopup(ring.x, ring.y - 90, `👑 ${this.t('newBest')}`, '#ffd166', 1.14);
      this.audio.playReward();
    }

    // Mid-run milestone bursts
    const MILESTONES = [15, 35, 65, 100, 150, 220];
    while (this.nextMilestoneIdx < MILESTONES.length && this.score >= MILESTONES[this.nextMilestoneIdx]) {
      const ms = MILESTONES[this.nextMilestoneIdx];
      this.nextMilestoneIdx += 1;
      this.spawnShockwave(ring.x, ring.y, '#ffd166', ring.radius + 115);
      this.spawnBurst(ring.x, ring.y, '#ffd166', 26, 260);
      this.addPopup(ring.x, ring.y - 84, `★ ${ms} ${this.t('milestoneHit')}`, '#ffd166', 1.08);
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
      this.spawnSparksBetween(prev, next, next.index);
    }

    // Update targetRing
    this.targetRing = this.rings.find((r) => r.index === this.currentRing.index + 1) || lastRing;

    // Prune old offscreen rings, sparks & powerups
    this.rings = this.rings.filter((r) => r.index >= this.currentRing.index - 1);
    this.sparks = this.sparks.filter((sp) => !sp.collected && sp.y < this.currentRing.y + 280);
    this.powerups = this.powerups.filter((pu) => !pu.collected && pu.y < this.currentRing.y + 250);

    // Move camera up smoothly
    this.targetCameraY = this.currentRing.y - this.height * 0.75;
    this.audio.setPulseState({ score: this.score, combo: this.combo, fever: this.feverTimer > 0 });

    if (ring.kind === 'warp') {
      this.startWarpSequence(3, false);
    }

    this.emitHud();
  }

  triggerCrash(reason = 'miss') {
    if (this.state === 'DYING' || this.state === 'GAMEOVER') return;
    this.crashReason = reason;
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
    if (this.state === 'GAMEOVER') return;
    this.state = 'GAMEOVER';
    this.audio.stopPulse();
    if (this.onGameOver) {
      this.onGameOver({
        score: this.score,
        rings: this.ringsCaptured,
        longestCombo: this.longestCombo,
        reason: this.crashReason,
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
    if (this.particles.length > 48) {
      this.particles.splice(0, this.particles.length - 48);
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
        rings: this.ringsCaptured,
        combo: this.combo,
        multiplier: this.getScoreMultiplier(),
        feverCharge: this.feverCharge,
        feverActive: this.feverTimer > 0,
        feverRemaining: this.feverTimer,
        feverPct: this.feverTimer > 0 ? this.feverTimer / feverDuration : this.feverCharge / feverThreshold,
        shieldCharges: this.shieldCharges,
        magnetActive: this.magnetTimer > 0
      });
    }
  }

  // Project the moving target onto the launch ray at the time the orb reaches it.
  // The aim cue is conservative. Actual collision and scoring stay in updateFlying.
  isAimLocked(ring = this.targetRing) {
    if (this.state !== 'ORBITING' || !ring) return false;
    let dx = ring.x - this.orb.x;
    const dy = ring.y - this.orb.y;
    const ax = Math.cos(this.orb.angle);
    const ay = Math.sin(this.orb.angle);
    let proj = dx * ax + dy * ay;
    if (proj <= 0 || ay >= 0) return false;
    if (ring.moveAmp) {
      for (let i = 0; i < 3; i++) {
        const phase = ring.movePhase + ring.moveSpeed * proj / LAUNCH_SPEED;
        dx = ring.baseX + Math.sin(phase) * ring.moveAmp - this.orb.x;
        proj = dx * ax + dy * ay;
      }
    }
    const perp = Math.abs(dx * ay - dy * ax);
    const radius = ring.radius + ORB_RADIUS + 15;
    if (proj <= 0 || perp > radius - (ring.moveAmp ? 10 : 5)) return false;
    if (!ring.blockers.length || this.shieldCharges > 0) return true;

    // Sample the short interval between the outer edge of the arc and capture.
    // Refine each crossing for sideways motion. No physics or effects are mutated.
    for (const b of ring.blockers) {
      const edge = b.radius + ORB_RADIUS + 5;
      for (const distance of [edge, radius]) {
        let travel = proj - Math.sqrt(distance * distance - perp * perp);
        let offset = dx;
        if (ring.moveAmp) {
          for (let i = 0; i < 2; i++) {
            const phase = ring.movePhase + travel * ring.moveSpeed / LAUNCH_SPEED;
            offset = ring.baseX + Math.sin(phase) * ring.moveAmp - this.orb.x;
            const cross = offset * ay - dy * ax;
            travel = offset * ax + dy * ay - Math.sqrt(Math.max(0, distance * distance - cross * cross));
          }
        }
        const arrival = travel / LAUNCH_SPEED;
        if (this.feverTimer > arrival + 0.04) continue;
        const angle = Math.atan2(ay * travel - dy, ax * travel - offset);
        const margin = ring.moveAmp ? 0.32 : 0.24;
        if (angleDiff(angle, b.angle + arrival * b.speed) <= b.arc / 2 + margin) return false;
      }
    }
    return true;
  }

  getSkipLockRing() {
    if (this.state !== 'ORBITING' || !this.currentRing) return null;
    // A skip cannot be promised through a nearer planet or its blockers.
    const near = this.targetRing;
    const cross = (near.x - this.orb.x) * Math.sin(this.orb.angle) -
      (near.y - this.orb.y) * Math.cos(this.orb.angle);
    if (Math.abs(cross) < near.radius + ORB_RADIUS + 25 + near.moveAmp) return null;
    const skipRing = this.rings.find((r) => r.index === this.currentRing.index + 2);
    if (!skipRing || !this.isAimLocked(skipRing)) return null;
    return skipRing;
  }

  render() {
    const ctx = this.ctx;
    const pal = this.getPalette();

    const theme = this.getThemeId();
    const isFever = this.feverTimer > 0;
    const bgKey = `${pal.bgTop}|${pal.bgBottom}|${theme}|${isFever ? 1 : 0}|${Math.round(this.height)}`;
    if (!this._bgCache || this._bgCache.key !== bgKey) {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
      bgGrad.addColorStop(0, pal.bgTop);
      bgGrad.addColorStop(1, pal.bgBottom);

      const neb = ctx.createRadialGradient(
        WORLD_WIDTH * 0.5,
        this.height * 0.32,
        20,
        WORLD_WIDTH * 0.5,
        this.height * 0.32,
        300
      );
      neb.addColorStop(
        0,
        isFever
          ? 'rgba(255, 234, 0, 0.22)'
          : theme === 'eclipse'
            ? 'rgba(244, 63, 94, 0.15)'
            : theme === 'cyber'
              ? 'rgba(157, 78, 221, 0.16)'
              : theme === 'prism'
                ? 'rgba(56, 249, 215, 0.12)'
                : 'rgba(79, 172, 254, 0.10)'
      );
      neb.addColorStop(1, 'rgba(0, 0, 0, 0)');
      this._bgCache = { key: bgKey, bgGrad, neb };
    }

    // Background cosmic gradient & ambient nebula glow (cached)
    ctx.fillStyle = this._bgCache.bgGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, this.height);
    ctx.fillStyle = this._bgCache.neb;
    ctx.fillRect(0, 0, WORLD_WIDTH, this.height);

    // Distinct signature background layer per equipped orb
    this.drawThemeBackground(ctx, theme);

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

    // Parallax starfield (batched without per-star string/save overhead)
    const starBoost = isFever ? 1.45 : 1;
    const starHueBase = this.hueShift * 0.3;
    if (theme !== 'prism') ctx.fillStyle = '#ffffff';
    for (const st of this.stars) {
      const sy =
        (((st.y - this.cameraY * st.depth + this.time * 12 * starBoost * st.depth) % (this.height + 60)) +
          (this.height + 60)) %
          (this.height + 60) -
        30;
      const tw = 0.65 + 0.35 * Math.sin(this.time * 2.5 + st.twinkle);
      if (theme === 'prism') {
        const sh = Math.floor(starHueBase + st.twinkle * 60) % 360;
        ctx.fillStyle = `hsl(${sh}, 95%, 84%)`;
      }
      ctx.globalAlpha = st.alpha * tw;
      ctx.beginPath();
      ctx.arc(st.x, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (this.state === 'MENU') {
      this.drawShowcase(ctx, pal);
      return;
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

    // Record horizon line in world space
    if (this.state !== 'MENU' && this.targetRing) {
      if (this.bestScoreToBeat > 0 && !this.bestBeatenInRun && this.bestScoreToBeat - this.score <= 8) {
        const ly = this.targetRing.y - this.targetRing.radius - 24;
        this.drawHorizonLine(
          ctx,
          ly,
          '#ffd166',
          `${this.t('recordLine')}: ${this.bestScoreToBeat} (-${Math.max(1, this.bestScoreToBeat - this.score)})`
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

    // Render glowing path stars (zero shadowBlur glow halo)
    for (const sp of this.sparks) {
      if (sp.collected) continue;
      const bob = Math.sin(this.time * 4.2 + sp.phase) * 2.5;
      const col = sp.gold ? '#ffd166' : pal.accent;
      ctx.save();
      ctx.translate(sp.x, sp.y + bob);
      ctx.rotate(this.time * 2.2 + sp.phase);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.moveTo(0, -sp.r * 1.45);
      ctx.lineTo(sp.r * 1.05, 0);
      ctx.lineTo(0, sp.r * 1.45);
      ctx.lineTo(-sp.r * 1.05, 0);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(0, -sp.r);
      ctx.lineTo(sp.r * 0.72, 0);
      ctx.lineTo(0, sp.r);
      ctx.lineTo(-sp.r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, sp.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render floating in-run action capsules (zero shadowBlur glow ring)
    for (const pu of this.powerups) {
      if (pu.collected) continue;
      const bob = Math.sin(this.time * 4.8 + pu.phase) * 4;
      const styleMap = {
        shield: { col: '#38f9d7', ico: '🛡' },
        magnet: { col: '#c77dff', ico: '🧲' },
        overdrive: { col: '#ffea00', ico: '🔥' },
        shock: { col: '#ff3cac', ico: '💥' }
      };
      const st = styleMap[pu.kind] || styleMap.shield;
      ctx.save();
      ctx.translate(pu.x, pu.y + bob);
      ctx.strokeStyle = st.col;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 2.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(10, 16, 36, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(st.ico, 0, 1);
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

    // Render orb trail (no per-dot save/restore)
    const orbColor = this.getOrbColor();
    ctx.fillStyle = isFever ? '#ffea00' : this.skin.trail;
    for (let i = 0; i < this.trail.length; i++) {
      const tr = this.trail[i];
      const pct = i / this.trail.length;
      ctx.globalAlpha = pct * 0.65;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, ORB_RADIUS * pct * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Render player orb
    if (this.state !== 'DYING' && this.state !== 'GAMEOVER' && this.state !== 'PAUSED_REVIVE') {
      this.drawOrb(ctx, orbColor);
    }

    // Render particles (zero save/restore churn)
    for (const p of this.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Render floating popups (crisp drop-offset text, zero shadowBlur)
    ctx.textAlign = 'center';
    for (const pop of this.popups) {
      const alpha = clamp(pop.life / (pop.maxLife * 0.5), 0, 1);
      ctx.font = `800 ${Math.round(18 * pop.scale)}px "Inter", system-ui, sans-serif`;
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = '#040712';
      if (pop.drawX === undefined) {
        const halfWidth = Math.min(WORLD_WIDTH / 2, ctx.measureText(pop.text).width / 2 + 6);
        pop.drawX = clamp(pop.x, halfWidth, WORLD_WIDTH - halfWidth);
      }
      ctx.fillText(pop.text, pop.drawX, pop.y + 1.5, WORLD_WIDTH - 12);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.drawX, pop.y, WORLD_WIDTH - 12);
    }
    ctx.globalAlpha = 1;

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

  // The home screen and gallery use the same planet and orb as the playfield.
  drawShowcase(ctx, pal) {
    const zoom = Math.min(1.34, (this.menuHeight ?? this.height) / 202);
    const phase = this.orb.angle;
    const color = this.getOrbColor();
    const planet = this.currentRing;
    ctx.save();
    ctx.translate(WORLD_WIDTH / 2, this.menuCenter ?? this.height / 2);
    ctx.scale(zoom, zoom);
    const halo = ctx.createRadialGradient(0, 0, 52, 0, 0, 151);
    halo.addColorStop(0, pal.ring);
    halo.addColorStop(1, 'transparent');
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = halo;
    ctx.fillRect(-151, -151, 302, 302);
    ctx.globalAlpha = 1;

    // Split the tilted orbit into two passes for depth as the orb goes behind the planet.
    const orbit = (front) => {
      ctx.save();
      ctx.rotate(-0.36);
      const start = front ? 0 : Math.PI;
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = 1;
      for (const radius of [113, 137]) {
        ctx.globalAlpha = radius === 113 ? 0.75 : 0.25;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.34, 0, start, start + Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = this.skin.trail;
      for (let i = 26; i > 0; i--) {
        const a = phase - i * 0.041;
        if ((Math.sin(a) >= 0) !== front) continue;
        const pct = 1 - i / 27;
        ctx.globalAlpha = pct * 0.85;
        ctx.beginPath();
        ctx.arc(113 * Math.cos(a), 38.42 * Math.sin(a), 4.8 * pct, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if ((Math.sin(phase) >= 0) === front) {
        this.orb.x = 113 * Math.cos(phase);
        this.orb.y = 38.42 * Math.sin(phase);
        this.drawOrb(ctx, color);
      }
      ctx.restore();
    };
    orbit(false);
    ctx.save();
    ctx.scale(1.48, 1.48);
    this.drawRing(ctx, planet, pal);
    ctx.restore();
    orbit(true);
    ctx.restore();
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

  drawThemeBackground(ctx, theme) {
    if (theme === 'cyber') {
      ctx.save();
      // Synthwave Outrun atmospheric horizon glow + striped twilight sun
      const horY = this.height * 0.76;
      const amb = ctx.createLinearGradient(0, this.height * 0.42, 0, this.height);
      amb.addColorStop(0, 'rgba(0, 0, 0, 0)');
      amb.addColorStop(0.55, 'rgba(157, 78, 221, 0.14)');
      amb.addColorStop(0.85, 'rgba(255, 60, 172, 0.18)');
      amb.addColorStop(1, 'rgba(0, 245, 212, 0.08)');
      ctx.fillStyle = amb;
      ctx.fillRect(0, this.height * 0.42, WORLD_WIDTH, this.height * 0.58);

      const sunX = WORLD_WIDTH * 0.5;
      const sunY = horY - 18 + Math.sin(this.time * 0.4) * 4;
      const sunR = 72;

      // Soft corona halo behind synthwave sun
      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 1.9);
      halo.addColorStop(0, 'rgba(255, 60, 172, 0.24)');
      halo.addColorStop(0.55, 'rgba(157, 78, 221, 0.12)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Striped outrun sun clipped to circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();

      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunGrad.addColorStop(0, 'rgba(255, 209, 102, 0.24)');
      sunGrad.addColorStop(0.5, 'rgba(255, 60, 172, 0.22)');
      sunGrad.addColorStop(1, 'rgba(157, 78, 221, 0.2)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

      // Clean horizon slice bands on lower half of sun
      ctx.fillStyle = 'rgba(12, 6, 28, 0.72)';
      for (let i = 0; i < 5; i++) {
        const sliceY = sunY + 4 + i * 13;
        const sliceH = 2.5 + i * 1.4;
        ctx.fillRect(sunX - sunR, sliceY, sunR * 2, sliceH);
      }
      ctx.restore();

      // Subtle glowing cyan horizon arc
      const hGlow = ctx.createRadialGradient(sunX, horY + 35, 10, sunX, horY + 35, WORLD_WIDTH * 0.68);
      hGlow.addColorStop(0, 'rgba(0, 245, 212, 0.14)');
      hGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = hGlow;
      ctx.fillRect(0, horY - 12, WORLD_WIDTH, this.height - horY + 12);
      ctx.restore();
    } else if (theme === 'prism') {
      ctx.save();
      const baseH = Math.floor(this.hueShift * 0.25) % 360;
      // Seamless, feathered iridescent cosmic nebula clouds (zero stripes/edges)
      const clouds = [
        {
          x: WORLD_WIDTH * 0.22 + Math.sin(this.time * 0.35) * 30,
          y: this.height * 0.24 + Math.cos(this.time * 0.28) * 20,
          r: 240,
          hue: baseH
        },
        {
          x: WORLD_WIDTH * 0.82 + Math.cos(this.time * 0.3) * 28,
          y: this.height * 0.56 + Math.sin(this.time * 0.32) * 24,
          r: 250,
          hue: (baseH + 115) % 360
        },
        {
          x: WORLD_WIDTH * 0.3 + Math.sin(this.time * 0.25 + 1.8) * 26,
          y: this.height * 0.82,
          r: 220,
          hue: (baseH + 230) % 360
        }
      ];
      for (const c of clouds) {
        const grad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
        grad.addColorStop(0, `hsla(${c.hue}, 95%, 68%, 0.13)`);
        grad.addColorStop(0.5, `hsla(${(c.hue + 35) % 360}, 90%, 62%, 0.06)`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WORLD_WIDTH, this.height);
      }
      ctx.restore();
    } else if (theme === 'eclipse') {
      const cx = WORLD_WIDTH * 0.5;
      const cy = this.height * 0.28;
      ctx.save();
      // Ambient deep black-hole vortex in the sky
      const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 145);
      halo.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
      halo.addColorStop(0.32, 'rgba(244, 63, 94, 0.22)');
      halo.addColorStop(0.6, 'rgba(168, 85, 247, 0.12)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 145, 0, Math.PI * 2);
      ctx.fill();

      // Slowly rotating accretion arcs around the sky singularity
      for (let i = 0; i < 3; i++) {
        const r = 46 + i * 24;
        const a0 = this.time * (0.45 - i * 0.1) + i * 2.1;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.22)' : 'rgba(168, 85, 247, 0.2)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + 1.9);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawRing(ctx, ring, pal) {
    const theme = this.getThemeId();
    const isCurrent = ring === this.currentRing;
    const isTarget = ring === this.targetRing;
    const prismHue = Math.floor(this.hueShift * 0.45 + ring.index * 48) % 360;
    const primary =
      ring.kind === 'boss'
        ? '#ff4d6d'
        : ring.kind === 'warp'
          ? '#00f5d4'
          : ring.kind === 'gravity'
            ? '#c77dff'
            : ring.isBonus
              ? '#ffd166'
              : theme === 'prism'
                ? `hsl(${prismHue}, 95%, 68%)`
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
    if (isCurrent && this.state !== 'MENU') {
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

    // Theme-specific 3D Planet Body & Celestial Rings
    const cyberTilt = ring.index % 2 === 0 ? -0.34 : 0.34;
    if (theme === 'eclipse') {
      // Event Horizon Singularity planet: pitch-black void + tilted accretion disk
      const voidGrad = ctx.createRadialGradient(0, 0, ring.radius * 0.35, 0, 0, ring.radius);
      voidGrad.addColorStop(0, '#010104');
      voidGrad.addColorStop(0.75, '#07020c');
      voidGrad.addColorStop(1, 'rgba(244, 63, 94, 0.42)');
      ctx.fillStyle = voidGrad;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.fill();

      if (typeof ctx.ellipse === 'function') {
        ctx.save();
        ctx.strokeStyle = isTarget ? 'rgba(244, 63, 94, 0.72)' : 'rgba(168, 85, 247, 0.48)';
        ctx.lineWidth = isTarget ? 2.6 : 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.radius + 11, ring.radius * 0.34, 0.32, 0, Math.PI * 2);
        ctx.stroke();

        // Thin white-hot front edge highlight along the accretion disk
        ctx.strokeStyle = isTarget ? 'rgba(255, 224, 234, 0.85)' : 'rgba(255, 190, 215, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.radius + 11, ring.radius * 0.34, 0.32, 0.18, Math.PI - 0.18);
        ctx.stroke();
        ctx.restore();
      }
    } else if (theme === 'cyber') {
      // Back half of 3D Saturn ring (behind planet body)
      if (typeof ctx.ellipse === 'function') {
        ctx.save();
        ctx.strokeStyle = isTarget ? 'rgba(0, 245, 212, 0.55)' : 'rgba(157, 78, 221, 0.45)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.radius + 15, ring.radius * 0.35, cyberTilt, Math.PI, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 60, 172, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.radius + 10, ring.radius * 0.24, cyberTilt, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3D Neon Gas Giant sphere clipped to circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.clip();

      const cGrad = ctx.createRadialGradient(-ring.radius * 0.34, -ring.radius * 0.34, 3, 0, 0, ring.radius * 1.05);
      cGrad.addColorStop(0, 'rgba(0, 245, 212, 0.36)');
      cGrad.addColorStop(0.32, 'rgba(157, 78, 221, 0.65)');
      cGrad.addColorStop(0.75, 'rgba(24, 10, 54, 0.96)');
      cGrad.addColorStop(1, 'rgba(7, 3, 18, 0.99)');
      ctx.fillStyle = cGrad;
      ctx.fillRect(-ring.radius, -ring.radius, ring.radius * 2, ring.radius * 2);

      // Swirling plasma gas-giant bands
      ctx.rotate(cyberTilt * 0.55);
      const bandSpecs = [
        { y: -ring.radius * 0.36, color: 'rgba(0, 245, 212, 0.28)', w: 4.5 },
        { y: 0, color: 'rgba(255, 60, 172, 0.24)', w: 5.5 },
        { y: ring.radius * 0.36, color: 'rgba(199, 125, 255, 0.28)', w: 4 }
      ];
      for (let b = 0; b < bandSpecs.length; b++) {
        const band = bandSpecs[b];
        const drift = Math.sin(this.time * 1.1 + ring.index + b * 1.7) * 5;
        ctx.strokeStyle = band.color;
        ctx.lineWidth = band.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-ring.radius * 1.1, band.y - 3 + drift * 0.3);
        ctx.quadraticCurveTo(0, band.y + 8 + drift, ring.radius * 1.1, band.y - 2 - drift * 0.3);
        ctx.stroke();
      }

      // Soft upper-left cyan crescent rim glow
      ctx.rotate(-cyberTilt * 0.55);
      ctx.strokeStyle = 'rgba(180, 255, 245, 0.38)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius - 2.5, Math.PI * 0.95, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    } else if (theme === 'prism') {
      // Soft chromatic dispersion corona around pearl planet
      const haloGrad = ctx.createRadialGradient(0, 0, ring.radius * 0.8, 0, 0, ring.radius + 9);
      haloGrad.addColorStop(0, `hsla(${prismHue}, 95%, 72%, 0.26)`);
      haloGrad.addColorStop(0.6, `hsla(${(prismHue + 90) % 360}, 95%, 68%, 0.14)`);
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius + 9, 0, Math.PI * 2);
      ctx.fill();

      // Iridescent Liquid-Pearl sphere clipped cleanly
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.clip();

      const pGrad = ctx.createRadialGradient(-ring.radius * 0.34, -ring.radius * 0.34, 2, 0, 0, ring.radius * 1.05);
      pGrad.addColorStop(0, `hsla(${prismHue}, 100%, 92%, 0.92)`);
      pGrad.addColorStop(0.28, `hsla(${(prismHue + 45) % 360}, 92%, 68%, 0.72)`);
      pGrad.addColorStop(0.65, `hsla(${(prismHue + 115) % 360}, 82%, 38%, 0.88)`);
      pGrad.addColorStop(1, 'rgba(10, 8, 28, 0.97)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(-ring.radius, -ring.radius, ring.radius * 2, ring.radius * 2);

      // Soft shifting iridescent caustic ribbon inside pearl
      const ribbonY = Math.sin(this.time * 1.2 + ring.index) * (ring.radius * 0.28);
      ctx.strokeStyle = `hsla(${(prismHue + 150) % 360}, 100%, 82%, 0.34)`;
      ctx.lineWidth = ring.radius * 0.32;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-ring.radius * 0.85, ribbonY + ring.radius * 0.38);
      ctx.quadraticCurveTo(0, ribbonY - ring.radius * 0.25, ring.radius * 0.85, ribbonY + ring.radius * 0.12);
      ctx.stroke();

      // Glossy specular pearl crescent highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius - 3.5, Math.PI * 1.02, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();
    } else {
      // Classic Cosmos Planet + delicate upper-left rim highlight
      const grad = ctx.createRadialGradient(-ring.radius * 0.3, -ring.radius * 0.3, 4, 0, 0, ring.radius);
      if (this.state === 'MENU') {
        grad.addColorStop(0, '#67fbfa');
        grad.addColorStop(0.26, '#288fed');
        grad.addColorStop(0.54, '#293db1');
        grad.addColorStop(0.83, '#101333');
        grad.addColorStop(1, '#17428a');
      } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.55, 'rgba(15,23,48,0.88)');
        grad.addColorStop(1, 'rgba(7,10,24,0.96)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (this.state === 'MENU') {
        ctx.clip();
        ctx.rotate(-0.36);
        for (let i = 0; i < 10; i++) {
          const y = -36 + i * 7.8;
          const wave = Math.sin(i * 2.5 + this.time * 0.35);
          ctx.strokeStyle = i % 2 ? 'rgba(9,15,73,0.17)' : 'rgba(151,241,255,0.16)';
          ctx.lineWidth = 3 + wave * 2;
          ctx.beginPath();
          ctx.moveTo(-44, y);
          ctx.bezierCurveTo(-18, y + 15 + wave * 6, 8, y + 4, 44, y - 2);
          ctx.stroke();
        }
        ctx.rotate(0.36);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius - 3, Math.PI * 1.04, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing ring outline (fast layered halo, zero shadowBlur)
    ctx.strokeStyle = primary;
    ctx.globalAlpha = isTarget ? 0.24 : 0.16;
    ctx.lineWidth = isTarget ? 8 : 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = isTarget ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
    ctx.stroke();

    // Front half of 3D Saturn ring (passes cleanly over planet body & rim)
    if (theme === 'cyber' && typeof ctx.ellipse === 'function') {
      ctx.save();
      ctx.strokeStyle = '#00f5d4';
      ctx.globalAlpha = isTarget ? 0.22 : 0.14;
      ctx.lineWidth = isTarget ? 7 : 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.radius + 15, ring.radius * 0.35, cyberTilt, 0, Math.PI);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.strokeStyle = isTarget ? 'rgba(0, 245, 212, 0.92)' : 'rgba(199, 125, 255, 0.78)';
      ctx.lineWidth = isTarget ? 3.4 : 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.radius + 15, ring.radius * 0.35, cyberTilt, 0, Math.PI);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.radius + 15, ring.radius * 0.35, cyberTilt, 0.28, Math.PI - 0.28);
      ctx.stroke();
      ctx.restore();
    }

    if (this.state === 'MENU') {
      ctx.restore();
      return;
    }
    // Bullseye center dot (shows where PERFECT zone is)
    ctx.fillStyle = ring.isBonus ? '#ffd166' : isTarget ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, isTarget ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Bonus / Special ring markers
    if (ring.kind === 'boss' && !ring.captured) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 11px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👑 +12', 0, -ring.radius - 12);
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
      ctx.fillText('★ +3', 0, -ring.radius - 10);
    }

    // Rotating hazard blockers (zero shadowBlur glow)
    ctx.lineCap = 'round';
    for (const b of ring.blockers) {
      ctx.strokeStyle = pal.danger;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, b.angle - b.arc / 2, b.angle + b.arc / 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, b.angle - b.arc / 2, b.angle + b.arc / 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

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
      if (locked && this.ringsCaptured < (this.guided ? 3 : 2)) {
        ctx.font = '900 14px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#38f9d7';
        ctx.textAlign = 'center';
        ctx.fillText(this.t('lockNow'), lockTarget.x, lockTarget.y - lockTarget.radius - 19);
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

    // High-combo electric energy arcs around the orb (Combo 5+)
    if (this.combo >= 5) {
      ctx.strokeStyle = this.combo >= 8 ? '#ffea00' : '#ff3cac';
      ctx.lineWidth = 2.2;
      const rot = this.time * 7;
      for (let i = 0; i < 2; i++) {
        const a = rot + i * Math.PI;
        ctx.beginPath();
        ctx.arc(0, 0, ORB_RADIUS + 5.5, a, a + 1.1);
        ctx.stroke();
      }
    }

    // Hyper-vacuum field ring around orb when Magnet capsule is active
    if (this.magnetTimer > 0) {
      ctx.strokeStyle = 'rgba(199, 125, 255, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, ORB_RADIUS + 14 + Math.sin(this.time * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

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

    // Fever / Orb soft outer aura (zero shadowBlur)
    const isFever = this.feverTimer > 0;
    ctx.fillStyle = isFever ? '#ffea00' : orbColor;
    ctx.globalAlpha = isFever ? 0.32 : 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, ORB_RADIUS + (isFever ? 9 : 6), 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = orbColor;
    ctx.beginPath();
    ctx.arc(0, 0, ORB_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright core
    ctx.fillStyle = isFever ? '#ffffff' : this.skin.core;
    ctx.beginPath();
    ctx.arc(0, 0, ORB_RADIUS * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
