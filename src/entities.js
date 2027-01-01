import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createMalayalamSignTexture } from './textures.js';
import { ROAD_COORDS } from './world.js';
import { ROLE_ORDER } from './npcs.js';

// Shared soft dark contact-shadow disc texture (grounds every person & vehicle cleanly!)
function createContactShadowTexture() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return new THREE.CanvasTexture(c);
}

const SHADOW_TEX = createContactShadowTexture();

function vehicleBodyBox(width, height, depth, radius = 0.1) {
  const maxRadius = Math.min(width, height, depth) * 0.28;
  return new RoundedBoxGeometry(width, height, depth, 3, Math.min(radius, maxRadius));
}

function addContactShadow(parent, w, d, y = 0.03) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  parent.add(m);
  return m;
}

// =============================================================================
// HIGH-CRAFT ARTICULATED PLAYER CHARACTER: ARJUN (അർജുൻ)
// Properly pivoted hips/shoulders, tapered capsule limbs, collared shirt,
// styled hair, facial features, watch, sneakers, and grounded contact shadow!
// =============================================================================
export function createPlayerMesh() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa66e48, roughness: 0.58, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.66 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.62 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.78 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x2b1b10, roughness: 0.48 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xe5b84b, metalness: 0.85, roughness: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.65 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171311, roughness: 0.72 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x14100d });

  addContactShadow(g, 1.35, 1.15, 0.04);

  // Pelvis / hip root (everything above rides softly with stride bounce!)
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.0;
  g.add(bodyRoot);

  // Belt & waist band
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.195, 0.14, 14), pantMat);
  waist.position.y = 0.96;
  waist.scale.set(1.18, 1, 0.82);
  waist.castShadow = true;
  bodyRoot.add(waist);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.055, 14), beltMat);
  belt.position.y = 0.99;
  belt.scale.set(1.18, 1, 0.84);
  bodyRoot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.03), buckleMat);
  buckle.position.set(0, 0.99, 0.165);
  bodyRoot.add(buckle);

  // Tapered athletic torso (collared Kerala casual shirt)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.195, 0.56, 16), shirtMat);
  torso.position.y = 1.29;
  torso.scale.set(1.16, 1, 0.78);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Crisp folded shirt collar + placket buttons
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 8, 16), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.56, 0.01);
  bodyRoot.add(collar);
  [1.42, 1.31, 1.20].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), shoeMat);
    btn.position.set(0, by, 0.185);
    bodyRoot.add(btn);
  });

  // Neck + Sculpted Head + Styled Hair + Subtle Face
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.57, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.14, 12), skinMat);
  neck.position.y = 0.05;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 16), skinMat);
  head.position.y = 0.23;
  head.scale.set(0.92, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle jaw & nose & ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.065, 8), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, 0.22, 0.155);
  headGroup.add(nose);
  [-0.14, 0.14].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.position.set(ex, 0.22, -0.01);
    headGroup.add(ear);
  });
  // Eyes & eyebrows
  [-0.052, 0.052].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeMat);
    eye.position.set(ex, 0.25, 0.138);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.012, 0.015), hairMat);
    brow.position.set(ex, 0.282, 0.135);
    headGroup.add(eye, brow);
  });
  // Neat short beard stubble shade
  const beard = new THREE.Mesh(
    new THREE.SphereGeometry(0.146, 14, 10, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.36),
    new THREE.MeshStandardMaterial({ color: 0x241a15, roughness: 0.9 })
  );
  beard.position.set(0, 0.215, 0.012);
  beard.scale.set(0.93, 0.98, 0.98);
  headGroup.add(beard);

  // Layered Kerala wavy dark hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.set(0, 0.245, -0.01);
  hairCap.scale.set(0.96, 1.05, 1.02);
  const hairWave = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 10), hairMat);
  hairWave.rotation.z = Math.PI * 0.44;
  hairWave.position.set(0.01, 0.365, 0.085);
  headGroup.add(hairCap, hairWave);
  bodyRoot.add(headGroup);

  // Articulated Shoulder -> Upper/Lower Arms -> Hands + Watch
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.315, 1.50, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 6, 12), shirtMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.28, 6, 12), skinMat);
    forearm.position.set(0, -0.36, 0.02);
    forearm.rotation.x = -0.12;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    hand.position.set(0, -0.54, 0.045);
    pivot.add(sleeve, forearm, hand);
    if (side === -1) {
      // Classic metallic wristwatch on Arjun's left wrist
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.032, 12), buckleMat);
      watch.position.set(0, -0.47, 0.035);
      pivot.add(watch);
    }
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  bodyRoot.add(armL, armR);

  // Articulated Hip -> Thigh -> Shin -> Crisp Sneakers
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.125, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.34, 6, 12), pantMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 12), pantMat);
    shin.position.y = -0.60;
    shin.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.09, 0.26), shoeMat);
    shoe.position.set(0, -0.84, 0.055);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.028, 0.275), soleMat);
    sole.position.set(0, -0.895, 0.055);
    pivot.add(thigh, shin, shoe, sole);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  bodyRoot.add(legL, legR);

  g.userData = { bodyRoot, headGroup, legL, legR, armL, armR, shirtMat };
  return g;
}

