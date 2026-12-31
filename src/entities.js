import * as THREE from 'three';
import { createMalayalamSignTexture } from './textures.js';
import { ROAD_COORDS } from './world.js';

// Build Player Character: Arjun (അർജുൻ)
export function createPlayerMesh() {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa8714a, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });
  const munduMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181412, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.36), shirtMat);
  torso.position.y = 1.25;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), skinMat);
  head.position.y = 1.9;
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.94;

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 0.24), munduMat);
  legL.position.set(-0.18, 0.45, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.18;

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.18), skinMat);
  armL.position.set(-0.46, 1.22, 0);
  const armR = armL.clone();
  armR.position.x = 0.46;

  g.add(torso, head, hair, legL, legR, armL, armR);
  g.userData = { legL, legR, armL, armR };
  return g;
}

// Helper: Volumetric Headlight Cone Mesh
function addHeadlightBeam(parent, x, y, z, length = 11, radius = 2.6) {
  const geo = new THREE.ConeGeometry(radius, length, 16, 1, true);
  geo.rotateX(Math.PI / 2);
  geo.translate(0, 0, length * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffe5a8'),
    transparent: true,
    opacity: 0.14,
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
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.82, roughness: 0.25 });
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.position.set(x, y, z);
  tire.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.52, r * 0.52, w + 0.03, 10), rimMat);
  rim.rotation.z = Math.PI / 2;
  rim.position.set(x, y, z);
  parent.add(tire, rim);
  return tire;
}

