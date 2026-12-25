// The forty abilities of Chapter Three with the real engine, the real companions
// and the real islands. Only the screen and the sound are stand-ins, and the
// progress is made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { abilities } from './public/abilities.js';
import { FIRST_ABILITY, SHARED_STAGE_CAP, abilityStages } from './public/progression.js';
import { activities } from './public/game/activities.js';
import { createSecond } from './public/game/companions.js';
import { createCreature } from './public/game/creature.js';
import { sign } from './public/game/fan.js';
import { inHome } from './public/game/home.js';
import { buildIsland } from './public/game/island.js';
import { onIsland } from './public/game/route.js';
import { mood, passing, surge } from './public/game/shape.js';
import { clearing, compose } from './public/game/spells.js';
import { scores as cat } from './public/game/spells-cat.js';
import { scores as dragon } from './public/game/spells-dragon.js';
import { scores as phoenix } from './public/game/spells-phoenix.js';
import { scores as rabbit } from './public/game/spells-rabbit.js';
import { files, loudness, singer } from './public/game/voices.js';

const girls = ['advanced', 'beginner'],
  books = { advanced: [dragon, phoenix], beginner: [cat, rabbit] },
  all = (n) => ({ math: n, english: n, reading: n }),
  indoors = ({ x, z }, land) => inHome(x - land.x, z),
  forty = girls.flatMap((girl) => [0, 1].flatMap((lead) => abilityStages(SHARED_STAGE_CAP, lead).map((n) => ({ girl, lead, n, row: books[girl][lead][n], name: girl + ' ' + n })))),
  step = 1 / 30;

// Nothing in this chapter asks a server for anything.
let asked = 0;
globalThis.fetch = async () => {
  asked++;
  throw new TypeError('Failed to fetch');
};

// Sound as it is written down: what was played, and when.
function musician() {
  const { voice } = singer({ studio: () => null }),
    own = { now: 0, tones: [], calls: [], voice, sing: (kind, loud = 1) => own.calls.push([own.now, kind, loud]) > 0, chime: (...tone) => own.tones.push([own.now, ...tone]), quiet() {} };
  return own;
}

// One island with one companion on it, as the game has them at stage 20.
const theatres = new Map();
function theatre(girl, lead) {
  const key = girl + lead;
  if (!theatres.has(key)) {
    const scene = new T.Scene(),
      land = buildIsland(scene, girl, all(20), { voice: true }),
      pet = lead ? createSecond(scene, girl, 20) : createCreature(scene, girl, all(20));
    theatres.set(key, { girl, lead, scene, land, pet, clock: 10 });
  }
  return theatres.get(key);
}

// Everything that there is in a world.
function inventoryOf(scene) {
  const seen = new Set();
  scene.traverse((o) => seen.add(o));
  return seen;
}

// Lets her show it once, the way play.js does. `from` is where she stands on her
// island, `until` the moment when somebody calls her away.
function show({ girl, lead, row }, { still = false, from = [0.5, 3.4], height = 0, until = Infinity, each } = {}) {
  const house = theatre(girl, lead),
    { scene, land, pet } = house,
    p = { x: land.x + from[0], z: from[1], floor: 0 },
    before = inventoryOf(scene),
    given = new Set(),
    made = new Map(),
    sing = musician(),
    ended = [];
  mood('actor', girl === 'beginner' ? 1 : 0);
  pet.root.position.set(p.x, 0, p.z);
  pet.root.rotation.set(0, 0.08, 0);
  pet.root.scale.x = 1;
  const stage = { scene, camera: new T.OrthographicCamera(), land, pet, player: girl, still, here: () => p, height, outfit: null, say() {}, note: () => {} },
    engine = activities(scene, pet, still, { space: girl === 'beginner', finish: (was) => ended.push(was.about.show.goal) }),
    piece = compose(row, stage, sing),
    start = house.clock;
  engine.perform('spell', new T.Vector3(p.x, 0, p.z), start, { show: piece, side: piece.hand, long: pet.long });
  const watch = () =>
    scene.traverse((o) => {
      if (before.has(o) || made.has(o)) return;
      made.set(o, o);
      for (const r of [o.geometry, ...[o.material].flat()]) r?.addEventListener('dispose', () => given.add(r));
    });
  let angle = 0.08,
    t = start,
    last = null,
    frames = 0;
  for (; t < start + 40; t += step) {
    sing.now = t - start;
    const pose = engine.pose(t),
      active = engine.current(t) === 'spell',
      seat = pose.seat,
      k = seat?.k ?? 0;
    if (active) angle += ((pose.heading ?? 0.08) - angle) * (1 - Math.exp(-step * 8));
    pet.root.position.set(p.x + (seat ? (seat.x - p.x) * k : 0), pose.raise || 0, p.z + (seat ? (seat.z - p.z) * k : 0));
    pet.root.rotation.set(0, angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI)), pose.tip || 0);
    pet.update(still ? 1 : t, { walk: 0, fly: false, altitude: 0, inside: false, hop: 0, air: 0, slope: 0, ...pose });
    pose.dress?.();
    pet.root.updateMatrixWorld();
    engine.render(pose, {});
    if (frames % 5 === 0) watch();
    if (active) {
      const held = t - start,
        now = { held, x: p.x + (seat.x - p.x), z: p.z + (seat.z - p.z), y: pose.altitude, heading: pose.heading, pose, view: piece.view(held, 0.56), piece, scene, land, pet };
      each?.(now, last);
      last = now;
    }
    frames++;
    if (t - start >= until && active) {
      const ashore = engine.stop(t);
      ended.push({ x: ashore?.x, z: ashore?.z, cut: true });
      until = Infinity;
    }
    if (!engine.running) break;
  }
  house.clock = t + 1;
  return { piece, seconds: t - start, frames, sing, ended, made: [...made.keys()], given, scene, land, pet, before, last };
}

