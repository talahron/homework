// The bubble blower and the way of a bubble, on the real models with synthetic
// stages. What happens to a voice on the server is in voice.test.mjs, and the
// whole of it in two real pages is in scripts/game/bubbles.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { beckon, greeted, greeting, nudge, recall, touched } from './public/game/beckon.js';
import { attendant, hoop, through } from './public/game/blower.js';
import { buildBridge } from './public/game/bridge.js';
import { course, swell } from './public/game/bubbles.js';
import { catalog } from './public/game/catalog.js';
import { validPoint } from './public/game/gift-rules.js';
import { buildIsland } from './public/game/island.js';
import { bubbleSite } from './public/game/places.js';
import { decode } from './public/game/progress.js';
import { origin } from './public/game/route.js';
import { release } from './public/game/shape.js';
import { listen } from './public/game/voice.js';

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

test('a bubble swells through all five seconds, and with the last one it is as large as on its way', () => {
  // The radius of a bubble whose wall stands `h` before the ring.
  const size = (h) => (h * h + hoop.r ** 2) / (2 * h);
  for (const even of [false, true]) {
    const after = (seconds) => size(swell(seconds / 5, even)),
      // Its size when it leaves the ring, and all the way over the bridge.
      full = course('advanced').r(0);
    for (let i = 1; i <= 500; i++) assert(after(i / 100) > after((i - 1) / 100), 'it never stops, at ' + i / 100);
    for (let i = 1; i <= 5; i++) assert(after(i) - after(i - 1) > 0.08 * full, 'she sees it with every number: ' + i);
    assert(after(0) < full / 2, 'small at first');
    assert(after(2.5) > 0.6 * full && after(2.5) < 0.85 * full, 'half of the time, and still much to come');
    assert(Math.abs(after(5) - full) < 1e-9);
    assert.equal(after(7), after(5), 'and no larger than that');
  }
});

// The picture of the game's camera around a place, on a screen of so many points.
function picture({ x, y = 1.84, z = 0 }, [width, height], { wide = width < height ? 10.87 : Math.max(21.4, (width / height) * 12.84), yaw = 0, pitch = 0.504 } = {}) {
  const h = (wide * height) / width,
    camera = new T.OrthographicCamera(-wide / 2, wide / 2, h / 2, -h / 2, 1, 240);
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(91).add(new T.Vector3(x, y, z));
  camera.lookAt(x, y, z);
  camera.updateMatrixWorld();
  // Where something in the world is to be seen.
  const seen = ({ x, y, z }) => {
    const at = new T.Vector3(x, y, z).project(camera);
    return [((at.x + 1) * width) / 2, ((1 - at.y) * height) / 2];
  };
  return { camera, seen, unit: width / wide, room: { width, height, side: 28, above: 58, below: width > 520 ? 118 : 172 } };
}
const screens = [[320, 568], [360, 740], [390, 844], [430, 932], [568, 320], [740, 360], [844, 390], [700, 600], [768, 1024], [1280, 720]];
const waits = (child) => ({ x: origin[child] + bubbleSite[child][0], y: 3.95, z: bubbleSite[child][1] + 0.15 });

test('a bubble that waits shows her the way from wherever she is', () => {
  let led = 0;
  for (const child of girls)
    for (const screen of screens)
      for (const yaw of [0, 0.7, -0.7]) {
        const name = child + ' ' + screen.join('×') + ' ' + yaw,
          place = waits(child),
          [width, height] = screen,
          rim = Math.min(36, Math.max(23, 0.068 * Math.min(width, height)));
        // From every corner of her island, and from her sister's as well.
        for (const c of [origin.advanced, origin.beginner])
          for (let dx = -20; dx <= 20; dx += 4)
            for (let z = -12; z <= 8; z += 4) {
              const { camera, room, seen, unit } = picture({ x: c + dx, z }, screen, { yaw }),
                [x, y] = seen(place),
                one = beckon(camera, room, place, 0.8);
              // Always whole, and never where the buttons are.
              if (one.leads) {
                assert(one.x - rim > room.side - 0.01 && one.x + rim < width - room.side + 0.01, name + ' ' + one.x);
                assert(one.y - rim > room.above - 0.01 && one.y + rim < height - room.below + 0.01, name + ' ' + one.y);
              }
              const free = x - rim > room.side && x + rim < width - room.side && y - rim > room.above && y + rim < height - room.below;
              if (free && 0.8 * unit > rim) assert(!one.leads, name + ' it is simply there');
              if (one.leads === 1) {
                led++;
                // It points at the station.
                const far = Math.hypot(x - one.x, y - one.y);
                assert(((x - one.x) * one.dx + (one.y - y) * one.dy) / far > 0.95, name + ' ' + [x, y, one.x, one.y, one.dx, one.dy]);
                // Large enough for a finger, and in front of everything else.
                assert(Math.abs(one.r - rim) < 1e-9);
                assert(new T.Vector3().copy(one.at).applyMatrix4(camera.matrixWorldInverse).z > -25);
              }
              // The place in the world is the place on the picture.
              const [u, v] = seen(one.at);
              assert(Math.hypot(u - one.x, v - one.y) < 1e-6 && Math.abs(one.size * unit - one.r) < 1e-9, name);
              if (!one.leads) assert(Math.hypot(one.at.x - place.x, one.at.y - place.y, one.at.z - place.z) < 1e-9 && Math.abs(one.size - 0.8) < 1e-9);
              // Close to it the bubble stays where it is, whatever can be seen.
              const own = beckon(camera, room, place, 0.8, { own: 1 });
              assert(!own.leads && Math.hypot(own.x - x, own.y - y) < 1e-6);
            }
      }
  assert(led > 2000, 'most of the time the station is out of sight: ' + led);
});

