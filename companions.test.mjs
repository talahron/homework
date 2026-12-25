// A second friend for each girl: ten stages of one animal, everything she can
// do, and how the two friends live side by side. Real models, synthetic stages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { group, release } from './public/game/shape.js';
import { buildIsland } from './public/game/island.js';
import { createCreature } from './public/game/creature.js';
import { aside, companion, createSecond, facing, gap, pairs, tend, wear } from './public/game/companions.js';
import { styles } from './public/game/props.js';
import { activities } from './public/game/activities.js';
import { routines } from './public/game/routines.js';
import { calm } from './public/game/anatomy.js';
import { gesture, lasts, signature } from './public/game/gestures.js';
import { motion, wake } from './public/game/effects.js';
import { face, names } from './scripts/game/faces.mjs';

const girls = ['advanced', 'beginner'];
const all = (n) => ({ math: n, english: n, reading: n });
const finite = (root, note) => {
  root.updateMatrixWorld(true);
  root.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite), note));
};
const island = (child, progress) => buildIsland(new T.Scene(), child, progress, { voice: true });

test('a second friend arrives with math 11 and is another animal at each of ten stages', () => {
  for (const child of girls) {
    for (const n of [0, 1, 10]) assert.equal(createSecond(group(), child, n), null);
    const seen = [];
    for (let n = 11; n <= 20; n++) {
      const scene = new T.Scene(),
        pet = createSecond(scene, child, n),
        box = new T.Vector3();
      assert.equal(pet.kind, child === 'beginner' ? 'rabbit' : 'phoenix');
      assert.equal(pet.egg, n === 11);
      assert.equal(pet.canFly, n >= 17, 'she flies from 17');
      assert.equal(pet.stage, n);
      finite(scene, 'stage ' + n);
      let vertices = 0,
        low = Infinity,
        high = -Infinity,
        wide = 0;
      const tones = [0, 0, 0];
      scene.traverse((m) => {
        if (!m.userData.baked) return;
        const at = m.geometry.attributes.position,
          tone = m.geometry.attributes.tone;
        vertices += at.count;
        for (let i = 0; i < at.count; i++) {
          box.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld);
          low = Math.min(low, box.y);
          high = Math.max(high, box.y);
          wide = Math.max(wide, Math.abs(box.x));
          for (const k of [0, 1, 2]) tones[k] += tone.array[i * tone.itemSize + k] / at.count;
        }
      });
      assert(low > -0.2, child + ' ' + n + ' stands on the ground: ' + low);
      seen.push({ n, vertices, shape: (high / wide).toFixed(3), size: high });
      release(pet.root);
    }
    assert.equal(new Set(seen.map((s) => s.vertices)).size, 10, 'ten different models');
    assert.equal(new Set(seen.map((s) => s.shape)).size, 10, 'and ten silhouettes');
    // She grows up: the grown animal is taller than the young one and the baby.
    const tall = Object.fromEntries(seen.map((s) => [s.n, s.size]));
    assert(tall[12] < tall[15] && tall[15] < tall[20], JSON.stringify(tall));
  }
});

test('the phoenix opens her wings to fly, and the ears of the rabbit come down to the sides as sails', () => {
  const extent = (pet, pose) => {
    for (let t = 0; t < 4; t += 0.05) pet.update(t, pose);
    pet.root.updateMatrixWorld(true);
    let wide = 0,
      high = 0;
    const v = new T.Vector3();
    // Her long ears grow on her head; a wide train or comet is not a wing.
    const behind = new Set();
    pet.train.traverse((m) => behind.add(m));
    (pet.kind === 'rabbit' ? pet.head : pet.root).traverse((m) => {
      if (!m.userData.baked || behind.has(m)) return;
      const at = m.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld);
        wide = Math.max(wide, Math.abs(v.x));
        high = Math.max(high, v.y);
      }
    });
    return { wide, high };
  };
  for (const n of [17, 18, 19, 20]) {
    for (const child of girls) {
      const pet = createSecond(group(), child, n),
        ground = extent(pet, { walk: child === 'beginner' ? 0 : 1 }),
        air = extent(pet, { fly: true, altitude: 0 });
      assert(air.wide > ground.wide * (child === 'beginner' ? 1.25 : 1.1), child + ' ' + n + ' opens up: ' + JSON.stringify([ground, air]));
      if (child === 'beginner') assert(ground.high > air.high * 1.05, 'her ears come down to the sides: ' + JSON.stringify([ground, air]));
    }
  }
});