// Whatever a show did, all of it is over: no thing, no memory and no light of
// it is left, and every joint of hers is where it was.
function clean({ scene, before, made, given, pet }, note, stance) {
  const now = inventoryOf(scene),
    hers = new Set([...before].map((o) => o.geometry));
  assert.equal(now.size, before.size, note + ' leaves nothing in the world');
  for (const o of now) assert(before.has(o));
  for (const o of made) {
    if (!o.isMesh) continue;
    // A mirror image or a twin of light has her own shape: that one stays hers.
    // Models share one material for everybody (shape.js). Everything else was
    // made for this show alone, and is given back.
    assert.equal(given.has(o.geometry), !hers.has(o.geometry), note + ' gives back its own shapes and no others');
    if (o.material.uniforms?.power) assert(given.has(o.material), note + ' gives back its light');
  }
  assert.deepEqual(surge.wave.value, [0, 0, 0, 0], note + ' lets the plants rest');
  if (stance) assert.deepEqual(joints(pet), stance, note + ' moves every joint back');
}
function joints(pet) {
  const { legs = [], arms = [], wings = [], ears = [], whisk = [], body, neck, tail, trail, crest, jaw } = pet.parts;
  for (let t = 0; t < 3; t += step) {
    pet.root.position.set(0, 0, 0);
    pet.root.rotation.set(0, 0.08, 0);
    pet.update(500 + t, { walk: 0, fly: false, altitude: 0, inside: false, hop: 0, air: 0, slope: 0 });
  }
  return [body, neck, tail, trail, crest, jaw, ...[...legs, ...arms, ...wings, ...ears].map((p) => p.leg ?? p.arm ?? p.joint ?? p), ...whisk]
    .filter(Boolean)
    .flatMap((j) => [...j.position.toArray(), ...j.quaternion.toArray(), ...j.scale.toArray()])
    .map((v) => Math.round(v * 1e3) / 1e3 + 0);
}

test('every stage from 21 to 40 has one ability in each world, in the right book, with a sign of its own', () => {
  assert.equal(forty.length, 40);
  for (const girl of girls)
    for (const lead of [0, 1])
      // No ability is in the book of the other companion, and none is spare.
      assert.deepEqual(Object.keys(books[girl][lead]).map(Number), abilityStages(SHARED_STAGE_CAP, lead));
  const signs = new Map();
  for (const { girl, n } of forty) {
    const d = sign(girl, n);
    assert.match(d, /^M[\d.\sa-zA-Z-]+$/, girl + ' ' + n + ' has a sign');
    // The four voices share theirs; every other sign is a different one.
    signs.set(d, [...(signs.get(d) ?? []), n]);
  }
  assert.equal(signs.size, 37);
  for (const list of signs.values()) assert(list.length === 1 || list.every((n) => n < FIRST_ABILITY + 2), list.join());
  // The menu has no room for long sentences.
  for (const name of girls.flatMap((girl) => abilities[girl])) assert(name.length <= 21 && /^[א-ת ]+$/.test(name), name);
});

