// Cinematic Opening Cutscene Engine for "കാറ്റിനൊപ്പം • Kaattinoppam"
// Sequence: Black fade + Palakkad ambience -> Aerial establishing shot over Fort & Gap
// -> Street-level living town dolly -> Protagonist Arjun introduction -> Meera & Rajan
// revealing the missing Kalpathy Brass Lamp & QR Ledger -> Seamless transition to gameplay!

export const INTRO_SHOTS = [
  {
    duration: 2.8,
    fadeBlack: 1.0,
    title: 'PALAKKAD, KERALA',
    subtitleTop: 'പാലക്കാട് ചുരം • LIVE TIME',
    speaker: '',
    ml: '',
    en: '',
    camStart: [0, 95, -240],
    camEnd: [0, 88, -220],
    lookAt: [20, 4, -20]
  },
  {
    duration: 4.8,
    fadeBlack: 0.0,
    title: '',
    subtitleTop: 'ACT I • ആരംഭം',
    speaker: 'Narrator',
    ml: 'പശ്ചിമഘട്ടത്തിന്റെ മടിത്തട്ടിൽ, പാലക്കാട് ചുരത്തിലൂടെ വീശുന്ന കാറ്റിനൊരു കഥയുണ്ട്.',
    en: 'Framed by the Western Ghats, the wind blowing through the Palakkad Gap carries secrets older than its forts.',
    camStart: [-95, 58, 125],
    camEnd: [68, 28, 72],
    lookAt: [28, 5, -18]
  },
  {
    duration: 4.5,
    fadeBlack: 0.0,
    title: '',
    subtitleTop: 'SULTANPET • സുൽത്താൻപേട്ട',
    speaker: 'Arjun (അർജുൻ)',
    ml: 'മൂന്ന് വർഷത്തിനു ശേഷം ഞാൻ വീണ്ടും പാലക്കാട്ടെത്തി. അമ്മുമ്മയുടെ ശബ്ദത്തിൽ ഇത്രയധികം ഭയം ഇതിനുമുമ്പ് ഞാൻ കേട്ടിട്ടില്ല.',
    en: "Three years in Bengaluru, and I'm finally back. I've never heard Grandma sound this terrified on a phone call.",
    camStart: [36, 4.4, 52],
    camEnd: [41, 3.6, 22],
    lookAt: [46, 3.2, -14]
  },
  {
    duration: 4.8,
    fadeBlack: 0.0,
    title: '',
    subtitleTop: "RAJAN'S CHAYAKKADA",
    speaker: 'Meera (മീര)',
    ml: 'അർജുൻ! കൽപ്പാത്തി രഥോത്സവത്തിന്റെ രഥവിളക്കും QR കണക്കും കാണാതായി. വർഗീസ് "ചുരം" രവി ചേട്ടനെ കുടുക്കുകയാണ്!',
    en: 'Arjun! The Kalpathy Brass Lamp and festival QR ledger vanished last night — and Varghese "Churam" is framing Uncle Ravi Chettan!',
    camStart: [41.5, 2.5, 13],
    camEnd: [43.2, 2.1, 15.2],
    lookAt: [48.2, 1.8, 12.5]
  },
  {
    duration: 4.6,
    fadeBlack: 0.0,
    title: '',
    subtitleTop: 'FIRST LEAD',
    speaker: 'Rajan (ചായക്കട)',
    ml: 'ഈ തെരുവിൽ ആരെയും വിശ്വസിക്കരുത്. ആദ്യം ഒരു ചായ എടുക്കൂ — PalPay വഴി ₹20 (PIN: 1408) അടച്ചാൽ രവി ചേട്ടന്റെ അവസാന കുറിപ്പ് ഞാൻ തരാം.',
    en: "Don't trust anyone on this road. Pay ₹20 at my counter via PalPay (Demo PIN: 1408) and I'll slip you Ravi Chettan's final clue.",
    camStart: [44.2, 2.2, 11.5],
    camEnd: [43.0, 2.8, 22.8],
    lookAt: [47.5, 2.1, 10]
  }
];

