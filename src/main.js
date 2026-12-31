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
import { STORY_CHAPTERS, UPI_CONTACTS, WORLD_BOUNDS } from './story.js';
import { sampleDayNight } from './cycle.js';
import { PalakkadAudio } from './audio.js';
import { PalakkadUI } from './ui.js';

// =============================================================================
// 1. RENDERER, SCENE, POST-PROCESSING PIPELINE
// =============================================================================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#1e283b', 0.0018);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 1600);
camera.position.set(37.5, 4.2, 29);

const skyMat = createSkyDomeMaterial();
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(920, 32, 20), skyMat);
scene.add(skyDome);

let currentEnvTex = createSkyEnvironment(renderer, 'golden');
scene.environment = currentEnvTex;

const hemiLight = new THREE.HemisphereLight('#8fb0dc', '#2a241f', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffe6b8', 1.85);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 520;
const sBound = 165;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Soft rim light on player so Arjun is ALWAYS clearly readable day & night!
const playerFill = new THREE.PointLight('#fff0d2', 1.6, 12, 1.5);
scene.add(playerFill);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, 0.35, 0.88
);
composer.addPass(bloomPass);
const gradingPass = new ShaderPass(ColorGradingShader);
composer.addPass(gradingPass);

// =============================================================================
// 2. BUILD HUGE PALAKKAD DISTRICT WORLD & ENTITIES
// =============================================================================
const pbr = createPBRLibrary();
const world = buildPalakkadWorld(scene, pbr);
const district = buildExtendedPalakkadDistrict(scene, pbr);
const { vehicles, policeUnits, npcs } = spawnWorldEntities(scene);

const playerMesh = createPlayerMesh();
playerMesh.position.set(45.6, 0.08, 18);
playerMesh.rotation.y = Math.PI;
scene.add(playerMesh);

const audio = new PalakkadAudio();

// =============================================================================
// 3. GAME STATE & 24-HOUR DAY/NIGHT SETTINGS
// =============================================================================
const gfx = {
  autoTime: true,
  monsoon: false,
  bloom: true,
  volumetrics: true,
  reflections: true,
  grading: true,
  instancing: true,
  rain: true,
  bloomStrength: 0.34,
  volumetricIntensity: 0.9,
  exposure: 1.12,
  saturation: 1.10,
  manualExposureOverride: false
};

const state = {
  started: false,
  timeOfDay: 17.42, // Starts at 5:25 PM Golden Hour -> rolls smoothly into Blue-Hour Dusk, Night, Dawn, Noon!
  hp: 100,
  nitro: 100,
  cash: 1250,
  wanted: 0,
  txCount: 0,
  vehicle: null,
  heading: Math.PI,
  footSpeed: 0,
  camMode: 0,
  chapterIdx: 0,
  dialogueQueue: [],
  activeDialogue: null,
  storyComplete: false,
  fps: 60,
  lastEnvPeriod: 'golden',
  currentDayLabel: 'പൊൻവെയിൽ'
};

