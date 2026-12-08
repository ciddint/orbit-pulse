// Zero-dependency procedural Web Audio API sound effects engine

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundEngine {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this.pulseTimer = null;
    this.pulseStep = 0;
    this.pulseState = { score: 0, combo: 0, fever: false };
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopPulse();
    }
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone({ freq = 440, freqEnd = null, type = 'sine', duration = 0.14, gain = 0.16, delay = 0 }) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playUi() {
    this.tone({ freq: 620, freqEnd: 780, type: 'triangle', duration: 0.07, gain: 0.1 });
  }

  playLaunch(isFever = false) {
    this.tone({
      freq: isFever ? 380 : 280,
      freqEnd: isFever ? 780 : 540,
      type: 'triangle',
      duration: 0.13,
      gain: 0.14
    });
  }

  playCapture() {
    this.tone({ freq: 392, freqEnd: 523.25, type: 'sine', duration: 0.14, gain: 0.16 });
    this.tone({ freq: 196, freqEnd: 130, type: 'triangle', duration: 0.1, gain: 0.1 });
  }

  playPerfect(combo = 1) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC[idx];
    this.tone({ freq: base, type: 'sine', duration: 0.22, gain: 0.18 });
    this.tone({ freq: base * 1.5, type: 'triangle', duration: 0.25, gain: 0.1, delay: 0.03 });
  }

  playSpark(streak = 0) {
    const scale = [783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 1975.53, 2093.0, 2349.32];
    const f = scale[Math.min(scale.length - 1, Math.max(0, streak))];
    this.tone({ freq: f, type: 'sine', duration: 0.085, gain: 0.12 });
    this.tone({ freq: f * 1.5, type: 'triangle', duration: 0.075, gain: 0.055, delay: 0.024 });
  }

  playBullseye(combo = 1) {
    // Sub-bass THUMP + bright crystalline triad shatter
    this.tone({ freq: 118, freqEnd: 42, type: 'sine', duration: 0.24, gain: 0.24 });
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC[idx] * 1.5;
    this.tone({ freq: base, type: 'sine', duration: 0.24, gain: 0.16 });
    this.tone({ freq: base * 1.25, type: 'triangle', duration: 0.26, gain: 0.11, delay: 0.025 });
    this.tone({ freq: base * 1.5, type: 'sine', duration: 0.3, gain: 0.1, delay: 0.055 });
  }

  playOverdrive() {
    this.tone({ freq: 140, freqEnd: 56, type: 'sine', duration: 0.26, gain: 0.2 });
    [440, 587.33, 880, 1174.66, 1760].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', duration: 0.16, gain: 0.12, delay: i * 0.036 });
    });
  }

  playFever() {
    // Sub-bass drop + rapid ascending golden synth rush + shimmering high harmonic chord
    this.tone({ freq: 120, freqEnd: 48, type: 'sine', duration: 0.34, gain: 0.24 });
    this.tone({ freq: 95, freqEnd: 42, type: 'triangle', duration: 0.28, gain: 0.14 });
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', duration: 0.22, gain: 0.14, delay: i * 0.042 });
    });
    this.tone({ freq: 2093.0, type: 'sine', duration: 0.38, gain: 0.1, delay: 0.22 });
  }

  playFeverExtend() {
    this.tone({ freq: 1046.5, freqEnd: 1567.98, type: 'sine', duration: 0.16, gain: 0.14 });
    this.tone({ freq: 1567.98, type: 'triangle', duration: 0.2, gain: 0.1, delay: 0.05 });
  }

  playReward() {
    [587.33, 783.99, 1174.66].forEach((f, i) => {
      this.tone({ freq: f, type: 'sine', duration: 0.22, gain: 0.15, delay: i * 0.07 });
    });
  }

  playCrash() {
    this.stopPulse();
    this.tone({ freq: 220, freqEnd: 52, type: 'sawtooth', duration: 0.3, gain: 0.18 });
    this.tone({ freq: 140, freqEnd: 40, type: 'square', duration: 0.26, gain: 0.12, delay: 0.02 });
  }

  playGraze() {
    this.tone({ freq: 880, freqEnd: 1480, type: 'triangle', duration: 0.09, gain: 0.12 });
    this.tone({ freq: 1320, type: 'sine', duration: 0.1, gain: 0.09, delay: 0.035 });
  }

  playWarp() {
    [330, 494, 659, 988, 1318].forEach((f, i) => {
      this.tone({ freq: f, freqEnd: f * 1.25, type: 'triangle', duration: 0.14, gain: 0.12, delay: i * 0.045 });
    });
  }

  playBossSmash() {
    this.tone({ freq: 110, freqEnd: 38, type: 'sine', duration: 0.35, gain: 0.24 });
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', duration: 0.24, gain: 0.14, delay: i * 0.04 });
    });
  }

  setPulseState({ score = 0, combo = 0, fever = false } = {}) {
    this.pulseState = { score, combo, fever };
  }

  startPulse() {
    if (this.muted || this.pulseTimer) return;
    this.unlock();
    this.pulseStep = 0;

    const scheduleNext = () => {
      if (this.muted || !this.pulseTimer) return;
      if (typeof document !== 'undefined' && document.hidden) {
        this.pulseTimer = setTimeout(scheduleNext, 350);
        return;
      }

      const { score, combo, fever } = this.pulseState;
      const bpm = Math.min(128, 94 + Math.floor(score / 85) + (fever ? 14 : 0) + (combo >= 5 ? 6 : 0));
      const stepMs = Math.round((60000 / bpm) / 2); // Eighth-note pulse
      const step = this.pulseStep % 8;
      this.pulseStep += 1;

      // Warm sub-bass heartbeat on downbeats
      if (step === 0 || step === 4) {
        this.tone({
          freq: fever || combo >= 5 ? 84 : 65,
          freqEnd: 42,
          type: 'sine',
          duration: 0.18,
          gain: fever || combo >= 5 ? 0.064 : 0.045
        });
      }

      // Off-beat synth pluck as combo builds
      if ((combo >= 2 || fever) && step % 2 === 1) {
        const arp = PENTATONIC[(step + combo) % 5] * 0.5;
        this.tone({
          freq: arp,
          type: 'triangle',
          duration: 0.09,
          gain: fever || combo >= 5 ? 0.038 : 0.025
        });
      }

      // Extra shimmer arpeggio during FEVER or high combo
      if ((fever || combo >= 5) && step % 2 === 0) {
        const hi = PENTATONIC[(step + 2) % PENTATONIC.length];
        this.tone({
          freq: hi,
          type: 'sine',
          duration: 0.08,
          gain: fever ? 0.026 : 0.018
        });
      }

      this.pulseTimer = setTimeout(scheduleNext, stepMs);
    };

    this.pulseTimer = setTimeout(scheduleNext, 120);
  }

  stopPulse() {
    if (this.pulseTimer) {
      clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
  }
}
