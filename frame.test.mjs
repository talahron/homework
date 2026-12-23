// What one picture of the game costs, and that nothing gets lost by saving on
// it: many moving parts in one draw call (rig.js), the land in strips, places
// worked out only after a move, and nothing but short shaders of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { activities } from './public/game/activities.js';
import { batch, box, clock, flat, group, halo, joints, leaf, oval, release, shades, veil } from './public/game/shape.js';
import { wake } from './public/game/effects.js';
import { primer } from './public/game/primer.js';
import { backstage, rig, stretch } from './public/game/rig.js';
import { routines } from './public/game/routines.js';
import { buildIsland, buildSky } from './public/game/island.js';
import { buildBridge } from './public/game/bridge.js';
import { createCreature } from './public/game/creature.js';
import { createSecond } from './public/game/companions.js';
import { giftsLayer } from './public/game/gifts.js';
import { giftId, sources } from './public/game/gift-rules.js';
import { origin } from './public/game/route.js';

const girls = ['advanced', 'beginner'],
  all = (n) => ({ math: n, english: n, reading: n });
// A camera like the one of the game, `w` wide, looking at one place.
function camera(x, w, h = w * 0.6) {
  const c = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 400);
  c.position.set(x, 45, 80);
  c.lookAt(x, 2, 0);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  return c;
}
const everything = camera(30, 400);
// Every corner as it reaches the screen, whether drawn alone or by a rig.
function corners(mesh, view, out = []) {
  mesh.onBeforeRender({}, null, view);
  const { position, facing, part } = mesh.geometry.attributes,
    { index, drawRange } = mesh.geometry,
    pose = mesh.material.uniforms.pose?.value,
    number = facing ? (i) => facing.array[i * 4 + 3] : (i) => part.array[i],
    v = new T.Vector3();
  for (let k = drawRange.start; k < Math.min(index.count, drawRange.start + drawRange.count); k++) {
    const i = index.array[k];
    v.fromBufferAttribute(position, i);
    if (pose) {
      const at = number(i) * 12,
        { x, y, z } = v;
      v.set(...[0, 4, 8].map((r) => pose[at + r] * x + pose[at + r + 1] * y + pose[at + r + 2] * z + pose[at + r + 3]));
    } else v.applyMatrix4(mesh.matrixWorld);
    out.push(v.toArray().map((n) => Math.round(n * 1000) + 0).join());
  }
  return out;
}
const triangles = (list) => Array.from({ length: list.length / 3 }, (_, i) => list.slice(i * 3, i * 3 + 3));
// The same triangle may begin at any of its corners, but never turn round.
const turned = (t) => {
  const i = t.indexOf([...t].sort()[0]);
  return [t[i], t[(i + 1) % 3], t[(i + 2) % 3]].join(' ');
};
function drawn(root) {
  const list = [];
  root.traverseVisible((m) => {
    if ((m.isMesh || m.isSprite) && m.layers.mask === 1) list.push(m);
  });
  return list;
}

// Three arms and a hat: turned, stretched, mirrored and one in another.
function puppet() {
  const scene = new T.Scene(),
    root = group(scene, 4, 0, 1),
    arms = [0, 1, 2].map((i) => {
      const arm = group(i === 2 ? root.children[1] : root, i * 2 - 2, 1, 0.5 * i, true);
      box(arm, '#ff8866', 0, 0.5, 0, 0.4, 1, 0.3);
      leaf(arm, { c: '#66cc88', sway: i }, [0, 1, 0], [0.4, 1.8, 0], 0.2);
      halo(arm, '#ffffff', 0, 1, 0, 0.5);
      shades(arm, 0, 0, 1, 1);
      return arm;
    });
  arms[1].scale.set(-1, 1, 1);
  batch(root, 'actor');
  const single = () => drawn(root).filter((m) => m.userData.kind.startsWith('paint'));
  return { scene, root, arms, single };
}

test('a rig draws every part where it is, in one call, however it is moved', () => {
  const { scene, root, arms, single } = puppet();
  const pose = (t) => {
    arms.forEach((arm, i) => {
      arm.position.y = 1 + Math.sin(t + i);
      arm.rotation.set(t * i, t, 0.3 * t);
      arm.scale.y = 1 + 0.2 * Math.sin(t * 2);
    });
    root.rotation.y = t / 3;
    scene.updateMatrixWorld();
  };
  const alone = [0, 1, 2.5].map((t) => {
    pose(t);
    // three.js turns the triangles of a mirrored mesh round while drawing it.
    return single()
      .flatMap((m) => triangles(corners(m, everything)).map((t) => (m.matrixWorld.determinant() < 0 ? t.reverse() : t)))
      .map(turned)
      .sort();
  });
  pose(0);
  const skin = rig(root, [root], 4),
    paint = skin.children.find((m) => m.userData.rig.startsWith('paint'));
  assert.deepEqual(skin.children.map((m) => m.userData.rig).sort(), ['halo', 'paint/actor', 'shade']);
  assert.equal(drawn(root).length, 3, 'nothing is drawn twice');
  [0, 1, 2.5].forEach((t, i) => {
    pose(t);
    assert.deepEqual(triangles(corners(paint, everything)).map(turned).sort(), alone[i]);
  });
  // Contact shadows are laid down before any light.
  const order = Object.fromEntries(skin.children.map((m) => [m.userData.rig.split('/')[0], m.renderOrder]));
  assert(order.shade < order.paint && order.paint < order.halo);
});

