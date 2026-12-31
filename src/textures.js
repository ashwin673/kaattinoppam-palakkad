import * as THREE from 'three';

// Deterministic PRNG for crisp repeatable PBR textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function heightToNormalCanvas(height, size, strength = 2.6) {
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
      const dz = 1.0;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      const i = (y * size + x) * 4;
      d[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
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
  tex.anisotropy = 4;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLateritePBR(size = 256) {
  const rand = mulberry32(1408);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#4a2b1d';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#e8e8e8';
  rctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset + 2;
      const y = r * rh + 2;
      const w = cw - 4;
      const h = rh - 4;
      const hue = 12 + rand() * 14;
      const sat = 46 + rand() * 18;
      const light = 29 + rand() * 14;
      ctx.fillStyle = `hsl(${hue}, ${sat}%, ${light}%)`;
      ctx.fillRect(x, y, w, h);

      // Porous laterite cavities (vettukallu look)
      for (let p = 0; p < 18; p++) {
        const px = x + rand() * w;
        const py = y + rand() * h;
        const pr = 1 + rand() * 3.2;
        ctx.fillStyle = rand() > 0.35 ? 'rgba(55,24,14,0.45)' : 'rgba(195,125,85,0.22)';
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle monsoon moss near lower rows
      if (rand() > 0.72) {
        ctx.fillStyle = 'rgba(52,82,36,0.22)';
        ctx.fillRect(x, y + h * 0.55, w * (0.4 + rand() * 0.5), h * 0.45);
      }

      const rv = 190 + Math.floor(rand() * 48);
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
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 3.2), false, 4, 1.5),
    roughnessMap: makeCanvasTex(cRough, false, 4, 1.5),
    roughness: 0.92,
    metalness: 0.04
  };
}

function createWetAsphaltPBR(size = 256) {
  const rand = mulberry32(9909);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#252930';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#b4b4b4';
  rctx.fillRect(0, 0, size, size);

  // Aggregate tarmac grain
  for (let i = 0; i < 4800; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const v = 28 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
    height[y * size + x] = rand() * 0.35;
  }

  // Glossy wet monsoon puddles (very low roughness for reflections!)
  for (let i = 0; i < 7; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const pr = 24 + rand() * 44;
    const g = rctx.createRadialGradient(px, py, 2, px, py, pr);
    g.addColorStop(0, 'rgba(18,18,18,0.92)');
    g.addColorStop(0.65, 'rgba(42,42,42,0.55)');
    g.addColorStop(1, 'rgba(180,180,180,0)');
    rctx.fillStyle = g;
    rctx.beginPath();
    rctx.arc(px, py, pr, 0, Math.PI * 2);
    rctx.fill();

    const dg = ctx.createRadialGradient(px, py, 2, px, py, pr);
    dg.addColorStop(0, 'rgba(12,16,22,0.38)');
    dg.addColorStop(1, 'rgba(12,16,22,0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center dashed road markings
  ctx.fillStyle = '#e7c976';
  ctx.fillRect(size * 0.482, 16, size * 0.036, 92);
  ctx.fillRect(size * 0.482, 148, size * 0.036, 92);
  // Subtle edge shoulder lines
  ctx.fillStyle = 'rgba(230,235,240,0.45)';
  ctx.fillRect(8, 0, 5, size);
  ctx.fillRect(size - 13, 0, 5, size);

  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.4), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.72,
    metalness: 0.14
  };
}

