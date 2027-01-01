import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

import { createPBRLibrary, createSkyEnvironment } from './textures.js';
import { createSkyDomeMaterial, ColorGradingShader } from './shaders.js';
import { buildPalakkadWorld } from './world.js';
import { buildExtendedPalakkadDistrict } from './district.js';
import { createPlayerMesh, spawnWorldEntities } from './entities.js';
import { STORY_CHAPTERS, UPI_CONTACTS, INTERACTABLES, WORLD_BOUNDS, DISTRICTS } from './story.js';
import { sampleDayNight, formatClock12h } from './cycle.js';
import { CrashVFX } from './vfx.js';
import { WeatherSystem } from './weather.js';
import { TrafficEnforcement } from './police.js';
import { getDefaultSave, loadGameSave, writeGameSave, clearGameSave } from './save.js';
import { PalakkadAudio } from './audio.js';
import { PalakkadUI } from './ui.js';
import { IntroCutscene } from './cutscene.js';
import { getNpcDialogue } from './npcs.js';
import { chooseAutoQualityTier } from './graphics_quality.js';
import {
  RoadGraph,
  resolvePointCollisions,
  moveWithCollisions,
  findPedestrianAhead,
  segmentIntersectsVehicleObstacle
} from './navigation.js';

// =============================================================================
// 1. RENDERER, SCENE, POST-PROCESSING PIPELINE & ADAPTIVE QUALITY
// =============================================================================
const canvas = document.getElementById('game-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  console.error('WebGL initialization failed:', err);
  const banner = document.createElement('div');
  banner.style.cssText = 'position:fixed;inset:0;background:#0b0e14;color:#fef3c7;display:grid;place-items:center;z-index:999;font-family:sans-serif;padding:24px;text-align:center;';
  banner.textContent = 'WebGL could not initialize on this browser/device. Enable hardware acceleration or try a modern desktop browser.';
  document.body.appendChild(banner);
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
// PCFSoftShadowMap was removed in current Three.js; PCFShadowMap is the
// supported filtered shadow mode and avoids a startup warning on the live build.
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;

let contextLost = false;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
  console.warn('WebGL context lost — pausing render loop until restored.');
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  console.info('WebGL context restored.');
});
window.addEventListener('error', (ev) => {
  console.error('Runtime error:', ev.message, ev.filename, ev.lineno);
});

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#b2cee4', 0.0009);

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 2200);
const skyMat = createSkyDomeMaterial();
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1750, 32, 20), skyMat));

let currentEnv = createSkyEnvironment(renderer, 'day');
scene.environment = currentEnv.texture;

const hemiLight = new THREE.HemisphereLight('#c7ddf5', '#4b5a3c', 1.18);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff8ea', 2.45);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 280;
sunLight.shadow.radius = 2.2;
sunLight.shadow.normalBias = 0.018;
sunLight.shadow.bias = -0.00018;
// Keep the player-following shadow frustum focused on the playable streets.
// The old 190m-wide map spread texels too thinly and made contact shadows look
// harsh and detached from the detailed PBR architecture.
const sBound = 76;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);
scene.add(sunLight.target);

const playerFill = new THREE.PointLight('#fff4de', 0.5, 12, 1.6);
scene.add(playerFill);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.14, 0.25, 0.96);
composer.addPass(bloomPass);
const gradingPass = new ShaderPass(ColorGradingShader);
composer.addPass(gradingPass);

// =============================================================================
// 2. WORLD, ENTITIES, WEATHER, POLICE ENFORCEMENT & VFX
// =============================================================================
const pbr = createPBRLibrary();
const world = buildPalakkadWorld(scene, pbr);
const district = buildExtendedPalakkadDistrict(scene, pbr);
const collisionWorld = {
  boxes: [...(world.colliders || []), ...(district.colliders || [])],
  vehicleOnlyBoxes: [...(world.vehicleOnlyColliders || []), ...(district.vehicleOnlyColliders || [])],
  circles: [...(world.circleColliders || []), ...(district.circleColliders || [])],
  bounds: WORLD_BOUNDS
};
const roadGraph = new RoadGraph(collisionWorld);
let gpsRoadRoute = [];
let gpsRouteTarget = null;
let gpsRouteRefreshAt = 0;
let gpsRoadDistance = 0;
const { vehicles, policeUnits, npcs } = spawnWorldEntities(scene);
const vfx = new CrashVFX(scene);
const weather = new WeatherSystem(scene);
const police = new TrafficEnforcement();
const audio = new PalakkadAudio();
const cutscene = new IntroCutscene(audio);

const playerMesh = createPlayerMesh();
playerMesh.position.set(45.6, 0.08, 18);
playerMesh.rotation.y = Math.PI;
scene.add(playerMesh);

// =============================================================================
// 3. STATE & PERSISTENT SAVE
// =============================================================================
// Live local device clock (e.g. IST in India) so the 24h world matches the real time of day automatically!
function getSystemHour() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

const existingSave = loadGameSave();
const gfx = {
  // A playable day/night cycle advances continuously during gameplay. The
  // system clock remains available as an opt-in setting in the FX panel.
  syncRealTime: false,
  autoTime: true,
  weather: 'clear',
  quality: 'auto',
  bloom: true,
  volumetrics: true,
  reflections: true,
  grading: true,
  instancing: true,
  rain: true
};

const state = {
  started: false,
  paused: false,
  timeOfDay: 9.5, // Start in bright morning; the accelerated cycle advances in play.
  hp: 100,
  nitro: 100,
  cash: 650,
  bank: 1250,
  wanted: 0,
  txCount: 0,
  outfit: 'casual',
  choices: {},
  vehicle: null,
  heading: Math.PI,
  footSpeed: 0,
  camMode: 0, // 0 = TP Chase, 1 = Wide TP, 2 = First-Person Cockpit!
  camShake: 0,
  indicatorMode: 0, // 0 = auto on steer, -1 = left toggle (Z), 1 = right toggle (X)
  chapterIdx: 0,
  activeSideMission: null,
  dialogueQueue: [],
  activeDialogue: null,
  fps: 60,
  lastEnvPeriod: 'day',
  currentDayLabel: 'രാവിലെ',
  smokeTimer: 0,
  skidTimer: 0,
  crashCooldown: 0,
  gearStep: 0
};
let autoQualityTimer = 0;
let appliedAutoTier = 'high';

function applyOutfit(name) {
  state.outfit = name;
  const color = name === 'kasavu' ? 0xfaf3df : name === 'night' ? 0x1e293b : 0x0f766e;
  if (playerMesh.userData.shirtMat) {
    playerMesh.userData.shirtMat.color.setHex(color);
  }
}