// Build Authentic Indian / Kerala Vehicles with Physical Clearcoat Reflections + Bloom Lights!
export function createVehicle(type, opts = {}) {
  const g = new THREE.Group();
  const beams = [];
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c2').multiplyScalar(2.8) });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2f2f').multiplyScalar(2.6) });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e2c3a,
    metalness: 0.25,
    roughness: 0.08,
    transmission: 0.15,
    clearcoat: 1.0,
    envMapIntensity: 1.8
  });

  let specs = {
    nameMl: 'ഓട്ടോറിക്ഷ',
    nameEn: 'Kerala Auto (KL-09)',
    maxSpeed: 29,
    accel: 24,
    turnRate: 2.85,
    radius: 1.65
  };

  if (type === 'auto') {
    const blackMat = new THREE.MeshPhysicalMaterial({
      color: 0x1b1d20, metalness: 0.35, roughness: 0.28, clearcoat: 1.0, clearcoatRoughness: 0.08
    });
    const yellowMat = new THREE.MeshPhysicalMaterial({
      color: 0xf5b800, metalness: 0.18, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.12
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.72, 2.75), blackMat);
    chassis.position.y = 0.72;
    chassis.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.92, 1.95), yellowMat);
    upper.position.set(0, 1.5, -0.32);
    upper.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 2.35), yellowMat);
    roof.position.set(0, 2.02, -0.1);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.65, 0.1), glassMat);
    wind.position.set(0, 1.5, 1.15);
    wind.rotation.x = -0.22;

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), headMat);
    hl.position.set(0, 0.85, 1.42);
    beams.push(addHeadlightBeam(g, 0, 0.85, 1.45, 9.5, 2.2));
    [-0.55, 0.55].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tailMat);
      tl.position.set(tx, 0.78, -1.4);
      g.add(tl);
    });
    // Iconic 3-wheel layout
    addWheel(g, 0, 0.35, 1.05, 0.35, 0.24);
    addWheel(g, -0.78, 0.35, -0.88, 0.35, 0.24);
    addWheel(g, 0.78, 0.35, -0.88, 0.35, 0.24);
    g.add(chassis, upper, roof, wind, hl);
  } else if (type === 'bus') {
    // Iconic Kerala KSRTC "Aanavandi" red & cream Super Fast!
    specs = {
      nameMl: 'കെ.എസ്.ആർ.ടി.സി ആനവണ്ടി',
      nameEn: 'Aanavandi Super Fast',
      maxSpeed: 24,
      accel: 12,
      turnRate: 1.45,
      radius: 3.4
    };
    const redMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c, metalness: 0.28, roughness: 0.26, clearcoat: 1.0, clearcoatRoughness: 0.1
    });
    const creamMat = new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7, metalness: 0.18, roughness: 0.3, clearcoat: 0.9
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.35, 8.6), redMat);
    lower.position.y = 1.25;
    lower.castShadow = true;
    const mid = new THREE.Mesh(new THREE.BoxGeometry(2.62, 1.25, 8.55), creamMat);
    mid.position.y = 2.5;
    mid.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 8.5), redMat);
    top.position.y = 3.35;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.69, 0.24, 8.62), stripeMat);
    stripe.position.y = 1.88;
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.05, 0.12), glassMat);
    frontGlass.position.set(0, 2.52, 4.3);

    // Glowing Malayalam Destination Board
    const bTex = createMalayalamSignTexture('പാലക്കാട് • മലമ്പുഴ', 'SUPER FAST', {
      bg: '#1c0b0b', border: '#fde047', text: '#fef08a', width: 512, height: 128
    });
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 0.52),
      new THREE.MeshBasicMaterial({ map: bTex })
    );
    board.position.set(0, 3.3, 4.33);

    [-0.95, 0.95].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), headMat);
      hl.position.set(lx, 0.95, 4.32);
      g.add(hl);
      beams.push(addHeadlightBeam(g, lx, 0.95, 4.35, 14, 2.8));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), tailMat);
      tl.position.set(lx, 0.95, -4.32);
      g.add(tl);
    });
    [[-1.3, 2.6], [1.3, 2.6], [-1.3, -2.4], [1.3, -2.4]].forEach(([wx, wz]) => addWheel(g, wx, 0.58, wz, 0.58, 0.36));
    g.add(lower, mid, top, stripe, frontGlass, board);
  } else if (type === 'bullet') {
    specs = {
      nameMl: 'ബുള്ളറ്റ് ക്രൂയിസർ',
      nameEn: 'Royal Cruiser (KL-09)',
      maxSpeed: 38,
      accel: 34,
      turnRate: 3.1,
      radius: 1.25
    };
    const chrome = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.12 });
    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.95),
      new THREE.MeshPhysicalMaterial({ color: opts.color || 0x166534, metalness: 0.5, roughness: 0.18, clearcoat: 1.0 })
    );
    tank.position.set(0, 0.98, 0.2);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.45, 1.5), chrome);
    frame.position.set(0, 0.62, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.85), new THREE.MeshStandardMaterial({ color: 0x291a10 }));
    seat.position.set(0, 0.88, -0.42);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.86, 8), chrome);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.18, 0.62);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headMat);
    hl.position.set(0, 0.98, 0.92);
    beams.push(addHeadlightBeam(g, 0, 0.98, 0.95, 11, 1.9));
    addWheel(g, 0, 0.4, 0.92, 0.4, 0.16);
    addWheel(g, 0, 0.4, -0.92, 0.4, 0.18);
    g.add(tank, frame, seat, bar, hl);
  } else if (type === 'police') {
    specs = {
      nameMl: 'കേരള പോലീസ് ജീപ്പ്',
      nameEn: 'Kerala Police Interceptor',
      maxSpeed: 33,
      accel: 26,
      turnRate: 2.55,
      radius: 2.1
    };
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, metalness: 0.2, roughness: 0.24, clearcoat: 1.0 });
    const blueMat = new THREE.MeshPhysicalMaterial({ color: 0x1e3a8a, metalness: 0.35, roughness: 0.24, clearcoat: 1.0 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.92, 4.3), whiteMat);
    body.position.y = 0.9;
    body.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.28, 4.32), blueMat);
    band.position.y = 0.88;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.82, 2.35), whiteMat);
    cabin.position.set(0, 1.72, -0.18);
    cabin.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 0.1), glassMat);
    wind.position.set(0, 1.7, 1.0);
    const barR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2233').multiplyScalar(3.2) }));
    barR.position.set(-0.34, 2.24, -0.1);
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2288ff').multiplyScalar(3.2) }));
    barB.position.set(0.34, 2.24, -0.1);
    g.userData.sirenR = barR;
    g.userData.sirenB = barB;
    [-0.74, 0.74].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.1), headMat);
      hl.position.set(lx, 0.95, 2.18);
      g.add(hl);
      beams.push(addHeadlightBeam(g, lx, 0.95, 2.2, 12.5, 2.4));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.1), tailMat);
      tl.position.set(lx, 0.95, -2.18);
      g.add(tl);
    });
    [[-1.0, 1.38], [1.0, 1.38], [-1.0, -1.35], [1.0, -1.35]].forEach(([wx, wz]) => addWheel(g, wx, 0.48, wz, 0.48, 0.3));
    g.add(body, band, cabin, wind, barR, barB);
  } else {
    // Classic Kerala Ambassador Sedan (അംബാസഡർ)
    specs = {
      nameMl: 'അംബാസഡർ ക്ലാസിക്',
      nameEn: 'Ambassador Classic (KL-09)',
      maxSpeed: 34,
      accel: 25,
      turnRate: 2.35,
      radius: 2.05
    };
    const paint = new THREE.MeshPhysicalMaterial({
      color: opts.color || 0xf3ead8,
      metalness: 0.32,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.65
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.76, 4.3), paint);
    body.position.y = 0.76;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.7, 2.25), paint);
    cabin.position.set(0, 1.44, -0.15);
    cabin.castShadow = true;
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.1), glassMat);
    wind.position.set(0, 1.42, 0.98);
    wind.rotation.x = -0.25;
    [-0.72, 0.72].forEach((lx) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), headMat);
      hl.position.set(lx, 0.8, 2.16);
      g.add(hl);
      beams.push(addHeadlightBeam(g, lx, 0.8, 2.2, 12, 2.3));
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), tailMat);
      tl.position.set(lx, 0.8, -2.16);
      g.add(tl);
    });
    [[-0.98, 1.35], [0.98, 1.35], [-0.98, -1.35], [0.98, -1.35]].forEach(([wx, wz]) => addWheel(g, wx, 0.44, wz, 0.44, 0.28));
    g.add(body, cabin, wind);
  }

  return {
    type,
    mesh: g,
    beams,
    specs,
    speed: 0,
    hp: 100,
    isAI: !!opts.isAI,
    isPolice: type === 'police',
    axis: opts.axis || 'z',
    dir: opts.dir || 1,
    laneCoord: opts.laneCoord ?? 40
  };
}

