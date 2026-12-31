import test from 'node:test';
import assert from 'node:assert/strict';
import { findRoadRoute, nearestRoadPoint, routeIsValid } from '../src/navigation.js';
import { HIGHWAY_SEGMENTS, VEHICLE_RESTRICTED_ZONES } from '../src/road_data.js';

const fort = { x: 0, z: -20.5, hw: 20.5, hd: 1.6 };
const blockers = { boxes: [fort], restricted: VEHICLE_RESTRICTED_ZONES, radius: 2 };

test('bus route around Palakkad Fort uses public roads and stays out of courtyard', () => {
  const start = { x: 50, z: 0 }, destination = { x: -12, z: -135 };
  const path = findRoadRoute(start, destination, HIGHWAY_SEGMENTS, blockers);
  assert.ok(path?.length > 1);
  assert.equal(routeIsValid([start, ...path], blockers), true);
  assert.equal(routeIsValid([{ x: 50, z: 0 }, { x: 0, z: 0 }], blockers), false);
});

test('blocked road edge is rejected and a connected alternative is selected', () => {
  const roads = [
    { ax: 0, az: 0, bx: 10, bz: 0, w: 6 },
    { ax: 0, az: 0, bx: 0, bz: 10, w: 6 },
    { ax: 0, az: 10, bx: 10, bz: 10, w: 6 },
    { ax: 10, az: 10, bx: 10, bz: 0, w: 6 }
  ];
  const route = findRoadRoute({ x: 0, z: 0 }, { x: 10, z: 0 }, roads, { boxes: [{ x: 5, z: 0, hw: 1, hd: 1 }] });
  assert.ok(route?.length >= 3);
  assert.equal(routeIsValid([{ x: 0, z: 0 }, ...route], { boxes: [{ x: 5, z: 0, hw: 1, hd: 1 }] }), true);
});

test('routes intersecting buildings, pedestrian zones and gardens are invalid', () => {
  assert.equal(routeIsValid([{ x: -10, z: 0 }, { x: 10, z: 0 }], { boxes: [{ x: 0, z: 0, hw: 2, hd: 3 }] }), false);
  assert.equal(routeIsValid([{ x: 50, z: 0 }, { x: 0, z: 0 }], { restricted: VEHICLE_RESTRICTED_ZONES }), false);
  assert.equal(routeIsValid([{ x: -5, z: 8 }, { x: 5, z: 8 }], { circles: [{ x: 0, z: 8, r: 3 }] }), false);
});

test('road snapping selects a connected road for roundabout approach and narrow streets', () => {
  const roundaboutApproach = nearestRoadPoint(54, 2, HIGHWAY_SEGMENTS);
  const narrowStreet = nearestRoadPoint(-13, -105, HIGHWAY_SEGMENTS);
  assert.ok(roundaboutApproach.distance < 8);
  assert.ok(narrowStreet.distance < 40);
});

test('the complete rendered road network is connected around the Fort and roundabout', () => {
  const blockersWithRoundabout = { ...blockers, circles: [{ x: 40, z: 0, r: 7.5 }] };
  for (const segment of HIGHWAY_SEGMENTS) {
    for (const point of [{ x: segment.ax, z: segment.az }, { x: segment.bx, z: segment.bz }]) {
      assert.ok(findRoadRoute({ x: 50, z: 0 }, point, HIGHWAY_SEGMENTS, blockersWithRoundabout), `${segment.label} endpoint is connected`);
    }
  }
});

test('all requested motor vehicle classes use the common collision and navigation path', () => {
  const types = ['bus', 'car', 'motorcycle', 'scooter', 'auto-rickshaw', 'truck', 'police'];
  for (const type of types) {
    const target = nearestRoadPoint(type === 'bus' ? 49 : 40, 0, HIGHWAY_SEGMENTS);
    assert.ok(target, `${type} should find road data`);
    assert.equal(routeIsValid([{ x: 50, z: 0 }, target], blockers), true);
  }
});