function updateDayNight(dt, force = false) {
  if (gfx.autoTime && state.started && !force) {
    // 1 game hour ≈ 15 real seconds -> full 24h Palakkad day/night cycle ≈ 6 minutes!
    state.timeOfDay = (state.timeOfDay + dt / 15) % 24;
  }
  const dn = sampleDayNight(state.timeOfDay, gfx.monsoon);
  state.currentDayLabel = dn.nameMl;

  skyMat.uniforms.uTopColor.value.copy(dn.top);
  skyMat.uniforms.uMidColor.value.copy(dn.mid);
  skyMat.uniforms.uHorizonColor.value.copy(dn.hor);
  skyMat.uniforms.uSunColor.value.copy(dn.sunCol);
  skyMat.uniforms.uSunDir.value.copy(dn.sunDir);
  skyMat.uniforms.uSunStrength.value = dn.isDay ? 0.92 : 0.16;
  skyMat.uniforms.uStars.value = dn.stars;

  scene.fog.color.copy(dn.fog);
  scene.fog.density = dn.fogD;

  hemiLight.intensity = dn.hemi;
  hemiLight.color.copy(dn.isDay ? new THREE.Color('#c7ddf5') : new THREE.Color('#5a78a8'));
  sunLight.intensity = dn.sunInt;
  sunLight.color.copy(dn.sunCol);
  sunLight.position.set(dn.sunDir.x * 260, dn.sunDir.y * 260, dn.sunDir.z * 260);

  if (!gfx.manualExposureOverride) {
    gradingPass.uniforms.uExposure.value = dn.exposure;
    gradingPass.uniforms.uSaturation.value = dn.sat;
  } else {
    gradingPass.uniforms.uExposure.value = gfx.exposure;
    gradingPass.uniforms.uSaturation.value = gfx.saturation;
  }
  gradingPass.uniforms.uTemperature.value = dn.temp;

  // Toggle lights, pools, shopfronts & headlights smoothly by time of day!
  world.applyDayNight(dn);
  vehicles.forEach((v) => {
    v.beams.forEach((b) => {
      b.visible = dn.lampLit > 0.12;
      b.material.opacity = 0.12 * dn.lampLit;
    });
  });

  // Refresh PMREM reflection env cleanly only when period shifts (fast!)
  const period = gfx.monsoon ? 'monsoon' : (state.timeOfDay > 7 && state.timeOfDay < 16.5) ? 'golden' : (state.timeOfDay > 16.5 && state.timeOfDay < 18.5) ? 'golden' : 'dusk';
  if (period !== state.lastEnvPeriod && gfx.reflections) {
    state.lastEnvPeriod = period;
    const nextEnv = createSkyEnvironment(renderer, period);
    scene.environment = nextEnv;
    if (currentEnvTex) currentEnvTex.dispose();
    currentEnvTex = nextEnv;
  }
}

