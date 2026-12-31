import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

import { createPBRLibrary, createSkyEnvironment } from './textures.js';
import { createSkyDomeMaterial, ColorGradingShader, LUT_PRESETS } from './shaders.js';
import { buildPalakkadWorld, ROAD_COORDS } from './world.js';
import { createPlayerMesh, spawnWorldEntities } from './entities.js';
import { STORY_CHAPTERS, UPI_CONTACTS } from './story.js';
import { PalakkadAudio } from './audio.js';
import { PalakkadUI } from './ui.js';

// =============================================================================
// 1. RENDERER, SCENE, POST-PROCESSING PIPELINE (Bloom + ACES Color Grading)
// =============================================================================
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NoToneMapping; // Handled cleanly inside our ColorGradingPass!
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(LUT_PRESETS.dusk.fogColor, LUT_PRESETS.dusk.fogDensity);

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.2, 1100);
camera.position.set(37.5, 4.2, 29);

// Sky Dome + PMREM Reflections Environment Map
const skyMat = createSkyDomeMaterial();
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(620, 32, 20), skyMat);
scene.add(skyDome);
let currentEnvTex = createSkyEnvironment(renderer, 'dusk');
scene.environment = currentEnvTex;

// Blue-Hour Kerala Twilight Ambient & Subtle Moonlight Directional Key
const hemiLight = new THREE.HemisphereLight('#5c78a8', '#2a241f', 0.78);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#9eb8e2', 0.62);
sunLight.position.set(-140, 62, -165);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 420;
const sBound = 135;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// EffectComposer: Scene -> Restrained Photographic UnrealBloomPass -> Custom ACES ColorGradingPass
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, // crisp restrained strength
  0.35, // tight photographic halo radius
  0.88  // threshold: only lights & glowing signs bloom!
);
composer.addPass(bloomPass);

const gradingPass = new ShaderPass(ColorGradingShader);
composer.addPass(gradingPass);

// =============================================================================
// 2. BUILD PALAKKAD WORLD & ENTITIES
// =============================================================================
const pbr = createPBRLibrary();
const world = buildPalakkadWorld(scene, pbr);
const { vehicles, policeUnits, npcs } = spawnWorldEntities(scene);

const playerMesh = createPlayerMesh();
playerMesh.position.set(45.6, 0.08, 18);
playerMesh.rotation.y = Math.PI;
scene.add(playerMesh);

const audio = new PalakkadAudio();

// =============================================================================
// 3. GAME STATE & GRAPHICS OPTIONS
// =============================================================================
const gfx = {
  lut: 'dusk',
  bloom: true,
  volumetrics: true,
  reflections: true,
  grading: true,
  instancing: true,
  rain: true,
  bloomStrength: 0.34,
  volumetricIntensity: 0.9,
  exposure: 1.16,
  saturation: 1.10
};

const state = {
  started: false,
  hp: 100,
  nitro: 100,
  cash: 1250,
  wanted: 0,
  txCount: 0,
  vehicle: null,
  heading: Math.PI, // facing North straight down the glowing Palakkad avenue!
  footSpeed: 0,
  camMode: 0, // 0 = chase, 1 = wide cinematic
  chapterIdx: 0,
  dialogueQueue: [],
  activeDialogue: null,
  storyComplete: false,
  fps: 60
};

