// Zero-dependency procedural Web Audio API sound effects & dynamic multi-theme music engine

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

const m2f = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const MUSIC_TRACKS = {
  cosmos: {
    bpm: 104,
    padWave: 'sawtooth',
    padBaseCut: 540,
    padFeverCut: 980,
    rollingBass: false,
    bellArp: false,
    darkMode: false,
    chords: [
      { bass: 36, notes: [60, 63, 67, 70], arp: [60, 63, 67, 70, 74, 79, 74, 70] }, // Cm9
      { bass: 32, notes: [56, 60, 63, 67], arp: [56, 60, 63, 67, 72, 75, 72, 67] }, // Abmaj7
      { bass: 39, notes: [58, 63, 67, 70], arp: [63, 67, 70, 74, 79, 82, 79, 74] }, // Ebmaj7
      { bass: 34, notes: [58, 62, 65, 69], arp: [58, 62, 65, 69, 74, 77, 74, 69] }  // Bb6
    ]
  },
  cyber: {
    bpm: 114,
    padWave: 'sawtooth',
    padBaseCut: 580,
    padFeverCut: 1080,
    rollingBass: true,
    bellArp: false,
    darkMode: false,
    chords: [
      { bass: 29, notes: [60, 65, 68, 72], arp: [65, 68, 72, 77, 80, 77, 72, 68] }, // Fm
      { bass: 25, notes: [61, 65, 68, 73], arp: [61, 65, 68, 73, 77, 73, 68, 65] }, // Dbmaj7
      { bass: 32, notes: [60, 63, 68, 72], arp: [63, 68, 72, 75, 80, 75, 72, 68] }, // Ab
      { bass: 27, notes: [58, 63, 67, 70], arp: [63, 67, 70, 75, 79, 75, 70, 67] }  // Eb
    ]
  },
  prism: {
    bpm: 98,
    padWave: 'triangle',
    padBaseCut: 650,
    padFeverCut: 1150,
    rollingBass: false,
    bellArp: true,
    darkMode: false,
    chords: [
      { bass: 41, notes: [60, 64, 67, 69], arp: [72, 76, 79, 81, 84, 88, 84, 79] }, // Fmaj9
      { bass: 40, notes: [59, 62, 67, 71], arp: [71, 74, 79, 83, 86, 83, 79, 74] }, // Em7
      { bass: 38, notes: [57, 60, 64, 69], arp: [69, 72, 76, 81, 84, 81, 76, 72] }, // Dm9
      { bass: 36, notes: [60, 64, 67, 71], arp: [67, 71, 74, 79, 83, 86, 83, 79] }  // Cmaj9
    ]
  },
  eclipse: {
    bpm: 100,
    padWave: 'sawtooth',
    padBaseCut: 440,
    padFeverCut: 880,
    rollingBass: false,
    bellArp: false,
    darkMode: true,
    chords: [
      { bass: 26, notes: [50, 57, 62, 65], arp: [50, 57, 62, 65, 69, 74, 69, 65] }, // Dm
      { bass: 22, notes: [46, 53, 58, 62], arp: [46, 53, 62, 65, 69, 74, 69, 62] }, // Bbmaj7
      { bass: 31, notes: [55, 58, 62, 67], arp: [55, 58, 62, 67, 70, 74, 70, 67] }, // Gm
      { bass: 21, notes: [45, 52, 57, 61], arp: [45, 52, 57, 61, 64, 69, 64, 57] }  // Asus4/A
    ]
  }
};