// =============================================================================
// 4. UI & STORY CALLBACKS
// =============================================================================
const ui = new PalakkadUI({
  onStart: () => {
    audio.init();
    state.started = true;
    document.getElementById('title-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    world.setBeaconTarget(STORY_CHAPTERS[0].targetPos);
    queueDialogue(STORY_CHAPTERS[0].introDialogue);
  },
  onToggleMute: () => audio.toggleMute(),
  onDialogueNext: () => advanceDialogue(),
  onUPIError: () => audio.playError(),
  onUPIPay: (vpa, amt) => handleUPIPayment(vpa, amt),
  onSetCustomPin: (pin) => {
    ui.showSoundbox('GPS പിൻ സെറ്റ് ചെയ്തു!', `Route pinned on Palakkad Map`);
    if (pin && !STORY_CHAPTERS[state.chapterIdx]) world.setBeaconTarget(pin);
  },
  onFastTravel: (town) => {
    const target = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
    target.set(town.x + 8, target.y, town.z + 8);
    if (state.vehicle) state.vehicle.speed = 0;
    ui.showDistrictBanner(town.ml, town.en);
  },
  onGfxChange: (patch) => {
    Object.assign(gfx, patch);
    if (patch.timeOfDay !== undefined) {
      state.timeOfDay = patch.timeOfDay;
      gfx.manualExposureOverride = false;
      updateDayNight(0, true);
    }
    if (patch.monsoon !== undefined) updateDayNight(0, true);
    if (patch.exposure !== undefined || patch.saturation !== undefined) {
      gfx.manualExposureOverride = true;
    }
    bloomPass.enabled = gfx.bloom;
    bloomPass.strength = gfx.bloomStrength;
    gradingPass.uniforms.uEnabled.value = gfx.grading ? 1.0 : 0.0;
    if (patch.reflections !== undefined) {
      scene.environment = gfx.reflections ? currentEnvTex : null;
    }
  }
});

function queueDialogue(lines) {
  if (!lines || !lines.length) return;
  state.dialogueQueue.push(...lines);
  if (!state.activeDialogue) advanceDialogue();
}

function advanceDialogue() {
  state.activeDialogue = state.dialogueQueue.shift() || null;
  ui.updateDialogue(state.activeDialogue);
}

function creditCash(amt, label, vpa = 'town.council@palpay') {
  state.cash += amt;
  const utr = `PLK${Math.floor(10000000 + Math.random() * 89999999)}`;
  ui.addLedgerEntry('credit', label, vpa, amt, utr);
  ui.showSoundbox(`₹${amt} ലഭിച്ചു!`, `Credited ₹${amt} via PalPay Soundbox`);
  audio.playUPIChime(`${amt} rupees received on PalPay`);
}

function handleUPIPayment(vpa, amt) {
  if (amt > state.cash) {
    audio.playError();
    return { ok: false, msg: 'Insufficient PalPay balance!' };
  }
  state.cash -= amt;
  state.txCount += 1;
  const utr = `PLK${Math.floor(10000000 + Math.random() * 89999999)}`;
  const contact = UPI_CONTACTS.find((c) => c.vpa === vpa);

  if (contact) {
    if (contact.category === 'food') {
      state.hp = Math.min(100, state.hp + 40);
      ui.showSoundbox(`ചായക്കട: ₹${amt} അടച്ചു!`, `Chai & Pazhampori served (+40 HP)`);
    } else if (contact.category === 'repair') {
      if (state.vehicle) state.vehicle.hp = 100;
      state.nitro = 100;
      ui.showSoundbox(`സർവീസ് പൂർത്തിയായി!`, `Full repair & nitro boost!`);
    } else if (contact.category === 'challan') {
      state.wanted = 0;
      ui.showSoundbox(`ഇ-ചലാൻ തീർത്തു!`, `Police Wanted Level cleared!`);
    } else {
      ui.showSoundbox(`₹${amt} അയച്ചു!`, `Paid to ${contact.nameEn}`);
    }
  } else {
    ui.showSoundbox(`₹${amt} അയച്ചു!`, `Paid to ${vpa}`);
  }
  audio.playUPIChime(`Payment of ${amt} rupees successful`);

  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'upi' && ch.triggerVpa === vpa) completeChapter(ch);
  return { ok: true, utr };
}

function completeChapter(ch) {
  audio.playMissionComplete();
  if (ch.reward) setTimeout(() => creditCash(ch.reward, `${ch.titleEn} Reward`), 900);
  if (typeof ch.onCompleteWanted === 'number') state.wanted = ch.onCompleteWanted;
  if (ch.onCompleteFestival) {
    state.timeOfDay = 21.25;
    updateDayNight(0, true);
  }
  if (ch.completeDialogue) queueDialogue(ch.completeDialogue);

  state.chapterIdx += 1;
  if (state.chapterIdx >= STORY_CHAPTERS.length) {
    state.storyComplete = true;
    world.setBeaconTarget(null);
    setTimeout(() => {
      document.getElementById('end-cash').textContent = `₹${state.cash.toLocaleString('en-IN')}`;
      document.getElementById('end-tx').textContent = state.txCount;
      document.getElementById('ending-modal').classList.remove('hidden');
    }, 4200);
  } else {
    world.setBeaconTarget(STORY_CHAPTERS[state.chapterIdx].targetPos);
  }
}

