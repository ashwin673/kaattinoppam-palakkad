import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createMalayalamSignTexture } from './textures.js';
import { createReflectiveWaterMaterial } from './shaders.js';
import { BONUS_CHECKPOINTS } from './story.js';
import { HIGHWAY_SEGMENTS, ROUNDABOUT } from './road_data.js';

export { HIGHWAY_SEGMENTS, ROUNDABOUT };

export const RIVERS = [
  { name: 'ഭാരതപ്പുഴ', x: -875, z: 230, w: 68, len: 860, rotY: 0.22 },
  { name: 'കൽപ്പാത്തി പുഴ', x: -160, z: -340, w: 30, len: 520, rotY: 1.48 }
];

function createMultiLaneRoadTex(isDivided = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#20242b';
  ctx.fillRect(0, 0, 512, 512);
  // Crisp white shoulder lines + red/earth curb edge
  ctx.fillStyle = 'rgba(235,238,242,0.88)';
  ctx.fillRect(14, 0, 7, 512);
  ctx.fillRect(491, 0, 7, 512);
  // Inner dashed lane dividers
  ctx.fillStyle = 'rgba(240,242,246,0.78)';
  [136, 370].forEach((lx) => {
    ctx.fillRect(lx, 24, 6, 98);
    ctx.fillRect(lx, 276, 6, 98);
  });
  if (isDivided) {
    // 4-lane NH-544 double yellow/concrete median band!
    ctx.fillStyle = '#8b8e94';
    ctx.fillRect(244, 0, 24, 512);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(236, 0, 5, 512);
    ctx.fillRect(271, 0, 5, 512);
  } else {
    ctx.fillStyle = 'rgba(248,220,120,0.9)';
    ctx.fillRect(252, 24, 8, 108);
    ctx.fillRect(252, 280, 8, 108);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildExtendedPalakkadDistrict(scene, pbr) {
  const texStandard = createMultiLaneRoadTex(false);
  const texHighway = createMultiLaneRoadTex(true);
  const waterMats = [];
  const checkpointMeshes = [];
  const bonusCollected = new Set();
  const chunks = [];
  let mergedStaticMeshCount = 0;
  const colliders = [];
  const vehicleOnlyColliders = [];
  const circleColliders = [
    { x: ROUNDABOUT.x, z: ROUNDABOUT.z, r: ROUNDABOUT.islandRadius, label: 'Sultanpet Roundabout Island' },
    { x: 350, z: -562, r: 6.85, label: 'Malampuzha Garden Fountain' }
  ];
  const addDistBox = (x, z, w, d, label = 'district_building') => colliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, label });
  const addDistCircle = (x, z, r, label = 'district_pillar') => circleColliders.push({ x, z, r, label });
  const addVehicleOnlyBox = (x, z, w, d, label = 'district_restricted_zone') => vehicleOnlyColliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, label });

  const registerChunk = (obj, cx, cz, viewDist = 520) => {
    // These regional set pieces never animate at the mesh level. Combine their
    // geometry per material while retaining the chunk as a visibility unit.
    // The collision model remains independent, and animated water keeps its
    // original shared material uniforms after the geometry merge.
    obj.updateMatrixWorld(true);
    const inverseChunkWorld = new THREE.Matrix4().copy(obj.matrixWorld).invert();
    const buckets = new Map();
    const sources = [];
    const worldPos = new THREE.Vector3();
    obj.traverse((child) => {
      if (!child.isMesh || child.isInstancedMesh || Array.isArray(child.material) || child.material.transparent) return;
      const relative = new THREE.Matrix4().multiplyMatrices(inverseChunkWorld, child.matrixWorld);
      const geometry = child.geometry.clone().applyMatrix4(relative);
      worldPos.setFromMatrixPosition(child.matrixWorld);
      // Keep each batch spatially compact so Three.js can still reject it when
      // the camera looks away. A single batch for a whole town defeated the
      // original per-building frustum culling and increased visible draw calls.
      const cellX = Math.floor(worldPos.x / 48);
      const cellZ = Math.floor(worldPos.z / 48);
      const signature = `index:${geometry.index ? 'yes' : 'no'}|` + Object.entries(geometry.attributes)
        .map(([name, attr]) => `${name}:${attr.itemSize}:${attr.normalized}:${attr.array.constructor.name}`)
        .sort().join('|');
      const key = [cellX, cellZ, child.material.uuid, signature, child.castShadow, child.receiveShadow, child.renderOrder].join(':');
      if (!buckets.has(key)) buckets.set(key, { material: child.material, geometries: [], castShadow: false, receiveShadow: false, renderOrder: child.renderOrder });
      const bucket = buckets.get(key);
      bucket.geometries.push(geometry);
      bucket.castShadow ||= child.castShadow;
      bucket.receiveShadow ||= child.receiveShadow;
      sources.push(child);
    });

    for (const source of sources) source.parent?.remove(source);
    let mergedCount = 0;
    for (const bucket of buckets.values()) {
      if (!bucket.geometries.length) continue;
      const geometry = bucket.geometries.length === 1 ? bucket.geometries[0] : mergeGeometries(bucket.geometries, false);
      if (!geometry) {
        bucket.geometries.forEach((part) => obj.add(new THREE.Mesh(part, bucket.material)));
        continue;
      }
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, bucket.material);
      mesh.castShadow = bucket.castShadow;
      mesh.receiveShadow = bucket.receiveShadow;
      mesh.renderOrder = bucket.renderOrder;
      mesh.userData.mergedStaticGeometry = true;
      obj.add(mesh);
      mergedCount += bucket.geometries.length - 1;
    }
    obj.updateMatrixWorld(true);
    chunks.push({ obj, cx, cz, viewDist });
    mergedStaticMeshCount += mergedCount;
    return mergedCount;
  };

  // Reuse shared PBR materials to minimize draw calls & shader compiles!
  const matPlaster = new THREE.MeshStandardMaterial({ map: pbr.plaster.map, normalMap: pbr.plaster.normalMap, roughness: 0.88 });
  const matTerracotta = new THREE.MeshStandardMaterial({ map: pbr.terracotta.map, normalMap: pbr.terracotta.normalMap, roughness: 0.74 });
  const matGranite = new THREE.MeshStandardMaterial({ map: pbr.granite.map, normalMap: pbr.granite.normalMap, roughness: 0.82 });
  const matGlassBlue = new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, metalness: 0.45, roughness: 0.14, clearcoat: 1.0 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
  const matHazard = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 });
  const matWall = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.9 });

  // 1. Huge outer Palakkad valley floor (-1,250 .. +1,250)
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(2500, 2500),
    new THREE.MeshStandardMaterial({ color: 0x2a4a24, roughness: 0.96 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // 2. Render ALL multi-lane highway segments
  const roadMats = [];
  HIGHWAY_SEGMENTS.forEach((seg) => {
    const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
    const len = Math.hypot(dx, dz);
    const mat = new THREE.MeshStandardMaterial({
      map: seg.highway ? texHighway : texStandard,
      roughness: 0.68,
      metalness: 0.15
    });
    roadMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(seg.w, len + seg.w * 0.45), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan2(dx, dz);
    mesh.position.set((seg.ax + seg.bx) * 0.5, 0.032, (seg.az + seg.bz) * 0.5);
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // 3. Central Sultanpet Roundabout with monument island (exact match to ROUNDABOUT constants!)
  const rbOuter = new THREE.Mesh(new THREE.CylinderGeometry(ROUNDABOUT.outerRadius, ROUNDABOUT.outerRadius, 0.12, 32), new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.7 }));
  rbOuter.position.set(ROUNDABOUT.x, 0.04, ROUNDABOUT.z);
  const rbIsland = new THREE.Mesh(new THREE.CylinderGeometry(ROUNDABOUT.islandRadius - 0.4, ROUNDABOUT.islandRadius, 0.42, 24), new THREE.MeshStandardMaterial({ color: 0x2d6a30, roughness: 0.9 }));
  rbIsland.position.set(ROUNDABOUT.x, 0.21, ROUNDABOUT.z);
  const rbCurb = new THREE.Mesh(new THREE.TorusGeometry(ROUNDABOUT.islandRadius - 0.15, 0.28, 8, 24), matWall);
  rbCurb.rotation.x = Math.PI / 2; rbCurb.position.set(ROUNDABOUT.x, 0.32, ROUNDABOUT.z);
  const rbLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 4.2, 10), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.85, roughness: 0.25 }));
  rbLamp.position.set(ROUNDABOUT.x, 2.3, ROUNDABOUT.z);
  scene.add(rbOuter, rbIsland, rbCurb, rbLamp);

  // 4. Rivers & Malampuzha Reservoir (HUGE reflective lake!)
  const lakeMat = createReflectiveWaterMaterial();
  waterMats.push(lakeMat);
  const bigLake = new THREE.Mesh(new THREE.PlaneGeometry(540, 210, 24, 12), lakeMat);
  bigLake.rotation.x = -Math.PI / 2;
  bigLake.position.set(350, 0.12, -685);
  scene.add(bigLake);

  const damWall = new THREE.Mesh(new THREE.BoxGeometry(520, 26, 14), matGranite);
  damWall.position.set(350, 12.5, -590);
  damWall.receiveShadow = true;
  scene.add(damWall);

  RIVERS.forEach((r) => {
    const wm = createReflectiveWaterMaterial();
    waterMats.push(wm);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.len, 10, 20), wm);
    river.rotation.x = -Math.PI / 2; river.rotation.z = r.rotY;
    river.position.set(r.x, 0.02, r.z);
    scene.add(river);
  });

  // Wide Bharathapuzha Stone Bridge on Ottapalam Rd
  const bBridge = new THREE.Mesh(new THREE.BoxGeometry(88, 0.55, 22), matGranite);
  bBridge.position.set(-868, 0.28, 225); bBridge.rotation.y = 0.24;
  scene.add(bBridge);

  // Helper: Overhead Highway Arch
  const makeArch = (cx, cz, rotY, ml, en, bg = '#0f3d2e') => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY;
    [-12.5, 12.5].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 9.5, 8), matSteel);
      p.position.set(px, 4.75, 0); g.add(p);
    });
    const tex = createMalayalamSignTexture(ml, en, { bg, border: '#f8fafc', text: '#fefce8', sub: '#e2e8f0', width: 640, height: 150, lightBox: false });
    const board = new THREE.Mesh(new THREE.BoxGeometry(25.2, 3.0, 0.55), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }));
    board.position.y = 9.0; g.add(board);
    return g;
  };

  // Shared palettes & reused materials for varied district architecture (minimal draw-call cost)
  const matBrick = new THREE.MeshStandardMaterial({ color: 0x8f3a2c, roughness: 0.86 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.86 });
  const matOchre = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.84 });
  const matMint = new THREE.MeshStandardMaterial({ color: 0xbfd4c8, roughness: 0.84 });
  const matPeach = new THREE.MeshStandardMaterial({ color: 0xe3b49b, roughness: 0.84 });
  const matSlateBlue = new THREE.MeshStandardMaterial({ color: 0x8ea1b5, roughness: 0.82 });
  const matMaroon = new THREE.MeshStandardMaterial({ color: 0x7a1f28, roughness: 0.72 });
  const matMetalRoof = new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.45, metalness: 0.55 });
  const matGreenRoof = new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.62, metalness: 0.25 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.26 });
  const matTankBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x3f2618, roughness: 0.82 });
  const matBillboard = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const villaWalls = [matCream, matMint, matPeach, matSlateBlue, matPlaster, matOchre];

  // Helper: Distinct Region-Specific Kerala Architecture (streamed per chunk!)
  const addTownCluster = (cx, cz, ml, en, archRot = 0, bg = '#065f46', count = 6, style = 'villa') => {
    const cg = new THREE.Group();
    cg.add(makeArch(cx, cz, archRot, ml, en, bg));

    if (style === 'agraharam') {
      // Narrow terraced Kalpathy Brahmin row houses + pillared thinnai veranda + colorful temple gopuram!
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const bx = cx + side * 22;
        const bz = cz - 26 + row * 19;
        const wMat = i % 3 === 0 ? matCream : i % 3 === 1 ? matOchre : matPlaster;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11, 5.2, 16), wMat);
        body.position.set(bx, 2.6, bz);
        // Continuous sloped Mangalore tiled roof overhanging the veranda
        const roof = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.55, 17.5), matTerracotta);
        roof.position.set(bx - side * 1.1, 5.65, bz);
        roof.rotation.z = side * 0.26;
        // Front thinnai raised platform + wooden pillars
        const porch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 15.5), matGranite);
        porch.position.set(bx - side * 6.5, 0.35, bz);
        for (let pz = -6; pz <= 6; pz += 6) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.1, 6), matDarkWood);
          p.position.set(bx - side * 7.4, 2.55, bz + pz);
          cg.add(p);
        }
        cg.add(body, roof, porch);
        addDistBox(bx, bz, 11.4, 16.4, `${en}_agraharam_house`);
        addDistBox(bx - side * 6.5, bz, 2.6, 15.5, `${en}_thinnai_porch`);
      }
      // Iconic stepped Kalpathy Gopuram tower!
      const gopColors = [0xfde68a, 0xf59e0b, 0xd97706, 0xb45309, 0x92400e];
      for (let t = 0; t < 5; t++) {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(13 - t * 2.0, 2.8, 8.5 - t * 1.2),
          new THREE.MeshStandardMaterial({ color: gopColors[t], roughness: 0.6 })
        );
        tier.position.set(cx, 1.4 + t * 2.75, cz - 46);
        cg.add(tier);
      }
      addDistBox(cx, cz - 46, 13.0, 8.5, `${en}_gopuram`);
      const kalasam = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 8), matGold);
      kalasam.position.set(cx, 15.8, cz - 46);
      cg.add(kalasam);
    } else if (style === 'campus') {
      // Victoria College: Red-brick British-Kerala heritage blocks + arched colonnade + clocktower!
      const mainHall = new THREE.Mesh(new THREE.BoxGeometry(38, 10.5, 14), matBrick);
      mainHall.position.set(cx - 28, 5.25, cz - 28);
      const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(28, 5.5, 4), matTerracotta);
      mainRoof.rotation.y = Math.PI / 4; mainRoof.scale.set(1.15, 1, 0.52); mainRoof.position.set(cx - 28, 13.0, cz - 28);
      const colonnade = new THREE.Mesh(new THREE.BoxGeometry(38, 4.4, 3.2), matCream);
      colonnade.position.set(cx - 28, 2.2, cz - 19.5);
      // Clocktower spire
      const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 20, 7.2), matBrick);
      tower.position.set(cx - 28, 10, cz - 28);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(5.5, 6.2, 4), matMetalRoof);
      spire.rotation.y = Math.PI / 4; spire.position.set(cx - 28, 23, cz - 28);
      const clock = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 14), matCream);
      clock.rotation.x = Math.PI / 2; clock.position.set(cx - 28, 16.5, cz - 24.3);
      cg.add(mainHall, mainRoof, colonnade, tower, spire, clock);
      addDistBox(cx - 28, cz - 28, 38, 14, `${en}_main_hall`);
      addDistBox(cx - 28, cz - 19.5, 38, 3.2, `${en}_colonnade`);
      for (let i = 0; i < 3; i++) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(16, 8.2, 12), i % 2 === 0 ? matBrick : matCream);
        wing.position.set(cx + 26, 4.1, cz - 28 + i * 24);
        const wRoof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.6, 13.5), matTerracotta);
        wRoof.position.set(cx + 26, 8.5, cz - 28 + i * 24);
        cg.add(wing, wRoof);
        addDistBox(cx + 26, cz - 28 + i * 24, 16, 12, `${en}_wing_${i}`);
      }
    } else if (style === 'railway') {
      // Olavakkode Railway Colony: Cream+maroon station building, corrugated platform canopy & water tower!
      const station = new THREE.Mesh(new THREE.BoxGeometry(44, 7.8, 12), matCream);
      station.position.set(cx, 3.9, cz - 26);
      const band = new THREE.Mesh(new THREE.BoxGeometry(44.4, 1.8, 12.3), matMaroon);
      band.position.set(cx, 1.2, cz - 26);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(62, 0.45, 11), matMetalRoof);
      canopy.position.set(cx, 6.8, cz - 39);
      const towerLeg = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 13, 6), matSteel);
      towerLeg.position.set(cx + 38, 6.5, cz - 26);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 4.2, 12), matCream);
      tank.position.set(cx + 38, 14.5, cz - 26);
      cg.add(station, band, canopy, towerLeg, tank);
      addDistBox(cx, cz - 26, 44, 12, `${en}_station`);
      addDistCircle(cx + 38, cz - 26, 2.4, `${en}_water_tower`);
      for (let i = 0; i < 4; i++) {
        const qtr = new THREE.Mesh(new THREE.BoxGeometry(15, 5.2, 9), i % 2 === 0 ? matCream : matPeach);
        qtr.position.set(cx - 32 + i * 22, 2.6, cz + 28);
        const qRoof = new THREE.Mesh(new THREE.BoxGeometry(16, 0.45, 10), matMetalRoof);
        qRoof.position.set(cx - 32 + i * 22, 5.4, cz + 28);
        cg.add(qtr, qRoof);
        addDistBox(cx - 32 + i * 22, cz + 28, 15, 9, `${en}_quarters_${i}`);
      }
    } else if (style === 'commercial') {
      // Kalmandapam & Chandranagar: Modern multi-storey flat-roof concrete blocks w/ glass strips & Sintex tanks!
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + 0.35;
        const dist = 34 + (i % 2) * 16;
        const h = 9.5 + (i % 3) * 4.5;
        const w = 13 + (i % 2) * 4;
        const bx = cx + Math.cos(ang) * dist, bz = cz + Math.sin(ang) * dist;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 11), villaWalls[(i + 2) % villaWalls.length]);
        body.position.set(bx, h * 0.5, bz);
        // Dark horizontal commercial glass curtain band
        const glass = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, h * 0.38, 11.2), matGlassBlue);
        glass.position.set(bx, h * 0.55, bz);
        // Concrete parapet rim
        const rim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.85, 11.6), matWall);
        rim.position.set(bx, h + 0.4, bz);
        // Rooftop Sintex water tank!
        const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10), i % 2 === 0 ? matTankBlue : matSteel);
        wt.position.set(bx + w * 0.25, h + 1.6, bz);
        cg.add(body, glass, rim, wt);
        addDistBox(bx, bz, w, 11, `${en}_commercial_${i}`);
      }
    } else if (style === 'palace') {
      // Kollengode Palace & Paddy Plains: Grand ivory-gold Nalukettu estates w/ sweeping tiered roofs & finials!
      const pal = new THREE.Mesh(new THREE.BoxGeometry(36, 9.2, 22), matCream);
      pal.position.set(cx, 4.6, cz - 38);
      const palRoof1 = new THREE.Mesh(new THREE.ConeGeometry(28, 4.8, 4), matTerracotta);
      palRoof1.rotation.y = Math.PI / 4; palRoof1.scale.set(1.1, 1, 0.72); palRoof1.position.set(cx, 11.4, cz - 38);
      const palTop = new THREE.Mesh(new THREE.BoxGeometry(16, 4.2, 12), matOchre);
      palTop.position.set(cx, 13.5, cz - 38);
      const palRoof2 = new THREE.Mesh(new THREE.ConeGeometry(13, 3.6, 4), matTerracotta);
      palRoof2.rotation.y = Math.PI / 4; palRoof2.position.set(cx, 17.2, cz - 38);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 10), matGold);
      finial.position.set(cx, 19.4, cz - 38);
      cg.add(pal, palRoof1, palTop, palRoof2, finial);
      addDistBox(cx, cz - 38, 36, 22, `${en}_palace_main`);
      for (let i = 0; i < 4; i++) {
        const bx = cx + (i < 2 ? -32 : 32);
        const bz = cz + (i % 2 === 0 ? -12 : 24);
        const h = new THREE.Mesh(new THREE.BoxGeometry(14, 5.4, 12), matCream);
        h.position.set(bx, 2.7, bz);
        const r = new THREE.Mesh(new THREE.ConeGeometry(11.5, 4.2, 4), matTerracotta);
        r.rotation.y = Math.PI / 4; r.position.set(bx, 7.4, bz);
        cg.add(h, r);
        addDistBox(bx, bz, 14, 12, `${en}_palace_annex_${i}`);
      }
    } else if (style === 'tharavad') {
      // Ottapalam & Chittur: Classic Malabar tharavad mansions w/ high laterite plinths & deep overhanging gables!
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + 0.5;
        const dist = 36 + (i % 2) * 18;
        const bx = cx + Math.cos(ang) * dist, bz = cz + Math.sin(ang) * dist;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.4, 13), matBrick);
        plinth.position.set(bx, 0.7, bz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(13.5, 6.2, 11), i % 2 === 0 ? matCream : matOchre);
        body.position.set(bx, 4.5, bz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(12.2, 4.8, 4), matTerracotta);
        roof.rotation.y = Math.PI / 4; roof.position.set(bx, 10.0, bz);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.45, 12), matDarkWood);
        trim.position.set(bx, 7.6, bz);
        cg.add(plinth, body, roof, trim);
        addDistBox(bx, bz, 15.5, 13, `${en}_tharavad_${i}`);
      }
    } else if (style === 'highway') {
      // Walayar & Alathur NH-544: Roadside dhabas & steel sheds flanking highway shoulders!
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const bx = cx - 28 + row * 28;
        const bz = cz + side * 34;
        const shed = new THREE.Mesh(new THREE.BoxGeometry(18, 6.2 + (i % 2) * 2.5, 14), i % 2 === 0 ? matWall : matSlateBlue);
        shed.position.set(bx, (6.2 + (i % 2) * 2.5) * 0.5, bz);
        const sRoof = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.55, 15.5), matMetalRoof);
        sRoof.position.set(bx, 6.45 + (i % 2) * 2.5, bz);
        const awning = new THREE.Mesh(new THREE.BoxGeometry(18, 0.35, 3.8), i % 2 === 0 ? matHazard : matBillboard);
        awning.position.set(bx, 3.4, bz - side * 8.5);
        cg.add(shed, sRoof, awning);
        addDistBox(bx, bz, 18, 14, `${en}_highway_shed_${i}`);
      }
    } else if (style === 'hillside') {
      // Mannarkkad Foothills: Elevated stone-base hill houses w/ dark green metal roofs & timber decks!
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + 0.25;
        const dist = 34 + (i % 2) * 18;
        const bx = cx + Math.cos(ang) * dist, bz = cz + Math.sin(ang) * dist;
        const stone = new THREE.Mesh(new THREE.BoxGeometry(14, 1.8, 12), matGranite);
        stone.position.set(bx, 0.9, bz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(12, 5.4, 10), i % 2 === 0 ? matMint : matCream);
        body.position.set(bx, 4.5, bz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.0, 4), i % 2 === 0 ? matGreenRoof : matMetalRoof);
        roof.rotation.y = Math.PI / 4; roof.position.set(bx, 9.2, bz);
        cg.add(stone, body, roof);
        addDistBox(bx, bz, 14, 12, `${en}_hillside_${i}`);
      }
    } else {
      // Residential Colony ('villa'): Varied modern pastel Kerala villas w/ alternating roofs, compound walls & Sintex tanks!
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + 0.4;
        const dist = 34 + (i % 2) * 18;
        const h = 5.4 + (i % 3) * 2.2;
        const bx = cx + Math.cos(ang) * dist, bz = cz + Math.sin(ang) * dist;
        const body = new THREE.Mesh(new THREE.BoxGeometry(11.5, h, 9.8), villaWalls[i % villaWalls.length]);
        body.position.set(bx, h * 0.5, bz); body.receiveShadow = true;
        if (i % 2 === 0) {
          const roof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.6, 4), matTerracotta);
          roof.rotation.y = Math.PI / 4; roof.position.set(bx, h + 1.8, bz);
          cg.add(roof);
        } else {
          // Flat minimalist contemporary Kerala concrete roof + blue water tank!
          const slab = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.55, 11.0), matWall);
          slab.position.set(bx, h + 0.28, bz);
          const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 8), matTankBlue);
          wt.position.set(bx + 2.5, h + 1.25, bz);
          cg.add(slab, wt);
        }
        const cw = new THREE.Mesh(new THREE.BoxGeometry(16, 1.35, 14), matWall);
        cw.position.set(bx, 0.67, bz);
        cg.add(body, cw);
        addDistBox(bx, bz, 16, 14, `${en}_villa_compound_${i}`);
      }
    }
    scene.add(cg);
    registerChunk(cg, cx, cz, 560);
  };

  const addPetrolPump = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.7, 11), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 }));
    canopy.position.y = 5.8;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.3, 11.2), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 }));
    trim.position.y = 6.25;
    [[-7, -4], [7, -4], [-7, 4], [7, 4]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 5.8, 8), matPlaster);
      col.position.set(px, 2.9, pz); g.add(col);
      addDistCircle(x + px, z + pz, 0.42, 'petrol_pump_column');
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.35, 0.25), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('പെട്രോൾ പമ്പ്', 'PETROL • DIESEL • UPI', { bg: '#0b2f7a', text: '#fff', sub: '#fde047', lightBox: false })
    }));
    sign.position.set(0, 6.8, 5.5);
    g.add(canopy, trim, sign);
    scene.add(g); registerChunk(g, x, z, 480);
  };

  const addPoliceStation = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(16, 7.5, 11), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 }));
    body.position.y = 3.75; body.receiveShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.1, 11.2), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 }));
    stripe.position.y = 1.6;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 1.9), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('കേരള പോലീസ് സ്റ്റേഷൻ', 'PALAKKAD TOWN POLICE', { bg: '#1e3a8a', text: '#fef08a', sub: '#fff', lightBox: false })
    }));
    sign.position.set(0, 6.1, 5.6);
    g.add(body, stripe, sign);
    scene.add(g); registerChunk(g, x, z, 480);
    addDistBox(x, z, 16, 11, 'police_station');
  };

  const addShoppingComplex = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 16), matPlaster);
    frame.position.y = 8; frame.receiveShadow = true;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 16.3), matGlassBlue);
    glass.position.y = 8.5;
    const lot = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.85 }));
    lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0.06, 19);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('പാലക്കാട് കോംപ്ലക്സ്', 'SHOPPING & PARKING', { bg: '#0f172a', text: '#38bdf8', sub: '#fef08a', lightBox: false })
    }));
    sign.position.set(0, 14.8, 8.2);
    g.add(frame, glass, lot, sign);
    scene.add(g); registerChunk(g, x, z, 520);
    addDistBox(x, z, 28, 16, 'shopping_complex');
  };

  const addIndustrialZone = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    [-26, 26].forEach((ox, idx) => {
      const wh = new THREE.Mesh(new THREE.BoxGeometry(34, 10, 22), new THREE.MeshStandardMaterial({ color: idx === 0 ? 0x64748b : 0x475569, roughness: 0.8 }));
      wh.position.set(ox, 5, -18);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(35, 0.6, 23), new THREE.MeshStandardMaterial({ color: 0x1e3a5f }));
      roof.position.set(ox, 10.2, -18);
      g.add(wh, roof);
      addDistBox(x + ox, z - 18, 34, 22, `kanjikode_warehouse_${idx}`);
    });
    g.add(makeArch(0, 0, Math.PI / 2, 'കഞ്ചിക്കോട് വ്യവസായ മേഖല', 'KANJIKODE INDUSTRIAL AREA', '#334155'));
    scene.add(g); registerChunk(g, x, z, 600);
  };

  const addConstructionZone = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 0.4), matHazard);
      bar.position.set(i * 4.5, 0.55, 8);
      g.add(bar);
      addDistBox(x + i * 4.5, z + 8, 3.2, 0.5, 'construction_barrier');
    }
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 12, 3.4), matWall);
    pillar.position.set(0, 6, -4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 1.8, 4.2), matWall);
    beam.position.set(0, 12.2, -4);
    g.add(pillar, beam);
    scene.add(g); registerChunk(g, x, z, 460);
    addDistBox(x, z - 4, 3.4, 3.4, 'flyover_pillar');
  };

  const addHospital = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(22, 12, 14), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }));
    body.position.y = 6; body.receiveShadow = true;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.25), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossH.position.set(0, 9.6, 7.15);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.2, 0.25), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    crossV.position.set(0, 9.6, 7.15);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.0), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('ജില്ലാ ആശുപത്രി', 'DISTRICT HOSPITAL • 24H', { bg: '#f8fafc', text: '#b91c1c', sub: '#1e293b' })
    }));
    board.position.set(0, 5.2, 7.1);
    g.add(body, crossH, crossV, board);
    scene.add(g); registerChunk(g, x, z, 480);
    addDistBox(x, z, 22, 14, 'district_hospital');
  };

  const addATM = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0.22, z);
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 }));
    kiosk.position.y = 1.55;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.75), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('ATM', '24H CASH', { bg: '#0f172a', text: '#38bdf8', sub: '#fef08a', lightBox: false })
    }));
    screen.position.set(0, 2.55, 1.32);
    g.add(kiosk, screen); scene.add(g);
    addDistBox(x, z, 2.8, 2.6, 'atm_kiosk');
  };

  const addSafehouse = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const house = new THREE.Mesh(new THREE.BoxGeometry(14, 5.6, 11), new THREE.MeshStandardMaterial({ color: 0xfef3db, roughness: 0.85 }));
    house.position.y = 2.8;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.2, 3.5, 4), matTerracotta);
    roof.rotation.y = Math.PI / 4; roof.position.y = 7.3;
    // Realistic split compound wall with open central gate (4.8m wide!)
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.4, 0.65), matWall);
    wallL.position.set(-6.2, 0.7, 9);
    const wallR = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.4, 0.65), matWall);
    wallR.position.set(6.2, 0.7, 9);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.5), new THREE.MeshBasicMaterial({
      map: createMalayalamSignTexture('സേഫ്ഹൗസ് • വീട്', 'SAVE & OUTFITS', { bg: '#14532d', text: '#fef08a', sub: '#d1fae5', lightBox: false })
    }));
    sign.position.set(0, 4.4, 5.6);
    g.add(house, roof, wallL, wallR, sign);
    scene.add(g); registerChunk(g, x, z, 460);
    addDistBox(x, z, 14, 11, 'safehouse_villa');
    addDistBox(x - 6.2, z + 9, 7.6, 0.65, 'safehouse_compound_wall_l');
    addDistBox(x + 6.2, z + 9, 7.6, 0.65, 'safehouse_compound_wall_r');
  };

  // Build ALL 24 Real Palakkad Hubs & Landmarks!
  addPoliceStation(-62, -26);
  addShoppingComplex(108, -64);
  addHospital(96, -118);
  addPetrolPump(165, 32);
  addPetrolPump(465, -72);
  addATM(50, -18);
  addSafehouse(-135, 38);
  addIndustrialZone(695, -108);
  addConstructionZone(225, 145);

  addTownCluster(-12, -135, 'വിക്ടോറിയ കോളേജ്', 'VICTORIA COLLEGE • PALAKKAD', 0, '#7c2d12', 5, 'campus');
  addTownCluster(-145, 68, 'കരുണാകരൻ കോളനി', 'RESIDENTIAL NEIGHBOURHOOD', 0.2, '#065f46', 6, 'villa');
  addTownCluster(295, -24, 'കൽമണ്ഡപം', 'KALMANDAPAM JUNCTION', Math.PI / 2, '#0f766e', 6, 'commercial');
  addTownCluster(465, -72, 'ചന്ദ്രനഗർ', 'CHANDRANAGAR • NH-544', Math.PI / 2, '#1d4ed8', 6, 'commercial');
  addTownCluster(-55, -265, 'കൽപ്പാത്തി അഗ്രഹാരം', 'KALPATHY HERITAGE VILLAGE', 0, '#9a3412', 6, 'agraharam');
  addTownCluster(-290, -310, 'ഒലവക്കോട് റെയിൽവേ ജംഗ്ഷൻ', 'OLAVAKKODE JN • NH-966', 0.65, '#1e3a8a', 7, 'railway');
  addTownCluster(890, -135, 'വാളയാർ ചെക്ക്പോസ്റ്റ്', 'WALAYAR • NH-544 BORDER', Math.PI / 2, '#991b1b', 6, 'highway');
  addTownCluster(470, 420, 'ചിറ്റൂർ ടൗൺ', 'CHITTUR • PALAKKAD', -0.7, '#0f766e', 6, 'tharavad');
  addTownCluster(420, 815, 'കൊല്ലങ്കോട് കൊട്ടാരം', 'KOLLENGODE • PADDY PLAINS', 0.15, '#92400e', 6, 'palace');
  addTownCluster(-455, 620, 'ആലത്തൂർ ബൈപ്പാസ്', 'ALATHUR • NH-544', -0.8, '#1e40af', 6, 'highway');
  addTownCluster(-840, 225, 'ഒറ്റപ്പാലം • ഭാരതപ്പുഴ', 'OTTAPALAM • NILA RIVER', Math.PI / 2, '#065f46', 6, 'tharavad');
  addTownCluster(-690, -610, 'മണ്ണാർക്കാട് • NH-966', 'MANNARKKAD • SILENT VALLEY', 0.72, '#14532d', 6, 'hillside');
  scene.add(makeArch(350, -540, -0.45, 'മലമ്പുഴ ഡാം ഗാർഡൻ', 'MALAMPUZHA DAM ROAD', '#0369a1'));
  scene.add(makeArch(40, 28, 0, '← കോട്ട • ↑ മലമ്പുഴ • വാളയാർ NH-544 →', 'SULTANPET JUNCTION', '#065f46'));

  // Complete Malampuzha Dam Gardens: landscaped lawns, circular fountain, benches, viewing deck & flowerbeds!
  const garden = new THREE.Group();
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x2e6f31, roughness: 0.92 });
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(118, 0.28, 48), lawnMat);
  lawn.position.set(350, 0.14, -562); lawn.receiveShadow = true;
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(112, 0.34, 6.2), matGranite);
  walkway.position.set(350, 0.17, -562);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(84, 0.45, 5.5), matWall);
  deck.position.set(350, 0.26, -582);
  const fRing = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.65, 10, 28), matGranite);
  fRing.rotation.x = Math.PI / 2; fRing.position.set(350, 0.65, -562);
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(5.8, 24), lakeMat);
  fWater.rotation.x = -Math.PI / 2; fWater.position.set(350, 0.56, -562);
  const fCore = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 3.2, 10), matWall);
  fCore.position.set(350, 1.8, -562);
  garden.add(lawn, walkway, deck, fRing, fWater, fCore);
  [318, 336, 364, 382].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.95), matDarkWood);
    bench.position.set(bx, 0.56, -554);
    const flower = new THREE.Mesh(new THREE.BoxGeometry(10, 0.5, 4.2), new THREE.MeshStandardMaterial({ color: bx % 4 === 0 ? 0xd946ef : 0xf59e0b, roughness: 0.85 }));
    flower.position.set(bx, 0.42, -572);
    garden.add(bench, flower);
  });
  scene.add(garden);
  registerChunk(garden, 350, -562, 620);

  // Solid dam wall + reservoir vehicle restriction
  addDistBox(350, -590, 520, 14, 'malampuzha_dam_wall');
  addVehicleOnlyBox(350, -685, 540, 210, 'malampuzha_reservoir');

  // Olavakkode Railway Tracks + Express Train Coaches!
  const trackBed = new THREE.Mesh(new THREE.BoxGeometry(360, 0.28, 7.2), matGranite);
  trackBed.position.set(-290, 0.14, -355);
  scene.add(trackBed);
  for (let c = 0; c < 6; c++) {
    const coach = new THREE.Mesh(
      new THREE.BoxGeometry(18, 4.0, 3.5),
      new THREE.MeshStandardMaterial({ color: c === 0 ? 0x991b1b : 0x1e40af, roughness: 0.42, metalness: 0.28 })
    );
    coach.position.set(-340 + c * 19.8, 2.25, -355);
    scene.add(coach);
    addDistBox(-340 + c * 19.8, -355, 18, 3.5, `train_coach_${c}`);
  }

  // 5. Giant Instanced Coconut Groves spanning the entire 2,100 x 1,940 Palakkad Valley!
  const dummy = new THREE.Object3D();
  const palmPositions = [];
  for (let i = 0; i < 650; i++) {
    const x = (Math.random() - 0.5) * 2000;
    const z = (Math.random() - 0.5) * 1850 + 40;
    if (Math.abs(x) < 175 && Math.abs(z) < 175) continue;
    if (z < -540 && x > 60 && x < 640) continue;
    palmPositions.push({ x, z, s: 1.0 + Math.random() * 0.85, rot: Math.random() * Math.PI * 2 });
  }
  const tGeo = new THREE.CylinderGeometry(0.22, 0.38, 12, 5).translate(0, 6, 0);
  const cGeo = new THREE.ConeGeometry(4.6, 3.0, 6).translate(0, 11.8, 0);
  const tInst = new THREE.InstancedMesh(tGeo, new THREE.MeshStandardMaterial({ color: 0x5d4b3a, roughness: 0.94 }), palmPositions.length);
  const cInst = new THREE.InstancedMesh(cGeo, new THREE.MeshStandardMaterial({ color: 0x265420, roughness: 0.86 }), palmPositions.length);
  palmPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0.08); dummy.scale.set(p.s, p.s, p.s); dummy.updateMatrix();
    tInst.setMatrixAt(idx, dummy.matrix); cInst.setMatrixAt(idx, dummy.matrix);
  });
  tInst.instanceMatrix.needsUpdate = true; cInst.instanceMatrix.needsUpdate = true;
  scene.add(tInst, cInst);

  // 6. Western Ghats & Nelliyampathy Horizon Mountain Ring (radius ~1,200!)
  const mMat = new THREE.MeshStandardMaterial({ color: 0x2b4034, roughness: 0.96 });
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const isGap = Math.abs(Math.atan2(Math.sin(ang + 0.14), Math.cos(ang + 0.14))) < 0.22;
    const rad = 1140 + (i % 3) * 85;
    const h = isGap ? 45 : 190 + (i % 4) * 70;
    const r = isGap ? 110 : 155 + (i % 3) * 45;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mMat);
    peak.position.set(Math.cos(ang) * rad, h * 0.42 - 12, Math.sin(ang) * rad);
    scene.add(peak);
  }

  // 7. 12 Glowing 3D Bonus Checkpoint Rings across Palakkad!
  BONUS_CHECKPOINTS.forEach((cp) => {
    const cg = new THREE.Group(); cg.position.set(cp.x, 0.3, cp.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.3, 10, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2dd4bf').multiplyScalar(1.5) }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.6;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.4, 28, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    pillar.position.y = 14;
    cg.add(ring, pillar); scene.add(cg);
    checkpointMeshes.push({ cp, group: cg, ring });
  });

  const update = (time, activePos, onCollect) => {
    waterMats.forEach((wm) => { wm.uniforms.uTime.value = time; });
    if (activePos) {
      for (const ch of chunks) {
        ch.obj.visible = Math.hypot(ch.cx - activePos.x, ch.cz - activePos.z) < ch.viewDist;
      }
    }
    checkpointMeshes.forEach(({ cp, group, ring }) => {
      if (bonusCollected.has(cp.id)) { group.visible = false; return; }
      ring.scale.setScalar(0.95 + Math.sin(time * 3.5) * 0.1);
      if (activePos && Math.hypot(cp.x - activePos.x, cp.z - activePos.z) < 8.5) {
        bonusCollected.add(cp.id); group.visible = false; onCollect(cp);
      }
    });
  };

  return {
    totalExtraInstances: palmPositions.length * 2,
    bonusCollected,
    colliders,
    circleColliders,
    vehicleOnlyColliders,
    roadMats,
    mergedStaticMeshCount,
    update,
    waterMats
  };
}