// =============================================================================
// AUTHENTIC KERALA NPCs (Naattukar) — Rounded Anatomy, Mundu+Kasavu, Sarees!
// =============================================================================
export function createKeralaNPC(idx) {
  const g = new THREE.Group();
  const styles = [
    { top: 0xfaf7f0, bot: 0xfefdf8, trim: 0xd9a441, type: 'mundu', skin: 0x9b6642 },
    { top: 0x1e40af, bot: 0xfaf7f0, trim: 0xd9a441, type: 'mundu', skin: 0x8a5836 },
    { top: 0x991b1b, bot: 0xf8e7bd, trim: 0xd9a441, type: 'saree', skin: 0x9e6a46 },
    { top: 0x0f766e, bot: 0x0d9488, trim: 0xfde68a, type: 'saree', skin: 0xa8714a },
    { top: 0xb45309, bot: 0xfef3c7, trim: 0xd9a441, type: 'saree', skin: 0x8e5c3a },
    { top: 0x7b6a4e, bot: 0x62543d, trim: 0x262018, type: 'khaki', skin: 0x8c5938 }
  ];
  const st = styles[idx % styles.length];
  const skinMat = new THREE.MeshStandardMaterial({ color: st.skin, roughness: 0.62 });
  const topMat = new THREE.MeshStandardMaterial({ color: st.top, roughness: 0.72 });
  const botMat = new THREE.MeshStandardMaterial({ color: st.bot, roughness: 0.74 });
  const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.45, metalness: st.trim === 0xd9a441 ? 0.45 : 0.05 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.78 });

  addContactShadow(g, 1.15, 1.0, 0.03);

  const root = new THREE.Group();
  g.add(root);

  if (st.type === 'mundu' || st.type === 'saree') {
    // Draped traditional Kerala lower garment + golden Kasavu border!
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(st.type === 'saree' ? 0.175 : 0.195, st.type === 'saree' ? 0.28 : 0.25, 0.88, 14),
      botMat
    );
    drape.position.y = 0.50;
    drape.castShadow = true;
    const kasavu = new THREE.Mesh(
      new THREE.CylinderGeometry(st.type === 'saree' ? 0.27 : 0.242, st.type === 'saree' ? 0.286 : 0.255, 0.08, 14),
      trimMat
    );
    kasavu.position.y = 0.12;
    root.add(drape, kasavu);
  } else {
    // Khaki trousers for auto driver / police
    [-0.1, 0.1].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.62, 6, 10), botMat);
      leg.position.set(lx, 0.44, 0);
      leg.castShadow = true;
      root.add(leg);
    });
  }

  // Torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(st.type === 'saree' ? 0.185 : 0.22, 0.17, 0.50, 14),
    topMat
  );
  torso.position.y = 1.18;
  torso.scale.set(1.12, 1, 0.8);
  torso.castShadow = true;
  root.add(torso);

  // Diagonal Saree Pallu sash across shoulder for women!
  if (st.type === 'saree') {
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.30), trimMat);
    pallu.position.set(-0.04, 1.18, 0.02);
    pallu.rotation.z = -0.45;
    root.add(pallu);
  }

  // Rounded Arms
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 6, 10), st.type === 'khaki' ? topMat : skinMat);
    arm.position.set(side * 0.245, 1.16, 0);
    arm.rotation.z = side * 0.08;
    arm.castShadow = true;
    root.add(arm);
  });

  // Neck + Sculpted Head + Hair (bun + jasmine flower for saree!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.11, 10), skinMat);
  neck.position.y = 1.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.142, 14, 12), skinMat);
  head.position.y = 1.64;
  head.scale.set(0.92, 1.04, 0.98);
  head.castShadow = true;
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat
  );
  hair.position.set(0, 1.66, -0.01);
  root.add(neck, head, hair);

  if (st.type === 'saree') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), hairMat);
    bun.position.set(0, 1.62, -0.155);
    const jasmine = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.018, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.7 })
    );
    jasmine.position.set(0, 1.62, -0.13);
    root.add(bun, jasmine);
  }

  const role = ROLE_ORDER[idx % ROLE_ORDER.length];
  return {
    mesh: g,
    role,
    speed: 1.35 + (idx % 5) * 0.28,
    axis: idx % 2 === 0 ? 'z' : 'x',
    dir: idx % 3 === 0 ? 1 : -1,
    phase: idx * 0.7,
    homeCoord: ROAD_COORDS[idx % ROAD_COORDS.length] + (idx % 2 === 0 ? 8.6 : -8.6),
    homeX: 0,
    homeZ: 0
  };
}