function createTerracottaPBR(size = 256) {
  const rand = mulberry32(2233);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  const cols = 12;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const shade = 0.8 + rand() * 0.35;
      const grad = ctx.createLinearGradient(x, y, x + cw, y);
      grad.addColorStop(0, `rgb(${Math.floor(110 * shade)},${Math.floor(42 * shade)},${Math.floor(26 * shade)})`);
      grad.addColorStop(0.5, `rgb(${Math.floor(190 * shade)},${Math.floor(78 * shade)},${Math.floor(42 * shade)})`);
      grad.addColorStop(1, `rgb(${Math.floor(96 * shade)},${Math.floor(35 * shade)},${Math.floor(22 * shade)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, rh);

      ctx.fillStyle = 'rgba(28,12,8,0.45)';
      ctx.fillRect(x, y + rh - 3, cw, 3);

      const rv = 155 + Math.floor(rand() * 60);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x, y, cw, rh);

      for (let py = Math.floor(y); py < Math.floor(y + rh); py++) {
        const ty = (py - y) / rh;
        for (let px = Math.floor(x); px < Math.floor(x + cw); px++) {
          const tx = (px - x) / cw;
          height[py * size + px] = Math.sin(tx * Math.PI) * 0.8 + (1 - ty) * 0.25;
        }
      }
    }
  }

  return {
    map: makeCanvasTex(cMap, true, 2, 2),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 3.4), false, 2, 2),
    roughnessMap: makeCanvasTex(cRough, false, 2, 2),
    roughness: 0.78,
    metalness: 0.05
  };
}

function createKeralaPlasterPBR(size = 256) {
  const rand = mulberry32(4411);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#efe5d0';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d4d4d4';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 14;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,230,0.08)' : 'rgba(135,108,76,0.07)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle dampness at bottom of tropical wall
  const g = ctx.createLinearGradient(0, size * 0.65, 0, size);
  g.addColorStop(0, 'rgba(65,68,48,0)');
  g.addColorStop(1, 'rgba(65,68,48,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) height[y * size + x] = rand() * 0.25;
  }

  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.3), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.88,
    metalness: 0.02
  };
}

function createTerrainPBR(size = 256) {
  const rand = mulberry32(7711);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#335a2a';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 10;
    const hue = 84 + rand() * 34;
    const light = 20 + rand() * 18;
    ctx.fillStyle = `hsla(${hue}, 44%, ${light}%, 0.45)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = 'rgba(130, 86, 52, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, 4 + rand() * 8, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) height[y * size + x] = rand() * 0.4;
  }

  return {
    map: makeCanvasTex(cMap, true, 18, 18),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 1.8), false, 18, 18),
    roughnessMap: makeCanvasTex(cRough, false, 18, 18),
    roughness: 0.94,
    metalness: 0.02
  };
}