function applyLUT(lutKey) {
  const p = LUT_PRESETS[lutKey] || LUT_PRESETS.dusk;
  gfx.lut = lutKey;
  gfx.exposure = p.exposure;
  gfx.saturation = p.saturation;

  skyMat.uniforms.uTopColor.value.set(p.skyTop);
  skyMat.uniforms.uMidColor.value.set(p.skyMid);
  skyMat.uniforms.uHorizonColor.value.set(p.skyHorizon);
  skyMat.uniforms.uSunColor.value.set(p.sunColor);
  skyMat.uniforms.uSunDir.value.set(...p.sunDir).normalize();
  skyMat.uniforms.uSunStrength.value = p.sunStrength ?? 0.2;
  skyMat.uniforms.uStars.value = p.stars;

  scene.fog.color.set(p.fogColor);
  scene.fog.density = p.fogDensity;

  hemiLight.intensity = p.ambient;
  hemiLight.color.set(lutKey === 'golden' ? '#ffdcb0' : lutKey === 'monsoon' ? '#8ea6bd' : '#5c78a8');
  sunLight.intensity = p.sunIntensity;
  sunLight.color.set(p.sunColor);
  sunLight.position.set(p.sunDir[0] * 220, p.sunDir[1] * 220, p.sunDir[2] * 220);

  gradingPass.uniforms.uExposure.value = p.exposure;
  gradingPass.uniforms.uSaturation.value = p.saturation;
  gradingPass.uniforms.uContrast.value = p.contrast;
  gradingPass.uniforms.uTemperature.value = p.temperature;
  gradingPass.uniforms.uTint.value = p.tint;
  gradingPass.uniforms.uLift.value.set(...p.lift);
  gradingPass.uniforms.uGain.value.set(...p.gain);

  world.applyLUTColors(p, lutKey);

  if (gfx.reflections) {
    const nextEnv = createSkyEnvironment(renderer, lutKey);
    scene.environment = nextEnv;
    if (currentEnvTex) currentEnvTex.dispose();
    currentEnvTex = nextEnv;
  }

  // Sync slider UI
  const rngExp = document.getElementById('rng-exp');
  const rngSat = document.getElementById('rng-sat');
  if (rngExp) { rngExp.value = p.exposure; document.getElementById('val-exp').textContent = p.exposure.toFixed(2); }
  if (rngSat) { rngSat.value = p.saturation; document.getElementById('val-sat').textContent = p.saturation.toFixed(2); }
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
  onGfxChange: (patch) => {
    Object.assign(gfx, patch);
    if (patch.lut) applyLUT(patch.lut);
    bloomPass.enabled = gfx.bloom;
    bloomPass.strength = gfx.bloomStrength;
    gradingPass.uniforms.uEnabled.value = gfx.grading ? 1.0 : 0.0;
    gradingPass.uniforms.uExposure.value = gfx.exposure;
    gradingPass.uniforms.uSaturation.value = gfx.saturation;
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
      ui.showSoundbox(`വർക്ക്ഷോപ്പ്: ₹${amt} ലഭിച്ചു!`, `Vehicle repaired & tuned!`);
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

  // Check if this UPI payment satisfies the active Story Chapter!
  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'upi' && ch.triggerVpa === vpa) {
    completeChapter(ch);
  }
  return { ok: true, utr };
}