export class IntroCutscene {
  constructor(audio) {
    this.audio = audio;
    this.active = false;
    this.shotIdx = 0;
    this.shotTime = 0;
    this.lastSpokenIdx = -1;
    this.onDone = null;
    this.voiceTrack = new Audio(`${import.meta.env.BASE_URL}audio/cutscene-ml.wav`);
    this.voiceTrack.preload = 'auto';
    this.voiceTrack.volume = 0.82;
    this.voiceTrackFailed = false;

    this.root = document.getElementById('cutscene-overlay');
    this.blackEl = document.getElementById('cs-black');
    this.topLbl = document.getElementById('cs-top-label');
    this.titleEl = document.getElementById('cs-center-title');
    this.speakerEl = document.getElementById('cs-speaker');
    this.mlEl = document.getElementById('cs-sub-ml');
    this.enEl = document.getElementById('cs-sub-en');
    const skipBtn = document.getElementById('btn-skip-cutscene');
    if (skipBtn) skipBtn.addEventListener('click', () => this.finish());
  }

  start(onDone) {
    this.onDone = onDone;
    this.active = true;
    this.shotIdx = 0;
    this.shotTime = 0;
    this.lastSpokenIdx = -1;
    if (this.root) this.root.classList.remove('hidden');
    if (this.audio) this.audio.playMessagePing();
    this.voiceTrack.currentTime = 0;
    this.voiceTrackFailed = Boolean(this.audio?.muted);
    if (!this.audio?.muted) {
      this.voiceTrack.play().catch(() => {
        if (!this.active) return;
        this.voiceTrackFailed = true;
        const shot = INTRO_SHOTS[this.shotIdx];
        if ((shot?.ml || shot?.en) && this.audio) this.audio.speakDialogue({ ml: shot.ml, en: shot.en, speaker: shot.speaker });
      });
    }
    this.applyShotUI(INTRO_SHOTS[0]);
  }

  applyShotUI(shot) {
    if (!shot) return;
    if (this.topLbl) this.topLbl.textContent = shot.subtitleTop || '';
    if (this.titleEl) {
      this.titleEl.textContent = shot.title || '';
      this.titleEl.style.opacity = shot.title ? '1' : '0';
    }
    if (this.speakerEl) this.speakerEl.textContent = shot.speaker || '';
    if (this.mlEl) this.mlEl.textContent = shot.ml || '';
    if (this.enEl) this.enEl.textContent = shot.en || '';
    if (this.blackEl) this.blackEl.style.opacity = shot.fadeBlack > 0 ? '1' : '0';

    if ((shot.ml || shot.en) && this.lastSpokenIdx !== this.shotIdx && this.audio && this.voiceTrackFailed) {
      this.lastSpokenIdx = this.shotIdx;
      this.audio.speakDialogue({ ml: shot.ml, en: shot.en, speaker: shot.speaker });
    }
  }

  update(dt, camera, playerMesh) {
    if (!this.active) return false;
    const shot = INTRO_SHOTS[this.shotIdx];
    if (!shot) { this.finish(); return false; }

    this.shotTime += dt;
    const t = Math.min(1, this.shotTime / shot.duration);
    const ease = t * t * (3 - 2 * t);

    // Smooth black fade-out on Shot 1
    if (this.shotIdx === 0 && this.blackEl) {
      this.blackEl.style.opacity = String(Math.max(0, 1 - ease * 1.15));
    }

    // Subtle cinematic camera pan/dolly
    camera.position.set(
      shot.camStart[0] + (shot.camEnd[0] - shot.camStart[0]) * ease,
      shot.camStart[1] + (shot.camEnd[1] - shot.camStart[1]) * ease,
      shot.camStart[2] + (shot.camEnd[2] - shot.camStart[2]) * ease
    );
    camera.lookAt(shot.lookAt[0], shot.lookAt[1], shot.lookAt[2]);

    // Subtle natural head-nod lip-sync hint on Arjun during dialogue shots
    if (playerMesh?.userData?.headGroup && this.shotIdx >= 2) {
      playerMesh.userData.headGroup.rotation.x = Math.sin(this.shotTime * 6.5) * 0.04;
      playerMesh.userData.headGroup.rotation.y = Math.sin(this.shotTime * 2.1) * 0.09;
    }

    if (this.shotTime >= shot.duration) {
      this.shotIdx += 1;
      this.shotTime = 0;
      if (this.shotIdx >= INTRO_SHOTS.length) {
        this.finish();
        return false;
      }
      this.applyShotUI(INTRO_SHOTS[this.shotIdx]);
    }
    return true;
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    this.voiceTrack.pause();
    this.voiceTrack.currentTime = 0;
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (err) { console.warn(err); }
    }
    if (this.root) this.root.classList.add('hidden');
    if (this.blackEl) this.blackEl.style.opacity = '0';
    if (this.onDone) this.onDone();
  }
}