test('the numbers of every ability hold together: short, with an end, music in order and a picture to keep', () => {
  const longest = {};
  for (const { girl, lead, n, row, name } of forty) {
    const own = row.voice ? row.before + musician().voice(girl === 'advanced' ? (lead ? 'phoenix' : 'dragon') : lead ? 'rabbit' : 'cat').seconds + row.after : row.seconds;
    assert(own > 3 && own <= 21, name + ' is short: ' + own);
    assert(row.still > 0 && row.still < own, name + ' has a moment to keep');
    if (!row.voice) assert((row.room ?? 0) >= 1.5, name + ' says how much ground it needs');
    (row.hush ?? []).forEach(([at, long, kind], i, list) => {
      assert(at >= (list[i - 1]?.[0] ?? 0) && at < own && long > 0, name + ': the ' + kind + ' comes in its turn');
      assert(['water', 'steam', 'whirl', 'hum', 'wind'].includes(kind), name + ': ' + kind);
    });
    longest[girl + lead] = { ...longest[girl + lead], [n]: own };
  }
  // The finales are what everything leads up to.
  for (const [key, list] of Object.entries(longest)) {
    const last = Math.max(...Object.keys(list).map(Number));
    assert.equal(Math.max(...Object.values(list)), list[last], key);
    assert(list[last] > 1.4 * Math.max(...Object.entries(list).filter(([n]) => +n !== last).map(([, v]) => v)), key + ' ends with something bigger');
  }
});

for (const girl of girls)
  for (const lead of [0, 1])
    test(['dragon', 'cat'][girls.indexOf(girl)] + (lead ? "'s friend" : '') + ': all ten run smoothly from where she stands to where she lands, and leave nothing behind', () => {
      const own = forty.filter((q) => q.girl === girl && q.lead === lead),
        stance = joints(theatre(girl, lead).pet);
      for (const q of own) {
        let fastest = 0,
          highest = 0,
          turned = 0;
        const run = show(q, {
          each(now, last) {
            for (const v of [now.x, now.y, now.z, now.heading, ...Object.values(now.pose.act)]) assert(Number.isFinite(v), q.name + ' at ' + now.held.toFixed(2));
            for (const v of ['x', 'y', 'z', 'w', 'k', 'tilt', 'yaw']) assert(Number.isFinite(now.view[v]), q.name + ': view.' + v);
            assert(now.view.w > 2.5 && now.view.w < 60 && now.view.k >= 0 && now.view.k <= 1, q.name + ': the picture is ' + now.view.w);
            assert(now.y >= 0, q.name + ' stays above the ground');
            highest = Math.max(highest, now.y);
            if (!last) return assert(Math.hypot(now.x - now.land.x - 0.5, now.z - 3.4) < 0.4, q.name + ' begins where she stands');
            const dt = now.held - last.held;
            fastest = Math.max(fastest, Math.hypot(now.x - last.x, now.y - last.y, now.z - last.z) / dt);
            turned = Math.max(turned, Math.abs(now.heading - last.heading));
          },
        });
        assert(fastest < 18, q.name + ' never jumps from place to place: ' + fastest.toFixed(1) + ' a second');
        assert(highest < 14, q.name + ' stays in the picture: ' + highest);
        assert(turned < Math.PI + 0.01, q.name + ' turns the short way round');
        // It has an end by itself, on firm ground outside.
        assert.equal(run.ended.length, 1, q.name + ' ends once');
        assert(Math.abs(run.seconds - run.piece.seconds) < 0.4, q.name + ' lasts as long as it says');
        const { x, z } = run.ended[0],
          { land } = run;
        assert(onIsland(x, z, girl, land.shape), q.name + ' ends on the island: ' + (x - land.x).toFixed(1) + ',' + z.toFixed(1));
        assert(!indoors({ x, z }, land), q.name + ' ends in the open');
        assert(run.last.y < 0.12, q.name + ' ends on her feet: ' + run.last.y);
        assert(Math.hypot(run.last.x - x, run.last.z - z) < 0.3, q.name + ' stays where she landed');
        assert(run.made.length > 0 || q.row.voice, q.name + ' has something to show');
        // Every tone of the music is heard, and in time with what she does.
        const { tones } = run.sing,
          way = run.piece.seconds - (q.row.seconds ?? 0);
        if (!q.row.voice) {
          assert(tones.length >= 4, q.name + ' has a melody');
          for (const [at, tone, long, loud] of tones) assert(at < run.piece.seconds && Number.isInteger(tone) && long > 0 && long < 6 && loud > 0 && loud <= 0.7, q.name + ': tone ' + tone + ' at ' + at);
          const due = q.row.tune?.map(([at]) => at + way).sort((a, b) => a - b);
          due?.forEach((at, i) => assert(tones[i][0] >= at - 1e-6 && tones[i][0] < at + 2 * step, q.name + ': tone ' + i + ' is due at ' + at.toFixed(2) + ' and heard at ' + tones[i][0].toFixed(2)));
        }
        clean(run, q.name, stance);
      }
    });

