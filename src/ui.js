import { DISTRICTS, UPI_CONTACTS } from './story.js';
import { drawUPIQRCode } from './textures.js';
import { ROAD_COORDS } from './world.js';

export class PalakkadUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.lang = 'both'; // 'both' (ML+EN) or 'en'
    this.selectedVpa = UPI_CONTACTS[0].vpa;
    this.pinInput = '';
    this.ledger = [
      {
        dir: 'credit',
        title: 'Opening Balance • അമ്മുമ്മയുടെ അക്കൗണ്ട്',
        vpa: 'grandma.palakkad@palpay',
        amt: 1250,
        utr: 'PLK90481203'
      }
    ];
    this.soundboxTimer = null;
    this.districtTimer = null;
    this.lastDistrictId = '';
    this.bindEvents();
    this.renderContacts();
    this.renderLedger();
    this.selectUPIContact(this.selectedVpa);
  }

  bindEvents() {
    const $ = (id) => document.getElementById(id);

    $('btn-play').addEventListener('click', () => this.cb.onStart());
    $('btn-story-preview').addEventListener('click', () => {
      $('story-preview-box').classList.toggle('hidden');
    });
    $('btn-lang-title').addEventListener('click', () => this.toggleLang());
    $('btn-toggle-lang').addEventListener('click', () => this.toggleLang());
    $('btn-toggle-audio').addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      $('hud-audio-icon').textContent = muted ? '🔇' : '🔊';
    });

    $('btn-open-upi').addEventListener('click', () => this.toggleUPI());
    $('btn-close-upi').addEventListener('click', () => this.toggleUPI(false));
    $('btn-open-gfx').addEventListener('click', () => this.toggleGfx());
    $('btn-close-gfx').addEventListener('click', () => this.toggleGfx(false));
    $('btn-dlg-next').addEventListener('click', () => this.cb.onDialogueNext());
    $('btn-free-roam').addEventListener('click', () => $('ending-modal').classList.add('hidden'));
    $('btn-restart').addEventListener('click', () => window.location.reload());

    // Phone Tabs
    document.querySelectorAll('.ptab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ptab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        ['pay', 'contacts', 'passbook'].forEach((t) => {
          document.getElementById(`upi-tab-${t}`).classList.toggle('hidden', t !== tab);
        });
      });
    });

    // Quick VPA chips
    document.querySelectorAll('.vpa-chip').forEach((chip) => {
      chip.addEventListener('click', () => this.selectUPIContact(chip.dataset.vpa));
    });

    // PIN keypad
    document.querySelectorAll('.pbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.d;
        if (d === 'C') {
          this.pinInput = '';
          this.updatePinDisplay();
        } else if (d === 'OK') {
          this.submitUPIPayment();
        } else if (this.pinInput.length < 4) {
          this.pinInput += d;
          this.updatePinDisplay();
        }
      });
    });

    // Graphics LUT buttons
    document.querySelectorAll('.lut-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lut-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onGfxChange({ lut: btn.dataset.lut });
      });
    });

    // Graphics Toggles
    const bindChk = (id, key) => {
      $(id).addEventListener('change', (e) => this.cb.onGfxChange({ [key]: e.target.checked }));
    };
    bindChk('chk-bloom', 'bloom');
    bindChk('chk-volumetrics', 'volumetrics');
    bindChk('chk-reflections', 'reflections');
    bindChk('chk-grading', 'grading');
    bindChk('chk-instancing', 'instancing');
    bindChk('chk-rain', 'rain');

    // Graphics Sliders
    const bindRng = (id, valId, key) => {
      $(id).addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        $(valId).textContent = v.toFixed(2);
        this.cb.onGfxChange({ [key]: v });
      });
    };
    bindRng('rng-bloom', 'val-bloom', 'bloomStrength');
    bindRng('rng-vol', 'val-vol', 'volumetricIntensity');
    bindRng('rng-exp', 'val-exp', 'exposure');
    bindRng('rng-sat', 'val-sat', 'saturation');
  }

  toggleLang() {
    this.lang = this.lang === 'both' ? 'en' : 'both';
    const label = this.lang === 'both' ? 'ML + EN' : 'EN';
    document.getElementById('lang-title-label').textContent = label;
    document.getElementById('hud-lang-label').textContent = label;
    document.body.classList.toggle('lang-en-only', this.lang === 'en');
    document.querySelectorAll('.ml-sm, .mission-title-ml, .sb-ml, .dlg-ml, .dt-ml').forEach((el) => {
      el.style.display = this.lang === 'en' ? 'none' : '';
    });
  }

  toggleUPI(forceState) {
    const el = document.getElementById('upi-phone');
    const show = forceState !== undefined ? forceState : el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show) {
      document.getElementById('gfx-panel').classList.add('hidden');
      this.pinInput = '';
      this.updatePinDisplay();
      document.getElementById('upi-status-msg').textContent = '';
    }
    return show;
  }

  toggleGfx(forceState) {
    const el = document.getElementById('gfx-panel');
    const show = forceState !== undefined ? forceState : el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show) document.getElementById('upi-phone').classList.add('hidden');
    return show;
  }

  selectUPIContact(vpa) {
    const c = UPI_CONTACTS.find((x) => x.vpa === vpa) || UPI_CONTACTS[0];
    this.selectedVpa = c.vpa;
    document.getElementById('qr-target-name').textContent = this.lang === 'en' ? c.nameEn : c.nameMl;
    document.getElementById('qr-target-vpa').textContent = c.vpa;
    document.getElementById('qr-target-purpose').textContent = c.purpose;
    document.getElementById('upi-amount-input').value = c.defaultAmount;
    drawUPIQRCode(document.getElementById('upi-qr-canvas'), c.vpa);

    // Switch back to pay tab
    document.querySelectorAll('.ptab').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'pay'));
    ['pay', 'contacts', 'passbook'].forEach((t) => {
      document.getElementById(`upi-tab-${t}`).classList.toggle('hidden', t !== 'pay');
    });
  }

  updatePinDisplay() {
    const dots = [];
    for (let i = 0; i < 4; i++) dots.push(i < this.pinInput.length ? '●' : '•');
    document.getElementById('upi-pin-dots').textContent = dots.join(' ');
  }

  submitUPIPayment() {
    const status = document.getElementById('upi-status-msg');
    if (this.pinInput.length !== 4) {
      status.style.color = '#fbbf24';
      status.textContent = 'Enter 4-digit PIN (Demo: 1408)';
      return;
    }
    if (this.pinInput !== '1408') {
      status.style.color = '#f87171';
      status.textContent = 'Wrong PIN! Use demo PIN: 1408';
      this.pinInput = '';
      this.updatePinDisplay();
      this.cb.onUPIError();
      return;
    }
    const amt = Math.max(1, Math.round(Number(document.getElementById('upi-amount-input').value) || 0));
    const res = this.cb.onUPIPay(this.selectedVpa, amt);
    this.pinInput = '';
    this.updatePinDisplay();
    if (res.ok) {
      status.style.color = '#6ee7b7';
      status.textContent = `Paid ₹${amt} • UTR ${res.utr}`;
      const c = UPI_CONTACTS.find((x) => x.vpa === this.selectedVpa);
      this.addLedgerEntry('debit', c ? c.nameEn : this.selectedVpa, this.selectedVpa, amt, res.utr);
    } else {
      status.style.color = '#f87171';
      status.textContent = res.msg || 'Payment failed';
    }
  }

  addLedgerEntry(dir, title, vpa, amt, utr) {
    this.ledger.unshift({ dir, title, vpa, amt, utr });
    this.renderLedger();
  }

  renderContacts() {
    const wrap = document.getElementById('upi-contacts-list');
    wrap.innerHTML = '';
    UPI_CONTACTS.forEach((c) => {
      const div = document.createElement('div');
      div.className = 'contact-item';
      div.innerHTML = `
        <div>
          <div class="c-title">${c.nameMl} • ${c.nameEn}</div>
          <div class="c-sub mono-num">${c.vpa}</div>
        </div>
        <div class="mono-num" style="color:#5eead4;font-weight:700;font-size:12px">₹${c.defaultAmount}</div>
      `;
      div.addEventListener('click', () => this.selectUPIContact(c.vpa));
      wrap.appendChild(div);
    });
  }

  renderLedger() {
    const wrap = document.getElementById('upi-ledger-list');
    wrap.innerHTML = '';
    this.ledger.slice(0, 18).forEach((tx) => {
      const div = document.createElement('div');
      div.className = 'ledger-item';
      div.innerHTML = `
        <div>
          <div class="c-title">${tx.title}</div>
          <div class="c-sub mono-num">${tx.vpa} • ${tx.utr}</div>
        </div>
        <div class="${tx.dir === 'credit' ? 'amt-credit' : 'amt-debit'} mono-num">
          ${tx.dir === 'credit' ? '+' : '-'}₹${tx.amt}
        </div>
      `;
      wrap.appendChild(div);
    });
  }

  showSoundbox(ml, en) {
    const el = document.getElementById('soundbox-toast');
    document.getElementById('sb-msg-ml').textContent = ml;
    document.getElementById('sb-msg-en').textContent = en;
    el.classList.remove('hidden');
    clearTimeout(this.soundboxTimer);
    this.soundboxTimer = setTimeout(() => el.classList.add('hidden'), 3600);
  }

  showDistrictBanner(ml, en) {
    const el = document.getElementById('district-toast');
    document.getElementById('dt-ml').textContent = ml;
    document.getElementById('dt-en').textContent = en.toUpperCase();
    el.classList.remove('hidden');
    clearTimeout(this.districtTimer);
    this.districtTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  updateDialogue(line) {
    const box = document.getElementById('dialogue-box');
    if (!line) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    document.getElementById('dlg-avatar').textContent = line.avatar;
    document.getElementById('dlg-name-ml').textContent = line.nameMl;
    document.getElementById('dlg-name-en').textContent = line.nameEn;
    document.getElementById('dlg-text-ml').textContent = line.ml;
    document.getElementById('dlg-text-en').textContent = line.en;
  }

  updateHUD(state) {
    document.getElementById('hp-fill').style.width = `${Math.max(0, state.hp)}%`;
    document.getElementById('hp-val').textContent = Math.round(state.hp);
    document.getElementById('nitro-fill').style.width = `${Math.max(0, state.nitro)}%`;
    document.getElementById('nitro-val').textContent = Math.round(state.nitro);

    const vRow = document.getElementById('vehicle-hp-row');
    if (state.vehicle) {
      vRow.classList.remove('hidden');
      document.getElementById('veh-fill').style.width = `${Math.max(0, state.vehicle.hp)}%`;
      document.getElementById('veh-val').textContent = Math.round(state.vehicle.hp);
      document.getElementById('hud-veh-ml').textContent = state.vehicle.specs.nameMl;
      document.getElementById('hud-veh-en').textContent = state.vehicle.specs.nameEn;
      document.getElementById('hud-speed').textContent = Math.round(Math.abs(state.vehicle.speed) * 3.2);
    } else {
      vRow.classList.add('hidden');
      document.getElementById('hud-veh-ml').textContent = 'കാൽനട';
      document.getElementById('hud-veh-en').textContent = 'Arjun (On Foot)';
      document.getElementById('hud-speed').textContent = Math.round(state.footSpeed * 3.2);
    }

    const cashFmt = `₹${state.cash.toLocaleString('en-IN')}`;
    document.getElementById('hud-cash').textContent = cashFmt;
    document.getElementById('upi-balance').textContent = `${cashFmt}.00`;
    document.getElementById('hud-lut-chip').textContent = state.lutLabel;
    if (state.timeLabel) document.getElementById('hud-time').textContent = state.timeLabel;
    document.getElementById('hud-fps').textContent = `${state.fps} FPS`;
    document.getElementById('hud-instances').textContent = `${state.instances} inst`;
    document.getElementById('stat-inst-count').textContent = state.instances;
    document.getElementById('stat-draw-calls').textContent = state.drawCalls;

    // Wanted stars
    document.querySelectorAll('#wanted-stars .star').forEach((s) => {
      s.classList.toggle('active', Number(s.dataset.idx) <= state.wanted);
    });

    // District detection
    const px = state.pos.x, pz = state.pos.z;
    const dist = DISTRICTS.find(
      (d) => px >= d.bounds.minX && px <= d.bounds.maxX && pz >= d.bounds.minZ && pz <= d.bounds.maxZ
    ) || { id: 'paddy', ml: 'പാലക്കാട് വയലുകൾ', en: 'Palakkad Paddy Fields' };
    document.getElementById('hud-district-ml').textContent = dist.ml;
    document.getElementById('hud-district-en').textContent = dist.en;
    if (dist.id !== this.lastDistrictId && state.started) {
      this.lastDistrictId = dist.id;
      this.showDistrictBanner(dist.ml, dist.en);
    }

    // Active Chapter Banner
    if (state.chapter) {
      document.getElementById('mission-chapter').textContent = state.chapter.chapterLabel;
      document.getElementById('mission-title-ml').textContent = state.chapter.titleMl;
      document.getElementById('mission-obj').textContent =
        this.lang === 'en' ? state.chapter.objectiveEn : `${state.chapter.objectiveMl} — ${state.chapter.objectiveEn}`;
      const dx = state.chapter.targetPos.x - px;
      const dz = state.chapter.targetPos.z - pz;
      document.getElementById('mission-dist').textContent = `${Math.round(Math.hypot(dx, dz))}m`;
    } else {
      document.getElementById('mission-chapter').textContent = 'FREE ROAM • ഫ്രീ റോം';
      document.getElementById('mission-title-ml').textContent = 'പാലക്കാട് പര്യടനം';
      document.getElementById('mission-obj').textContent = 'Explore Fort, Kalpathy, Malampuzha & pay at stalls with PalPay UPI!';
      document.getElementById('mission-dist').textContent = '★';
    }

    // Context Prompt
    const cp = document.getElementById('context-prompt');
    if (state.prompt) {
      cp.classList.remove('hidden');
      document.getElementById('context-key').textContent = state.prompt.key;
      document.getElementById('context-ml').textContent = state.prompt.ml;
      document.getElementById('context-en').textContent = state.prompt.en;
    } else {
      cp.classList.add('hidden');
    }

    // Render Live Minimap
    this.drawMinimap(state);
  }

  drawMinimap(state) {
    const c = document.getElementById('minimap-canvas');
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#183321';
    ctx.fillRect(0, 0, w, h);

    const toM = (wx, wz) => [
      ((wx + 180) / 360) * w,
      ((wz + 220) / 390) * h
    ];

    // Malampuzha Reservoir
    ctx.fillStyle = '#16697a';
    ctx.fillRect(0, 0, w, toM(0, -135)[1]);

    // Roads
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 5;
    ROAD_COORDS.forEach((rc) => {
      const [rx] = toM(rc, 0);
      const [, rz] = toM(0, rc);
      ctx.beginPath(); ctx.moveTo(rx, toM(0, -135)[1]); ctx.lineTo(rx, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, rz); ctx.lineTo(w, rz); ctx.stroke();
    });

    // Fort square + moat
    const [fx, fz] = toM(-28, -28);
    ctx.fillStyle = '#16697a';
    ctx.fillRect(fx, fz, 26, 26);
    ctx.fillStyle = '#9a432b';
    ctx.fillRect(fx + 4, fz + 4, 18, 18);

    // Police blips
    state.policeUnits.forEach((pv) => {
      const [px, py] = toM(pv.mesh.position.x, pv.mesh.position.z);
      ctx.fillStyle = state.wanted > 0 ? (Math.sin(performance.now() * 0.02) > 0 ? '#ef4444' : '#3b82f6') : '#93c5fd';
      ctx.beginPath(); ctx.arc(px, py, state.wanted > 0 ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
    });

    // Mission Waypoint
    if (state.chapter) {
      const [tx, ty] = toM(state.chapter.targetPos.x, state.chapter.targetPos.z);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, ty, 6 + Math.sin(performance.now() * 0.008) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(tx, ty, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Player directional chevron
    const [mx, my] = toM(state.pos.x, state.pos.z);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
