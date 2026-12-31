// Realistic Multi-Layer Weather System (Clear / Fog / Rain / Thunderstorm)
// Subtle translucent wind-driven droplets (NOT bright white laser streaks!) + thunder lightning
import * as THREE from 'three';

export const WEATHER_MODES = ['clear', 'fog', 'rain', 'storm'];

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.mode = 'clear';
    this.lightningTimer = 7;
    this.flashStrength = 0;
    this.windAngle = 0.25;

    // Layer 1: Fine near-camera muted slate-blue rain streaks (varied short lengths)
    this.nearCount = 900;
    this.nearPos = new Float32Array(this.nearCount * 6);
    this.nearLen = new Float32Array(this.nearCount);
    this.nearSpd = new Float32Array(this.nearCount);
    for (let i = 0; i < this.nearCount; i++) {
      this.nearLen[i] = 0.42 + Math.random() * 0.48;
      this.nearSpd[i] = 22 + Math.random() * 12;
      this._respawnDrop(this.nearPos, i, 56, 26, this.nearLen[i], 0.14);
    }
    this.nearGeo = new THREE.BufferGeometry();
    this.nearGeo.setAttribute('position', new THREE.BufferAttribute(this.nearPos, 3));
    this.nearMat = new THREE.LineBasicMaterial({
      color: 0x9ab0c4,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    });
    this.nearLines = new THREE.LineSegments(this.nearGeo, this.nearMat);
    this.nearLines.visible = false;
    this.nearLines.frustumCulled = false;
    scene.add(this.nearLines);

    // Layer 2: Soft misty mid-range droplets (Points for organic depth & varied size)
    this.farCount = 700;
    this.farPos = new Float32Array(this.farCount * 3);
    for (let i = 0; i < this.farCount; i++) {
      this.farPos[i * 3] = (Math.random() - 0.5) * 110;
      this.farPos[i * 3 + 1] = Math.random() * 34;
      this.farPos[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    this.farGeo = new THREE.BufferGeometry();
    this.farGeo.setAttribute('position', new THREE.BufferAttribute(this.farPos, 3));
    this.farMat = new THREE.PointsMaterial({
      color: 0x8ea2b5,
      size: 0.16,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    this.farPoints = new THREE.Points(this.farGeo, this.farMat);
    this.farPoints.visible = false;
    this.farPoints.frustumCulled = false;
    scene.add(this.farPoints);

    // Subtle lightning ambient flash
    this.boltLight = new THREE.AmbientLight('#d4e4f7', 0);
    scene.add(this.boltLight);
  }

  _respawnDrop(arr, i, span, maxY, len, slantX) {
    const idx = i * 6;
    const x = (Math.random() - 0.5) * span;
    const y = Math.random() * maxY;
    const z = (Math.random() - 0.5) * span;
    arr[idx] = x;
    arr[idx + 1] = y;
    arr[idx + 2] = z;
    arr[idx + 3] = x + slantX;
    arr[idx + 4] = y - len;
    arr[idx + 5] = z + slantX * 0.4;
  }

  setMode(mode) {
    this.mode = WEATHER_MODES.includes(mode) ? mode : 'clear';
    const wet = this.isWet();
    this.nearLines.visible = wet;
    this.farPoints.visible = wet;
    this.nearMat.opacity = this.mode === 'storm' ? 0.28 : 0.18;
    this.farMat.opacity = this.mode === 'storm' ? 0.22 : 0.14;
    this.farMat.size = this.mode === 'storm' ? 0.2 : 0.14;
  }

  getFogMultiplier() {
    if (this.mode === 'fog') return 2.9;
    if (this.mode === 'storm') return 2.35;
    if (this.mode === 'rain') return 1.65;
    return 1.0;
  }

  isWet() {
    return this.mode === 'rain' || this.mode === 'storm';
  }

  update(dt, focusPos, onThunder) {
    if (this.isWet()) {
      this.windAngle += dt * 0.18;
      const windMag = this.mode === 'storm' ? 6.8 : 2.1;
      const wx = Math.cos(this.windAngle) * windMag;
      const wz = Math.sin(this.windAngle) * windMag * 0.65;
      const spdMul = this.mode === 'storm' ? 1.35 : 0.92;
      const lenMul = this.mode === 'storm' ? 1.15 : 0.78;

      this.nearLines.position.set(focusPos.x, 0, focusPos.z);
      const arr = this.nearPos;
      for (let i = 0; i < this.nearCount; i++) {
        const idx = i * 6;
        const len = this.nearLen[i] * lenMul;
        const spd = this.nearSpd[i] * spdMul;
        arr[idx] += wx * dt;
        arr[idx + 1] -= spd * dt;
        arr[idx + 2] += wz * dt;
        const sx = (wx / spd) * len;
        const sz = (wz / spd) * len;
        arr[idx + 3] = arr[idx] + sx;
        arr[idx + 4] = arr[idx + 1] - len;
        arr[idx + 5] = arr[idx + 2] + sz;
        if (arr[idx + 1] < 0) {
          this._respawnDrop(arr, i, 56, 26, len, sx);
          arr[idx + 1] = 20 + Math.random() * 8;
          arr[idx + 4] = arr[idx + 1] - len;
        }
      }
      this.nearGeo.attributes.position.needsUpdate = true;

      this.farPoints.position.set(focusPos.x, 0, focusPos.z);
      const fp = this.farPos;
      for (let i = 0; i < this.farCount; i++) {
        const j = i * 3;
        fp[j] += wx * 0.7 * dt;
        fp[j + 1] -= 16 * spdMul * dt;
        fp[j + 2] += wz * 0.7 * dt;
        if (fp[j + 1] < 0) {
          fp[j] = (Math.random() - 0.5) * 110;
          fp[j + 1] = 26 + Math.random() * 10;
          fp[j + 2] = (Math.random() - 0.5) * 110;
        }
      }
      this.farGeo.attributes.position.needsUpdate = true;
    }

    if (this.mode === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 6 + Math.random() * 10;
        this.flashStrength = 1.45;
        if (onThunder) onThunder();
      }
    }
    this.flashStrength = Math.max(0, this.flashStrength - dt * 7.5);
    this.boltLight.intensity = this.flashStrength;
  }
}
