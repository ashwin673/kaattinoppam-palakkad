import { DISTRICTS, UPI_CONTACTS, INTERACTABLES, BONUS_CHECKPOINTS, SIDE_MISSIONS, WORLD_BOUNDS } from './story.js';
import { drawUPIQRCode } from './textures.js';
import { HIGHWAY_SEGMENTS, RIVERS } from './district.js';
import { formatClock12h } from './cycle.js';

const POI_COLORS = {
  police: '#3b82f6',
  hospital: '#ef4444',
  fuel: '#f97316',
  garage: '#06b6d4',
  safehouse: '#22c55e',
  atm: '#eab308',
  shop: '#f472b6'
};
const getPoiColor = (it) => (it.id === 'mall' ? '#a855f7' : POI_COLORS[it.type] || '#f472b6');

export class PalakkadUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.lang = 'both';
    this.selectedVpa = UPI_CONTACTS[0].vpa;
    this.pinInput = '';
    this.customPin = null;
    this.ledger = [];
    this.messages = [];
    this.challans = [];
    this.soundboxTimer = null;
    this.districtTimer = null;
    this.lastDistrictId = '';
    this.lastState = null;

    this.bindEvents();
    this.renderMapTownList();
    this.renderSideMissions();
    this.renderCheckpointList();
    this.selectUPIContact(this.selectedVpa);
  }

  hydrate({ ledger, messages, challans, hasSave }) {
    if (Array.isArray(ledger)) this.ledger = ledger;
    if (Array.isArray(messages)) this.messages = messages;
    if (Array.isArray(challans)) this.challans = challans;
    this.renderLedger();
    this.renderMessages();
    this.renderChallans();
    const cont = document.getElementById('btn-continue');
    if (cont) cont.classList.toggle('hidden', !hasSave);
  }

  bindEvents() {
    const $ = (id) => document.getElementById(id);

    $('btn-play').addEventListener('click', () => this.cb.onStart(false));
    $('btn-continue').addEventListener('click', () => this.cb.onStart(true));
    $('btn-story-preview').addEventListener('click', () => $('story-preview-box').classList.toggle('hidden'));
    $('btn-lang-title').addEventListener('click', () => this.toggleLang());
    $('btn-lang-pause').addEventListener('click', () => this.toggleLang());
    $('btn-toggle-audio').addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      $('hud-audio-icon').textContent = muted ? '🔇' : '🔊';
    });

    $('btn-open-map').addEventListener('click', () => this.toggleMap());
    $('btn-close-map').addEventListener('click', () => this.toggleMap(false));
    $('minimap-canvas').addEventListener('click', () => this.toggleMap(true));
    $('minimap-canvas').style.cursor = 'pointer';

    $('btn-open-upi').addEventListener('click', () => this.toggleUPI());
    $('btn-close-upi').addEventListener('click', () => this.toggleUPI(false));
    $('btn-open-gfx').addEventListener('click', () => this.toggleGfx());
    $('btn-close-gfx').addEventListener('click', () => this.toggleGfx(false));
    $('btn-open-pause').addEventListener('click', () => this.togglePause());
    $('btn-resume').addEventListener('click', () => this.togglePause(false));
    $('btn-save-now').addEventListener('click', () => {
      const ok = this.cb.onSaveNow();
      $('pause-save-status').style.color = ok ? '#6ee7b7' : '#f87171';
      $('pause-save-status').textContent = ok ? 'Progress saved to browser!' : 'Save failed';
    });
    $('btn-reset-save').addEventListener('click', () => this.cb.onResetSave());
    $('btn-close-im').addEventListener('click', () => $('interact-modal').classList.add('hidden'));
    $('btn-dlg-next').addEventListener('click', () => this.cb.onDialogueNext());
    $('btn-free-roam').addEventListener('click', () => $('ending-modal').classList.add('hidden'));
    $('btn-restart').addEventListener('click', () => this.cb.onResetSave());
    $('btn-pay-all-challans').addEventListener('click', () => this.cb.onPayAllChallans());

    $('fullmap-canvas').addEventListener('click', (e) => {
      const c = e.currentTarget;
      const rect = c.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const wx = WORLD_BOUNDS.minX + nx * (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX);
      const wz = WORLD_BOUNDS.minZ + ny * (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ);
      this.customPin = { x: wx, z: wz };
      this.cb.onSetCustomPin(this.customPin);
      if (this.lastState) this.drawFullMap(this.lastState);
    });

    // Phone Tabs
    document.querySelectorAll('.ptab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.ptab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ['pay', 'challans', 'messages', 'passbook'].forEach((t) => {
          $(`upi-tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab);
        });
      });
    });

    document.querySelectorAll('.vpa-chip[data-vpa]').forEach((chip) => {
      chip.addEventListener('click', () => this.selectUPIContact(chip.dataset.vpa));
    });

    document.querySelectorAll('.pbtn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset.d;
        if (d === 'C') { this.pinInput = ''; this.updatePinDisplay(); }
        else if (d === 'OK') this.submitUPIPayment();
        else if (this.pinInput.length < 4) { this.pinInput += d; this.updatePinDisplay(); }
      });
    });

    // Live Local Time, Fast 24h Cycle & Presets
    const rngTod = $('rng-tod');
    const chkLive = $('chk-live-time');
    const chkAuto = $('chk-auto-time');
    if (rngTod) {
      rngTod.addEventListener('input', (e) => {
        if (chkLive) chkLive.checked = false;
        if (chkAuto) chkAuto.checked = false;
        document.querySelectorAll('.lut-btn[data-time]').forEach((b) => b.classList.remove('active'));
        this.cb.onGfxChange({ syncRealTime: false, autoTime: false, timeOfDay: parseFloat(e.target.value) });
      });
    }
    if (chkLive) {
      chkLive.addEventListener('change', (e) => {
        if (e.target.checked && chkAuto) chkAuto.checked = false;
        document.querySelectorAll('.lut-btn[data-time]').forEach((b) => b.classList.remove('active'));
        this.cb.onGfxChange({ syncRealTime: e.target.checked, autoTime: false });
      });
    }
    if (chkAuto) {
      chkAuto.addEventListener('change', (e) => {
        if (e.target.checked && chkLive) chkLive.checked = false;
        this.cb.onGfxChange({ autoTime: e.target.checked, syncRealTime: false });
      });
    }

    document.querySelectorAll('.lut-btn[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lut-btn[data-time]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (chkLive) chkLive.checked = false;
        if (chkAuto) chkAuto.checked = false;
        const h = parseFloat(btn.dataset.time);
        if (rngTod) rngTod.value = h;
        this.cb.onGfxChange({ syncRealTime: false, autoTime: false, timeOfDay: h });
      });
    });

    document.querySelectorAll('.weather-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.weather-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onGfxChange({ weather: btn.dataset.weather });
      });
    });

    document.querySelectorAll('.qual-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.qual-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.cb.onGfxChange({ quality: btn.dataset.quality });
      });
    });

    const bindChk = (id, key) => {
      const el = $(id);
      if (el) el.addEventListener('change', (e) => this.cb.onGfxChange({ [key]: e.target.checked }));
    };
    bindChk('chk-bloom', 'bloom');
    bindChk('chk-volumetrics', 'volumetrics');
    bindChk('chk-reflections', 'reflections');
    bindChk('chk-grading', 'grading');
  }

  toggleLang() {
    this.lang = this.lang === 'both' ? 'en' : 'both';
    const label = this.lang === 'both' ? 'ML + EN' : 'EN';
    document.getElementById('lang-title-label').textContent = label;
    document.querySelectorAll('.ml-sm, .mission-title-ml, .sb-ml, .dlg-ml, .dt-ml').forEach((el) => {
      el.style.display = this.lang === 'en' ? 'none' : '';
    });
  }

  closePanels() {
    ['full-map-modal', 'upi-phone', 'gfx-panel', 'pause-modal', 'interact-modal'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  togglePause(force) {
    const el = document.getElementById('pause-modal');
    const show = force !== undefined ? force : el.classList.contains('hidden');
    this.closePanels();
    el.classList.toggle('hidden', !show);
    document.getElementById('pause-save-status').textContent = '';
    this.cb.onPauseChange(show);
    return show;
  }

  toggleMap(force) {
    const el = document.getElementById('full-map-modal');
    const show = force !== undefined ? force : el.classList.contains('hidden');
    this.closePanels();
    el.classList.toggle('hidden', !show);
    if (show && this.lastState) {
      this.renderCheckpointList(this.lastState);
      this.drawFullMap(this.lastState);
    }
    return show;
  }

  toggleUPI(force) {
    const el = document.getElementById('upi-phone');
    const show = force !== undefined ? force : el.classList.contains('hidden');
    this.closePanels();
    el.classList.toggle('hidden', !show);
    if (show) {
      this.pinInput = '';
      this.updatePinDisplay();
      document.getElementById('upi-status-msg').textContent = '';
      this.renderChallans();
      this.renderMessages();
    }
    return show;
  }

  toggleGfx(force) {
    const el = document.getElementById('gfx-panel');
    const show = force !== undefined ? force : el.classList.contains('hidden');
    this.closePanels();
    el.classList.toggle('hidden', !show);
    return show;
  }

  showChoiceModal(choice, onPick) {
    const modal = document.getElementById('choice-modal');
    document.getElementById('choice-ml').textContent = choice.promptMl;
    document.getElementById('choice-en').textContent = choice.promptEn;
    const box = document.getElementById('choice-options');
    box.innerHTML = '';
    choice.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'btn-secondary';
      btn.style.width = '100%';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        modal.classList.add('hidden');
        onPick(opt);
      });
      box.appendChild(btn);
    });
    modal.classList.remove('hidden');
  }

  showInteractModal(title, sub, buttons) {
    this.closePanels();
    document.getElementById('im-title').textContent = title;
    document.getElementById('im-sub').textContent = sub;
    const body = document.getElementById('im-body');
    body.innerHTML = '';
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.className = 'btn-secondary';
      btn.textContent = b.label;
      btn.addEventListener('click', () => {
        b.action();
        if (b.close !== false) document.getElementById('interact-modal').classList.add('hidden');
      });
      body.appendChild(btn);
    });
    document.getElementById('interact-modal').classList.remove('hidden');
  }

  selectUPIContact(vpa) {
    const c = UPI_CONTACTS.find((x) => x.vpa === vpa) || UPI_CONTACTS[0];
    this.selectedVpa = c.vpa;
    document.getElementById('qr-target-name').textContent = this.lang === 'en' ? c.nameEn : c.nameMl;
    document.getElementById('qr-target-vpa').textContent = c.vpa;
    document.getElementById('qr-target-purpose').textContent = c.purpose;
    document.getElementById('upi-amount-input').value = c.defaultAmount;
    drawUPIQRCode(document.getElementById('upi-qr-canvas'), c.vpa);
    document.querySelectorAll('.ptab').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'pay'));
    ['pay', 'challans', 'messages', 'passbook'].forEach((t) => {
      document.getElementById(`upi-tab-${t}`).classList.toggle('hidden', t !== 'pay');
    });
  }

  updatePinDisplay() {
    document.getElementById('upi-pin-dots').textContent = [0, 1, 2, 3].map((i) => (i < this.pinInput.length ? '●' : '•')).join(' ');
  }

  submitUPIPayment() {
    const status = document.getElementById('upi-status-msg');
    if (this.pinInput.length !== 4) { status.style.color = '#fbbf24'; status.textContent = 'Enter 4-digit PIN (Demo: 1408)'; return; }
    if (this.pinInput !== '1408') {
      status.style.color = '#f87171'; status.textContent = 'Wrong PIN! Use 1408';
      this.pinInput = ''; this.updatePinDisplay(); this.cb.onUPIError(); return;
    }
    const amt = Math.max(1, Math.round(Number(document.getElementById('upi-amount-input').value) || 0));
    const res = this.cb.onUPIPay(this.selectedVpa, amt);
    this.pinInput = ''; this.updatePinDisplay();
    if (res.ok) {
      status.style.color = '#6ee7b7'; status.textContent = `Paid ₹${amt} • UTR ${res.utr}`;
      const c = UPI_CONTACTS.find((x) => x.vpa === this.selectedVpa);
      this.addLedgerEntry('debit', c ? c.nameEn : this.selectedVpa, this.selectedVpa, amt, res.utr);
    } else {
      status.style.color = '#f87171'; status.textContent = res.msg || 'Payment failed';
    }
  }

  addLedgerEntry(dir, title, vpa, amt, utr) {
    this.ledger.unshift({ dir, title, vpa, amt, utr });
    this.renderLedger();
  }
  addMessage(from, text, time) {
    this.messages.unshift({ id: `m${Date.now()}`, from, text, time });
    this.renderMessages();
  }
  setChallans(list) {
    this.challans = list;
    this.renderChallans();
  }

  renderChallans() {
    const wrap = document.getElementById('upi-challans-list');
    if (!wrap) return;
    wrap.innerHTML = this.challans.length ? '' : '<div class="c-sub" style="padding:10px;">No traffic challans issued. Drive safe!</div>';
    this.challans.forEach((ch) => {
      const div = document.createElement('div');
      div.className = `challan-card ${ch.status === 'PAID' ? 'paid' : ''}`;
      div.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:11px;">
          <span>${ch.violation}</span><span class="mono-num">₹${ch.fine}</span>
        </div>
        <div class="c-sub mono-num">${ch.id} • ${ch.regNo}</div>
        <div class="c-sub">${ch.location} • ${ch.datetime} • <strong>${ch.status}</strong></div>`;
      if (ch.status === 'UNPAID') {
        const pay = document.createElement('button');
        pay.className = 'vpa-chip'; pay.style.alignSelf = 'flex-start'; pay.style.marginTop = '3px';
        pay.textContent = `Pay ₹${ch.fine}`;
        pay.addEventListener('click', () => this.cb.onPaySingleChallan(ch.id));
        div.appendChild(pay);
      }
      wrap.appendChild(div);
    });
  }

  renderMessages() {
    const wrap = document.getElementById('upi-messages-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    this.messages.slice(0, 14).forEach((m) => {
      const div = document.createElement('div');
      div.className = 'sms-card';
      div.innerHTML = `<div class="sms-from">${m.from} • <span class="mono-num">${m.time}</span></div><div class="sms-text">${m.text}</div>`;
      wrap.appendChild(div);
    });
  }

  renderLedger() {
    const wrap = document.getElementById('upi-ledger-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    this.ledger.slice(0, 18).forEach((tx) => {
      const div = document.createElement('div');
      div.className = 'ledger-item';
      div.innerHTML = `<div><div class="c-title">${tx.title}</div><div class="c-sub mono-num">${tx.vpa} • ${tx.utr}</div></div><div class="${tx.dir === 'credit' ? 'amt-credit' : 'amt-debit'} mono-num">${tx.dir === 'credit' ? '+' : '-'}₹${tx.amt}</div>`;
      wrap.appendChild(div);
    });
  }

  renderCheckpointList(state = this.lastState) {
    const wrap = document.getElementById('map-checkpoint-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    const px = state?.pos?.x ?? 45;
    const pz = state?.pos?.z ?? 18;
    BONUS_CHECKPOINTS.forEach((cp, idx) => {
      const done = !!state?.bonusCollected?.has(cp.id);
      const dist = Math.round(Math.hypot(cp.x - px, cp.z - pz) * 10);
      const btn = document.createElement('button');
      btn.className = `town-item ${done ? 'done' : ''}`;
      btn.innerHTML = `<span><span class="ti-ml">CP ${idx + 1} • ${cp.ml}</span><span class="ti-en">${cp.en} • ${done ? 'Cleared' : `${dist}m • +₹${cp.reward}`}</span></span><span class="ti-go">${done ? '✓' : 'PIN'}</span>`;
      btn.addEventListener('click', () => {
        this.customPin = { x: cp.x, z: cp.z, label: `CP ${idx + 1}: ${cp.en}` };
        this.cb.onSetCustomPin(this.customPin);
        if (this.lastState) this.drawFullMap(this.lastState);
      });
      wrap.appendChild(btn);
    });
  }

  getBearingText(dx, dz) {
    const ang = Math.atan2(dx, -dz) * (180 / Math.PI); // 0 = North (-Z), 90 = East (+X)
    const dirs = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
    const idx = Math.round(((ang + 360) % 360) / 45) % 8;
    return dirs[idx];
  }

  formatDist(worldDist) {
    const m = Math.round(worldDist * 10);
    return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m}m`;
  }

  renderSideMissions() {
    const wrap = document.getElementById('map-side-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    SIDE_MISSIONS.forEach((sm, idx) => {
      const btn = document.createElement('button');
      btn.className = 'town-item';
      btn.innerHTML = `<span><span class="ti-ml">S${idx + 1} • ${sm.titleMl}</span><span class="ti-en">${sm.titleEn}</span></span><span class="ti-go">+₹${sm.reward}</span>`;
      btn.addEventListener('click', () => { this.cb.onStartSideMission(sm); this.toggleMap(false); });
      wrap.appendChild(btn);
    });
  }

  renderMapTownList() {
    const wrap = document.getElementById('map-town-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    DISTRICTS.forEach((d) => {
      const btn = document.createElement('button');
      btn.className = 'town-item';
      btn.innerHTML = `<span><span class="ti-ml">${d.ml}</span><span class="ti-en">${d.en}</span></span><span class="ti-go">GO →</span>`;
      btn.addEventListener('click', () => { this.cb.onFastTravel(d); this.toggleMap(false); });
      wrap.appendChild(btn);
    });
  }

  showSoundbox(ml, en) {
    const el = document.getElementById('soundbox-toast');
    document.getElementById('sb-msg-ml').textContent = ml;
    document.getElementById('sb-msg-en').textContent = en;
    el.classList.remove('hidden');
    clearTimeout(this.soundboxTimer);
    this.soundboxTimer = setTimeout(() => el.classList.add('hidden'), 3400);
  }

  showDistrictBanner(ml, en) {
    const el = document.getElementById('district-toast');
    document.getElementById('dt-ml').textContent = ml;
    document.getElementById('dt-en').textContent = en.toUpperCase();
    el.classList.remove('hidden');
    clearTimeout(this.districtTimer);
    this.districtTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  updateDialogue(line) {
    const box = document.getElementById('dialogue-box');
    if (!line) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    document.getElementById('dlg-avatar').textContent = line.avatar;
    document.getElementById('dlg-name-ml').textContent = line.nameMl;
    document.getElementById('dlg-name-en').textContent = line.nameEn;
    document.getElementById('dlg-text-ml').textContent = line.ml;
    document.getElementById('dlg-text-en').textContent = line.en;
  }

  updateHUD(state) {
    this.lastState = state;
    document.getElementById('hp-fill').style.width = `${Math.max(0, state.hp)}%`;
    document.getElementById('hp-val').textContent = Math.round(state.hp);
    document.getElementById('nitro-fill').style.width = `${Math.max(0, state.nitro)}%`;
    document.getElementById('nitro-val').textContent = Math.round(state.nitro);

    const vRow = document.getElementById('vehicle-hp-row');
    const fRow = document.getElementById('vehicle-fuel-row');
    const camLbl = state.camMode === 2 ? '1st Person' : state.camMode === 1 ? 'Wide Cam' : '3rd Person';
    if (state.vehicle) {
      vRow.classList.remove('hidden'); fRow.classList.remove('hidden');
      document.getElementById('veh-fill').style.width = `${Math.max(0, state.vehicle.hp)}%`;
      document.getElementById('veh-val').textContent = Math.round(state.vehicle.hp);
      document.getElementById('fuel-fill').style.width = `${Math.max(0, state.vehicle.fuel)}%`;
      document.getElementById('fuel-val').textContent = Math.round(state.vehicle.fuel);
      document.getElementById('hud-veh-ml').textContent = state.vehicle.specs.nameMl;
      document.getElementById('hud-veh-en').textContent = `${state.vehicle.specs.nameEn} • ${camLbl}`;
      document.getElementById('hud-speed').textContent = Math.round(Math.abs(state.vehicle.speed) * 3.2);
    } else {
      vRow.classList.add('hidden'); fRow.classList.add('hidden');
      document.getElementById('hud-veh-ml').textContent = 'കാൽനട';
      document.getElementById('hud-veh-en').textContent = `Arjun • ${camLbl}`;
      document.getElementById('hud-speed').textContent = Math.round(state.footSpeed * 3.2);
    }

    const bankFmt = `₹${state.bank.toLocaleString('en-IN')}`;
    const cashFmt = `₹${state.cash.toLocaleString('en-IN')}`;
    document.getElementById('hud-bank').textContent = bankFmt;
    document.getElementById('hud-cash').textContent = cashFmt;
    document.getElementById('upi-balance').textContent = `${bankFmt}.00`;
    document.getElementById('upi-cash-hand').textContent = cashFmt;
    document.getElementById('hud-challan-badge').textContent = `${state.unpaidChallans} Challan`;
    document.getElementById('hud-lut-chip').textContent = state.lutLabel;
    document.getElementById('hud-weather-chip').textContent = state.weather.toUpperCase();
    document.getElementById('hud-time').textContent = formatClock12h(state.timeOfDay);
    const modeEl = document.getElementById('hud-time-mode');
    if (modeEl) {
      if (state.syncRealTime) {
        modeEl.textContent = 'LIVE';
        modeEl.classList.remove('manual');
      } else if (state.autoTime) {
        modeEl.textContent = '24H';
        modeEl.classList.add('manual');
      } else {
        modeEl.textContent = 'SET';
        modeEl.classList.add('manual');
      }
    }
    const todEl = document.getElementById('val-tod'), rngTod = document.getElementById('rng-tod');
    if (todEl) todEl.textContent = formatClock12h(state.timeOfDay);
    if (rngTod && document.activeElement !== rngTod) rngTod.value = state.timeOfDay.toFixed(2);
    const chkLive = document.getElementById('chk-live-time');
    if (chkLive) chkLive.checked = !!state.syncRealTime;
    const chkAuto = document.getElementById('chk-auto-time');
    if (chkAuto) chkAuto.checked = !!state.autoTime;

    document.getElementById('hud-cp-count').textContent = `Checkpoints: ${state.bonusCount}/${BONUS_CHECKPOINTS.length}`;

    document.getElementById('hud-fps').textContent = `${state.fps} FPS`;
    document.getElementById('hud-instances').textContent = `${state.instances} inst`;
    document.getElementById('stat-inst-count').textContent = state.instances;
    document.getElementById('stat-draw-calls').textContent = state.drawCalls;

    document.querySelectorAll('#wanted-stars .star').forEach((s) => s.classList.toggle('active', Number(s.dataset.idx) <= state.wanted));

    const px = state.pos.x, pz = state.pos.z;
    let bestD = null, minDist = Infinity;
    DISTRICTS.forEach((d) => { const dist = Math.hypot(px - d.x, pz - d.z); if (dist < d.r && dist < minDist) { minDist = dist; bestD = d; } });
    const dist = bestD || { id: 'palakkad', ml: 'പാലക്കാട് ജില്ല', en: 'Palakkad Valley' };
    document.getElementById('hud-district-ml').textContent = dist.ml;
    document.getElementById('hud-district-en').textContent = dist.en;
    if (dist.id !== this.lastDistrictId && state.started) {
      this.lastDistrictId = dist.id;
      this.showDistrictBanner(dist.ml, dist.en);
    }

    const activeSide = state.sideMission;
    let mocTag = 'WHERE TO GO NEXT • അടുത്ത ലക്ഷ്യം';
    let mocTitle = 'Free Roam Palakkad';
    let mocDesc = 'Click any town, side mission, or checkpoint pin to set a GPS route.';
    let mocDist = '★';
    if (activeSide) {
      const wd = state.gpsRoadDistance || Math.hypot(activeSide.target.x - px, activeSide.target.z - pz);
      const dir = this.getBearingText(activeSide.target.x - px, activeSide.target.z - pz);
      document.getElementById('mission-chapter').textContent = 'SIDE MISSION • ഉപ ദൗത്യം';
      document.getElementById('mission-title-ml').textContent = activeSide.titleMl;
      document.getElementById('mission-obj').textContent = `→ Go ${dir}: ${activeSide.desc}`;
      document.getElementById('mission-dist').textContent = this.formatDist(wd);
      mocTag = 'ACTIVE SIDE MISSION • ഉപ ദൗത്യം';
      mocTitle = `${activeSide.titleMl} — ${activeSide.titleEn}`;
      mocDesc = `Head ${dir} • ${activeSide.desc}`;
      mocDist = this.formatDist(wd);
    } else if (state.chapter) {
      const wd = state.gpsRoadDistance || Math.hypot(state.chapter.targetPos.x - px, state.chapter.targetPos.z - pz);
      const dir = this.getBearingText(state.chapter.targetPos.x - px, state.chapter.targetPos.z - pz);
      document.getElementById('mission-chapter').textContent = state.chapter.chapterLabel;
      document.getElementById('mission-title-ml').textContent = state.chapter.titleMl;
      document.getElementById('mission-obj').textContent = this.lang === 'en'
        ? `→ Go ${dir}: ${state.chapter.objectiveEn}`
        : `→ ${dir}: ${state.chapter.objectiveMl} — ${state.chapter.objectiveEn}`;
      document.getElementById('mission-dist').textContent = this.formatDist(wd);
      mocTag = `${state.chapter.chapterLabel} • WHERE TO GO`;
      mocTitle = `${state.chapter.titleMl} — ${state.chapter.titleEn}`;
      mocDesc = `Follow the highlighted road • ${state.chapter.objectiveEn}`;
      mocDist = this.formatDist(wd);
    } else {
      document.getElementById('mission-chapter').textContent = 'FREE ROAM • ഫ്രീ റോം';
      document.getElementById('mission-title-ml').textContent = 'പാലക്കാട് പര്യടനം';
      document.getElementById('mission-obj').textContent = 'Explore all 24 Palakkad hubs, side missions & 12 bonus rings!';
      document.getElementById('mission-dist').textContent = '★';
    }
    const mt = document.getElementById('moc-tag'), mti = document.getElementById('moc-title'), md = document.getElementById('moc-desc'), mds = document.getElementById('moc-dist');
    if (mt) mt.textContent = mocTag;
    if (mti) mti.textContent = mocTitle;
    if (md) md.textContent = mocDesc;
    if (mds) mds.textContent = mocDist;

    const cp = document.getElementById('context-prompt');
    if (state.prompt) {
      cp.classList.remove('hidden');
      document.getElementById('context-key').textContent = state.prompt.key;
      document.getElementById('context-ml').textContent = state.prompt.ml;
      document.getElementById('context-en').textContent = state.prompt.en;
    } else cp.classList.add('hidden');

    this.drawMinimap(state, state.gpsTarget);
    if (!document.getElementById('full-map-modal').classList.contains('hidden')) {
      this.drawFullMap(state);
    }
  }

  drawRouteChevrons(ctx, ax, ay, bx, by, spacing = 36, size = 5) {
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 16) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    for (let d = spacing; d < len - 12; d += spacing) {
      const t = d / len;
      const x = ax + dx * t, y = ay + dy * t;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-size, -size * 0.7);
      ctx.lineTo(size * 0.6, 0);
      ctx.lineTo(-size, size * 0.7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  drawMinimap(state, gpsTarget) {
    const c = document.getElementById('minimap-canvas'), ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#14261c'; ctx.fillRect(0, 0, w, h);
    const vr = 320;
    const toM = (wx, wz) => [w * 0.5 + ((wx - state.pos.x) / (vr * 2)) * w, h * 0.5 + ((wz - state.pos.z) / (vr * 2)) * h];
    ctx.fillStyle = '#0e5a70';
    const [lx1, ly1] = toM(80, -790), [lx2, ly2] = toM(620, -580);
    ctx.fillRect(lx1, ly1, lx2 - lx1, ly2 - ly1);
    ctx.strokeStyle = '#1d7894'; ctx.lineWidth = 6;
    RIVERS.forEach((r) => {
      const [rx, ry] = toM(r.x, r.z);
      ctx.beginPath(); ctx.moveTo(rx - Math.sin(r.rotY) * 180, ry - Math.cos(r.rotY) * 180); ctx.lineTo(rx + Math.sin(r.rotY) * 180, ry + Math.cos(r.rotY) * 180); ctx.stroke();
    });
    // Road dark casing + crisp inner fill
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toM(s.ax, s.az), [bx, by] = toM(s.bx, s.bz);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = s.highway ? 6.5 : 4.2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = s.highway ? '#cbd5e1' : '#64748b'; ctx.lineWidth = s.highway ? 3.8 : 2.2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
    // Sultanpet roundabout ring
    const [rbx, rby] = toM(40, 0);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(rbx, rby, 4.5, 0, Math.PI * 2); ctx.stroke();
    INTERACTABLES.forEach((it) => {
      const [ix, iy] = toM(it.x, it.z);
      if (ix >= 4 && ix <= w - 4 && iy >= 4 && iy <= h - 4) {
        ctx.fillStyle = getPoiColor(it);
        ctx.beginPath(); ctx.arc(ix, iy, 3.0, 0, Math.PI * 2); ctx.fill();
      }
    });
    BONUS_CHECKPOINTS.forEach((cp, idx) => {
      if (state.bonusCollected?.has(cp.id)) return;
      const [cx, cy] = toM(cp.x, cp.z);
      if (cx >= 0 && cx <= w && cy >= 0 && cy <= h) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#2dd4bf'; ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    });
    if (gpsTarget) {
      const [tx, ty] = toM(gpsTarget.x, gpsTarget.z);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
      const route = state.gpsRoadRoute || [];
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.5);
      route.forEach((point) => { const [rx, ry] = toM(point.x, point.z); ctx.lineTo(rx, ry); });
      ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore();
      const first = route[0] || gpsTarget;
      const [fx, fy] = toM(first.x, first.z);
      this.drawRouteChevrons(ctx, w * 0.5, h * 0.5, Math.max(8, Math.min(w - 8, fx)), Math.max(8, Math.min(h - 8, fy)), 28, 3.5);
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(Math.max(8, Math.min(w - 8, tx)), Math.max(8, Math.min(h - 8, ty)), 4.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  drawFullMap(state) {
    const c = document.getElementById('fullmap-canvas'), ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const toF = (wx, wz) => [((wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * w, ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * h];

    // 1. Detailed Palakkad Terrain Base & Elevation Bands
    ctx.fillStyle = '#142a1d'; ctx.fillRect(0, 0, w, h);

    // Subtle coordinate grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)'; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    // Paddy Plains around Kollengode & Chittur (SE)
    const [ppX, ppY] = toF(430, 620);
    const pg = ctx.createRadialGradient(ppX, ppY, 16, ppX, ppY, 175);
    pg.addColorStop(0, 'rgba(74, 150, 68, 0.28)'); pg.addColorStop(1, 'rgba(74, 150, 68, 0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(ppX, ppY, 175, 0, Math.PI * 2); ctx.fill();

    // Western Ghats Mountain Foothill Contour Shading (North, East-North, Far West)
    ctx.fillStyle = 'rgba(30, 48, 38, 0.85)';
    [[140, 65, 210, 62], [650, 75, 165, 58], [60, 490, 90, 150]].forEach(([cx, cy, rx, ry]) => {
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.font = '700 10px "Outfit", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WESTERN GHATS HILLS', 165, 42);
    ctx.fillText('PALAKKAD GAP PASS →', 690, 292);
    ctx.fillStyle = 'rgba(134, 239, 172, 0.36)';
    ctx.fillText('KOLLENGODE PADDY PLAINS', ppX, ppY + 115);

    // Urban Built-Up Town Grid Blocks (Sultanpet, Chandranagar, Kalmandapam)
    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    [
      [40, 0, 175, 145],
      [295, -24, 95, 70],
      [465, -72, 110, 82],
      [695, -108, 140, 90]
    ].forEach(([bx, bz, bw, bd]) => {
      const [x1, y1] = toF(bx - bw * 0.5, bz - bd * 0.5);
      const [x2, y2] = toF(bx + bw * 0.5, bz + bd * 0.5);
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    });

    // 2. Malampuzha Reservoir & Concrete Dam Wall + Rivers
    ctx.fillStyle = '#0e647d';
    const [mx1, my1] = toF(80, -790), [mx2, my2] = toF(620, -580);
    ctx.fillRect(mx1, my1, mx2 - mx1, my2 - my1);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(mx1, my2); ctx.lineTo(mx2, my2); ctx.stroke();
    ctx.fillStyle = '#bae6fd'; ctx.font = '700 9.5px "Outfit", sans-serif';
    ctx.fillText('MALAMPUZHA RESERVOIR', (mx1 + mx2) * 0.5, (my1 + my2) * 0.5 + 3);

    ctx.strokeStyle = '#1b82a1'; ctx.lineWidth = 9;
    RIVERS.forEach((r) => {
      const [rx, ry] = toF(r.x, r.z);
      const half = (r.len || 500) * 0.5 * (w / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX));
      ctx.beginPath(); ctx.moveTo(rx - Math.sin(r.rotY) * half, ry - Math.cos(r.rotY) * half); ctx.lineTo(rx + Math.sin(r.rotY) * half, ry + Math.cos(r.rotY) * half); ctx.stroke();
      ctx.fillStyle = '#7dd3fc'; ctx.font = '600 9px "Outfit", sans-serif';
      ctx.fillText(r.name === 'ഭാരതപ്പുഴ' ? 'Bharathapuzha River' : 'Kalpathy River', rx, ry - 8);
    });

    // 3. Olavakkode Railway Line (dashed black/white sleepers)
    const [rl1x, rl1y] = toF(-470, -355), [rl2x, rl2y] = toF(-110, -355);
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(rl1x, rl1y); ctx.lineTo(rl2x, rl2y); ctx.stroke();
    ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(rl1x, rl1y); ctx.lineTo(rl2x, rl2y); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.fillText('RAILWAY', (rl1x + rl2x) * 0.5, rl1y - 5);

    // 4. Multi-Lane Highway Network (dark casing + white/slate fill + NH lane dashes)
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toF(s.ax, s.az), [bx, by] = toF(s.bx, s.bz);
      ctx.strokeStyle = '#0b121c'; ctx.lineWidth = s.highway ? 8.5 : 5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = s.highway ? '#cbd5e1' : '#64748b'; ctx.lineWidth = s.highway ? 5.2 : 2.8;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (s.highway) {
        ctx.save(); ctx.setLineDash([6, 5]); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
      }
    });
    // Highway Shield Pills
    [
      [560, -88, 'NH-544'],
      [-230, 310, 'NH-544'],
      [-495, -458, 'NH-966'],
      [150, 88, 'BYPASS'],
      [215, -370, 'DAM RD']
    ].forEach(([hx, hz, tag]) => {
      const [sx, sy] = toF(hx, hz);
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.2;
      ctx.fillRect(sx - 20, sy - 7, 40, 14); ctx.strokeRect(sx - 20, sy - 7, 40, 14);
      ctx.fillStyle = '#fef08a'; ctx.font = '800 7.5px "JetBrains Mono", monospace';
      ctx.fillText(tag, sx, sy + 2.5);
    });

    // Central Sultanpet roundabout
    const [rbx, rby] = toF(40, 0);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rbx, rby, 6, 0, Math.PI * 2); ctx.stroke();

    // 5. Color-coded Interactables (Police, Hospital, Fuel, Garage, Safehouse, ATM, Mall)
    INTERACTABLES.forEach((it) => {
      const [ix, iy] = toF(it.x, it.z);
      ctx.fillStyle = getPoiColor(it);
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ix, iy, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // 6. All 12 Labeled Bonus Checkpoint Diamonds (CP 1..12 with ✓ when collected)
    BONUS_CHECKPOINTS.forEach((cp, idx) => {
      const done = state.bonusCollected?.has(cp.id);
      const [cx, cy] = toF(cp.x, cp.z);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = done ? '#10b981' : '#2dd4bf';
      ctx.strokeStyle = '#082f49'; ctx.lineWidth = 1.4;
      ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();
      ctx.fillStyle = '#042f2e'; ctx.font = '800 7.5px "JetBrains Mono", monospace';
      ctx.fillText(done ? '✓' : String(idx + 1), cx, cy + 2.6);
    });

    // 7. Side Mission Badges (S1, S2, S3)
    SIDE_MISSIONS.forEach((sm, idx) => {
      const [sx, sy] = toF(sm.target.x, sm.target.z);
      ctx.fillStyle = '#a855f7'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(sx, sy - 11, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 7px "JetBrains Mono", monospace';
      ctx.fillText(`S${idx + 1}`, sx, sy - 8.5);
    });

    // 8. Town Labels
    DISTRICTS.forEach((d) => {
      const [dx, dy] = toF(d.x, d.z);
      ctx.fillStyle = 'rgba(10, 14, 22, 0.78)';
      ctx.font = '700 9px "Outfit", sans-serif';
      ctx.fillText(d.en, dx + 1, dy - 10);
      ctx.fillStyle = '#fef3c7';
      ctx.fillText(d.en, dx, dy - 11);
    });

    // 9. GPS Route Line w/ Directional Arrows + Pulsing "NEXT →" Target Callout!
    const [px, py] = toF(state.pos.x, state.pos.z);
    if (state.gpsTarget) {
      const [tx, ty] = toF(state.gpsTarget.x, state.gpsTarget.z);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      const route = state.gpsRoadRoute || [];
      ctx.beginPath(); ctx.moveTo(px, py);
      route.forEach((point) => { const [rx, ry] = toF(point.x, point.z); ctx.lineTo(rx, ry); });
      ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      const first = route[0] || state.gpsTarget;
      const [fx, fy] = toF(first.x, first.z);
      this.drawRouteChevrons(ctx, px, py, fx, fy, 38, 5);
      // Outer target halo
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tx, ty, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(tx, ty, 6.5, 0, Math.PI * 2); ctx.fill();
      // Callout pill saying WHERE TO GO
      const lbl = state.sideMission ? `GO: ${state.sideMission.titleEn}` : (state.gpsTarget.label || state.chapter?.titleEn || 'GPS PIN');
      ctx.font = '800 9.5px "Outfit", sans-serif';
      const tw = ctx.measureText(lbl).width + 14;
      const lx = Math.max(tw * 0.5 + 4, Math.min(w - tw * 0.5 - 4, tx));
      const ly = Math.max(22, ty - 22);
      ctx.fillStyle = 'rgba(10, 14, 22, 0.92)'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5;
      ctx.fillRect(lx - tw * 0.5, ly - 9, tw, 18); ctx.strokeRect(lx - tw * 0.5, ly - 9, tw, 18);
      ctx.fillStyle = '#fef08a'; ctx.fillText(lbl, lx, ly + 3.2);
    }

    // 10. Player Position Arrow
    ctx.textAlign = 'left';
    ctx.save(); ctx.translate(px, py); ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
