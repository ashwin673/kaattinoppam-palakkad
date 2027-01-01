// Shared Road-Constrained Collision & Graph Pathfinding System for ALL traffic & police vehicles!
// Zero DOM / WebGL dependencies so automated Node tests run against this exact production module.
import { ROAD_COORDS, ROUNDABOUT, HIGHWAY_SEGMENTS } from './road_data.js';

export function resolvePointCollisions(pos, radius, collisionWorld, isVehicle = true) {
  let hit = false;
  let hitLabel = null;
  const boxes = [
    ...(collisionWorld.boxes || []),
    ...(isVehicle ? (collisionWorld.vehicleOnlyBoxes || []) : [])
  ];
  for (const c of boxes) {
    const cx = Math.max(c.x - c.hw, Math.min(pos.x, c.x + c.hw));
    const cz = Math.max(c.z - c.hd, Math.min(pos.z, c.z + c.hd));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq < 0.0001) {
        const ox = c.hw + radius - Math.abs(pos.x - c.x);
        const oz = c.hd + radius - Math.abs(pos.z - c.z);
        if (ox < oz) pos.x = c.x + (pos.x >= c.x ? c.hw + radius : -(c.hw + radius));
        else pos.z = c.z + (pos.z >= c.z ? c.hd + radius : -(c.hd + radius));
      } else {
        const dist = Math.sqrt(distSq);
        pos.x += (dx / dist) * (radius - dist);
        pos.z += (dz / dist) * (radius - dist);
      }
      hit = true;
      hitLabel = c.label || c.kind || 'solid';
    }
  }
  const circles = collisionWorld.circles || [];
  for (const cc of circles) {
    const dx = pos.x - cc.x;
    const dz = pos.z - cc.z;
    const minDist = cc.r + radius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist) {
      if (distSq < 0.0001) {
        pos.x = cc.x + minDist;
        pos.z = cc.z;
      } else {
        const dist = Math.sqrt(distSq);
        pos.x = cc.x + (dx / dist) * minDist;
        pos.z = cc.z + (dz / dist) * minDist;
      }
      hit = true;
      hitLabel = cc.label || 'circle';
    }
  }
  if (collisionWorld.bounds) {
    const b = collisionWorld.bounds;
    pos.x = Math.max(b.minX + 10, Math.min(b.maxX - 10, pos.x));
    pos.z = Math.max(b.minZ + 10, Math.min(b.maxZ - 10, pos.z));
  }
  return { hit, label: hitLabel };
}

// Swept / sub-stepped movement so fast vehicles can NEVER tunnel through thin walls, bollards or parapets!
export function moveWithCollisions(pos, dx, dz, radius, collisionWorld, isVehicle = true) {
  const totalDist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(totalDist / 0.75));
  let anyHit = false;
  let lastLabel = null;
  for (let i = 0; i < steps; i++) {
    pos.x += dx / steps;
    pos.z += dz / steps;
    const res = resolvePointCollisions(pos, radius, collisionWorld, isVehicle);
    if (res.hit) {
      anyHit = true;
      lastLabel = res.label;
    }
  }
  return { hit: anyHit, label: lastLabel };
}

export function pointHitsVehicleCollider(x, z, radius, collisionWorld) {
  const boxes = [...(collisionWorld.boxes || []), ...(collisionWorld.vehicleOnlyBoxes || [])];
  for (const c of boxes) {
    const cx = Math.max(c.x - c.hw, Math.min(x, c.x + c.hw));
    const cz = Math.max(c.z - c.hd, Math.min(z, c.z + c.hd));
    const dx = x - cx, dz = z - cz;
    if (dx * dx + dz * dz < radius * radius) return c;
  }
  for (const cc of (collisionWorld.circles || [])) {
    const dx = x - cc.x, dz = z - cc.z;
    const m = cc.r + radius;
    if (dx * dx + dz * dz < m * m) return cc;
  }
  return null;
}

export function segmentIntersectsVehicleObstacle(ax, az, bx, bz, radius, collisionWorld) {
  const len = Math.hypot(bx - ax, bz - az);
  const samples = Math.max(2, Math.ceil(len / 2.2));
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    const hit = pointHitsVehicleCollider(x, z, radius, collisionWorld);
    if (hit) return hit;
  }
  return null;
}

export class RoadGraph {
  constructor(collisionWorld = null) {
    this.nodes = new Map();
    this.edges = new Map(); // id -> { id, from, to, len, highway, blocked, label }
    this.adj = new Map();   // nodeId -> [edgeId]
    this.collisionWorld = collisionWorld;
    this.build();
  }

  _nodeKey(x, z) {
    return `${Math.round(x * 10) / 10},${Math.round(z * 10) / 10}`;
  }