test('called away in the middle of any of them she is free at once, and nothing stays behind', () => {
  for (const q of forty) {
    const stance = q.n < 23 ? joints(theatre(q.girl, q.lead).pet) : null;
    for (const until of [0.1, 1.3, (q.row.seconds ?? 4) * 0.62]) {
      const run = show(q, { until });
      assert(run.seconds < until + 0.4, q.name + ' is over ' + (run.seconds - until).toFixed(2) + ' s after ' + until);
      // She is where the show had taken her, not back at its beginning.
      const [end] = run.ended;
      assert(Math.hypot(end.x - run.last.x, end.z - run.last.z) < 0.8, q.name + ' does not jump back');
      clean(run, q.name + ' cut at ' + until.toFixed(1), stance);
    }
  }
});

test('her friend finds a seat with a view: on free ground, beside the show and not in the middle of it', () => {
  for (const q of forty)
    for (const from of [[0.5, 3.4], [-9, -0.8], [12.6, 6.4], [-15, 8]]) {
      let seat, nearest = Infinity;
      const watcher = (pet) => ({ x: pet.root.position.x + 3.4, z: pet.root.position.z + 0.6 });
      show(q, {
        from,
        each({ x, z, y, land, pet, piece, held }) {
          seat ??= piece.audience(watcher(pet), q.lead === 1);
          // On her way there she may pass; afterwards the ground is hers.
          if (seat && held > piece.seconds - (q.row.seconds ?? 3) && y < 1.5) nearest = Math.min(nearest, Math.hypot(x - seat.x, z - seat.z));
        },
      });
      const { land } = theatre(q.girl, q.lead);
      assert(seat, q.name + ' from ' + from + ' has somebody to watch');
      assert(onIsland(seat.x, seat.z, q.girl, land.shape) && !indoors(seat, land), q.name + ' from ' + from + ': a seat at ' + [seat.x - land.x, seat.z].map((v) => v.toFixed(1)));
      assert(nearest > 1.2, q.name + ' from ' + from + ' comes as near as ' + nearest.toFixed(2) + ' to her friend');
    }
  // Somebody who is far away stays where she is.
  const { land, scene, pet } = theatre('advanced', 0),
    piece = compose(dragon[23], { scene, land, pet, still: false, here: () => ({ x: 0, z: 3 }) }, musician());
  assert.equal(piece.audience({ x: 17, z: -6 }, false), null);
});

test('ten times in a row is like once', () => {
  for (const q of forty.filter(({ n }) => n === 39 || n === 40 || n === 31)) {
    const first = show(q, { until: 2 });
    for (let i = 0; i < 9; i++) {
      const again = show(q, { until: 2 });
      assert.equal(again.before.size, first.before.size);
      assert.equal(again.made.length, first.made.length, q.name + ' makes as much as the first time');
      clean(again, q.name + ' for the ' + (i + 2) + 'th time');
    }
  }
});

