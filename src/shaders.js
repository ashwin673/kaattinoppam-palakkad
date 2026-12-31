import * as THREE from 'three';

// 1. Custom Sky Dome Shader (Palakkad Golden Hour / Monsoon Dusk / Festival Night)
export function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#1a3860') },
      uMidColor: { value: new THREE.Color('#d97a45') },
      uHorizonColor: { value: new THREE.Color('#ffd38d') },
      uSunDir: { value: new THREE.Vector3(-0.62, 0.24, -0.74).normalize() },
      uSunColor: { value: new THREE.Color('#fff2cf') },
      uTime: { value: 0 },
      uStars: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uTime;
      uniform float uStars;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));

        // Subtle sweeping Western Ghats clouds
        if (d.y > 0.02) {
          vec2 cuv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.014, uTime * 0.004);
          float cl = noise(cuv) * 0.6 + noise(cuv * 2.2) * 0.4;
          float cloudMask = smoothstep(0.46, 0.78, cl) * smoothstep(0.02, 0.2, d.y);
          vec3 cloudCol = mix(uMidColor * 1.15, uSunColor, max(dot(d, uSunDir), 0.0));
          col = mix(col, cloudCol, cloudMask * 0.42);
        }

        // Solar disc & Mie scattering halo
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 10.0) * 0.48;
        col += uSunColor * pow(sunAmt, 180.0) * 1.65;

        // Night stars for Kalpathy Festival Night preset
        if (uStars > 0.01 && d.y > 0.08) {
          vec2 st = floor(d.xz / (d.y + 0.05) * 140.0);
          float r = hash(st);
          float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + r * 40.0);
          col += vec3(1.0, 0.94, 0.84) * step(0.9965, r) * uStars * twinkle * smoothstep(0.08, 0.45, d.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

// 2. Reflective Fresnel Water Shader (Palakkad Fort Moat & Malampuzha Reservoir)
export function createReflectiveWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.62, 0.24, -0.74).normalize() },
      uSunColor: { value: new THREE.Color('#ffdca0') },
      uSkyColor: { value: new THREE.Color('#d98856') },
      uDeepColor: { value: new THREE.Color('#0c383b') },
      uShallowColor: { value: new THREE.Color('#1d6f6a') },
      uReflectivity: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        wp.y += sin(wp.x * 0.22 + uTime * 1.4) * 0.04 + cos(wp.z * 0.26 + uTime * 1.1) * 0.035;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform float uReflectivity;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = vWorldPos.xz;
        float n1 = sin(p.x * 0.65 + uTime * 1.7) * cos(p.y * 0.55 - uTime * 1.3);
        float n2 = sin(p.x * 1.45 - p.y * 1.1 + uTime * 2.2) * 0.5;
        vec3 normal = normalize(vec3((n1 + n2) * 0.09, 1.0, (n1 - n2) * 0.09));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
        fresnel = clamp(0.16 + fresnel * 0.84, 0.0, 1.0) * uReflectivity;

        // Water base gradient + subtle caustic shimmer
        float caustic = smoothstep(0.35, 0.95, 0.5 + 0.5 * (n1 + n2));
        vec3 waterCol = mix(uDeepColor, uShallowColor, caustic * 0.55);

        // Sky reflection tint + sun specular glint
        vec3 refl = mix(waterCol, uSkyColor * 1.05, fresnel);
        vec3 halfV = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfV), 0.0), 110.0);
        float broadSpec = pow(max(dot(normal, halfV), 0.0), 16.0);
        vec3 col = refl + uSunColor * (spec * 2.1 + broadSpec * 0.25) * uReflectivity;

        // Soft foam hint near plane edges
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float foam = (1.0 - smoothstep(0.0, 0.055, edgeDist)) * (0.45 + 0.55 * n1);
        col = mix(col, vec3(0.95, 0.94, 0.9), clamp(foam * 0.55, 0.0, 0.65));

        gl_FragColor = vec4(col, 0.88);
      }
    `
  });
}

// 3. Volumetric God-Ray Shaft Shader (pouring through the Palakkad Gap)
export function createVolumetricShaftMaterial(colorHex = '#ffd28e') {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.9 },
      uTime: { value: 0 },
      uPhase: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormal = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.35);
        float pulse = 0.8 + 0.2 * sin(uTime * 0.6 + uPhase);
        float dust = 0.86 + 0.14 * sin(vUv.y * 28.0 - uTime * 1.4 + uPhase);
        float alpha = verticalFade * edgeSoft * pulse * dust * 0.14 * uIntensity;
        gl_FragColor = vec4(uColor * alpha * 1.6, alpha);
      }
    `
  });
}