// =============================================================================
// 5. SEATED RIDER POSE (KEEPS ARJUN 100% VISIBLE ON BIKE, AUTO, SEDAN, BUS!)
// =============================================================================
function posePlayerOnVehicle(v, steerInput = 0) {
  const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
  playerMesh.visible = true;

  if (v.type === 'bullet') {
    // Arjun sitting visibly straddling the Royal Cruiser motorcycle saddle!
    playerMesh.position.set(0, 0.24, -0.34);
    playerMesh.rotation.set(0, 0, steerInput * 0.08);
    if (bodyRoot) bodyRoot.rotation.x = 0.22; // sporty forward lean!
    legL.rotation.set(-0.95, 0, 0.34);
    legR.rotation.set(-0.95, 0, -0.34);
    armL.rotation.set(-1.18, 0, -0.18);
    armR.rotation.set(-1.18, 0, 0.18);
  } else if (v.type === 'auto') {
    // Arjun seated visibly inside open Kerala Auto-Rickshaw gripping handlebars!
    playerMesh.position.set(0, 0.18, 0.38);
    playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0.08;
    legL.rotation.set(-1.25, 0, 0.14);
    legR.rotation.set(-1.25, 0, -0.14);
    armL.rotation.set(-1.12, 0, -0.12);
    armR.rotation.set(-1.12, 0, 0.12);
  } else if (v.type === 'bus') {
    playerMesh.position.set(0.55, 1.38, 3.35);
    playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0;
    legL.rotation.set(-1.2, 0, 0.08);
    legR.rotation.set(-1.2, 0, -0.08);
    armL.rotation.set(-0.95, 0, -0.1);
    armR.rotation.set(-0.95, 0, 0.1);
  } else {
    // Ambassador / Police Jeep — seated visibly at the steering wheel!
    playerMesh.position.set(0.36, 0.28, 0.12);
    playerMesh.rotation.set(0, 0, 0);
    if (bodyRoot) bodyRoot.rotation.x = 0;
    legL.rotation.set(-1.25, 0, 0.06);
    legR.rotation.set(-1.25, 0, -0.06);
    armL.rotation.set(-1.05, 0, -0.12);
    armR.rotation.set(-1.05, 0, 0.12);
  }
}

function resetStandingPose() {
  const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
  playerMesh.rotation.set(0, state.heading, 0);
  if (bodyRoot) { bodyRoot.rotation.x = 0; bodyRoot.position.y = 0; }
  legL.rotation.set(0, 0, 0);
  legR.rotation.set(0, 0, 0);
  armL.rotation.set(0, 0, 0);
  armR.rotation.set(0, 0, 0);
  playerMesh.visible = true;
}

// =============================================================================
// 6. INPUT HANDLING
// =============================================================================
const keys = {};
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;

  if (!state.started) {
    if (e.code === 'Enter' || e.code === 'Space') document.getElementById('btn-play').click();
    return;
  }
  if (e.code === 'Enter' && state.activeDialogue) { advanceDialogue(); return; }
  if (e.code === 'KeyU' || e.code === 'Tab') ui.toggleUPI();
  else if (e.code === 'KeyP') ui.toggleMap();
  else if (e.code === 'KeyG') ui.toggleGfx();
  else if (e.code === 'KeyC') state.camMode = (state.camMode + 1) % 2;
  else if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    document.getElementById('hud-audio-icon').textContent = muted ? '🔇' : '🔊';
  } else if (e.code === 'KeyH') {
    audio.playHorn(state.vehicle ? state.vehicle.type : 'auto');
    const origin = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
    npcs.forEach((n) => {
      if (n.speed > 0 && n.mesh.position.distanceTo(origin) < 12) n.mesh.position.y = 0.65;
    });
  } else if (e.code === 'KeyF' || e.code === 'KeyE') {
    handleInteract();
  }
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
      if (act === 'horn') audio.playHorn(state.vehicle ? state.vehicle.type : 'auto');
      if (act === 'upi') ui.toggleUPI();
    });
  }
});

function findNearestVehicle(pos, maxDist = 5.6) {
  let best = null, bestD = maxDist;
  for (const v of vehicles) {
    const d = v.mesh.position.distanceTo(pos);
    if (d < bestD) { best = v; bestD = d; }
  }
  return best;
}

function findNearestUPIStall(pos, maxDist = 14) {
  for (const c of UPI_CONTACTS) {
    if (c.pos && Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z) < maxDist) return c;
  }
  return null;
}

