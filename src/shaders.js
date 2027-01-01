import * as THREE from 'three';

// 1. Atmospheric Sky Dome (Smooth Kerala Blue-Hour Evening default, subtle twilight stars & Western Ghats haze)
export function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#0f182d') },
      uMidColor: { value: new THREE.Color('#19253f') },
      uHorizonColor: { value: new THREE.Color('#2b364d') },
      uSunDir: { value: new THREE.Vector3(-0.62, 0.14, -0.76).normalize() },
      uSunColor: { value: new THREE.Color('#ffe0ad') },
      uSunStrength: { value: 0.25 },
      uTime: { value: 0 },
      uStars: { value: 0.65 }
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
      uniform float uSunStrength;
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

        // Realistic drifting tropical cumulus clouds lit by sun/moon!
        if (d.y > 0.025) {
          vec2 cuv = d.xz / (d.y + 0.19) * 1.15 + vec2(uTime * 0.012, uTime * 0.004);
          float cl = noise(cuv) * 0.55 + noise(cuv * 2.1 + 3.7) * 0.30 + noise(cuv * 4.3 + 8.1) * 0.15;
          float cMask = smoothstep(0.49, 0.78, cl) * smoothstep(0.025, 0.16, d.y);
          float sunEdge = max(dot(d, uSunDir), 0.0);
          vec3 cloudShadow = mix(uTopColor, uHorizonColor, 0.55) * 0.88;
          vec3 cloudLit = mix(vec3(0.95, 0.96, 0.98), uSunColor, 0.55);
          float dayBright = clamp(uSunStrength, 0.15, 1.0);
          vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.3, 0.95, cl) * 0.75 + sunEdge * 0.35) * (0.45 + 0.65 * dayBright);
          col = mix(col, cloudCol, cMask * 0.72);
        }

        // Crisp solar / moon disc & scattering glow
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 10.0) * 0.32 * uSunStrength;
        col += uSunColor * pow(sunAmt, 200.0) * 1.35 * uSunStrength;

        // Crisp evening/night stars
        if (uStars > 0.01 && d.y > 0.1) {
          vec2 st = floor(d.xz / (d.y + 0.08) * 165.0);
          float r = hash(st);
          float tw = 0.72 + 0.28 * sin(uTime * 2.2 + r * 35.0);
          col += vec3(0.95, 0.96, 1.0) * step(0.9972, r) * uStars * tw * smoothstep(0.1, 0.42, d.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

// 2. Reflective Fresnel Water Shader (Fort Moat & Malampuzha Reservoir)
export function createReflectiveWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.62, 0.18, -0.76).normalize() },
      uSunColor: { value: new THREE.Color('#ffdca0') },
      uSkyColor: { value: new THREE.Color('#2c3c5a') },
      uDeepColor: { value: new THREE.Color('#091b24') },
      uShallowColor: { value: new THREE.Color('#133b42') },
      uReflectivity: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.24 + uTime * 1.3) * 0.03 + cos(wp.z * 0.28 + uTime * 1.0) * 0.025;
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
        float n1 = sin(p.x * 0.72 + uTime * 1.6) * cos(p.y * 0.62 - uTime * 1.2);
        float n2 = sin(p.x * 1.5 - p.y * 1.2 + uTime * 2.0) * 0.45;
        vec3 normal = normalize(vec3((n1 + n2) * 0.07, 1.0, (n1 - n2) * 0.07));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(0.18 + pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0) * 0.82, 0.0, 1.0) * uReflectivity;
        vec3 waterCol = mix(uDeepColor, uShallowColor, smoothstep(0.3, 0.9, 0.5 + 0.5 * (n1 + n2)) * 0.55);
        vec3 refl = mix(waterCol, uSkyColor * 1.12, fresnel);
        vec3 halfV = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfV), 0.0), 120.0);
        vec3 col = refl + uSunColor * spec * 1.6 * uReflectivity;
        gl_FragColor = vec4(col, 0.9);
      }
    `
  });
}

// 3. Soft Subtle Volumetric Streetlamp / God-Ray Cone Shader (refined & realistic!)
export function createVolumetricShaftMaterial(colorHex = '#ffdfb0', baseAlpha = 0.055) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 0.9 },
      uBaseAlpha: { value: baseAlpha },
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
      uniform float uBaseAlpha;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.75);
        float alpha = vFade * edge * uBaseAlpha * uIntensity;
        gl_FragColor = vec4(uColor * alpha * 1.4, alpha);
      }
    `
  });
}