function applyQuality(q) {
  gfx.quality = q;
  const dpr = window.devicePixelRatio || 1;
  // Auto quality adapts the expensive GPU passes as well as render resolution.
  // Previously it only lowered pixel ratio, leaving a 2K shadow map and bloom
  // active on devices already below 22 FPS.
  const tier = q === 'auto'
    ? (state.fps < 22 ? 'low' : state.fps < 34 ? 'med' : 'high')
    : q;
  if (q === 'auto') appliedAutoTier = tier;
  const pr = tier === 'ultra' ? Math.min(dpr, 2.0)
    : tier === 'high' ? Math.min(dpr, q === 'high' ? 1.75 : 1.5)
    : tier === 'med' ? Math.min(dpr, 1.2)
    : 0.82;
  renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = tier !== 'low';
  const shadowSize = tier === 'ultra' ? 4096 : tier === 'high' ? (q === 'high' ? 3072 : 2048) : tier === 'med' ? 1536 : 1024;
  if (sunLight.shadow.mapSize.width !== shadowSize) {
    sunLight.shadow.map?.dispose();
    sunLight.shadow.map = null;
    sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunLight.shadow.camera.updateProjectionMatrix();
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
  bloomPass.enabled = gfx.bloom && tier !== 'low';
  world.setPointLightsEnabled(tier === 'ultra' || tier === 'high');
}

function ensureOutsideColliders(pos, radius = 0.9, isVehicle = false) {
  for (let pass = 0; pass < 4; pass++) {
    if (!resolveCollisions(pos, radius, isVehicle)) break;
  }
}

function buildSavePayload() {
  const pos = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
  return {
    timeOfDay: state.timeOfDay,
    weather: gfx.weather,
    cash: state.cash,
    bank: state.bank,
    hp: state.hp,
    fuel: state.vehicle ? state.vehicle.fuel : 100,
    chapterIdx: state.chapterIdx,
    choices: state.choices,
    bonusCollected: Array.from(district.bonusCollected),
    outfit: state.outfit,
    challans: police.challans,
    messages: ui.messages,
    ledger: ui.ledger,
    pos: { x: pos.x, y: pos.y, z: pos.z },
    heading: state.heading,
    txCount: state.txCount,
    settings: { quality: gfx.quality, autoTime: gfx.autoTime, bloom: gfx.bloom, volumetrics: gfx.volumetrics, reflections: gfx.reflections, grading: gfx.grading }
  };
}

function saveProgress() {
  return writeGameSave(buildSavePayload());
}

function nearestDistrictName(pos) {
  let best = 'Palakkad Town', minD = Infinity;
  DISTRICTS.forEach((d) => {
    const dist = Math.hypot(pos.x - d.x, pos.z - d.z);
    if (dist < minD) { minD = dist; best = d.en; }
  });
  return best;
}

// =============================================================================
// 4. UI CALLBACKS
// =============================================================================
const ui = new PalakkadUI({
  onStart: (useSave) => {
    audio.init();
    if (useSave && existingSave) {
      state.timeOfDay = gfx.syncRealTime ? getSystemHour() : (existingSave.timeOfDay ?? getSystemHour());
      state.cash = existingSave.cash ?? 650;
      state.bank = existingSave.bank ?? 1250;
      state.hp = existingSave.hp ?? 100;
      state.chapterIdx = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, Number(existingSave.chapterIdx) || 0));
      state.choices = existingSave.choices || {};
      state.txCount = existingSave.txCount || 0;
      (existingSave.bonusCollected || []).forEach((id) => district.bonusCollected.add(id));
      police.hydrate(existingSave.challans || []);
      weather.setMode(existingSave.weather || 'clear');
      gfx.weather = existingSave.weather || 'clear';
      if (existingSave.settings?.quality) applyQuality(existingSave.settings.quality);
      if (typeof existingSave.settings?.autoTime === 'boolean') {
        gfx.autoTime = existingSave.settings.autoTime;
        gfx.syncRealTime = !gfx.autoTime;
      }
      if (existingSave.pos) {
        playerMesh.position.set(existingSave.pos.x, 0.08, existingSave.pos.z);
        ensureOutsideColliders(playerMesh.position, 0.9);
      }
      applyOutfit(existingSave.outfit || 'casual');
      ui.hydrate({ ledger: existingSave.ledger, messages: existingSave.messages, challans: police.challans, hasSave: true });
      state.started = true;
      document.getElementById('title-screen').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      ui.showSoundbox('സേവ് ലോഡ് ചെയ്തു!', 'Welcome back to Palakkad!');
      const ch = STORY_CHAPTERS[state.chapterIdx];
      world.setBeaconTarget(ch ? ch.targetPos : null);
      updateDayNight(0, true);
    } else {
      const def = getDefaultSave();
      police.hydrate([]);
      ui.hydrate({
        ledger: [{ dir: 'credit', title: 'Opening Bank • അമ്മുമ്മയുടെ അക്കൗണ്ട്', vpa: 'grandma.palakkad@palpay', amt: 1250, utr: 'PLK90481203' }],
        messages: def.messages,
        challans: [],
        hasSave: !!existingSave
      });
      playerMesh.position.set(45.6, 0.08, 18);
      playerMesh.rotation.y = Math.PI;
      state.heading = Math.PI;
      state.timeOfDay = 9.5;
      document.getElementById('title-screen').classList.add('hidden');
      document.getElementById('hud').classList.add('hidden');
      const ch = STORY_CHAPTERS[state.chapterIdx];
      world.setBeaconTarget(ch ? ch.targetPos : null);
      updateDayNight(0, true);
      cutscene.start(() => {
        Object.keys(keys).forEach((k) => { keys[k] = false; });
        state.started = true;
        document.getElementById('hud').classList.remove('hidden');
        if (ch?.introDialogue) queueDialogue(ch.introDialogue);
        ui.showDistrictBanner('സുൽത്താൻപേട്ട', 'SULTANPET');
      });
    }
  },
  onPauseChange: (paused) => { state.paused = paused; },
  onSaveNow: () => saveProgress(),
  onResetSave: () => { clearGameSave(); window.location.reload(); },
  onToggleMute: () => audio.toggleMute(),
  onDialogueNext: () => advanceDialogue(),
  onUPIError: () => audio.playError(),
  onUPIPay: (vpa, amt) => handleUPIPayment(vpa, amt),
  onPaySingleChallan: (id) => {
    const ch = police.challans.find((x) => x.id === id);
    if (!ch || ch.status === 'PAID') return;
    if (state.bank < ch.fine) { audio.playError(); ui.showSoundbox('ബാലൻസ് കുറവാണ്!', 'Insufficient bank balance'); return; }
    state.bank -= ch.fine;
    police.payChallan(id);
    if (police.unpaidCount() === 0) state.wanted = 0;
    ui.setChallans(police.challans);
    ui.addLedgerEntry('debit', `e-Challan ${ch.id}`, 'police.challan@palpay', ch.fine, `UTR${Date.now().toString().slice(-6)}`);
    audio.playUPIChime(`Challan paid`);
    ui.showSoundbox(`ഇ-ചലാൻ തീർത്തു!`, `Paid ₹${ch.fine} • ${ch.violation}`);
    saveProgress();
  },
  onPayAllChallans: () => {
    const total = police.unpaidTotal();
    if (total <= 0) return;
    if (state.bank < total) { audio.playError(); ui.showSoundbox('ബാലൻസ് കുറവാണ്!', 'Insufficient bank balance'); return; }
    state.bank -= total;
    police.payAll();
    state.wanted = 0;
    ui.setChallans(police.challans);
    ui.addLedgerEntry('debit', 'All e-Challans Cleared', 'police.challan@palpay', total, `UTR${Date.now().toString().slice(-6)}`);
    audio.playUPIChime(`All challans cleared`);
    ui.showSoundbox(`എല്ലാ ചലാനും തീർത്തു!`, `Paid ₹${total} total`);
    saveProgress();
  },
  onSetCustomPin: (pin) => {
    ui.showSoundbox('GPS പിൻ സെറ്റ് ചെയ്തു!', 'Route pinned on Palakkad Map');
    if (pin && !STORY_CHAPTERS[state.chapterIdx]) world.setBeaconTarget(pin);
  },
  onFastTravel: (town) => {
    const target = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
    target.set(town.x + 8, target.y, town.z + 8);
    if (state.vehicle) state.vehicle.speed = 0;
    ui.showDistrictBanner(town.ml, town.en);
  },
  onStartSideMission: (sm) => {
    state.activeSideMission = sm;
    world.setBeaconTarget(sm.target);
    ui.showSoundbox(sm.titleMl, `Side Mission started: ${sm.titleEn}`);
    audio.playMessagePing();
  },
  onGfxChange: (patch) => {
    Object.assign(gfx, patch);
    if (patch.syncRealTime === true) {
      gfx.autoTime = false;
      state.timeOfDay = getSystemHour();
      updateDayNight(0, true);
    } else if (patch.timeOfDay !== undefined) {
      gfx.syncRealTime = false;
      gfx.autoTime = false;
      state.timeOfDay = patch.timeOfDay;
      updateDayNight(0, true);
    } else if (patch.autoTime === true) {
      gfx.syncRealTime = false;
    }
    if (patch.weather !== undefined) { weather.setMode(patch.weather); audio.setWeather(patch.weather); updateDayNight(0, true); }
    if (patch.quality !== undefined) applyQuality(patch.quality);
    bloomPass.enabled = gfx.bloom && gfx.quality !== 'low';
    gradingPass.uniforms.uEnabled.value = gfx.grading ? 1.0 : 0.0;
    if (patch.reflections !== undefined) scene.environment = gfx.reflections ? currentEnv.texture : null;
  }
});

ui.hydrate({
  ledger: existingSave?.ledger || [],
  messages: existingSave?.messages || getDefaultSave().messages,
  challans: existingSave?.challans || [],
  hasSave: !!existingSave
});
applyQuality(gfx.quality);

function queueDialogue(lines) {
  if (!lines?.length) return;
  state.dialogueQueue.push(...lines);
  if (!state.activeDialogue) advanceDialogue();
}
function advanceDialogue() {
  state.activeDialogue = state.dialogueQueue.shift() || null;
  ui.updateDialogue(state.activeDialogue);
  if (state.activeDialogue) {
    audio.speakDialogue({
      ml: state.activeDialogue.ml,
      en: state.activeDialogue.en,
      speaker: state.activeDialogue.nameEn || state.activeDialogue.nameMl
    });
  }
}
function creditBank(amt, label, vpa = 'town.council@palpay') {
  state.bank += amt;
  const utr = `PLK${Math.floor(10000000 + Math.random() * 89999999)}`;
  ui.addLedgerEntry('credit', label, vpa, amt, utr);
  ui.showSoundbox(`₹${amt} ലഭിച്ചു!`, `Credited ₹${amt} to PalPay Bank`);
  audio.playUPIChime(`${amt} rupees received on PalPay`);
}