function handleInteract() {
  if (state.vehicle) {
    const v = state.vehicle;
    const exitX = v.mesh.position.x + Math.cos(v.mesh.rotation.y) * (v.type === 'bullet' ? 1.8 : 2.6);
    const exitZ = v.mesh.position.z - Math.sin(v.mesh.rotation.y) * (v.type === 'bullet' ? 1.8 : 2.6);
    scene.add(playerMesh); // Reparent cleanly back to world!
    playerMesh.position.set(exitX, 0.08, exitZ);
    state.heading = v.mesh.rotation.y;
    resetStandingPose();
    v.speed = 0;
    state.vehicle = null;
    return;
  }
  const nearVeh = findNearestVehicle(playerMesh.position, 5.6);
  if (nearVeh) {
    nearVeh.isAI = false;
    state.vehicle = nearVeh;
    nearVeh.mesh.add(playerMesh); // Attach Arjun straight onto bike saddle / driver seat!
    posePlayerOnVehicle(nearVeh, 0);
    state.heading = nearVeh.mesh.rotation.y;
    audio.playHorn(nearVeh.type);
    return;
  }
  const nearStall = findNearestUPIStall(playerMesh.position, 14);
  if (nearStall) {
    ui.selectUPIContact(nearStall.vpa);
    ui.toggleUPI(true);
  }
}

function resolveCollisions(pos, radius) {
  for (const c of world.colliders) {
    const cx = Math.max(c.x - c.hw, Math.min(pos.x, c.x + c.hw));
    const cz = Math.max(c.z - c.hd, Math.min(pos.z, c.z + c.hd));
    const dx = pos.x - cx, dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      pos.x += (dx / dist) * (radius - dist);
      pos.z += (dz / dist) * (radius - dist);
      return true;
    }
  }
  // HUGE open-world Palakkad District boundaries!
  pos.x = Math.max(WORLD_BOUNDS.minX + 10, Math.min(WORLD_BOUNDS.maxX - 10, pos.x));
  pos.z = Math.max(WORLD_BOUNDS.minZ + 10, Math.min(WORLD_BOUNDS.maxZ - 10, pos.z));
  return false;
}