// Subtle Volumetric Headlight Cone Mesh
function addHeadlightBeam(parent, x, y, z, length = 11.5, radius = 2.4) {
  const geo = new THREE.ConeGeometry(radius, length, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, length * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffebc2'),
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  const beam = new THREE.Mesh(geo, mat);
  beam.position.set(x, y, z);
  parent.add(beam);
  return beam;
}

function addWheel(parent, x, y, z, r = 0.42, w = 0.28) {
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, metalness: 0.86, roughness: 0.2 });
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.position.set(x, y, z);
  tire.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, w + 0.03, 12), rimMat);
  rim.rotation.z = Math.PI / 2;
  rim.position.set(x, y, z);
  parent.add(tire, rim);
  return tire;
}

// Detailed Kerala Parked Scooter (instantly adds street authenticity next to Chayakkada!)
export function createKeralaScooter(color = 0x1e293b) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color, metalness: 0.42, roughness: 0.22, clearcoat: 1.0 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 0.8 });
  addContactShadow(g, 1.1, 2.0, 0.03);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.15), bodyMat);
  deck.position.y = 0.36;
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.28), bodyMat);
  apron.position.set(0, 0.68, 0.5);
  apron.rotation.x = -0.18;
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.75), bodyMat);
  rear.position.set(0, 0.62, -0.35);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.68), seatMat);
  seat.position.set(0, 0.84, -0.25);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.1), seatMat);
  handle.position.set(0, 1.06, 0.46);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3d4 }));
  hl.position.set(0, 1.05, 0.54);
  addWheel(g, 0, 0.26, 0.58, 0.26, 0.12);
  addWheel(g, 0, 0.26, -0.56, 0.26, 0.12);
  g.add(deck, apron, rear, seat, handle, hl);
  return g;
}

