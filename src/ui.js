import { DISTRICTS, UPI_CONTACTS, BONUS_CHECKPOINTS, SIDE_MISSIONS, WORLD_BOUNDS } from './story.js';
import { drawUPIQRCode } from './textures.js';
import { HIGHWAY_SEGMENTS, RIVERS } from './district.js';
import { formatClock12h } from './cycle.js';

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

    // 24h Time Slider & Presets
    const rngTod = $('rng-tod');
    if (rngTod) rngTod.addEventListener('input', (e) => this.cb.onGfxChange({ timeOfDay: parseFloat(e.target.value) }));
    const chkAuto = $('chk-auto-time');
    if (chkAuto) chkAuto.addEventListener('change', (e) => this.cb.onGfxChange({ autoTime: e.target.checked }));

    document.querySelectorAll('.lut-btn[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lut-btn[data-time]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const h = parseFloat(btn.dataset.time);
        if (rngTod) rngTod.value = h;
        this.cb.onGfxChange({ timeOfDay: h });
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
    if (show && this.lastState) this.drawFullMap(this.lastState);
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

  renderSideMissions() {
    const wrap = document.getElementById('map-side-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    SIDE_MISSIONS.forEach((sm) => {
      const btn = document.createElement('button');
      btn.className = 'town-item';
      btn.innerHTML = `<span><span class="ti-ml">${sm.titleMl}</span><span class="ti-en">${sm.titleEn}</span></span><span class="ti-go">+₹${sm.reward}</span>`;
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
    const todEl = document.getElementById('val-tod'), rngTod = document.getElementById('rng-tod');
    if (todEl) todEl.textContent = formatClock12h(state.timeOfDay);
    if (rngTod && document.activeElement !== rngTod) rngTod.value = state.timeOfDay.toFixed(2);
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
    if (activeSide) {
      document.getElementById('mission-chapter').textContent = 'SIDE MISSION • ഉപ ദൗത്യം';
      document.getElementById('mission-title-ml').textContent = activeSide.titleMl;
      document.getElementById('mission-obj').textContent = activeSide.desc;
      document.getElementById('mission-dist').textContent = `${Math.round(Math.hypot(activeSide.target.x - px, activeSide.target.z - pz) * 10)}m`;
    } else if (state.chapter) {
      document.getElementById('mission-chapter').textContent = state.chapter.chapterLabel;
      document.getElementById('mission-title-ml').textContent = state.chapter.titleMl;
      document.getElementById('mission-obj').textContent = this.lang === 'en' ? state.chapter.objectiveEn : `${state.chapter.objectiveMl} — ${state.chapter.objectiveEn}`;
      document.getElementById('mission-dist').textContent = `${Math.round(Math.hypot(state.chapter.targetPos.x - px, state.chapter.targetPos.z - pz) * 10)}m`;
    } else {
      document.getElementById('mission-chapter').textContent = 'FREE ROAM • ഫ്രീ റോം';
      document.getElementById('mission-title-ml').textContent = 'പാലക്കാട് പര്യടനം';
      document.getElementById('mission-obj').textContent = 'Explore all 19 Palakkad hubs, side missions & bonus rings!';
      document.getElementById('mission-dist').textContent = '★';
    }

    const cp = document.getElementById('context-prompt');
    if (state.prompt) {
      cp.classList.remove('hidden');
      document.getElementById('context-key').textContent = state.prompt.key;
      document.getElementById('context-ml').textContent = state.prompt.ml;
      document.getElementById('context-en').textContent = state.prompt.en;
    } else cp.classList.add('hidden');

    this.drawMinimap(state, state.gpsTarget);
    if (!document.getElementById('full-map-modal').classList.contains('hidden')) this.drawFullMap(state);
  }

  drawMinimap(state, gpsTarget) {
    const c = document.getElementById('minimap-canvas'), ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#14261c'; ctx.fillRect(0, 0, w, h);
    const vr = 230;
    const toM = (wx, wz) => [w * 0.5 + ((wx - state.pos.x) / (vr * 2)) * w, h * 0.5 + ((wz - state.pos.z) / (vr * 2)) * h];
    ctx.fillStyle = '#0e5a70';
    const [lx1, ly1] = toM(-40, -420), [lx2, ly2] = toM(360, -315);
    ctx.fillRect(lx1, ly1, lx2 - lx1, ly2 - ly1);
    ctx.strokeStyle = '#1d7894'; ctx.lineWidth = 6;
    RIVERS.forEach((r) => {
      const [rx, ry] = toM(r.x, r.z);
      ctx.beginPath(); ctx.moveTo(rx - Math.sin(r.rotY) * 180, ry - Math.cos(r.rotY) * 180); ctx.lineTo(rx + Math.sin(r.rotY) * 180, ry + Math.cos(r.rotY) * 180); ctx.stroke();
    });
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toM(s.ax, s.az), [bx, by] = toM(s.bx, s.bz);
      ctx.strokeStyle = s.highway ? '#94a3b8' : '#526072'; ctx.lineWidth = s.highway ? 4 : 2.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
    if (gpsTarget) {
      const [tx, ty] = toM(gpsTarget.x, gpsTarget.z);
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.5); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(Math.max(8, Math.min(w - 8, tx)), Math.max(8, Math.min(h - 8, ty)), 4.5, 0, Math.PI * 2); ctx.fill();
    }
    BONUS_CHECKPOINTS.forEach((cp) => {
      if (state.bonusCollected?.has(cp.id)) return;
      const [cx, cy] = toM(cp.x, cp.z);
      if (cx >= 0 && cx <= w && cy >= 0 && cy <= h) { ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill(); }
    });
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  drawFullMap(state) {
    const c = document.getElementById('fullmap-canvas'), ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#12261a'; ctx.fillRect(0, 0, w, h);
    const toF = (wx, wz) => [((wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * w, ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * h];
    ctx.fillStyle = '#0e647d';
    const [mx1, my1] = toF(-10, -405), [mx2, my2] = toF(370, -318);
    ctx.fillRect(mx1, my1, mx2 - mx1, my2 - my1);
    ctx.strokeStyle = '#1b82a1'; ctx.lineWidth = 12;
    RIVERS.forEach((r) => {
      const [rx, ry] = toF(r.x, r.z);
      ctx.beginPath(); ctx.moveTo(rx - Math.sin(r.rotY) * 160, ry - Math.cos(r.rotY) * 160); ctx.lineTo(rx + Math.sin(r.rotY) * 160, ry + Math.cos(r.rotY) * 160); ctx.stroke();
    });
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toF(s.ax, s.az), [bx, by] = toF(s.bx, s.bz);
      ctx.strokeStyle = s.highway ? '#cbd5e1' : '#64748b'; ctx.lineWidth = s.highway ? 6 : 3.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });
    BONUS_CHECKPOINTS.forEach((cp) => {
      if (state.bonusCollected?.has(cp.id)) return;
      const [cx, cy] = toF(cp.x, cp.z);
      ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.fill();
    });
    DISTRICTS.forEach((d) => {
      const [dx, dy] = toF(d.x, d.z);
      ctx.fillStyle = '#fef3c7'; ctx.font = '700 10px "Outfit", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(d.en, dx, dy - 7);
    });
    ctx.textAlign = 'left';
    const [px, py] = toF(state.pos.x, state.pos.z);
    if (state.gpsTarget) {
      const [tx, ty] = toF(state.gpsTarget.x, state.gpsTarget.z);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save(); ctx.translate(px, py); ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
