import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advance,
  arrival,
  deck,
  east,
  lane,
  onBridge,
  onIsland,
  origin,
  route,
  span,
  walkingSpeed,
  walkX,
  walkZ,
  west,
} from './public/game/route.js';

const oldArea = Math.PI * (9.36 - 0.321) * (5.03 - 0.213);
const area = Math.PI * walkX * walkZ;

test('each island has at least five times its original walkable ground at unchanged walking speed', () => {
  assert(area / oldArea >= 5);
  assert.equal(walkingSpeed, 3.987);
  assert(span / walkingSpeed > 4.5);
  for (const id of Object.keys(origin)) {
    for (let i = 0; i < 72; i++) {
      const a = (2 * Math.PI * i) / 72,
        c = origin[id];
      let p = { x: c, z: 0 };
      for (let j = 0; j < 230; j++) {
        p = advance(p, p.x + 0.17 * Math.cos(a), p.z + 0.17 * Math.sin(a), id, false);
        assert(onIsland(p.x, p.z, id));
        assert.equal(arrival(p.x, id), id);
      }
      assert(Math.abs(Math.hypot((p.x - c) / walkX, p.z / walkZ) - 1) < 1e-6);
    }
  }
});

for (const from of Object.keys(origin)) {
  const to = from === 'advanced' ? 'beginner' : 'advanced';
  const direction = from === 'advanced' ? 1 : -1;
  test(from + ' crosses without jumps at both seams, can stop, reverse and return', () => {
    for (const z of [-lane, 0, 0.72, lane]) {
      for (const dx of [0.009, 0.12, 0.338895]) {
        let p = { x: origin[from], z },
          area = from;
        for (const d of [direction, -direction]) {
          const target = d > 0 ? 'beginner' : 'advanced';
          let count = 0;
          while (area !== target) {
            const next = advance(p, p.x + d * dx, p.z, area, true);
            assert(Math.abs(next.x - p.x - d * dx) < 1e-7);
            assert.equal(next.z, z);
            assert(Math.abs(deck(next.x) - deck(p.x)) < 0.08);
            p = next;
            area = arrival(p.x, area);
            assert(onIsland(p.x, p.z, area) || onBridge(p));
            if (onBridge(p)) {
              assert.deepEqual(advance(p, p.x, p.z, area, true), p);
              assert.equal(advance(p, p.x, p.z + 5, area, true).z, lane);
              assert.equal(advance(p, p.x, p.z - 5, area, true).z, -lane);
            }
            assert(++count < 5100);
          }
          assert.equal(area, target);
        }
      }
    }
  });
  test(from + ' tap routes stay on the deck, ending at the selected point on either shore', () => {
    const start = { x: origin[from] - 6, z: 6 },
      end = { x: origin[to] + 5, z: -7 };
    const waypoints = route(start, end, from, true);
    assert.deepEqual(
      waypoints.map((p) => p.x),
      direction > 0 ? [west, east, end.x] : [east, west, end.x],
    );
    const halfway = { x: 30, z: -0.8 };
    assert.equal(route(start, halfway, from, true).length, 2);
    assert.deepEqual(route(start, halfway, from, true).at(-1), halfway);
    let pos = start,
      current = from;
    for (const goal of waypoints) {
      for (let i = 0; i < 900; i++) {
        const dist = Math.hypot(goal.x - pos.x, goal.z - pos.z);
        if (dist < 0.087) break;
        const k = Math.min(1, 0.22 / dist);
        pos = advance(pos, pos.x + (goal.x - pos.x) * k, pos.z + (goal.z - pos.z) * k, current, true);
        current = arrival(pos.x, current);
        assert(onIsland(pos.x, pos.z, current) || onBridge(pos));
      }
      assert(Math.hypot(goal.x - pos.x, goal.z - pos.z) < 0.087);
    }
    assert.equal(current, to);
    const closed = route(start, end, from, false);
    assert.equal(closed.length, 1);
    assert(onIsland(closed[0].x, closed[0].z, from));
  });
}