test('her train and her comet are shown to the viewer whichever way she goes, and stay above the grass', () => {
  const eye = new T.Vector3(0, Math.sin(0.43), Math.cos(0.43)),
    at = [0, 0, 0].map(() => new T.Vector3());
  let clock = 1;
  // How much of their surface the camera sees, on which side of her, and how
  // low they hang.
  const view = (pet, way, pose) => {
    pet.root.rotation.y = way;
    let seen = 0,
      side = 0,
      low = Infinity;
    // One second to turn round, and one more with every phase of a stride.
    for (let i = 0; i < 120; i++) {
      pet.update((clock += 1 / 60), pose);
      if (i < 60 || i % 4) continue;
      pet.root.updateMatrixWorld(true);
      pet.train.traverse((m) => {
        if (!m.userData.baked || !m.userData.kind?.startsWith('paint')) return;
        const { index, attributes } = m.geometry;
        for (let i = 0; i < index.count; i += 3) {
          at.forEach((v, k) => v.fromBufferAttribute(attributes.position, index.getX(i + k)).applyMatrix4(m.matrixWorld));
          const [p, q, r] = at,
            x = p.x;
          low = Math.min(low, p.y);
          const area = q.sub(p).cross(r.sub(p)).dot(eye) / 30;
          if (area > 0) {
            seen += area;
            side += area * x;
          }
        }
      });
    }
    return { seen: +seen.toFixed(3), side: +(side / seen).toFixed(2), low: +low.toFixed(2) };
  };
  for (const child of girls)
    for (const n of [14, 15, 16, 17, 18, 19, 20]) {
      const pet = createSecond(group(), child, n);
      for (const [name, pose] of Object.entries({ stands: {}, walks: { walk: 1 }, flies: n < 17 ? null : { fly: true, altitude: 2 } })) {
        if (!pose) continue;
        // From one side to the other, and also halfway, where she stands after
        // a walk that was not straight to the side.
        const all = [-0.965, -0.5, 0, 0.4, 0.7, 0.965].map((way) => view(pet, way, pose)),
          note = [child, n, name, JSON.stringify(all)].join(' ');
        assert(Math.min(...all.map((v) => v.seen)) > 0.65 * Math.max(...all.map((v) => v.seen)), 'as fine from every side: ' + note);
        assert(all[0].side > 0 && all.at(-1).side < 0, 'it follows behind her: ' + note);
        assert(Math.min(...all.map((v) => v.low)) > 0, 'above the ground: ' + note);
      }
    }
});

test('she takes off, turns round, stops and lands in one movement, without a jump', () => {
  for (const child of girls)
    for (const n of [17, 18, 19, 20]) {
      const pet = createSecond(group(), child, n),
        point = new T.Vector3();
      let t = 1,
        way = 0.08,
        high = 0,
        before = null;
      // Every 40th corner of her, apart from where the game itself moves her.
      const corners = () => {
        const all = [],
          home = new T.Matrix4().makeRotationY(-way).multiply(new T.Matrix4().makeTranslation(0, -high, 0));
        pet.root.updateMatrixWorld(true);
        pet.root.traverse((m) => {
          const at = m.userData.baked && m.geometry.attributes.position;
          for (let i = 0; at && i < at.count; i += 40) all.push(point.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).applyMatrix4(home).toArray());
        });
        return all;
      };
      for (const [name, goal, pose] of [
        ['takes off', 0.08, { fly: true }],
        ['flies right', 0.965, { fly: true, walk: 1 }],
        ['flies left', -0.965, { fly: true, walk: 1 }],
        ['stops', -0.4, { fly: true }],
        ['lands', 0.08, {}],
        ['takes off again', 0.08, { fly: true }],
        ['lands on her way', 0.965, { walk: 1 }],
      ])
        for (let i = 0; i < 80; i++) {
          t += 1 / 60;
          way += (goal - way) * (1 - Math.exp(-9 / 60));
          high += ((pose.fly ? 1.986 : 0) - high) * (1 - Math.exp(-6.2 / 60));
          pet.root.rotation.y = way;
          pet.update(t, { ...pose, altitude: high });
          const now = corners(),
            step = before ? Math.max(...now.map((p, k) => Math.hypot(...p.map((v, j) => v - before[k][j])))) : 0;
          before = now;
          assert(step < 0.45 * pet.height, [child, n, name, 'after', (i / 60).toFixed(2), 's moves', step.toFixed(2), 'in one frame'].join(' '));
        }
    }
});