function handleUPIPayment(vpa, amt) {
  if (amt > state.bank) { audio.playError(); return { ok: false, msg: 'Insufficient Bank Balance!' }; }
  state.bank -= amt;
  state.txCount += 1;
  const utr = `PLK${Math.floor(10000000 + Math.random() * 89999999)}`;
  const contact = UPI_CONTACTS.find((c) => c.vpa === vpa);
  if (contact) {
    if (contact.category === 'food') { state.hp = Math.min(100, state.hp + 40); ui.showSoundbox(`ചായക്കട: ₹${amt}`, 'Chai & Pazhampori (+40 HP)'); }
    else if (contact.category === 'fuel') { if (state.vehicle) state.vehicle.fuel = 100; state.nitro = 100; ui.showSoundbox('ഇന്ധനം നിറച്ചു!', 'Full fuel tank + boost!'); }
    else if (contact.category === 'hospital') { state.hp = 100; ui.showSoundbox('ചികിത്സ പൂർത്തിയായി!', 'District Hospital: 100% HP restored'); }
    else if (contact.category === 'repair') { if (state.vehicle) { state.vehicle.hp = 100; state.vehicle.heat = 0; } state.nitro = 100; ui.showSoundbox('റിപ്പയർ പൂർത്തിയായി!', 'Vehicle repaired & cooled!'); }
    else if (contact.category === 'challan') { police.payAll(); state.wanted = 0; ui.setChallans(police.challans); ui.showSoundbox('ഇ-ചലാൻ തീർത്തു!', 'All fines cleared!'); }
    else ui.showSoundbox(`₹${amt} അയച്ചു!`, `Paid to ${contact.nameEn}`);
  }
  audio.playUPIChime(`Payment of ${amt} rupees successful`);
  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'upi' && ch.triggerVpa === vpa) completeChapter(ch);
  saveProgress();
  return { ok: true, utr };
}

function completeChapter(ch) {
  audio.playMissionComplete();
  const finishNext = () => {
    if (ch.reward) creditBank(ch.reward, `${ch.titleEn} Reward`);
    if (typeof ch.onCompleteWanted === 'number') state.wanted = ch.onCompleteWanted;
    if (ch.onCompleteFestival) { gfx.syncRealTime = false; gfx.autoTime = false; state.timeOfDay = 21.25; updateDayNight(0, true); }
    if (ch.completeDialogue) queueDialogue(ch.completeDialogue);
    state.chapterIdx += 1;
    const next = STORY_CHAPTERS[state.chapterIdx];
    if (next?.sms) {
      ui.addMessage(next.sms.from, next.sms.text, formatClock12h(state.timeOfDay));
      audio.playMessagePing();
    }
    if (!next) {
      world.setBeaconTarget(null);
      setTimeout(() => {
        document.getElementById('end-cash').textContent = `₹${state.bank.toLocaleString('en-IN')}`;
        document.getElementById('end-tx').textContent = state.txCount;
        document.getElementById('ending-modal').classList.remove('hidden');
      }, 3600);
    } else {
      world.setBeaconTarget(next.targetPos);
    }
    saveProgress();
  };

  if (ch.choice) {
    state.paused = true;
    ui.showChoiceModal(ch.choice, (opt) => {
      state.choices[ch.id] = opt.id;
      if (opt.cashDelta) state.bank = Math.max(0, state.bank + opt.cashDelta);
      if (opt.wantedDelta) state.wanted = Math.max(0, Math.min(5, state.wanted + opt.wantedDelta));
      ui.showSoundbox('തീരുമാനം രേഖപ്പെടുത്തി', opt.reply);
      state.paused = false;
      finishNext();
    });
  } else {
    finishNext();
  }
}

// =============================================================================
// 5. DAY/NIGHT + WEATHER
// =============================================================================
function updateDayNight(dt, force = false) {
  if (!force) {
    if (gfx.syncRealTime) {
      state.timeOfDay = getSystemHour();
    } else if (gfx.autoTime && state.started && !state.paused) {
      state.timeOfDay = (state.timeOfDay + dt / 16) % 24;
    }
  }
  const wet = weather.isWet();
  const dn = sampleDayNight(state.timeOfDay, wet);
  state.currentDayLabel = dn.nameMl;
  skyMat.uniforms.uTopColor.value.copy(dn.top);
  skyMat.uniforms.uMidColor.value.copy(dn.mid);
  skyMat.uniforms.uHorizonColor.value.copy(dn.hor);
  skyMat.uniforms.uSunColor.value.copy(dn.sunCol);
  skyMat.uniforms.uSunDir.value.copy(dn.sunDir);
  skyMat.uniforms.uSunStrength.value = dn.isDay && !wet ? 1.0 : 0.22;
  skyMat.uniforms.uStars.value = dn.stars;
  scene.fog.color.copy(dn.fog);
  scene.fog.density = dn.fogD * weather.getFogMultiplier();
  hemiLight.intensity = dn.hemi;
  hemiLight.color.copy(dn.isDay ? new THREE.Color('#c7ddf5') : new THREE.Color('#5a78a8'));
  sunLight.intensity = dn.sunInt * (wet ? 0.52 : 1.0);
  sunLight.color.copy(dn.sunCol);
  playerFill.intensity = 0.22 + dn.lampLit * 1.45;
  gradingPass.uniforms.uExposure.value = Math.min(1.12, dn.exposure);
  gradingPass.uniforms.uSaturation.value = dn.sat;
  gradingPass.uniforms.uTemperature.value = dn.temp;
  world.applyDayNight(dn, state.timeOfDay, wet);
  district.roadMats?.forEach((rm) => {
    rm.roughness = wet ? 0.26 : 0.68;
    rm.metalness = wet ? 0.34 : 0.15;
    rm.envMapIntensity = wet ? 2.0 : 1.2;
  });
  district.waterMats?.forEach((wm) => {
    wm.uniforms.uSunDir.value.copy(dn.sunDir);
    wm.uniforms.uSunColor.value.copy(dn.sunCol);
    wm.uniforms.uSkyColor.value.copy(dn.hor);
    wm.uniforms.uReflectivity.value = gfx.reflections ? 1.0 : 0.12;
  });
  vehicles.forEach((v) => v.beams.forEach((b) => { b.visible = dn.lampLit > 0.18 || wet; b.material.opacity = 0.11 * Math.max(dn.lampLit, wet ? 0.45 : 0); }));
  const period = weather.isWet() ? 'monsoon' : (state.timeOfDay >= 7.2 && state.timeOfDay <= 16.4) ? 'day' : (state.timeOfDay > 16.4 && state.timeOfDay <= 18.4) ? 'golden' : 'dusk';
  if (period !== state.lastEnvPeriod && gfx.reflections) {
    state.lastEnvPeriod = period;
    const nextEnv = createSkyEnvironment(renderer, period);
    scene.environment = nextEnv.texture;
    if (currentEnv) {
      currentEnv.renderTarget?.dispose();
    }
    currentEnv = nextEnv;
  }
  return dn;
}

// =============================================================================
// 6. RIDER POSE, INTERACTIONS, CRASHES & INPUT
// =============================================================================
function posePlayerOnVehicle(v, steer = 0) {
  const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
  playerMesh.visible = true;
  if (v.type === 'bullet') {
    playerMesh.position.set(0, 0.24, -0.34); playerMesh.rotation.set(0, 0, steer * 0.08);
    if (bodyRoot) bodyRoot.rotation.x = 0.22;
    legL.rotation.set(-0.95, 0, 0.34); legR.rotation.set(-0.95, 0, -0.34);
    armL.rotation.set(-1.18, 0, -0.18); armR.rotation.set(-1.18, 0, 0.18);
  } else if (v.type === 'scooter') {
    playerMesh.position.set(0, 0.18, -0.22); playerMesh.rotation.set(0, 0, steer * 0.06);
    if (bodyRoot) bodyRoot.rotation.x = 0.08;
    legL.rotation.set(-1.22, 0, 0.12); legR.rotation.set(-1.22, 0, -0.12);
    armL.rotation.set(-1.12, 0, -0.16); armR.rotation.set(-1.12, 0, 0.16);
  } else if (v.type === 'auto') {
    playerMesh.position.set(0, 0.18, 0.38); playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0.08;
    legL.rotation.set(-1.25, 0, 0.14); legR.rotation.set(-1.25, 0, -0.14);
    armL.rotation.set(-1.12, 0, -0.12); armR.rotation.set(-1.12, 0, 0.12);
  } else if (v.type === 'bus' || v.type === 'truck') {
    playerMesh.position.set(0.55, 1.38, v.type === 'bus' ? 3.35 : 2.9); playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0;
    legL.rotation.set(-1.2, 0, 0.08); legR.rotation.set(-1.2, 0, -0.08);
    armL.rotation.set(-0.95, 0, -0.1); armR.rotation.set(-0.95, 0, 0.1);
  } else {
    playerMesh.position.set(0.36, 0.28, 0.12); playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0;
    legL.rotation.set(-1.25, 0, 0.06); legR.rotation.set(-1.25, 0, -0.06);
    armL.rotation.set(-1.05, 0, -0.12); armR.rotation.set(-1.05, 0, 0.12);
  }
}
function resetStandingPose() {
  const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
  playerMesh.rotation.set(0, state.heading, 0);
  if (bodyRoot) { bodyRoot.rotation.x = 0; bodyRoot.position.y = 0; }
  legL.rotation.set(0, 0, 0); legR.rotation.set(0, 0, 0); armL.rotation.set(0, 0, 0); armR.rotation.set(0, 0, 0);
  playerMesh.visible = true;
}