// 4. Custom ACES Filmic + Lift/Gamma/Gain Color Grading Post-Processing Shader
export const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uEnabled: { value: 1.0 },
    uExposure: { value: 1.08 },
    uSaturation: { value: 1.18 },
    uContrast: { value: 1.06 },
    uTemperature: { value: 0.08 }, // +warm golden, -cool monsoon
    uTint: { value: 0.02 },
    uLift: { value: new THREE.Vector3(0.015, 0.005, 0.02) },
    uGain: { value: new THREE.Vector3(1.06, 1.0, 0.92) },
    uVignette: { value: 0.34 },
    uChromatic: { value: 0.0016 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uEnabled;
    uniform float uExposure;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uTemperature;
    uniform float uTint;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uVignette;
    uniform float uChromatic;
    varying vec2 vUv;

    vec3 acesFilm(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      vec3 col;
      if (uEnabled > 0.5) {
        vec2 offset = centered * dist * uChromatic * 2.0;
        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        col = vec3(r, g, b);

        // Exposure + ACES Filmic tone mapping
        col = acesFilm(col * uExposure);

        // Lift / Gamma / Gain grading
        col = max(col + uLift * (1.0 - col), 0.0);
        col *= uGain;

        // Temperature & Tint balance
        col.r += uTemperature * 0.11;
        col.b -= uTemperature * 0.11;
        col.g += uTint * 0.05;

        // Contrast around mid-gray
        col = (col - 0.5) * uContrast + 0.5;

        // Saturation / Vibrance
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(lum), col, uSaturation);

        // Cinematic Vignette
        float vig = 1.0 - smoothstep(0.36, 0.92, dist) * uVignette;
        col *= vig;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

// Curated Palakkad LUT Presets
export const LUT_PRESETS = {
  golden: {
    labelMl: 'പൊൻവെയിൽ',
    skyTop: '#1a3860',
    skyMid: '#d97a45',
    skyHorizon: '#ffd38d',
    sunColor: '#ffe9be',
    sunDir: [-0.62, 0.25, -0.74],
    fogColor: '#d9a476',
    fogDensity: 0.0029,
    stars: 0.0,
    ambient: 0.72,
    sunIntensity: 2.35,
    exposure: 1.08,
    saturation: 1.18,
    contrast: 1.06,
    temperature: 0.09,
    tint: 0.015,
    lift: [0.018, 0.006, 0.012],
    gain: [1.08, 1.01, 0.90],
    shaftColor: '#ffd28e',
    waterDeep: '#0c383b',
    waterShallow: '#21756f'
  },
  monsoon: {
    labelMl: 'ഇടവപ്പാതി',
    skyTop: '#132132',
    skyMid: '#3a546d',
    skyHorizon: '#8ca5b8',
    sunColor: '#bfd4e8',
    sunDir: [-0.45, 0.34, -0.82],
    fogColor: '#667f94',
    fogDensity: 0.0044,
    stars: 0.0,
    ambient: 0.64,
    sunIntensity: 1.35,
    exposure: 1.06,
    saturation: 1.05,
    contrast: 1.1,
    temperature: -0.14,
    tint: 0.03,
    lift: [0.005, 0.015, 0.032],
    gain: [0.92, 1.02, 1.1],
    shaftColor: '#a8cbe8',
    waterDeep: '#0d222e',
    waterShallow: '#235261'
  },
  festival: {
    labelMl: 'കൽപ്പാത്തി രാവ്',
    skyTop: '#060a18',
    skyMid: '#181b3a',
    skyHorizon: '#6f422b',
    sunColor: '#ffad5e',
    sunDir: [-0.55, 0.12, -0.82],
    fogColor: '#1b1826',
    fogDensity: 0.0038,
    stars: 1.0,
    ambient: 0.44,
    sunIntensity: 0.72,
    exposure: 1.24,
    saturation: 1.26,
    contrast: 1.12,
    temperature: 0.06,
    tint: 0.02,
    lift: [0.015, 0.01, 0.03],
    gain: [1.1, 0.98, 1.04],
    shaftColor: '#ffaa55',
    waterDeep: '#071422',
    waterShallow: '#1b3d4a'
  },
  neutral: {
    labelMl: 'ACES സാധാരണ',
    skyTop: '#2f65a6',
    skyMid: '#7cb0d8',
    skyHorizon: '#dce9f2',
    sunColor: '#fffaf0',
    sunDir: [-0.4, 0.55, -0.72],
    fogColor: '#b9cbd9',
    fogDensity: 0.0022,
    stars: 0.0,
    ambient: 0.85,
    sunIntensity: 2.2,
    exposure: 1.0,
    saturation: 1.0,
    contrast: 1.0,
    temperature: 0.0,
    tint: 0.0,
    lift: [0.0, 0.0, 0.0],
    gain: [1.0, 1.0, 1.0],
    shaftColor: '#fff2cf',
    waterDeep: '#0d4152',
    waterShallow: '#218391'
  }
};
