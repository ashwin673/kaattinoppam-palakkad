import * as THREE from 'three';
import { createMalayalamSignTexture } from './textures.js';
import { createReflectiveWaterMaterial } from './shaders.js';
import { BONUS_CHECKPOINTS } from './story.js';

// Shared Google-Maps-inspired Palakkad Highway Network (used by BOTH 3D world AND GPS maps!)
export const HIGHWAY_SEGMENTS = [
  // Town core grid around Sultanpet & Fort
  { ax: -120, az: -120, bx: 120, bz: -120, w: 12, label: 'Town Ring N' },
  { ax: -120, az: 120, bx: 120, bz: 120, w: 12, label: 'Town Ring S' },
  { ax: -120, az: -120, bx: -120, bz: 120, w: 12, label: 'Town Ring W' },
  { ax: 120, az: -120, bx: 120, bz: 120, w: 12, label: 'Town Ring E' },
  // NH-544 East: Sultanpet -> Walayar Border Checkpost & Palakkad Gap
  { ax: 40, az: 0, bx: 435, bz: -55, w: 16, label: 'NH-544 Walayar Rd', highway: true },
  // NH-544 South-West: Palakkad -> Alathur Bypass
  { ax: 0, az: 40, bx: -245, bz: 325, w: 16, label: 'NH-544 Alathur Rd', highway: true },
  // NH-966 North-West: Kalpathy -> Olavakkode -> Mannarkkad
  { ax: -35, az: -135, bx: -155, bz: -165, w: 15, label: 'Olavakkode Rd', highway: true },
  { ax: -155, az: -165, bx: -365, bz: -325, w: 15, label: 'NH-966 Mannarkkad Rd', highway: true },
  { ax: 0, az: -40, bx: -35, bz: -135, w: 13, label: 'Kalpathy Rd' },
  // Malampuzha Dam Road (NE)
  { ax: 75, az: -85, bx: 190, bz: -300, w: 13, label: 'Malampuzha Dam Rd' },
  { ax: 40, az: -40, bx: 75, bz: -85, w: 12, label: 'Workshop Link' },
  // Palakkad -> KSRTC -> Chittur -> Kollengode Palace (SE)
  { ax: 40, az: 40, bx: 110, bz: 105, w: 14, label: 'KSRTC Stand Rd' },
  { ax: 110, az: 105, bx: 270, bz: 230, w: 14, label: 'Chittur Rd', highway: true },
  { ax: 270, az: 230, bx: 235, bz: 425, w: 13, label: 'Kollengode Rd' },
  // Palakkad -> Ottapalam & Bharathapuzha River (W)
  { ax: -40, az: 0, bx: -435, bz: 115, w: 14, label: 'Ottapalam Rd', highway: true },
  // Cross-links for scenic free-roam loops!
  { ax: -245, az: 325, bx: 235, bz: 425, w: 12, label: 'Alathur–Kollengode Rd' },
  { ax: -245, az: 325, bx: -435, bz: 115, w: 12, label: 'Ottapalam–Alathur Rd' },
  { ax: 190, az: -300, bx: 435, bz: -55, w: 12, label: 'Malampuzha–Walayar Rd' },
  { ax: -365, az: -325, bx: 190, bz: -300, w: 12, label: 'Foothills Scenic Loop' }
];

export const RIVERS = [
  // Bharathapuzha (Nila) River flowing West past Ottapalam
  { name: 'ഭാരതപ്പുഴ', x: -455, z: 120, w: 46, len: 520, rotY: 0.22 },
  // Kalpathy River curving north of Fort
  { name: 'കൽപ്പാത്തി പുഴ', x: -80, z: -195, w: 22, len: 310, rotY: 1.48 }
];

function createHighwayRoadTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f232a';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = 'rgba(235,238,242,0.85)';
  ctx.fillRect(10, 0, 6, 512);
  ctx.fillRect(240, 0, 6, 512);
  ctx.fillStyle = 'rgba(248,220,120,0.9)';
  ctx.fillRect(124, 24, 8, 110);
  ctx.fillRect(124, 280, 8, 110);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildExtendedPalakkadDistrict(scene, pbr) {
  const roadTexBase = createHighwayRoadTex();
  const waterMats = [];
  const checkpointMeshes = [];
  const bonusCollected = new Set();

  const matPlaster = new THREE.MeshStandardMaterial({
    map: pbr.plaster.map, normalMap: pbr.plaster.normalMap, roughness: 0.88
  });
  const matTerracotta = new THREE.MeshStandardMaterial({
    map: pbr.terracotta.map, normalMap: pbr.terracotta.normalMap, roughness: 0.74
  });
  const matGranite = new THREE.MeshStandardMaterial({
    map: pbr.granite.map, normalMap: pbr.granite.normalMap, roughness: 0.82
  });

  // 1. Huge outer Palakkad terrain plane (-750..+750)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshStandardMaterial({ color: 0x223b1e, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // 2. Render all Google-Maps-inspired highway segments in 3D!
  HIGHWAY_SEGMENTS.forEach((seg) => {
    const dx = seg.bx - seg.ax;
    const dz = seg.bz - seg.az;
    const len = Math.hypot(dx, dz);
    const tex = roadTexBase.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, Math.max(2, len / 18));
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.14
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.w, len + seg.w * 0.4), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan2(dx, dz);
    mesh.position.set((seg.ax + seg.bx) * 0.5, 0.032, (seg.az + seg.bz) * 0.5);
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // 3. Rivers (Bharathapuzha at Ottapalam & Kalpathy River)
  RIVERS.forEach((r) => {
    const wm = createReflectiveWaterMaterial();
    waterMats.push(wm);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.len, 12, 24), wm);
    river.rotation.x = -Math.PI / 2;
    river.rotation.z = r.rotY;
    river.position.set(r.x, 0.02, r.z);
    scene.add(river);
  });

  // Stone bridge crossing Bharathapuzha on Ottapalam Rd
  const bBridge = new THREE.Mesh(new THREE.BoxGeometry(62, 0.42, 16), matGranite);
  bBridge.position.set(-450, 0.22, 118);
  bBridge.rotation.y = 0.26;
  scene.add(bBridge);

  // Helper: Overhead Highway Arch Signboard (crisp Malayalam + English!)
  const addHighwayArch = (x, z, rotY, ml, en, bg = '#0f3d2e', border = '#f8fafc') => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    [-9.5, 9.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 8.8, 10), pillarMat);
      p.position.set(px, 4.4, 0);
      g.add(p);
    });
    const tex = createMalayalamSignTexture(ml, en, {
      bg, border, text: '#fefce8', sub: '#e2e8f0', width: 640, height: 150, lightBox: false
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(19.2, 2.8, 0.55),
      new THREE.MeshStandardMaterial({
        map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.3
      })
    );
    board.position.y = 8.4;
    g.add(board);
    scene.add(g);
  };

  const chunks = [];
  const registerChunk = (obj, cx, cz, viewDist = 360) => {
    chunks.push({ obj, cx, cz, viewDist });
  };

  // Helper: Distant Town Landmark Cluster (chunk-streamed by distance!)
  const addTownCluster = (cx, cz, ml, en, archRot = 0, bg = '#065f46', count = 6) => {
    const cg = new THREE.Group();
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = archRot;
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    [-9.5, 9.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 8.8, 10), pillarMat);
      p.position.set(px, 4.4, 0);
      g.add(p);
    });
    const tex = createMalayalamSignTexture(ml, en, {
      bg, border: '#f8fafc', text: '#fefce8', sub: '#e2e8f0', width: 640, height: 150, lightBox: false
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(19.2, 2.8, 0.55),
      new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.45, roughness: 0.3 })
    );
    board.position.y = 8.4;
    g.add(board);
    cg.add(g);

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + 0.4;
      const dist = 24 + (i % 2) * 14;
      const h = 5 + (i % 3) * 2.5;
      const body = new THREE.Mesh(new THREE.BoxGeometry(10, h, 9), matPlaster);
      body.position.set(cx + Math.cos(ang) * dist, h * 0.5, cz + Math.sin(ang) * dist);
      body.castShadow = false; body.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3.2, 4), matTerracotta);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(body.position.x, h + 1.6, body.position.z);
      cg.add(body, roof);
    }
    scene.add(cg);
    registerChunk(cg, cx, cz, 420);
  };

  // Interactive Landmark Builders: Petrol Pump, Hospital, ATM, Safehouse, Victoria College!
  const addPetrolPump = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.65, 9), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
    canopy.position.y = 5.4;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.3, 9.2), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 }));
    trim.position.y = 5.85;
    [[-5.5, -3], [5.5, -3], [-5.5, 3], [5.5, 3]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 5.4, 8), matPlaster);
      col.position.set(px, 2.7, pz); g.add(col);
    });
    [-2.5, 2.5].forEach((px) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.9, 0.65), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3 }));
      pump.position.set(px, 0.95, 0); g.add(pump);
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 0.2), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('പെട്രോൾ പമ്പ്', 'PETROL • DIESEL • UPI', { bg: '#0b2f7a', text: '#fff', sub: '#fde047', lightBox: false })
    }));
    sign.position.set(0, 6.4, 4.5);
    g.add(canopy, trim, sign);
    scene.add(g);
    registerChunk(g, x, z, 360);
  };

  const addHospital = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(18, 10.5, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
    body.position.y = 5.25; body.castShadow = true; body.receiveShadow = true;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.25), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossH.position.set(0, 8.6, 6.15);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.6, 0.25), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossV.position.set(0, 8.6, 6.15);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.8), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('ജില്ലാ ആശുപത്രി', 'DISTRICT HOSPITAL • 24H', { bg: '#f8fafc', text: '#b91c1c', sub: '#1e293b' })
    }));
    board.position.set(0, 4.8, 6.1);
    g.add(body, crossH, crossV, board);
    scene.add(g);
    registerChunk(g, x, z, 380);
  };

  const addATM = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0.22, z);
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 }));
    kiosk.position.y = 1.55;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.75), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('ATM', '24H CASH', { bg: '#0f172a', text: '#38bdf8', sub: '#fef08a', lightBox: false })
    }));
    screen.position.set(0, 2.55, 1.32);
    g.add(kiosk, screen);
    scene.add(g);
  };

  const addSafehouse = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const house = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 10), new THREE.MeshStandardMaterial({ color: 0xfef3db, roughness: 0.85 }));
    house.position.y = 2.6; house.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.2, 4), matTerracotta);
    roof.rotation.y = Math.PI / 4; roof.position.y = 6.8;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.3), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('സേഫ്ഹൗസ് • വീട്', 'SAVE & OUTFITS', { bg: '#14532d', text: '#fef08a', sub: '#d1fae5', lightBox: false })
    }));
    sign.position.set(0, 4.1, 5.1);
    g.add(house, roof, sign);
    scene.add(g);
    registerChunk(g, x, z, 360);
  };

  // Build ALL Real Palakkad Hubs & Landmarks!
  addTownCluster(-12, -78, 'വിക്ടോറിയ കോളേജ്', 'VICTORIA COLLEGE • PALAKKAD', 0.0, '#7c2d12', 4);
  addTownCluster(112, 18, 'സ്റ്റേഡിയം ബൈപ്പാസ്', 'STADIUM BYPASS', Math.PI / 2, '#1e3a8a', 3);
  addTownCluster(182, -22, 'കൽമണ്ഡപം', 'KALMANDAPAM JUNCTION', Math.PI / 2, '#0f766e', 5);
  addTownCluster(265, -55, 'ചന്ദ്രനഗർ', 'CHANDRANAGAR • NH-544', Math.PI / 2, '#1d4ed8', 6);
  addTownCluster(-155, -165, 'ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷൻ', 'OLAVAKKODE JN • NH-966', 0.65, '#1e3a8a', 7);
  addTownCluster(430, -55, 'വാളയാർ ചെക്ക്പോസ്റ്റ്', 'WALAYAR • NH-544 BORDER', Math.PI / 2, '#991b1b', 5);
  addTownCluster(270, 230, 'ചിറ്റൂർ ടൗൺ', 'CHITTUR • PALAKKAD', -0.7, '#0f766e', 6);
  addTownCluster(235, 425, 'കൊല്ലങ്കോട് കൊട്ടാരം', 'KOLLENGODE • PADDY PLAINS', 0.15, '#92400e', 6);
  addTownCluster(-245, 325, 'ആലത്തൂർ ബൈപ്പാസ്', 'ALATHUR • NH-544', -0.8, '#1e40af', 6);
  addTownCluster(-430, 115, 'ഒറ്റപ്പാലം • ഭാരതപ്പുഴ', 'OTTAPALAM • NILA RIVER', Math.PI / 2, '#065f46', 7);
  addTownCluster(-365, -325, 'മണ്ണാർക്കാട് • NH-966', 'MANNARKKAD • SILENT VALLEY', 0.72, '#14532d', 6);
  addHighwayArch(190, -280, -0.42, 'മലമ്പുഴ ഡാം ഗാർഡൻ', 'MALAMPUZHA DAM ROAD', '#0369a1');
  addHighwayArch(40, 28, 0, '← കോട്ട • ↑ മലമ്പുഴ • വാളയാർ →', 'NH-544 JUNCTION', '#065f46');

  addPetrolPump(112, 18);
  addPetrolPump(265, -55);
  addHospital(88, -38);
  addATM(50, -18);
  addSafehouse(-85, 25);

  // Olavakkode Railway Tracks + Parked Express Train Coaches!
  const trackBed = new THREE.Mesh(new THREE.BoxGeometry(240, 0.25, 6.2), matGranite);
  trackBed.position.set(-165, 0.12, -198);
  scene.add(trackBed);
  for (let c = 0; c < 4; c++) {
    const coach = new THREE.Mesh(
      new THREE.BoxGeometry(16, 3.8, 3.3),
      new THREE.MeshStandardMaterial({ color: c === 0 ? 0x991b1b : 0x1e40af, roughness: 0.42, metalness: 0.28 })
    );
    coach.position.set(-195 + c * 17.6, 2.15, -198);
    scene.add(coach);
  }

  // 4. Expanded Instanced Palakkad Coconut Groves across the whole district (480 palms!)
  const dummy = new THREE.Object3D();
  const palmPositions = [];
  for (let i = 0; i < 480; i++) {
    const x = (Math.random() - 0.5) * 1040;
    const z = (Math.random() - 0.5) * 940 + 30;
    if (Math.abs(x) < 155 && Math.abs(z) < 155) continue;
    if (z < -310 && x > 20 && x < 360) continue;
    palmPositions.push({ x, z, s: 0.9 + Math.random() * 0.75, rot: Math.random() * Math.PI * 2 });
  }
  const tGeo = new THREE.CylinderGeometry(0.2, 0.36, 11.5, 5).translate(0, 5.75, 0);
  const tMat = new THREE.MeshStandardMaterial({ color: 0x5d4b3a, roughness: 0.94 });
  const cGeo = new THREE.ConeGeometry(4.2, 2.8, 6).translate(0, 11.4, 0);
  const cMat = new THREE.MeshStandardMaterial({ color: 0x265420, roughness: 0.86 });
  const tInst = new THREE.InstancedMesh(tGeo, tMat, palmPositions.length);
  const cInst = new THREE.InstancedMesh(cGeo, cMat, palmPositions.length);
  palmPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0.08); dummy.scale.set(p.s, p.s, p.s); dummy.updateMatrix();
    tInst.setMatrixAt(idx, dummy.matrix); cInst.setMatrixAt(idx, dummy.matrix);
  });
  tInst.instanceMatrix.needsUpdate = true; cInst.instanceMatrix.needsUpdate = true;
  scene.add(tInst, cInst);

  // 5. Distant Western Ghats & Nelliyampathy Mountain Ring
  const mMat = new THREE.MeshStandardMaterial({ color: 0x263830, roughness: 0.96 });
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2;
    const isPalakkadGap = Math.abs(Math.atan2(Math.sin(ang + 0.14), Math.cos(ang + 0.14))) < 0.25;
    const rad = 640 + (i % 3) * 55;
    const h = isPalakkadGap ? 28 : 115 + (i % 4) * 48;
    const r = isPalakkadGap ? 70 : 95 + (i % 3) * 32;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mMat);
    peak.position.set(Math.cos(ang) * rad, h * 0.42 - 8, Math.sin(ang) * rad);
    scene.add(peak);
  }

  // 6. Glowing 3D Bonus Checkpoint Rings across Palakkad!
  BONUS_CHECKPOINTS.forEach((cp) => {
    const cg = new THREE.Group();
    cg.position.set(cp.x, 0.3, cp.z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.28, 10, 32),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#2dd4bf').multiplyScalar(1.5) })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 2.2, 24, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x14b8a6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      })
    );
    pillar.position.y = 12;
    cg.add(ring, pillar);
    scene.add(cg);
    checkpointMeshes.push({ cp, group: cg, ring });
  });

  // Spatial Distance Chunk Streaming + Checkpoint Collection
  const update = (time, activePos, onCollect) => {
    waterMats.forEach((wm) => { wm.uniforms.uTime.value = time; });
    if (activePos) {
      for (const ch of chunks) {
        const d = Math.hypot(ch.cx - activePos.x, ch.cz - activePos.z);
        ch.obj.visible = d < ch.viewDist;
      }
    }
    checkpointMeshes.forEach(({ cp, group, ring }) => {
      if (bonusCollected.has(cp.id)) { group.visible = false; return; }
      ring.scale.setScalar(0.95 + Math.sin(time * 3.5) * 0.1);
      if (activePos && Math.hypot(cp.x - activePos.x, cp.z - activePos.z) < 7.8) {
        bonusCollected.add(cp.id);
        group.visible = false;
        onCollect(cp);
      }
    });
  };

  return {
    totalExtraInstances: palmPositions.length * 2,
    bonusCollected,
    update,
    waterMats
  };
}