function completeChapter(ch) {
  audio.playMissionComplete();
  if (ch.reward) {
    setTimeout(() => creditCash(ch.reward, `${ch.titleEn} Reward`), 900);
  }
  if (typeof ch.onCompleteWanted === 'number') {
    state.wanted = ch.onCompleteWanted;
  }
  if (ch.onCompleteFestival) {
    applyLUT('festival');
    document.querySelectorAll('.lut-btn').forEach((b) => b.classList.toggle('active', b.dataset.lut === 'festival'));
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
// 5. INPUT HANDLING (Keyboard + Mobile Touch Controls)
// =============================================================================
const keys = {};
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  keys[e.code] = true;

  if (!state.started) {
    if (e.code === 'Enter' || e.code === 'Space') document.getElementById('btn-play').click();
    return;
  }
  if (e.code === 'Enter' && state.activeDialogue) {
    advanceDialogue();
    return;
  }
  if (e.code === 'KeyU' || e.code === 'Tab') {
    ui.toggleUPI();
  } else if (e.code === 'KeyG') {
    ui.toggleGfx();
  } else if (e.code === 'KeyC') {
    state.camMode = (state.camMode + 1) % 2;
  } else if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    document.getElementById('hud-audio-icon').textContent = muted ? '🔇' : '🔊';
  } else if (e.code === 'KeyH') {
    audio.playHorn(state.vehicle ? state.vehicle.type : 'auto');
    // Nearby NPCs react gently to the classic horn!
    const origin = state.vehicle ? state.vehicle.mesh.position : playerMesh.position;
    npcs.forEach((n) => {
      if (n.mesh.position.distanceTo(origin) < 12) {
        n.mesh.position.y = 0.65;
      }
    });
  } else if (e.code === 'KeyF' || e.code === 'KeyE') {
    handleInteract();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

// Touch controls wiring
document.querySelectorAll('.tbtn').forEach((btn) => {
  const k = btn.dataset.key;
  const act = btn.dataset.action;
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

function findNearestVehicle(pos, maxDist = 5.4) {
  let best = null, bestD = maxDist;
  for (const v of vehicles) {
    const d = v.mesh.position.distanceTo(pos);
    if (d < bestD) { best = v; bestD = d; }
  }
  return best;
}

function findNearestUPIStall(pos, maxDist = 11.5) {
  for (const c of UPI_CONTACTS) {
    if (!c.pos) continue;
    if (Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z) < maxDist) return c;
  }
  return null;
}

function handleInteract() {
  if (state.vehicle) {
    // Exit vehicle gracefully beside door
    const exitPos = state.vehicle.mesh.position.clone();
    exitPos.x += Math.cos(state.vehicle.mesh.rotation.y) * 2.5;
    exitPos.z -= Math.sin(state.vehicle.mesh.rotation.y) * 2.5;
    playerMesh.position.set(exitPos.x, 0.08, exitPos.z);
    playerMesh.visible = true;
    state.vehicle.speed = 0;
    state.vehicle = null;
    return;
  }
  const nearVeh = findNearestVehicle(playerMesh.position, 5.5);
  if (nearVeh) {
    nearVeh.isAI = false;
    state.vehicle = nearVeh;
    playerMesh.visible = false;
    state.heading = nearVeh.mesh.rotation.y;
    audio.playHorn(nearVeh.type);
    return;
  }
  const nearStall = findNearestUPIStall(playerMesh.position, 11.5);
  if (nearStall) {
    ui.selectUPIContact(nearStall.vpa);
    ui.toggleUPI(true);
  }
}

// AABB collision check against Palakkad landmarks & fort walls
function resolveCollisions(pos, radius) {
  for (const c of world.colliders) {
    const cx = Math.max(c.x - c.hw, Math.min(pos.x, c.x + c.hw));
    const cz = Math.max(c.z - c.hd, Math.min(pos.z, c.z + c.hd));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const push = radius - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
      return true;
    }
  }
  // Keep inside playable Palakkad Valley bounds (don't drive into Malampuzha reservoir)
  pos.x = Math.max(-162, Math.min(162, pos.x));
  pos.z = Math.max(-133, Math.min(162, pos.z));
  return false;
}

// =============================================================================
// 6. MAIN SIMULATION LOOP
// =============================================================================
let prevTime = performance.now();
let fpsAcc = 0, fpsFrames = 0;
let walkPhase = 0;
const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now * 0.001;

  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= 0.45) {
    state.fps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0; fpsFrames = 0;
  }

  skyMat.uniforms.uTime.value = elapsed;
  world.update(elapsed, dt, gfx);

  // Title screen: cinematic low eye-level shot straight down the glowing Palakkad avenue (matching reference!)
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

  // Player Movement (Driving vs On Foot)
  let activePos = playerMesh.position;
  if (state.vehicle) {
    const v = state.vehicle;
    const sp = v.specs;
    const isBoost = boost && state.nitro > 1 && fwd > 0;
    if (isBoost) state.nitro = Math.max(0, state.nitro - dt * 28);
    else state.nitro = Math.min(100, state.nitro + dt * 14);

    const maxSpd = sp.maxSpeed * (isBoost ? 1.48 : 1.0);
    if (fwd !== 0) {
      v.speed += fwd * sp.accel * (isBoost ? 1.55 : 1.0) * dt;
    } else {
      v.speed *= Math.pow(0.18, dt);
    }
    if (drift) v.speed *= Math.pow(0.28, dt);
    v.speed = Math.max(-maxSpd * 0.42, Math.min(maxSpd, v.speed));

    const speedFactor = Math.min(1, Math.abs(v.speed) / 4.5);
    const dirSign = v.speed >= 0 ? 1 : -1;
    v.mesh.rotation.y += turn * sp.turnRate * (drift ? 1.38 : 1.0) * speedFactor * dirSign * dt;

    v.mesh.position.x += Math.sin(v.mesh.rotation.y) * v.speed * dt;
    v.mesh.position.z += Math.cos(v.mesh.rotation.y) * v.speed * dt;

    if (resolveCollisions(v.mesh.position, sp.radius)) {
      if (Math.abs(v.speed) > 9) {
        audio.playBump();
        v.hp = Math.max(10, v.hp - 5);
      }
      v.speed *= -0.3;
    }
    state.heading = v.mesh.rotation.y;
    activePos = v.mesh.position;
    playerMesh.position.copy(v.mesh.position);
  } else {
    state.nitro = Math.min(100, state.nitro + dt * 18);
    const walkSpeed = (boost ? 12.5 : 7.8) * Math.abs(fwd);
    state.footSpeed = walkSpeed;
    if (turn !== 0) playerMesh.rotation.y += turn * 2.8 * dt;
    if (fwd !== 0) {
      const move = (boost ? 12.5 : 7.8) * fwd;
      playerMesh.position.x += Math.sin(playerMesh.rotation.y) * move * dt;
      playerMesh.position.z += Math.cos(playerMesh.rotation.y) * move * dt;
      resolveCollisions(playerMesh.position, 0.7);
      walkPhase += dt * (boost ? 13 : 8.5);
    } else {
      walkPhase = 0;
    }
    const { bodyRoot, legL, legR, armL, armR } = playerMesh.userData;
    legL.rotation.x = Math.sin(walkPhase) * 0.62;
    legR.rotation.x = -Math.sin(walkPhase) * 0.62;
    armL.rotation.x = -Math.sin(walkPhase) * 0.48;
    armR.rotation.x = Math.sin(walkPhase) * 0.48;
    if (bodyRoot) {
      bodyRoot.position.y = fwd !== 0 ? Math.abs(Math.sin(walkPhase)) * 0.055 : Math.sin(elapsed * 2.2) * 0.012;
    }
    state.heading = playerMesh.rotation.y;
    activePos = playerMesh.position;
  }

  // Update AI Traffic & Kerala Police Interceptors
  vehicles.forEach((v) => {
    if (v === state.vehicle || !v.isAI) return;
    if (v.isPolice) {
      // Flash emissive red/blue roof lights
      const flash = Math.sin(elapsed * 14) > 0;
      if (v.mesh.userData.sirenR) v.mesh.userData.sirenR.visible = state.wanted === 0 || flash;
      if (v.mesh.userData.sirenB) v.mesh.userData.sirenB.visible = state.wanted === 0 || !flash;

      if (state.wanted > 0) {
        const dx = activePos.x - v.mesh.position.x;
        const dz = activePos.z - v.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const targetAng = Math.atan2(dx, dz);
        v.mesh.rotation.y = targetAng;
        const pSpd = Math.min(20 + state.wanted * 2.2, 27);
        if (dist > 5.5) {
          v.mesh.position.x += Math.sin(targetAng) * pSpd * dt;
          v.mesh.position.z += Math.cos(targetAng) * pSpd * dt;
          resolveCollisions(v.mesh.position, 2.1);
        } else {
          // Police bump damage!
          state.hp = Math.max(10, state.hp - dt * 10);
          document.getElementById('damage-flash').style.opacity = '0.6';
          setTimeout(() => { document.getElementById('damage-flash').style.opacity = '0'; }, 140);
        }
        return;
      }
    }
    // Regular looping Kerala avenue traffic
    const spd = v.type === 'bus' ? 8.5 : 10.5;
    if (v.axis === 'z') {
      v.mesh.position.z += v.dir * spd * dt;
      if (v.mesh.position.z > 135) v.mesh.position.z = -125;
      if (v.mesh.position.z < -125) v.mesh.position.z = 135;
    } else {
      v.mesh.position.x += v.dir * spd * dt;
      if (v.mesh.position.x > 135) v.mesh.position.x = -135;
      if (v.mesh.position.x < -135) v.mesh.position.x = 135;
    }
  });

  // Update Kerala NPCs walking sidewalks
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

  // Story Waypoint Check ('reach' chapters auto-complete on arrival)
  const ch = STORY_CHAPTERS[state.chapterIdx];
  if (ch && ch.triggerType === 'reach') {
    const d = Math.hypot(ch.targetPos.x - activePos.x, ch.targetPos.z - activePos.z);
    if (d < 9.5) completeChapter(ch);
  }

  // Context Prompt
  let prompt = null;
  if (!state.vehicle) {
    const nv = findNearestVehicle(playerMesh.position, 5.5);
    if (nv) {
      prompt = { key: 'F', ml: `${nv.specs.nameMl} ഓടിക്കാം`, en: `Drive ${nv.specs.nameEn}` };
    } else {
      const ns = findNearestUPIStall(playerMesh.position, 11.5);
      if (ns) prompt = { key: 'F / U', ml: `${ns.nameMl} • QR സ്കാൻ`, en: `Pay ${ns.nameEn} (PalPay UPI)` };
    }
  } else {
    prompt = { key: 'F', ml: 'പുറത്തിറങ്ങാം', en: 'Exit Vehicle' };
  }

  // Smooth Chase Camera
  const camDist = state.vehicle ? (state.camMode === 0 ? 12.2 : 19.5) : (state.camMode === 0 ? 8.2 : 14);
  const camHeight = state.vehicle ? (state.camMode === 0 ? 5.2 : 9.2) : (state.camMode === 0 ? 4.2 : 7.5);
  camDesired.set(
    activePos.x - Math.sin(state.heading) * camDist,
    activePos.y + camHeight,
    activePos.z - Math.cos(state.heading) * camDist
  );
  camera.position.lerp(camDesired, Math.min(1, dt * 6.5));
  camTarget.set(activePos.x, activePos.y + (state.vehicle ? 1.8 : 1.6), activePos.z);
  camera.lookAt(camTarget);

  // Audio continuous update
  audio.updateContinuous(
    dt,
    state.vehicle ? state.vehicle.speed : 0,
    state.vehicle ? state.vehicle.type : null,
    state.wanted
  );

  // Render via EffectComposer (Bloom + ACES Color Grading)
  renderer.info.reset();
  composer.render();

  const lutTimes = { dusk: '19:15', golden: '17:40', monsoon: '18:25', festival: '21:15' };
  ui.updateHUD({
    started: state.started,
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
    lutLabel: LUT_PRESETS[gfx.lut].labelMl,
    timeLabel: lutTimes[gfx.lut] || '19:15',
    fps: state.fps,
    instances: world.totalInstances,
    drawCalls: renderer.info.render.calls
  });
}

// Responsive Resize
window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

applyLUT('dusk');
requestAnimationFrame(animate);
