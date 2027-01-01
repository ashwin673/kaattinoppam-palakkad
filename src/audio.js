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
    this.rainGain = null;
    this.rainTarget = 0;
    this.voices = [];
    this.hasMalayalamVoice = false;
    this.voiceLoadPromise = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        this.voices = window.speechSynthesis.getVoices() || [];
        this.hasMalayalamVoice = this.voices.some((v) => /^ml([-_]|$)/i.test(v.lang));
      };
      loadVoices();
      this.voiceLoadPromise = new Promise((resolve) => {
        if (this.voices.length) { resolve(this.voices); return; }
        const synth = window.speechSynthesis;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          loadVoices();
          resolve(this.voices);
        };
        synth.addEventListener?.('voiceschanged', finish, { once: true });
        // Some browser engines populate voices only after the first query and
        // do not reliably emit voiceschanged. Poll briefly before falling back.
        const started = Date.now();
        const poll = () => {
          loadVoices();
          if (this.voices.length || Date.now() - started >= 1800) finish();
          else setTimeout(poll, 100);
        };
        setTimeout(poll, 0);
      });
    }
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

    // Rain ambience noise bed (low/high shelf filtered white noise)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainBp = this.ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.value = 1450;
    rainBp.Q.value = 0.45;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainBp);
    rainBp.connect(this.rainGain);
    this.rainGain.connect(this.ctx.destination);
    rainSrc.start();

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

  setWeather(mode) {
    this.rainTarget = mode === 'storm' ? 0.085 : mode === 'rain' ? 0.048 : 0;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.muted ? 0 : this.rainTarget, this.ctx.currentTime, 0.35);
    }
  }

  async speakDialogue({ ml = '', en = '', speaker = '' }) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    const key = speaker.toLowerCase();
    const profile = key.includes('meera') ? { pitch: 1.18, rate: 0.98 }
      : key.includes('rajan') ? { pitch: 0.86, rate: 0.92 }
      : key.includes('ravi') ? { pitch: 0.9, rate: 0.9 }
      : key.includes('varghese') ? { pitch: 0.78, rate: 0.88 }
      : key.includes('nair') ? { pitch: 0.84, rate: 0.96 }
      : key.includes('arjun') ? { pitch: 1.0, rate: 1.0 }
      : { pitch: 0.96, rate: 0.95 };

    if (!this.voices.length) {
      this.voices = window.speechSynthesis.getVoices() || [];
      this.hasMalayalamVoice = this.voices.some((v) => /^ml([-_]|$)/i.test(v.lang));
    }

    // Chrome/Edge often return an empty voice list during initial page load.
    // Await their first voice event so the opening cutscene gets a fair chance
    // to use an actual Malayalam voice instead of prematurely speaking English.
    if (ml && !this.hasMalayalamVoice && this.voiceLoadPromise) {
      await this.voiceLoadPromise;
      if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    }

    const mlVoice = this.voices.find((v) => /^ml([-_]|$)/i.test(v.lang));
    const enInVoice = this.voices.find((v) => /^en[-_]IN/i.test(v.lang)) || this.voices.find((v) => /^en/i.test(v.lang));

    // Strict rule: ONLY pass Malayalam script to a real Malayalam (ml-*) voice!
    let text = '', lang = 'en-IN', voice = null;
    if (mlVoice && ml) {
      text = ml; lang = mlVoice.lang; voice = mlVoice;
    } else if (en) {
      text = en; lang = enInVoice?.lang || 'en-IN'; voice = enInVoice || null;
    } else {
      return false;
    }

    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = lang;
      u.pitch = profile.pitch;
      u.rate = profile.rate;
      u.volume = 0.62;
      window.speechSynthesis.speak(u);
      return true;
    } catch (err) {
      console.warn('Speech synthesis error:', err?.message || err);
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(this.muted ? 0 : 0.025, this.ctx.currentTime, 0.08);
    }
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.muted ? 0 : this.rainTarget, this.ctx.currentTime, 0.08);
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
      } catch (err) {
        console.warn('Speech synthesis unavailable:', err?.message || err);
      }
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

  playBump(intensity = 0.7) {
    if (!this.ctx || this.muted) return;
    this.playCrash(intensity);
  }

  playCrash(intensity = 0.8) {
    if (!this.ctx || this.muted) return;
    const k = Math.max(0.25, Math.min(1.6, intensity));
    const t = this.ctx.currentTime;

    // 1. Heavy low-end chassis impact thud
    const sub = this.ctx.createOscillator();
    const subG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125 * (0.9 + k * 0.15), t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.24);
    subG.gain.setValueAtTime(Math.min(0.24, 0.12 * k), t);
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    sub.connect(subG); subG.connect(this.ctx.destination);
    sub.start(t); sub.stop(t + 0.3);

    // 2. Filtered noise metal crunch burst
    const len = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, t);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.26);
    bp.Q.value = 1.4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(Math.min(0.2, 0.11 * k), t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    src.connect(bp); bp.connect(ng); ng.connect(this.ctx.destination);
    src.start(t);
  }

  playScreech() {
    if (!this.ctx || this.muted || (this._lastScreech && performance.now() - this._lastScreech < 180)) return;
    this._lastScreech = performance.now();
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2150; bp.Q.value = 8.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.018, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  playThunder() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.8);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.42));
    }
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + 1.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.75);
    src.connect(lp); lp.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  playMessagePing() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [880, 1174.66].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.08);
      g.gain.setValueAtTime(0.045, t + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.16);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + i * 0.08); osc.stop(t + i * 0.08 + 0.18);
    });
  }

  playGearShift() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(85, t + 0.07);
    g.gain.setValueAtTime(0.03, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.09);
  }
}
