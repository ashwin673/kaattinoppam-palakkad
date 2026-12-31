// High-performance pooled VFX system for GTA-style crashes, drift smoke, engine damage smoke, and tire skid marks!
import * as THREE from 'three';

export class CrashVFX {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.maxParticles = 240;

    // Sparks (additive bright orange/yellow streaks)
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.55);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffbe55').multiplyScalar(2.4) });
    this.sparks = [];
    for (let i = 0; i < 60; i++) {
      const m = new THREE.Mesh(sparkGeo, this.sparkMat);
      m.visible = false;
      scene.add(m);
      this.sparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4 });
    }

    // Smoke / Dust puffs (tire drift smoke, crash dust, engine damage smoke)
    const smokeGeo = new THREE.DodecahedronGeometry(0.45, 0);
    this.smokePool = [];
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xdddddd, transparent: true, opacity: 0.0, depthWrite: false });
      const m = new THREE.Mesh(smokeGeo, mat);
      m.visible = false;
      scene.add(m);
      this.smokePool.push({ mesh: m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.0, grow: 1.8 });
    }

    // Debris chunks flying off hard collisions
    const debGeo = new THREE.BoxGeometry(0.24, 0.14, 0.28);
    this.debrisPool = [];
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x33373d : 0xd97706, roughness: 0.5, metalness: 0.6 });
      const m = new THREE.Mesh(debGeo, mat);
      m.visible = false;
      scene.add(m);
      this.debrisPool.push({ mesh: m, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, life: 0, maxLife: 1.1 });
    }

    // Pooled asphalt tire skid marks
    const skidGeo = new THREE.PlaneGeometry(0.36, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    this.skidMat = new THREE.MeshBasicMaterial({ color: 0x101114, transparent: true, opacity: 0.42, depthWrite: false });
    this.skids = [];
    this.skidIdx = 0;
    for (let i = 0; i < 140; i++) {
      const m = new THREE.Mesh(skidGeo, this.skidMat);
      m.visible = false;
      scene.add(m);
      this.skids.push(m);
    }
    this.sparkPtr = 0;
    this.smokePtr = 0;
    this.debPtr = 0;
  }

  emitCrash(pos, intensity = 1.0) {
    const count = Math.min(18, Math.round(6 + intensity * 12));
    for (let i = 0; i < count; i++) {
      const sp = this.sparks[this.sparkPtr++ % this.sparks.length];
      const ang = Math.random() * Math.PI * 2;
      const spd = (5 + Math.random() * 14) * Math.max(0.6, intensity);
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 3 + Math.random() * 9 * Math.max(0.6, intensity);
      sp.vz = Math.sin(ang) * spd;
      sp.life = sp.maxLife = 0.25 + Math.random() * 0.28;
      sp.mesh.position.set(pos.x, Math.max(0.6, pos.y + 0.8), pos.z);
      sp.mesh.visible = true;
    }

    const smokeCount = Math.min(10, Math.round(4 + intensity * 6));
    for (let i = 0; i < smokeCount; i++) {
      this.emitSmoke(
        pos.x + (Math.random() - 0.5) * 1.4,
        pos.y + 0.6 + Math.random() * 0.6,
        pos.z + (Math.random() - 0.5) * 1.4,
        0xcfcfcf,
        1.1,
        0.55
      );
    }

    if (intensity > 0.45) {
      const dCount = Math.min(8, Math.round(intensity * 7));
      for (let i = 0; i < dCount; i++) {
        const db = this.debrisPool[this.debPtr++ % this.debrisPool.length];
        const ang = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 10;
        db.vx = Math.cos(ang) * spd;
        db.vy = 4 + Math.random() * 8;
        db.vz = Math.sin(ang) * spd;
        db.rx = (Math.random() - 0.5) * 14;
        db.ry = (Math.random() - 0.5) * 14;
        db.life = db.maxLife = 0.8 + Math.random() * 0.6;
        db.mesh.position.set(pos.x, Math.max(0.6, pos.y + 0.9), pos.z);
        db.mesh.visible = true;
      }
    }
  }

  emitSmoke(x, y, z, colorHex = 0xd8d8d8, life = 0.9, startOpacity = 0.42) {
    const sm = this.smokePool[this.smokePtr++ % this.smokePool.length];
    sm.mat.color.setHex(colorHex);
    sm.mat.opacity = startOpacity;
    sm.mesh.position.set(x, y, z);
    sm.mesh.scale.setScalar(0.55);
    sm.vx = (Math.random() - 0.5) * 1.6;
    sm.vy = 1.6 + Math.random() * 1.9;
    sm.vz = (Math.random() - 0.5) * 1.6;
    sm.life = sm.maxLife = life;
    sm.startOpacity = startOpacity;
    sm.mesh.visible = true;
  }

  emitSkid(pos, heading, offsetSide = 0.72) {
    const m = this.skids[this.skidIdx++ % this.skids.length];
    const ox = Math.cos(heading) * offsetSide;
    const oz = -Math.sin(heading) * offsetSide;
    m.position.set(pos.x + ox, 0.068, pos.z + oz);
    m.rotation.y = heading;
    m.visible = true;
  }

  emitSpray(pos, heading, speedAbs, offsetSide = 0.72) {
    const ox = Math.cos(heading) * offsetSide;
    const oz = -Math.sin(heading) * offsetSide;
    const rx = pos.x + ox - Math.sin(heading) * 1.1;
    const rz = pos.z + oz - Math.cos(heading) * 1.1;
    const sm = this.smokePool[this.smokePtr++ % this.smokePool.length];
    sm.mat.color.setHex(0xb4c7d6);
    sm.mat.opacity = Math.min(0.28, 0.08 + speedAbs * 0.008);
    sm.mesh.position.set(rx, 0.25, rz);
    sm.mesh.scale.setScalar(0.32 + Math.min(0.35, speedAbs * 0.012));
    sm.vx = -Math.sin(heading) * 1.4 + (Math.random() - 0.5) * 1.1;
    sm.vy = 0.8 + Math.random() * 1.2;
    sm.vz = -Math.cos(heading) * 1.4 + (Math.random() - 0.5) * 1.1;
    sm.life = sm.maxLife = 0.34;
    sm.startOpacity = sm.mat.opacity;
    sm.mesh.visible = true;
  }

  update(dt) {
    for (const sp of this.sparks) {
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) { sp.mesh.visible = false; continue; }
      sp.vy -= 26 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y = Math.max(0.08, sp.mesh.position.y + sp.vy * dt);
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.lookAt(sp.mesh.position.x + sp.vx, sp.mesh.position.y + sp.vy, sp.mesh.position.z + sp.vz);
      sp.mesh.scale.setScalar(Math.max(0.2, sp.life / sp.maxLife));
    }

    for (const sm of this.smokePool) {
      if (sm.life <= 0) continue;
      sm.life -= dt;
      if (sm.life <= 0) { sm.mesh.visible = false; continue; }
      const prog = 1 - sm.life / sm.maxLife;
      sm.mesh.position.x += sm.vx * dt;
      sm.mesh.position.y += sm.vy * dt;
      sm.mesh.position.z += sm.vz * dt;
      sm.mesh.scale.setScalar(0.55 + prog * 2.1);
      sm.mat.opacity = (1 - prog) * sm.startOpacity;
    }

    for (const db of this.debrisPool) {
      if (db.life <= 0) continue;
      db.life -= dt;
      if (db.life <= 0) { db.mesh.visible = false; continue; }
      db.vy -= 24 * dt;
      db.mesh.position.x += db.vx * dt;
      db.mesh.position.y += db.vy * dt;
      db.mesh.position.z += db.vz * dt;
      if (db.mesh.position.y < 0.12) {
        db.mesh.position.y = 0.12;
        db.vy = Math.abs(db.vy) * 0.38;
        db.vx *= 0.65;
        db.vz *= 0.65;
      }
      db.mesh.rotation.x += db.rx * dt;
      db.mesh.rotation.y += db.ry * dt;
    }
  }
}
