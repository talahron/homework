// The bubble blower and the way of a bubble, on the real models with synthetic
// stages. What happens to a voice on the server is in voice.test.mjs, and the
// whole of it in two real pages is in scripts/game/bubbles.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { attendant, hoop, through } from './public/game/blower.js';
import { buildBridge } from './public/game/bridge.js';
import { course } from './public/game/bubbles.js';
import { catalog } from './public/game/catalog.js';
import { validPoint } from './public/game/gift-rules.js';
import { buildIsland } from './public/game/island.js';
import { bubbleSite } from './public/game/places.js';
import { decode } from './public/game/progress.js';
import { origin } from './public/game/route.js';
import { release } from './public/game/shape.js';

const girls = ['advanced', 'beginner'];
const all = (n) => ({ math: n, english: n, reading: n });
// Together, and far ahead in some subjects only: the ground, the trees and the
// home are not the same then.
const stages = [...Array.from({ length: 21 }, (_, n) => all(n)), { math: 0, english: 20, reading: 20 }, { math: 11, english: 0, reading: 20 }, { math: 20, english: 0, reading: 0 }, { math: 20, english: 20, reading: 0 }, { math: 20, english: 0, reading: 20 }];
const v = new T.Vector3();
// Every corner of what stands there, without lights and shadows.
function corners(root, keep) {
  const found = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent || /halo|shade/.test(o.userData.kind)) return;
    const at = o.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) if (keep(v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld))) found.push(v.toArray());
  });
  return found;
}

test('the bubble blower has a place of its own, and nothing ever comes to stand there', () => {
  for (const child of girls) {
    const [x, z] = bubbleSite[child],
      c = origin[child] + x;
    // Beyond every present, wherever the girls may have put one.
    for (let a = 0; a < 360; a += 3) for (let r = 0; r < 1.2; r += 0.05) assert(!validPoint(x + r * Math.cos((a * Math.PI) / 180), z + r * Math.sin((a * Math.PI) / 180)));
    for (const progress of stages) {
      const name = child + ' ' + Object.values(progress),
        { world } = buildIsland(new T.Scene(), child, progress);
      // Higher than the grass, and nearer than a step.
      assert.deepEqual(corners(world, (q) => q.y > 0.7 && Math.hypot(q.x - c, q.z - z) < 1.5), [], name);
      // There is ground under all of its foot.
      if (Object.values(progress).some((n) => n !== progress.math) || ![0, 11, 12, 20].includes(progress.math)) continue;
      const ray = new T.Raycaster();
      for (let i = 0; i < 8; i++) {
        ray.set(new T.Vector3(c + 0.5 * Math.cos(i), 0.9, z + 0.5 * Math.sin(i * 0.785)), new T.Vector3(0, -1, 0));
        const [hit] = ray.intersectObject(world, true).filter(({ object }) => !object.material.transparent);
        assert(hit && hit.point.y > -0.1, name + ' has ground there');
      }
      release(world);
    }
  }
});

test('with the blower the world is the same as before, and one thing more', () => {
  const facts = ({ spots, ids, shape, house }) => ({ spots: spots.filter((s) => s.id !== 'blower').map((s) => JSON.stringify(s, (key, value) => (key === 'ride' ? undefined : value))), ids: [...ids].filter((id) => id !== 'blower'), shape, plan: house?.plan });
  for (const child of girls)
    for (const progress of [all(0), all(11), all(12), all(16), all(20), { math: 0, english: 20, reading: 20 }]) {
      const without = buildIsland(new T.Scene(), child, progress),
        own = buildIsland(new T.Scene(), child, progress, { voice: true }),
        seen = buildIsland(new T.Scene(), child, progress, { voice: true, mine: false });
      assert.equal(without.blower, false);
      assert(!without.ids.has('blower') && !without.spots.some((s) => s.id === 'blower'));
      for (const land of [own, seen]) assert.deepEqual(facts(land), facts(without));
      // Only the one in her own world can be used.
      assert.deepEqual(own.spots.filter((s) => s.id === 'blower'), [own.blower.spot]);
      assert(!seen.spots.some((s) => s.id === 'blower') && seen.blower && !seen.blower.spot);
    }
  // It is no reward and belongs to no stage, so the catalog does not know it.
  assert(!catalog.some((row) => /blower|bubble/.test(row.id)));
});