  addNode(id, x, z) {
    if (!this.nodes.has(id)) {
      this.nodes.set(id, { id, x, z });
      this.adj.set(id, []);
    }
    return id;
  }

  ensureNodeNear(x, z, tol = 2.5) {
    for (const n of this.nodes.values()) {
      if (Math.hypot(n.x - x, n.z - z) <= tol) return n.id;
    }
    const id = `n_${this._nodeKey(x, z)}`;
    return this.addNode(id, x, z);
  }

  addEdge(aId, bId, opts = {}) {
    if (aId === bId) return null;
    const a = this.nodes.get(aId), b = this.nodes.get(bId);
    if (!a || !b) return null;
    // Reject any edge passing through static buildings, Fort walls/moat, or roundabout island!
    if (this.collisionWorld && !opts.skipValidate) {
      const hit = segmentIntersectsVehicleObstacle(a.x, a.z, b.x, b.z, opts.clearance ?? 0.65, this.collisionWorld);
      if (hit) return null;
    }
    const id = `${aId}->${bId}`;
    if (this.edges.has(id)) return id;
    const edge = {
      id,
      from: aId,
      to: bId,
      len: Math.hypot(b.x - a.x, b.z - a.z),
      highway: !!opts.highway,
      narrow: !!opts.narrow,
      oneWay: !!opts.oneWay,
      label: opts.label || id,
      blocked: false
    };
    this.edges.set(id, edge);
    this.adj.get(aId).push(id);
    if (!opts.oneWay) {
      const rid = `${bId}->${aId}`;
      const rEdge = { ...edge, id: rid, from: bId, to: aId };
      this.edges.set(rid, rEdge);
      this.adj.get(bId).push(rid);
    }
    return id;
  }

  build() {
    // 1. Sultanpet Roundabout 8-node one-way clockwise ring (Indian left-hand drive!)
    // Midpoint clearance = 7.8 * cos(22.5°) - 4.4 = 2.81m — wide enough for KSRTC buses!
    const { x: rx, z: rz, laneRadius: lr } = ROUNDABOUT;
    const d45 = lr * Math.SQRT1_2;
    const rbN  = this.addNode('rb_n',  rx,       rz - lr);
    const rbNE = this.addNode('rb_ne', rx + d45, rz - d45);
    const rbE  = this.addNode('rb_e',  rx + lr,  rz);
    const rbSE = this.addNode('rb_se', rx + d45, rz + d45);
    const rbS  = this.addNode('rb_s',  rx,       rz + lr);
    const rbSW = this.addNode('rb_sw', rx - d45, rz + d45);
    const rbW  = this.addNode('rb_w',  rx - lr,  rz);
    const rbNW = this.addNode('rb_nw', rx - d45, rz - d45);
    const ring = [
      [rbN, rbNE, 'Roundabout N-NE'],
      [rbNE, rbE, 'Roundabout NE-E'],
      [rbE, rbSE, 'Roundabout E-SE'],
      [rbSE, rbS, 'Roundabout SE-S'],
      [rbS, rbSW, 'Roundabout S-SW'],
      [rbSW, rbW, 'Roundabout SW-W'],
      [rbW, rbNW, 'Roundabout W-NW'],
      [rbNW, rbN, 'Roundabout NW-N']
    ];
    ring.forEach(([a, b, label]) => {
      this.addEdge(a, b, { oneWay: true, label, clearance: 0.65 });
    });

    // 2. Town grid nodes (ROAD_COORDS = -120, -40, 40, 120) — naturally excludes Fort (0,0)!
    const gridId = (gx, gz) => `g_${gx}_${gz}`;
    ROAD_COORDS.forEach((gx) => {
      ROAD_COORDS.forEach((gz) => {
        if (gx === 40 && gz === 0) return; // Handled by roundabout ring!
        this.addNode(gridId(gx, gz), gx, gz);
      });
    });

    // Connect horizontal and vertical grid segments (rejecting anything hitting Fort!)
    ROAD_COORDS.forEach((rc) => {
      for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
        const a = ROAD_COORDS[i], b = ROAD_COORDS[i + 1];
        // Vertical road along x = rc
        if (rc === 40 && a === -40 && b === 40) {
          this.addEdge(gridId(40, -40), rbN, { label: 'Sultanpet Ave N' });
          this.addEdge(rbS, gridId(40, 40), { label: 'Sultanpet Ave S' });
        } else {
          this.addEdge(gridId(rc, a), gridId(rc, b), { label: `Road X=${rc}` });
        }
        // Horizontal road along z = rc
        this.addEdge(gridId(a, rc), gridId(b, rc), { label: `Road Z=${rc}` });
      }
    });

