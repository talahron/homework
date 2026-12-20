import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activities, choice } from './public/game/activities.js';
import { children, flowerColor, inventory } from './public/game/catalog.js';
import { dispose, group } from './public/game/shape.js';

function setup(egg = false, reduced = false) {
  const scene = group();
  const pet = { egg, root: group(), mouth: (out) => out.set(0.1, 1.2, -0.3) };
  return { scene, actions: activities(scene, pet, reduced) };
}

const timed = {
  rug: 'sit',
  bed: 'sleep',
  sofa: 'sit',
  chair: 'sit',
  table: 'drink',
  shelf: 'read',
  sprout: 'water',
  bloom: 'pick',
  rose: 'pick',
  violet: 'pick',
  tall: 'pick',
  border0: 'pick',
  firEast: 'water',
  pond: 'swim',
};

for (const child of Object.keys(children)) {
  test(child + ' only available objects can animate, and movement lets go of them', () => {
    const { scene, actions } = setup();
    for (let n = 0; n <= 10; n++) {
      for (const [id, kind] of Object.entries(timed)) {
        const indoors = ['sit', 'sleep', 'drink', 'read'].includes(kind);
        const progress = { math: 0, english: indoors ? n : 10, reading: indoors ? 10 : n };
        const ids = inventory(child, progress);
        const spot = { id, kind, x: 1, y: 0, z: -1, height: 0.8 };
        if (kind === 'pick') spot.color = flowerColor(id, child === 'beginner');
        const land = { ids, spots: [spot], x: 0 };
        const before = [...ids];
        actions.begin({ ...spot }, land, 0);
        assert.equal(actions.current(0), '', 'stale spot');
        actions.begin(spot, land, 0);
        assert.equal(actions.current(1), ids.has(id) ? kind : '', id + ' stage ' + n);
        const pose = actions.pose(1);
        actions.render(pose);
        if (ids.has(id)) {
          assert.equal(pose.weight, 1);
          if (kind === 'sit' || kind === 'sleep') assert.equal(pose.raise, spot.height);
          if (kind === 'swim') assert.equal(pose.swim, 1);
          scene.updateMatrixWorld(true);
          scene.traverseVisible((obj) => {
            assert(obj.matrixWorld.elements.every(Number.isFinite));
            if (['swim', 'water'].includes(kind) && obj.geometry?.type === 'SphereGeometry')
              assert(obj.scale.length() < 0.15, 'a drop must never cover the actor');
          });
        }
        actions.stop(1);
        assert.equal(actions.current(1), '');
        if (ids.has(id)) assert(Math.abs(actions.pose(1.14).weight - 0.5) < 0.001);
        assert.deepEqual(actions.pose(1.3), {});
        assert(!scene.children.some((child) => child.visible));
        assert.deepEqual([...ids], before);
      }
    }
    dispose(scene);
  });
}
test('a bouquet fades, leaves the plant intact and reuses its meshes', () => {
  const { scene, actions } = setup();
  const spot = { id: 'rose', kind: 'pick', color: flowerColor('rose', true), x: 8.48, z: 4.87, y: 0 };
  const land = { spots: [spot], ids: inventory('beginner', { reading: 3 }), x: 60 };
  const before = structuredClone(land);
  for (const t of [0, 10, 20]) {
    actions.begin(spot, land, t);
    actions.render(actions.pose(t + 1));
    assert.equal(scene.children.length, 1);
    assert(scene.children[0].visible);
    assert.equal(actions.current(t + 4.31), '');
    actions.pose(t + 4.61);
    assert(!scene.children[0].visible);
    assert.deepEqual(land, before);
  }
  dispose(scene);
});
test('egg uses straw and floats without a hatchling or early unlock', () => {
  const { scene, actions } = setup(true, true);
  for (const [id, kind, icon] of [
    ['table', 'drink', 'stir'],
    ['pond', 'swim', 'float'],
  ]) {
    const spot = { id, kind, x: 0, y: 0, z: 0 };
    const land = { spots: [spot], ids: inventory('advanced', { math: 1, reading: 7, english: 5 }), x: 0 };
    assert.equal(choice(spot, true), icon);
    assert.equal(choice(spot, false), kind);
    assert(land.ids.has('egg'));
    actions.begin(spot, land, 0);
    actions.render(actions.pose(1.5));
    assert.equal(actions.current(1.5), kind);
    assert.equal(actions.pose(1.5).drift, 0);
    actions.stop(2);
    actions.pose(2.3);
  }
  dispose(scene);
});
