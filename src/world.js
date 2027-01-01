import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  createMalayalamSignTexture,
  createShopfrontTexture,
  createAwningTexture
} from './textures.js';
import { createReflectiveWaterMaterial, createVolumetricShaftMaterial } from './shaders.js';
import { ROAD_COORDS, ROAD_WIDTH, FORT_BOUNDS } from './road_data.js';

export { ROAD_COORDS, ROAD_WIDTH, FORT_BOUNDS };

function createPinnatePalmFrondGeometry(length = 4.8, spread = 1.08, droop = 1.0) {
  const positions = [];
  const colors = [];
  const indices = [];
  const pushVertex = (x, y, z, shade) => {
    positions.push(x, y, z);
    colors.push(0.66 * shade, 0.84 * shade, 0.58 * shade);
    return positions.length / 3 - 1;
  };
  const centerY = (t) => 0.28 * Math.sin(t * Math.PI * 0.88) - droop * t * t * 1.28;
  // Central rib: a narrow raised strip follows the natural arch and droop.
  for (let i = 0; i < 18; i++) {
    const t0 = i / 18, t1 = (i + 1) / 18;
    const z0 = t0 * length, z1 = t1 * length;
    const y0 = centerY(t0), y1 = centerY(t1);
    const a = pushVertex(-0.045, y0, z0, 0.78);
    const b = pushVertex(0.045, y0, z0, 0.92);
    const c = pushVertex(-0.035, y1, z1, 0.78);
    const d = pushVertex(0.035, y1, z1, 0.92);
    indices.push(a, c, b, b, c, d);
  }
  // Paired tapered pinnae create the recognizable feathered coconut crown.
  for (let i = 2; i < 18; i++) {
    const t = i / 19;
    const z = t * length;
    const y = centerY(t);
    const taper = Math.sin(Math.PI * t) ** 0.68;
    const sideLength = spread * taper;
    for (const side of [-1, 1]) {
      const base = pushVertex(side * 0.025, y, z, 0.82);
      const shoulder = pushVertex(side * sideLength * 0.56, y - 0.13 * taper, z + 0.12 * length / 4.8, 1.0);
      const tip = pushVertex(side * sideLength, y - (0.32 + 0.32 * t) * taper, z + 0.2 * length / 4.8, 0.72);
      indices.push(base, shoulder, tip);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildPalakkadWorld(scene, pbr) {
  const rand = mulberry32(2026);
  const colliders = [];
  const circleColliders = [];
  const vehicleOnlyColliders = [];
  const waterMaterials = [];
  const volumetricMaterials = [];
  const poolMaterials = [];
  const lanternMeshes = [];
  const instancedGroups = [];
  let totalInstances = 0;

  const addBoxCollider = (x, z, w, d, label = 'world_building') => {
    colliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, label });
  };
  const addCircleCollider = (x, z, r, label = 'world_pillar') => {
    circleColliders.push({ x, z, r, label });
  };
  const addVehicleOnlyBox = (x, z, w, d, label = 'restricted_vehicle_zone') => {
    vehicleOnlyColliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, label });
  };

  // Shared PBR Materials
  const matTerrain = new THREE.MeshStandardMaterial({
    map: pbr.terrain.map,
    normalMap: pbr.terrain.normalMap,
    roughnessMap: pbr.terrain.roughnessMap,
    roughness: 0.94,
    metalness: 0.02
  });
  const matAsphaltPlain = new THREE.MeshStandardMaterial({
    color: 0x1d2026,
    normalMap: pbr.asphalt.normalMap,
    roughnessMap: pbr.asphalt.roughnessMap,
    roughness: 0.64,
    metalness: 0.2,
    envMapIntensity: 1.5
  });
  const matLaterite = new THREE.MeshStandardMaterial({
    map: pbr.laterite.map,
    normalMap: pbr.laterite.normalMap,
    roughnessMap: pbr.laterite.roughnessMap,
    roughness: 0.9,
    metalness: 0.04
  });
  const matTerracotta = new THREE.MeshStandardMaterial({
    map: pbr.terracotta.map,
    normalMap: pbr.terracotta.normalMap,
    roughnessMap: pbr.terracotta.roughnessMap,
    roughness: 0.72,
    metalness: 0.05
  });
  const matPlaster = new THREE.MeshStandardMaterial({
    map: pbr.plaster.map,
    normalMap: pbr.plaster.normalMap,
    roughnessMap: pbr.plaster.roughnessMap,
    roughness: 0.88,
    metalness: 0.02
  });
  const matSidewalk = new THREE.MeshStandardMaterial({
    map: pbr.granite.map,
    normalMap: pbr.granite.normalMap,
    roughnessMap: pbr.granite.roughnessMap,
    roughness: 0.78,
    metalness: 0.06
  });
  const matFacade = new THREE.MeshStandardMaterial({
    map: pbr.facade.map,
    emissive: new THREE.Color('#ffcb7a'),
    emissiveMap: pbr.facade.emissiveMap,
    emissiveIntensity: 0.95,
    normalMap: pbr.facade.normalMap,
    roughnessMap: pbr.facade.roughnessMap,
    roughness: 0.7,
    metalness: 0.14
  });
  const matBark = new THREE.MeshStandardMaterial({
    map: pbr.bark.map,
    normalMap: pbr.bark.normalMap,
    roughness: 0.92,
    metalness: 0.02
  });
  const matDarkFrame = new THREE.MeshStandardMaterial({ color: 0x161414, roughness: 0.5, metalness: 0.35 });
  const matChajja = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.85 });
  const matWindowLit = new THREE.MeshStandardMaterial({
    color: 0xffd185,
    emissive: new THREE.Color('#ffc46b'),
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.25
  });
  const matAwningRed = new THREE.MeshStandardMaterial({ map: createAwningTexture('#9e241d', '#9e241d'), roughness: 0.8 });
  const matAwningStripe = new THREE.MeshStandardMaterial({ map: createAwningTexture('#9e241d', '#f2ece1'), roughness: 0.82 });
  const matAwningCream = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.85 });
  const shopTexA = createShopfrontTexture('#ffd082');
  const shopTexB = createShopfrontTexture('#ffe0a8');
  const matShopGlassA = new THREE.MeshStandardMaterial({
    map: shopTexA,
    emissive: new THREE.Color('#ffcb76'),
    emissiveMap: shopTexA,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    metalness: 0.3
  });
  const matShopGlassB = new THREE.MeshStandardMaterial({
    map: shopTexB,
    emissive: new THREE.Color('#ffd48c'),
    emissiveMap: shopTexB,
    emissiveIntensity: 0.42,
    roughness: 0.15,
    metalness: 0.3
  });
  const matLampGreen = new THREE.MeshStandardMaterial({ color: 0x114536, metalness: 0.55, roughness: 0.4 });
  const matLampBulb = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2d6').multiplyScalar(1.18) });
  const matPool = new THREE.MeshBasicMaterial({
    map: pbr.lightPool,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  poolMaterials.push(matPool);
  const roadMats = [matAsphaltPlain];

  // 1. Base Ground Terrain
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1150, 1150), matTerrain);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Crisp Dark Asphalt Road Grid with White Dashed Center & Solid Shoulder Lines + Tactile Sidewalks
  const roadGroup = new THREE.Group();
  const roadSpan = 310;
  ROAD_COORDS.forEach((rc) => {
    const nsMat = new THREE.MeshStandardMaterial({
      map: pbr.asphalt.map.clone(),
      normalMap: pbr.asphalt.normalMap,
      roughnessMap: pbr.asphalt.roughnessMap.clone(),
      roughness: 0.68,
      metalness: 0.18,
      envMapIntensity: 1.55
    });
    nsMat.map.needsUpdate = true;
    nsMat.map.repeat.set(1, 14);
    nsMat.roughnessMap.needsUpdate = true;
    nsMat.roughnessMap.repeat.set(1, 14);
    roadMats.push(nsMat);

    const nsGeo = new THREE.PlaneGeometry(ROAD_WIDTH, roadSpan);
    const nsMesh = new THREE.Mesh(nsGeo, nsMat);
    nsMesh.rotation.x = -Math.PI / 2;
    nsMesh.position.set(rc, 0.04, 0);
    nsMesh.receiveShadow = true;
    roadGroup.add(nsMesh);

    const ewMesh = new THREE.Mesh(nsGeo, nsMat);
    ewMesh.rotation.x = -Math.PI / 2;
    ewMesh.rotation.z = Math.PI / 2;
    ewMesh.position.set(0, 0.045, rc);
    ewMesh.receiveShadow = true;
    roadGroup.add(ewMesh);
  });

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

  // Raised concrete sidewalks + crisp tactile yellow edge strip along hero avenue!
  const tactileMat = new THREE.MeshStandardMaterial({ color: 0xd9b326, roughness: 0.8 });
  [-80, 0, 80].forEach((bx) => {
    [-80, 0, 80].forEach((bz) => {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(64, 0.24, 64), matSidewalk);
      pad.position.set(bx, 0.1, bz);
      pad.receiveShadow = true;
      roadGroup.add(pad);
    });
  });
  // Yellow tactile paving guide strips flanking main hero avenue (x = 40)
  [32.2, 47.8].forEach((tx) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 220), tactileMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(tx, 0.23, 0);
    roadGroup.add(strip);
  });
  scene.add(roadGroup);

  // Helper: Crisp Backlit Malayalam Shop Signboard (bright white lightbox like reference!)
  const addSign = (x, y, z, rotY, w, h, ml, en, opts = {}) => {
    const tex = createMalayalamSignTexture(ml, en, opts);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(opts.emissiveColor || '#ffffff'),
      emissiveMap: tex,
      emissiveIntensity: opts.emissiveIntensity ?? 0.92,
      roughness: 0.25,
      metalness: 0.08
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.18),
      matDarkFrame
    );
    back.position.set(x, y, z);
    back.rotation.y = rotY;
    back.translateZ(-0.1);
    scene.add(back);
    return mesh;
  };

  // Helper: Authentic Recessed Window with Mullions, Glowing Warm Interior & Chajja Sunshade!
  const addDetailedWindow = (parent, x, y, z, rotY = 0, w = 1.45, h = 1.55) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), matDarkFrame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matWindowLit);
    glass.position.z = 0.07;
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.14), matDarkFrame);
    mullV.position.z = 0.04;
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.14), matDarkFrame);
    mullH.position.set(0, h * 0.22, 0.04);
    // Concrete Kerala rain sunshade ledge (chajja!)
    const chajja = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.1, 0.55), matChajja);
    chajja.position.set(0, h * 0.5 + 0.16, 0.24);
    wg.add(frame, glass, mullV, mullH, chajja);
    parent.add(wg);
  };

  // Helper: Authentic Gabled Two-Storey Kerala Building with Mangalore Terracotta Tile Roof!
  const buildGabledKeralaHouse = (x, z, w, d, wallH, opts = {}) => {
    const {
      rotY = 0,
      plasterColor = 0xe9e4d8,
      roofColor = 0xffffff,
      gableH = 3.2,
      shopFront = false,
      awningMat = matAwningRed,
      signs = [],
      glassMat = matShopGlassA
    } = opts;

    const g = new THREE.Group();
    g.position.set(x, 0.22, z);
    g.rotation.y = rotY;

    const bMat = matPlaster.clone();
    bMat.color.setHex(plasterColor);
    const rMat = roofColor === 0xffffff ? matTerracotta : matTerracotta.clone();
    if (roofColor !== 0xffffff) rMat.color.setHex(roofColor);

    // Main masonry box
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, wallH, d, 2, 0.08), bMat);
    body.position.y = wallH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Base granite plinth trim
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(w + 0.14, 0.35, d + 0.14, 2, 0.045), matSidewalk);
    plinth.position.y = 0.175;
    g.add(plinth);

    // True triangular gable ends (extruded along Z axis)
    const tri = new THREE.Shape();
    tri.moveTo(-w * 0.5, 0);
    tri.lineTo(w * 0.5, 0);
    tri.lineTo(0, gableH);
    tri.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false });
    gableGeo.translate(0, wallH, -d * 0.5);
    const gableMesh = new THREE.Mesh(gableGeo, bMat);
    gableMesh.castShadow = true;
    gableMesh.receiveShadow = true;
    g.add(gableMesh);

    // Small decorative attic vent on gable front
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.14), matDarkFrame);
    vent.position.set(0, wallH + gableH * 0.42, d * 0.5 + 0.04);
    g.add(vent);

    // Two pitched Mangalore terracotta roof planes with realistic overhanging eaves!
    const slopeLen = Math.hypot(w * 0.5 + 0.85, gableH + 0.45);
    const slopeAng = Math.atan2(gableH, w * 0.5);
    const roofSlabGeo = new THREE.BoxGeometry(slopeLen, 0.24, d + 1.4);
    [-1, 1].forEach((side) => {
      const slab = new THREE.Mesh(roofSlabGeo, rMat);
      slab.position.set(side * (w * 0.25 + 0.32), wallH + gableH * 0.5 - 0.06, 0);
      slab.rotation.z = -side * slopeAng;
      slab.castShadow = true;
      slab.receiveShadow = true;
      g.add(slab);
    });
    // Ridge beam cap
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, d + 1.45), matDarkFrame);
    ridge.position.set(0, wallH + gableH + 0.08, 0);
    g.add(ridge);

    // Side & front detailed windows with chajja ledges!
    if (wallH >= 6.5) {
      [-d * 0.26, d * 0.26].forEach((wz) => {
        addDetailedWindow(g, w * 0.5 + 0.02, 5.25, wz, Math.PI / 2, 1.35, 1.45);
        addDetailedWindow(g, w * 0.5 + 0.02, 2.05, wz, Math.PI / 2, 1.35, 1.45);
        addDetailedWindow(g, -w * 0.5 - 0.02, 5.25, wz, -Math.PI / 2, 1.35, 1.45);
      });
      if (shopFront) {
        // Upper windows on front wall
        [-w * 0.3, 0, w * 0.3].forEach((wx) => {
          addDetailedWindow(g, wx, 5.25, d * 0.5 + 0.02, 0, 1.25, 1.45);
        });
      }
    }

    // Ground-floor continuous lit Kerala shopfront + slanted awning + backlit signboards!
    if (shopFront) {
      const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.2, 2.75), glassMat);
      glassPane.position.set(0, 1.55, d * 0.5 + 0.05);
      g.add(glassPane);

      // Slanted fabric awning protruding onto the sidewalk
      const awning = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.14, 2.2), awningMat);
      awning.position.set(0, 3.05, d * 0.5 + 0.98);
      awning.rotation.x = 0.26;
      awning.castShadow = true;
      g.add(awning);

      // Concrete veranda columns & awning support posts
      [-w * 0.45, w * 0.45].forEach((px) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.05, 0.32), matChajja);
        col.position.set(px, 1.52, d * 0.5 + 1.85);
        col.castShadow = true;
        g.add(col);
      });

      // Upper-floor concrete balcony slab & handrail when 2-storey
      if (wallH >= 6.5) {
        const balc = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.18, 1.15), matChajja);
        balc.position.set(0, 4.35, d * 0.5 + 0.58);
        balc.castShadow = true;
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.08, 0.08), matDarkFrame);
        rail.position.set(0, 5.15, d * 0.5 + 1.08);
        g.add(balc, rail);
        for (let rx = -w * 0.42; rx <= w * 0.42; rx += 1.05) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), matDarkFrame);
          post.position.set(rx, 4.78, d * 0.5 + 1.08);
          g.add(post);
        }
        // Iconic Kerala outdoor AC condenser box on side wall
        const ac = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.92), matChajja);
        ac.position.set(w * 0.5 + 0.22, 4.65, 0);
        const acFan = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), matDarkFrame);
        acFan.rotation.z = Math.PI / 2;
        acFan.position.set(w * 0.5 + 0.42, 4.65, -0.14);
        g.add(ac, acFan);
      }

      // Optional crisp backlit white fascia Malayalam signboards
      signs.forEach((sg, idx) => {
        const sw = (w - 1.2) / signs.length - 0.3;
        const sx = -((w - 1.2) * 0.5) + sw * 0.5 + idx * (sw + 0.3) + 0.15;
        const sTex = createMalayalamSignTexture(sg.ml, sg.en, sg.opts || {});
        const sMat = new THREE.MeshStandardMaterial({
          map: sTex,
          emissive: new THREE.Color(sg.opts?.emissiveColor || '#ffffff'),
          emissiveMap: sTex,
          emissiveIntensity: sg.opts?.emissiveIntensity ?? 0.4,
          roughness: 0.22
        });
        const sMesh = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.95, 0.16), sMat);
        sMesh.position.set(sx, 3.82, d * 0.5 + 0.14);
        g.add(sMesh);
      });
    }

    scene.add(g);
    const rot = Math.abs(Math.sin(rotY)) > 0.7;
    addBoxCollider(x, z, rot ? d : w, rot ? w : d, signs[0]?.en || 'kerala_building');
  };

  // Helper: Sleek Green Kerala Curved-Arm Streetlamp + Ground Light Pool + Soft Volumetric Cone!
  const heroLampPositions = [];
  const heroPointLights = [];
  const addKeralaStreetlamp = (x, z, armDirX = -1, withRealLight = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0.22, z);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 6.8, 8), matLampGreen);
    pole.position.y = 3.4;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.11, 0.11), matLampGreen);
    arm.position.set(armDirX * 0.85, 6.72, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.42), matLampBulb);
    head.position.set(armDirX * 1.55, 6.62, 0);
    g.add(pole, arm, head);

    // Subtle soft volumetric cone under lamp (tuned very gently like real evening haze!)
    const vMat = createVolumetricShaftMaterial('#ffdfa8', 0.052);
    volumetricMaterials.push(vMat);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 3.8, 6.5, 14, 1, true), vMat);
    cone.position.set(armDirX * 1.55, 3.35, 0);
    g.add(cone);

    // Ground warm light pool decal on asphalt & sidewalk!
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 14.5), matPool);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x + armDirX * 2.2, 0.08, z);
    scene.add(pool);

    // Real PointLight ONLY on hero foreground lamps (auto-toggled OFF in daylight!)
    if (withRealLight) {
      const pl = new THREE.PointLight('#ffdca0', 38, 28, 1.6);
      pl.position.set(x + armDirX * 1.65, 6.1, z);
      scene.add(pl);
      heroPointLights.push(pl);
    }

    // Compact concrete pole base plinth
    if (Math.abs(x - 40) < 16 && Math.abs(z) < 55) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.62), matChajja);
      curb.position.y = 0.18;
      curb.receiveShadow = true;
      g.add(curb);
    }
    scene.add(g);
    heroLampPositions.push(new THREE.Vector3(x, 6.95, z));
  };

  // Helper: Realistic Curved Coconut Palm (arched pinnate blades + slender curved trunk!)
  const palmFrondMat = new THREE.MeshStandardMaterial({
    color: 0xf4fff0,
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide
  });
  const buildDetailedPalm = (x, z, scale = 1.0, leanDir = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.15, z);

    // Multi-segment gently curved trunk
    let cx = 0, cy = 0, cz = 0;
    const segs = 5;
    const segH = 2.15 * scale;
    for (let s = 0; s < segs; s++) {
      const rBot = (0.31 - s * 0.032) * scale;
      const rTop = (0.27 - s * 0.032) * scale;
      const tilt = 0.045 + s * 0.032;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.15, 7), matBark);
      seg.position.set(cx + Math.cos(leanDir) * tilt * segH * 0.5, cy + segH * 0.5, cz + Math.sin(leanDir) * tilt * segH * 0.5);
      seg.rotation.z = -Math.cos(leanDir) * tilt;
      seg.rotation.x = Math.sin(leanDir) * tilt;
      seg.castShadow = true;
      g.add(seg);
      cx += Math.cos(leanDir) * tilt * segH;
      cy += segH * 0.98;
      cz += Math.sin(leanDir) * tilt * segH;
    }

    // 10 drooping arched coconut fronds built as curved 3-segment blades!
    const crown = new THREE.Group();
    crown.position.set(cx, cy, cz);
    const bladeCount = 10;
    for (let f = 0; f < bladeCount; f++) {
      const yaw = (f / bladeCount) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      const fg = new THREE.Group();
      fg.rotation.y = yaw;
      const droop = f % 2 === 0 ? 0.35 : 0.65;
      const blade = new THREE.Mesh(createPinnatePalmFrondGeometry(4.8 * scale, 1.08 * scale, 0.72 + droop), palmFrondMat);
      blade.castShadow = true;
      blade.receiveShadow = true;
      fg.add(blade);
      crown.add(fg);
    }
    g.add(crown);
    if (Math.abs(x - 40) < 16 && Math.abs(z) < 55) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 2.05), matChajja);
      planter.position.y = 0.18;
      planter.receiveShadow = true;
      g.add(planter);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.38, 1.65), matBark);
      soil.position.y = 0.18;
      g.add(soil);
    }
    scene.add(g);
  };

  // Helper: Lush Broadleaf Kerala Shade / Rain Tree (clustered dark-green canopy like reference!)
  const canopyMatA = new THREE.MeshStandardMaterial({ color: 0x1f3d1c, roughness: 0.86, metalness: 0.02 });
  const canopyMatB = new THREE.MeshStandardMaterial({ color: 0x2a4f22, roughness: 0.84, metalness: 0.02 });
  const buildShadeTree = (x, z, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.2, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.44 * scale, 3.8 * scale, 8), matBark);
    trunk.position.y = 1.9 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const offsets = [
      [0, 5.2, 0, 2.3], [-1.7, 4.4, 0.9, 1.75], [1.8, 4.5, -0.8, 1.8],
      [-0.8, 5.0, -1.6, 1.7], [1.1, 4.8, 1.5, 1.65], [0, 6.4, 0.3, 1.55]
    ];
    offsets.forEach(([ox, oy, oz, r], idx) => {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r * scale, 1),
        idx % 2 === 0 ? canopyMatA : canopyMatB
      );
      puff.position.set(ox * scale, oy * scale, oz * scale);
      puff.scale.set(1.15, 0.85, 1.1);
      puff.castShadow = true;
      g.add(puff);
    });
    if (Math.abs(x - 40) < 16 && Math.abs(z) < 55) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 2.35), matChajja);
      planter.position.y = 0.21;
      planter.receiveShadow = true;
      g.add(planter);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.44, 1.95), matBark);
      soil.position.y = 0.21;
      g.add(soil);
    }
    scene.add(g);
  };

  // Helper: Sagging Overhead Black Kerala Electric Power Lines!
  const wireMat = new THREE.LineBasicMaterial({ color: 0x12141a, transparent: true, opacity: 0.9 });
  const addPowerLine = (a, b, sag = 1.25) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  };

  // Helper: Authentic Kerala Striped-Umbrella Thattukada Pushcart!
  const addThattukadaCart = (x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0.24, z);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 1.1), matBark);
    cart.position.y = 0.85;
    g.add(cart);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.2), matChajja);
    top.position.y = 1.38;
    g.add(top);
    [-0.95, 0.95].forEach((wx) => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 16), matDarkFrame);
      wheel.position.set(wx, 0.44, 0.56);
      g.add(wheel);
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), matDarkFrame);
    pole.position.y = 2.4;
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 0.72, 10),
      new THREE.MeshStandardMaterial({ map: createAwningTexture('#9e241d', '#f4ede0'), roughness: 0.75 })
    );
    umb.position.y = 3.35;
    // Warm hanging cart bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), matLampBulb);
    bulb.position.y = 2.45;
    g.add(pole, umb, bulb);
    scene.add(g);
  };

  // Helper: Glowing Kerala Brass Lamp (Nilavilakku)
  const addLampPillar = (x, z, scale = 1.0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.22, z);
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.88, roughness: 0.22 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.52 * scale, 0.35 * scale, 10), brass);
    base.position.y = 0.17 * scale;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * scale, 0.15 * scale, 1.45 * scale, 8), brass);
    stem.position.y = 0.98 * scale;
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.17 * scale, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf66').multiplyScalar(1.9) })
    );
    flame.scale.set(0.7, 1.35, 0.7);
    flame.position.y = 1.88 * scale;
    g.add(base, stem, flame);
    scene.add(g);
    lanternMeshes.push(flame);
  };

  // =========================================================================
  // HERO PALAKKAD AVENUE (x = 40) — FRAMED LIKE THE REFERENCE IMAGE!
  // =========================================================================
  // Right-side Hero Building: Rajan's Chayakkada & Heritage Shop (faces road & camera!)
  buildGabledKeralaHouse(56.5, 6, 13.5, 11.5, 7.6, {
    rotY: -Math.PI / 2,
    plasterColor: 0xeee9dd,
    gableH: 3.3,
    shopFront: true,
    awningMat: matAwningRed,
    glassMat: matShopGlassA,
    signs: [
      { ml: 'രാജന്റെ ചായക്കട', en: 'CHAI & SNACKS • ₹20', opts: { bg: '#faf7f0', text: '#a6261e', sub: '#2a2a30' } },
      { ml: 'ശ്രീ ബേക്കറി', en: 'PALAKKAD SWEETS', opts: { bg: '#faf7f0', text: '#166534', sub: '#2a2a30' } }
    ]
  });
  // Glowing PalPay UPI Standee beside Chayakkada
  const standee = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.85, 0.98),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, emissive: 0x14b8a6, emissiveIntensity: 1.05, roughness: 0.25 })
  );
  standee.position.set(49.2, 1.15, 9.6);
  scene.add(standee);
  addBoxCollider(49.2, 9.6, 0.36, 1.1, 'palpay_standee');

  // Additional vibrant Kerala shops lining EAST side of x = 40 going North!
  buildGabledKeralaHouse(56.5, -12, 12.5, 10.5, 6.9, {
    rotY: -Math.PI / 2,
    plasterColor: 0xf4efe4,
    gableH: 2.9,
    shopFront: true,
    awningMat: matAwningCream,
    glassMat: matShopGlassB,
    signs: [
      { ml: 'മലബാർ മെഡിക്കൽസ്', en: '24H PHARMACY', opts: { bg: '#eef6ff', text: '#0369a1', sub: '#1e293b' } }
    ]
  });
  buildGabledKeralaHouse(56.5, -28, 12.0, 10.5, 7.2, {
    rotY: -Math.PI / 2,
    plasterColor: 0xe6e0d2,
    gableH: 2.8,
    shopFront: true,
    awningMat: matAwningStripe,
    glassMat: matShopGlassA,
    signs: [
      { ml: 'കേരള സിൽക്സ്', en: 'KASAVU TEXTILES', opts: { bg: '#fff8ec', text: '#b45309', sub: '#2c2219' } }
    ]
  });

  // Left-side colorful low-rise Kerala shops opposite the Fort/south stretch!
  buildGabledKeralaHouse(23.5, -16, 11.5, 9.5, 6.6, {
    rotY: Math.PI / 2,
    plasterColor: 0xd98a5f,
    gableH: 2.6,
    shopFront: true,
    awningMat: matAwningCream,
    glassMat: matShopGlassB,
    signs: [
      { ml: 'പാലക്കാട് ജ്യൂസ്', en: 'FRESH COOL BAR', opts: { bg: '#fff7ed', text: '#c2410c', sub: '#1f2937' } }
    ]
  });
  buildGabledKeralaHouse(23.5, 22, 11.5, 9.5, 6.6, {
    rotY: Math.PI / 2,
    plasterColor: 0xdbe6ea,
    gableH: 2.6,
    shopFront: true,
    awningMat: matAwningStripe,
    glassMat: matShopGlassA,
    signs: [
      { ml: 'നമ്പി സ്റ്റോർസ്', en: 'GROCERY & UPI', opts: { bg: '#f0fdf4', text: '#15803d', sub: '#1f2937' } }
    ]
  });

  // Hero Avenue Streetlamps + Real Warm Light Pools + Overhead Power Lines (2 hero PointLights for laptop/mobile FPS!)
  addKeralaStreetlamp(48.5, 16, -1, true);
  addKeralaStreetlamp(48.5, -4, -1, false);
  addKeralaStreetlamp(48.5, -24, -1, false);
  addKeralaStreetlamp(48.5, -48, -1, false);
  addKeralaStreetlamp(31.5, 18, 1, true);
  addKeralaStreetlamp(31.5, -6, 1, false);
  addKeralaStreetlamp(31.5, -28, 1, false);
  addKeralaStreetlamp(31.5, -52, 1, false);

  // Overhead sagging black power cables crisscrossing hero avenue!
  for (let i = 0; i < 3; i++) {
    const z1 = 22 - i * 24;
    const z2 = -4 - i * 24;
    [-0.5, 0, 0.5].forEach((off) => {
      addPowerLine(new THREE.Vector3(48.6, 8.2 + off * 0.4, z1), new THREE.Vector3(48.6, 8.2 + off * 0.4, z2), 0.72);
      addPowerLine(new THREE.Vector3(48.6, 8.3 + off * 0.35, z1), new THREE.Vector3(31.6, 8.0 + off * 0.35, z2 - 6), 0.95);
    });
  }

  // Lush Hero Palms & Broadleaf Shade Trees framing the avenue right from frame 1!
  buildDetailedPalm(31.0, -14, 1.15, 0.4);
  buildDetailedPalm(31.0, 26, 1.08, -0.5);
  buildDetailedPalm(51.5, 22, 1.22, 2.2);
  buildDetailedPalm(52.0, -34, 1.15, 1.8);
  buildDetailedPalm(29.5, -44, 1.2, 0.2);
  buildShadeTree(48.8, -1, 1.0);
  buildShadeTree(48.8, -20, 0.95);
  buildShadeTree(30.5, -36, 1.02);
  buildShadeTree(60.0, 18, 0.95);
  // Hero Thattukada pushcart on sidewalk beside Chayakkada!
  addThattukadaCart(49.0, 4.2);
  addBoxCollider(49.0, 4.2, 2.2, 1.2, 'thattukada_cart');

  // Authentic Kerala Bus Shelter with bench & glowing route sign on Sultanpet West side!
  const shelter = new THREE.Group();
  shelter.position.set(30.8, 0.22, 8.2);
  const shRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 5.4), new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45, metalness: 0.3 }));
  shRoof.position.y = 2.85; shRoof.castShadow = true;
  const shBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 5.2), matChajja);
  shBack.position.set(-1.1, 1.42, 0);
  const shBench = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 4.4), matBark);
  shBench.position.set(-0.6, 0.56, 0);
  const shLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.85, 6), matLampGreen);
  shLegL.position.set(1.0, 1.42, -2.35);
  const shLegR = shLegL.clone(); shLegR.position.z = 2.35;
  const shSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.65),
    new THREE.MeshBasicMaterial({ map: createMalayalamSignTexture('ബസ് സ്റ്റോപ്പ് • സുൽത്താൻപേട്ട', 'BUS STOP • KSRTC ROUTE', { bg: '#064e3b', text: '#fef08a', sub: '#d1fae5', lightBox: false }) })
  );
  shSign.position.set(1.22, 2.85, 0);
  shSign.rotation.y = Math.PI / 2;
  shelter.add(shRoof, shBack, shBench, shLegL, shLegR, shSign);
  scene.add(shelter);
  addBoxCollider(29.7, 8.2, 0.36, 5.2, 'bus_shelter_wall');
  addCircleCollider(31.8, 5.85, 0.18, 'bus_shelter_leg');
  addCircleCollider(31.8, 10.55, 0.18, 'bus_shelter_leg');

  // Distant Hero Blinking Airplane Beacon gliding quietly across twilight sky!
  const planeGroup = new THREE.Group();
  const pBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.35, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  const pRed = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2233').multiplyScalar(2.4) }));
  pRed.position.set(0.3, 0.55, 0);
  const pGrn = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#22ff88').multiplyScalar(2.1) }));
  pGrn.position.set(-0.5, -0.35, 0);
  planeGroup.add(pBody, pRed, pGrn);
  planeGroup.position.set(-20, 68, -190);
  scene.add(planeGroup);

  // =========================================================================
  // LANDMARK 1: PALAKKAD FORT (പാലക്കാട് കോട്ട) + REFLECTIVE MOAT at (0, 0)
  // =========================================================================
  const fortWaterMat = createReflectiveWaterMaterial();
  waterMaterials.push(fortWaterMat);
  const moat = new THREE.Mesh(new THREE.PlaneGeometry(59, 59, 24, 24), fortWaterMat);
  moat.rotation.x = -Math.PI / 2;
  moat.position.set(0, 0.16, 0);
  scene.add(moat);

  const fortIsland = new THREE.Mesh(new THREE.BoxGeometry(44, 0.7, 44), matTerrain);
  fortIsland.position.set(0, 0.28, 0);
  fortIsland.receiveShadow = true;
  scene.add(fortIsland);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.36, 9), matSidewalk);
  bridge.position.set(25.5, 0.36, 0);
  bridge.receiveShadow = true;
  scene.add(bridge);
  [-4.1, 4.1].forEach((bz) => {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.9, 0.6), matLaterite);
    bp.position.set(25.5, 0.85, bz);
    bp.castShadow = true;
    scene.add(bp);
    addBoxCollider(25.5, bz, 11.0, 0.65, 'fort_bridge_parapet');
  });

  // Visible Heritage Stone Bollards at East Bridge Entrance (x=30.0) — pedestrians walk easily between gaps, vehicles blocked!
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xb8b0a2, roughness: 0.78, metalness: 0.08 });
  const bollardCapMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.2 });
  [-2.6, 0, 2.6].forEach((bz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 1.05, 10), bollardMat);
    post.position.set(FORT_BOUNDS.bridgeEntryX, 0.92, bz);
    post.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 10), bollardCapMat);
    cap.position.set(FORT_BOUNDS.bridgeEntryX, 1.46, bz);
    scene.add(post, cap);
  });
  // Pedestrian-only heritage sign beside Fort bridge entrance
  addSign(FORT_BOUNDS.bridgeEntryX + 0.1, 2.25, -4.65, Math.PI / 2, 2.6, 0.9, 'കാൽനട മാത്രം', 'NO VEHICLES • WALK IN', {
    bg: '#7f1d1d', border: '#fef08a', text: '#fef08a', sub: '#ffffff', lightBox: false
  });
  // Vehicle-only Fort restricted zone (East bridge bollard line + open moat strips + inner courtyard safety box)
  // Pedestrians are NOT affected by vehicleOnlyColliders so foot exploration across East bridge & courtyard stays open!
  addVehicleOnlyBox(FORT_BOUNDS.bridgeEntryX, 0, 1.1, FORT_BOUNDS.bridgeHalfW * 2, 'fort_bollard_gate');
  addVehicleOnlyBox(0, -(FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, FORT_BOUNDS.moatHalf * 2, FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf, 'fort_moat_n');
  addVehicleOnlyBox(0, (FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, FORT_BOUNDS.moatHalf * 2, FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf, 'fort_moat_s');
  addVehicleOnlyBox(-(FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, 0, FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf, FORT_BOUNDS.moatHalf * 2, 'fort_moat_w');
  // East moat flanking the bridge (kept clear of bridge z = -4.2..+4.2)
  addVehicleOnlyBox((FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, -16.85, FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf, 25.3, 'fort_moat_en');
  addVehicleOnlyBox((FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, 16.85, FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf, 25.3, 'fort_moat_es');
  addVehicleOnlyBox(0, 0, FORT_BOUNDS.interiorHalf * 2, FORT_BOUNDS.interiorHalf * 2, 'fort_interior_vehicle_ban');

  const wallH = 6.8;
  [
    { x: 0, z: -20.5, w: 41, d: 3.2, label: 'fort_wall_n' },
    { x: 0, z: 20.5, w: 41, d: 3.2, label: 'fort_wall_s' },
    { x: -20.5, z: 0, w: 3.2, d: 41, label: 'fort_wall_w' },
    { x: 20.5, z: -12.5, w: 3.2, d: 16, label: 'fort_wall_en' },
    { x: 20.5, z: 12.5, w: 3.2, d: 16, label: 'fort_wall_es' }
  ].forEach((s) => {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(s.w, wallH, s.d), matLaterite);
    wm.position.set(s.x, wallH * 0.5 + 0.4, s.z);
    wm.castShadow = true;
    wm.receiveShadow = true;
    scene.add(wm);
    addBoxCollider(s.x, s.z, s.w, s.d, s.label);
  });
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 10), matLaterite);
  gateTop.position.set(20.5, 6.2, 0);
  scene.add(gateTop);
  addSign(22.6, 6.4, 0, Math.PI / 2, 7.6, 1.9, 'പാലക്കാട് കോട്ട', 'PALAKKAD FORT', {
    bg: '#3f190e', border: '#f5b041', text: '#ffe8b0', sub: '#fde68a', lightBox: false, emissiveColor: '#f59e0b', emissiveIntensity: 0.72
  });

  [[-20.5, -20.5], [20.5, -20.5], [-20.5, 20.5], [20.5, 20.5]].forEach(([bx, bz]) => {
    const bast = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, wallH + 1.6, 16), matLaterite);
    bast.position.set(bx, (wallH + 1.6) * 0.5 + 0.4, bz);
    bast.castShadow = true;
    scene.add(bast);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.4, 0.7, 16), matSidewalk);
    cap.position.set(bx, wallH + 2.0, bz);
    scene.add(cap);
    addCircleCollider(bx, bz, 4.9, 'fort_bastion');
    addLampPillar(bx * 0.78, bz * 0.78, 1.0);
  });

  // Explorable Palakkad Fort Interior: cross stone walkways, heritage pavilion, benches & plaque!
  const fWalkX = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 4.2), matSidewalk);
  fWalkX.position.set(0, 0.68, 0); fWalkX.receiveShadow = true;
  const fWalkZ = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 36), matSidewalk);
  fWalkZ.position.set(0, 0.68, 0); fWalkZ.receiveShadow = true;
  scene.add(fWalkX, fWalkZ);
  // Central stone lawn plinth & Kerala tiled museum pavilion
  const fPavPlinth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.55, 8.8), matLaterite);
  fPavPlinth.position.set(-8.5, 0.88, -8.5);
  const fPavBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.2, 7.0), matPlaster);
  fPavBody.position.set(-8.5, 3.2, -8.5); fPavBody.castShadow = true;
  const fPavRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 4), matTerracotta);
  fPavRoof.rotation.y = Math.PI / 4; fPavRoof.position.set(-8.5, 6.7, -8.5);
  scene.add(fPavPlinth, fPavBody, fPavRoof);
  addBoxCollider(-8.5, -8.5, 10.0, 7.4, 'fort_museum_pavilion');
  // Shaded courtyard benches & inner palms
  [[-6, 10], [6, 10], [10, -8]].forEach(([bx, bz]) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 0.82), matBark);
    bench.position.set(bx, 0.9, bz); bench.castShadow = true;
    scene.add(bench);
    addBoxCollider(bx, bz, 2.6, 0.82, 'fort_bench');
  });
  buildDetailedPalm(10.5, 10.5, 0.95, 2.4);
  buildDetailedPalm(-12.5, 11.5, 1.0, -0.5);
  addSign(0, 2.1, -18.2, 0, 8.5, 1.65, 'ടിപ്പു സുൽത്താൻ കോട്ട • 1766', 'TIPU FORT MUSEUM & COURTYARD', {
    bg: '#3f190e', border: '#f5b041', text: '#ffe8b0', sub: '#fde68a', lightBox: false
  });

  // =========================================================================
  // LANDMARK 2: KSRTC STAND (aligned with story.js & district.js at 125, 145)
  // =========================================================================
  const depotRoof = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.9, 14),
    new THREE.MeshStandardMaterial({ color: 0xa61c1c, roughness: 0.45, metalness: 0.25 })
  );
  depotRoof.position.set(125, 6.8, 128);
  depotRoof.castShadow = true;
  scene.add(depotRoof);
  [[109, 123], [125, 123], [141, 123], [109, 133], [125, 133], [141, 133]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 6.8, 10), matPlaster);
    col.position.set(px, 3.4, pz);
    col.castShadow = true;
    scene.add(col);
    addCircleCollider(px, pz, 0.5, 'ksrtc_depot_pillar');
  });
  addSign(125, 8.2, 121.0, 0, 14.5, 2.4, 'കെ.എസ്.ആർ.ടി.സി പാലക്കാട്', 'KSRTC BUS STAND', {
    bg: '#450a0a', border: '#facc15', text: '#fef08a', sub: '#fef3c7', lightBox: false, emissiveColor: '#f59e0b', emissiveIntensity: 0.85
  });

  // Note: Expanded Kalpathy (-55,-265), Olavakkode (-290,-310), Suresh Workshop (86,-185),
  // Malampuzha Reservoir (350,-685), Police HQ, Hospital, Mall, Kanjikode & outer Western Ghats
  // ring (radius ~1,140) are built in src/district.js so there are no duplicate landmarks or walls!

  // Subtle Atmospheric Horizon God-Ray Shafts (gentle & photographic — never overpowering!)
  const volumetricGroup = new THREE.Group();
  [
    { x: -120, z: -135, rTop: 10, rBot: 34, len: 185 },
    { x: -45, z: -65, rTop: 8, rBot: 26, len: 165 },
    { x: 25, z: -45, rTop: 9, rBot: 26, len: 165 }
  ].forEach((s, i) => {
    const mat = createVolumetricShaftMaterial('#ffdca8', 0.045);
    mat.uniforms.uPhase.value = i * 1.1;
    volumetricMaterials.push(mat);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(s.rTop, s.rBot, s.len, 16, 1, true), mat);
    mesh.position.set(s.x, 42, s.z);
    mesh.rotation.z = -0.58;
    mesh.rotation.x = 0.42;
    volumetricGroup.add(mesh);
  });
  scene.add(volumetricGroup);

  // =========================================================================
  // INSTANCED SYSTEMS (Curved Fronds, Trunks, Paddy Stalks, Streetlamps, Houses)
  // =========================================================================
  const dummy = new THREE.Object3D();

  // A) Instanced Outer Coconut Palms (240 palms with 8 arched blades each!)
  const palmCoords = [];
  const isNearRoad = (x, z) =>
    ROAD_COORDS.some((rc) => Math.abs(x - rc) < ROAD_WIDTH * 0.72 || Math.abs(z - rc) < ROAD_WIDTH * 0.72);
  const isInsideLandmark = (x, z) =>
    (Math.abs(x) < 34 && Math.abs(z) < 34) ||
    Math.hypot(x - 40, z) < 24 ||
    (x > 46 && x < 108 && z > -38 && z < 32) ||
    (x > 16 && x < 34 && z > -30 && z < 30) ||
    (x > 100 && x < 152 && z > 112 && z < 154) ||
    (x > -90 && x < -36 && z > -50 && z < 0) ||
    (x > 74 && x < 142 && z > -142 && z < -42) ||
    (x > -162 && x < -108 && z > 12 && z < 64) ||
    (x > -18 && x < 18 && z > -160 && z < -112) ||
    z < -136;

  for (let i = 0; i < 650 && palmCoords.length < 240; i++) {
    const x = (rand() - 0.5) * 460;
    const z = (rand() - 0.5) * 400 + 20;
    if (isNearRoad(x, z) || isInsideLandmark(x, z)) continue;
    palmCoords.push({ x, z, s: 0.78 + rand() * 0.62, rot: rand() * Math.PI * 2, lean: 0.06 + rand() * 0.14 });
  }
  const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 10.6, 6);
  palmTrunkGeo.translate(0, 5.3, 0);
  const palmTrunks = new THREE.InstancedMesh(palmTrunkGeo, matBark, palmCoords.length);

  const frondBladeGeo = createPinnatePalmFrondGeometry(4.8, 1.08, 1.25);
  const frondsPerPalm = 8;
  const palmFronds = new THREE.InstancedMesh(frondBladeGeo, palmFrondMat, palmCoords.length * frondsPerPalm);

  palmCoords.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(p.lean * Math.sin(p.rot), p.rot, p.lean * Math.cos(p.rot));
    dummy.scale.set(p.s, p.s, p.s);
    dummy.updateMatrix();
    palmTrunks.setMatrixAt(idx, dummy.matrix);
    const tx = p.x - Math.sin(p.lean * Math.cos(p.rot)) * 10.2 * p.s;
    const tz = p.z + Math.sin(p.lean * Math.sin(p.rot)) * 10.2 * p.s;
    const ty = 10.1 * p.s;
    for (let f = 0; f < frondsPerPalm; f++) {
      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(0.18 + (f % 2) * 0.14, (f / frondsPerPalm) * Math.PI * 2 + p.rot, 0);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      palmFronds.setMatrixAt(idx * frondsPerPalm + f, dummy.matrix);
    }
  });
  palmTrunks.instanceMatrix.needsUpdate = true;
  palmFronds.instanceMatrix.needsUpdate = true;
  scene.add(palmTrunks, palmFronds);
  instancedGroups.push(palmTrunks, palmFronds);
  totalInstances += palmCoords.length * (1 + frondsPerPalm);

  // B) Instanced Paddy Field Stalks (1,200)
  const paddyGeo = new THREE.ConeGeometry(0.45, 1.35, 3);
  paddyGeo.translate(0, 0.68, 0);
  const paddyMat = new THREE.MeshStandardMaterial({ color: 0x3b6926, roughness: 0.88 });
  const paddyInst = new THREE.InstancedMesh(paddyGeo, paddyMat, 1200);
  let placedPaddy = 0;
  for (let i = 0; i < 3200 && placedPaddy < 1200; i++) {
    const x = (rand() - 0.5) * 440, z = (rand() - 0.5) * 340 + 45;
    if ((Math.abs(x) < 126 && Math.abs(z) < 126) || z < -130) continue;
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

  // C) Instanced Outer Streetlamps + Ground Pools
  const lampCoords = [];
  ROAD_COORDS.forEach((rc) => {
    if (rc === 40) return; // Hero avenue uses full detailed curved-arm lamps!
    for (let t = -104; t <= 104; t += 46) lampCoords.push([rc + 8.4, t]);
  });
  const oPoleGeo = new THREE.CylinderGeometry(0.09, 0.13, 6.4, 6);
  oPoleGeo.translate(0, 3.2, 0);
  const oLampPoles = new THREE.InstancedMesh(oPoleGeo, matLampGreen, lampCoords.length);
  const oLampBulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.16, 0.36), matLampBulb, lampCoords.length);
  const oPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), matPool, lampCoords.length);
  lampCoords.forEach(([lx, lz], idx) => {
    dummy.position.set(lx, 0.15, lz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    oLampPoles.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lx - 0.6, 6.4, lz); dummy.updateMatrix();
    oLampBulbs.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(lx - 2.0, 0.08, lz); dummy.updateMatrix();
    oPools.setMatrixAt(idx, dummy.matrix);
  });
  oLampPoles.instanceMatrix.needsUpdate = true;
  oLampBulbs.instanceMatrix.needsUpdate = true;
  oPools.instanceMatrix.needsUpdate = true;
  scene.add(oLampPoles, oLampBulbs, oPools);
  instancedGroups.push(oLampPoles, oLampBulbs, oPools);
  totalInstances += lampCoords.length * 3;

  // D) Instanced Background Kerala Houses
  const houseCoords = [];
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const rad = 148 + (i % 3) * 26 + rand() * 14;
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    if (z < -128) continue;
    houseCoords.push({ x, z, w: 6 + rand() * 5, h: 4.5 + rand() * 4, d: 6 + rand() * 4, rot: rand() * Math.PI });
  }
  const hBodyGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const hRoofGeo = new THREE.ConeGeometry(0.76, 0.52, 4).rotateY(Math.PI / 4).translate(0, 1.24, 0);
  const hBodies = new THREE.InstancedMesh(hBodyGeo, matFacade, houseCoords.length);
  const hRoofs = new THREE.InstancedMesh(hRoofGeo, matTerracotta, houseCoords.length);
  houseCoords.forEach((h, idx) => {
    dummy.position.set(h.x, 0, h.z); dummy.rotation.set(0, h.rot, 0); dummy.scale.set(h.w, h.h, h.d); dummy.updateMatrix();
    hBodies.setMatrixAt(idx, dummy.matrix);
    hRoofs.setMatrixAt(idx, dummy.matrix);
  });
  hBodies.instanceMatrix.needsUpdate = true;
  hRoofs.instanceMatrix.needsUpdate = true;
  scene.add(hBodies, hRoofs);
  instancedGroups.push(hBodies, hRoofs);
  totalInstances += houseCoords.length * 2;

  // E) Subtle Monsoon / Evening Air Motes
  const moteCount = 650;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 280;
    motePos[i * 3 + 1] = 0.8 + rand() * 24;
    motePos[i * 3 + 2] = (rand() - 0.5) * 280;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xffdf9e, size: 0.28, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // Zebra Crosswalks at Sultanpet Hero Junction (x=40, z=40 & z=-40 & z=0)
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf4f5f7, opacity: 0.92, transparent: true });
  [0, -40, 40].forEach((cz) => {
    for (let sx = -5.5; sx <= 5.5; sx += 1.65) {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 3.2), stripeMat);
      st.rotation.x = -Math.PI / 2;
      st.position.set(40 + sx, 0.064, cz + 8.5);
      scene.add(st);
    }
  });

  // Cycling Traffic Signal Pole at Sultanpet Junction (47.5, -34)
  const sigPole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), matDarkFrame);
  sigPole.position.set(47.4, 2.6, -34);
  const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.55, 0.36), matDarkFrame);
  sigBox.position.set(47.4, 4.9, -34);
  const sigR = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2b2b').multiplyScalar(2.0) }));
  sigR.position.set(47.4, 5.38, -33.8);
  const sigA = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fbbf24').multiplyScalar(2.0) }));
  sigA.position.set(47.4, 4.9, -33.8);
  const sigG = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#22c55e').multiplyScalar(2.0) }));
  sigG.position.set(47.4, 4.42, -33.8);
  scene.add(sigPole, sigBox, sigR, sigA, sigG);

  // Upgraded Unmistakable GTA-Style Story Waypoint Beacon
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 4.3, 32),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.28;
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 2.6, 30, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color('#f59e0b').multiplyScalar(1.4),
      transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  beaconBeam.position.y = 15;
  const beaconDiamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.55, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe066').multiplyScalar(1.6) })
  );
  beaconDiamond.position.y = 6.2;
  beaconGroup.add(beaconRing, beaconBeam, beaconDiamond);
  scene.add(beaconGroup);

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

    // Cycle Sultanpet traffic light (Green -> Amber -> Red)
    const phase = time % 12;
    sigG.visible = phase < 6;
    sigA.visible = phase >= 6 && phase < 7.8;
    sigR.visible = phase >= 7.8;

    planeGroup.position.x = -120 + ((time * 4.5) % 260);
    planeGroup.position.y = 66 + Math.sin(time * 0.3) * 1.5;
    pRed.visible = Math.sin(time * 4.2) > 0.1;

    motes.visible = opts.rain;
    if (opts.rain) {
      const posArr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        posArr[i * 3] += dt * 3.8;
        posArr[i * 3 + 1] -= dt * (opts.lut === 'monsoon' ? 9.5 : 0.5);
        if (posArr[i * 3] > 140) posArr[i * 3] = -140;
        if (posArr[i * 3 + 1] < 0.5) posArr[i * 3 + 1] = 24;
      }
      moteGeo.attributes.position.needsUpdate = true;
    }

    beaconBeam.rotation.y += dt * 0.9;
    beaconDiamond.rotation.y += dt * 2.2;
    beaconDiamond.position.y = 6.2 + Math.sin(time * 3.2) * 0.65;
    const s = 0.94 + Math.sin(time * 3.8) * 0.12;
    beaconRing.scale.set(s, s, 1);
    lanternMeshes.forEach((lm, idx) => {
      const f = 0.9 + Math.sin(time * 8.0 + idx * 1.7) * 0.1;
      lm.scale.set(0.7 * f, 1.35 * f, 0.7 * f);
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
      vm.uniforms.uBaseAlpha.value = preset.shaftAlpha ?? 0.05;
    });
    poolMaterials.forEach((pm) => { pm.opacity = preset.poolOpacity ?? 0.58; });
    moteMat.color.set(lutKey === 'monsoon' ? '#cfe6ff' : '#ffdf9e');
    moteMat.opacity = lutKey === 'monsoon' ? 0.52 : 0.28;
  };

  let pointLightsEnabled = true;
  const applyDayNight = (dn, hour = 9.5, isWet = false) => {
    const lit = dn.lampLit;
    const shopsOpen = hour >= 5.5 && hour <= 23.0;
    const shopGlow = shopsOpen ? (0.04 + lit * 0.65) : 0.06;
    poolMaterials.forEach((pm) => { pm.opacity = (isWet ? 0.42 : 0.30) * lit; });
    heroPointLights.forEach((pl) => {
      pl.visible = pointLightsEnabled && lit > 0.05;
      pl.intensity = pointLightsEnabled ? 26 * lit : 0;
    });
    matLampBulb.color.setHex(lit > 0.15 ? 0xfff2d6 : 0xd0d4da).multiplyScalar(lit > 0.15 ? 0.85 + lit * 0.48 : 1.0);
    matShopGlassA.emissiveIntensity = shopGlow;
    matShopGlassB.emissiveIntensity = shopGlow * 0.92;
    matWindowLit.emissiveIntensity = 0.05 + lit * (shopsOpen ? 0.72 : 0.25);
    matFacade.emissiveIntensity = 0.04 + lit * (shopsOpen ? 0.68 : 0.25);
    roadMats.forEach((rm) => {
      rm.roughness = isWet ? 0.24 : 0.68;
      rm.metalness = isWet ? 0.36 : 0.16;
      rm.envMapIntensity = isWet ? 2.15 : 1.45;
    });
    volumetricMaterials.forEach((vm) => {
      vm.uniforms.uBaseAlpha.value = dn.shaft * Math.max(0.08, lit) * 0.78;
      vm.uniforms.uColor.value.copy(dn.isDay ? dn.sunCol : new THREE.Color('#ffe0ad'));
    });
    waterMaterials.forEach((wm) => {
      wm.uniforms.uSunDir.value.copy(dn.sunDir);
      wm.uniforms.uSunColor.value.copy(dn.sunCol);
      wm.uniforms.uSkyColor.value.copy(dn.hor);
    });
  };

  return {
    colliders,
    circleColliders,
    vehicleOnlyColliders,
    totalInstances,
    beaconGroup,
    update,
    applyLUTColors,
    applyDayNight,
    setPointLightsEnabled: (enabled) => { pointLightsEnabled = !!enabled; },
    setBeaconTarget: (pos) => {
      beaconGroup.visible = !!pos;
      if (pos) beaconGroup.position.set(pos.x, 0, pos.z);
    }
  };
}
