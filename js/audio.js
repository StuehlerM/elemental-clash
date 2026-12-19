/* Elemental Clash — Procedural Web Audio Synthesizer (Zero External Assets) */
(function () {
  const EB = (window.ElementalClash = window.ElementalClash || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.lastSoundAt = {};
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : 1, this.ctx.currentTime);
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-10, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
        this.noiseBuffer = this._createNoiseBuffer(this.ctx);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _createNoiseBuffer(ctx) {
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    _canPlay(key, minGapMs) {
      const now = performance.now();
      const prev = this.lastSoundAt[key] || 0;
      if (now - prev < minGapMs) return false;
      this.lastSoundAt[key] = now;
      return true;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.01);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      if (!this.muted) this.uiConfirm();
      return this.muted;
    }

    _tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state === "suspended") return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.015, duration * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    _noise(filterType, freqStart, freqEnd, q, duration, gainPeak, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state === "suspended" || !this.noiseBuffer) return;
      const t = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.setValueAtTime(q, t);
      filter.frequency.setValueAtTime(freqStart, t);
      if (freqEnd !== freqStart) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), t + duration);
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.02, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      src.start(t);
      src.stop(t + duration + 0.03);
    }

    uiMove() {
      if (!this._canPlay("uiMove", 45)) return;
      this._tone("triangle", 460, 520, 0.06, 0.06);
    }

    uiConfirm() {
      if (!this._canPlay("uiConfirm", 60)) return;
      this._tone("triangle", 523.25, 659.25, 0.09, 0.08, 0);
      this._tone("triangle", 659.25, 783.99, 0.11, 0.07, 0.05);
    }

    uiBack() {
      if (!this._canPlay("uiBack", 60)) return;
      this._tone("triangle", 440, 330, 0.09, 0.06);
    }

    jump(isDouble = false) {
      if (!this._canPlay("jump", 60)) return;
      const base = isDouble ? 360 : 250;
      this._tone("sine", base, base * 1.75, 0.12, 0.07);
    }

    shieldRaise() {
      if (!this._canPlay("shieldRaise", 90)) return;
      this._tone("sine", 290, 440, 0.12, 0.065);
    }

    shieldBlock() {
      if (!this._canPlay("shieldBlock", 60)) return;
      this._tone("triangle", 620, 920, 0.11, 0.085);
      this._tone("sine", 880, 1180, 0.09, 0.05, 0.02);
    }

    lowChi() {
      if (!this._canPlay("lowChi", 190)) return;
      // Gentle breathy exhale cue (not a harsh buzzer!)
      this._tone("sine", 240, 165, 0.11, 0.055);
      this._noise("bandpass", 650, 320, 1.8, 0.1, 0.045);
    }

    castWater(charged = false) {
      if (!this._canPlay("castWater", 60)) return;
      this._tone("sine", 340, 680, charged ? 0.18 : 0.12, 0.09);
      this._noise("bandpass", 1200, 600, 2.2, charged ? 0.22 : 0.14, 0.07);
    }

    castWaterWhip() {
      if (!this._canPlay("castWaterWhip", 80)) return;
      // Fluid rising swirl + snappy aquatic whip crack!
      this._noise("bandpass", 720, 2300, 2.4, 0.19, 0.11, 0);
      this._tone("sine", 300, 760, 0.13, 0.08, 0);
      this._noise("highpass", 1900, 950, 1.4, 0.09, 0.13, 0.11);
      this._tone("triangle", 820, 280, 0.08, 0.08, 0.11);
    }

    waterJetPulse() {
      if (!this._canPlay("waterJet", 130)) return;
      // Pressurized bubbly aqua-jet hover stream!
      this._noise("bandpass", 950, 1850, 1.8, 0.14, 0.065, 0);
      this._tone("sine", 250, 390, 0.11, 0.032, 0);
    }

    coinPickup() {
      if (!this._canPlay("coinPickup", 45)) return;
      // Classic bright 2-note spirit coin chime!
      this._tone("sine", 987.77, 987.77, 0.07, 0.085, 0);
      this._tone("sine", 1318.51, 1318.51, 0.19, 0.09, 0.065);
    }

    checkpointHit() {
      if (!this._canPlay("checkpoint", 220)) return;
      // Warm ascending temple lantern bell
      this._tone("triangle", 523.25, 523.25, 0.14, 0.08, 0);
      this._tone("triangle", 659.25, 659.25, 0.14, 0.08, 0.08);
      this._tone("sine", 783.99, 1046.5, 0.24, 0.085, 0.16);
    }

    springBounce() {
      if (!this._canPlay("springBounce", 90)) return;
      // Playful upward geyser boing!
      this._tone("sine", 240, 760, 0.18, 0.11, 0);
      this._noise("bandpass", 700, 1900, 2.0, 0.14, 0.06, 0);
    }

    switchActivate() {
      if (!this._canPlay("switchAct", 120)) return;
      this._tone("triangle", 660, 990, 0.12, 0.09, 0);
      this._tone("sine", 1175, 1568, 0.16, 0.065, 0.05);
    }

    hazardHit() {
      if (!this._canPlay("hazardHit", 160)) return;
      this._tone("triangle", 280, 130, 0.18, 0.11, 0);
      this._noise("lowpass", 650, 200, 1.2, 0.14, 0.07, 0);
    }

    courseClear() {
      if (!this._canPlay("courseClear", 400)) return;
      // Celebratory flagpole victory fanfare!
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
      const times = [0, 0.09, 0.18, 0.27, 0.38, 0.48, 0.6];
      notes.forEach((n, i) => {
        this._tone("triangle", n, n, i === notes.length - 1 ? 0.45 : 0.12, 0.095, times[i]);
      });
    }

    earthRaise() {
      if (!this._canPlay("earthRaise", 75)) return;
      // Low seismic stone rumble as rock tears up from the ground
      this._tone("triangle", 92, 138, 0.14, 0.13, 0);
      this._noise("lowpass", 340, 560, 1.1, 0.14, 0.11, 0);
    }

    castIce() {
      if (!this._canPlay("castIce", 70)) return;
      this._tone("sine", 1046, 1568, 0.15, 0.07, 0);
      this._tone("triangle", 1318, 2093, 0.18, 0.05, 0.03);
    }

    castFire(charged = false, isBlue = false) {
      if (!this._canPlay("castFire", 60)) return;
      const hi = isBlue ? 2150 : 1600;
      const lo = isBlue ? 1550 : 1200;
      this._noise("lowpass", charged ? hi : lo, isBlue ? 420 : 260, 1.3, charged ? 0.34 : 0.2, 0.12);
      this._tone("sawtooth", isBlue ? 275 : 190, isBlue ? 140 : 95, charged ? 0.24 : 0.15, 0.055);
    }

    secretUnlock() {
      if (!this._canPlay("secretUnlock", 250)) return;
      // Dramatic electric blue-flame secret unlock chord!
      this._noise("highpass", 2900, 1100, 1.6, 0.18, 0.12, 0);
      this._tone("sawtooth", 440, 880, 0.14, 0.06, 0);
      this._tone("triangle", 659.25, 987.77, 0.22, 0.085, 0.07);
      this._tone("sine", 1046.5, 1318.51, 0.34, 0.08, 0.14);
    }

    castLightning() {
      if (!this._canPlay("castLightning", 110)) return;
      // Electric snap-crackle buildup + blinding high-voltage bolt strike!
      this._noise("highpass", 2800, 1200, 1.8, 0.08, 0.08, 0);
      this._tone("sawtooth", 760, 1850, 0.07, 0.045, 0);
      this._noise("bandpass", 3200, 720, 1.2, 0.22, 0.14, 0.055);
      this._tone("sawtooth", 1480, 190, 0.18, 0.075, 0.055);
      this._tone("triangle", 260, 75, 0.16, 0.1, 0.06);
    }

    castEarth(charged = false) {
      if (!this._canPlay("castEarth", 70)) return;
      this._tone("triangle", 140, 58, charged ? 0.24 : 0.16, 0.14);
      this._noise("lowpass", 420, 120, 1.0, charged ? 0.24 : 0.14, 0.1);
    }

    castAir(charged = false) {
      if (!this._canPlay("castAir", 70)) return;
      this._noise("bandpass", 700, charged ? 2400 : 1900, 2.5, charged ? 0.36 : 0.22, 0.1);
      this._tone("sine", 520, 820, 0.14, 0.035);
    }

    skyTrance() {
      if (!this._canPlay("skyTrance", 250)) return;
      // Luminous airy spirit chime + ascending breeze swell
      this._noise("bandpass", 520, 1950, 2.2, 0.38, 0.085, 0);
      this._tone("sine", 523.25, 659.25, 0.24, 0.07, 0);
      this._tone("triangle", 783.99, 1046.5, 0.3, 0.065, 0.06);
      this._tone("sine", 1046.5, 1318.5, 0.34, 0.05, 0.12);
    }

    gliderOpen() {
      if (!this._canPlay("gliderOpen", 220)) return;
      // Soft bamboo-snap + cloth wing catching wind
      this._noise("bandpass", 420, 1350, 1.8, 0.18, 0.075, 0);
      this._tone("sine", 340, 560, 0.14, 0.045, 0);
    }

    meditateStart() {
      if (!this._canPlay("meditateStart", 450)) return;
      // Calm serene singing-bowl harmonic hum
      this._tone("sine", 392, 440, 0.36, 0.045, 0);
      this._tone("sine", 587.33, 659.25, 0.32, 0.03, 0.05);
    }

    fanSlash(charged = false) {
      if (!this._canPlay("fanSlash", 70)) return;
      // Crisp bamboo-fan snap + airy steel crescent whoosh
      this._noise("bandpass", charged ? 900 : 1200, charged ? 2600 : 2100, 2.0, charged ? 0.28 : 0.16, 0.11);
      this._tone("triangle", charged ? 680 : 860, 340, 0.11, 0.075, 0);
    }

    boomerangThrow() {
      if (!this._canPlay("boomerangThrow", 75)) return;
      // Playful spinning wooden-steel boomerang flutter
      this._noise("bandpass", 640, 1450, 2.6, 0.18, 0.095, 0);
      this._tone("sine", 360, 540, 0.1, 0.065, 0);
      this._tone("sine", 540, 410, 0.1, 0.055, 0.08);
    }

    boomerangCatch() {
      if (!this._canPlay("boomerangCatch", 80)) return;
      // Crisp wooden slap + cheerful catch chime!
      this._tone("triangle", 480, 740, 0.09, 0.08, 0);
      this._tone("sine", 784, 1046.5, 0.11, 0.055, 0.03);
    }

    bladeThrow(charged = false) {
      if (!this._canPlay("bladeThrow", 55)) return;
      // Razor-fast metallic stiletto whistle
      this._noise("highpass", 2400, 1400, 1.4, charged ? 0.2 : 0.11, 0.085, 0);
      this._tone("triangle", 1320, 620, 0.08, 0.065, 0);
    }

    bladeClink() {
      if (!this._canPlay("bladeClink", 55)) return;
      // Metallic steel clink / wall stick
      this._tone("sine", 1680, 1120, 0.08, 0.06, 0);
      this._tone("triangle", 2240, 1520, 0.07, 0.04, 0.015);
    }

    chiBlock() {
      if (!this._canPlay("chiBlock", 90)) return;
      // Snappy pressure-point double pop + playful power-down sweep!
      this._tone("triangle", 640, 220, 0.14, 0.09, 0);
      this._tone("sine", 920, 340, 0.13, 0.07, 0.04);
    }

    limbLock() {
      if (!this._canPlay("limbLock", 120)) return;
      // Deeper triple pressure-point lock chord
      this._tone("triangle", 740, 180, 0.18, 0.1, 0);
      this._tone("sine", 540, 150, 0.16, 0.08, 0.05);
      this._tone("sine", 390, 120, 0.16, 0.07, 0.1);
    }

    waterHealPulse() {
      if (!this._canPlay("waterHeal", 420)) return;
      // Warm luminous aquatic healing chime
      this._tone("sine", 523.25, 659.25, 0.28, 0.045, 0);
      this._tone("sine", 783.99, 1046.5, 0.24, 0.032, 0.07);
    }

    fireRedirect() {
      if (!this._canPlay("fireRedirect", 140)) return;
      // Dramatic absorbed-energy crackle into blazing counter-discharge!
      this._tone("sine", 260, 880, 0.12, 0.09, 0);
      this._noise("highpass", 2600, 1100, 1.5, 0.18, 0.12, 0.05);
      this._tone("sawtooth", 980, 220, 0.2, 0.085, 0.06);
    }

    flameSweep() {
      if (!this._canPlay("flameSweep", 90)) return;
      // Low spinning breakdance flame swirl
      this._noise("bandpass", 620, 1900, 1.7, 0.22, 0.11, 0);
      this._tone("sawtooth", 210, 110, 0.18, 0.06, 0);
    }

    seismicStomp() {
      if (!this._canPlay("seismicStomp", 120)) return;
      // Heavy seismic earth impact slam
      this._tone("triangle", 130, 42, 0.26, 0.16, 0);
      this._noise("lowpass", 460, 110, 1.1, 0.24, 0.13, 0);
    }

    metalWarp() {
      if (!this._canPlay("metalWarp", 90)) return;
      // Resonant steel bend twang!
      this._tone("sawtooth", 420, 960, 0.14, 0.06, 0);
      this._tone("triangle", 1180, 620, 0.16, 0.06, 0.03);
    }

    judoThrow() {
      if (!this._canPlay("judoThrow", 110)) return;
      // Crisp martial flip whoosh + clean thud
      this._noise("bandpass", 950, 2200, 1.8, 0.15, 0.09, 0);
      this._tone("triangle", 320, 115, 0.14, 0.1, 0.06);
    }

    boomerangRecall() {
      if (!this._canPlay("boomRecall", 100)) return;
      // Sharp scout whistle + snappy pull cue
      this._tone("sine", 880, 1380, 0.09, 0.07, 0);
      this._tone("sine", 1380, 1120, 0.08, 0.055, 0.06);
    }

    wallKick() {
      if (!this._canPlay("wallKick", 75)) return;
      // Nimble parkour rebound spring
      this._tone("sine", 340, 680, 0.11, 0.075, 0);
      this._tone("triangle", 520, 820, 0.08, 0.045, 0.02);
    }

    rockBounce(strength = 0.6) {
      if (!this._canPlay("rockBounce", 55)) return;
      const vol = Math.min(0.11, 0.03 + strength * 0.07);
      this._tone("triangle", 160 + Math.random() * 60, 75, 0.09, vol);
    }

    hit(heavy = false) {
      if (!this._canPlay("hit", 60)) return;
      this._tone("triangle", heavy ? 170 : 230, 68, heavy ? 0.18 : 0.12, heavy ? 0.14 : 0.1);
      this._noise("bandpass", 650, 220, 1.1, 0.1, 0.07);
    }

    reactionSteam() {
      if (!this._canPlay("rxSteam", 160)) return;
      this._noise("highpass", 2200, 1100, 0.8, 0.28, 0.08);
    }

    reactionLava() {
      if (!this._canPlay("rxLava", 180)) return;
      this._tone("sine", 140, 320, 0.16, 0.09);
      this._noise("bandpass", 750, 300, 1.5, 0.22, 0.07, 0.04);
    }

    reactionFreeze() {
      if (!this._canPlay("rxFreeze", 160)) return;
      this._tone("sine", 1175, 1760, 0.12, 0.06, 0);
      this._tone("sine", 1568, 2349, 0.15, 0.05, 0.04);
    }

    reactionMelt() {
      if (!this._canPlay("rxMelt", 160)) return;
      this._tone("sine", 540, 320, 0.12, 0.06);
      this._noise("bandpass", 1500, 900, 2.0, 0.12, 0.04);
    }

    reactionStone() {
      if (!this._canPlay("rxStone", 160)) return;
      this._noise("highpass", 1900, 800, 1.0, 0.16, 0.06);
      this._tone("triangle", 185, 88, 0.12, 0.1, 0.04);
    }

    roundStart() {
      this._tone("triangle", 392, 392, 0.14, 0.09, 0);
      this._tone("triangle", 523.25, 523.25, 0.18, 0.1, 0.12);
    }

    roundWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this._tone("triangle", f, f, 0.24, 0.09, i * 0.09);
      });
    }
  }

  EB.audio = new SoundEngine();
})();
