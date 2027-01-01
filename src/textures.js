import * as THREE from 'three';
import keralaPlasterAlbedoUrl from './assets/kerala-plaster-albedo.jpg';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function heightToNormalCanvas(height, size, strength = 2.4) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1.0);
      const i = (y * size + x) * 4;
      d[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function makeCanvasTex(canvas, isSRGB = false, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 1. Clean high-resolution Kerala Asphalt (dark smooth tarmac + crisp white dashed center + solid shoulder lines)
function createAsphaltPBR(size = 512) {
  const rand = mulberry32(9909);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#1f2228';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#9c9c9c';
  rctx.fillRect(0, 0, size, size);

  // Fine mineral grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const v = 24 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);
    height[y * size + x] = rand() * 0.3;
  }

  // Subtle tire wear sheen tracks (smooth dark strips catching streetlight pools!)
  [0.28, 0.72].forEach((tx) => {
    const g = rctx.createLinearGradient(size * (tx - 0.14), 0, size * (tx + 0.14), 0);
    g.addColorStop(0, 'rgba(156,156,156,0)');
    g.addColorStop(0.5, 'rgba(72,72,72,0.55)');
    g.addColorStop(1, 'rgba(156,156,156,0)');
    rctx.fillStyle = g;
    rctx.fillRect(size * (tx - 0.14), 0, size * 0.28, size);
  });

  // Subtle monsoon glossy patches for crisp specular reflections
  for (let i = 0; i < 8; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 28 + rand() * 56;
    const g = rctx.createRadialGradient(px, py, 2, px, py, pr);
    g.addColorStop(0, 'rgba(34,34,34,0.8)');
    g.addColorStop(1, 'rgba(150,150,150,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();
  }

  // Crisp solid white shoulder edge lines (like modern Kerala highways!)
  ctx.fillStyle = 'rgba(232,236,242,0.88)';
  ctx.fillRect(14, 0, 9, size);
  ctx.fillRect(size - 23, 0, 9, size);

  // Crisp dashed white center line
  ctx.fillStyle = 'rgba(240,242,246,0.92)';
  ctx.fillRect(size * 0.491, 24, size * 0.018, 108);
  ctx.fillRect(size * 0.491, 280, size * 0.018, 108);

  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.3), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.72,
    metalness: 0.18
  };
}

// 2. Red Laterite Stone (Vettukallu) for Palakkad Fort
function createLateritePBR(size = 256) {
  const rand = mulberry32(1408);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#3c2117';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#eaeaea';
  rctx.fillRect(0, 0, size, size);

  const rows = 8, cols = 4, rh = size / rows, cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + 2;
      const y = r * rh + 2;
      const w = cw - 4, h = rh - 4;
      ctx.fillStyle = `hsl(${12 + rand() * 12}, ${48 + rand() * 16}%, ${27 + rand() * 14}%)`;
      ctx.fillRect(x, y, w, h);
      for (let p = 0; p < 18; p++) {
        ctx.fillStyle = rand() > 0.35 ? 'rgba(42,18,10,0.45)' : 'rgba(180,105,65,0.22)';
        ctx.beginPath();
        ctx.arc(x + rand() * w, y + rand() * h, 1 + rand() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      const rv = 192 + Math.floor(rand() * 44);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, w, h);
      for (let py = Math.max(0, Math.floor(y)); py < Math.min(size, Math.floor(y + h)); py++) {
        for (let px = Math.max(0, Math.floor(x)); px < Math.min(size, Math.floor(x + w)); px++) {
          height[py * size + px] = 0.72 + (rand() - 0.5) * 0.25;
        }
      }
    }
  }
  return {
    map: makeCanvasTex(cMap, true, 4, 1.5),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 3.0), false, 4, 1.5),
    roughnessMap: makeCanvasTex(cRough, false, 4, 1.5),
    roughness: 0.9,
    metalness: 0.04
  };
}