test('on her way to the station the bubble comes to its place without a jump', () => {
  for (const child of girls)
    for (const screen of screens) {
      const place = waits(child);
      let last = null,
        ends = null;
      for (let k = 0; k <= 1; k += 0.002) {
        const { camera, room, unit } = picture({ x: origin[child] + (place.x - origin[child] - 0.9) * k, z: (place.z + 1) * k }, screen),
          one = beckon(camera, room, place, 0.8);
        // She goes less than half a step from one picture to the next.
        if (last) assert(Math.hypot(one.x - last.x, one.y - last.y) < 0.2 * unit && Math.abs(one.r - last.r) < 3, child + ' ' + screen + ' ' + k);
        last = one;
        ends = [one.leads, one.r - 0.8 * unit];
      }
      if (0.8 * unit0(screen) > 36) assert.deepEqual(ends.map(Math.round), [0, 0], 'at the station it is in its own place');
    }
  function unit0(screen) {
    return picture({ x: 0 }, screen).unit;
  }
});

test('over the whole island the bubble stands above its station like a pin', () => {
  for (const child of girls)
    for (const screen of screens) {
      const [width, height] = screen,
        { camera, room, seen, unit } = picture({ x: origin[child], y: 2.5 }, screen, { wide: Math.max(48.5, (30 * width) / height) }),
        place = waits(child),
        [x, y] = seen(place),
        one = beckon(camera, room, place, 0.8),
        name = child + ' ' + screen;
      if (0.8 * unit > 22) continue;
      assert.equal(one.leads, 1, name);
      assert(one.r >= 23, name + ' ' + one.r);
      // Its lower end is where the bubble itself would be.
      if (x > room.side + 36 && x < width - room.side - 36) assert(Math.abs(one.x - x) < 1 && one.y < y && Math.abs(one.y + one.r - y - 0.8 * unit) < 1, name + ' ' + [one.x, one.y, one.r, x, y]);
    }
});

test('a bubble greets her in the middle of the picture and goes to wait, without a jump', () => {
  for (const screen of screens)
    for (const child of girls)
      for (const [arrives, still] of [[false, false], [true, false], [false, true], [true, true]]) {
        const [width, height] = screen,
          name = [child, ...screen, arrives, still].join(' '),
          { camera, room } = picture({ x: origin[child] }, screen),
          at = (age) => {
            const { greets, beyond, swells, clear } = greeting(age, arrives, still);
            return { ...beckon(camera, room, waits(child), 0.8, { greets, beyond }), swells, clear, greets, beyond };
          };
        let middle = 0,
          last = null;
        for (let age = 0; age < 7; age += 1 / 46) {
          const one = at(age);
          // In the middle it is whole, and nothing lies over it.
          if (one.greets === 1 && !one.beyond) {
            middle += 1 / 46;
            assert(Math.abs(one.x - width / 2) < 1e-6 && one.y - one.r >= room.above - 0.01 && one.y + one.r < height / 2 + 4, name + ' ' + [one.y, one.r]);
            assert(one.r > 40, name);
          }
          if (last && one.clear > 0.05 && last.clear > 0.05) assert(Math.hypot(one.x - last.x, one.y - last.y) < 0.075 * Math.max(width, height) && Math.abs(one.r * one.swells - last.r * last.swells) < 16, name + ' jumps at ' + age);
          last = one;
        }
        assert(middle > 1.5, name + ' only ' + middle);
        // From the side of the station, and there it goes when it is over.
        const begins = at(0),
          ends = greeting(greeted, arrives, still),
          side = Math.sign(waits(child).x - origin[child]);
        if (arrives && !still) assert(side * (begins.x - width / 2) > width / 2, name + ' comes in');
        else assert(!(begins.clear * begins.swells), name + ' appears');
        assert.deepEqual([ends.greets, ends.beyond, ends.swells, ends.clear], [0, 0, 1, 1], name);
      }
  // It calls her now and then, and in between it is quiet.
  const calls = Array.from({ length: 72 }, (_, i) => nudge(i / 10));
  assert(Math.min(...calls) === 0 && Math.max(...calls) > 0.9 && Math.max(...calls) <= 1);
  assert(calls.filter((n) => !n).length > 40);
});

