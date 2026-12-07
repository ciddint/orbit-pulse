// Orbit Pulse — 60fps Hyper-Casual One-Tap Arcade Canvas Engine

import { SKINS, STAGE_PALETTES, I18N } from './config.js';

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

    this.state = 'MENU'; // MENU | ORBITING | FLYING | DYING | PAUSED_REVIVE | GAMEOVER
    this.skin = SKINS[0];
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
    return this.getPerks().feverDuration || 7.0;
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

    this.cameraY = r0.y - this.height * 0.72;
    this.targetCameraY = this.cameraY;
  }

  startNewRun({ startShield = false } = {}) {
    const perks = this.getPerks();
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
    this.rings.push(r0, r1, r2);
    this.currentRing = r0;
    this.targetRing = r1;
    this.spawnGemsBetween(r0, r1, 1);

    this.orb.angle = Math.PI * 0.35; // Start slightly off-angle so player sees rotation immediately
    this.orb.orbitDir = 1;
    this.positionOrbOnCurrentRing();

    this.cameraY = r0.y - this.height * 0.72;
    this.targetCameraY = this.cameraY;
    this.state = 'ORBITING';

    if (this.shieldCharges > 0 || this.magnetTimer > 0) {
      const tags = [];
      if (this.shieldCharges > 0) tags.push(this.shieldCharges > 1 ? `🛡×${this.shieldCharges}` : '🛡');
      if (this.magnetTimer > 0) tags.push(`🧲 ${Math.round(this.magnetTimer)}s`);
      this.addPopup(r0.x, r0.y - 54, tags.join('  '), '#38f9d7', 1.0);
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
    this.emitHud();
  }

  createRing(x, y, index, isStart = false) {
    // Difficulty scales smoothly with index
    const diff = Math.min(1, index / 35);
    const radius = isStart ? 38 : clamp(38 - diff * 13 + (Math.random() * 4 - 2), 24, 38);
    const orbitSpeed = isStart ? 2.15 : 2.15 + diff * 1.45;

    // Horizontal motion after score 4
    let moveAmp = 0;
    let moveSpeed = 0;
    if (!isStart && index >= 4 && Math.random() < clamp(0.28 + diff * 0.45, 0, 0.72)) {
      moveAmp = 34 + Math.random() * (42 + diff * 22);
      moveSpeed = 1.15 + Math.random() * (0.95 + diff * 0.7);
    }

    // Rotating blocker arcs after score 8
    const blockers = [];
    if (!isStart && index >= 8 && Math.random() < clamp(0.26 + diff * 0.4, 0, 0.65)) {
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
    const isBonus = !isStart && index >= 3 && index % 6 === 0;

    // Shrinking unstable timer on higher scores (gives 5.5s to jump)
    const maxLife = !isStart && index >= 12 && Math.random() < 0.35 ? 5.8 : 0;

    return {
      index,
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
    if (Math.random() > 0.72 && index > 1) return;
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
    this.state = 'FLYING';
    this.trail = [];

    // Launch particles
    this.spawnBurst(this.orb.x, this.orb.y, this.getOrbColor(), 10, 140);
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
    } else if (this.state === 'ORBITING') {
      const speedMult = this.feverTimer > 0 ? 0.92 : 1; // Slightly easier control during Fever!
      this.orb.angle = normalizeAngle(this.orb.angle + dt * this.currentRing.orbitSpeed * speedMult * this.orb.orbitDir);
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

      // Check gems with slight magnet pull (strong when Magnet power-up or Fever is active)
      for (const g of this.gems) {
        if (g.collected) continue;
        const dx = g.x - this.orb.x;
        const dy = g.y - this.orb.y;
        const dist = Math.hypot(dx, dy);
        const magnetDist = this.magnetTimer > 0 ? 185 : isFever ? 140 : 42;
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
          if (Math.abs(dist - b.radius) <= ORB_RADIUS + 5) {
            const hitAngle = Math.atan2(dy, dx);
            if (angleDiff(hitAngle, b.angle) <= b.arc / 2 + 0.08) {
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
            }
          }
        }
      }

      // Check capture on targetRing (or any upcoming ring above!)
      const captureBonus = this.getPerks().captureBonusPx || 0;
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

    const skippedBonus = ring.index - this.currentRing.index > 1 ? 2 : 0;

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

    this.score += points;
    ring.captured = true;
    this.currentRing = ring;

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

    // Ensure at least 2 rings ahead
    const lastRing = this.rings[this.rings.length - 1];
    while (this.rings[this.rings.length - 1].index < this.currentRing.index + 2) {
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
    this.targetCameraY = this.currentRing.y - this.height * 0.72;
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
  isAimLocked() {
    if (this.state !== 'ORBITING' || !this.targetRing) return false;
    const dx = this.targetRing.x - this.orb.x;
    const dy = this.targetRing.y - this.orb.y;
    const ax = Math.cos(this.orb.angle);
    const ay = Math.sin(this.orb.angle);
    const proj = dx * ax + dy * ay;
    if (proj <= 0) return false;
    const perp = Math.abs(dx * ay - dy * ax);
    return perp <= this.targetRing.radius + ORB_RADIUS + 4;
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

    // Hyper-speed neon streaks during FEVER MODE
    if (this.feverTimer > 0) {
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

  drawRing(ctx, ring, pal) {
    const isCurrent = ring === this.currentRing;
    const isTarget = ring === this.targetRing;
    const primary = ring.isBonus ? '#ffd166' : isTarget ? pal.accent : pal.ring;

    ctx.save();
    ctx.translate(ring.x, ring.y);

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

    // Bonus star marker
    if (ring.isBonus && !ring.captured) {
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
    const len = locked ? 95 : 54;
    const ax = Math.cos(this.orb.angle);
    const ay = Math.sin(this.orb.angle);
    const x1 = this.orb.x + ax * (ORB_RADIUS + 4);
    const y1 = this.orb.y + ay * (ORB_RADIUS + 4);
    const x2 = this.orb.x + ax * (ORB_RADIUS + len);
    const y2 = this.orb.y + ay * (ORB_RADIUS + len);

    ctx.save();
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    if (locked) {
      grad.addColorStop(0, 'rgba(56, 249, 215, 0.95)');
      grad.addColorStop(1, 'rgba(56, 249, 215, 0)');
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = locked ? 3.5 : 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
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