export class SoundEngine {
  constructor(muted = false, musicMuted = false) {
    this.muted = Boolean(muted);
    this.musicMuted = Boolean(musicMuted);
    this.theme = 'cosmos';
    this.ctx = null;
    this.musicBus = null;
    this.musicDuck = null;
    this.feverBuffer = null;
    this.feverLoad = null;
    this.feverVoice = null;
    this.delayBus = null;
    this.pulseTimer = null;
    this.pulseStep = 0;
    this.pulseState = { score: 0, combo: 0, fever: false };
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) this.stopFeverVoice();
    else {
      this.unlock();
      this.prepareFeverVoice();
    }
  }

  setMusicMuted(musicMuted) {
    this.musicMuted = Boolean(musicMuted);
    if (this.musicMuted) {
      this.stopPulse();
    }
  }

  setTheme(theme) {
    const mapped = theme === 'plasma' ? 'cosmos' : theme === 'violet' ? 'cyber' : theme;
    const nextTheme = MUSIC_TRACKS[mapped] ? mapped : 'cosmos';
    if (nextTheme !== this.theme) {
      this.theme = nextTheme;
      if (this.pulseTimer) {
        this.pulseStep = 0;
      }
    }
  }

  unlock() {
    if (this.muted && this.musicMuted) return;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  ensureMusicGraph() {
    if (!this.ctx) return false;
    if (!this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(this.musicMuted ? 0.0001 : 0.15, now);
      // Separate from the tempo/FEVER automation on musicBus.
      this.musicDuck = this.ctx.createGain();
      this.musicDuck.connect(this.ctx.destination);

      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-18, now);
        comp.knee.setValueAtTime(18, now);
        comp.ratio.setValueAtTime(6, now);
        comp.attack.setValueAtTime(0.01, now);
        comp.release.setValueAtTime(0.2, now);
        this.musicBus.connect(comp);
        comp.connect(this.musicDuck);
      } else {
        this.musicBus.connect(this.musicDuck);
      }

      this.delayBus = this.ctx.createDelay(1.0);
      this.delayBus.delayTime.setValueAtTime(0.34, now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1200, now);
      const fb = this.ctx.createGain();
      fb.gain.setValueAtTime(0.24, now);
      const wet = this.ctx.createGain();
      wet.gain.setValueAtTime(0.18, now);

      this.delayBus.connect(lp);
      lp.connect(fb);
      fb.connect(this.delayBus);
      lp.connect(wet);
      wet.connect(this.musicBus);
    }
    return true;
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
    const scale = [783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const f = scale[Math.min(scale.length - 1, Math.max(0, streak - 1))];
    this.tone({ freq: f, type: 'sine', duration: 0.075, gain: 0.085 });
  }

  playBullseye(combo = 1) {
    this.tone({ freq: 115, freqEnd: 46, type: 'sine', duration: 0.18, gain: 0.17 });
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC[idx];
    this.tone({ freq: base, type: 'sine', duration: 0.2, gain: 0.15 });
    this.tone({ freq: base * 1.5, type: 'triangle', duration: 0.22, gain: 0.09, delay: 0.025 });
  }

  playOverdrive() {
    this.tone({ freq: 140, freqEnd: 56, type: 'sine', duration: 0.26, gain: 0.2 });
    [440, 587.33, 880, 1174.66, 1760].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', duration: 0.16, gain: 0.12, delay: i * 0.036 });
    });
  }

  prepareFeverVoice() {
    if (this.muted || !this.ctx || this.feverBuffer || this.feverLoad) return;
    this.feverLoad = fetch(new URL('../assets/fever.mp3?v=23', import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error('FEVER audio unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => this.ctx.decodeAudioData(bytes))
      .then(buffer => { this.feverBuffer = buffer; })
      .catch(() => {
        // Keep the synth cue on slow/offline connections. Retry on the next run.
        this.feverLoad = null;
      });
  }

  stopFeverVoice() {
    if (!this.feverVoice) return;
    const now = this.ctx.currentTime;
    this.feverVoice.gain.gain.setTargetAtTime(0, now, 0.006);
    this.feverVoice.source.stop(now + 0.03);
    this.feverVoice = null;
    if (this.musicDuck) {
      this.musicDuck.gain.cancelScheduledValues(now);
      this.musicDuck.gain.setTargetAtTime(1, now, 0.06);
    }
  }

  playFeverVoice() {
    if (!this.feverBuffer || this.muted) return;
    this.stopFeverVoice();
    const source = this.ctx.createBufferSource();
    source.buffer = this.feverBuffer;
    const gain = this.ctx.createGain();
    source.connect(gain);
    gain.connect(this.ctx.destination);
    this.feverVoice = { source, gain };
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (this.feverVoice?.source === source) this.feverVoice = null;
    };

    // The sample has a 147 ms lead-in. Let the bass hit before the first syllable.
    const now = this.ctx.currentTime;
    source.start(now + 0.05);
    if (this.musicDuck && !this.musicMuted) {
      const duck = this.musicDuck.gain;
      duck.cancelScheduledValues(now);
      duck.setTargetAtTime(0.55, now + 0.10, 0.035);
      duck.setTargetAtTime(1, now + 1.10, 0.11);
    }
  }

  playFever() {
    if (this.muted) return;
    this.playFeverVoice();
    // Sub-bass drop + rapid ascending golden synth rush + shimmering high harmonic chord
    this.tone({ freq: 120, freqEnd: 48, type: 'sine', duration: 0.34, gain: 0.24 });
    this.tone({ freq: 95, freqEnd: 42, type: 'triangle', duration: 0.28, gain: 0.14 });
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      this.tone({ freq: f, type: 'triangle', duration: 0.22, gain: this.feverBuffer ? 0.085 : 0.14, delay: i * 0.042 });
    });
    this.tone({ freq: 2093.0, type: 'sine', duration: 0.38, gain: this.feverBuffer ? 0.035 : 0.1, delay: 0.22 });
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
    this.stopFeverVoice();
    this.stopPulse();
    // Smooth cosmic power-down + deep sub-bass thump (zero harsh error buzz)
    this.tone({ freq: 96, freqEnd: 34, type: 'sine', duration: 0.28, gain: 0.2 });
    this.tone({ freq: 340, freqEnd: 110, type: 'triangle', duration: 0.34, gain: 0.1 });
    this.tone({ freq: 510, freqEnd: 165, type: 'sine', duration: 0.24, gain: 0.06, delay: 0.03 });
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
    if (this.musicBus && this.ctx && !this.musicMuted && this.pulseTimer) {
      this.musicBus.gain.setTargetAtTime(fever ? 0.2 : 0.15, this.ctx.currentTime, 0.08);
    }
  }

  triggerMusicKick(now, punch = 0.09) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(78, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(punch, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  triggerMusicPad(now, dur, track, chord, energy) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const cut = track.padBaseCut + (track.padFeverCut - track.padBaseCut) * energy;
    lp.frequency.setValueAtTime(cut, now);
    lp.Q.setValueAtTime(0.9, now);

    const g = this.ctx.createGain();
    const peakGain = 0.056 - energy * 0.012;
    const susGain = 0.05 - energy * 0.01;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peakGain, now + 0.28);
    g.gain.setValueAtTime(susGain, Math.max(now + 0.3, now + dur - 0.26));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.14);

    lp.connect(g);
    g.connect(this.musicBus);

    for (let i = 0; i < chord.notes.length; i++) {
      const hz = m2f(chord.notes[i]);
      const detunes = [-5, 5];
      for (let d = 0; d < detunes.length; d++) {
        const osc = this.ctx.createOscillator();
        osc.type = track.padWave;
        osc.frequency.setValueAtTime(hz, now);
        osc.detune.setValueAtTime(detunes[d], now);
        osc.connect(lp);
        osc.start(now);
        osc.stop(now + dur + 0.18);
      }
    }
  }

  triggerMusicBass(now, dur, midi, rolling, isFever) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(m2f(midi), now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(rolling ? (isFever ? 560 : 420) : 320, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(rolling ? 0.12 : 0.14, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  triggerMusicGroove(now, midi, dur) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(m2f(midi), now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.042, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  triggerMusicArp(now, dur, midi, track, energy, isFever) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = track.bellArp ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(m2f(midi), now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isFever ? 1600 : 950, now);
    const amp = track.bellArp
      ? (isFever ? 0.072 : 0.036)
      : 0.068;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicBus);
    g.connect(this.delayBus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  startPulse() {
    if (this.musicMuted || this.pulseTimer) return;
    this.unlock();
    if (!this.ctx || !this.ensureMusicGraph()) return;

    const nowOpen = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(nowOpen);
    this.musicBus.gain.setTargetAtTime(this.pulseState.fever ? 0.2 : 0.15, nowOpen, 0.04);
    this.pulseStep = 0;

    const scheduleNext = () => {
      if (this.musicMuted || !this.pulseTimer) return;
      if (typeof document !== 'undefined' && document.hidden) {
        this.pulseTimer = setTimeout(scheduleNext, 350);
        return;
      }
      if (!this.ctx || !this.ensureMusicGraph()) {
        this.pulseTimer = setTimeout(scheduleNext, 350);
        return;
      }

      const track = MUSIC_TRACKS[this.theme] || MUSIC_TRACKS.cosmos;
      const { combo, fever } = this.pulseState;
      const isFever = Boolean(fever);
      const bpm = track.bpm * (isFever ? 1.1 : 1.0);
      const stepSec = (60 / bpm) / 4;
      const now = this.ctx.currentTime + 0.02;
      this.delayBus.delayTime.setValueAtTime(stepSec * 3, now);

      const energy = isFever ? 1 : Math.min(0.35, combo * 0.08);

      const barIdx = Math.floor(this.pulseStep / 16) % track.chords.length;
      const s = this.pulseStep % 16;
      const chord = track.chords[barIdx];
      this.pulseStep += 1;

      if (s === 0) {
        this.triggerMusicPad(now, stepSec * 16, track, chord, energy);
        if (!track.rollingBass) {
          this.triggerMusicBass(now, stepSec * 15.5, chord.bass, false, isFever);
        }
      }

      if (track.rollingBass) {
        const oct = s % 8 === 2 || s % 8 === 5 || s % 8 === 7 ? 12 : 0;
        this.triggerMusicBass(now, stepSec * 0.92, chord.bass + oct, true, isFever);
      }

      if (isFever ? s % 4 === 0 : (s === 0 || s === 8)) {
        this.triggerMusicKick(now, isFever ? 0.115 : 0.08);
      }

      if (isFever && s % 4 === 2) {
        this.triggerMusicGroove(now, chord.notes[2] + 12, stepSec * 1.4);
      }

      if (isFever) {
        const note = chord.arp[s % chord.arp.length] + 12;
        this.triggerMusicArp(now, stepSec * (track.bellArp ? 1.7 : 0.9), note, track, energy, true);
      } else if (track.bellArp && s % 4 === 0) {
        const note = chord.arp[s % chord.arp.length];
        this.triggerMusicArp(now, stepSec * 2.2, note, track, energy, false);
      }

      this.pulseTimer = setTimeout(scheduleNext, Math.round(stepSec * 1000));
    };

    this.pulseTimer = setTimeout(scheduleNext, 90);
  }

  stopPulse() {
    if (this.pulseTimer) {
      clearTimeout(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (this.musicBus && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setTargetAtTime(0.0001, now, 0.04);
    }
  }
}
