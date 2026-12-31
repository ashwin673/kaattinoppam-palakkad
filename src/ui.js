import { DISTRICTS, UPI_CONTACTS, BONUS_CHECKPOINTS, WORLD_BOUNDS } from './story.js';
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
    this.lastState = null;

    this.bindEvents();
    this.renderContacts();
    this.renderLedger();
    this.renderMapTownList();
    this.selectUPIContact(this.selectedVpa);
  }

  bindEvents() {
    const $ = (id) => document.getElementById(id);

    $('btn-play').addEventListener('click', () => this.cb.onStart());
    $('btn-story-preview').addEventListener('click', () => $('story-preview-box').classList.toggle('hidden'));
    $('btn-lang-title').addEventListener('click', () => this.toggleLang());
    $('btn-toggle-lang').addEventListener('click', () => this.toggleLang());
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
    $('btn-dlg-next').addEventListener('click', () => this.cb.onDialogueNext());
    $('btn-free-roam').addEventListener('click', () => $('ending-modal').classList.add('hidden'));
    $('btn-restart').addEventListener('click', () => window.location.reload());

    // Click anywhere on Full District Map to place a Custom GPS Pin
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
        ['pay', 'contacts', 'passbook'].forEach((t) => {
          $(`upi-tab-${t}`).classList.toggle('hidden', t !== btn.dataset.tab);
        });
      });
    });

    document.querySelectorAll('.vpa-chip').forEach((chip) => {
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

    // 24-Hour Time-of-Day Scrubber & Auto-Cycle Toggle
    const rngTod = $('rng-tod');
    if (rngTod) {
      rngTod.addEventListener('input', (e) => {
        const h = parseFloat(e.target.value);
        this.cb.onGfxChange({ timeOfDay: h, monsoon: false });
      });
    }
    const chkAuto = $('chk-auto-time');
    if (chkAuto) {
      chkAuto.addEventListener('change', (e) => this.cb.onGfxChange({ autoTime: e.target.checked }));
    }

    // Quick Time / Monsoon Preset Buttons
    document.querySelectorAll('.lut-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lut-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (btn.dataset.time !== undefined) {
          const h = parseFloat(btn.dataset.time);
          if (rngTod) rngTod.value = h;
          this.cb.onGfxChange({ timeOfDay: h, monsoon: false });
        } else if (btn.dataset.lut === 'monsoon') {
          this.cb.onGfxChange({ monsoon: true });
        }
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
    bindChk('chk-instancing', 'instancing');
    bindChk('chk-rain', 'rain');

    const bindRng = (id, valId, key) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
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
    document.querySelectorAll('.ml-sm, .mission-title-ml, .sb-ml, .dlg-ml, .dt-ml').forEach((el) => {
      el.style.display = this.lang === 'en' ? 'none' : '';
    });
  }

  toggleMap(forceState) {
    const el = document.getElementById('full-map-modal');
    const show = forceState !== undefined ? forceState : el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show) {
      document.getElementById('upi-phone').classList.add('hidden');
      document.getElementById('gfx-panel').classList.add('hidden');
      if (this.lastState) this.drawFullMap(this.lastState);
    }
    return show;
  }

  toggleUPI(forceState) {
    const el = document.getElementById('upi-phone');
    const show = forceState !== undefined ? forceState : el.classList.contains('hidden');
    el.classList.toggle('hidden', !show);
    if (show) {
      document.getElementById('gfx-panel').classList.add('hidden');
      document.getElementById('full-map-modal').classList.add('hidden');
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
    if (show) {
      document.getElementById('upi-phone').classList.add('hidden');
      document.getElementById('full-map-modal').classList.add('hidden');
    }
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
    document.querySelectorAll('.ptab').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'pay'));
    ['pay', 'contacts', 'passbook'].forEach((t) => {
      document.getElementById(`upi-tab-${t}`).classList.toggle('hidden', t !== 'pay');
    });
  }

  updatePinDisplay() {
    document.getElementById('upi-pin-dots').textContent = [0, 1, 2, 3].map((i) => (i < this.pinInput.length ? '●' : '•')).join(' ');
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
        <div><div class="c-title">${c.nameMl} • ${c.nameEn}</div><div class="c-sub mono-num">${c.vpa}</div></div>
        <div class="mono-num" style="color:#5eead4;font-weight:700;font-size:12px">₹${c.defaultAmount}</div>`;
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
        <div><div class="c-title">${tx.title}</div><div class="c-sub mono-num">${tx.vpa} • ${tx.utr}</div></div>
        <div class="${tx.dir === 'credit' ? 'amt-credit' : 'amt-debit'} mono-num">${tx.dir === 'credit' ? '+' : '-'}₹${tx.amt}</div>`;
      wrap.appendChild(div);
    });
  }

  renderMapTownList() {
    const wrap = document.getElementById('map-town-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    DISTRICTS.forEach((d) => {
      const btn = document.createElement('button');
      btn.className = 'town-item';
      btn.innerHTML = `
        <span><span class="ti-ml">${d.ml}</span><span class="ti-en">${d.en}</span></span>
        <span class="ti-go">GO →</span>`;
      btn.addEventListener('click', () => {
        this.cb.onFastTravel(d);
        this.toggleMap(false);
      });
      wrap.appendChild(btn);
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
    document.getElementById('hud-time').textContent = formatClock12h(state.timeOfDay);
    const todEl = document.getElementById('val-tod');
    const rngTod = document.getElementById('rng-tod');
    if (todEl) todEl.textContent = formatClock12h(state.timeOfDay);
    if (rngTod && document.activeElement !== rngTod) rngTod.value = state.timeOfDay.toFixed(2);
    const cpEl = document.getElementById('hud-cp-count');
    if (cpEl) cpEl.textContent = `Checkpoints: ${state.bonusCount}/${BONUS_CHECKPOINTS.length}`;

    document.getElementById('hud-fps').textContent = `${state.fps} FPS`;
    document.getElementById('hud-instances').textContent = `${state.instances} inst`;
    document.getElementById('stat-inst-count').textContent = state.instances;
    document.getElementById('stat-draw-calls').textContent = state.drawCalls;

    document.querySelectorAll('#wanted-stars .star').forEach((s) => {
      s.classList.toggle('active', Number(s.dataset.idx) <= state.wanted);
    });

    // Nearest district detection
    const px = state.pos.x, pz = state.pos.z;
    let bestD = null, minDist = Infinity;
    DISTRICTS.forEach((d) => {
      const dist = Math.hypot(px - d.x, pz - d.z);
      if (dist < d.r && dist < minDist) { minDist = dist; bestD = d; }
    });
    const dist = bestD || { id: 'palakkad', ml: 'പാലക്കാട് ജില്ല', en: 'Palakkad Valley' };
    document.getElementById('hud-district-ml').textContent = dist.ml;
    document.getElementById('hud-district-en').textContent = dist.en;
    if (dist.id !== this.lastDistrictId && state.started) {
      this.lastDistrictId = dist.id;
      this.showDistrictBanner(dist.ml, dist.en);
    }

    // Active Objective Banner
    const gpsTarget = this.customPin || (state.chapter ? state.chapter.targetPos : null);
    if (state.chapter) {
      document.getElementById('mission-chapter').textContent = state.chapter.chapterLabel;
      document.getElementById('mission-title-ml').textContent = state.chapter.titleMl;
      document.getElementById('mission-obj').textContent =
        this.lang === 'en' ? state.chapter.objectiveEn : `${state.chapter.objectiveMl} — ${state.chapter.objectiveEn}`;
      const dx = state.chapter.targetPos.x - px, dz = state.chapter.targetPos.z - pz;
      document.getElementById('mission-dist').textContent = `${Math.round(Math.hypot(dx, dz) * 10)}m`;
    } else {
      document.getElementById('mission-chapter').textContent = 'FREE ROAM • ഫ്രീ റോം';
      document.getElementById('mission-title-ml').textContent = 'പാലക്കാട് പര്യടനം';
      document.getElementById('mission-obj').textContent = 'Explore all 13 Palakkad towns & collect glowing teal checkpoint rings!';
      document.getElementById('mission-dist').textContent = '★';
    }

    const cp = document.getElementById('context-prompt');
    if (state.prompt) {
      cp.classList.remove('hidden');
      document.getElementById('context-key').textContent = state.prompt.key;
      document.getElementById('context-ml').textContent = state.prompt.ml;
      document.getElementById('context-en').textContent = state.prompt.en;
    } else {
      cp.classList.add('hidden');
    }

    this.drawMinimap(state, gpsTarget);
    if (!document.getElementById('full-map-modal').classList.contains('hidden')) {
      this.drawFullMap(state);
    }
  }

  // Crisp Zoomed-In GPS Minimap following player around the full Palakkad District!
  drawMinimap(state, gpsTarget) {
    const c = document.getElementById('minimap-canvas');
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#14261c';
    ctx.fillRect(0, 0, w, h);

    const viewRange = 230;
    const toM = (wx, wz) => [
      w * 0.5 + ((wx - state.pos.x) / (viewRange * 2)) * w,
      h * 0.5 + ((wz - state.pos.z) / (viewRange * 2)) * h
    ];

    // Malampuzha Reservoir
    ctx.fillStyle = '#0e5a70';
    const [lx1, ly1] = toM(-40, -420);
    const [lx2, ly2] = toM(360, -315);
    ctx.fillRect(lx1, ly1, lx2 - lx1, ly2 - ly1);

    // Rivers
    ctx.strokeStyle = '#1d7894';
    ctx.lineWidth = 6;
    RIVERS.forEach((r) => {
      const [rx, ry] = toM(r.x, r.z);
      ctx.beginPath();
      ctx.moveTo(rx - Math.sin(r.rotY) * 180, ry - Math.cos(r.rotY) * 180);
      ctx.lineTo(rx + Math.sin(r.rotY) * 180, ry + Math.cos(r.rotY) * 180);
      ctx.stroke();
    });

    // Highway network
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toM(s.ax, s.az), [bx, by] = toM(s.bx, s.bz);
      ctx.strokeStyle = s.highway ? '#94a3b8' : '#526072';
      ctx.lineWidth = s.highway ? 4 : 2.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    });

    // GPS Route Line to active story checkpoint or custom pin
    if (gpsTarget) {
      const [tx, ty] = toM(gpsTarget.x, gpsTarget.z);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = this.customPin ? '#f43f5e' : '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.5); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
      const clampedX = Math.max(8, Math.min(w - 8, tx));
      const clampedY = Math.max(8, Math.min(h - 8, ty));
      ctx.fillStyle = this.customPin ? '#f43f5e' : '#fbbf24';
      ctx.beginPath(); ctx.arc(clampedX, clampedY, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // Bonus checkpoints
    BONUS_CHECKPOINTS.forEach((cp) => {
      if (state.bonusCollected && state.bonusCollected.has(cp.id)) return;
      const [cx, cy] = toM(cp.x, cp.z);
      if (cx >= 0 && cx <= w && cy >= 0 && cy <= h) {
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Player chevron at center
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Full Google-Maps-Style Interactive Palakkad District Map
  drawFullMap(state) {
    const c = document.getElementById('fullmap-canvas');
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    ctx.fillStyle = '#12261a';
    ctx.fillRect(0, 0, w, h);

    const toF = (wx, wz) => [
      ((wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * w,
      ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * h
    ];

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    // Malampuzha Reservoir & Rivers
    ctx.fillStyle = '#0e647d';
    const [mx1, my1] = toF(-10, -405);
    const [mx2, my2] = toF(370, -318);
    ctx.fillRect(mx1, my1, mx2 - mx1, my2 - my1);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 11px "Outfit", sans-serif';
    ctx.fillText('MALAMPUZHA RESERVOIR', mx1 + 30, my1 + 30);

    ctx.strokeStyle = '#1b82a1';
    ctx.lineWidth = 12;
    RIVERS.forEach((r) => {
      const [rx, ry] = toF(r.x, r.z);
      ctx.beginPath();
      ctx.moveTo(rx - Math.sin(r.rotY) * 160, ry - Math.cos(r.rotY) * 160);
      ctx.lineTo(rx + Math.sin(r.rotY) * 160, ry + Math.cos(r.rotY) * 160);
      ctx.stroke();
    });

    // Highway network
    HIGHWAY_SEGMENTS.forEach((s) => {
      const [ax, ay] = toF(s.ax, s.az), [bx, by] = toF(s.bx, s.bz);
      ctx.strokeStyle = s.highway ? '#cbd5e1' : '#64748b';
      ctx.lineWidth = s.highway ? 6 : 3.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (s.highway) {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Bonus checkpoints
    BONUS_CHECKPOINTS.forEach((cp) => {
      if (state.bonusCollected && state.bonusCollected.has(cp.id)) return;
      const [cx, cy] = toF(cp.x, cp.z);
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#042f2e'; ctx.lineWidth = 1.5; ctx.stroke();
    });

    // Town / District Labels
    DISTRICTS.forEach((d) => {
      const [dx, dy] = toF(d.x, d.z);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath(); ctx.arc(dx, dy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '700 11px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.en, dx, dy - 8);
    });
    ctx.textAlign = 'left';

    // Story Waypoint
    if (state.chapter) {
      const [sx, sy] = toF(state.chapter.targetPos.x, state.chapter.targetPos.z);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Custom GPS Pin & Route Line
    const [px, py] = toF(state.pos.x, state.pos.z);
    const activeT = this.customPin || (state.chapter ? state.chapter.targetPos : null);
    if (activeT) {
      const [tx, ty] = toF(activeT.x, activeT.z);
      ctx.strokeStyle = this.customPin ? '#f43f5e' : '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      if (this.customPin) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Player Marker
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-state.heading + Math.PI);
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(7, 7); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
