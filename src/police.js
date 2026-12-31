// Kerala Police Traffic Enforcement, Consistent Speed Limits & e-Challan System
import { formatClock12h } from './cycle.js';

// Explicit, consistent legal speed limits (km/h) per vehicle category and road zone
export const SPEED_LIMITS = {
  auto:       { town: 42, highway: 58, fine: 250, label: 'Auto-Rickshaw' },
  scooter:    { town: 45, highway: 62, fine: 250, label: 'Scooter' },
  bullet:     { town: 50, highway: 75, fine: 350, label: 'Motorcycle' },
  ambassador: { town: 50, highway: 80, fine: 400, label: 'Car' },
  police:     { town: 999, highway: 999, fine: 0, label: 'Police Vehicle' },
  bus:        { town: 40, highway: 60, fine: 500, label: 'Bus' },
  truck:      { town: 40, highway: 58, fine: 500, label: 'Cargo Truck' }
};

export function isTownZone(pos) {
  return Math.hypot(pos.x - 40, pos.z) < 165 ||
         Math.hypot(pos.x + 55, pos.z + 265) < 85 ||
         Math.hypot(pos.x - 125, pos.z - 145) < 75;
}

export function getSpeedLimit(vehicleType, pos) {
  const spec = SPEED_LIMITS[vehicleType] || SPEED_LIMITS.ambassador;
  return isTownZone(pos) ? spec.town : spec.highway;
}

export class TrafficEnforcement {
  constructor() {
    this.challans = [];
    this.cooldowns = { speed: 0, signal: 0, crash: 0, policeCrash: 0 };
    this.speedOvershootTimer = 0; // Require sustained overspeeding (> 0.65s) so momentary bumps don't false-trigger
    this.speedResetRequired = false; // Incident stays resolved until driver slows below the legal limit!
    this.activeIncident = null; // { id, unitIdx, status: 'approach'|'ticketed'|'resolved' }
    this.seq = 4081;
  }

  hydrate(list) {
    this.challans = Array.isArray(list) ? list.slice(0, 30) : [];
  }

  unpaidCount() {
    return this.challans.filter((c) => c.status === 'UNPAID').length;
  }

  unpaidTotal() {
    return this.challans.filter((c) => c.status === 'UNPAID').reduce((s, c) => s + c.fine, 0);
  }

  issueChallan({ violation, location, regNo, fine, timeOfDay, category = 'traffic' }) {
    const id = `KL09-ECH-${this.seq++}`;
    const entry = {
      id,
      violation,
      location,
      regNo: regNo || 'KL-09-AP-1408',
      fine,
      category,
      datetime: `Live • ${formatClock12h(timeOfDay)}`,
      status: 'UNPAID'
    };
    this.challans.unshift(entry);
    if (this.challans.length > 25) this.challans.pop();
    return entry;
  }

  payChallan(id) {
    const c = this.challans.find((x) => x.id === id);
    if (!c || c.status === 'PAID') return null;
    c.status = 'PAID';
    return c;
  }

  payAll() {
    let total = 0;
    this.challans.forEach((c) => {
      if (c.status === 'UNPAID') {
        total += c.fine;
        c.status = 'PAID';
      }
    });
    return total;
  }

  tick(dt, ctx) {
    Object.keys(this.cooldowns).forEach((k) => {
      this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    });
    if (!ctx.vehicle) {
      this.speedOvershootTimer = 0;
      return null;
    }

    const vType = ctx.vehicle.type || 'ambassador';
    const spec = SPEED_LIMITS[vType] || SPEED_LIMITS.ambassador;
    const kmh = Math.abs(ctx.vehicle.speed) * 3.2;
    const inTown = isTownZone(ctx.pos);
    const limit = inTown ? spec.town : spec.highway;
    const regNo = ctx.vehicle.specs.regNo || 'KL-09-AP-1408';

    // Reset overspeed latch once driver drops cleanly below the limit (-4 km/h hysteresis)
    if (kmh <= limit - 4) {
      this.speedResetRequired = false;
      this.speedOvershootTimer = 0;
    }

    // 1. Consistent vehicle-specific & zone-specific Overspeeding detection
    if (spec.fine > 0 && kmh > limit + 4) {
      this.speedOvershootTimer += dt;
      if (!this.speedResetRequired && this.cooldowns.speed <= 0 && this.speedOvershootTimer >= 0.65) {
        this.cooldowns.speed = 24;
        this.speedResetRequired = true;
        this.speedOvershootTimer = 0;
        const zone = inTown ? 'Town Zone' : 'Highway';
        const entry = this.issueChallan({
          violation: `Overspeeding (${Math.round(kmh)}/${limit} km/h • ${spec.label}, ${zone})`,
          location: ctx.districtName,
          regNo,
          fine: spec.fine,
          timeOfDay: ctx.timeOfDay,
          category: 'speed'
        });
        this.activeIncident = { id: entry.id, category: 'speed', resolved: false };
        return entry;
      }
    } else {
      this.speedOvershootTimer = Math.max(0, this.speedOvershootTimer - dt * 2);
    }

    // 2. Red-Light Signal Violation at Sultanpet Junction (40, -34)
    if (
      ctx.signalIsRed &&
      kmh > 16 &&
      Math.abs(ctx.pos.x - 40) < 9.5 &&
      Math.abs(ctx.pos.z + 34) < 7.5 &&
      this.cooldowns.signal <= 0
    ) {
      this.cooldowns.signal = 28;
      const entry = this.issueChallan({
        violation: `Red Signal Violation (${spec.label})`,
        location: 'Sultanpet Signal Jn',
        regNo,
        fine: 250,
        timeOfDay: ctx.timeOfDay,
        category: 'signal'
      });
      this.activeIncident = { id: entry.id, category: 'signal', resolved: false };
      return entry;
    }

    return null;
  }

  reportCrash(location, vehicle, timeOfDay, hitPolice = false) {
    if (hitPolice) {
      if (this.cooldowns.policeCrash > 0) return null;
      this.cooldowns.policeCrash = 12;
      return this.issueChallan({
        violation: 'Collision with Police Vehicle',
        location,
        regNo: vehicle?.specs?.regNo || 'KL-09-AP-1408',
        fine: 600,
        timeOfDay,
        category: 'police_crash'
      });
    }
    if (this.cooldowns.crash > 0) return null;
    this.cooldowns.crash = 18;
    return this.issueChallan({
      violation: 'Dangerous Driving / Accident',
      location,
      regNo: vehicle?.specs?.regNo || 'KL-09-AP-1408',
      fine: 200,
      timeOfDay,
      category: 'crash'
    });
  }

  resolveIncident() {
    if (this.activeIncident) {
      this.activeIncident.resolved = true;
      this.activeIncident = null;
    }
  }
}