test('a hidden part vanishes from its rig, and one that changes its shape draws itself', () => {
  const { scene, root, arms } = puppet(),
    skin = rig(root, [root], 4),
    paint = skin.children.find((m) => m.userData.rig.startsWith('paint')),
    seen = () => {
      scene.updateMatrixWorld();
      return new Set(corners(paint, everything).filter((c) => c !== '0,0,0')).size;
    };
  const whole = seen();
  arms[0].visible = false;
  const less = seen();
  assert(less < whole);
  arms[0].visible = true;
  assert.equal(seen(), whole);
  // The third arm hangs on the second, so both go.
  arms[1].visible = false;
  assert(seen() < less);
  arms[1].visible = true;
  const mesh = arms[0].children.find((m) => m.userData.kind?.startsWith('paint'));
  assert.equal(mesh.layers.mask, 1 << backstage);
  mesh.geometry.attributes.position.needsUpdate = true;
  assert.equal(seen(), whole, 'the rig draws it one last time');
  assert.equal(mesh.layers.mask, 1);
  assert.equal(seen(), less, 'and from then on it draws itself');
  // Taking a rig apart gives every part back to the camera.
  skin.userData.undo();
  release(skin);
  assert.deepEqual(drawn(root).map((m) => m.userData.kind.split('/')[0]).sort(), ['halo', 'halo', 'halo', 'paint', 'paint', 'paint', 'shade', 'shade', 'shade']);
});

test('a phone with little room for shaders gets the same models without rigs', () => {
  const { most } = joints;
  joints.most = 0;
  const scene = new T.Scene(),
    { world } = buildIsland(scene, 'advanced', all(20));
  joints.most = most;
  assert(drawn(world).every((m) => !m.userData.rig));
  assert(drawn(world).length > 60);
});

test('the land loses no triangle when it is put in order, and only what is in view is drawn', () => {
  for (const child of girls) {
    const scene = new T.Scene(),
      { world } = buildIsland(scene, child, all(20)),
      land = drawn(world).find((m) => m.userData.baked && m.geometry.index.count > 90000),
      x = origin[child];
    scene.updateMatrixWorld();
    const total = land.geometry.index.count;
    corners(land, camera(x, 200));
    assert.deepEqual([land.geometry.drawRange.start, land.geometry.drawRange.count], [0, total]);
    // Whatever is on the screen of a near camera is among the drawn ones.
    for (const at of [-14, -4, 7, 16]) {
      const near = camera(x + at, 9, 14),
        list = land.geometry.index.array,
        v = new T.Vector3();
      land.onBeforeRender({}, null, near);
      const { start, count } = land.geometry.drawRange;
      assert(count < total * 0.75, 'a near view leaves out most of the land');
      for (let i = 0; i < total; i++) {
        if (i >= start && i < start + count) continue;
        v.fromBufferAttribute(land.geometry.attributes.position, list[i]).applyMatrix4(land.matrixWorld).project(near);
        assert(Math.abs(v.x) > 1 || Math.abs(v.y) > 1, 'a corner in view is not drawn');
      }
    }
  }
  // Nothing is lost or turned round.
  const patch = group();
  for (let i = 0; i < 9; i++) oval(patch, '#88cc88', i * 2 - 8, 0, 0, 1, 1, 1);
  batch(patch);
  const [mesh] = patch.children,
    list = () => triangles([...mesh.geometry.index.array].map(String)).map(turned).sort(),
    before = list();
  stretch(mesh);
  assert.deepEqual(list(), before);
});

test('a grown world is drawn in few calls', () => {
  for (const child of girls) {
    const scene = new T.Scene(),
      { world } = buildIsland(scene, child, all(20));
    createCreature(scene, child, all(20));
    createSecond(scene, child, 20);
    scene.updateMatrixWorld();
    // About 175 before the parts shared their calls; 90 at the end of Chapter One.
    assert(drawn(scene).length <= 40, child + ': ' + drawn(scene).length);
    world.traverse((m) => {
      if (m.userData.rig?.startsWith('paint')) assert(m.geometry.attributes.position.count < 65536);
    });
    // One program for paint, shades and lights each, however many materials.
    assert(new Set(drawn(scene).map((m) => m.material.fragmentShader + m.material.vertexShader)).size <= 9);
  }
});