// =============================================================================
// AUTHENTIC INDIAN / KERALA VEHICLES (Clearcoat Reflections + Contact Shadows!)
// =============================================================================
export function createVehicle(type, opts = {}) {
  const g = new THREE.Group();
  const beams = [];
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c2').multiplyScalar(2.4) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2f2f').multiplyScalar(2.2) });
  const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162230, metalness: 0.28, roughness: 0.06, clearcoat: 1.0, envMapIntensity: 1.9
  });

  let specs = {
    nameMl: 'ഓട്ടോറിക്ഷ',
    nameEn: 'Kerala Auto (KL-09)',
    maxSpeed: 20.5, accel: 12.5, brake: 20, turnRate: 2.35, radius: 1.65, mass: 0.72, leanMax: 0.08
  };

  if (type === 'auto') {
    addContactShadow(g, 2.5, 3.6, 0.04);
    const blackMat = new THREE.MeshPhysicalMaterial({ color: 0x191c20, metalness: 0.38, roughness: 0.22, clearcoat: 1.0 });
    const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xf4b400, metalness: 0.18, roughness: 0.26, clearcoat: 0.9 });
    const chassis = new THREE.Mesh(vehicleBodyBox(1.56, 0.68, 2.7, 0.14), blackMat);
    chassis.position.y = 0.72;
    chassis.castShadow = true;
    const upper = new THREE.Mesh(vehicleBodyBox(1.52, 0.88, 1.92, 0.16), yellowMat);
    upper.position.set(0, 1.48, -0.32);
    upper.castShadow = true;
    // Rounded iconic Kerala auto canopy roof
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 2.35, 14, 1, false, 0, Math.PI), yellowMat);
    roof.rotation.z = Math.PI / 2;
    roof.rotation.y = Math.PI / 2;
    roof.scale.set(1, 0.32, 0.94);
    roof.position.set(0, 1.88, -0.1);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.62, 0.08), glassMat);
    wind.position.set(0, 1.48, 1.12);
    wind.rotation.x = -0.2;
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 0.16), chromeMat);
    bumper.position.set(0, 0.44, 1.42);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), headMat);
    hl.position.set(0, 0.85, 1.42);
    beams.push(addHeadlightBeam(g, 0, 0.85, 1.45, 10.5, 2.2));
    [-0.54, 0.54].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tailMat);
      tl.position.set(tx, 0.78, -1.38);
      g.add(tl);
    });
    addWheel(g, 0, 0.35, 1.05, 0.35, 0.24);
    addWheel(g, -0.78, 0.35, -0.88, 0.35, 0.24);
    addWheel(g, 0.78, 0.35, -0.88, 0.35, 0.24);
    g.add(chassis, upper, roof, wind, bumper, hl);
  } else if (type === 'bus') {
    specs = { nameMl: 'കെ.എസ്.ആർ.ടി.സി ആനവണ്ടി', nameEn: 'Aanavandi Super Fast', maxSpeed: 20, accel: 7.5, brake: 14, turnRate: 1.08, radius: 3.4, mass: 4.0, leanMax: 0.04 };
    addContactShadow(g, 3.8, 9.8, 0.04);
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, metalness: 0.28, roughness: 0.24, clearcoat: 1.0 });
    const creamMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, metalness: 0.16, roughness: 0.28, clearcoat: 0.9 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const lower = new THREE.Mesh(vehicleBodyBox(2.65, 1.35, 8.6, 0.16), redMat);
    lower.position.y = 1.25; lower.castShadow = true;
    const mid = new THREE.Mesh(vehicleBodyBox(2.62, 1.25, 8.55, 0.14), creamMat);
    mid.position.y = 2.5; mid.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 8.5), redMat);
    top.position.y = 3.35;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.69, 0.24, 8.62), stripeMat);
    stripe.position.y = 1.88;
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 0.12), glassMat);
    frontGlass.position.set(0, 2.52, 4.3);
    const bTex = createMalayalamSignTexture('പാലക്കാട് • മലമ്പുഴ', 'SUPER FAST', { bg: '#1c0b0b', border: '#fde047', text: '#fef08a', width: 512, height: 128, lightBox: false });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.52), new THREE.MeshBasicMaterial({ map: bTex }));
    board.position.set(0, 3.3, 4.33);
    [-0.95, 0.95].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), headMat);
      hl.position.set(lx, 0.95, 4.32);
      beams.push(addHeadlightBeam(g, lx, 0.95, 4.35, 14, 2.8));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), tailMat);
      tl.position.set(lx, 0.95, -4.32);
      g.add(hl, tl);
    });
    [[-1.3, 2.6], [1.3, 2.6], [-1.3, -2.4], [1.3, -2.4]].forEach(([wx, wz]) => addWheel(g, wx, 0.58, wz, 0.58, 0.36));
    g.add(lower, mid, top, stripe, frontGlass, board);
  } else if (type === 'bullet') {
    specs = { nameMl: 'ബുള്ളറ്റ് ക്രൂയിസർ', nameEn: 'Royal Cruiser (KL-09)', maxSpeed: 30, accel: 19, brake: 26, turnRate: 2.05, radius: 1.25, mass: 0.65, leanMax: 0.34 };
    addContactShadow(g, 1.3, 2.6, 0.04);
    const tank = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.55, 8, 12),
      new THREE.MeshPhysicalMaterial({ color: opts.color || 0x166534, metalness: 0.52, roughness: 0.16, clearcoat: 1.0 })
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.98, 0.18);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 1.48), chromeMat);
    frame.position.set(0, 0.62, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.82), new THREE.MeshStandardMaterial({ color: 0x26180f }));
    seat.position.set(0, 0.88, -0.44);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.86, 10), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.18, 0.62);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), headMat);
    hl.position.set(0, 0.98, 0.92);
    beams.push(addHeadlightBeam(g, 0, 0.98, 0.95, 11.5, 2.0));
    addWheel(g, 0, 0.4, 0.92, 0.4, 0.16);
    addWheel(g, 0, 0.4, -0.92, 0.4, 0.18);
    g.add(tank, frame, seat, bar, hl);
  } else if (type === 'police') {
    specs = { nameMl: 'കേരള പോലീസ് ജീപ്പ്', nameEn: 'Kerala Police Interceptor', maxSpeed: 31, accel: 16, brake: 24, turnRate: 1.85, radius: 2.1, mass: 1.6, leanMax: 0.06 };
    addContactShadow(g, 3.0, 5.2, 0.04);
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, metalness: 0.22, roughness: 0.22, clearcoat: 1.0 });
    const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, metalness: 0.35, roughness: 0.22, clearcoat: 1.0 });
    const body = new THREE.Mesh(vehicleBodyBox(2.02, 0.92, 4.3, 0.16), whiteMat);
    body.position.y = 0.9; body.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.28, 4.32), blueMat);
    band.position.y = 0.88;
    const cabin = new THREE.Mesh(vehicleBodyBox(1.88, 0.82, 2.35, 0.15), whiteMat);
    cabin.position.set(0, 1.72, -0.18); cabin.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 0.1), glassMat);
    wind.position.set(0, 1.7, 1.0);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2233').multiplyScalar(2.6) }));
    barR.position.set(-0.34, 2.24, -0.1);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2288ff').multiplyScalar(2.6) }));
    barB.position.set(0.34, 2.24, -0.1);
    g.userData.sirenR = barR; g.userData.sirenB = barB;
    [-0.74, 0.74].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.1), headMat);
      hl.position.set(lx, 0.95, 2.18);
      beams.push(addHeadlightBeam(g, lx, 0.95, 2.2, 13, 2.4));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.1), tailMat);
      tl.position.set(lx, 0.95, -2.18);
      g.add(hl, tl);
    });
    [[-1.0, 1.38], [1.0, 1.38], [-1.0, -1.35], [1.0, -1.35]].forEach(([wx, wz]) => addWheel(g, wx, 0.48, wz, 0.48, 0.3));
    g.add(body, band, cabin, wind, barR, barB);
  } else if (type === 'truck') {
    specs = { nameMl: 'ദേശീയപാത ലോറി', nameEn: 'Indian Cargo Truck (KL-09)', maxSpeed: 18, accel: 6.2, brake: 12, turnRate: 0.98, radius: 3.3, mass: 4.5, fuelBurn: 0.42, regNo: 'KL-09-T-4490', leanMax: 0.03 };
    addContactShadow(g, 3.8, 9.6, 0.04);
    const cabMat = new THREE.MeshPhysicalMaterial({ color: 0xea580c, metalness: 0.25, roughness: 0.28, clearcoat: 0.9 });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
    const cab = new THREE.Mesh(vehicleBodyBox(2.55, 2.35, 2.45, 0.18), cabMat);
    cab.position.set(0, 1.8, 2.9); cab.castShadow = true;
    const cargo = new THREE.Mesh(vehicleBodyBox(2.62, 2.4, 5.9, 0.12), cargoMat);
    cargo.position.set(0, 2.05, -1.4); cargo.castShadow = true;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.55, 8.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    frame.position.y = 0.8;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.1), glassMat);
    wind.position.set(0, 2.25, 4.14);
    [-0.95, 0.95].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.1), headMat);
      hl.position.set(lx, 1.0, 4.15);
      beams.push(addHeadlightBeam(g, lx, 1.0, 4.18, 14, 2.8));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.1), tailMat);
      tl.position.set(lx, 1.0, -4.38);
      g.add(hl, tl);
    });
    [[-1.25, 2.8], [1.25, 2.8], [-1.25, -2.5], [1.25, -2.5]].forEach(([wx, wz]) => addWheel(g, wx, 0.58, wz, 0.58, 0.36));
    g.add(cab, cargo, frame, wind);
  } else if (type === 'scooter') {
    specs = { nameMl: 'കേരള സ്കൂട്ടർ', nameEn: 'City Scooter (KL-09)', maxSpeed: 22, accel: 14, brake: 22, turnRate: 2.35, radius: 1.1, mass: 0.52, fuelBurn: 0.14, regNo: 'KL-09-S-2218', leanMax: 0.28 };
    addContactShadow(g, 1.1, 2.0, 0.04);
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: opts.color || 0x0f766e, metalness: 0.42, roughness: 0.22, clearcoat: 1.0 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.15), bodyMat); deck.position.y = 0.36;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.28), bodyMat); apron.position.set(0, 0.68, 0.5); apron.rotation.x = -0.18;
    const rear = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.4, 0.75), bodyMat); rear.position.set(0, 0.62, -0.35);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.68), new THREE.MeshStandardMaterial({ color: 0x1a1816 })); seat.position.set(0, 0.84, -0.25);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.1), chromeMat); bar.position.set(0, 1.06, 0.46);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headMat); hl.position.set(0, 1.05, 0.54);
    beams.push(addHeadlightBeam(g, 0, 1.02, 0.58, 9.5, 1.8));
    addWheel(g, 0, 0.26, 0.58, 0.26, 0.12); addWheel(g, 0, 0.26, -0.56, 0.26, 0.12);
    g.add(deck, apron, rear, seat, bar, hl);
  } else {
    specs = { nameMl: 'അംബാസഡർ ക്ലാസിക്', nameEn: 'Ambassador Classic (KL-09)', maxSpeed: 28, accel: 13.5, brake: 22, turnRate: 1.75, radius: 2.05, mass: 1.4, fuelBurn: 0.28, regNo: 'KL-09-AP-1408', leanMax: 0.055 };
    addContactShadow(g, 2.9, 5.2, 0.04);
    const paint = new THREE.MeshPhysicalMaterial({
      color: opts.color || 0xf4eee2, metalness: 0.34, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.75
    });
    const body = new THREE.Mesh(vehicleBodyBox(1.94, 0.74, 4.3, 0.15), paint);
    body.position.y = 0.76; body.castShadow = true;
    const cabin = new THREE.Mesh(vehicleBodyBox(1.66, 0.68, 2.2, 0.15), paint);
    cabin.position.set(0, 1.42, -0.15); cabin.castShadow = true;
    const roofCap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.15, 12, 1, false, 0, Math.PI), paint);
    roofCap.rotation.z = Math.PI / 2; roofCap.rotation.y = Math.PI / 2;
    roofCap.scale.set(1, 0.18, 0.97); roofCap.position.set(0, 1.74, -0.15);
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.15, 0.18), chromeMat); bumperF.position.set(0, 0.48, 2.2);
    const bumperR = bumperF.clone(); bumperR.position.z = -2.2;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.08), glassMat); wind.position.set(0, 1.42, 0.97); wind.rotation.x = -0.25;
    [-0.72, 0.72].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), headMat); hl.position.set(lx, 0.8, 2.16);
      beams.push(addHeadlightBeam(g, lx, 0.8, 2.2, 13, 2.3));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), tailMat); tl.position.set(lx, 0.8, -2.16);
      g.add(hl, tl);
    });
    [[-0.98, 1.35], [0.98, 1.35], [-0.98, -1.35], [0.98, -1.35]].forEach(([wx, wz]) => addWheel(g, wx, 0.44, wz, 0.44, 0.28));
    g.add(body, cabin, roofCap, bumperF, bumperR, wind);
  }

  // Amber Left/Right Turn Indicator Blinkers on every vehicle!
  const indMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffaa00').multiplyScalar(2.4) });
  const indL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), indMat);
  const indR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), indMat);
  const indW = type === 'bullet' || type === 'scooter' ? 0.36 : 0.82;
  indL.position.set(-indW, 0.85, type === 'bus' || type === 'truck' ? 4.2 : 1.4);
  indR.position.set(indW, 0.85, type === 'bus' || type === 'truck' ? 4.2 : 1.4);
  indL.visible = false; indR.visible = false;
  g.add(indL, indR);
  g.userData.indL = indL; g.userData.indR = indR;

  return {
    type, mesh: g, beams, specs: { mass: 1.2, brake: 20, leanMax: 0.06, fuelBurn: 0.25, regNo: 'KL-09-AP-1408', ...specs },
    speed: 0, steerSmooth: 0, hp: 100, fuel: 100, heat: 0,
    isAI: !!opts.isAI, isPolice: type === 'police',
    aiState: 'patrol', homeX: 0, homeZ: 0, patrolTimer: 0,
    axis: opts.axis || 'z', dir: opts.dir || 1, laneCoord: opts.laneCoord ?? 40
  };
}