test('the train of the phoenix stays above the grass when she lands and when she dances', () => {
  const corner = new T.Vector3();
  for (const n of [17, 18, 19, 20]) {
    const lowest = (pet) => {
      let y = Infinity;
      pet.root.updateMatrixWorld(true);
      pet.root.traverseVisible((m) => {
        const at = m.userData.baked && m.geometry.attributes.position;
        for (let i = 0; at && i < at.count; i += 7) y = Math.min(y, corner.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).y);
      });
      return y;
    };
    for (const [way, walk] of [[0.08, 0], [0.965, 1], [-0.965, 1]]) {
      const pet = createSecond(group(), 'advanced', n);
      pet.root.rotation.y = way;
      for (let i = 1, high = 0; i < 200; i++) {
        const fly = i < 140;
        high += ((fly ? 1.986 : 0) - high) * (1 - Math.exp(-6.2 / 60));
        pet.update(5 + i / 60, { fly, altitude: high, walk: fly ? walk : 0 });
        if (i > 130 && i % 3 === 0) assert(lowest(pet) > -0.1, `${n}, heading ${way}: ${lowest(pet).toFixed(2)} in the grass ${((i - 140) / 60).toFixed(2)} s after she comes down`);
      }
    }
    for (const name of ['dance', 'duet']) {
      const pet = createSecond(group(), 'advanced', n);
      pet.root.rotation.y = 0.08;
      for (let i = 0; i < lasts(name) * 60; i++) {
        pet.update(5 + i / 60, { act: gesture(name, i / 60 / lasts(name)) });
        if (i % 6 === 0) assert(lowest(pet) > -0.1, `${n}, ${name}: ${lowest(pet).toFixed(2)} in the grass after ${(i / 60).toFixed(2)} s`);
      }
    }
  }
});

test('ribbons of light follow both wing tips and her train without a gap, and fade before they are used again', () => {
  const camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 400),
    fly = (seconds, active = true) => {
      const trail = wake(new T.Scene(), ['#ffc94f', '#ff94b4'], 216, true),
        places = [0, 1, 2].map(() => new T.Vector3());
      let born = 0;
      for (let i = 1; i <= seconds * 60; i++) {
        const t = 5 + i / 60;
        places.forEach((p, k) => p.set(4 * Math.sin(t * 2 + k), 2 + Math.cos(t * 7 + k), k - Math.cos(t * 2)));
        const { array } = trail.mesh.geometry.attributes.born,
          old = Float32Array.from(array);
        trail.update(t, () => places, active, 0.14, camera);
        // Whatever is replaced has been out for as long as it glows.
        array.forEach((b, j) => {
          if (b === old[j]) return;
          born++;
          assert(old[j] < 0 || t - old[j] > 1.3, 'cut off after ' + (t - old[j]).toFixed(2));
        });
      }
      return { trail, born };
    };
  const { trail } = fly(4),
    { at, position } = trail.mesh.geometry.attributes,
    row = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].map((v) => +v.toFixed(4)).join(),
    starts = new Set(),
    ends = [];
  for (let q = 0; q < at.count; q += 4) {
    if (row(at, q) === row(at, q + 1)) continue;
    // From where she was to where she is, and broad across the way.
    assert.equal(row(at, q), row(at, q + 3));
    assert.equal(row(at, q + 1), row(at, q + 2));
    const dx = at.getX(q + 1) - at.getX(q),
      dy = at.getY(q + 1) - at.getY(q),
      [u, v] = [position.getX(q + 2), position.getY(q + 2)];
    assert(Math.abs(Math.hypot(u, v) - 1) < 1e-4 && Math.abs(dx * u + dy * v) < 1e-4, 'as broad as it should be');
    starts.add(row(at, q));
    ends.push(row(at, q + 1));
  }
  assert(ends.length > 120, 'enough of it to be seen: ' + ends.length);
  assert.equal(ends.filter((e) => !starts.has(e)).length, 3, 'three ribbons, each in one piece');
  assert.equal(fly(1, false).born, 0, 'none while she stands');
  // A ring of sparks where she takes off and lands, for a moment only.
  const calm = wake(new T.Scene(), ['#ffc94f'], 216, true),
    count = () => calm.mesh.geometry.attributes.born.array.filter((b) => b > 0).length;
  calm.ring(9, 0, 0.5, 0);
  for (let t = 9; t < 11; t += 1 / 60) calm.update(t, () => [], false, 0.14, camera);
  assert(count() > 100 && count() < 4 * 70, 'a ring: ' + count());
  motion.reduced = true;
  assert.equal(fly(1).born, 0, 'and none at all with reduced motion');
  motion.reduced = false;
});

