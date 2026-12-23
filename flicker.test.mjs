import { test } from 'node:test';
import assert from 'node:assert/strict';
import './canvas-stub.mjs';

// Two causes of flicker that a still picture never shows: painted layers that
// share one plane, and pictures at equal depth that swap places every frame.
globalThis.innerWidth = 390;
globalThis.innerHeight = 844;
const T = await import('./public/game/three.js');
const { group } = await import('./public/game/shape.js');
const { createCreature } = await import('./public/game/creature.js');
const { createPhoenix } = await import('./public/game/phoenix.js');
const { createRabbit } = await import('./public/game/rabbit.js');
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

const first = (student) => (world, math) => createCreature(world, student, { math, english: 0, reading: 0 });
for (const [name, create, stages] of [
  ['dragon', first('advanced'), [2, 5, 6, 7, 10]],
  ['cat', first('beginner'), [2, 5, 6, 7, 10]],
  ['phoenix', createPhoenix, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]],
  ['rabbit', createRabbit, [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]],
]) test('no two painted layers of the ' + name + ' share a plane, so her wings hold still', () => {
  for (const math of stages) {
    const world = group();
    create(world, math);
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
    const seen = new Map(),
      domes = [];
    camera.traverseVisible((m) => {
      if (!m.isMesh) return;
      if (m.renderOrder > -10) seen.set(m, m.material.opacity);
      else domes.push(m);
    });
    // The night comes in over the day, which stays solid until it is covered.
    const [day, night] = [-11, -10].map((order) => domes.find((m) => m.renderOrder === order));
    assert.ok(day ? day.material.opacity === 1 : night.material.opacity === 1, 'there is always a sky');
    if (i) assert.ok(Math.abs(night.material.opacity - i / 200) < 0.001, 'the night fades in evenly');
    const orders = [...seen.keys()].filter((m) => m.scale.x > 12.95).map((m) => m.renderOrder);
    assert.ok(orders.length > 0, 'a landscape is always in view');
    assert.equal(new Set(orders).size, orders.length, 'each landscape has its own place in the order');
    for (const m of new Set([...seen.keys(), ...(before?.keys() ?? [])]))
      if (before) assert.ok(Math.abs((seen.get(m) ?? 0) - (before.get(m) ?? 0)) < 0.03, 'no sudden change at ' + i / 200);
    before = seen;
  }
  sky.dispose();
});