    // Connect town-core arterial ring to the inner grid cleanly
    const connectRing = [
      ['g_-120_-120', -120, -150],
      ['g_-40_-120', -40, -150],
      ['g_40_-120', 40, -150],
      ['g_120_-120', 120, -150],
      ['g_-120_120', -120, 145],
      ['g_-40_120', -40, 145],
      ['g_40_120', 40, 145],
      ['g_120_120', 120, 145],
      ['g_-120_-120', -140, -120],
      ['g_-120_-40', -140, -40],
      ['g_-120_40', -140, 40],
      ['g_120_-40', 150, -40],
      ['g_120_40', 150, 40],
      ['g_40_-40', 40, -40]
    ];
    connectRing.forEach(([gid, tx, tz]) => {
      const tid = this.ensureNodeNear(tx, tz, 4.0);
      this.addEdge(gid, tid, { label: 'Town Connector' });
    });

    // Explicitly add key Fort Perimeter Circuit nodes on the surrounding roads (-40..40, -40..40)
    this.addEdge('g_-40_-40', 'g_40_-40', { label: 'Fort Perimeter N' });
    this.addEdge('g_-40_40', 'g_40_40', { label: 'Fort Perimeter S' });
    this.addEdge('g_-40_-40', 'g_-40_40', { label: 'Fort Perimeter W' });
    this.addEdge('g_40_-40', rbN, { label: 'Fort Perimeter E-N' });
    this.addEdge(rbS, 'g_40_40', { label: 'Fort Perimeter E-S' });

    // Also link West-side roundabout tangent ONLY away from Fort (rb_w connects N/S via ring!)
    // And connect highway network directly
    HIGHWAY_SEGMENTS.forEach((seg) => {
      const aId = this.ensureNodeNear(seg.ax, seg.az, 5.5);
      const bId = this.ensureNodeNear(seg.bx, seg.bz, 5.5);
      this.addEdge(aId, bId, {
        highway: !!seg.highway,
        narrow: seg.w <= 16.5,
        label: seg.label,
        clearance: 0.55
      });
    });