// 4. Crisp Photographic ACES Filmic + Color Grading Shader
export const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uEnabled: { value: 1.0 },
    uExposure: { value: 1.08 },
    uSaturation: { value: 1.04 },
    uContrast: { value: 1.04 },
    uTemperature: { value: -0.02 },
    uTint: { value: 0.0 },
    uLift: { value: new THREE.Vector3(0.008, 0.010, 0.024) },
    uGain: { value: new THREE.Vector3(1.04, 1.01, 0.98) },
    uVignette: { value: 0.09 },
    uChromatic: { value: 0.00018 }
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
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec2 c = vUv - 0.5;
      float d = length(c);
      vec3 col;
      if (uEnabled > 0.5) {
        vec2 off = c * d * uChromatic * 2.0;
        col = vec3(
          texture2D(tDiffuse, vUv + off).r,
          texture2D(tDiffuse, vUv).g,
          texture2D(tDiffuse, vUv - off).b
        );
        col = acesFilm(col * uExposure);
        col = max(col + uLift * (1.0 - col), 0.0);
        col *= uGain;
        col.r += uTemperature * 0.09;
        col.b -= uTemperature * 0.09;
        col.g += uTint * 0.04;
        col = (col - 0.5) * uContrast + 0.5;
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(lum), col, uSaturation);
        col *= 1.0 - smoothstep(0.42, 0.96, d) * uVignette;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

// Curated Palakkad LUT Presets — DEFAULT is 'dusk' matching the crisp Kerala blue-hour reference!
export const LUT_PRESETS = {
  dusk: {
    labelMl: 'കേരള സന്ധ്യ',
    timeLabel: '19:15',
    skyTop: '#0d1629',
    skyMid: '#18243e',
    skyHorizon: '#2a354b',
    sunColor: '#9eb8e2',
    sunDir: [-0.58, 0.24, -0.78],
    sunStrength: 0.16,
    fogColor: '#1f293b',
    fogDensity: 0.0026,
    stars: 0.72,
    ambient: 0.78,
    sunIntensity: 0.62,
    exposure: 1.16,
    saturation: 1.10,
    contrast: 1.06,
    temperature: -0.02,
    tint: 0.0,
    lift: [0.006, 0.009, 0.022],
    gain: [1.05, 1.01, 0.98],
    shaftColor: '#ffe0ad',
    shaftAlpha: 0.05,
    poolOpacity: 0.58,
    waterDeep: '#091b24',
    waterShallow: '#133b42'
  },
  golden: {
    labelMl: 'പൊൻവെയിൽ',
    timeLabel: '17:40',
    skyTop: '#1b3a66',
    skyMid: '#c47448',
    skyHorizon: '#f2c484',
    sunColor: '#ffe6b8',
    sunDir: [-0.62, 0.22, -0.74],
    sunStrength: 1.0,
    fogColor: '#bd926c',
    fogDensity: 0.0022,
    stars: 0.0,
    ambient: 0.85,
    sunIntensity: 2.15,
    exposure: 1.05,
    saturation: 1.14,
    contrast: 1.04,
    temperature: 0.08,
    tint: 0.01,
    lift: [0.012, 0.005, 0.008],
    gain: [1.06, 1.01, 0.92],
    shaftColor: '#ffd28e',
    shaftAlpha: 0.09,
    poolOpacity: 0.22,
    waterDeep: '#0e363a',
    waterShallow: '#216e6a'
  },
  monsoon: {
    labelMl: 'ഇടവപ്പാതി',
    timeLabel: '18:25',
    skyTop: '#121f30',
    skyMid: '#34495e',
    skyHorizon: '#708498',
    sunColor: '#b8d0e8',
    sunDir: [-0.45, 0.34, -0.82],
    sunStrength: 0.25,
    fogColor: '#485b6e',
    fogDensity: 0.0038,
    stars: 0.0,
    ambient: 0.72,
    sunIntensity: 0.95,
    exposure: 1.12,
    saturation: 1.02,
    contrast: 1.08,
    temperature: -0.10,
    tint: 0.02,
    lift: [0.005, 0.012, 0.026],
    gain: [0.94, 1.01, 1.08],
    shaftColor: '#a8cbe8',
    shaftAlpha: 0.06,
    poolOpacity: 0.48,
    waterDeep: '#0c212c',
    waterShallow: '#204c5a'
  },
  festival: {
    labelMl: 'കൽപ്പാത്തി രാവ്',
    timeLabel: '21:15',
    skyTop: '#050814',
    skyMid: '#121630',
    skyHorizon: '#2a2234',
    sunColor: '#ffba72',
    sunDir: [-0.55, 0.14, -0.82],
    sunStrength: 0.18,
    fogColor: '#131622',
    fogDensity: 0.0032,
    stars: 1.0,
    ambient: 0.56,
    sunIntensity: 0.45,
    exposure: 1.24,
    saturation: 1.2,
    contrast: 1.1,
    temperature: 0.05,
    tint: 0.01,
    lift: [0.01, 0.008, 0.022],
    gain: [1.08, 0.98, 1.02],
    shaftColor: '#ffaa55',
    shaftAlpha: 0.065,
    poolOpacity: 0.68,
    waterDeep: '#06111e',
    waterShallow: '#163542'
  }
};