test('the phoenix laughs and sleeps with closed eyes that lie on her face, at every age', () => {
  for (let n = 12; n <= 20; n++) {
    const pet = createSecond(group(), 'advanced', n),
      seen = (pose) => {
        pet.update(10, pose);
        pet.root.updateMatrixWorld(true);
        const all = [];
        pet.head.traverseVisible((m) => m.userData.baked && all.push(m));
        return all;
      },
      awake = seen({}),
      // Every corner of a shape, as large as her head is.
      corners = (mesh) => {
        const at = mesh.geometry.attributes.position,
          home = pet.head.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
        return Array.from({ length: at.count }, (_, i) => new T.Vector3().fromBufferAttribute(at, i).applyMatrix4(home));
      },
      face = awake.flatMap(corners);
    for (const [name, pose] of Object.entries({ asleep: { rest: 'sleep', weight: 1 }, laughing: { act: { ...calm, joy: 1 } } })) {
      const now = seen(pose),
        shut = now.filter((m) => !awake.includes(m));
      assert.equal(shut.length, 1, name + ' at ' + n);
      assert(now.length < awake.length, 'the open eyes are gone');
      const far = Math.max(...corners(shut[0]).map((p) => Math.min(...face.map((q) => q.distanceTo(p)))));
      assert(far < 0.05, name + ' at ' + n + ': a stroke hangs ' + far.toFixed(3) + ' off her face');
    }
    assert.deepEqual(seen({ rest: 'sit', weight: 1 }), awake, 'open while she sits');
    assert.deepEqual(seen({}), awake, 'and open again');
  }
});

test('however far she looks up, the phoenix shows her face and never the underside of her chin', () => {
  // How far her face points upwards. The camera looks down at her at 0.43.
  const way = new T.Vector3(),
    up = (n, nod) => {
      const pet = createSecond(group(), 'advanced', n);
      let most = -9;
      for (let t = 20; t < 24; t += 1 / 30) {
        pet.update(t, { act: { ...calm, nod } });
        pet.root.updateMatrixWorld(true);
        if (t > 22) most = Math.max(most, Math.asin(way.setFromMatrixColumn(pet.head.matrixWorld, 2).normalize().y));
      }
      return most;
    };
  for (const n of [12, 14, 15, 17, 20]) {
    const [level, little, far, most] = [0, -0.1, -0.56, -1.2].map((nod) => up(n, nod));
    assert(little - level > 0.05 && far - little > 0.05, 'she does look up at ' + n + ': ' + [level, little, far]);
    assert(Math.max(far, most) < 0.55, 'at ' + n + ' her face points up by ' + Math.max(far, most).toFixed(2));
  }
});