    // Add town-side connectors matching existing rendered streets
    const vicJn = this.ensureNodeNear(-12, -40, 4.0);
    this.addEdge('g_-40_-40', vicJn, { label: 'Victoria Link W' });
    this.addEdge(vicJn, 'g_40_-40', { label: 'Victoria Link E' });
    const colStart = this.ensureNodeNear(-40, 0, 4.0);
    this.addEdge('g_-40_-40', colStart, { label: 'Fort West Rd N' });
    this.addEdge(colStart, 'g_-40_40', { label: 'Fort West Rd S' });
    // KSRTC Stand entrance node
    const ksrtcNode = this.ensureNodeNear(125, 145, 5.0);
    this.addEdge('g_120_120', ksrtcNode, { label: 'KSRTC Entry' });
  }

  setBlockedBetween(ax, az, bx, bz, blocked = true, radius = 12) {
    let count = 0;
    for (const edge of this.edges.values()) {
      const a = this.nodes.get(edge.from), b = this.nodes.get(edge.to);
      const d1 = Math.hypot(a.x - ax, a.z - az) + Math.hypot(b.x - bx, b.z - bz);
      const d2 = Math.hypot(a.x - bx, a.z - bz) + Math.hypot(b.x - ax, b.z - az);
      if (Math.min(d1, d2) < radius * 2) {
        edge.blocked = blocked;
        count++;
      }
    }
    return count;
  }

  setEdgeBlocked(edgeId, blocked = true) {
    const e = this.edges.get(edgeId);
    if (!e) return false;
    e.blocked = blocked;
    const rev = this.edges.get(`${e.to}->${e.from}`);
    if (rev) rev.blocked = blocked;
    return true;
  }

  clearBlockedEdges() {
    for (const e of this.edges.values()) e.blocked = false;
  }

  findNearestNode(pos) {
    let best = null, bestD = Infinity;
    for (const n of this.nodes.values()) {
      if ((this.adj.get(n.id) || []).length === 0) continue;
      const d = Math.hypot(n.x - pos.x, n.z - pos.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  // Return the unblocked directed road edge closest to pos (prevents diagonal shortcuts on spawn!)
  findClosestEdge(pos, maxDist = 24) {
    let bestEdge = null, bestD = maxDist;
    for (const e of this.edges.values()) {
      if (e.blocked) continue;
      const a = this.nodes.get(e.from), b = this.nodes.get(e.to);
      if (!a || !b) continue;
      const vx = b.x - a.x, vz = b.z - a.z;
      const lenSq = vx * vx + vz * vz;
      const t = lenSq > 0 ? Math.max(0, Math.min(1, ((pos.x - a.x) * vx + (pos.z - a.z) * vz) / lenSq)) : 0;
      const d = Math.hypot(pos.x - (a.x + vx * t), pos.z - (a.z + vz * t));
      if (d < bestD) { bestD = d; bestEdge = e; }
    }
    return bestEdge;
  }

  // A* shortest path along drivable, unblocked, collision-free road edges!
  findRoute(startPos, goalPos) {
    const start = this.findNearestNode(startPos);
    const goal = this.findNearestNode(goalPos);
    if (!start || !goal) return null;
    if (start.id === goal.id) return [{ id: start.id, x: start.x, z: start.z }];

    const open = new Set([start.id]);
    const cameFrom = new Map();
    const gScore = new Map([[start.id, 0]]);
    const fScore = new Map([[start.id, Math.hypot(goal.x - start.x, goal.z - start.z)]]);

    while (open.size > 0) {
      let cur = null, bestF = Infinity;
      for (const id of open) {
        const f = fScore.get(id) ?? Infinity;
        if (f < bestF) { bestF = f; cur = id; }
      }
      if (!cur) break;
      if (cur === goal.id) {
        const path = [];
        let k = cur;
        while (k) {
          const n = this.nodes.get(k);
          path.unshift({ id: n.id, x: n.x, z: n.z });
          k = cameFrom.get(k);
        }
        return path;
      }
      open.delete(cur);
      const outEdges = this.adj.get(cur) || [];
      for (const eid of outEdges) {
        const e = this.edges.get(eid);
        if (!e || e.blocked) continue;
        const tentative = (gScore.get(cur) ?? Infinity) + e.len;
        if (tentative < (gScore.get(e.to) ?? Infinity)) {
          cameFrom.set(e.to, cur);
          gScore.set(e.to, tentative);
          const toN = this.nodes.get(e.to);
          fScore.set(e.to, tentative + Math.hypot(goal.x - toN.x, goal.z - toN.z));
          open.add(e.to);
        }
      }
    }
    return null;
  }

  validateRoute(path, clearance = 0.65) {
    if (!path || path.length === 0) return { valid: false, failures: ['empty_route'] };
    if (!this.collisionWorld) return { valid: true, failures: [] };
    const failures = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const hit = segmentIntersectsVehicleObstacle(a.x, a.z, b.x, b.z, clearance, this.collisionWorld);
      if (hit) failures.push({ seg: i, hit: hit.label || hit.kind || 'obstacle', a, b });
    }
    return { valid: failures.length === 0, failures };
  }

  // Pick a random valid outgoing road neighbor (for organic ambient traffic circulation!)
  pickNextNode(currentNodeId, prevNodeId = null) {
    const outs = (this.adj.get(currentNodeId) || [])
      .map((eid) => this.edges.get(eid))
      .filter((e) => e && !e.blocked);
    if (outs.length === 0) return null;
    const nonBacktrack = prevNodeId ? outs.filter((e) => e.to !== prevNodeId) : outs;
    const pool = nonBacktrack.length > 0 ? nonBacktrack : outs;
    // Prefer straight-ish flow by slight heuristic? Uniform random keeps whole city lively
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return this.nodes.get(pick.to);
  }
}

// Players on foot can use the direct pedestrian route. Vehicles must follow
// the one-way, collision-validated road graph and get its real route distance.
export function getGpsPreview(startPos, goalPos, roadGraph, isVehicle = false) {
  if (!goalPos) return { route: [], distance: 0 };
  if (!isVehicle) {
    return { route: [], distance: Math.hypot(goalPos.x - startPos.x, goalPos.z - startPos.z) };
  }
  const route = roadGraph.findRoute(startPos, goalPos) || [];
  if (!route.length) return { route: [], distance: Math.hypot(goalPos.x - startPos.x, goalPos.z - startPos.z) };
  const distance = Math.hypot(route[0].x - startPos.x, route[0].z - startPos.z)
    + route.slice(1).reduce((sum, point, idx) => sum + Math.hypot(point.x - route[idx].x, point.z - route[idx].z), 0)
    + Math.hypot(goalPos.x - route.at(-1).x, goalPos.z - route.at(-1).z);
  return { route, distance };
}

// Check if any pedestrian lies in front of a moving vehicle within stopping cone
export function findPedestrianAhead(vehPos, heading, npcs, maxDist = 11.5, halfWidth = 2.6) {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const rx = Math.cos(heading), rz = -Math.sin(heading);
  let closest = null, bestFwd = maxDist;
  for (const n of npcs) {
    const dx = n.mesh.position.x - vehPos.x;
    const dz = n.mesh.position.z - vehPos.z;
    const fwd = dx * fx + dz * fz;
    if (fwd <= 0.8 || fwd >= bestFwd) continue;
    const lat = Math.abs(dx * rx + dz * rz);
    if (lat <= halfWidth) {
      bestFwd = fwd;
      closest = n;
    }
  }
  return closest ? { npc: closest, dist: bestFwd } : null;
}