const keys = {};
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (cutscene.active) {
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') cutscene.finish();
    return;
  }
  if (!state.started) { if (e.code === 'Enter' || e.code === 'Space') document.getElementById('btn-play').click(); return; }
  if (e.code === 'Escape') { ui.togglePause(); return; }
  if (e.code === 'Enter' && state.activeDialogue) { advanceDialogue(); return; }
  if (e.code === 'KeyU' || e.code === 'Tab') ui.toggleUPI();
  else if (e.code === 'KeyP') ui.toggleMap();
  else if (e.code === 'KeyG') ui.toggleGfx();
  else if (e.code === 'KeyZ') state.indicatorMode = state.indicatorMode === -1 ? 0 : -1;
  else if (e.code === 'KeyX') state.indicatorMode = state.indicatorMode === 1 ? 0 : 1;
  else if (e.code === 'KeyC') state.camMode = (state.camMode + 1) % 3; // TP -> Wide -> First-Person Cockpit!
  else if (e.code === 'KeyM') { const muted = audio.toggleMute(); document.getElementById('hud-audio-icon').textContent = muted ? '🔇' : '🔊'; }
  else if (e.code === 'KeyH') audio.playHorn(state.vehicle ? state.vehicle.type : 'auto');
  else if (e.code === 'KeyF' || e.code === 'KeyE') handleInteract();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.querySelectorAll('.tbtn').forEach((btn) => {
  const k = btn.dataset.key, act = btn.dataset.action;
  if (k) {
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); keys[k] = true; });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); keys[k] = false; });
    btn.addEventListener('mousedown', () => { keys[k] = true; });
    btn.addEventListener('mouseup', () => { keys[k] = false; });
  } else if (act) {
    btn.addEventListener('click', () => {
      if (act === 'enter') handleInteract();
      if (act === 'cam') state.camMode = (state.camMode + 1) % 3;
      if (act === 'horn') audio.playHorn(state.vehicle ? state.vehicle.type : 'auto');
      if (act === 'upi') ui.toggleUPI();
    });
  }
});