// Create Indianised Kerala NPCs (Mundu + shirt, Kasavu/colorful sarees, khaki auto drivers!)
export function createKeralaNPC(idx) {
  const g = new THREE.Group();
  const styles = [
    { top: 0xffffff, bot: 0xfef3c7, isSaree: false }, // Mundu & crisp white shirt
    { top: 0x0f766e, bot: 0xfdf8ee, isSaree: false }, // Teal shirt & mundu
    { top: 0xb91c1c, bot: 0xfde68a, isSaree: true },  // Kerala kasavu/maroon saree
    { top: 0x1d4ed8, bot: 0x0ea5e9, isSaree: true },  // Blue saree
    { top: 0xd97706, bot: 0xfef3c7, isSaree: true },  // Gold festival saree
    { top: 0x78674e, bot: 0x5c4f3b, isSaree: false }  // Khaki auto driver / officer
  ];
  const st = styles[idx % styles.length];
  const skinMat = new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x9b6642 : 0x845232, roughness: 0.7 });
  const topMat = new THREE.MeshStandardMaterial({ color: st.top, roughness: 0.75 });
  const botMat = new THREE.MeshStandardMaterial({ color: st.bot, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x151210, roughness: 0.85 });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(st.isSaree ? 0.24 : 0.26, st.isSaree ? 0.34 : 0.3, 0.86, 8),
    botMat
  );
  body.position.y = 0.45;
  body.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.32), topMat);
  torso.position.y = 1.15;
  torso.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), skinMat);
  head.position.y = 1.72;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.y = 1.76;

  g.add(body, torso, head, hair);
  return {
    mesh: g,
    speed: 1.8 + (idx % 5) * 0.45,
    axis: idx % 2 === 0 ? 'z' : 'x',
    dir: idx % 3 === 0 ? 1 : -1,
    phase: idx * 0.7,
    homeCoord: ROAD_COORDS[idx % ROAD_COORDS.length] + (idx % 2 === 0 ? 8.8 : -8.8)
  };
}

