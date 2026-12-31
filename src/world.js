import * as THREE from 'three';
import { createMalayalamSignTexture } from './textures.js';
import { createReflectiveWaterMaterial, createVolumetricShaftMaterial } from './shaders.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ROAD_COORDS = [-120, -40, 40, 120];
export const ROAD_WIDTH = 14;

export function buildPalakkadWorld(scene, pbr) {
  const rand = mulberry32(2026);
  const colliders = []; // { x, z, hw, hd } AABBs for building/wall collisions
  const waterMaterials = [];
  const volumetricMaterials = [];
  const lanternMeshes = [];
  const instancedGroups = [];
  let totalInstances = 0;

  const addBoxCollider = (x, z, w, d) => {
    colliders.push({ x, z, hw: w * 0.5, hd: d * 0.5 });
  };

  // Shared PBR Materials
  const matTerrain = new THREE.MeshStandardMaterial({
    map: pbr.terrain.map,
    normalMap: pbr.terrain.normalMap,
    roughnessMap: pbr.terrain.roughnessMap,
    roughness: pbr.terrain.roughness,
    metalness: pbr.terrain.metalness
  });
  const matAsphalt = new THREE.MeshStandardMaterial({
    map: pbr.asphalt.map,
    normalMap: pbr.asphalt.normalMap,
    roughnessMap: pbr.asphalt.roughnessMap,
    roughness: pbr.asphalt.roughness,
    metalness: pbr.asphalt.metalness,
    envMapIntensity: 1.5
  });
  const matAsphaltPlain = new THREE.MeshStandardMaterial({
    color: 0x262b32,
    normalMap: pbr.asphalt.normalMap,
    roughnessMap: pbr.asphalt.roughnessMap,
    roughness: 0.68,
    metalness: 0.16,
    envMapIntensity: 1.45
  });
  const matLaterite = new THREE.MeshStandardMaterial({
    map: pbr.laterite.map,
    normalMap: pbr.laterite.normalMap,
    roughnessMap: pbr.laterite.roughnessMap,
    roughness: pbr.laterite.roughness,
    metalness: pbr.laterite.metalness
  });
  const matTerracotta = new THREE.MeshStandardMaterial({
    map: pbr.terracotta.map,
    normalMap: pbr.terracotta.normalMap,
    roughnessMap: pbr.terracotta.roughnessMap,
    roughness: pbr.terracotta.roughness,
    metalness: pbr.terracotta.metalness
  });
  const matPlaster = new THREE.MeshStandardMaterial({
    map: pbr.plaster.map,
    normalMap: pbr.plaster.normalMap,
    roughnessMap: pbr.plaster.roughnessMap,
    roughness: pbr.plaster.roughness,
    metalness: 0.02
  });
  const matGranite = new THREE.MeshStandardMaterial({
    map: pbr.granite.map,
    normalMap: pbr.granite.normalMap,
    roughnessMap: pbr.granite.roughnessMap,
    roughness: pbr.granite.roughness,
    metalness: pbr.granite.metalness
  });
  const matFacade = new THREE.MeshStandardMaterial({
    map: pbr.facade.map,
    emissive: new THREE.Color('#ffcf86'),
    emissiveMap: pbr.facade.emissiveMap,
    emissiveIntensity: 0.85,
    normalMap: pbr.facade.normalMap,
    roughnessMap: pbr.facade.roughnessMap,
    roughness: pbr.facade.roughness,
    metalness: pbr.facade.metalness
  });
  const matBark = new THREE.MeshStandardMaterial({
    map: pbr.bark.map,
    normalMap: pbr.bark.normalMap,
    roughness: 0.92,
    metalness: 0.02
  });

  // 1. Base Ground Terrain (huge verdant Palakkad valley)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), matTerrain);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Road Grid (wet monsoon PBR asphalt + granite sidewalks)
  const roadGroup = new THREE.Group();
  const roadSpan = 310;
  ROAD_COORDS.forEach((rc) => {
    // North-South Avenue
    const nsGeo = new THREE.PlaneGeometry(ROAD_WIDTH, roadSpan);
    const nsTex = matAsphalt.clone();
    nsTex.map = pbr.asphalt.map.clone();
    nsTex.map.needsUpdate = true;
    nsTex.map.repeat.set(1, 14);
    nsTex.roughnessMap = pbr.asphalt.roughnessMap.clone();
    nsTex.roughnessMap.needsUpdate = true;
    nsTex.roughnessMap.repeat.set(1, 14);
    const nsMesh = new THREE.Mesh(nsGeo, nsTex);
    nsMesh.rotation.x = -Math.PI / 2;
    nsMesh.position.set(rc, 0.04, 0);
    nsMesh.receiveShadow = true;
    roadGroup.add(nsMesh);

    // East-West Avenue
    const ewMesh = new THREE.Mesh(nsGeo, nsTex);
    ewMesh.rotation.x = -Math.PI / 2;
    ewMesh.rotation.z = Math.PI / 2;
    ewMesh.position.set(0, 0.045, rc);
    ewMesh.receiveShadow = true;
    roadGroup.add(ewMesh);
  });

  // Smooth darker asphalt patches at intersections
  const interGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 0.4, ROAD_WIDTH + 0.4);
  ROAD_COORDS.forEach((rx) => {
    ROAD_COORDS.forEach((rz) => {
      const m = new THREE.Mesh(interGeo, matAsphaltPlain);
      m.rotation.x = -Math.PI / 2;
      m.position.set(rx, 0.055, rz);
      m.receiveShadow = true;
      roadGroup.add(m);
    });
  });

  // Raised sidewalks on central city blocks
  const blockCenters = [-80, 0, 80];
  blockCenters.forEach((bx) => {
    blockCenters.forEach((bz) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(64, 0.22, 64), matGranite);
      pad.position.set(bx, 0.08, bz);
      pad.receiveShadow = true;
      roadGroup.add(pad);
    });
  });
  scene.add(roadGroup);

  // Helper to attach crisp glowing Malayalam signboards to any landmark
  const addSign = (x, y, z, rotY, w, h, ml, en, opts = {}) => {
    const tex = createMalayalamSignTexture(ml, en, opts);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(opts.border || '#ffcf70'),
      emissiveMap: tex,
      emissiveIntensity: opts.emissiveIntensity ?? 1.15,
      roughness: 0.35,
      metalness: 0.2
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);

    // Thin dark backing plate
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.25, h + 0.25, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x16161a, roughness: 0.8 })
    );
    back.position.set(x, y, z);
    back.rotation.y = rotY;
    back.translateZ(-0.1);
    scene.add(back);
    return mesh;
  };

  // Helper for classic Kerala pitched terracotta roof
  const addKeralaRoof = (parent, w, d, h, y, colorTint = 0xffffff) => {
    const mat = colorTint === 0xffffff ? matTerracotta : matTerracotta.clone();
    if (colorTint !== 0xffffff) mat.color.setHex(colorTint);
    const geo = new THREE.ConeGeometry(Math.max(w, d) * 0.72, h, 4);
    const roof = new THREE.Mesh(geo, mat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d) * 1.12, 1, d / Math.max(w, d) * 1.12);
    roof.position.y = y + h * 0.5;
    roof.castShadow = true;
    roof.receiveShadow = true;
    parent.add(roof);
  };

  // Helper for glowing Kerala Nilavilakku / Brass Lamp
  const addLampPillar = (x, z, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.2, z);
    const brass = new THREE.MeshStandardMaterial({
      color: 0xd9a441,
      metalness: 0.88,
      roughness: 0.22
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * scale, 0.55 * scale, 0.35 * scale, 10), brass);
    base.position.y = 0.18 * scale;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.45 * scale, 8), brass);
    stem.position.y = 1.0 * scale;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.18 * scale, 0.2 * scale, 10), brass);
    bowl.position.y = 1.78 * scale;
    const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf66').multiplyScalar(2.4) });
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.2 * scale, 8, 8), flameMat);
    flame.scale.set(0.7, 1.4, 0.7);
    flame.position.y = 2.02 * scale;
    g.add(base, stem, bowl, flame);
    scene.add(g);
    lanternMeshes.push(flame);
  };

  // =========================================================================
  // LANDMARK 1: PALAKKAD FORT (പാലക്കാട് കോട്ട) + REFLECTIVE MOAT at (0, 0)
  // =========================================================================
  const fortWaterMat = createReflectiveWaterMaterial();
  waterMaterials.push(fortWaterMat);
  const moat = new THREE.Mesh(new THREE.PlaneGeometry(59, 59, 24, 24), fortWaterMat);
  moat.rotation.x = -Math.PI / 2;
  moat.position.set(0, 0.16, 0);
  scene.add(moat);

  // Inner Fort Island courtyard
  const fortIsland = new THREE.Mesh(new THREE.BoxGeometry(44, 0.7, 44), matTerrain);
  fortIsland.position.set(0, 0.28, 0);
  fortIsland.receiveShadow = true;
  scene.add(fortIsland);

  // Stone Bridge across East Moat (leading directly to Chayakkada / Spawn!)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(14, 0.36, 9), matGranite);
  bridge.position.set(27, 0.36, 0);
  bridge.receiveShadow = true;
  scene.add(bridge);
  // Bridge low parapets
  [-4.1, 4.1].forEach((bz) => {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 0.6), matLaterite);
    bp.position.set(27, 0.85, bz);
    bp.castShadow = true;
    scene.add(bp);
  });

  // Red Laterite Fort Walls (with wide East Gate opening)
  const wallH = 6.8;
  const fortWallSegs = [
    { x: 0, z: -20.5, w: 41, d: 3.2 }, // North
    { x: 0, z: 20.5, w: 41, d: 3.2 },  // South
    { x: -20.5, z: 0, w: 3.2, d: 41 }, // West
    { x: 20.5, z: -12.5, w: 3.2, d: 16 }, // East North wing
    { x: 20.5, z: 12.5, w: 3.2, d: 16 }   // East South wing
  ];
  fortWallSegs.forEach((s) => {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, s.d), matLaterite);
    wm.position.set(s.x, wallH * 0.5 + 0.4, s.z);
    wm.castShadow = true;
    wm.receiveShadow = true;
    scene.add(wm);
    addBoxCollider(s.x, s.z, s.w, s.d);
  });

  // East Gate arch lintel + glowing Palakkad Fort sign
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 10), matLaterite);
  gateTop.position.set(20.5, 6.2, 0);
  gateTop.castShadow = true;
  scene.add(gateTop);
  addSign(22.6, 6.4, 0, Math.PI / 2, 7.6, 1.9, 'പാലക്കാട് കോട്ട', 'PALAKKAD FORT', {
    bg: '#3f190e',
    border: '#f5b041',
    text: '#ffe8b0'
  });

  // 4 Iconic Cylindrical Bastions at corners
  [[-20.5, -20.5], [20.5, -20.5], [-20.5, 20.5], [20.5, 20.5]].forEach(([bx, bz]) => {
    const bast = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, wallH + 1.6, 16), matLaterite);
    bast.position.set(bx, (wallH + 1.6) * 0.5 + 0.4, bz);
    bast.castShadow = true;
    bast.receiveShadow = true;
    scene.add(bast);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.4, 0.7, 16), matGranite);
    cap.position.set(bx, wallH + 2.0, bz);
    scene.add(cap);
    addLampPillar(bx * 0.78, bz * 0.78, 1.0);
  });

  // Central Heritage Mandapam inside Palakkad Fort
  const mandap = new THREE.Group();
  mandap.position.set(-2, 0.6, 0);
  const mBase = new THREE.Mesh(new THREE.BoxGeometry(10, 0.9, 10), matGranite);
  mBase.position.y = 0.45;
  mandap.add(mBase);
  const pillarGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.4, 8);
  [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(pillarGeo, matPlaster);
    pil.position.set(px, 3.1, pz);
    pil.castShadow = true;
    mandap.add(pil);
  });
  addKeralaRoof(mandap, 11.4, 11.4, 3.8, 5.2);
  scene.add(mandap);
  addLampPillar(4.5, 3.5, 1.1);
  addLampPillar(4.5, -3.5, 1.1);

  // =========================================================================
  // LANDMARK 2: RAJAN'S CHAYAKKADA & TOWN CENTER (x: 56..108, z: -26..26)
  // =========================================================================
  const buildKeralaBuilding = (x, z, w, h, d, roofColor, plasterTint, sign) => {
    const g = new THREE.Group();
    g.position.set(x, 0.2, z);
    const bodyMat = h > 6 ? matFacade : matPlaster.clone();
    if (h <= 6 && plasterTint) bodyMat.color.setHex(plasterTint);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    addKeralaRoof(g, w + 1.4, d + 1.4, Math.min(3.2, h * 0.45), h, roofColor);
    scene.add(g);
    addBoxCollider(x, z, w, d);
    if (sign) {
      addSign(sign.x, sign.y, sign.z, sign.rotY, sign.w, sign.h, sign.ml, sign.en, sign.opts);
    }
  };

  // Rajan's Chayakkada (Hero Story Stall right beside spawn!)
  buildKeralaBuilding(64, 8, 12, 4.6, 11, 0xd46a44, 0xfff0d4, {
    x: 57.8, y: 4.5, z: 8, rotY: -Math.PI / 2, w: 8.6, h: 2.1,
    ml: 'രാജന്റെ ചായക്കട', en: 'CHAI & PAZHAMPORI • ₹20',
    opts: { bg: '#16302b', border: '#5eead4', text: '#fef08a', emissiveIntensity: 1.5 }
  });
  // Glowing PalPay UPI Standee outside Chayakkada
  const standee = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.85, 1.0),
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.4,
      roughness: 0.25
    })
  );
  standee.position.set(54.2, 1.1, 10.6);
  scene.add(standee);
  addLampPillar(55.0, 4.2, 0.9);

  // Town Center neighbors (Bakery, Silks, Medicals)
  buildKeralaBuilding(72, -16, 14, 9.5, 11, 0xc85d3b, 0xf2dfc0, {
    x: 64.7, y: 6.4, z: -16, rotY: -Math.PI / 2, w: 7.4, h: 1.9,
    ml: 'ശ്രീ ബേക്കറി', en: 'PALAKKAD SWEETS',
    opts: { bg: '#2e1222', border: '#f472b6', text: '#fce7f3', emissiveIntensity: 1.25 }
  });
  buildKeralaBuilding(94, 10, 13, 12.2, 15, 0xb84f30, 0xfce7c8, {
    x: 87.2, y: 7.8, z: 10, rotY: -Math.PI / 2, w: 8.2, h: 2.0,
    ml: 'കേരള സിൽക്സ്', en: 'KASAVU TEXTILES',
    opts: { bg: '#301b0a', border: '#fbbf24', text: '#fef3c7', emissiveIntensity: 1.25 }
  });
  buildKeralaBuilding(94, -18, 12, 8.2, 12, 0xb8593a, 0xe8f3ec, {
    x: 87.8, y: 5.5, z: -18, rotY: -Math.PI / 2, w: 7.0, h: 1.7,
    ml: 'ടൗൺ മെഡിക്കൽസ്', en: '24H PHARMACY',
    opts: { bg: '#0c2732', border: '#38bdf8', text: '#e0f2fe', emissiveIntensity: 1.3 }
  });

  // =========================================================================
  // LANDMARK 3: KSRTC STAND & BUS JUNCTION (x: 56..108, z: 54..108)
  // =========================================================================
  const depotRoof = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.25 })
  );
  depotRoof.position.set(82, 6.8, 72);
  depotRoof.castShadow = true;
  scene.add(depotRoof);
  [[66, 67], [82, 67], [98, 67], [66, 77], [82, 77], [98, 77]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.8, 10), matPlaster);
    col.position.set(px, 3.4, pz);
    col.castShadow = true;
    scene.add(col);
  });
  addSign(82, 8.2, 65.0, 0, 14.5, 2.4, 'കെ.എസ്.ആർ.ടി.സി പാലക്കാട്', 'KSRTC BUS STAND', {
    bg: '#450a0a', border: '#facc15', text: '#fef08a', emissiveIntensity: 1.45
  });
  buildKeralaBuilding(86, 98, 22, 8.5, 11, 0xc2410c, 0xf7e7ce);

  // =========================================================================
  // LANDMARK 4: KALPATHY HERITAGE VILLAGE (x: -108..-54, z: -108..-54)
  // =========================================================================
  // Terracotta Agraharam row houses facing a glowing festival courtyard
  [[-98, -94], [-98, -76], [-98, -58], [-62, -94], [-62, -58]].forEach(([hx, hz]) => {
    buildKeralaBuilding(hx, hz, 12, 4.8, 11, 0xc95532, 0xfef3db);
  });

  // Iconic Stepped Temple Gopuram at (-80, -104)
  const gopuram = new THREE.Group();
  gopuram.position.set(-80, 0.2, -104);
  const gColors = [0xfde68a, 0xf59e0b, 0xd97706, 0xb45309, 0x92400e];
  for (let i = 0; i < 5; i++) {
    const tier = new THREE.Mesh(
      new THREE.BoxGeometry(11 - i * 1.7, 2.6, 7 - i * 1.0),
      new THREE.MeshStandardMaterial({
        color: gColors[i],
        roughness: 0.58,
        emissive: i === 4 ? 0xf59e0b : 0x221004,
        emissiveIntensity: i === 4 ? 0.5 : 0.08
      })
    );
    tier.position.y = 1.3 + i * 2.55;
    tier.castShadow = true;
    gopuram.add(tier);
  }
  // Golden kalasams on top
  [-1.1, 0, 1.1].forEach((kx) => {
    const k = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xfbbf24, emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.15 })
    );
    k.position.set(kx, 14.3, 0);
    gopuram.add(k);
  });
  scene.add(gopuram);
  addBoxCollider(-80, -104, 11, 7);
  addSign(-80, 5.2, -99.8, 0, 9.5, 2.0, 'കൽപ്പാത്തി അഗ്രഹാരം', 'KALPATHY HERITAGE VILLAGE', {
    bg: '#381a06', border: '#fcd34d', text: '#fff8d6', emissiveIntensity: 1.5
  });

  // Festival Chariot (തേര് / Theru) centerpiece
  const chariot = new THREE.Group();
  chariot.position.set(-80, 0.2, -88);
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 5.5), matLaterite);
  cBase.position.y = 1.8;
  chariot.add(cBase);
  const cCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 5.2, 4),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.45, roughness: 0.45 })
  );
  cCanopy.rotation.y = Math.PI / 4;
  cCanopy.position.y = 5.4;
  chariot.add(cCanopy);
  [-2.6, 2.6].forEach((wx) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.45, 16), matBark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 1.1, 0);
    chariot.add(wheel);
  });
  scene.add(chariot);
  addBoxCollider(-80, -88, 5.5, 5.5);

  [[-87, -80], [-73, -80], [-87, -72], [-73, -72]].forEach(([lx, lz]) => addLampPillar(lx, lz, 1.15));

  // =========================================================================
  // LANDMARK 5: OLAVAKKODE MARKET (x: -108..-54, z: 54..108)
  // =========================================================================
  const tarpColors = [0x0284c7, 0xea580c, 0x059669, 0xd97706];
  for (let i = 0; i < 4; i++) {
    const sx = -96 + (i % 2) * 32;
    const sz = 66 + Math.floor(i / 2) * 26;
    const stall = new THREE.Mesh(new THREE.BoxGeometry(10, 3.2, 8), matPlaster);
    stall.position.set(sx, 1.8, sz);
    stall.castShadow = true;
    scene.add(stall);
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.3, 9.4),
      new THREE.MeshStandardMaterial({ color: tarpColors[i], roughness: 0.65 })
    );
    tarp.position.set(sx, 3.6, sz);
    tarp.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    scene.add(tarp);
    addBoxCollider(sx, sz, 10, 8);
  }
  addSign(-80, 6.2, 54, 0, 11, 2.2, 'ഒലവക്കോട് മാർക്കറ്റ്', 'OLAVAKKODE JUNCTION', {
    bg: '#172554', border: '#fb923c', text: '#ffedd5', emissiveIntensity: 1.4
  });

  // Railway crossing blinking warning poles
  [-55, -105].forEach((rx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.8, 8), matGranite);
    pole.position.set(rx, 2.4, 48.5);
    scene.add(pole);
    const warn = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3333').multiplyScalar(2.2) })
    );
    warn.position.set(rx, 4.9, 48.5);
    scene.add(warn);
    lanternMeshes.push(warn);
  });

  // =========================================================================
  // LANDMARK 6: SURESH WORKSHOP (x: 64, z: -78)
  // =========================================================================
  buildKeralaBuilding(78, -78, 16, 6.2, 18, 0x334155, 0xcfd8dc, {
    x: 69.8, y: 5.5, z: -78, rotY: -Math.PI / 2, w: 10.6, h: 2.0,
    ml: 'സുരേഷ് വർക്ക്ഷോപ്പ്', en: 'AUTO & BUS REPAIRS • ₹350',
    opts: { bg: '#0c2330', border: '#38bdf8', text: '#bae6fd', emissiveIntensity: 1.5 }
  });
  // Glowing garage bay pad
  const bayPad = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.0, 32),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  bayPad.rotation.x = -Math.PI / 2;
  bayPad.position.set(64, 0.24, -78);
  scene.add(bayPad);

  // =========================================================================
  // LANDMARK 7: MALAMPUZHA RESERVOIR & DAM WALL (North, z: -140..-240)
  // =========================================================================
  const lakeWaterMat = createReflectiveWaterMaterial();
  waterMaterials.push(lakeWaterMat);
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(360, 120, 40, 20), lakeWaterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, 0.2, -198);
  scene.add(lake);

  // Monumental Malampuzha Dam Wall across far side
  const damWall = new THREE.Mesh(new THREE.BoxGeometry(280, 19, 10), matGranite);
  damWall.position.set(0, 9.2, -256);
  damWall.castShadow = true;
  damWall.receiveShadow = true;
  scene.add(damWall);
  // Dam spillway glowing arches
  for (let x = -80; x <= 80; x += 26) {
    const chute = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 16),
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.25,
        roughness: 0.15,
        metalness: 0.3
      })
    );
    chute.position.set(x, 8.2, -250.8);
    scene.add(chute);
  }
  addSign(0, 5.2, -133, 0, 13.5, 2.3, 'മലമ്പുഴ ഡാം റോഡ്', 'MALAMPUZHA RESERVOIR', {
    bg: '#082f49', border: '#7dd3fc', text: '#e0f2fe', emissiveIntensity: 1.35
  });

  // =========================================================================
  // PALAKKAD GAP & WESTERN GHATS MOUNTAINS (Iconic Horizon Pass!)
  // =========================================================================
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x2f4739,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: true
  });
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2;
    // Leave a distinct low scenic pass ("Palakkad Gap"!) around NW direction where the sun pours in!
    const distToGap = Math.abs(Math.atan2(Math.sin(ang + 2.38), Math.cos(ang + 2.38)));
    const isGap = distToGap < 0.34;
    const rad = 365 + rand() * 85;
    const h = isGap ? 22 + rand() * 22 : 85 + rand() * 115;
    const r = isGap ? 48 + rand() * 20 : 62 + rand() * 48;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountainMat);
    peak.position.set(Math.cos(ang) * rad, h * 0.44 - 5, Math.sin(ang) * rad);
    peak.rotation.y = rand() * Math.PI;
    scene.add(peak);
  }

  // =========================================================================
  // VOLUMETRIC GOD-RAY SHAFTS (Pouring through the Palakkad Gap!)
  // =========================================================================
  const volumetricGroup = new THREE.Group();
  const shaftSpecs = [
    { x: -115, z: -135, rTop: 12, rBot: 38, len: 195 },
    { x: -75, z: -95, rTop: 9, rBot: 32, len: 180 },
    { x: -45, z: -45, rTop: 8, rBot: 26, len: 165 },
    { x: -15, z: -5, rTop: 10, rBot: 30, len: 175 },
    { x: 25, z: -25, rTop: 8, rBot: 24, len: 165 },
    { x: 65, z: -65, rTop: 9, rBot: 28, len: 175 },
    { x: 15, z: 45, rTop: 9, rBot: 26, len: 160 }
  ];
  shaftSpecs.forEach((s, i) => {
    const mat = createVolumetricShaftMaterial('#ffd28e');
    mat.uniforms.uPhase.value = i * 1.1;
    volumetricMaterials.push(mat);
    const geo = new THREE.CylinderGeometry(s.rTop, s.rBot, s.len, 16, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, 42, s.z);
    mesh.rotation.z = -0.58;
    mesh.rotation.x = 0.42;
    volumetricGroup.add(mesh);
  });
  scene.add(volumetricGroup);

  // =========================================================================
  // INSTANCED SYSTEMS (Palms, Paddy Stalks, Streetlamps, Outer Houses, Dust)
  // =========================================================================
  const dummy = new THREE.Object3D();

  // A) Instanced Coconut & Palmyra Palms (280 palms = trunks + 6 fanning fronds each!)
  const palmPositions = [];
  const isNearRoad = (x, z) =>
    ROAD_COORDS.some((rc) => Math.abs(x - rc) < ROAD_WIDTH * 0.72 || Math.abs(z - rc) < ROAD_WIDTH * 0.72);
  const isInsideLandmark = (x, z) =>
    (Math.abs(x) < 34 && Math.abs(z) < 34) || // Fort & moat
    (x > 52 && x < 108 && z > -28 && z < 28) || // Chayakkada town
    (x > 52 && x < 112 && z > 52 && z < 112) || // KSRTC
    (x > -112 && x < -50 && z > -114 && z < -50) || // Kalpathy
    (x > -112 && x < -50 && z > 50 && z < 112) || // Olavakkode
    (x > 56 && x < 92 && z > -94 && z < -62) || // Workshop
    z < -136; // Malampuzha water

  for (let i = 0; i < 650 && palmPositions.length < 280; i++) {
    const x = (rand() - 0.5) * 480;
    const z = (rand() - 0.5) * 420 + 20;
    if (isNearRoad(x, z) || isInsideLandmark(x, z)) continue;
    palmPositions.push({ x, z, s: 0.78 + rand() * 0.65, rot: rand() * Math.PI * 2, lean: 0.06 + rand() * 0.14 });
  }
  // Scenic hero palms framing Fort bridge & Malampuzha boulevard
  [
    [32, 18], [32, -18], [48, 22], [48, -14],
    [-48, -130], [-20, -130], [18, -130], [50, -130], [82, -130]
  ].forEach(([x, z]) => palmPositions.push({ x, z, s: 1.15, rot: rand() * Math.PI * 2, lean: 0.1 }));

  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 10.5, 6);
  palmTrunkGeo.translate(0, 5.25, 0);
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, matBark, palmPositions.length);
  palmTrunks.castShadow = true;

  const frondGeo = new THREE.ConeGeometry(0.95, 5.2, 4);
  frondGeo.scale(1.0, 1.0, 0.16);
  frondGeo.translate(0, 2.6, 0);
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a2c,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide
  });
  const frondsPerPalm = 6;
  const palmFronds = new THREE.InstancedMesh(frondGeo, frondMat, palmPositions.length * frondsPerPalm);
  palmFronds.castShadow = true;

  palmPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(p.lean * Math.sin(p.rot), p.rot, p.lean * Math.cos(p.rot));
    dummy.scale.set(p.s, p.s, p.s);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(idx, dummy.matrix);

    const topX = p.x - Math.sin(p.lean * Math.cos(p.rot)) * 10.2 * p.s;
    const topZ = p.z + Math.sin(p.lean * Math.sin(p.rot)) * 10.2 * p.s;
    const topY = 10.1 * p.s;
    for (let f = 0; f < frondsPerPalm; f++) {
      const fAng = (f / frondsPerPalm) * Math.PI * 2 + p.rot;
      dummy.position.set(topX, topY, topZ);
      dummy.rotation.set(1.12, fAng, 0);
      dummy.scale.set(p.s, p.s * (0.9 + (f % 2) * 0.16), p.s);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
    }
  });
  palmTrunks.instanceMatrix.needsUpdate = true;
  palmFronds.instanceMatrix.needsUpdate = true;
  scene.add(palmTrunks, palmFronds);
  instancedGroups.push(palmTrunks, palmFronds);
  totalInstances += palmPositions.length * (1 + frondsPerPalm);

  // B) Instanced Emerald Paddy Rice Stalks (1,200 clusters)
  const paddyGeo = new THREE.ConeGeometry(0.45, 1.35, 3);
  paddyGeo.translate(0, 0.68, 0);
  const paddyMat = new THREE.MeshStandardMaterial({ color: 0x67a832, roughness: 0.85, metalness: 0.02 });
  const paddyCount = 1200;
  const paddyInst = new THREE.InstancedMesh(paddyGeo, paddyMat, paddyCount);
  let placedPaddy = 0;
  for (let i = 0; i < 3200 && placedPaddy < paddyCount; i++) {
    const x = (rand() - 0.5) * 440;
    const z = (rand() - 0.5) * 340 + 45;
    if (Math.abs(x) < 126 && Math.abs(z) < 126) continue;
    if (z < -130) continue;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.18);
    const s = 0.8 + rand() * 0.9;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    paddyInst.setMatrixAt(placedPaddy++, dummy.matrix);
  }
  paddyInst.count = placedPaddy;
  paddyInst.instanceMatrix.needsUpdate = true;
  scene.add(paddyInst);
  instancedGroups.push(paddyInst);
  totalInstances += placedPaddy;

  // C) Instanced Sodium-Vapor Streetlamps (64 lamps lining Palakkad avenues)
  const lampCoords = [];
  ROAD_COORDS.forEach((rc) => {
    for (let t = -104; t <= 104; t += 44) {
      lampCoords.push([rc + 8.6, t]);
    }
  });
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.2, 6);
  poleGeo.translate(0, 3.1, 0);
  const bulbGeo = new THREE.SphereGeometry(0.32, 8, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x363b42, metalness: 0.72, roughness: 0.38 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf7a').multiplyScalar(2.4) });

  const lampPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
  const lampBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0.15, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 6.35, lz);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(idx, dummy.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampBulbs.instanceMatrix.needsUpdate = true;
  scene.add(lampPoles, lampBulbs);
  instancedGroups.push(lampPoles, lampBulbs);
  totalInstances += lampCoords.length * 2;

  // D) Instanced Background Kerala Houses (ringing outer Palakkad blocks)
  const houseCoords = [];
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const rad = 148 + (i % 3) * 26 + rand() * 14;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (z < -128) continue;
    houseCoords.push({ x, z, w: 6 + rand() * 5, h: 4 + rand() * 4.5, d: 6 + rand() * 4, rot: rand() * Math.PI });
  }
  const hBodyGeo = new THREE.BoxGeometry(1, 1, 1);
  hBodyGeo.translate(0, 0.5, 0);
  const hRoofGeo = new THREE.ConeGeometry(0.76, 0.55, 4);
  hRoofGeo.rotateY(Math.PI / 4);
  hRoofGeo.translate(0, 1.24, 0);

  const hBodies = new THREE.InstancedMesh(hBodyGeo, matPlaster, houseCoords.length);
  const hRoofs = new THREE.InstancedMesh(hRoofGeo, matTerracotta, houseCoords.length);
  houseCoords.forEach((h, idx) => {
    dummy.position.set(h.x, 0, h.z);
    dummy.rotation.set(0, h.rot, 0);
    dummy.scale.set(h.w, h.h, h.d);
    dummy.updateMatrix();
    hBodies.setMatrixAt(idx, dummy.matrix);
    hRoofs.setMatrixAt(idx, dummy.matrix);
  });
  hBodies.instanceMatrix.needsUpdate = true;
  hRoofs.instanceMatrix.needsUpdate = true;
  scene.add(hBodies, hRoofs);
  instancedGroups.push(hBodies, hRoofs);
  totalInstances += houseCoords.length * 2;

  // E) Drifting Golden Monsoon Mist / Palakkad Wind Motes (Points)
  const moteCount = 900;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 320;
    motePos[i * 3 + 1] = 0.8 + rand() * 26;
    motePos[i * 3 + 2] = (rand() - 0.5) * 320;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffdf9e,
    size: 0.45,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // =========================================================================
  // ACTIVE STORY WAYPOINT BEACON (pulsing glowing golden pillar + ground ring)
  // =========================================================================
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.6, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.25;
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.2, 26, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#f59e0b').multiplyScalar(1.8),
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  beaconBeam.position.y = 13;
  beaconGroup.add(beaconRing, beaconBeam);
  scene.add(beaconGroup);

  // Update helper called every frame
  const update = (time, dt, opts) => {
    waterMaterials.forEach((wm) => {
      wm.uniforms.uTime.value = time;
      wm.uniforms.uReflectivity.value = opts.reflections ? 1.0 : 0.12;
    });
    volumetricGroup.visible = opts.volumetrics;
    volumetricMaterials.forEach((vm) => {
      vm.uniforms.uTime.value = time;
      vm.uniforms.uIntensity.value = opts.volumetricIntensity;
    });
    instancedGroups.forEach((g) => { g.visible = opts.instancing; });

    // Palakkad Gap wind blows dust/mist gently across scene
    motes.visible = opts.rain;
    if (opts.rain) {
      const posArr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        posArr[i * 3] += dt * 4.5;
        posArr[i * 3 + 1] -= dt * (opts.lut === 'monsoon' ? 8.5 : 0.6);
        if (posArr[i * 3] > 160) posArr[i * 3] = -160;
        if (posArr[i * 3 + 1] < 0.5) posArr[i * 3 + 1] = 26;
      }
      moteGeo.attributes.position.needsUpdate = true;
    }

    // Pulse beacon
    beaconBeam.rotation.y += dt * 0.9;
    const s = 0.94 + Math.sin(time * 3.8) * 0.12;
    beaconRing.scale.set(s, s, 1);

    // Subtle brass lamp flicker
    lanternMeshes.forEach((lm, idx) => {
      const f = 0.88 + Math.sin(time * 9.0 + idx * 1.7) * 0.12;
      lm.scale.set(0.7 * f, 1.4 * f, 0.7 * f);
    });
  };

  const applyLUTColors = (preset, lutKey) => {
    waterMaterials.forEach((wm) => {
      wm.uniforms.uSunDir.value.set(...preset.sunDir).normalize();
      wm.uniforms.uSunColor.value.set(preset.sunColor);
      wm.uniforms.uSkyColor.value.set(preset.skyHorizon);
      wm.uniforms.uDeepColor.value.set(preset.waterDeep);
      wm.uniforms.uShallowColor.value.set(preset.waterShallow);
    });
    volumetricMaterials.forEach((vm) => {
      vm.uniforms.uColor.value.set(preset.shaftColor);
    });
    moteMat.color.set(lutKey === 'monsoon' ? '#cfe6ff' : '#ffdf9e');
    moteMat.opacity = lutKey === 'monsoon' ? 0.62 : 0.48;
  };

  return {
    colliders,
    totalInstances,
    beaconGroup,
    update,
    applyLUTColors,
    setBeaconTarget: (pos) => {
      if (!pos) {
        beaconGroup.visible = false;
      } else {
        beaconGroup.visible = true;
        beaconGroup.position.set(pos.x, 0, pos.z);
      }
    }
  };
}