function findNearestVehicle(pos, maxDist = 5.6) {
  let best = null, bestD = maxDist;
  for (const v of vehicles) { const d = v.mesh.position.distanceTo(pos); if (d < bestD) { best = v; bestD = d; } }
  return best;
}
function findNearestInteract(pos, maxDist = 13) {
  for (const it of INTERACTABLES) { if (Math.hypot(it.x - pos.x, it.z - pos.z) < maxDist) return it; }
  return null;
}
function findNearestNpc(pos, maxDist = 4.4) {
  let best = null, bestD = maxDist;
  for (const n of npcs) {
    const d = Math.hypot(n.mesh.position.x - pos.x, n.mesh.position.z - pos.z);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function handleInteract() {
  if (state.vehicle) {
    const v = state.vehicle;
    if (v.mesh.userData.indL) v.mesh.userData.indL.visible = false;
    if (v.mesh.userData.indR) v.mesh.userData.indR.visible = false;
    const off = v.type === 'bullet' || v.type === 'scooter' ? 1.8 : 2.6;
    const ex = v.mesh.position.x + Math.cos(v.mesh.rotation.y) * off;
    const ez = v.mesh.position.z - Math.sin(v.mesh.rotation.y) * off;
    scene.add(playerMesh); playerMesh.position.set(ex, 0.08, ez);
    ensureOutsideColliders(playerMesh.position, 0.8);
    state.heading = v.mesh.rotation.y; resetStandingPose(); v.speed = 0; state.vehicle = null; state.indicatorMode = 0;
    return;
  }
  const nv = findNearestVehicle(playerMesh.position, 5.6);
  if (nv) {
    nv.isAI = false; state.vehicle = nv; nv.mesh.add(playerMesh); posePlayerOnVehicle(nv, 0);
    state.heading = nv.mesh.rotation.y; audio.playHorn(nv.type); return;
  }
  const npc = findNearestNpc(playerMesh.position, 4.4);
  if (npc) {
    const prof = getNpcDialogue(npc);
    npc.mesh.rotation.y = Math.atan2(playerMesh.position.x - npc.mesh.position.x, playerMesh.position.z - npc.mesh.position.z);
    const voiceNote = audio.hasMalayalamVoice ? 'Malayalam voice active' : 'English voice fallback + ML subtitles';
    ui.showInteractModal(`${prof.roleMl} • ${prof.roleEn}`, `Choose a topic (${voiceNote})`, prof.options.map((opt) => ({
      label: opt.label,
      action: () => {
        queueDialogue([{ avatar: prof.avatar, nameMl: prof.roleMl, nameEn: prof.roleEn, ml: opt.ml, en: opt.en }]);
      }
    })));
    return;
  }
  const it = findNearestInteract(playerMesh.position, 13);
  if (!it) return;
  if (it.type === 'atm') {
    ui.showInteractModal('പാലക്കാട് ATM', `Bank: ₹${state.bank} • Cash: ₹${state.cash}`, [
      { label: 'Withdraw ₹200 Cash', action: () => { if (state.bank >= 200) { state.bank -= 200; state.cash += 200; ui.showSoundbox('₹200 പിൻവലിച്ചു', 'Withdrew ₹200 cash'); saveProgress(); } } },
      { label: 'Deposit ₹200 to Bank', action: () => { if (state.cash >= 200) { state.cash -= 200; state.bank += 200; ui.showSoundbox('₹200 നിക്ഷേപിച്ചു', 'Deposited ₹200 to PalPay Bank'); saveProgress(); } } }
    ]);
  } else if (it.type === 'safehouse') {
    ui.showInteractModal('സേഫ്ഹൗസ് • Safehouse', 'Save progress, heal, or change Arjun’s outfit', [
      { label: 'Save Game Now', action: () => { saveProgress(); ui.showSoundbox('സേവ് ചെയ്തു!', 'Safehouse game saved!'); } },
      { label: 'Rest & Heal (100% HP)', action: () => { state.hp = 100; ui.showSoundbox('വിശ്രമം പൂർത്തിയായി', 'Health restored to 100%'); } },
      { label: 'Outfit: Casual Teal Shirt', action: () => applyOutfit('casual') },
      { label: 'Outfit: Festival Kasavu Cream', action: () => applyOutfit('kasavu') },
      { label: 'Outfit: Night Slate Hoodie', action: () => applyOutfit('night') }
    ]);
  } else if (it.vpa) {
    ui.selectUPIContact(it.vpa);
    ui.toggleUPI(true);
  }
}

function triggerCrashImpact(pos, intensity, hitPolice = false) {
  if (state.crashCooldown > 0) return;
  state.crashCooldown = 0.22;
  const k = Math.max(0.25, Math.min(1.6, intensity));
  vfx.emitCrash(pos, k); audio.playCrash(k);
  state.camShake = Math.max(state.camShake, 0.35 + k * 0.55);
  const flash = document.getElementById('damage-flash');
  flash.style.opacity = String(Math.min(0.65, 0.22 + k * 0.35));
  setTimeout(() => { flash.style.opacity = '0'; }, 130);
  if (k > 0.65 || hitPolice) {
    const ch = police.reportCrash(nearestDistrictName(pos), state.vehicle, state.timeOfDay, hitPolice);
    if (ch) { ui.setChallans(police.challans); ui.showSoundbox(`ഇ-ചലാൻ ₹${ch.fine}`, ch.violation); }
  }
}

function resolveCollisions(pos, radius, isVehicle = true) {
  return resolvePointCollisions(pos, radius, collisionWorld, isVehicle).hit;
}

function resolveVehicleCrash(playerVeh) {
  for (const other of vehicles) {
    if (other === playerVeh) continue;
    const dx = playerVeh.mesh.position.x - other.mesh.position.x;
    const dz = playerVeh.mesh.position.z - other.mesh.position.z;
    const minDist = playerVeh.specs.radius + other.specs.radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist && distSq > 0.001) {
      const dist = Math.sqrt(distSq), nx = dx / dist, nz = dz / dist;
      const overlap = minDist - dist;
      const m1 = playerVeh.specs.mass || 1.2, m2 = other.specs.mass || 1.2;
      const totalM = m1 + m2;
      playerVeh.mesh.position.x += nx * overlap * (m2 / totalM);
      playerVeh.mesh.position.z += nz * overlap * (m2 / totalM);
      other.mesh.position.x -= nx * overlap * (m1 / totalM);
      other.mesh.position.z -= nz * overlap * (m1 / totalM);
      const impact = Math.abs(playerVeh.speed) / 14;
      if (impact > 0.22) {
        triggerCrashImpact(new THREE.Vector3((playerVeh.mesh.position.x + other.mesh.position.x) * 0.5, 0.9, (playerVeh.mesh.position.z + other.mesh.position.z) * 0.5), impact, other.isPolice);
        playerVeh.hp = Math.max(8, playerVeh.hp - Math.round((6 + impact * 12) * (m2 / m1 * 0.5 + 0.5)));
        other.mesh.rotation.y += (Math.random() > 0.5 ? 1 : -1) * Math.min(0.45, impact * 0.28);
        playerVeh.speed *= -0.32;
        if (other.isPolice) state.wanted = Math.min(5, Math.max(state.wanted, 2));
      } else playerVeh.speed *= -0.15;
    }
  }
}

const wpProj = new THREE.Vector3();
function updateScreenWaypoint(target) {
  const el = document.getElementById('screen-waypoint');
  if (!target || !state.started) { el.classList.add('hidden'); return; }
  wpProj.set(target.x, 8.5, target.z); wpProj.project(camera);
  if (wpProj.z > 1) { el.classList.add('hidden'); return; }
  const sx = (wpProj.x * 0.5 + 0.5) * window.innerWidth, sy = (-wpProj.y * 0.5 + 0.5) * window.innerHeight;
  el.style.left = `${Math.max(36, Math.min(window.innerWidth - 36, sx))}px`;
  el.style.top = `${Math.max(76, Math.min(window.innerHeight - 60, sy))}px`;
  const activePos = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
  document.getElementById('sw-dist').textContent = `${Math.round(Math.hypot(target.x - activePos.x, target.z - activePos.z) * 10)}m`;
  el.classList.remove('hidden');
}

// =============================================================================
// 7. MAIN SIMULATION LOOP
// =============================================================================
let prevTime = performance.now(), fpsAcc = 0, fpsFrames = 0, walkPhase = 0;
const camTarget = new THREE.Vector3(), camDesired = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  if (contextLost) return;
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now * 0.001;
  state.crashCooldown = Math.max(0, state.crashCooldown - dt);
  state.camShake = Math.max(0, state.camShake - dt * 2.4);

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.5) {
    state.fps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0; fpsFrames = 0;
  }

  // Auto quality responds to live frame rate, then recovers detail once the
  // device has held a healthy rate for several seconds.
  autoQualityTimer += dt;
  if (gfx.quality === 'auto' && autoQualityTimer >= 3) {
    autoQualityTimer = 0;
    const pixelRatio = renderer.getPixelRatio();
    const nextTier = chooseAutoQualityTier(state.fps, appliedAutoTier);
    const targetRatio = Math.min(window.devicePixelRatio || 1,
      nextTier === 'low' ? 0.82 : nextTier === 'med' ? 1.2 : 1.5);
    const shouldReduce = targetRatio < pixelRatio - 0.08;
    const shouldRecover = state.fps >= 40 && targetRatio > pixelRatio + 0.08;
    if (nextTier !== appliedAutoTier || shouldReduce || shouldRecover) applyQuality('auto');
  }

  skyMat.uniforms.uTime.value = elapsed;
  const dn = updateDayNight(dt);
  world.update(elapsed, dt, gfx);
  vfx.update(dt);

  if (cutscene.active) {
    // Keep Sultanpet traffic & NPCs driving legally on RoadGraph during cinematic intro!
    vehicles.forEach((v) => {
      if (!v.isAI || v.isPolice) return;
      const spd = v.type === 'bus' || v.type === 'truck' ? 8.0 : 10.2;
      driveVehicleAlongRoute(v, dt, spd, null);
    });
    district.update(elapsed, { x: 40, y: 0, z: 0 }, () => {});
    cutscene.update(dt, camera, playerMesh);
    sunLight.position.set(40 + dn.sunDir.x * 165, dn.sunDir.y * 165, dn.sunDir.z * 165);
    sunLight.target.position.set(40, 0, 0);
    renderer.info.reset(); composer.render(); return;
  }

  if (!state.started) {
    const sway = Math.sin(elapsed * 0.22) * 1.4;
    camera.position.set(38.2 + sway, 4.0 + Math.sin(elapsed * 0.18) * 0.2, 29.5);
    camera.lookAt(43.2 + sway * 0.3, 4.8, -12);
    sunLight.position.set(40 + dn.sunDir.x * 160, dn.sunDir.y * 160, dn.sunDir.z * 160);
    sunLight.target.position.set(40, 0, 0);
    renderer.info.reset(); composer.render(); return;
  }

  if (state.paused) {
    renderer.info.reset(); composer.render(); return;
  }

  const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const turn = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
  const boost = keys['ShiftLeft'] || keys['ShiftRight'];
  const drift = keys['Space'];

  let activePos = playerMesh.position;
  if (state.vehicle) {
    const v = state.vehicle, sp = v.specs;
    const isWet = weather.isWet();
    const wetGrip = isWet ? 0.80 : 1.0;
    const dmgFactor = 0.65 + 0.35 * (v.hp / 100);
    const hasFuel = v.fuel > 0.2;
    const isBoost = hasFuel && boost && state.nitro > 1 && fwd > 0;
    state.nitro = isBoost ? Math.max(0, state.nitro - dt * 24) : Math.min(100, state.nitro + dt * 15);
    const maxSpd = sp.maxSpeed * dmgFactor * (isBoost ? 1.38 : 1.0);

    // Progressive acceleration curve + dedicated braking vs reverse (feels natural, never snaps to top speed!)
    if (fwd !== 0 && hasFuel) {
      const braking = (fwd > 0 && v.speed < -0.5) || (fwd < 0 && v.speed > 0.5);
      if (braking) {
        const decel = (sp.brake || 20) * wetGrip * dt;
        v.speed += Math.sign(fwd) * decel;
      } else {
        v.fuel = Math.max(0, v.fuel - dt * sp.fuelBurn * (isBoost ? 1.65 : 1.0));
        const ratio = Math.min(1, Math.abs(v.speed) / Math.max(1, maxSpd));
        const torqueCurve = 1.0 - 0.56 * ratio * ratio; // Smooth spool-up -> gentle top end
        v.speed += fwd * sp.accel * torqueCurve * dmgFactor * (isBoost ? 1.35 : 1.0) * dt;
      }
    } else {
      // Natural rolling friction & aerodynamic drag
      v.speed *= Math.pow(hasFuel ? 0.38 : 0.52, dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }
    if (drift) v.speed *= Math.pow(isWet ? 0.36 : 0.26, dt);
    v.speed = Math.max(-maxSpd * 0.35, Math.min(maxSpd, v.speed));

    // Gear shift blip!
    const newGear = Math.floor(Math.abs(v.speed) / 7.5);
    if (newGear !== state.gearStep && Math.abs(v.speed) > 4) { state.gearStep = newGear; audio.playGearShift(); }

    // Smooth steering interpolation + speed-sensitive turn attenuation (prevents twitchy high-speed steering!)
    const steerTarget = turn;
    v.steerSmooth = THREE.MathUtils.lerp(v.steerSmooth || 0, steerTarget, Math.min(1, dt * (turn !== 0 ? 6.5 : 8.5)));
    const spdAbs = Math.abs(v.speed);
    const lowSpdGain = Math.min(1, spdAbs / 4.2);
    const highSpdAtten = 1.0 / (1.0 + Math.pow(spdAbs / 18, 1.4) * 0.55);
    const turnGain = sp.turnRate * wetGrip * (drift ? 1.25 : 1.0) * lowSpdGain * highSpdAtten;
    v.mesh.rotation.y += v.steerSmooth * turnGain * (v.speed >= 0 ? 1 : -1) * dt;
    const moveDx = Math.sin(v.mesh.rotation.y) * v.speed * dt;
    const moveDz = Math.cos(v.mesh.rotation.y) * v.speed * dt;

    // Realistic suspension pitch & category-specific lean/roll (motorcycles lean inward, cars transfer weight!)
    const isBike = v.type === 'bullet' || v.type === 'scooter';
    const leanMax = sp.leanMax ?? 0.055;
    const targetPitch = -fwd * (isBike ? 0.045 : 0.028);
    const targetRoll = (isBike ? v.steerSmooth : -v.steerSmooth) * leanMax * lowSpdGain;
    v.mesh.rotation.x = THREE.MathUtils.lerp(v.mesh.rotation.x, targetPitch, dt * 7);
    v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, targetRoll, dt * 7);

    const moveRes = moveWithCollisions(v.mesh.position, moveDx, moveDz, sp.radius, collisionWorld, true);
    if (moveRes.hit) {
      const impact = Math.abs(v.speed) / 14;
      if (impact > 0.28) { triggerCrashImpact(v.mesh.position, impact, false); v.hp = Math.max(8, v.hp - Math.round(5 + impact * 10)); }
      v.speed *= -0.34;
    }
    resolveVehicleCrash(v);

    // Drift skid marks + tire smoke + rain water splashes!
    state.skidTimer -= dt;
    if (state.skidTimer <= 0) {
      if (drift && spdAbs > 8) {
        state.skidTimer = 0.05; audio.playScreech();
        vfx.emitSkid(v.mesh.position, v.mesh.rotation.y, isBike ? 0 : 0.72);
        if (!isBike) vfx.emitSkid(v.mesh.position, v.mesh.rotation.y, -0.72);
        vfx.emitSmoke(v.mesh.position.x, 0.35, v.mesh.position.z, 0xd8dce0, 0.75, 0.32);
      } else if (isWet && spdAbs > 7.5) {
        state.skidTimer = 0.09;
        vfx.emitSpray(v.mesh.position, v.mesh.rotation.y, spdAbs, isBike ? 0 : 0.72);
        if (!isBike) vfx.emitSpray(v.mesh.position, v.mesh.rotation.y, spdAbs, -0.72);
      }
    }

    // Engine damage smoke
    state.smokeTimer -= dt;
    if (v.hp < 50 && state.smokeTimer <= 0) {
      state.smokeTimer = v.hp < 25 ? 0.08 : 0.18;
      vfx.emitSmoke(v.mesh.position.x + Math.sin(v.mesh.rotation.y) * 1.4, 1.2, v.mesh.position.z + Math.cos(v.mesh.rotation.y) * 1.4, v.hp < 25 ? 0x262626 : 0xb8bec6, 1.0, v.hp < 25 ? 0.56 : 0.34);
    }

    posePlayerOnVehicle(v, v.steerSmooth);
    const blink = Math.floor(elapsed * 3.6) % 2 === 0;
    if (v.mesh.userData.indL) v.mesh.userData.indL.visible = blink && (state.indicatorMode === -1 || turn > 0);
    if (v.mesh.userData.indR) v.mesh.userData.indR.visible = blink && (state.indicatorMode === 1 || turn < 0);
    state.heading = v.mesh.rotation.y;
    activePos = v.mesh.position;

    // Consistent Vehicle- & Zone-Specific Police Traffic Enforcement
    const chTicket = police.tick(dt, {
      vehicle: v, pos: activePos, districtName: nearestDistrictName(activePos),
      timeOfDay: state.timeOfDay, signalIsRed: (elapsed % 12) >= 7.8
    });
    if (chTicket) {
      ui.setChallans(police.challans);
      ui.showSoundbox(`ഇ-ചലാൻ ₹${chTicket.fine}`, chTicket.violation);
      audio.playMessagePing();
      // Assign ONLY the single nearest patrol unit to approach safely (never swarm or ram!)
      let nearest = null, bestD = Infinity;
      policeUnits.forEach((pu) => {
        if (pu === state.vehicle) return;
        const d = Math.hypot(pu.mesh.position.x - activePos.x, pu.mesh.position.z - activePos.z);
        if (d < bestD) { bestD = d; nearest = pu; }
      });
      if (nearest) { nearest.aiState = 'approach'; nearest.patrolTimer = 10.0; nearest.repathTimer = 0; nearest.route = []; }
      if (chTicket.category !== 'speed') state.wanted = Math.min(5, Math.max(state.wanted, 1));
    }
  } else {
    state.nitro = Math.min(100, state.nitro + dt * 18);
    state.footSpeed = (boost ? 12.8 : 7.8) * Math.abs(fwd);
    if (turn !== 0) playerMesh.rotation.y += turn * 2.8 * dt;
    if (fwd !== 0) {
      const move = (boost ? 12.8 : 7.8) * fwd;
      moveWithCollisions(
        playerMesh.position,
        Math.sin(playerMesh.rotation.y) * move * dt,
        Math.cos(playerMesh.rotation.y) * move * dt,
        0.7,
        collisionWorld,
        false // Pedestrians bypass vehicleOnlyBoxes so foot exploration across Fort bridge works!
      );
      walkPhase += dt * (boost ? 13 : 8.5);
    } else walkPhase = 0;
    const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
    legL.rotation.x = Math.sin(walkPhase) * 0.62; legR.rotation.x = -Math.sin(walkPhase) * 0.62;
    armL.rotation.x = -Math.sin(walkPhase) * 0.48; armR.rotation.x = Math.sin(walkPhase) * 0.48;
    if (bodyRoot) bodyRoot.position.y = fwd !== 0 ? Math.abs(Math.sin(walkPhase)) * 0.055 : Math.sin(elapsed * 2.2) * 0.012;
    state.heading = playerMesh.rotation.y;
    activePos = playerMesh.position;
  }

  // Player-tracking directional sun shadow frustum + weather update
  sunLight.position.set(activePos.x + dn.sunDir.x * 165, dn.sunDir.y * 165, activePos.z + dn.sunDir.z * 165);
  sunLight.target.position.set(activePos.x, 0, activePos.z);
  playerFill.position.set(activePos.x, activePos.y + 3.2, activePos.z);
  weather.update(dt, activePos, () => audio.playThunder());

  district.update(elapsed, activePos, (cp) => {
    audio.playMissionComplete();
    creditBank(cp.reward, `${cp.en} Checkpoint`, 'palakkad.tour@palpay');
    saveProgress();
  });

  // Side Mission Completion
  if (state.activeSideMission && Math.hypot(state.activeSideMission.target.x - activePos.x, state.activeSideMission.target.z - activePos.z) < 12) {
    const sm = state.activeSideMission;
    state.activeSideMission = null;
    audio.playMissionComplete();
    creditBank(sm.reward, sm.titleEn, 'palakkad.jobs@palpay');
    world.setBeaconTarget(STORY_CHAPTERS[state.chapterIdx]?.targetPos || null);
    saveProgress();
  }

  // Unified Road-Constrained Graph Navigation for EVERY traffic vehicle & police unit!
  function driveVehicleAlongRoute(v, dt, baseSpd, goalPos = null) {
    v.repathTimer = Math.max(0, (v.repathTimer || 0) - dt);
    const curEdgeBlocked = () => {
      if (!v.curNodeId || !v.nextNodeId) return false;
      const e = roadGraph.edges.get(`${v.curNodeId}->${v.nextNodeId}`);
      return !e || e.blocked;
    };

    if (goalPos) {
      if (!v.route || v.route.length === 0 || v.routeIdx >= v.route.length || v.repathTimer <= 0 || curEdgeBlocked()) {
        const path = roadGraph.findRoute(v.mesh.position, goalPos);
        v.route = path || [];
        v.routeIdx = (v.route.length > 1) ? 1 : 0;
        v.repathTimer = 1.6;
      }
    } else {
      if (!v.nextNodeId || curEdgeBlocked()) {
        if (!v.curNodeId) {
          const edge = roadGraph.findClosestEdge(v.mesh.position, 28);
          if (edge) {
            const toN = roadGraph.nodes.get(edge.to);
            v.curNodeId = edge.from;
            v.nextNodeId = edge.to;
            v.route = [{ id: toN.id, x: toN.x, z: toN.z }];
            v.routeIdx = 0;
          }
        }
        if (!v.nextNodeId || curEdgeBlocked()) {
          const near = v.curNodeId ? roadGraph.nodes.get(v.curNodeId) : roadGraph.findNearestNode(v.mesh.position);
          if (!near) return false;
          v.curNodeId = near.id;
          const nxt = roadGraph.pickNextNode(near.id, v.prevNodeId);
          if (!nxt) return false;
          v.nextNodeId = nxt.id;
          v.route = [{ id: nxt.id, x: nxt.x, z: nxt.z }];
          v.routeIdx = 0;
        }
      }
    }

    if (!v.route || v.route.length === 0 || v.routeIdx >= v.route.length) return false;
    const wp = v.route[v.routeIdx];
    const dx = wp.x - v.mesh.position.x;
    const dz = wp.z - v.mesh.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 3.6) {
      if (goalPos) {
        v.curNodeId = wp.id;
        v.routeIdx++;
      } else {
        v.prevNodeId = v.curNodeId;
        v.curNodeId = wp.id;
        const nxt = roadGraph.pickNextNode(wp.id, v.prevNodeId);
        if (nxt) {
          v.nextNodeId = nxt.id;
          v.route = [{ id: nxt.id, x: nxt.x, z: nxt.z }];
          v.routeIdx = 0;
        } else {
          v.nextNodeId = null;
        }
      }
      return true;
    }

    const ang = Math.atan2(dx, dz);
    v.mesh.rotation.y = ang;

    // Pedestrian yielding/braking cone ahead of every AI vehicle & police patrol!
    const pedAhead = findPedestrianAhead(v.mesh.position, ang, npcs, 11.5, 2.6);
    let spd = baseSpd;
    if (pedAhead) {
      spd = pedAhead.dist < 5.5 ? 0 : baseSpd * 0.28;
      v.yieldTimer = 0.25;
    } else if ((v.yieldTimer || 0) > 0) {
      v.yieldTimer = Math.max(0, v.yieldTimer - dt);
      spd = baseSpd * 0.45;
    }

    if (spd > 0.05) {
      const res = moveWithCollisions(
        v.mesh.position,
        Math.sin(ang) * spd * dt,
        Math.cos(ang) * spd * dt,
        v.specs?.radius || 1.9,
        collisionWorld,
        true
      );
      if (res.hit) {
        // Force immediate reroute if an unexpected static obstacle was touched
        v.route = [];
        v.nextNodeId = null;
        v.repathTimer = 0;
      }
    }
    return true;
  }

  const nightScale = (state.timeOfDay >= 23 || state.timeOfDay <= 5.5) ? 0.65 : 1.0;
  vehicles.forEach((v) => {
    if (v === state.vehicle || !v.isAI) return;
    if (v.isPolice) {
      const flash = Math.sin(elapsed * 12) > 0;
      const sirenActive = state.wanted > 0 || v.aiState === 'approach';
      if (v.mesh.userData.sirenR) v.mesh.userData.sirenR.visible = !sirenActive || flash;
      if (v.mesh.userData.sirenB) v.mesh.userData.sirenB.visible = !sirenActive || !flash;

      if (v.aiState === 'approach') {
        v.patrolTimer -= dt;
        const dist = Math.hypot(activePos.x - v.mesh.position.x, activePos.z - v.mesh.position.z);
        if (dist > 9.5 && v.patrolTimer > 0) {
          driveVehicleAlongRoute(v, dt, 16.5, activePos);
        } else {
          // Incident resolved safely — NO ramming loop! Return cleanly along RoadGraph to patrol route!
          police.resolveIncident();
          v.aiState = 'return_patrol';
          v.patrolTimer = 8.0;
          v.route = [];
          v.repathTimer = 0;
        }
        return;
      }
      if (v.aiState === 'return_patrol') {
        const hx = v.homeX ?? -40, hz = v.homeZ ?? -120;
        const distH = Math.hypot(hx - v.mesh.position.x, hz - v.mesh.position.z);
        if (distH > 5.0) {
          driveVehicleAlongRoute(v, dt, 10.5, { x: hx, z: hz });
        } else {
          v.aiState = 'patrol';
          v.route = [];
          v.nextNodeId = null;
        }
        return;
      }
      if (state.wanted > 0) {
        const dist = Math.hypot(activePos.x - v.mesh.position.x, activePos.z - v.mesh.position.z);
        // Maintain safe standoff distance (9.0m) along RoadGraph instead of cutting across Fort or ramming!
        if (dist > 9.0) {
          const pSpd = Math.min(16.5 + state.wanted * 1.6, 22.5);
          driveVehicleAlongRoute(v, dt, pSpd, activePos);
        }
        return;
      }
      // Ambient police patrol cruises smoothly along the shared RoadGraph!
      driveVehicleAlongRoute(v, dt, 9.2 * nightScale, null);
      return;
    }
    const spd = (v.type === 'bus' || v.type === 'truck' ? 8.2 : 10.5) * nightScale;
    driveVehicleAlongRoute(v, dt, spd, null);
  });

  // Distance-streamed Kerala NPCs (only animate & show NPCs within 95m for smooth crowded-area FPS!)
  npcs.forEach((n) => {
    const dist = Math.hypot(n.mesh.position.x - activePos.x, n.mesh.position.z - activePos.z);
    if (dist > 95) { n.mesh.visible = false; return; }
    n.mesh.visible = true;
    if (state.vehicle && Math.abs(state.vehicle.speed) > 4 && dist < 3.0) {
      const nx = (n.mesh.position.x - activePos.x) / (dist || 0.1), nz = (n.mesh.position.z - activePos.z) / (dist || 0.1);
      n.mesh.position.x += nx * 1.4; n.mesh.position.z += nz * 1.4; n.mesh.position.y = 0.95;
      triggerCrashImpact(n.mesh.position, 0.3, false);
    } else n.mesh.position.y = THREE.MathUtils.lerp(n.mesh.position.y, n.speed === 0 ? 0.22 : 0.18, dt * 6);
    if (n.speed === 0) return;
    if (n.axis === 'z') {
      n.mesh.position.z += n.dir * n.speed * nightScale * dt;
      if (Math.abs(n.mesh.position.z - n.homeZ) > 22) n.dir *= -1;
      n.mesh.rotation.y = n.dir > 0 ? 0 : Math.PI;
    } else {
      n.mesh.position.x += n.dir * n.speed * nightScale * dt;
      if (Math.abs(n.mesh.position.x - n.homeX) > 22) n.dir *= -1;
      n.mesh.rotation.y = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  });

  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'reach' && Math.hypot(ch.targetPos.x - activePos.x, ch.targetPos.z - activePos.z) < 12) {
    completeChapter(ch);
  }

  let prompt = null;
  if (!state.vehicle) {
    const nv = findNearestVehicle(playerMesh.position, 5.6);
    if (nv) prompt = { key: 'F', ml: `${nv.specs.nameMl} ഓടിക്കാം`, en: `Drive ${nv.specs.nameEn}` };
    else {
      const npc = findNearestNpc(playerMesh.position, 4.4);
      if (npc) {
        const prof = getNpcDialogue(npc);
        prompt = { key: 'F', ml: `${prof.roleMl} — സംസാരിക്കാം`, en: `Talk to ${prof.roleEn}` };
      } else {
        const it = findNearestInteract(playerMesh.position, 13);
        if (it) prompt = { key: 'F', ml: it.ml, en: it.en };
      }
    }
  } else {
    prompt = state.vehicle.fuel < 5 ? { key: 'U / F', ml: 'ഇന്ധനം തീർന്നു!', en: 'Low Fuel! Pay petrol.bunk@palpay or Exit' } : { key: 'F', ml: 'പുറത്തിറങ്ങാം', en: 'Exit Vehicle' };
  }

  // Camera Modes: 0 = TP Chase, 1 = Wide TP, 2 = First-Person Cockpit!
  const isTwoWheeler = state.vehicle && (state.vehicle.type === 'bullet' || state.vehicle.type === 'scooter');
  if (state.camMode === 2) {
    const eyeY = state.vehicle ? (state.vehicle.type === 'bus' || state.vehicle.type === 'truck' ? 2.85 : isTwoWheeler ? 1.78 : 1.56) : 1.82;
    const eyeFwd = state.vehicle ? (state.vehicle.type === 'bus' ? 3.9 : state.vehicle.type === 'truck' ? 3.4 : 0.25) : 0.2;
    camera.position.set(
      activePos.x + Math.sin(state.heading) * eyeFwd,
      activePos.y + eyeY + (state.vehicle ? 0 : Math.abs(Math.sin(walkPhase)) * 0.04),
      activePos.z + Math.cos(state.heading) * eyeFwd
    );
    camera.lookAt(
      camera.position.x + Math.sin(state.heading) * 30,
      camera.position.y - 0.5,
      camera.position.z + Math.cos(state.heading) * 30
    );
  } else {
    const camDist = state.vehicle ? (state.camMode === 0 ? (isTwoWheeler ? 8.8 : 12.2) : 19.5) : (state.camMode === 0 ? 7.6 : 13);
    const camHeight = state.vehicle ? (state.camMode === 0 ? (isTwoWheeler ? 3.8 : 5.0) : 9.0) : (state.camMode === 0 ? 3.6 : 7.0);
    camDesired.set(activePos.x - Math.sin(state.heading) * camDist, activePos.y + camHeight, activePos.z - Math.cos(state.heading) * camDist);
    camera.position.lerp(camDesired, Math.min(1, dt * 6.5));
    if (state.camShake > 0.01) {
      camera.position.x += (Math.random() - 0.5) * state.camShake * 1.1;
      camera.position.y += (Math.random() - 0.5) * state.camShake * 0.8;
    }
    camTarget.set(activePos.x, activePos.y + (state.vehicle ? 1.65 : 1.5), activePos.z);
    camera.lookAt(camTarget);
  }

  const gpsTarget = state.activeSideMission?.target || ui.customPin || ch?.targetPos || null;
  // Keep the GPS preview tied to drivable streets. A straight line across the
  // district becomes misleading once Act III leaves Sultanpet.
  if (!gpsTarget) {
    gpsRoadRoute = [];
    gpsRouteTarget = null;
    gpsRoadDistance = 0;
  } else {
    const targetChanged = !gpsRouteTarget || gpsRouteTarget.x !== gpsTarget.x || gpsRouteTarget.z !== gpsTarget.z;
    if (targetChanged || elapsed >= gpsRouteRefreshAt) {
      gpsRouteTarget = { x: gpsTarget.x, z: gpsTarget.z };
      gpsRouteRefreshAt = elapsed + 0.65;
      gpsRoadRoute = roadGraph.findRoute(activePos, gpsRouteTarget) || [];
      gpsRoadDistance = gpsRoadRoute.length
        ? Math.hypot(gpsRoadRoute[0].x - activePos.x, gpsRoadRoute[0].z - activePos.z)
          + gpsRoadRoute.slice(1).reduce((sum, point, idx) => sum + Math.hypot(point.x - gpsRoadRoute[idx].x, point.z - gpsRoadRoute[idx].z), 0)
          + Math.hypot(gpsRouteTarget.x - gpsRoadRoute.at(-1).x, gpsRouteTarget.z - gpsRoadRoute.at(-1).z)
        : Math.hypot(gpsRouteTarget.x - activePos.x, gpsRouteTarget.z - activePos.z);
    }
  }
  updateScreenWaypoint(gpsTarget);
  audio.updateContinuous(dt, state.vehicle ? state.vehicle.speed : 0, state.vehicle ? state.vehicle.type : null, state.wanted);

  renderer.info.reset();
  composer.render();

  ui.updateHUD({
    started: state.started,
    timeOfDay: state.timeOfDay,
    syncRealTime: gfx.syncRealTime,
    autoTime: gfx.autoTime,
    weather: gfx.weather,
    hp: state.hp,
    nitro: state.nitro,
    cash: state.cash,
    bank: state.bank,
    wanted: state.wanted,
    unpaidChallans: police.unpaidCount(),
    vehicle: state.vehicle,
    footSpeed: state.footSpeed,
    camMode: state.camMode,
    pos: activePos,
    heading: state.heading,
    chapter: ch || null,
    sideMission: state.activeSideMission,
    gpsTarget,
    gpsRoadRoute,
    gpsRoadDistance,
    prompt,
    policeUnits,
    bonusCollected: district.bonusCollected,
    bonusCount: district.bonusCollected.size,
    lutLabel: state.currentDayLabel,
    fps: state.fps,
    instances: world.totalInstances + district.totalExtraInstances,
    drawCalls: renderer.info.render.calls
  });
}