test('an accessory gives its shapes back once: when it is changed, taken off, or its wearer grows', () => {
  for (const child of girls)
    for (const [make, older] of [
      [(scene) => createCreature(scene, child, all(9)), (scene) => createCreature(scene, child, all(10))],
      [(scene) => createSecond(scene, child, 13), (scene) => createSecond(scene, child, 14)],
    ]) {
      const scene = new T.Scene(),
        who = companion(make(scene), 0, 0),
        space = child === 'beginner',
        given = new Map(),
        paint = new Set();
      const put = (kind) => {
        wear(who, kind, space);
        who.dressed?.traverse((m) => {
          if (!m.geometry || given.has(m.geometry)) return;
          given.set(m.geometry, 0);
          m.geometry.addEventListener('dispose', () => given.set(m.geometry, given.get(m.geometry) + 1));
          if (paint.has(m.material)) return;
          paint.add(m.material);
          m.material.addEventListener('dispose', () => assert.fail('the paint belongs to everybody'));
        });
      };
      // How many of them are still kept, and that none was given back twice.
      const kept = () => {
        const times = [...given.values()];
        assert(times.every((n) => n < 2), who.pet.kind + ' gives nothing back twice');
        return times.filter((n) => !n).length;
      };
      for (let i = 0; i < 12; i++) {
        put(styles[i % styles.length]);
        assert.equal(kept(), 1, who.pet.kind + ' keeps only what she wears');
        // The game asks again in every frame of the same choice.
        put(styles[i % styles.length]);
        assert.equal(kept(), 1);
      }
      assert.equal(given.size, 12);
      put(null);
      assert.equal(kept(), 0, 'nothing is left when it is taken off');
      put('hat');
      // She grows as in the game: the old model goes, with the hat on its head.
      release(who.pet.root);
      who.pet = older(scene);
      put(who.wears);
      assert.equal(who.dressed.parent, who.pet.head);
      assert.equal(kept(), 1, 'the older one wears it on, and the old hat is gone');
      put(null);
      assert.equal(kept(), 0);
    }
});

test('each stage of the newcomers has a signature, and a grown one celebrates again and again', () => {
  assert.deepEqual(signature(13).moves, ['hello']);
  assert.deepEqual(signature(16).moves, ['flourish']);
  assert.deepEqual(signature(18).moves, ['dance']);
  assert(signature(20).moves.includes('celebrate'));
  for (let n = 12; n <= 20; n++)
    for (const name of signature(n).moves) {
      assert(lasts(name) > 1 && lasts(name) < 6, name);
      for (let f = 0; f <= 1.001; f += 0.05) assert(Object.values(gesture(name, f)).every(Number.isFinite));
      // It starts and ends in the neutral pose, apart from whole turns.
      for (const f of [0, 1])
        for (const [k, v] of Object.entries(gesture(name, f)).filter(([k]) => k !== 'hand')) assert(Math.abs(k === 'turn' ? Math.sin(v) : v) < 0.08, name + ' ' + k + ' at ' + f + ' is ' + v);
    }
});

// ---- Activities ---------------------------------------------------------------------

// Play one activity to its end, or leave it half-way, and look at everything.
function rehearse(child, land, spot, pet, { reduced = false, leave = false, kind, about } = {}) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 400);
  scene.add(camera, pet.root);
  const heard = [],
    actions = activities(scene, pet, reduced, { space: child === 'beginner', camera, play: (n) => heard.push(n), hush: () => () => {}, wear: () => {} });
  pet.root.position.set(land.x + spot.x, spot.y, spot.z);
  if (spot.id) actions.begin(spot, land, 0, about);
  else actions.perform(kind, new T.Vector3(land.x, 0, 0), 0, about);
  const name = actions.current(0),
    row = routines[name],
    seconds = row && Number.isFinite(row.seconds) ? row.seconds : 7,
    end = leave ? seconds * 0.45 : seconds;
  assert(row, 'no activity for ' + spot.id);
  let shown = 0;
  for (let t = 0; t <= end + 0.6; t += 0.1) {
    if (t >= end && (leave || !Number.isFinite(row.seconds))) actions.stop(t);
    const pose = actions.pose(t);
    for (const [k, v] of Object.entries(pose)) assert(v === null || typeof v !== 'number' || Number.isFinite(v), name + ' ' + k);
    if (pose.act) {
      assert(Object.values(pose.act).every(Number.isFinite), name + ' act at ' + t);
      if (reduced) for (const k of ['lift', 'roll', 'wag', 'squash', 'flutter']) assert.equal(pose.act[k], 0, name + ' holds still');
    }
    pet.update(reduced ? 1 : t, { walk: 0, inside: spot.floor > 0, ...pose });
    actions.render(pose, { inside: spot.floor > 0 });
    if (Math.round(t * 10) % 5 === 0) finite(scene, name + ' at ' + t);
    for (const o of [...scene.children, ...camera.children]) if (o !== camera && o !== pet.root && o.visible) shown++;
  }
  assert.equal(actions.current(end + 0.5), '', name + ' ends');
  assert.deepEqual(actions.pose(end + 0.6), {}, name + ' lets go of her');
  assert(![...scene.children, ...camera.children].some((o) => o !== camera && o !== pet.root && o.visible), name + ' puts its things away');
  pet.root.removeFromParent();
  return { name, shown, heard };
}

