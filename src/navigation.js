// Shared road graph and route checks for every motor vehicle.
const NODE_EPSILON = 2.5;

export function nearestRoadPoint(x, z, segments) {
  let best = null;
  for (const seg of segments) {
    const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
    const t = Math.max(0, Math.min(1, ((x - seg.ax) * dx + (z - seg.az) * dz) / (dx * dx + dz * dz || 1)));
    const px = seg.ax + dx * t, pz = seg.az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (!best || d < best.distance) best = { x: px, z: pz, distance: d, segment: seg, t };
  }
  return best;
}

function segmentHitsBox(a, b, box, padding = 0) {
  const minX = box.x - box.hw - padding, maxX = box.x + box.hw + padding;
  const minZ = box.z - box.hd - padding, maxZ = box.z + box.hd + padding;
  let lo = 0, hi = 1;
  for (const [p, q] of [[-(b.x - a.x), a.x - minX], [b.x - a.x, maxX - a.x], [-(b.z - a.z), a.z - minZ], [b.z - a.z, maxZ - a.z]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) lo = Math.max(lo, t); else hi = Math.min(hi, t);
    if (lo > hi) return false;
  }
  return true;
}

export function routeIsValid(points, { boxes = [], circles = [], restricted = [], radius = 2 } = {}) {
  if (!points?.length) return false;
  const blocked = (x, z) => restricted.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[i + 1] || a;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3));
    for (let s = 0; s <= n; s++) { const t = s / n; if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; }
    if (boxes.some((box) => segmentHitsBox(a, b, box, radius))) return false;
    if (circles.some((c) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z) < c.r + radius;
    })) return false;
  }
  return true;
}

export function findRoadRoute(start, goal, segments, blockers = {}) {
  const nodes = [];
  const nodeFor = (x, z) => {
    let n = nodes.find((q) => Math.hypot(q.x - x, q.z - z) <= NODE_EPSILON);
    if (!n) { n = { id: nodes.length, x, z, links: [] }; nodes.push(n); }
    return n;
  };
  for (const s of segments) {
    const a = nodeFor(s.ax, s.az), b = nodeFor(s.bx, s.bz);
    if (a === b) continue;
    const cost = Math.hypot(b.x - a.x, b.z - a.z);
    if (routeIsValid([a, b], blockers)) {
      a.links.push({ node: b, cost }); b.links.push({ node: a, cost });
    }
  }
  if (!nodes.length) return null;
  const a = nodes.reduce((best, n) => Math.hypot(n.x - start.x, n.z - start.z) < Math.hypot(best.x - start.x, best.z - start.z) ? n : best, nodes[0]);
  const b = nodes.reduce((best, n) => Math.hypot(n.x - goal.x, n.z - goal.z) < Math.hypot(best.x - goal.x, best.z - goal.z) ? n : best, nodes[0]);
  const dist = new Map([[a.id, 0]]), prev = new Map(), open = new Set([a.id]);
  while (open.size) {
    let cur = null;
    for (const id of open) if (cur === null || dist.get(id) < dist.get(cur)) cur = id;
    if (cur === b.id) break;
    open.delete(cur);
    for (const edge of nodes[cur].links) {
      const nd = dist.get(cur) + edge.cost;
      if (nd < (dist.get(edge.node.id) ?? Infinity)) { dist.set(edge.node.id, nd); prev.set(edge.node.id, cur); open.add(edge.node.id); }
    }
  }
  if (!dist.has(b.id)) return null;
  const path = []; let cursor = b.id;
  while (cursor !== undefined) { path.push(nodes[cursor]); cursor = prev.get(cursor); }
  path.reverse();
  return path;
}