function createGranitePBR(size = 256) {
  const rand = mulberry32(5522);
  const cMap = document.createElement('canvas');
  const cRough = document.createElement('canvas');
  cMap.width = cMap.height = cRough.width = cRough.height = size;
  const ctx = cMap.getContext('2d');
  const rctx = cRough.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#5c5852';
  ctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#a8a8a8';
  rctx.fillRect(0, 0, size, size);

  const tiles = 6;
  const step = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = 85 + Math.floor(rand() * 42);
      ctx.fillStyle = `rgb(${shade + 6},${shade + 2},${shade - 4})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      const rv = 115 + Math.floor(rand() * 65);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      for (let py = Math.floor(r * step + 2); py < Math.floor((r + 1) * step - 2); py++) {
        for (let px = Math.floor(c * step + 2); px < Math.floor((c + 1) * step - 2); px++) {
          height[py * size + px] = 0.65 + (rand() - 0.5) * 0.2;
        }
      }
    }
  }

  return {
    map: makeCanvasTex(cMap, true, 4, 4),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 2.2), false, 4, 4),
    roughnessMap: makeCanvasTex(cRough, false, 4, 4),
    roughness: 0.72,
    metalness: 0.08
  };
}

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

  ctx.fillStyle = '#ddd2be';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, 0, size, size);

  // 3x3 Kerala building windows with warm interiors
  const cols = 3, rows = 3;
  const cw = size / cols, rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cw + 14;
      const wy = r * rh + 16;
      const ww = cw - 28;
      const wh = rh - 30;
      const lit = rand() > 0.34;
      ctx.fillStyle = '#332418';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      if (lit) {
        const tint = rand() > 0.35 ? '#ffd48a' : '#9ee7ff';
        ctx.fillStyle = tint;
        ctx.fillRect(wx, wy, ww, wh);
        ectx.fillStyle = tint;
        ectx.fillRect(wx, wy, ww, wh);
        rctx.fillStyle = '#202020';
        rctx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = '#1e2c3a';
        ctx.fillRect(wx, wy, ww, wh);
        rctx.fillStyle = '#303030';
        rctx.fillRect(wx, wy, ww, wh);
      }
      // Window mullions
      ctx.fillStyle = '#2b2016';
      ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
      ectx.fillStyle = '#000';
      ectx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);

      for (let py = Math.floor(wy); py < Math.floor(wy + wh); py++) {
        for (let px = Math.floor(wx); px < Math.floor(wx + ww); px++) height[py * size + px] = 0.15;
      }
    }
  }

  return {
    map: makeCanvasTex(cMap, true, 1, 1),
    emissiveMap: makeCanvasTex(cEm, true, 1, 1),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 2.0), false, 1, 1),
    roughnessMap: makeCanvasTex(cRough, false, 1, 1),
    roughness: 0.65,
    metalness: 0.15
  };
}

function createPalmBarkPBR(size = 128) {
  const rand = mulberry32(3141);
  const cMap = document.createElement('canvas');
  cMap.width = cMap.height = size;
  const ctx = cMap.getContext('2d');
  const height = new Float32Array(size * size);

  ctx.fillStyle = '#6f5a46';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    const d = 0.72 + rand() * 0.4;
    ctx.fillStyle = `rgb(${Math.floor(96 * d)},${Math.floor(78 * d)},${Math.floor(60 * d)})`;
    ctx.fillRect(0, y, size, 5);
    ctx.fillStyle = 'rgba(42,30,20,0.45)';
    ctx.fillRect(0, y + 5, size, 3);
    for (let py = y; py < Math.min(size, y + 8); py++) {
      const val = py - y < 5 ? 0.85 : 0.2;
      for (let x = 0; x < size; x++) height[py * size + x] = val;
    }
  }

  return {
    map: makeCanvasTex(cMap, true, 1, 3),
    normalMap: makeCanvasTex(heightToNormalCanvas(height, size, 2.5), false, 1, 3),
    roughness: 0.92,
    metalness: 0.02
  };
}

export function createPBRLibrary() {
  return {
    laterite: createLateritePBR(256),
    asphalt: createWetAsphaltPBR(256),
    terracotta: createTerracottaPBR(256),
    plaster: createKeralaPlasterPBR(256),
    terrain: createTerrainPBR(256),
    granite: createGranitePBR(256),
    facade: createShopFacadePBR(256),
    bark: createPalmBarkPBR(128)
  };
}

// High-resolution Malayalam + English neon signage canvas texture
export function createMalayalamSignTexture(mlText, enText = '', opts = {}) {
  const {
    bg = '#1b110d',
    border = '#ffbe55',
    text = '#ffdf91',
    sub = '#ffd36c',
    width = 512,
    height = 160
  } = opts;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  // Rich sign plate
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#09090d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = border;
  ctx.shadowBlur = 16;

  ctx.fillStyle = text;
  ctx.font = `800 ${enText ? 54 : 62}px "Noto Sans Malayalam", "Outfit", sans-serif`;
  ctx.fillText(mlText, width / 2, enText ? height * 0.42 : height * 0.52);

  if (enText) {
    ctx.shadowBlur = 6;
    ctx.fillStyle = sub;
    ctx.font = '700 30px "Outfit", sans-serif';
    ctx.fillText(enText.toUpperCase(), width / 2, height * 0.76);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Generate an authentic-looking deterministic QR code canvas for PalPay UPI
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

  const cells = 21;
  const pad = 8;
  const step = (size - pad * 2) / cells;
  ctx.fillStyle = '#111827';

  const drawFinder = (cx, cy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const outer = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (outer || inner) {
          ctx.fillRect(pad + (cx + x) * step, pad + (cy + y) * step, step + 0.5, step + 0.5);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(cells - 7, 0);
  drawFinder(0, cells - 7);

  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const inTL = x < 8 && y < 8;
      const inTR = x >= cells - 8 && y < 8;
      const inBL = x < 8 && y >= cells - 8;
      const inCenter = x >= 8 && x <= 12 && y >= 8 && y <= 12;
      if (inTL || inTR || inBL || inCenter) continue;
      if (rand() > 0.45) {
        ctx.fillRect(pad + x * step, pad + y * step, step + 0.4, step + 0.4);
      }
    }
  }

  // Center PalPay Rupee emblem
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(size * 0.39, size * 0.39, size * 0.22, size * 0.22);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 18px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹', size / 2, size / 2 + 1);
}

// Procedural Sky Environment Map for real-time PMREM PBR Reflections
export function createSkyEnvironment(renderer, preset = 'golden') {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const palettes = {
    golden: ['#1d3b66', '#d87b4a', '#ffd592', '#3c512f'],
    monsoon: ['#182638', '#415b75', '#8aa5b8', '#23322a'],
    festival: ['#070b1a', '#1d1f44', '#ff9d4a', '#1c1816'],
    neutral: ['#3a6ca8', '#90b6d9', '#f2f0e8', '#4b5a42']
  };
  const p = palettes[preset] || palettes.golden;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, p[0]);
  grad.addColorStop(0.42, p[1]);
  grad.addColorStop(0.52, p[2]);
  grad.addColorStop(1.0, p[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Glowing sun disc baked into reflection environment map
  const sx = w * 0.28, sy = h * 0.38;
  const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 68);
  sg.addColorStop(0, preset === 'festival' ? 'rgba(255,190,110,0.85)' : 'rgba(255,250,220,1)');
  sg.addColorStop(0.3, 'rgba(255,200,120,0.45)');
  sg.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, 68, 0, Math.PI * 2);
  ctx.fill();

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envRT.texture;
}