test('nothing in either world is in the way of a bubble, in both directions', () => {
  const at = new T.Vector3();
  for (const [a, b] of [[11, 11], [12, 12], [20, 20], [20, 11], [11, 20], [0, 11]])
    for (const player of girls) {
      const scene = new T.Scene();
      for (const [child, n] of [['advanced', a], ['beginner', b]]) buildIsland(scene, child, all(n), { voice: true, mine: child === player });
      buildBridge(scene, player, false, [], { advanced: a >= 16, beginner: b >= 16 })(10, 1, { advanced: true, beginner: true });
      // Only what could be near its way at all.
      const things = corners(scene, (q) => q.x > 17 && q.x < 43 && q.y > 1 && q.z > -8 && q.z < 3),
        way = course(player);
      let high = 0,
        last;
      for (let f = 0; f <= 1.0001; f += 0.0125) {
        way.at(Math.min(f, 1), at);
        const room = things.reduce((near, [x, y, z]) => Math.min(near, Math.hypot(x - at.x, y - at.y, z - at.z)), 99) - way.r(f);
        assert(room > 0.05, player + ' ' + a + '/' + b + ' touches something at ' + f.toFixed(2) + ': ' + room.toFixed(2));
        // Always onwards, never in a jump.
        if (last) assert((at.x - last.x) * (player === 'advanced' ? 1 : -1) > -0.12 && at.distanceTo(last) < 0.6);
        last = at.clone();
        high = Math.max(high, at.y);
      }
      assert(high > 5 && high < 6.5);
      // It ends over the other blower, and begins before the ring of her own.
      const other = player === 'advanced' ? 'beginner' : 'advanced',
        ring = (id) => new T.Vector3(origin[id] + bubbleSite[id][0], hoop.y, bubbleSite[id][1]);
      assert(Math.hypot(at.x - ring(other).x, at.z - ring(other).z) < 0.2 && at.y > hoop.y + hoop.r + way.r(1));
      const begins = way.at(0, at).sub(ring(player)).normalize();
      assert(begins.dot(new T.Vector3(...through(player === 'advanced' ? 1 : -1))) > 0.999);
    }
});

test('the station says what can be done there, and an old answer changes nothing', async () => {
  const said = [],
    one = 'a1b2c3d4-0000-4000-8000-000000000001',
    two = 'a1b2c3d4-0000-4000-8000-000000000002',
    land = buildIsland(new T.Scene(), 'advanced', all(11), { voice: true });
  let t = 0,
    here = { x: origin.advanced, z: 0 },
    quiet = false;
  const stage = {
    player: 'advanced',
    here: () => here,
    now: () => t,
    land: (id) => (id === 'advanced' ? land : null),
    settled: () => quiet,
    idle: () => true,
    say: (text) => said.push(text),
    // Whatever needs the browser is in scripts/game/bubbles.mjs.
    get renderer() {
      throw Error('not in this test');
    },
  };
  const station = attendant(stage),
    { spot } = land.blower,
    shows = () => (station.update(0.016), [spot.icon, spot.label]);
  assert.deepEqual(shows(), ['bubble', 'להפריח']);
  assert.equal(stage.early, undefined);
  station.set({ waiting: null, sent: one }, 1);
  assert.deepEqual(shows(), ['wait', 'מחכה ליובל']);
  assert.equal(stage.early, null, 'nothing was waiting for her when she came');
  station.set({ waiting: two, sent: one }, 2);
  assert.deepEqual(shows(), ['listen', 'להקשיב']);
  assert(spot.height > 2.9 && spot.radius > 1.5, 'the bubble over it can be touched too');
  station.set({ waiting: two, sent: null }, 3);
  assert.deepEqual(said, ['יובל שמעה את הבועה שלך ♡']);
  // This page has changed something itself. What the server said before that
  // is older, and does not bring anything back.
  stage.told({ waiting: null, sent: null });
  assert.deepEqual(shows(), ['bubble', 'להפריח']);
  assert.equal(spot.height, hoop.y);
  station.set({ waiting: two, sent: one }, 4);
  assert.deepEqual(shows(), ['bubble', 'להפריח']);
  station.set({ waiting: null, sent: one }, performance.now() + 1);
  assert.deepEqual(shows(), ['wait', 'מחכה ליובל']);
  station.set(undefined, performance.now() + 1);
  assert.deepEqual(shows(), ['wait', 'מחכה ליובל']);
  assert(!station.busy && !station.watching && !station.facing && station.view(1) === undefined);
  station.drop();
  assert.deepEqual(shows(), ['bubble', 'להפריח']);
  assert.equal(said.length, 1, 'and nothing is said when a world is left');
});

test('the page takes over which bubbles wait, and refuses anything else', () => {
  const id = 'a1b2c3d4-0000-4000-8000-000000000001',
    data = { student: 'advanced', time: { left: 300, running: true, sun: 0.5 }, progress: all(11), visit: all(3), gifts: [] },
    signs = (voice) => decode({ ...data, voice }).voice;
  assert(!('voice' in decode(data)));
  assert.deepEqual(signs({ waiting: null, sent: null }), { waiting: null, sent: null });
  assert.deepEqual(signs({ waiting: id, sent: null, audio: 'x' }), { waiting: id, sent: null });
  for (const voice of [{}, { waiting: id }, { waiting: '', sent: null }, { waiting: null, sent: 7 }, { waiting: [id], sent: null }, { waiting: '../x', sent: null }, { waiting: '<b>aaaaaaaaaaaaaaaa', sent: null }]) assert.throws(() => signs(voice));
});

test('the microphone is asked for in one place only, and only for a sound', () => {
  const read = (name) => readFileSync('public/game/' + name + '.js', 'utf8'),
    voice = read('voice');
  assert.equal(voice.match(/getUserMedia\(/g).length, 1);
  assert(!/video/.test(voice));
  for (const name of ['main', 'play', 'blower', 'bubbles', 'progress', 'controls']) assert(!/getUserMedia|mediaDevices|MediaRecorder/.test(read(name)), name);
  // Nothing keeps a voice, and nothing writes one down.
  for (const name of ['voice', 'bubbles', 'blower']) assert(!/localStorage|sessionStorage|indexedDB|caches|console\.|createObjectURL|\bBeacon/.test(read(name)), name);
});