test('wherever she stands when she is asked, she finds room for it', () => {
  // In front of the house, at the pond, at the gate, on the other rim.
  for (const from of [[-9, -0.8], [12.6, 6.4], [19.6, 0], [-15, 8], [4.9, -11.2]])
    for (const q of forty.filter(({ n }) => n % 5 < 2)) {
      const run = show(q, {
        from,
        each({ x, y, z, held, piece, land }) {
          // On her feet she never walks through the water or into the house.
          if (held > 3 && held < piece.seconds - 0.1 && y < 0.02) assert(onIsland(x, z, q.girl, land.shape), q.name + ' from ' + from + ' at ' + held.toFixed(1));
        },
      });
      const { x, z } = run.ended[0];
      assert(onIsland(x, z, q.girl, run.land.shape) && !indoors({ x, z }, run.land), q.name + ' from ' + from);
      clean(run, q.name + ' from ' + from);
    }
  // The place that is looked for is really free, for small and large shows.
  for (const girl of girls) {
    const { land } = theatre(girl, 0);
    for (let x = -20; x <= 20; x += 2.5)
      for (let z = -16; z <= 16; z += 2)
        for (const r of [1.4, 2.6, 4]) {
          const q = clearing(x, z, land, r);
          assert(onIsland(land.x + q.x, q.z, girl, land.shape), [x, z, r] + ' becomes ' + [q.x.toFixed(1), q.z.toFixed(1)]);
          assert(!indoors({ x: land.x + q.x, z: q.z }, land));
        }
  }
});

test('asked in the air or on a deck of the garden, she comes down to begin and never drops', () => {
  for (const q of forty)
    for (const [height, still] of [[1.986, false], [0.36, false], [1.986, true]]) {
      const name = q.name + ' from ' + height + (still ? ' without motion' : '');
      let lowest = height;
      const run = show(q, {
        height,
        still,
        until: 4.5,
        each({ held, x, y, z, heading }, last) {
          if (!last) return assert(Math.abs(y - height) < 0.12, name + ' begins at ' + y);
          assert(Math.hypot(x - last.x, y - last.y, z - last.z) / (held - last.held) < 18, name + ' at ' + held.toFixed(2));
          assert(Math.abs(heading - last.heading) < Math.PI + 0.01, name + ' turns the short way round');
          if (still) assert(y <= last.y + 1e-9, name + ' only comes down');
          lowest = Math.min(lowest, y);
        },
      });
      // Only the leap out of a show that begins in the air may be high again.
      if (still) assert(lowest < 0.001, name + ' stands in the picture');
      clean(run, name);
    }
});

test('with reduced motion every ability is one quiet picture, and she stays on the ground', () => {
  for (const q of forty) {
    const seen = new Set();
    let walked = 0;
    const run = show(q, {
      still: true,
      each({ held, x, y, z, pose, piece }) {
        assert(y < 0.001, q.name + ' stays on the ground');
        const way = piece.seconds - 3.4;
        if (held > way + 0.05 && held < piece.seconds - 0.05) seen.add([x, z].map((v) => v.toFixed(3)).join());
        else walked++;
        for (const k of ['turn', 'lift', 'roll', 'wag', 'squash', 'flutter']) assert.equal(pose.act[k], 0, q.name + ' neither jumps nor spins');
      },
    });
    assert.equal(seen.size, 1, q.name + ' stands still');
    assert(run.piece.seconds <= 3.4 + 2.61, q.name + ' is short');
    assert.equal(run.sing.tones.length, q.row.voice ? 0 : 3, q.name + ' has three soft tones');
    clean(run, q.name + ' without motion');
  }
});

test('reduced motion keeps the entire recorded voice but not the animated ending', () => {
  // The selected phoenix recording lasts about 3 seconds, longer than its silent fallback.
  const durations = { dragon: 1.54, phoenix: 3.024, cat: 0.653, rabbit: 0.792 };
  for (const q of forty.filter(({ row }) => row.voice)) {
    const { scene, land, pet } = theatre(q.girl, q.lead),
      stage = { scene, land, pet, still: true, here: () => ({ x: land.x + 0.5, z: 3.4 }), height: 0 },
      duration = durations[pet.kind],
      sing = { ...musician(), voice: () => ({ seconds: duration, level: () => 0 }) },
      picture = compose(q.row, stage, sing);
    assert.equal(picture.seconds, Math.max(3.4, q.row.before + duration + 0.5), q.name);
    assert(picture.seconds >= q.row.before + duration, q.name + ' plays the whole voice');
    assert(picture.seconds < 5, q.name + ' remains a short still picture');
  }
});

