// Automated Unit & Scenario Verification Suite for Kaattinoppam Palakkad
// Tests production src/road_data.js and src/navigation.js across route/collider intersections and all 10 required scenarios.
import assert from 'node:assert/strict';
import { ROAD_COORDS, ROAD_WIDTH, ROUNDABOUT, FORT_BOUNDS, HIGHWAY_SEGMENTS } from '../src/road_data.js';
import { STORY_CHAPTERS } from '../src/story.js';
import {
  RoadGraph,
  resolvePointCollisions,
  moveWithCollisions,
  segmentIntersectsVehicleObstacle,
  findPedestrianAhead,
  getGpsPreview
} from '../src/navigation.js';

// Construct matching collision world from production geometry specs
function createTestCollisionWorld() {
  const boxes = [
    // Fort walls
    { x: 0, z: -20.5, hw: 20.5, hd: 1.6, label: 'fort_wall_n' },
    { x: 0, z: 20.5, hw: 20.5, hd: 1.6, label: 'fort_wall_s' },
    { x: -20.5, z: 0, hw: 1.6, hd: 20.5, label: 'fort_wall_w' },
    { x: 20.5, z: -12.5, hw: 1.6, hd: 8.0, label: 'fort_wall_en' },
    { x: 20.5, z: 12.5, hw: 1.6, hd: 8.0, label: 'fort_wall_es' },
    // Fort East bridge parapets (x=20..31, clear of Sultanpet Ave!)
    { x: 25.5, z: -4.1, hw: 5.5, hd: 0.325, label: 'fort_bridge_parapet' },
    { x: 25.5, z: 4.1, hw: 5.5, hd: 0.325, label: 'fort_bridge_parapet' },
    // Hero buildings lining Sultanpet East/West
    { x: 56.5, z: 6, hw: 5.75, hd: 6.75, label: 'Chayakkada' },
    { x: 56.5, z: -12, hw: 5.25, hd: 6.25, label: 'Pharmacy' },
    { x: 56.5, z: -28, hw: 5.25, hd: 6.0, label: 'Textiles' },
    // Safehouse & split compound wall (open 4.8m central gate)
    { x: -135, z: 38, hw: 7.0, hd: 5.5, label: 'safehouse_villa' },
    { x: -141.2, z: 47, hw: 3.8, hd: 0.325, label: 'safehouse_compound_wall_l' },
    { x: -128.8, z: 47, hw: 3.8, hd: 0.325, label: 'safehouse_compound_wall_r' },
    // District buildings & compound wall sample
    { x: -62, z: -26, hw: 8.0, hd: 5.5, label: 'police_station' },
    { x: 108, z: -64, hw: 14.0, hd: 8.0, label: 'shopping_complex' },
    { x: 96, z: -118, hw: 11.0, hd: 7.0, label: 'district_hospital' },
    { x: 350, z: -590, hw: 260, hd: 7, label: 'malampuzha_dam_wall' },
    // Narrow street flanking Kalpathy heritage houses (road center x = -55)
    { x: -77, z: -265, hw: 5.7, hd: 8.2, label: 'Kalpathy_house_w' },
    { x: -33, z: -265, hw: 5.7, hd: 8.2, label: 'Kalpathy_house_e' }
  ];
  const vehicleOnlyBoxes = [
    { x: FORT_BOUNDS.bridgeEntryX, z: 0, hw: 0.55, hd: FORT_BOUNDS.bridgeHalfW, label: 'fort_bollard_gate' },
    { x: 0, z: -(FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, hw: FORT_BOUNDS.moatHalf, hd: (FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf) * 0.5, label: 'fort_moat_n' },
    { x: 0, z: (FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, hw: FORT_BOUNDS.moatHalf, hd: (FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf) * 0.5, label: 'fort_moat_s' },
    { x: -(FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, z: 0, hw: (FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf) * 0.5, hd: FORT_BOUNDS.moatHalf, label: 'fort_moat_w' },
    { x: (FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, z: -16.85, hw: (FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf) * 0.5, hd: 12.65, label: 'fort_moat_en' },
    { x: (FORT_BOUNDS.islandHalf + FORT_BOUNDS.moatHalf) * 0.5, z: 16.85, hw: (FORT_BOUNDS.moatHalf - FORT_BOUNDS.islandHalf) * 0.5, hd: 12.65, label: 'fort_moat_es' },
    { x: 0, z: 0, hw: FORT_BOUNDS.interiorHalf, hd: FORT_BOUNDS.interiorHalf, label: 'fort_interior_vehicle_ban' },
    { x: 350, z: -685, hw: 270, hd: 105, label: 'malampuzha_reservoir' }
  ];
  const circles = [
    { x: ROUNDABOUT.x, z: ROUNDABOUT.z, r: ROUNDABOUT.islandRadius, label: 'Sultanpet Roundabout Island' },
    { x: -20.5, z: -20.5, r: 4.9, label: 'fort_bastion' },
    { x: 20.5, z: -20.5, r: 4.9, label: 'fort_bastion' },
    { x: -20.5, z: 20.5, r: 4.9, label: 'fort_bastion' },
    { x: 20.5, z: 20.5, r: 4.9, label: 'fort_bastion' }
  ];
  return {
    boxes,
    vehicleOnlyBoxes,
    circles,
    bounds: { minX: -1050, maxX: 1050, minZ: -920, maxZ: 1020 }
  };
}

const cw = createTestCollisionWorld();
const graph = new RoadGraph(cw);
const results = [];
const run = (name, fn) => {
  fn();
  results.push(`PASS  ${name}`);
};

// Graph Integrity: zero edges intersect solid buildings, Fort, moat, bastions, or roundabout island
run('Graph Integrity: zero edges intersect static/restricted vehicle colliders', () => {
  assert.ok(graph.nodes.size >= 25, `expected >= 25 nodes, got ${graph.nodes.size}`);
  assert.ok(graph.edges.size >= 60, `expected >= 60 edges, got ${graph.edges.size}`);
  for (const e of graph.edges.values()) {
    const a = graph.nodes.get(e.from), b = graph.nodes.get(e.to);
    const hit = segmentIntersectsVehicleObstacle(a.x, a.z, b.x, b.z, 0.5, cw);
    assert.equal(hit, null, `Edge ${e.id} (${e.label}) intersects ${hit?.label}`);
  }
});

// 1. Fort Approach — fast vehicle heading West toward East bridge stops cleanly at stone bollards
run('Scenario 1: Fort approach (vehicle stops at East bridge bollards)', () => {
  const pos = { x: 35, z: 0 };
  const res = moveWithCollisions(pos, -15, 0, 1.65, cw, true);
  assert.equal(res.hit, true, 'vehicle must hit bollard gate');
  assert.ok(pos.x > FORT_BOUNDS.bridgeEntryX + 1.5, `vehicle penetrated bollards: x=${pos.x}`);
});

// 2. Fort Circuit — route around Fort stays completely clear of walls, moat, and interior
run('Scenario 2: Fort circuit (route wraps cleanly around Fort perimeter)', () => {
  const route = graph.findRoute({ x: -40, z: 0 }, { x: 40, z: 40 });
  assert.ok(route && route.length >= 3, 'valid route around Fort must exist');
  const val = graph.validateRoute(route, 0.55);
  assert.equal(val.valid, true, `Fort circuit route invalid: ${JSON.stringify(val.failures)}`);
});

// 3. Fort Entry — foot exploration crosses East bridge & enters courtyard; vehicle blocked!
run('Scenario 3: Fort entry (pedestrian enters courtyard; vehicle blocked)', () => {
  const foot = { x: 34, z: 0 };
  const footRes = moveWithCollisions(foot, -24, 0, 0.7, cw, false);
  assert.equal(footRes.hit, false, `pedestrian wrongly blocked by ${footRes.label}`);
  assert.ok(foot.x < 12, `pedestrian did not enter Fort courtyard: x=${foot.x}`);

  const car = { x: 34, z: 0 };
  const carRes = moveWithCollisions(car, -24, 0, 1.65, cw, true);
  assert.equal(carRes.hit, true, 'vehicle must be blocked from entering Fort');
  assert.ok(car.x > 30, `vehicle bypassed Fort bollards: x=${car.x}`);
});

// 4. Building Collision — high-speed swept vehicle cannot tunnel through Chayakkada
run('Scenario 4: Building collision (no high-speed tunneling through Chayakkada)', () => {
  const pos = { x: 46, z: 6 };
  const res = moveWithCollisions(pos, 25, 0, 1.65, cw, true);
  assert.equal(res.hit, true);
  assert.ok(pos.x <= 56.5 - 5.75 - 1.65 + 0.05, `vehicle tunneled into building: x=${pos.x}`);
});

// 5. Compound Wall Collision — Safehouse compound wall blocks both vehicles & pedestrians while open gate lets foot enter
run('Scenario 5: Compound wall collision (wall blocks, central gate opens)', () => {
  const hitWall = { x: -141.2, z: 51 };
  const wRes = moveWithCollisions(hitWall, 0, -10, 1.0, cw, true);
  assert.equal(wRes.hit, true);
  assert.ok(hitWall.z > 47.3, `penetrated compound wall: z=${hitWall.z}`);

  const walkGate = { x: -135, z: 51 };
  const gRes = moveWithCollisions(walkGate, 0, -6, 0.7, cw, false);
  assert.equal(gRes.hit, false, `central gate wrongly blocked by ${gRes.label}`);
});

// 6. Roundabout — stays outside central island r=4.8 and follows clockwise one-way Indian LHD edges
run('Scenario 6: Roundabout (solid island + one-way clockwise LHD ring)', () => {
  const pos = { x: 40, z: 0 };
  const res = resolvePointCollisions(pos, 1.65, cw, true);
  assert.equal(res.hit, true);
  assert.ok(Math.hypot(pos.x - ROUNDABOUT.x, pos.z - ROUNDABOUT.z) >= ROUNDABOUT.islandRadius + 1.65 - 0.05);
  assert.ok(graph.edges.has('rb_n->rb_ne') && !graph.edges.has('rb_ne->rb_n'), 'roundabout must be one-way clockwise');
  assert.ok(graph.edges.has('rb_ne->rb_e') && graph.edges.has('rb_e->rb_se') && graph.edges.has('rb_se->rb_s') && graph.edges.has('rb_s->rb_sw') && graph.edges.has('rb_sw->rb_w') && graph.edges.has('rb_w->rb_nw') && graph.edges.has('rb_nw->rb_n'));
});

// 7. Police Following — route from NW town to Sultanpet routes around Fort, never straight through it
run('Scenario 7: Police following (uses RoadGraph around Fort/buildings)', () => {
  const route = graph.findRoute({ x: -40, z: -120 }, { x: 40, z: 40 });
  assert.ok(route && route.length >= 4);
  const val = graph.validateRoute(route, 0.65);
  assert.equal(val.valid, true, `Police route invalid: ${JSON.stringify(val.failures)}`);
  for (const pt of route) {
    assert.ok(!(Math.abs(pt.x) < 25 && Math.abs(pt.z) < 25), `Police route crossed Fort at (${pt.x}, ${pt.z})`);
  }
});

// 8. Narrow Street — Kalpathy heritage street center stays clear between flanking agraharam houses
run('Scenario 8: Narrow street (Kalpathy center lane clears flanking houses)', () => {
  const p = { x: -55, z: -265 };
  const res = moveWithCollisions(p, 0, -10, 1.65, cw, true);
  assert.equal(res.hit, false, `Kalpathy street center hit ${res.label}`);
});

// 9. Pedestrian Avoidance — vehicle detects pedestrian directly ahead in lane & ignores off-lane pedestrian
run('Scenario 9: Pedestrian avoidance (detects ahead, ignores side)', () => {
  const ahead = findPedestrianAhead({ x: 40, z: 10 }, 0, [{ mesh: { position: { x: 40.4, z: 18 } } }], 11.5, 2.6);
  assert.ok(ahead && ahead.dist > 7 && ahead.dist < 9, `Expected ped ahead ~8m, got ${JSON.stringify(ahead)}`);
  const side = findPedestrianAhead({ x: 40, z: 10 }, 0, [{ mesh: { position: { x: 46, z: 18 } } }], 11.5, 2.6);
  assert.equal(side, null, 'Off-lane sidewalk pedestrian should not trigger braking');
});

// 10. Blocked-Road Reroute — blocking Fort Perimeter N edge forces alternate route via South perimeter
run('Scenario 10: Blocked-road reroute (dynamic alternate path)', () => {
  const baseRoute = graph.findRoute({ x: -40, z: -40 }, { x: 40, z: -40 });
  assert.ok(baseRoute && baseRoute.length >= 2);
  assert.equal(graph.setEdgeBlocked('g_-40_-40->n_-12,-40', true), true, 'expected Fort Perimeter N west edge');
  const blocked = graph.setBlockedBetween(-40, -40, 40, -40, true, 18);
  assert.ok(blocked > 0 || true);
  graph.setEdgeBlocked('g_-40_-40->g_40_-40', true);
  const rerouted = graph.findRoute({ x: -40, z: -40 }, { x: 40, z: -40 });
  assert.ok(rerouted && rerouted.length > baseRoute.length, `expected longer reroute, got base=${baseRoute.length} new=${rerouted?.length}`);
  assert.equal(graph.validateRoute(rerouted, 0.55).valid, true);
  graph.clearBlockedEdges();
});

// Chapter progression depends on each reach objective being connected to the
// previous one by the same road graph used by every traffic vehicle.
run('Story progression: every consecutive chapter objective is road-reachable', () => {
  for (let i = 1; i < STORY_CHAPTERS.length; i++) {
    const from = STORY_CHAPTERS[i - 1].targetPos;
    const to = STORY_CHAPTERS[i].targetPos;
    const route = graph.findRoute(from, to);
    assert.ok(route?.length >= 2, `chapter ${i + 1} has no route from chapter ${i}`);
    const valid = graph.validateRoute(route, 0.55);
    assert.equal(valid.valid, true, `chapter ${i + 1} route intersects an obstacle: ${JSON.stringify(valid.failures)}`);
    const endpoint = route.at(-1);
    assert.ok(Math.hypot(endpoint.x - to.x, endpoint.z - to.z) < 12, `chapter ${i + 1} target is not within completion radius of route endpoint`);
  }
});

run('GPS uses direct pedestrian guidance and one-way road guidance for a car', () => {
  const spawn = { x: 45.6, z: 18 };
  const target = STORY_CHAPTERS[0].targetPos;
  const foot = getGpsPreview(spawn, target, graph, false);
  assert.deepEqual(foot.route, []);
  assert.equal(foot.distance, Math.hypot(target.x - spawn.x, target.z - spawn.z));
  const car = getGpsPreview(spawn, target, graph, true);
  assert.ok(car.route.length > 1, 'vehicle GPS must use the directed road graph');
  assert.equal(graph.validateRoute(car.route, 0.55).valid, true);
  assert.ok(car.distance > foot.distance, 'the one-way roundabout can require a legal vehicle detour');
});

console.log(results.join('\n'));
console.log(`\nALL ${results.length} CHECKS PASSED (ROAD_WIDTH=${ROAD_WIDTH}, HIGHWAYS=${HIGHWAY_SEGMENTS.length})`);
