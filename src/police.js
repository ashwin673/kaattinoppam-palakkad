// Kerala Police Traffic Enforcement, Violation Detection & e-Challan System
import { formatClock12h } from './cycle.js';

export class TrafficEnforcement {
  constructor() {
    this.challans = [];
    this.cooldowns = { speed: 0, signal: 0, crash: 0, wrongWay: 0 };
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

  issueChallan({ violation, location, regNo, fine, timeOfDay }) {
    const id = `KL09-ECH-${this.seq++}`;
    const entry = {
      id,
      violation,
      location,
      regNo: regNo || 'KL-09-AP-1408',
      fine,
      datetime: `Day • ${formatClock12h(timeOfDay)}`,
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
    if (!ctx.vehicle) return null;

    const kmh = Math.abs(ctx.vehicle.speed) * 3.2;
    const regNo = ctx.vehicle.specs.regNo || 'KL-09-AP-1408';

    // 1. Overspeeding detection (town speed limit 85 km/h near Sultanpet/Fort/KSRTC)
    const inTown = Math.hypot(ctx.pos.x - 40, ctx.pos.z) < 125;
    if (inTown && kmh > 92 && this.cooldowns.speed <= 0) {
      this.cooldowns.speed = 24;
      return this.issueChallan({
        violation: 'Overspeeding (92+ km/h in Town Zone)',
        location: ctx.districtName,
        regNo,
        fine: 300,
        timeOfDay: ctx.timeOfDay
      });
    }

    // 2. Red-Light Signal Violation at Sultanpet Junction (40, -34)
    if (ctx.signalIsRed && kmh > 18 && Math.abs(ctx.pos.x - 40) < 9 && Math.abs(ctx.pos.z + 34) < 7 && this.cooldowns.signal <= 0) {
      this.cooldowns.signal = 26;
      return this.issueChallan({
        violation: 'Red Signal Violation',
        location: 'Sultanpet Signal Jn',
        regNo,
        fine: 250,
        timeOfDay: ctx.timeOfDay
      });
    }

    return null;
  }

  reportCrash(location, vehicle, timeOfDay, hitPolice = false) {
    if (this.cooldowns.crash > 0 && !hitPolice) return null;
    this.cooldowns.crash = 16;
    return this.issueChallan({
      violation: hitPolice ? 'Reckless Collision (Police Vehicle)' : 'Dangerous Driving / Accident',
      location,
      regNo: vehicle?.specs?.regNo || 'KL-09-AP-1408',
      fine: hitPolice ? 600 : 200,
      timeOfDay
    });
  }
}