// 3. Crisp Ribbed Terracotta Mangalore Roof Tiles (rich deep rust-red like reference!)
function createTerracottaPBR(size = 256) {
  const rand = mulberry32(2233);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  const cols = 16, rows = 10;
  const cw = size / cols, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      const s = 0.78 + rand() * 0.36;
      const g = ctx.createLinearGradient(x, y, x + cw, y);
      g.addColorStop(0, `rgb(${Math.floor(118 * s)},${Math.floor(38 * s)},${Math.floor(20 * s)})`);
      g.addColorStop(0.5, `rgb(${Math.floor(194 * s)},${Math.floor(68 * s)},${Math.floor(32 * s)})`);
      g.addColorStop(1, `rgb(${Math.floor(94 * s)},${Math.floor(29 * s)},${Math.floor(16 * s)})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cw, rh);
      ctx.fillStyle = 'rgba(26,10,6,0.52)';
      ctx.fillRect(x, y + rh - 2.5, cw, 2.5);
      const rv = 148 + Math.floor(rand() * 52);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, cw, rh);
      for (let py = Math.floor(y); py < Math.floor(y + rh); py++) {
        const ty = (py - y) / rh;
        for (let px = Math.floor(x); px < Math.floor(x + cw); px++) {
          const tx = (px - x) / cw;
          height[py * size + px] = Math.sin(tx * Math.PI) * 0.85 + (1 - ty) * 0.2;
        }
      }
    }
  }
  return {
    map: makeCanvasTex(cMap, true, 3, 2),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 3.6), false, 3, 2),
    roughnessMap: makeCanvasTex(cRough, false, 3, 2),
    roughness: 0.74,
    metalness: 0.05
  };
}

// 4. Clean Kerala Lime Plaster (warm matte ivory with soft subtle tropical weathering)
function createKeralaPlasterPBR(size = 256) {
  const rand = mulberry32(4411);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#e6e1d5';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dcdcdc';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2200; i++) {
    const x = rand() * size, y = rand() * size, r = 4 + rand() * 16;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,246,0.06)' : 'rgba(130,118,100,0.05)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle damp base band
  const g = ctx.createLinearGradient(0, size * 0.8, 0, size);
  g.addColorStop(0, 'rgba(60,55,48,0)');
  g.addColorStop(1, 'rgba(56,52,44,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, size * 0.8, size, size * 0.2);

  for (let i = 0; i < size * size; i++) height[i] = rand() * 0.18;

  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.0), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.88,
    metalness: 0.02
  };
}

// 5. Lush Ground Terrain (dark rich Kerala grass + earth)
function createTerrainPBR(size = 256) {
  const rand = mulberry32(7711);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#253f20';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e2e2e2';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = `hsla(${86 + rand() * 30}, 42%, ${16 + rand() * 14}%, 0.45)`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 2 + rand() * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < size * size; i++) height[i] = rand() * 0.35;

  return {
    map: makeCanvasTex(cMap, true, 20, 20),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.5), false, 20, 20),
    roughnessMap: makeCanvasTex(cRough, false, 20, 20),
    roughness: 0.94,
    metalness: 0.02
  };
}

// 6. Clean Concrete Sidewalk Tiles with subtle tactile yellow paving edge!
function createSidewalkPBR(size = 256) {
  const rand = mulberry32(5522);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#8b8a87';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#bcbcbc';
  rctx.fillRect(0, 0, size, size);

  const tiles = 8, step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const sh = 128 + Math.floor(rand() * 24);
      ctx.fillStyle = `rgb(${sh},${sh - 1},${sh - 4})`;
      ctx.fillRect(c * step + 1.5, r * step + 1.5, step - 3, step - 3);
      for (let py = Math.floor(r * step + 2); py < Math.floor((r + 1) * step - 2); py++) {
        for (let px = Math.floor(c * step + 2); px < Math.floor((c + 1) * step - 2); px++) {
          height[py * size + px] = 0.65 + (rand() - 0.5) * 0.14;
        }
      }
    }
  }
  return {
    map: makeCanvasTex(cMap, true, 5, 5),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.8), false, 5, 5),
    roughnessMap: makeCanvasTex(cRough, false, 5, 5),
    roughness: 0.78,
    metalness: 0.06
  };
}

// 7. Ground-floor Shopfront Multi-Pane Warm Lit Glass Texture (looks SO authentic at dusk!)
export function createShopfrontTexture(tintHex = '#ffcf80') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');

  // Dark frame
  ctx.fillStyle = '#181412';
  ctx.fillRect(0, 0, 512, 192);

  // 4 warm interior shop bays with shelves & products silhouette!
  const bays = 4, bw = 512 / bays;
  for (let b = 0; b < bays; b++) {
    const x = b * bw + 8, w = bw - 16;
    const g = ctx.createLinearGradient(0, 14, 0, 180);
    g.addColorStop(0, '#fff2cf');
    g.addColorStop(0.55, tintHex);
    g.addColorStop(1, '#9c6630');
    ctx.fillStyle = g;
    ctx.fillRect(x, 14, w, 168);

    // Interior horizontal shelves
    ctx.fillStyle = 'rgba(56, 30, 14, 0.58)';
    [60, 102, 144].forEach((sy) => {
      ctx.fillRect(x, sy, w, 6);
      // Little silhouettes of jars/goods/textiles
      for (let j = 0; j < 5; j++) {
        ctx.fillStyle = j % 2 === 0 ? 'rgba(90, 42, 20, 0.45)' : 'rgba(200, 90, 45, 0.35)';
        ctx.fillRect(x + 8 + j * 20, sy - 18, 12, 18);
      }
      ctx.fillStyle = 'rgba(56, 30, 14, 0.58)';
    });
    // Crisp window mullion bar
    ctx.fillStyle = '#1e1916';
    ctx.fillRect(x + w * 0.5 - 3, 14, 6, 168);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 8. Soft Radial Light-Pool Texture (for realistic warm streetlight pools on asphalt!)
export function createLightPoolTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(255, 232, 185, 0.92)');
  g.addColorStop(0.28, 'rgba(255, 208, 138, 0.52)');
  g.addColorStop(0.62, 'rgba(255, 180, 100, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 165, 80, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Coconut Palm Bark
function createPalmBarkPBR(size = 128) {
  const rand = mulberry32(3141);
  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctx = cMap.getContext('2d');
  const height = new Float32Array(size * size);
  ctx.fillStyle = '#5e4b3a';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    const d = 0.72 + rand() * 0.36;
    ctx.fillStyle = `rgb(${Math.floor(92 * d)},${Math.floor(74 * d)},${Math.floor(56 * d)})`;
    ctx.fillRect(0, y, size, 5);
    ctx.fillStyle = 'rgba(32,22,14,0.45)';
    ctx.fillRect(0, y + 5, size, 3);
    for (let py = y; py < Math.min(size, y + 8); py++) {
      const val = py - y < 5 ? 0.85 : 0.2;
      for (let x = 0; x < size; x++) height[py * size + x] = val;
    }
  }
  return {
    map: makeCanvasTex(cMap, true, 1, 4),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 2.4), false, 1, 4),
    roughness: 0.92,
    metalness: 0.02
  };
}

// 10. Shopfront Building Facade (multi-storey windows)
function createShopFacadePBR(size = 256) {
  const rand = mulberry32(6677);
  const cMap = document.createElement('canvas');
  const cEm = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cEm.width = cEm.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const ectx = cEm.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#dbd5c9';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, size, size);

  const cols = 3, rows = 3, cw = size / cols, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 16, wy = r * rh + 18, ww = cw - 32, wh = rh - 34;
      const lit = rand() > 0.28;
      ctx.fillStyle = '#241a14';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      if (lit) {
        ctx.fillStyle = rand() > 0.2 ? '#ffca72' : '#cbe8ff';
        ctx.fillRect(wx, wy, ww, wh);
        ectx.fillStyle = ctx.fillStyle;
        ectx.fillRect(wx, wy, ww, wh);
        rctx.fillStyle = '#242424';
        rctx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = '#141e2b';
        ctx.fillRect(wx, wy, ww, wh);
        rctx.fillStyle = '#2a2a2a';
        rctx.fillRect(wx, wy, ww, wh);
      }
      ctx.fillStyle = '#1c1510';
      ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
      ectx.fillStyle = '#000';
      ectx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
      for (let py = Math.floor(wy); py < Math.floor(wy + wh); py++) {
        for (let px = Math.floor(wx); px < Math.min(size, Math.floor(wx + ww)); px++) height[py * size + px] = 0.12;
      }
    }
  }
  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    emissiveMap: makeCanvasTex(cEm, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.9), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.72,
    metalness: 0.12
  };
}

// 11. Striped Red/Cream Kerala Awning Canvas
export function createAwningTexture(stripeA = '#a92520', stripeB = '#f3ece2') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 12. Crisp Backlit White/Colored Malayalam Shop Signboard (like the reference!)
export function createMalayalamSignTexture(mlText, enText = '', opts = {}) {
  const {
    bg = '#faf6ee',
    border = '#2c2520',
    text = '#b32820',
    sub = '#2a2a30',
    width = 512,
    height = 144,
    lightBox = true
  } = opts;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  if (lightBox) {
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, bg);
    g.addColorStop(1, '#e8e2d8');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = text;
  ctx.font = `800 ${enText ? 50 : 58}px "Noto Sans Malayalam", "Outfit", sans-serif`;
  ctx.fillText(mlText, width / 2, enText ? height * 0.43 : height * 0.52);

  if (enText) {
    ctx.fillStyle = sub;
    ctx.font = '700 26px "Outfit", sans-serif';
    ctx.fillText(enText.toUpperCase(), width / 2, height * 0.78);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPBRLibrary() {
  const plaster = createKeralaPlasterPBR(256);
  const plasterAlbedo = new THREE.TextureLoader().load(keralaPlasterAlbedoUrl);
  plasterAlbedo.colorSpace = THREE.SRGBColorSpace;
  plasterAlbedo.wrapS = THREE.RepeatWrapping;
  plasterAlbedo.wrapT = THREE.RepeatWrapping;
  plasterAlbedo.repeat.set(2, 1);
  plasterAlbedo.anisotropy = 8;
  plaster.map = plasterAlbedo;

  return {
    laterite: createLateritePBR(256),
    asphalt: createAsphaltPBR(512),
    terracotta: createTerracottaPBR(256),
    plaster,
    terrain: createTerrainPBR(256),
    granite: createSidewalkPBR(256),
    facade: createShopFacadePBR(256),
    bark: createPalmBarkPBR(128),
    lightPool: createLightPoolTexture()
  };
}

// Deterministic QR Code for PalPay UPI
export function drawUPIQRCode(canvas, vpa) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  let hash = 2166136261;
  for (let i = 0; i < vpa.length; i++) {
    hash ^= vpa.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const rand = mulberry32(hash);
  const cells = 21, pad = 8, step = (size - pad * 2) / cells;
  ctx.fillStyle = '#111827';
  const drawFinder = (cx, cy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        if (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4)) {
          ctx.fillRect(pad + (cx + x) * step, pad + (cy + y) * step, step + 0.5, step + 0.5);
        }
      }
    }
  };
  drawFinder(0, 0); drawFinder(cells - 7, 0); drawFinder(0, cells - 7);
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if ((x < 8 && y < 8) || (x >= cells - 8 && y < 8) || (x < 8 && y >= cells - 8) || (x >= 8 && x <= 12 && y >= 8 && y <= 12)) continue;
      if (rand() > 0.45) ctx.fillRect(pad + x * step, pad + y * step, step + 0.4, step + 0.4);
    }
  }
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(size * 0.39, size * 0.39, size * 0.22, size * 0.22);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 18px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹', size / 2, size / 2 + 1);
}

// Crisp PMREM Sky Environment Map matching each LUT preset
export function createSkyEnvironment(renderer, preset = 'dusk') {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  const palettes = {
    day: ['#1b5ca8', '#569ee0', '#cfe6f7', '#4f6c3c'],
    dusk: ['#0f182e', '#1b2742', '#313d54', '#16171c'],
    golden: ['#1b3760', '#c97848', '#f5c989', '#2f3d28'],
    monsoon: ['#142030', '#384c63', '#7a90a3', '#1e2824'],
    festival: ['#070b1a', '#161b3a', '#4a3040', '#181414']
  };
  const p = palettes[preset] || palettes.day;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, p[0]);
  grad.addColorStop(0.42, p[1]);
  grad.addColorStop(0.52, p[2]);
  grad.addColorStop(1.0, p[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft warm street-bounce strip along lower horizon for realistic car clearcoat reflections!
  ctx.fillStyle = 'rgba(255, 200, 128, 0.25)';
  ctx.fillRect(0, h * 0.54, w, 10);

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return { texture: envRT.texture, renderTarget: envRT };
}
