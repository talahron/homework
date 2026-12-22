import { test } from 'node:test';
import assert from 'node:assert/strict';

// Two causes of flicker that a still picture never shows: painted layers that
// share one plane, and pictures at equal depth that swap places every frame.
const pen = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : pen),
  apply: () => pen,
  set: () => true,
});
const canvas = () => {
  const el = { width: 1, height: 1 };
  el.getContext = () => new Proxy({}, { get: (_, key) => (key === 'canvas' ? el : pen), set: () => true });
  return el;
};
globalThis.document = { createElement: canvas };
globalThis.Path2D = class {
  moveTo() {}
  quadraticCurveTo() {}
};
globalThis.innerWidth = 390;
globalThis.innerHeight = 844;
const T = await import('./public/game/three.js');
const { group } = await import('./public/game/shape.js');
const { createCreature } = await import('./public/game/creature.js');
const { buildSky } = await import('./public/game/island.js');

// Area of facing triangles that lie in the same plane under another colour.
function shared(mesh, gap) {
  const p = mesh.geometry.attributes.position.array,
    tone = mesh.geometry.attributes.tone.array,
    index = mesh.geometry.index.array,
    faces = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new T.Vector3(...p.slice(index[i + k] * 3, index[i + k] * 3 + 3)));
    const n = b.clone().sub(a).cross(c.clone().sub(a)),
      area = n.length() / 2;
    if (area > 0.002) faces.push({ a, b, c, n: n.normalize(), area, mid: a.clone().add(b).add(c).divideScalar(3), tone: tone.slice(index[i] * 4, index[i] * 4 + 3) });
  }
  let total = 0;
  for (const f of faces)
    for (const g of faces) {
      if (f === g || f.n.dot(g.n) < 0.9999 || Math.abs(f.mid.clone().sub(g.a).dot(g.n)) > gap) continue;
      if (Math.hypot(...[0, 1, 2].map((k) => f.tone[k] - g.tone[k])) < 8) continue;
      const inside = [[g.a, g.b], [g.b, g.c], [g.c, g.a]].every(([s, e]) => e.clone().sub(s).cross(f.mid.clone().sub(s)).dot(g.n) > 1e-6);
      if (inside) {
        total += f.area;
        break;
      }
    }
  return total;
}

for (const [name, student] of [['dragon', 'advanced'], ['cat', 'beginner']]) test('no two painted layers of the ' + name + ' share a plane, so her wings hold still', () => {
  for (const math of [2, 5, 6, 7, 10]) {
    const world = group();
    createCreature(world, student, { math, english: 0, reading: 0 });
    world.traverse((m) => {
      if (m.userData.baked) assert.ok(shared(m, 0.004) < 0.01, 'overlapping layers at stage ' + math);
    });
  }
});

test('the two skies crossfade in a fixed order, without a jump anywhere on the bridge', () => {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 13, -13, 0.1, 400);
  scene.add(camera);
  const sky = buildSky(scene, camera);
  let before;
  for (let i = 0; i <= 200; i++) {
    sky.resize(12.95, 28, 0.3, i / 200, 0.45);
    const seen = new Map();
    camera.traverseVisible((m) => {
      if (m.isMesh) seen.set(m, m.material.opacity);
    });
    const orders = [...seen.keys()].filter((m) => m.scale.x > 12.95).map((m) => m.renderOrder);
    assert.ok(orders.length > 0, 'a landscape is always in view');
    assert.equal(new Set(orders).size, orders.length, 'each landscape has its own place in the order');
    for (const m of new Set([...seen.keys(), ...(before?.keys() ?? [])]))
      if (before) assert.ok(Math.abs((seen.get(m) ?? 0) - (before.get(m) ?? 0)) < 0.03, 'no sudden change at ' + i / 200);
    before = seen;
  }
  sky.dispose();
});
