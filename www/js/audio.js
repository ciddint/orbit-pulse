// Zero-dependency procedural Web Audio API sound effects engine

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundEngine {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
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

  playGem() {
    this.tone({ freq: 987.77, type: 'sine', duration: 0.09, gain: 0.13 });
    this.tone({ freq: 1318.51, type: 'sine', duration: 0.12, gain: 0.12, delay: 0.05 });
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
    this.tone({ freq: 220, freqEnd: 52, type: 'sawtooth', duration: 0.3, gain: 0.18 });
    this.tone({ freq: 140, freqEnd: 40, type: 'square', duration: 0.26, gain: 0.12, delay: 0.02 });
  }
}