window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h); composer.setSize(w, h); bloomPass.setSize(w, h);
});

// Read-only / sandbox diagnostic hook for automated QA verification
window.__KAATTINOPPAM_QA__ = {
  getStats: () => ({
    npcCount: npcs.length,
    visibleNpcs: npcs.filter((n) => n.mesh.visible).length,
    vehicleCount: vehicles.length,
    policeCount: policeUnits.length,
    policeStates: policeUnits.map((p) => p.aiState),
    roundaboutCollider: district.circleColliders?.[0] || null,
    districtBoxColliders: district.colliders?.length || 0,
    worldBoxColliders: world.colliders?.length || 0,
    vehicleOnlyColliders: collisionWorld.vehicleOnlyBoxes.length,
    circleColliders: collisionWorld.circles.length,
    graphNodes: roadGraph.nodes.size,
    graphEdges: roadGraph.edges.size,
    mergedStaticMeshes: district.mergedStaticMeshCount,
    bloomStrength: bloomPass.strength,
    quality: gfx.quality,
    pixelRatio: renderer.getPixelRatio(),
    fps: state.fps,
    rainVisible: weather.nearLines.visible,
    hasMalayalamVoice: audio.hasMalayalamVoice,
    drawCalls: renderer.info.render.calls,
    challans: police.challans.length
  }),
  testCollision: (x, z, r = 1.65, isVehicle = true) => {
    const p = new THREE.Vector3(x, 0, z);
    const res = resolvePointCollisions(p, r, collisionWorld, isVehicle);
    return { hit: res.hit, label: res.label, x: +p.x.toFixed(2), z: +p.z.toFixed(2) };
  },
  testMove: (sx, sz, dx, dz, r = 1.65, isVehicle = true) => {
    const p = new THREE.Vector3(sx, 0, sz);
    const res = moveWithCollisions(p, dx, dz, r, collisionWorld, isVehicle);
    return { hit: res.hit, label: res.label, x: +p.x.toFixed(2), z: +p.z.toFixed(2) };
  },
  findRoute: (ax, az, bx, bz) => {
    const path = roadGraph.findRoute({ x: ax, z: az }, { x: bx, z: bz });
    const val = roadGraph.validateRoute(path, 0.55);
    return { path, valid: val.valid, failures: val.failures };
  },
  setBlockedBetween: (ax, az, bx, bz, blocked = true, radius = 12) => roadGraph.setBlockedBetween(ax, az, bx, bz, blocked, radius),
  clearBlockedEdges: () => roadGraph.clearBlockedEdges(),
  auditAllEdges: (clearance = 0.5) => {
    const bad = [];
    for (const e of roadGraph.edges.values()) {
      const a = roadGraph.nodes.get(e.from), b = roadGraph.nodes.get(e.to);
      const hit = segmentIntersectsVehicleObstacle(a.x, a.z, b.x, b.z, clearance, collisionWorld);
      if (hit) bad.push({ id: e.id, label: e.label, hit: hit.label || hit.kind || 'obstacle' });
    }
    return { total: roadGraph.edges.size, badCount: bad.length, bad };
  },
  auditSpawnedVehicles: () => {
    const bad = [];
    vehicles.forEach((v, idx) => {
      const p = v.mesh.position;
      const res = resolvePointCollisions({ x: p.x, z: p.z }, (v.specs?.radius || 1.6) * 0.6, collisionWorld, true);
      if (res.hit) bad.push({ idx, type: v.type, isAI: !!v.isAI, x: +p.x.toFixed(1), z: +p.z.toFixed(1), hit: res.label });
    });
    return { total: vehicles.length, badCount: bad.length, bad };
  },
  testPedAhead: (vx, vz, heading, px, pz) => {
    const hit = findPedestrianAhead({ x: vx, z: vz }, heading, [{ mesh: { position: { x: px, z: pz } } }], 11.5, 2.6);
    return hit ? { detected: true, dist: +hit.dist.toFixed(2) } : { detected: false };
  },
  vehicleSpecs: () => Object.fromEntries(['auto', 'scooter', 'bullet', 'ambassador', 'bus', 'truck', 'police'].map((t) => {
    const v = vehicles.find((x) => x.type === t);
    return [t, v ? { maxSpeed: v.specs.maxSpeed, accel: v.specs.accel, brake: v.specs.brake, turnRate: v.specs.turnRate, mass: v.specs.mass, leanMax: v.specs.leanMax } : null];
  })),
  getLivePositions: () => ({
    ai: vehicles.filter((v) => v.isAI && !v.isPolice).map((v) => ({ type: v.type, x: +v.mesh.position.x.toFixed(1), z: +v.mesh.position.z.toFixed(1) })),
    police: policeUnits.map((v) => ({ state: v.aiState, x: +v.mesh.position.x.toFixed(1), z: +v.mesh.position.z.toFixed(1) }))
  }),
  getAllBoxes: () => collisionWorld.boxes.slice(0, 120)
};

updateDayNight(0, true);
requestAnimationFrame(animate);