test('places are worked out only after a move, and never missed', () => {
  // The same places the slow way, from the bottom up.
  const place = (o) => {
    const m = o.matrixAutoUpdate ? o.matrix.clone().compose(o.position, o.quaternion, o.scale) : o.matrix.clone();
    return o.parent ? place(o.parent).multiply(m) : m;
  };
  for (const child of girls) {
    const scene = new T.Scene();
    scene.matrixAutoUpdate = false;
    const { world, animations, spots, house } = buildIsland(scene, child, all(20)),
      pets = [createCreature(scene, child, all(20)), createSecond(scene, child, 20)];
    let objects = 0;
    for (let t = 1; t < 40; t += 1.7) {
      clock.value = t;
      // One thing after another is used while a companion walks past.
      spots[Math.floor(t * 3) % spots.length].last = t - 0.2;
      for (const animate of animations) animate(t, { x: 14 * Math.sin(t), z: 6 * Math.cos(t) });
      house.fade(t % 3 < 1);
      for (const pet of pets) pet.update(t, { walk: t % 2, fly: t % 5 < 2, altitude: t % 5 < 2 ? 2 : 0, inside: false, hop: 0, air: 0, slope: 0 });
      pets[1].root.position.x = t;
      scene.updateMatrixWorld();
      objects = 0;
      scene.traverse((o) => {
        objects++;
        const good = place(o).elements;
        o.matrixWorld.elements.forEach((v, i) => assert(Math.abs(v - good[i]) < 1e-9, (o.userData.kind ?? o.type) + ' is out of place'));
      });
    }
    // Groups that are empty after baking are out of the way.
    assert(objects < 330, String(objects));
    let still = 0;
    world.traverse((o) => {
      if (o.isGroup && !o.children.length && !o.userData.live) still++;
    });
    assert.equal(still, 0);
  }
  clock.value = 0;
});

test('a group that was baked empty is back when it holds something again', () => {
  const root = group(new T.Scene()),
    shelf = group(root, 2, 1, 0),
    cup = group(null, 0, 0.5, 0);
  box(shelf, '#ffffff', 0, 0, 0, 1, 1, 1);
  batch(root);
  assert(!root.children.includes(shelf) && shelf.parent === root);
  assert.deepEqual(shelf.getWorldPosition(new T.Vector3()).toArray(), [2, 1, 0]);
  shelf.add(cup);
  assert(root.children.includes(shelf));
  root.parent.updateMatrixWorld();
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(cup.matrixWorld).toArray(), [2, 1.5, 0]);
  shelf.removeFromParent();
  assert(!root.children.includes(shelf) && !shelf.parent);
});

test('new presents join the shared draw calls, and nothing of the old ones is left behind', () => {
  const scene = new T.Scene(),
    layer = giftsLayer(null, () => {}, () => {}, true),
    ids = Object.keys(sources),
    row = (i) => ({ id: giftId('advanced', ids[i]), creator: 'advanced', source: ids[i], island: 'advanced', holder: null, x: -12 + 2 * i, z: 6, version: 1 }),
    gone = [];
  layer.mount(scene, { player: 'advanced', gifts: [row(0), row(1)] });
  const skin = () => scene.children.filter((o) => o.children.some((m) => m.userData.rig));
  assert.equal(skin().length, 1);
  for (const m of skin()[0].children) m.geometry.addEventListener('dispose', () => gone.push(m));
  const old = skin()[0].children.length;
  layer.merge([row(0), row(1), row(2)]);
  assert.equal(skin().length, 1);
  assert.equal(gone.length, old);
  scene.updateMatrixWorld();
  const paint = skin()[0].children.find((m) => m.userData.rig.startsWith('paint')),
    places = new Set(corners(paint, everything).map((c) => Math.round(c.split(',')[0] / 2000)));
  for (const x of [-12, -10, -8]) assert(places.has(x / 2), 'the present at ' + x + ' is drawn');
});