test('a touch counts where she saw the bubble a moment ago, however slowly the pictures come', () => {
  // The camera goes up to the next floor, and the bubble with it, at the rim.
  for (const dt of [1 / 60, 1 / 20]) {
    const shown = [];
    let places = [];
    for (let t = 0; t < 2; t += dt) {
      const place = { x: 335, y: 405 - 125 * Math.exp(-6 * t), r: 27 };
      shown.push({ ...place, t });
      places = recall(places, place, t);
      for (const { x, y, t: then } of shown) if (t - then < 0.45) assert(touched(places, x + 9, y - 9), dt + ' ' + t + ' ' + then);
      assert(!touched(places, 335 - 60, place.y) && !touched(places, 335, 405 + 40), 'beside it is beside it');
      assert(places.length < 0.5 / dt + 2);
    }
    assert(!touched(places, 335, shown[0].y), 'that was too long ago');
    // It is not shown any more, so nothing of it can be touched.
    places = recall(places, null, 2);
    assert(!shown.some(({ x, y }) => touched(places, x, y)));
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
  assert.deepEqual(spot.choices, [], 'and only a bubble without a sound can be let go');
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

// A page that only listens. Its Worker, its decoder, its hash and its sound
// each take one step, which is written down and then waited for: `stop` says at
// which step she goes on to something else. `sounds` is what the decoder makes
// of the bubble the first and the second time, and of the silence.
async function listens(t, { sounds = [], silence = true, stop = Infinity } = {}) {
  const steps = [],
    id = 'a1b2c3d4-0000-4000-8000-000000000001',
    turn = () => new Promise((resolve) => setImmediate(resolve)),
    page = { addEventListener() {}, removeEventListener() {} };
  let now;
  async function step(what, answer) {
    steps.push(what);
    await turn();
    if (steps.length === stop) now.stop();
    await turn();
    return answer();
  }
  const refused = () => {
      throw new DOMException('', 'EncodingError');
    },
    node = () => ({ connect() {}, gain: {}, fftSize: 0, getFloatTimeDomainData() {} });
  class AudioContext {
    state = 'suspended';
    currentTime = 0;
    // The silence that the page brings along is much shorter than any voice.
    decodeAudioData(file) {
      const probe = file.byteLength < 400,
        sound = { duration: probe ? 0.18 : 5, getChannelData: () => new Float32Array(8) };
      return step(probe ? 'silence' : 'sound', () => ((probe ? silence : sounds.shift()) ? sound : refused()));
    }
    resume() {
      return step('resume', () => void (this.state = 'running'));
    }
    close = async () => {};
    createGain = node;
    createAnalyser = node;
    createBufferSource() {
      return { ...node(), start: () => steps.push('plays') };
    }
  }
  const own = { window: page, location: { hash: '#key=x' }, AudioContext };
  for (const [name, value] of Object.entries(own)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => (before ? Object.defineProperty(globalThis, name, before) : delete globalThis[name]));
  }
  Object.assign(document, page);
  t.mock.method(globalThis, 'fetch', (url, { method }) => step(method, () => (method === 'GET' ? new Response(new Uint8Array(14000)) : Response.json({ ok: true }))));
  t.mock.method(SubtleCrypto.prototype, 'digest', () => step('print', () => new Uint8Array(32).fill(171).buffer));
  now = listen(id, () => {});
  const ended = now.heard.then(
    () => ({ word: '' }),
    ({ word, print }) => ({ word, print }),
  );
  // Long enough for everything that could still come after its end.
  for (let i = 0; i < 60; i++) await turn();
  if (steps.at(-1) === 'plays') now.stop();
  return { ...(await ended), steps };
}

test('a listening that was stopped does nothing more, whatever it was waiting for', async (t) => {
  // From the connection to the first sound, and as far as it goes without one.
  for (const [sounds, silence, all, word] of [
    [[true], true, ['GET', 'sound', 'resume', 'plays'], 'stopped'],
    [[false, true], true, ['GET', 'sound', 'GET', 'sound', 'resume', 'plays'], 'stopped'],
    [[false, false], true, ['GET', 'sound', 'GET', 'sound', 'silence', 'print'], 'spoiled'],
    [[false, false], false, ['GET', 'sound', 'GET', 'sound', 'silence'], 'deaf'],
  ]) {
    const whole = await listens(t, { sounds: [...sounds], silence });
    assert.deepEqual([whole.steps, whole.word], [all, word]);
    assert.equal(whole.print, word === 'spoiled' ? 'ab'.repeat(32) : undefined);
    for (let stop = 1; stop <= all.length - (all.at(-1) === 'plays'); stop++) {
      const { steps, word } = await listens(t, { sounds: [...sounds], silence, stop });
      assert.deepEqual([steps, word], [all.slice(0, stop), 'stopped'], 'stopped at ' + all[stop - 1]);
    }
  }
});