// =============================================================================
// 7. MAIN SIMULATION LOOP
// =============================================================================
let prevTime = performance.now();
let fpsAcc = 0, fpsFrames = 0, walkPhase = 0;
const camTarget = new THREE.Vector3(), camDesired = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now * 0.001;

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.45) { state.fps = Math.round(fpsFrames / fpsAcc); fpsAcc = 0; fpsFrames = 0; }

  skyMat.uniforms.uTime.value = elapsed;
  updateDayNight(dt);
  world.update(elapsed, dt, gfx);

  // Title screen cinematic shot down hero Sultanpet avenue
  if (!state.started) {
    const sway = Math.sin(elapsed * 0.22) * 1.4;
    camera.position.set(38.2 + sway, 3.8 + Math.sin(elapsed * 0.18) * 0.25, 29.5);
    camera.lookAt(43.2 + sway * 0.3, 4.9, -12);
    composer.render();
    return;
  }

  const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const turn = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
  const boost = keys['ShiftLeft'] || keys['ShiftRight'];
  const drift = keys['Space'];

  let activePos = playerMesh.position;
  if (state.vehicle) {
    const v = state.vehicle;
    const sp = v.specs;
    const isBoost = boost && state.nitro > 1 && fwd > 0;
    state.nitro = isBoost ? Math.max(0, state.nitro - dt * 26) : Math.min(100, state.nitro + dt * 15);
    const maxSpd = sp.maxSpeed * (isBoost ? 1.55 : 1.0);
    if (fwd !== 0) v.speed += fwd * sp.accel * (isBoost ? 1.55 : 1.0) * dt;
    else v.speed *= Math.pow(0.18, dt);
    if (drift) v.speed *= Math.pow(0.28, dt);
    v.speed = Math.max(-maxSpd * 0.42, Math.min(maxSpd, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.5);
    const dirSign = v.speed >= 0 ? 1 : -1;
    v.mesh.rotation.y += turn * sp.turnRate * (drift ? 1.38 : 1.0) * speedFactor * dirSign * dt;
    v.mesh.position.x += Math.sin(v.mesh.rotation.y) * v.speed * dt;
    v.mesh.position.z += Math.cos(v.mesh.rotation.y) * v.speed * dt;

    if (resolveCollisions(v.mesh.position, sp.radius)) {
      if (Math.abs(v.speed) > 9) { audio.playBump(); v.hp = Math.max(10, v.hp - 5); }
      v.speed *= -0.3;
    }

    // Subtle motorcycle banking into turns while Arjun visibly stays seated on saddle!
    if (v.type === 'bullet') {
      v.mesh.rotation.z = THREE.MathUtils.lerp(v.mesh.rotation.z, -turn * 0.24 * speedFactor, dt * 8);
    }
    posePlayerOnVehicle(v, turn);
    state.heading = v.mesh.rotation.y;
    activePos = v.mesh.position;
  } else {
    state.nitro = Math.min(100, state.nitro + dt * 18);
    state.footSpeed = (boost ? 12.8 : 7.8) * Math.abs(fwd);
    if (turn !== 0) playerMesh.rotation.y += turn * 2.8 * dt;
    if (fwd !== 0) {
      const move = (boost ? 12.8 : 7.8) * fwd;
      playerMesh.position.x += Math.sin(playerMesh.rotation.y) * move * dt;
      playerMesh.position.z += Math.cos(playerMesh.rotation.y) * move * dt;
      resolveCollisions(playerMesh.position, 0.7);
      walkPhase += dt * (boost ? 13 : 8.5);
    } else walkPhase = 0;

    const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
    legL.rotation.x = Math.sin(walkPhase) * 0.62;
    legR.rotation.x = -Math.sin(walkPhase) * 0.62;
    armL.rotation.x = -Math.sin(walkPhase) * 0.48;
    armR.rotation.x = Math.sin(walkPhase) * 0.48;
    if (bodyRoot) bodyRoot.position.y = fwd !== 0 ? Math.abs(Math.sin(walkPhase)) * 0.055 : Math.sin(elapsed * 2.2) * 0.012;
    state.heading = playerMesh.rotation.y;
    activePos = playerMesh.position;
  }

  // Keep subtle player readability fill light right near Arjun / vehicle
  playerFill.position.set(activePos.x, activePos.y + 3.2, activePos.z);

  // Check bonus district checkpoints across Palakkad!
  district.update(elapsed, activePos, (cp) => {
    audio.playMissionComplete();
    creditCash(cp.reward, `${cp.en} Checkpoint`, 'palakkad.tour@palpay');
  });

  // AI Traffic & Kerala Police Interceptors
  vehicles.forEach((v) => {
    if (v === state.vehicle || !v.isAI) return;
    if (v.isPolice) {
      const flash = Math.sin(elapsed * 14) > 0;
      if (v.mesh.userData.sirenR) v.mesh.userData.sirenR.visible = state.wanted === 0 || flash;
      if (v.mesh.userData.sirenB) v.mesh.userData.sirenB.visible = state.wanted === 0 || !flash;
      if (state.wanted > 0) {
        const dx = activePos.x - v.mesh.position.x, dz = activePos.z - v.mesh.position.z;
        const dist = Math.hypot(dx, dz), targetAng = Math.atan2(dx, dz);
        v.mesh.rotation.y = targetAng;
        if (dist > 5.8) {
          const pSpd = Math.min(20 + state.wanted * 2.5, 29);
          v.mesh.position.x += Math.sin(targetAng) * pSpd * dt;
          v.mesh.position.z += Math.cos(targetAng) * pSpd * dt;
          resolveCollisions(v.mesh.position, 2.1);
        } else {
          state.hp = Math.max(10, state.hp - dt * 10);
          document.getElementById('damage-flash').style.opacity = '0.55';
          setTimeout(() => { document.getElementById('damage-flash').style.opacity = '0'; }, 120);
        }
        return;
      }
    }
    const spd = v.type === 'bus' ? 8.5 : 10.5;
    if (v.axis === 'z') {
      v.mesh.position.z += v.dir * spd * dt;
      if (v.mesh.position.z > 135) v.mesh.position.z = -125;
      if (v.mesh.position.z < -125) v.mesh.position.z = 135;
    } else {
      v.mesh.position.x += v.dir * spd * dt;
      if (v.mesh.position.x > 420) v.mesh.position.x = -320;
      if (v.mesh.position.x < -320) v.mesh.position.x = 420;
    }
  });

  // Update Kerala NPCs
  npcs.forEach((n) => {
    n.mesh.position.y = THREE.MathUtils.lerp(n.mesh.position.y, n.speed === 0 ? 0.22 : 0.18, dt * 6);
    if (n.speed === 0) return;
    if (n.axis === 'z') {
      n.mesh.position.z += n.dir * n.speed * dt;
      if (n.mesh.position.z > 125 || n.mesh.position.z < -118) n.dir *= -1;
      n.mesh.rotation.y = n.dir > 0 ? 0 : Math.PI;
    } else {
      n.mesh.position.x += n.dir * n.speed * dt;
      if (n.mesh.position.x > 125 || n.mesh.position.x < -125) n.dir *= -1;
      n.mesh.rotation.y = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  });

  // Check active story chapter reach trigger
  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'reach') {
    if (Math.hypot(ch.targetPos.x - activePos.x, ch.targetPos.z - activePos.z) < 12) {
      completeChapter(ch);
    }
  }

  // Context prompt
  let prompt = null;
  if (!state.vehicle) {
    const nv = findNearestVehicle(playerMesh.position, 5.6);
    if (nv) prompt = { key: 'F', ml: `${nv.specs.nameMl} ഓടിക്കാം`, en: `Drive ${nv.specs.nameEn}` };
    else {
      const ns = findNearestUPIStall(playerMesh.position, 14);
      if (ns) prompt = { key: 'F / U', ml: `${ns.nameMl} • QR സ്കാൻ`, en: `Pay ${ns.nameEn} (PalPay UPI)` };
    }
  } else {
    prompt = { key: 'F', ml: 'പുറത്തിറങ്ങാം', en: 'Exit Vehicle' };
  }

  // Smooth chase camera
  const camDist = state.vehicle ? (state.camMode === 0 ? (state.vehicle.type === 'bullet' ? 8.8 : 12.2) : 19.5) : (state.camMode === 0 ? 7.6 : 13);
  const camHeight = state.vehicle ? (state.camMode === 0 ? (state.vehicle.type === 'bullet' ? 3.8 : 5.0) : 9.0) : (state.camMode === 0 ? 3.6 : 7.0);
  camDesired.set(
    activePos.x - Math.sin(state.heading) * camDist,
    activePos.y + camHeight,
    activePos.z - Math.cos(state.heading) * camDist
  );
  camera.position.lerp(camDesired, Math.min(1, dt * 6.5));
  camTarget.set(activePos.x, activePos.y + (state.vehicle ? 1.65 : 1.5), activePos.z);
  camera.lookAt(camTarget);

  audio.updateContinuous(dt, state.vehicle ? state.vehicle.speed : 0, state.vehicle ? state.vehicle.type : null, state.wanted);

  renderer.info.reset();
  composer.render();

  ui.updateHUD({
    started: state.started,
    timeOfDay: state.timeOfDay,
    hp: state.hp,
    nitro: state.nitro,
    cash: state.cash,
    wanted: state.wanted,
    vehicle: state.vehicle,
    footSpeed: state.footSpeed,
    pos: activePos,
    heading: state.heading,
    chapter: ch || null,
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
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

updateDayNight(0, true);
requestAnimationFrame(animate);
