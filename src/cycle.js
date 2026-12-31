import * as THREE from 'three';

// True 24-Hour Palakkad Dynamic Day/Night Keyframes (smooth linear interpolation!)
// Covers 00:00 Midnight -> 05:30 Pre-Dawn -> 06:35 Sunrise -> 12:30 Bright Tropical Noon
// -> 17:25 Golden Hour -> 19:15 Crisp Kerala Blue-Hour Dusk -> 22:00 Starry Night -> 24:00
const KEYS = [
  {
    h: 0.0, nameMl: 'പാതിരാത്രി',
    top: '#040812', mid: '#0c1324', hor: '#172033',
    fog: '#0f1624', fogD: 0.0019, sunCol: '#7ea4de', sunInt: 0.34, hemi: 0.42,
    stars: 1.0, lampLit: 1.0, exposure: 1.24, sat: 1.08, temp: -0.05, shaft: 0.03
  },
  {
    h: 5.2, nameMl: 'പുലർച്ചെ',
    top: '#0a1226', mid: '#1b2747', hor: '#3b3c58',
    fog: '#21273b', fogD: 0.0022, sunCol: '#9cb2dc', sunInt: 0.45, hemi: 0.56,
    stars: 0.65, lampLit: 0.85, exposure: 1.18, sat: 1.06, temp: -0.04, shaft: 0.04
  },
  {
    h: 6.45, nameMl: 'പുലരി',
    top: '#24477d', mid: '#d88257', hor: '#ffd394',
    fog: '#c9a68b', fogD: 0.0017, sunCol: '#ffe2ad', sunInt: 1.75, hemi: 0.88,
    stars: 0.0, lampLit: 0.15, exposure: 1.06, sat: 1.14, temp: 0.09, shaft: 0.08
  },
  {
    h: 9.0, nameMl: 'രാവിലെ',
    top: '#1e5ba8', mid: '#5ea0d8', hor: '#cbe4f7',
    fog: '#b2cee4', fogD: 0.0009, sunCol: '#fff8ea', sunInt: 2.45, hemi: 1.18,
    stars: 0.0, lampLit: 0.0, exposure: 0.96, sat: 1.08, temp: 0.01, shaft: 0.03
  },
  {
    h: 12.5, nameMl: 'ഉച്ചവെയിൽ',
    top: '#1554a6', mid: '#4b98db', hor: '#c8e4f9',
    fog: '#b8d4ea', fogD: 0.00075, sunCol: '#ffffff', sunInt: 2.85, hemi: 1.32,
    stars: 0.0, lampLit: 0.0, exposure: 0.92, sat: 1.10, temp: 0.0, shaft: 0.02
  },
  {
    h: 16.0, nameMl: 'വൈകുന്നേരം',
    top: '#22599e', mid: '#7eaad1', hor: '#f0dec2',
    fog: '#c9c4b5', fogD: 0.0011, sunCol: '#ffefcf', sunInt: 2.25, hemi: 1.08,
    stars: 0.0, lampLit: 0.05, exposure: 0.98, sat: 1.10, temp: 0.05, shaft: 0.05
  },
  {
    h: 17.5, nameMl: 'പൊൻവെയിൽ',
    top: '#1f3e6e', mid: '#cb7a4d', hor: '#f6c884',
    fog: '#b89476', fogD: 0.0015, sunCol: '#ffe2ad', sunInt: 1.95, hemi: 0.88,
    stars: 0.0, lampLit: 0.45, exposure: 1.06, sat: 1.14, temp: 0.08, shaft: 0.085
  },
  {
    h: 19.25, nameMl: 'കേരള സന്ധ്യ',
    top: '#0d1629', mid: '#18243e', hor: '#2a354b',
    fog: '#1e283b', fogD: 0.0018, sunCol: '#9eb8e2', sunInt: 0.58, hemi: 0.72,
    stars: 0.72, lampLit: 1.0, exposure: 1.16, sat: 1.10, temp: -0.02, shaft: 0.045
  },
  {
    h: 22.0, nameMl: 'രാത്രി',
    top: '#050914', mid: '#0f162a', hor: '#1c2438',
    fog: '#101726', fogD: 0.0019, sunCol: '#7ea4de', sunInt: 0.36, hemi: 0.48,
    stars: 1.0, lampLit: 1.0, exposure: 1.24, sat: 1.12, temp: -0.03, shaft: 0.035
  },
  {
    h: 24.0, nameMl: 'പാതിരാത്രി',
    top: '#040812', mid: '#0c1324', hor: '#172033',
    fog: '#0f1624', fogD: 0.0019, sunCol: '#7ea4de', sunInt: 0.34, hemi: 0.42,
    stars: 1.0, lampLit: 1.0, exposure: 1.24, sat: 1.08, temp: -0.05, shaft: 0.03
  }
];