test('every activity runs, ends and can be left, with each friend and with reduced motion', () => {
  const played = new Set();
  for (const child of girls) {
    const land = island(child, all(20)),
      pets = [createCreature(group(), child, all(20)), createSecond(group(), child, 13), createSecond(group(), child, 20)];
    for (const spot of land.spots.filter((s) => routines[s.kind])) {
      const turns = routines[spot.kind].choices?.length ?? 1;
      for (let i = 0; i < turns; i++) {
        const { name, shown, heard } = rehearse(child, land, spot, pets[i % pets.length], { about: { voice: { mode: 'speak', level: 1 } } });
        played.add(name);
        // Something always happens to the eye or to the ear.
        assert(shown > 0 || heard.length || routines[name].act || routines[name].seat, name);
      }
      rehearse(child, land, spot, pets[1], { leave: true });
      rehearse(child, land, spot, pets[2], { reduced: true });
    }
    for (const mode of ['', 'hear']) for (const pet of pets) rehearse(child, land, land.blower.spot, pet, { reduced: !mode, about: { voice: { mode, level: 0.6 } } });
    for (const kind of [...signature(20).moves, ...signature(16).moves, ...signature(14).moves, ...pairs, 'farewell']) {
      const { name } = rehearse(child, land, { id: '', x: 0, y: 0, z: 0, floor: 0 }, pets[2], { kind, about: { side: 1, long: 0 } });
      played.add(name);
    }
    for (const food of ['pancake', 'soup', 'apple', 'melon', 'cake', 'juice'])
      played.add(rehearse(child, land, { id: '', x: 0, y: 0, z: 0, floor: 0 }, pets[1], { kind: 'eat', about: { food } }).name);
    // The first friend may still be an egg when her sister's subjects are far on.
    const egg = createCreature(group(), child, all(0));
    for (const id of ['kitchen', 'basin', 'bath', 'swing', 'raft', 'fountain']) rehearse(child, land, land.spots.find((s) => s.id === id), egg);
  }
  const idle = Object.keys(routines).filter((k) => !played.has(k) && k !== 'touch');
  assert.deepEqual(idle, [], 'every row of the table has been played');
});

test('an activity goes on through an unlock, but not in a bed that has moved to another room', () => {
  const child = 'advanced',
    pet = createSecond(group(), child, 15),
    before = island(child, all(15)),
    after = island(child, { math: 16, english: 15, reading: 15 }),
    moved = island(child, all(16));
  const actions = activities(new T.Scene(), pet, false);
  const start = (id) => actions.begin(before.spots.find((s) => s.id === id), before, 0);
  start('basin');
  actions.retarget(after, 2);
  assert.equal(actions.current(2), 'brush');
  actions.stop(2);
  actions.pose(3);
  start('smallBed');
  assert.equal(actions.current(1), 'sleep');
  actions.retarget(after, 1);
  assert.equal(actions.current(1), 'sleep');
  actions.retarget(moved, 1);
  assert.equal(actions.current(1), '', 'she gets up');
});