export function spawnWorldEntities(scene) {
  const vehicles = [];
  [
    { type: 'auto', x: 43.2, z: 14, rotY: Math.PI },
    { type: 'ambassador', x: 35.8, z: -12, rotY: 0, color: 0xf4eee2 },
    { type: 'bullet', x: 47.4, z: 10.5, rotY: -Math.PI * 0.42, color: 0x065f46 },
    { type: 'scooter', x: 46.8, z: 4.5, rotY: Math.PI, color: 0x1d4ed8 },
    { type: 'bus', x: 118, z: 138, rotY: 0 },
    { type: 'bus', x: 136, z: 138, rotY: Math.PI },
    { type: 'truck', x: 440, z: -64, rotY: Math.PI / 2 },
    { type: 'truck', x: 760, z: -115, rotY: -Math.PI / 2 },
    { type: 'police', x: -58, z: -16, rotY: Math.PI / 2 },
    { type: 'ambassador', x: -55, z: -248, rotY: Math.PI, color: 0x7f1d1d },
    { type: 'auto', x: -120, z: 58, rotY: 0 },
    { type: 'ambassador', x: 90, z: -175, rotY: Math.PI / 2, color: 0x1e3a5f }
  ].forEach((p) => {
    const v = createVehicle(p.type, { color: p.color });
    v.mesh.position.set(p.x, 0, p.z);
    v.mesh.rotation.y = p.rotY;
    scene.add(v.mesh);
    vehicles.push(v);
  });

  // Row of neatly parked Kerala scooters along Chayakkada sidewalk
  [0x1e293b, 0x991b1b, 0x0f766e, 0xd97706].forEach((col, i) => {
    const sc = createKeralaScooter(col);
    sc.position.set(48.6, 0.22, -7.2 - i * 1.45);
    sc.rotation.y = -Math.PI * 0.46;
    scene.add(sc);
  });

  const addSeatedDriver = (v, shirtHex = 0x7b6a4e) => {
    const drv = new THREE.Group();
    const sMat = new THREE.MeshStandardMaterial({ color: 0x8f5b3a, roughness: 0.65 });
    const tMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
    const hMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.8 });
    const yBase = v.type === 'bus' ? 1.8 : v.type === 'truck' ? 1.55 : v.type === 'auto' ? 0.92 : v.type === 'police' ? 1.12 : 0.96;
    const zOff = v.type === 'bus' ? 3.55 : v.type === 'truck' ? 3.2 : v.type === 'auto' ? 0.25 : 0.22;
    const xOff = (v.type === 'bus' || v.type === 'truck') ? 0.55 : v.type === 'auto' ? 0 : 0.36;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.24), tMat);
    torso.position.set(xOff, yBase + 0.22, zOff);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), sMat);
    head.position.set(xOff, yBase + 0.56, zOff);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hMat);
    hair.position.set(xOff, yBase + 0.58, zOff);
    drv.add(torso, head, hair);
    v.mesh.add(drv);
  };

  // All AI traffic spawns on VERIFIED RoadGraph segments (zero spawns on z=0 inside Fort or inside buildings!)
  const aiTrafficSpawns = [
    { type: 'auto', x: -40, z: -80, rotY: 0 },           // Fort Perimeter W
    { type: 'bus', x: 40, z: 85, rotY: Math.PI },        // Sultanpet Ave S (outside Fort)
    { type: 'ambassador', x: -10, z: -40, rotY: Math.PI / 2, color: 0x14532d }, // Fort Perimeter N
    { type: 'auto', x: 10, z: 40, rotY: -Math.PI / 2 },  // Fort Perimeter S
    { type: 'ambassador', x: -120, z: 20, rotY: 0, color: 0xfef3c7 }, // Town Grid W
    { type: 'auto', x: -20, z: -120, rotY: Math.PI / 2 }, // Town Grid N
    { type: 'bus', x: 230, z: 4, rotY: -Math.PI / 2 },   // NH-544 Kalmandapam highway
    { type: 'truck', x: 580, z: -90, rotY: -Math.PI / 2 }, // NH-544 Kanjikode highway
    { type: 'auto', x: 40, z: -85, rotY: Math.PI },      // Sultanpet Ave N
    { type: 'scooter', x: 40, z: -22, rotY: 0, color: 0x0f766e }, // Sultanpet Ave N (outside roundabout)
    { type: 'bullet', x: -60, z: -150, rotY: Math.PI / 2, color: 0x166534 }, // Town Ring N
    { type: 'ambassador', x: 20, z: 145, rotY: -Math.PI / 2, color: 0x7f1d1d }, // Town Ring S
    { type: 'auto', x: -120, z: -80, rotY: Math.PI },    // Town Grid W
    { type: 'bus', x: 380, z: -48, rotY: Math.PI / 2 }   // NH-544 Chandranagar highway
  ];
  aiTrafficSpawns.forEach((ts) => {
    const v = createVehicle(ts.type, { ...ts, isAI: true });
    addSeatedDriver(v, ts.type === 'bus' ? 0x1d4ed8 : ts.type === 'truck' ? 0xea580c : ts.type === 'auto' ? 0x7b6a4e : 0xfaf7f0);
    v.mesh.position.set(ts.x, 0, ts.z);
    v.mesh.rotation.y = ts.rotY;
    v.route = [];
    v.routeIdx = 0;
    v.curNodeId = null;
    v.prevNodeId = null;
    v.yieldTimer = 0;
    v.repathTimer = 0;
    scene.add(v.mesh);
    vehicles.push(v);
  });

  const policeUnits = [];
  [[-40, -120], [120, 40], [295, -24], [-140, 145]].forEach(([px, pz]) => {
    const pv = createVehicle('police', { isAI: true });
    addSeatedDriver(pv, 0x8f7e5b);
    pv.mesh.position.set(px, 0, pz);
    pv.homeX = px; pv.homeZ = pz;
    pv.route = [];
    pv.routeIdx = 0;
    pv.curNodeId = null;
    pv.prevNodeId = null;
    pv.yieldTimer = 0;
    pv.repathTimer = 0;
    pv.aiState = 'patrol';
    scene.add(pv.mesh);
    vehicles.push(pv);
    policeUnits.push(pv);
  });

  const npcs = [];
  const addRoleNpc = (x, z, role, idx, speed = 0, axis = 'z') => {
    const n = createKeralaNPC(idx);
    n.role = role;
    n.mesh.position.set(x, 0.22, z);
    n.homeX = x; n.homeZ = z;
    n.speed = speed;
    n.axis = axis;
    n.mesh.rotation.y = idx * 0.9;
    scene.add(n.mesh);
    npcs.push(n);
    return n;
  };

  // Town walking pedestrians
  for (let i = 0; i < 36; i++) {
    const npc = createKeralaNPC(i);
    if (i < 3) {
      npc.role = i === 0 ? 'vendor' : i === 1 ? 'shopkeeper' : 'auto_driver';
      npc.mesh.position.set(48.8, 0.22, 1.8 + i * 2.2);
      npc.mesh.rotation.y = -Math.PI * 0.4;
      npc.speed = 0;
    } else if (npc.axis === 'z') {
      npc.mesh.position.set(npc.homeCoord, 0.2, ((i * 23) % 230) - 115);
    } else {
      npc.mesh.position.set(((i * 29) % 230) - 115, 0.2, npc.homeCoord);
    }
    npc.homeX = npc.mesh.position.x; npc.homeZ = npc.mesh.position.z;
    scene.add(npc.mesh);
    npcs.push(npc);
  }

  // Palakkad Fort Interior Courtyard Tourists & Guards!
  [[-10, -8, 'tourist'], [8, -10, 'tourist'], [6, 9, 'elderly'], [-8, 10, 'student'], [0, 2, 'tourist'], [14, -4, 'police']].forEach(([x, z, r], i) => {
    addRoleNpc(x, z, r, 40 + i, i % 2 === 0 ? 1.15 : 0, i % 2 === 0 ? 'x' : 'z');
  });

  // Kalpathy Heritage Village Residents & Elders!
  [[-42, -252, 'resident'], [-68, -258, 'elderly'], [-44, -276, 'resident'], [-66, -280, 'resident'], [-55, -245, 'vendor'], [-50, -290, 'tourist']].forEach(([x, z, r], i) => {
    addRoleNpc(x, z, r, 50 + i, i < 4 ? 1.1 : 0, 'z');
  });

  // Malampuzha Dam & Gardens Visitors!
  [[320, -552, 'tourist'], [342, -558, 'student'], [365, -554, 'vendor'], [382, -548, 'tourist'], [350, -568, 'elderly'], [330, -572, 'resident']].forEach(([x, z, r], i) => {
    addRoleNpc(x, z, r, 60 + i, i % 2 === 0 ? 1.2 : 0, 'x');
  });

  // Victoria College Students, KSRTC Stand Passengers, Sultanpet Shopkeepers & Police HQ!
  [
    [-8, -128, 'student'], [-16, -138, 'student'], [-4, -142, 'student'],
    [118, 136, 'auto_driver'], [128, 140, 'vendor'], [134, 132, 'resident'], [114, 144, 'student'],
    [52, -10, 'shopkeeper'], [52, -26, 'shopkeeper'], [28, -16, 'vendor'], [28, 18, 'shopkeeper'],
    [-54, -22, 'police'], [-68, -18, 'police'], [92, -112, 'resident'], [104, -56, 'shopkeeper']
  ].forEach(([x, z, r], i) => addRoleNpc(x, z, r, 70 + i, 0, 'z'));

  return { vehicles, policeUnits, npcs };
}