test('the light of the world comes back after every show that changed it', () => {
  // The uniforms of the light are one set for everybody: read them from a model
  // of the island before, in the middle of a show, and after it.
  const light = (scene) => {
    const out = {};
    scene.traverse((m) => {
      const u = m.material?.uniforms;
      if (u?.light && u.shade && !out.light) for (const k of ['light', 'shade', 'rim', 'fill']) if (u[k]) out[k] = [...u[k].value].map((v) => +v.toFixed(4));
    });
    return out;
  };
  let dimmed = 0;
  for (const q of forty) {
    const { scene } = theatre(q.girl, q.lead),
      before = light(scene);
    assert(before.light, 'the island is lit');
    let changed = false;
    show(q, { until: (q.row.seconds ?? 4) * 0.7, each: () => (changed ||= JSON.stringify(light(scene)) !== JSON.stringify(before)) });
    dimmed += changed;
    assert.deepEqual(light(scene), before, q.name + ' gives the light back');
  }
  assert(dimmed >= 8 && dimmed < 30, dimmed + ' of the shows change the light');
  passing(0);
});

test('the four chosen character voices are bundled and mapped to the correct companions', () => {
  const clips = {
    dragon: '6869959ab72f23348ba1fedb5a019358ed2e2b0d0ab0fa0581613cda74addea7',
    phoenix: '2fabd5dca330e59636c385394e3e3754b563b34bef6f3f236d65dca993467be3',
    cat: '78eaf5b601a30543905418c53a61df5e53dd93c3dfee5f7c06ae1db11876e844',
    rabbit: '97f09fdeef98566c2ac28f7aa7e798cf9080a651cfc6b9c5998ce366ddf8bf5f',
  };
  for (const [kind, hash] of Object.entries(clips)) {
    assert.equal(files[kind], 'voice-' + kind + '.mp3');
    assert.equal(createHash('sha256').update(readFileSync('public/game/' + files[kind])).digest('hex'), hash, kind);
  }
});

test('without the sound files the four voices are silent performances, and nothing is asked for', async () => {
  assert.deepEqual(Object.keys(files).sort(), ['cat', 'dragon', 'phoenix', 'rabbit']);
  // A name in the list is a short file in the game's folder: never an address.
  for (const [kind, file] of Object.entries(files))
    if (file !== null) {
      assert.match(file, /^voice-[a-z0-9-]+\.(m4a|mp3|ogg|wav)$/, kind);
      assert(readdirSync('public/game').includes(file), kind + ': ' + file + ' is not in public/game');
      assert(statSync('public/game/' + file).size <= 100 * 1024, file + ' is larger than 100 KB');
    }
  asked = 0;
  const mute = singer({ studio: () => null }, { dragon: null, phoenix: null, cat: null, rabbit: null });
  for (const kind of Object.keys(files)) {
    assert.equal(await mute.load(kind), false);
    const { seconds, level } = mute.voice(kind);
    assert(seconds > 0.8 && seconds < 2.5, kind + ' speaks for ' + seconds);
    const mouth = Array.from({ length: 200 }, (_, i) => level((i / 199) * seconds));
    assert(Math.max(...mouth) > 0.9 && Math.min(...mouth) === 0, kind + ' opens and closes her mouth');
    assert.equal(level(-0.2), 0);
    assert.equal(level(seconds + 0.2), 0);
    assert.equal(mute.sing(kind), false, 'no sound, and no error');
  }
  assert.equal(asked, 0, 'nothing is fetched for a file that has not arrived');
  // She performs exactly once, and at the right moment.
  for (const q of forty.filter(({ row }) => row.voice)) {
    const { sing } = show(q);
    assert.deepEqual(sing.calls.map(([, kind]) => kind), [theatre(q.girl, q.lead).pet.kind]);
    assert(Math.abs(sing.calls[0][0] - q.row.before) < 2 * step, q.name + ' at ' + sing.calls[0][0]);
  }
});

