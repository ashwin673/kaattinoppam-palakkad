// Synthesized Web Audio API Soundscape for Palakkad GTA:
// - Vehicle engine hum (auto putter / diesel bus / sedan / cruiser)
// - Indian multi-tone horn (H)
// - Iconic UPI Soundbox chime + optional Web Speech confirmation
// - Monsoon breeze / Palakkad Gap ambience
// - Mission success fanfare & collision thud

export class PalakkadAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.windGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();

    // Subtle Palakkad Gap wind ambience (filtered noise)
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.85;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = this.muted ? 0 : 0.025;
    noise.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.ctx.destination);
    noise.start();

    // Continuous Engine oscillator
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const engFilter = this.ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 260;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(engFilter);
    engFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();

    // Police siren (active only when wanted > 0)
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 650;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.ctx.destination);
    this.sirenOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(this.muted ? 0 : 0.025, this.ctx.currentTime, 0.08);
    }
    if (this.muted && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    if (this.muted && this.sirenGain && this.ctx) {
      this.sirenGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  updateContinuous(dt, speed, vehicleType, wantedLevel) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    if (vehicleType) {
      const base =
        vehicleType === 'auto' ? 76 :
        vehicleType === 'bus' ? 44 :
        vehicleType === 'bullet' ? 62 : 54;
      const pitch = base + Math.abs(speed) * (vehicleType === 'auto' ? 2.4 : 1.55);
      this.engineOsc.type = vehicleType === 'auto' ? 'square' : 'sawtooth';
      this.engineOsc.frequency.setTargetAtTime(pitch, t, 0.06);
      const vol = 0.028 + Math.min(0.05, Math.abs(speed) * 0.0012);
      this.engineGain.gain.setTargetAtTime(vol, t, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, t, 0.1);
    }

    if (wantedLevel > 0) {
      this.sirenPhase += dt * 4.2;
      const freq = 660 + Math.sin(this.sirenPhase) * 210;
      this.sirenOsc.frequency.setTargetAtTime(freq, t, 0.04);
      this.sirenGain.gain.setTargetAtTime(0.012 + wantedLevel * 0.004, t, 0.12);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, t, 0.15);
    }
  }

  playHorn(vehicleType = 'auto') {
    this.init();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const freqs =
      vehicleType === 'bus' ? [185, 233, 277] : // iconic Kerala Aanavandi airhorn chord
      vehicleType === 'auto' ? [440, 554] :
      [330, 415];

    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = vehicleType === 'bus' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.055 / freqs.length * 1.8, t + 0.02);
      gain.gain.setValueAtTime(0.055 / freqs.length * 1.8, t + 0.24);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  playUPIChime(spokenText = '') {
    this.init();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // Iconic ascending two-tone + sparkle triad inspired by Indian UPI soundboxes
    const notes = [
      { f: 523.25, at: 0.0, d: 0.14 },
      { f: 659.25, at: 0.11, d: 0.14 },
      { f: 783.99, at: 0.22, d: 0.16 },
      { f: 1046.5, at: 0.33, d: 0.35 }
    ];
    notes.forEach(({ f, at, d }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + at);
      gain.gain.setValueAtTime(0.0001, t + at);
      gain.gain.linearRampToValueAtTime(0.09, t + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + at + d);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + at);
      osc.stop(t + at + d + 0.02);
    });

    if (spokenText && 'speechSynthesis' in window && !this.muted) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(spokenText);
        u.rate = 1.05;
        u.pitch = 1.05;
        u.volume = 0.65;
        u.lang = 'en-IN';
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }

  playError() {
    this.init();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [220, 175].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t + idx * 0.12);
      gain.gain.setValueAtTime(0.04, t + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + idx * 0.12 + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.12);
      osc.stop(t + idx * 0.12 + 0.14);
    });
  }

  playMissionComplete() {
    this.init();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const chord = [392, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.08);
      gain.gain.setValueAtTime(0.0001, t + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.075, t + i * 0.08 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.58);
    });
  }

  playBump() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.14);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}