export function spawnWorldEntities(scene) {
  const vehicles = [];
  const parkedSpecs = [
    // Right by spawn facing Palakkad Fort & Chayakkada!
    { type: 'auto', x: 43.2, z: 14, rotY: Math.PI },
    { type: 'ambassador', x: 43.4, z: -2, rotY: Math.PI, color: 0xf5ecd8 },
    { type: 'bullet', x: 51.5, z: 14.5, rotY: -Math.PI / 2, color: 0x065f46 },
    // KSRTC Stand iconic parked Aanavandi buses
    { type: 'bus', x: 72, z: 72, rotY: 0 },
    { type: 'bus', x: 92, z: 72, rotY: Math.PI },
    // Kalpathy & Workshop & Olavakkode rides
    { type: 'ambassador', x: -72, z: -64, rotY: -Math.PI / 2, color: 0x7f1d1d },
    { type: 'auto', x: -64, z: 72, rotY: 0 },
    { type: 'ambassador', x: 64, z: -90, rotY: Math.PI / 2, color: 0x1e3a5f }
  ];
  parkedSpecs.forEach((p) => {
    const v = createVehicle(p.type, { color: p.color });
    v.mesh.position.set(p.x, 0, p.z);
    v.mesh.rotation.y = p.rotY;
    scene.add(v.mesh);
    vehicles.push(v);
  });

  // Living AI Traffic moving smoothly on Palakkad avenues
  const trafficSpecs = [
    { type: 'auto', axis: 'z', laneCoord: -36.8, z: -60, dir: 1 },
    { type: 'bus', axis: 'z', laneCoord: 36.8, z: 90, dir: -1 },
    { type: 'ambassador', axis: 'x', laneCoord: -36.8, x: -20, dir: 1, color: 0x14532d },
    { type: 'auto', axis: 'x', laneCoord: 36.8, x: 40, dir: -1 },
    { type: 'ambassador', axis: 'z', laneCoord: -116.8, z: 40, dir: 1, color: 0xfef3c7 },
    { type: 'auto', axis: 'x', laneCoord: -116.8, x: -10, dir: 1 }
  ];
  trafficSpecs.forEach((ts) => {
    const v = createVehicle(ts.type, { ...ts, isAI: true });
    if (ts.axis === 'z') {
      v.mesh.position.set(ts.laneCoord, 0, ts.z);
      v.mesh.rotation.y = ts.dir > 0 ? 0 : Math.PI;
    } else {
      v.mesh.position.set(ts.x, 0, ts.laneCoord);
      v.mesh.rotation.y = ts.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    scene.add(v.mesh);
    vehicles.push(v);
  });

  // Kerala Police interceptors (patrol / pursue during Wanted Level!)
  const policeUnits = [];
  [[-40, -120], [120, 40], [40, 120]].forEach(([px, pz]) => {
    const pv = createVehicle('police', { isAI: true });
    pv.mesh.position.set(px, 0, pz);
    scene.add(pv.mesh);
    vehicles.push(pv);
    policeUnits.push(pv);
  });

  // 30 Indianised Kerala NPCs along sidewalks
  const npcs = [];
  for (let i = 0; i < 30; i++) {
    const npc = createKeralaNPC(i);
    if (npc.axis === 'z') {
      npc.mesh.position.set(npc.homeCoord, 0.16, ((i * 23) % 210) - 105);
    } else {
      npc.mesh.position.set(((i * 29) % 210) - 105, 0.16, npc.homeCoord);
    }
    scene.add(npc.mesh);
    npcs.push(npc);
  }

  return { vehicles, policeUnits, npcs };
}
