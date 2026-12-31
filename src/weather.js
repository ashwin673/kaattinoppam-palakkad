// Dynamic Weather & Environmental Simulation (Clear / Foggy Morning / Monsoon Rain / Thunderstorm)
import * as THREE from 'three';

export const WEATHER_MODES = ['clear', 'fog', 'rain', 'storm'];

export class WeatherSystem {
  constructor(scene) {
    this.scene = scene;
    this.mode = 'clear';
    this.lightningTimer = 6;
    this.flashStrength = 0;

    // Directional falling rain streak field centered dynamically around player!
    const count = 1400;
    const positions = new Float32Array(count * 6); // 2 vertices per streak line
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 90;
      const y = Math.random() * 34;
      const z = (Math.random() - 0.5) * 90;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x + 0.25;
      positions[idx + 4] = y - 1.5;
      positions[idx + 5] = z;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcfe4ff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    scene.add(this.rainLines);

    // Subtle lightning flash ambient spike
    this.boltLight = new THREE.AmbientLight('#dceaff', 0);
    scene.add(this.boltLight);
  }

  setMode(mode) {
    this.mode = WEATHER_MODES.includes(mode) ? mode : 'clear';
    this.rainLines.visible = this.mode === 'rain' || this.mode === 'storm';
    this.rainMat.opacity = this.mode === 'storm' ? 0.62 : 0.42;
  }

  getFogMultiplier() {
    if (this.mode === 'fog') return 2.8;
    if (this.mode === 'storm') return 2.1;
    if (this.mode === 'rain') return 1.55;
    return 1.0;
  }

  isWet() {
    return this.mode === 'rain' || this.mode === 'storm';
  }

  update(dt, focusPos, onThunder) {
    if (this.mode === 'rain' || this.mode === 'storm') {
      this.rainLines.position.set(focusPos.x, 0, focusPos.z);
      const arr = this.rainGeo.attributes.position.array;
      const fallSpd = this.mode === 'storm' ? 42 : 30;
      const slant = this.mode === 'storm' ? 6.5 : 2.5;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i] += slant * dt;
        arr[i + 1] -= fallSpd * dt;
        arr[i + 3] = arr[i] + slant * 0.04;
        arr[i + 4] = arr[i + 1] - (this.mode === 'storm' ? 1.9 : 1.4);
        if (arr[i + 1] < 0) {
          const rx = (Math.random() - 0.5) * 90;
          const ry = 26 + Math.random() * 14;
          const rz = (Math.random() - 0.5) * 90;
          arr[i] = rx; arr[i + 1] = ry; arr[i + 2] = rz;
          arr[i + 3] = rx + slant * 0.04; arr[i + 4] = ry - 1.5; arr[i + 5] = rz;
        }
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    }

    if (this.mode === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 5 + Math.random() * 9;
        this.flashStrength = 2.6;
        if (onThunder) onThunder();
      }
    }
    this.flashStrength = Math.max(0, this.flashStrength - dt * 9);
    this.boltLight.intensity = this.flashStrength;
  }
}