test('only short shaders of our own are ever compiled', () => {
  // The vendored engine comes without the shader texts of its own materials
  // (scripts/game/vendor.mjs), so nothing may ask for them.
  // The soap bubble's own shader is asked for by bubbles.js, when it arrives,
  // and the light of the magic wand by spells.js, together with its menu.
  const used = ['shape', 'garden', 'effects', 'scenery', 'soap', 'lightwork'];
  for (const name of readdirSync('public/game')) {
    if (!name.endsWith('.js') || name === 'three.js') continue;
    const text = readFileSync('public/game/' + name, 'utf8');
    assert(!/#include|onBeforeCompile|Mesh(Basic|Standard|Lambert|Phong|Physical|Toon|Normal)Material|SpriteMaterial|LineBasicMaterial|PointsMaterial/.test(text), name);
    if (/ShaderMaterial/.test(text)) assert(used.includes(name.slice(0, -3)), name + ' makes a shader; add its program to primer.js and to this list');
    // A number inside the text would make one more program for every value.
    for (const [shader] of text.matchAll(/`[^`]*void main[^`]*`/g)) assert(!shader.includes('${'), name + ' writes a value into a shader');
  }
  assert(!/background\s*=/.test(readFileSync('public/game/play.js', 'utf8') + readFileSync('public/game/island.js', 'utf8')));
  // A plain colour, a picture and a lamp differ in numbers only.
  assert.equal(flat('#ffffff').vertexShader, flat('#ff0000', 0.5).vertexShader);
});

// What makes three.js link another program: the text, and a few switches of the
// material that change the text.
const program = (m) =>
  [m.vertexShader, m.fragmentShader, JSON.stringify(m.defines ?? {}), m.side, !m.transparent && m.blending === 1, m.alphaTest > 0, m.vertexColors, m.flatShading, m.premultipliedAlpha].join();
function programs(root, into = new Set()) {
  // Hidden things count: they are shown sooner or later.
  root.traverse((o) => o.material && into.add(program(o.material)));
  return into;
}

test('nothing that can ever appear has to wait for a shader', () => {
  const asked = new Set(),
    ask = primer({ compile: (scene) => programs(scene, asked), getContext: () => ({ flush() {} }) });
  for (const name of ['world', 'family', 'play']) ask(name);
  assert(asked.size <= 15, 'more programs than an old phone should wait for: ' + asked.size);
  const known = (root, what) => {
    for (const key of programs(root)) assert(asked.has(key), what + ' needs a program that primer.js does not ask for: ' + (key.match(/uniform [^;]+/g) ?? []).join('; '));
  };
  globalThis.innerWidth ??= 390;
  globalThis.innerHeight ??= 844;
  const played = new Set();
  for (const child of girls) {
    for (const n of [0, 5, 9, 10, 11, 14, 17]) {
      const scene = new T.Scene(),
        { house } = buildIsland(scene, child, all(n));
      house?.fade(true);
      for (const pet of [createCreature(scene, child, all(n)), createSecond(scene, child, n)]) pet && veil(pet.root, 0.5);
      known(scene, child + ' at stage ' + n);
    }
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 400),
      sky = buildSky(scene, camera),
      land = buildIsland(scene, child, all(20)),
      friends = [createCreature(scene, child, all(20)), createSecond(scene, child, 20)],
      gifts = giftsLayer(null, null, null, false);
    scene.add(camera);
    sky.resize(120, 72, 0, 0.5);
    buildBridge(scene, child, false, [], { advanced: true, beginner: true });
    gifts.mount(scene, { player: child, gifts: Object.keys(sources).map((source, i) => ({ id: giftId(child, source), creator: child, source, holder: null, island: child, x: i / 2, z: 0, version: 1 })) });
    wake(scene, ['#ffffff']);
    known(scene, child + ' fully grown');
    // Every activity with every choice, by both friends, all the way through.
    for (const pet of friends) {
      const actions = activities(scene, pet, false, { space: land.space, camera }),
        play = (seconds, name) => {
          for (let t = 0; t < seconds; t += 0.4) {
            const pose = actions.pose(t);
            pet.update(t, { walk: 0, ...pose });
            actions.render(pose);
          }
          known(scene, name);
          played.add(name);
          actions.drop();
        };
      for (const spot of land.spots)
        for (let i = 0; i < (routines[spot.kind]?.choices?.length ?? 1); i++) {
          actions.begin(spot, land, 0, { voice: { mode: 'speak', level: 1 } });
          if (actions.running) play(Math.min(routines[spot.kind]?.seconds ?? 4, 9), spot.kind);
        }
      for (const name of Object.keys(routines).filter((k) => !land.spots.some((s) => s.kind === k))) {
        for (const friends of [false, true]) {
          actions.perform(name, new T.Vector3(land.x, 0, 0), 0, { side: 1, friends });
          if (actions.running) play(Math.min(routines[name].seconds, 9), name);
        }
      }
    }
  }
  for (const name of Object.keys(routines)) assert(played.has(name), name + ' was not tried');
});

test('both sides of the bridge and its boards share their calls as well', () => {
  const scene = new T.Scene(),
    draw = buildBridge(scene, 'advanced', false, [], { advanced: true, beginner: true });
  draw(10, 1, { advanced: true, beginner: true });
  assert(drawn(draw.root).length <= 12, String(drawn(draw.root).length));
});