const cA = new THREE.Color();
const cB = new THREE.Color();
const lerpHex = (a, b, t) => cA.set(a).lerp(cB.set(b), t).clone();
const lerpN = (a, b, t) => a + (b - a) * t;

export function sampleDayNight(hourRaw, monsoonOverride = false) {
  const h = ((hourRaw % 24) + 24) % 24;
  let k0 = KEYS[0], k1 = KEYS[1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (h >= KEYS[i].h && h <= KEYS[i + 1].h) {
      k0 = KEYS[i];
      k1 = KEYS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, k1.h - k0.h);
  const t = (h - k0.h) / span;

  // Sun / Moon arc angle across sky (6 AM rises East -> 12 PM zenith -> 6 PM sets West)
  const sunAngle = ((h - 6.0) / 12.0) * Math.PI;
  const isDay = h >= 5.8 && h <= 18.6;
  const sunDir = isDay
    ? new THREE.Vector3(Math.cos(sunAngle) * 0.88, Math.max(0.14, Math.sin(sunAngle) * 0.92), -0.35).normalize()
    : new THREE.Vector3(-0.55, 0.38, -0.74).normalize();

  const res = {
    hour: h,
    isDay,
    nameMl: t < 0.5 ? k0.nameMl : k1.nameMl,
    top: lerpHex(k0.top, k1.top, t),
    mid: lerpHex(k0.mid, k1.mid, t),
    hor: lerpHex(k0.hor, k1.hor, t),
    fog: lerpHex(k0.fog, k1.fog, t),
    fogD: lerpN(k0.fogD, k1.fogD, t),
    sunCol: lerpHex(k0.sunCol, k1.sunCol, t),
    sunInt: lerpN(k0.sunInt, k1.sunInt, t),
    hemi: lerpN(k0.hemi, k1.hemi, t),
    stars: lerpN(k0.stars, k1.stars, t),
    lampLit: lerpN(k0.lampLit, k1.lampLit, t),
    exposure: lerpN(k0.exposure, k1.exposure, t),
    sat: lerpN(k0.sat, k1.sat, t),
    temp: lerpN(k0.temp, k1.temp, t),
    shaft: lerpN(k0.shaft, k1.shaft, t),
    sunDir
  };

  if (monsoonOverride) {
    res.nameMl = 'ഇടവപ്പാതി മഴ';
    res.top.lerp(new THREE.Color('#182433'), 0.65);
    res.mid.lerp(new THREE.Color('#3b4e63'), 0.65);
    res.hor.lerp(new THREE.Color('#6b7f92'), 0.72);
    res.fog.lerp(new THREE.Color('#536778'), 0.72);
    res.fogD = Math.max(res.fogD, 0.0028);
    res.sunInt *= 0.45;
    res.lampLit = Math.max(res.lampLit, 0.65);
    res.temp = -0.10;
    res.sat = 0.94;
  }
  return res;
}

export function formatClock12h(hourRaw) {
  const h = ((hourRaw % 24) + 24) % 24;
  const hh24 = Math.floor(h);
  const mm = Math.floor((h - hh24) * 60);
  const ampm = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${String(hh12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ampm}`;
}