test('the friend who is not led lands, rests, makes room and never drifts away', () => {
  for (const child of girls)
    for (const pet of [createCreature(group(), child, all(20)), createSecond(group(), child, 12), createSecond(group(), child, 20)]) {
      const who = companion(pet, 4, 1),
        lead = { p: { x: 6, z: 1 } };
      who.altitude = 2;
      let moves = 0;
      for (let t = 0; t < 40; t += 0.05) {
        tend(who, { t, dt: 0.05, base: 0, inside: false, lead, close: true, reduced: false });
        moves += who.gesture ? 1 : 0;
        assert(pet.root.position.toArray().every(Number.isFinite));
      }
      assert.equal(who.p.x, 4);
      assert(who.altitude < 0.01, 'she has landed');
      assert(moves > 0, 'and does something of her own now and then');
      // With reduced motion she rests quietly.
      const calmer = companion(pet, 4, 1);
      for (let t = 0; t < 30; t += 0.1) tend(calmer, { t, dt: 0.1, base: 0, inside: false, lead, close: true, reduced: true });
      assert.equal(calmer.gesture, null);
      // She steps aside for someone who needs the place, by the shortest way.
      const spot = { x: 4.2, z: 1.2 },
        to = aside(who.p, [spot, { x: 5, z: 1 }], (q) => q, 2.6);
      assert(Math.hypot(to.x - spot.x, to.z - spot.z) > 1.9);
      who.goal = to;
      for (let t = 40; t < 46; t += 0.05) tend(who, { t, dt: 0.05, base: 0, inside: false, lead, close: true, reduced: false });
      assert(Math.hypot(who.p.x - to.x, who.p.z - to.z) < 0.01 && !who.goal);
      // Together they keep a distance that fits both bodies, indoors and out.
      const other = companion(createSecond(group(), child, 20), 0, 0);
      for (const name of pairs) for (const inside of [true, false]) assert(gap(name, who, other, inside) > (inside ? 0.9 : 1.8));
    }
});

test('she turns to a friend on the side of her train, and the train goes to the free side', () => {
  for (const child of girls)
    for (const pet of [createSecond(group(), child, 20), createCreature(group(), child, all(20))]) {
      const who = companion(pet, 0, 0),
        looks = (x, z = 0) => {
          for (let t = 0; t < 3; t += 0.05) tend(who, { t, dt: 0.05, base: 0, inside: false, lead: { p: { x, z } }, close: false, reduced: false });
          return +who.angle.toFixed(2);
        };
      assert.deepEqual([looks(4), looks(-4), looks(3, 2), looks(9)], pet.train ? [facing, 0.08, facing, 0.08] : [0.08, 0.08, 0.08, 0.08], child + ' ' + pet.kind);
      who.rest = { kind: 'sleep', spot: {}, raise: 0 };
      assert.equal(looks(4), 0.08, 'nobody turns over in bed for it');
    }
});

test('the buttons show every companion as the homework page draws her', () => {
  const folder = new URL('./public/game/faces/', import.meta.url);
  // Whoever can be played has a picture, and there is none too many.
  const needed = girls.flatMap((child) => [
    createCreature(group(), child, all(20)).kind,
    ...[12, 13, 14, 15, 16, 17, 18, 19, 20].map((n) => createSecond(group(), child, n)).map(({ kind, stage }) => kind + '-' + stage),
  ]);
  assert.deepEqual([...names].sort(), needed.sort());
  assert.deepEqual(readdirSync(folder).sort(), needed.map((name) => name + '.svg').sort());
  for (const name of names) {
    const picture = face(name),
      ids = [...picture.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    assert.equal(readFileSync(new URL(name + '.svg', folder), 'utf8'), picture, name + ' was drawn anew: run node scripts/game/faces.mjs');
    // A picture of its own: its colours are all in it, and nothing else is.
    assert.equal(new Set(ids).size, ids.length, name);
    for (const [, id] of picture.matchAll(/url\(#([^)]*)\)/g)) assert(ids.includes(id), name + ' lacks ' + id);
    assert(!/<(script|style|image|use|foreignObject)|\s(on\w+|style|href|class)=|NaN|undefined/.test(picture), name);
  }
});