test('a sound file is fetched on demand, once, moves the mouth and sets the length of the performance', async () => {
  const rate = 8000,
    // A tone that swells twice, 1.6 seconds long.
    samples = Float32Array.from({ length: rate * 1.6 }, (_, i) => Math.sin(i * 0.7) * Math.sin(((i / rate) * Math.PI) / 0.8) ** 2),
    calls = [],
    log = [],
    was = globalThis.fetch;
  let broken = true;
  globalThis.window = {
    OfflineAudioContext: class {
      async decodeAudioData() {
        return { duration: 1.6, sampleRate: rate, getChannelData: () => samples };
      }
    },
  };
  globalThis.OfflineAudioContext = window.OfflineAudioContext;
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    if (broken) throw new TypeError('Failed to fetch');
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
  };
  try {
    const param = () => ({ value: 0, setTargetAtTime: (...v) => log.push(['fade', ...v]), setValueAtTime() {}, exponentialRampToValueAtTime() {} }),
      node = (what) => ({ gain: param(), frequency: param(), connect: (next) => next, start: () => log.push([what, 'start']), stop: (t) => log.push([what, 'stop', t]) }),
      context = { currentTime: 5, createBufferSource: () => node('source'), createGain: () => node('gain'), createOscillator: () => node('tone') };
    let muted = false;
    const sing = singer({ studio: () => (muted ? null : { context, volume: node('volume') }) }, { dragon: 'voice-dragon.m4a', cat: null });
    assert.deepEqual(calls, [], 'not before somebody wants it');
    // Without a connection she performs silently, and the next time it is tried again.
    assert.equal(await sing.load('dragon'), false);
    assert.equal(sing.voice('dragon').buffer, undefined);
    broken = false;
    assert.equal(await sing.load('dragon'), true);
    assert.equal(await sing.load('dragon'), true);
    assert.equal(calls.length, 2, 'then never again');
    assert(calls[1].endsWith('/public/game/voice-dragon.m4a'), 'from the folder of the game');
    const { seconds, level } = sing.voice('dragon');
    assert.equal(seconds, 1.6);
    assert(level(0.4) > 0.8 && level(1.2) > 0.8 && level(0.8) < 0.35 && level(0.02) < 0.35, 'her mouth follows how loud it is');
    // The performance waits for the end of the file.
    const { scene, land, pet } = theatre('advanced', 0),
      stage = { scene, land, pet, still: false, here: () => ({ x: 0.5, z: 3.4 }), height: 0 };
    assert(Math.abs(compose(dragon[21], stage, sing).seconds - (dragon[21].before + 1.6 + dragon[21].after)) < 1e-9);
    // It is heard through the volume of the game, and a second one ends the first.
    assert.equal(sing.sing('dragon'), true);
    assert.deepEqual(log.filter(([what]) => what === 'source'), [['source', 'start']]);
    sing.sing('dragon', 0.35);
    assert.equal(log.filter(([, what]) => what === 'stop').length, 1);
    sing.quiet();
    assert.equal(log.filter(([, what]) => what === 'stop').length, 2, 'and it stops when she is called away');
    sing.quiet();
    assert.equal(log.filter(([, what]) => what === 'stop').length, 2);
    muted = true;
    log.length = 0;
    assert.equal(sing.sing('dragon'), false, 'sound is off');
    sing.chime(4);
    assert.deepEqual(log, []);
  } finally {
    globalThis.fetch = was;
    delete globalThis.window;
    delete globalThis.OfflineAudioContext;
  }
  // Silence stays silence, however quiet the recording is.
  assert.equal(loudness(new Float32Array(4000), 8000)(0.2), 0);
});

test('the whole chapter saves nothing, sends nothing and arrives only when it is wanted', () => {
  const own = ['wand', 'spells', 'spells-dragon', 'spells-phoenix', 'spells-cat', 'spells-rabbit', 'lightwork', 'voices', 'fan'];
  for (const name of own) {
    const text = readFileSync('public/game/' + name + '.js', 'utf8').replace(/^\s*\/\/.*$/gm, '');
    // Only the wand remembers on this device how far she has looked, so that it
    // can shine for what is new. Nothing else reads it.
    assert.deepEqual(text.match(/localStorage\.\w+/g), name === 'wand' ? ['localStorage.getItem', 'localStorage.setItem'] : null, name + '.js');
    for (const word of ['sessionStorage', 'indexedDB', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', '/api/', 'getUserMedia', 'MediaRecorder', 'speechSynthesis', 'setInterval', 'Math.random'])
      assert(!text.includes(word), name + '.js has no ' + word);
    assert.equal(/\bfetch\(/.test(text), name === 'voices', name + '.js');
    // Only the wand itself is there from the beginning.
    if (name !== 'wand') for (const file of readdirSync('public/game').filter((f) => f.endsWith('.js') && f !== 'three.js' && !own.includes(f.slice(0, -3)))) assert(!readFileSync('public/game/' + file, 'utf8').includes("'./" + name + ".js'"), file + ' does not ask for ' + name);
  }
  assert.equal(asked, 0, 'and in all these tests nobody asked the server');
});
