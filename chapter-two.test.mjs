// The second chapter, stages 11–20: a second friend, one larger home and a
// garden that becomes an adventure. Everything here runs on the real models
// with synthetic stages; only the drawing of small textures is stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './canvas-stub.mjs';
import * as T from './public/game/three.js';
import { group, release } from './public/game/shape.js';
import { buildIsland } from './public/game/island.js';
import { createCreature } from './public/game/creature.js';
import { createSecond, waiting } from './public/game/companions.js';
import { footing, nearness, offered, routines } from './public/game/routines.js';
import { back, front, inHome } from './public/game/home.js';
import { buildBridge } from './public/game/bridge.js';
import { backstage } from './public/game/rig.js';
import { catalog, inventory, visible } from './public/game/catalog.js';
import { gardenSites, groveSites, gateSite, lagoonDepth, landShape, terraced } from './public/game/places.js';
import { change, freePoint, sources, validPoint } from './public/game/gift-rules.js';
import { advance, deck, east, onIsland, origin, roomPath, roomStep, route, walkX, walkZ, west } from './public/game/route.js';
import { renderWorld } from './public/worlds-two.js';
import { renderWorld as firstChapter } from './public/worlds.js';

const girls = ['advanced', 'beginner'];
const all = (n) => ({ math: n, english: n, reading: n });
const has = (child, progress) => {
  const ids = inventory(child, progress);
  return (id) => ids.has(id);
};
// Independent subjects: each one alone, together, and girls who are far ahead
// in one subject and at the beginning of another.
const mixed = [
  ...Array.from({ length: 10 }, (_, i) => i + 11).flatMap((n) => [
    { math: n, english: 0, reading: 0 },
    { math: 0, english: n, reading: 0 },
    { math: 0, english: 0, reading: n },
    { math: n, english: 10, reading: 10 },
    { math: 10, english: n, reading: 10 },
    { math: 10, english: 10, reading: n },
    all(n),
  ]),
  { math: 3, english: 20, reading: 0 },
  { math: 0, english: 16, reading: 20 },
  { math: 11, english: 16, reading: 20 },
  { math: 12, english: 15, reading: 5 },
  { math: 7, english: 4, reading: 13 },
];
// Each island is built once and only looked at. The bubble blower, which
// belongs to no stage, stands in every one of them (bubbles.test.mjs).
const built = new Map();
const island = (child, progress) => {
  const key = child + Object.values(progress);
  if (!built.has(key)) {
    const { spots, ids, house, shape } = buildIsland(new T.Scene(), child, progress, { voice: true });
    built.set(key, { spots, ids, house: house && { plan: house.plan }, shape });
  }
  return built.get(key);
};

// ---- The ground --------------------------------------------------------------------

test('math 12 gives exactly one and a half times the walkable area and moves nothing', () => {
  for (const child of girls) {
    const before = landShape(has(child, all(11))),
      after = landShape(has(child, { math: 12, english: 0, reading: 0 })),
      c = origin[child];
    // Compare measured areas, not the formula. No garden, so no terraces.
    const plain = landShape(has(child, { math: 11, english: 20, reading: 10 }));
    let small = 0,
      large = 0;
    for (let x = -22; x <= 22; x += 0.1)
      for (let z = -19; z <= 19; z += 0.1) {
        const was = onIsland(c + x, z, child, plain),
          is = onIsland(c + x, z, child, after);
        small += was;
        large += is;
        assert(!was || is, 'old ground stays');
        assert(!onIsland(c + x, z, child, before) || is || Math.abs(z) > walkZ - 1, 'terraces become part of the new ground');
      }
    assert(Math.abs(large / small - 1.5) < 0.005, 'ratio ' + large / small);
    assert.equal(plain.shelves.length, 0);
    // Both docks and the bridge stay where they were.
    for (const x of [-walkX, walkX]) assert(onIsland(c + x, 0, child, after));
    assert(!onIsland(c + walkX + 0.1, 0, child, after) && !onIsland(c - walkX - 0.1, 0, child, after));
    for (const [id, [x, z]] of Object.entries(gardenSites)) assert(onIsland(c + x, z, child, after), id);
  }
});

test('the garden can run ahead of math: every new place has ground under it and a way to it', () => {
  for (const child of girls) {
    const c = origin[child];
    for (const math of [0, 10, 11, 12, 20])
      for (let reading = 11; reading <= 20; reading++) {
        const own = has(child, { math, english: 20, reading }),
          shape = landShape(own),
          shapes = { [child]: shape };
        assert.equal(shape.wide, math >= 12);
        assert.equal(shape.shelves.length > 0, math < 12 && terraced.some(own));
        for (const [id, [x, z]] of Object.entries(groveSites)) {
          if (!own(id)) continue;
          assert(onIsland(c + x, z, child, shape), id + ' stands on ground at math ' + math);
          // Walk there from the middle of the island exactly as a tap does.
          let p = { x: c + 3.264, z: 0.414 };
          for (const goal of route(p, { x: c + x, z }, child, false, shapes)) {
            for (let i = 0; i < 400 && Math.hypot(goal.x - p.x, goal.z - p.z) > 0.09; i++) {
              const d = Math.hypot(goal.x - p.x, goal.z - p.z);
              p = advance(p, p.x + ((goal.x - p.x) / d) * 0.08, p.z + ((goal.z - p.z) / d) * 0.08, child, false, shapes);
              assert(onIsland(p.x, p.z, child, shape));
            }
          }
          assert(Math.hypot(p.x - c - x, p.z - z) < 1.6, id + ' can be reached at math ' + math + ', reading ' + reading);
        }
      }
  }
});

test('no unlock covers, moves or blocks a place where a present may stand', () => {
  // Ground for presents is one fixed rule without stages, so what is valid at
  // the beginning is valid for ever. It must also be free of every new object.
  const spots = [];
  for (let x = -20; x <= 20; x += 0.2) for (let z = -11.4; z <= 11.4; z += 0.2) if (validPoint(x, z)) spots.push([x, z]);
  assert(spots.length > 9000);
  const footprints = { ...groveSites, gate: [gateSite.advanced[0], 0, 0.3], 'gate ': [gateSite.beginner[0], 0, 0.3] };
  for (const [id, [x, z, r]] of Object.entries(footprints)) {
    const deep = id === 'lagoon' ? lagoonDepth : r;
    for (const [u, v] of spots) assert(Math.hypot((u - x) / r, (v - z) / deep) > 1, id + ' would cover ' + u + ',' + v);
  }
  // The second egg, the hatchling and the home stay on ground reserved since stage 0.
  for (const egg of [true, false]) assert(!validPoint(...waiting({ egg })));
  // A full garden of presents, put down before the second chapter, stays valid
  // and in reach at every stage of every subject.
  let rows = [];
  for (const creator of girls)
    for (const source of Object.keys(sources)) {
      const made = change(rows, creator, all(10), { op: 'make', source }).gift;
      rows.push(made);
      const [x, z] = spots.find(([x, z]) => freePoint(rows, girls[0], x, z));
      const put = change(rows, creator, all(10), { op: 'put', id: made.id, version: 1, island: girls[0], x, z }).gift;
      assert(put);
      rows = [...rows.filter((g) => g.id !== put.id), put];
    }
  assert.equal(rows.length, 28);
  for (const progress of mixed) {
    const shape = landShape(has(girls[0], progress));
    for (const g of rows) {
      assert(validPoint(g.x, g.z));
      // The player stops a little behind a present to pick it up.
      const p = advance({ x: 0, z: 0 }, g.x, g.z - 1.08, girls[0], false, { [girls[0]]: shape });
      assert(Math.hypot(p.x - g.x, p.z - g.z) < 1.2, 'a present stays in reach');
      const taken = change(rows, girls[0], progress, { op: 'take', id: g.id, version: g.version });
      assert.equal(taken.gift?.holder, girls[0]);
    }
  }
});

test('the first chapter keeps its spots and actions at every later stage', () => {
  const facts = (s) => [s.id, s.kind, s.label, s.color, s.floor, s.radius, ...[s.x, s.y, s.z, s.height].map((v) => +v.toFixed(4))].join();
  for (const child of girls) {
    const old = island(child, all(10)).spots.map(facts);
    assert(old.length > 30);
    for (const progress of [all(11), all(12), all(16), all(20), { math: 10, english: 20, reading: 10 }, { math: 10, english: 10, reading: 20 }]) {
      const now = new Set(island(child, progress).spots.map(facts));
      const lost = old.filter((s) => !now.has(s));
      // The pond opens into the lagoon and keeps swimming; nothing else changes.
      assert.deepEqual(lost, [], child + ' ' + JSON.stringify(progress));
    }
  }
});

// ---- The home and the garden --------------------------------------------------------

test('every new thing has its own action, and nothing can be used before it is there', () => {
  // Rooms, ground and shelter: they hold the things that are used.
  const quiet = new Set(['bathroom', 'ownRoom', 'trail', 'seasons', 'pavilion']);
  // Math adds no things to use, so one subject at a time and all together do.
  for (const child of girls)
    for (const progress of mixed.filter((p) => p.math !== 10 && (p.math < 11 || p.english === p.math))) {
      const { spots, ids } = island(child, progress),
        names = spots.map((s) => s.id);
      assert.equal(new Set(names).size, names.length, 'one spot per thing');
      for (const s of spots) assert(ids.has(s.id) && s.label && s.kind, s.id);
      for (const row of visible(child, progress).filter((i) => i.chapter === 2 && i.subject !== 'math')) {
        if (quiet.has(row.id)) continue;
        const s = spots.find((q) => q.id === row.id);
        assert(s, row.id + ' can be used at ' + JSON.stringify(progress));
        assert(routines[s.kind] || ['sleep', 'sit', 'swim', 'lamp', 'lantern'].includes(s.kind), row.id + ' ' + s.kind);
        if (routines[s.kind]?.choices) assert(routines[s.kind].choices.length <= 4);
      }
    }
  // Every action of the new chapter is a different one.
  const spots = island('advanced', all(20)).spots.filter((s) => catalog.find((i) => i.id === s.id)?.chapter === 2);
  const kinds = spots.map((s) => s.kind);
  const twice = [...new Set(kinds.filter((k, i) => kinds.indexOf(k) !== i))].sort();
  // Two lamps, and two places that need water.
  assert.deepEqual(twice, ['lamp', 'tend']);
  assert(new Set(kinds).size >= 25);
});

test('English 16 opens a private bedroom of its own, whatever the other subjects say', () => {
  for (const child of girls)
    for (const others of [0, 10, 20]) {
      const at = (english) => island(child, { math: others, english, reading: others }).house.plan;
      assert.equal(at(11).length, 2);
      assert.equal(at(14).length, 2);
      const closed = at(15)[2],
        room = at(16)[2];
      assert(closed.wall && !closed.wall.open, 'only a bathroom at first');
      assert(room.wall.open, 'then a doorway');
      assert.equal(at(20).length, 3, 'one shared home, never a second one');
      // It is a real room: a wall that nobody walks through, and a doorway.
      const step = (p, x, z) => roomStep(room, p, { x: p.x + x, z: p.z + z }, back, front);
      let p = { x: room.left + 1, z: back + 0.5 };
      for (let i = 0; i < 200; i++) p = step(p, 0.06, 0);
      assert(p.x < room.wall.x, 'the wall holds');
      for (let i = 0; i < 60; i++) p = step(p, 0, 0.06);
      for (let i = 0; i < 200; i++) p = step(p, 0.06, 0);
      assert(p.x > room.left + room.width - 0.5, 'and the doorway leads in');
      p = { x: room.left + 1, z: front - 0.2 };
      for (let i = 0; i < 200; i++) p = roomStep(closed, p, { x: p.x + 0.06, z: p.z }, back, front);
      assert(p.x < closed.wall.x, 'no way in before the room exists');
    }
  // Her bed moves in with her, and her things are all on her side of the wall.
  for (const child of girls) {
    const shared = island(child, all(15)),
      own = island(child, all(16)),
      bed = (l) => l.spots.find((s) => s.id === 'smallBed');
    assert.equal(bed(shared).floor, 1);
    assert.equal(bed(own).floor, 2);
    const { wall } = own.house.plan[2];
    for (const id of ['smallBed', 'ownLamp', 'ownTable', 'ownRug', 'ownDecor']) assert(own.spots.find((s) => s.id === id).x > wall.x, id);
    for (const id of ['basin', 'soap']) assert(own.spots.find((s) => s.id === id).x < wall.x, id);
    // The first friend keeps her own bedroom and bed.
    assert.deepEqual(own.spots.find((s) => s.id === 'bed'), shared.spots.find((s) => s.id === 'bed'));
  }
});

test('whoever uses a thing stands in the same room, on free ground and close to it', () => {
  for (const child of girls) {
    const pets = [createCreature(group(), child, all(20)), ...[12, 15, 20].map((n) => createSecond(group(), child, n))];
    for (const progress of [all(11), all(14), all(15), all(16), all(20), { math: 0, english: 20, reading: 20 }]) {
      const land = island(child, progress),
        c = origin[child];
      for (const s of land.spots.filter((q) => routines[q.kind]))
        for (const pet of pets) {
          const room = s.floor > 0 || inHome(s.x, s.z),
            [dx, dz] = footing(s, pet.long, room),
            want = { x: s.x + dx, z: s.z + dz };
          if (room) {
            const plan = land.house.plan[s.floor],
              at = roomStep(plan, want, want, back, front);
            assert(Math.hypot(at.x - want.x, at.z - want.z) < 0.75, s.id + ' leaves room for ' + pet.kind);
            if (plan.wall) assert.equal(at.x < plan.wall.x, s.x < plan.wall.x, s.id + ' on the right side of the wall');
            // Reachable from the stairs, through the doorway if there is one.
            let p = { x: plan.left + 1, z: front - 0.5 };
            for (const goal of roomPath(plan, p, at))
              for (let i = 0; i < 400 && Math.hypot(goal.x - p.x, goal.z - p.z) > 0.05; i++) {
                const d = Math.hypot(goal.x - p.x, goal.z - p.z);
                p = roomStep(plan, p, { x: p.x + ((goal.x - p.x) / d) * 0.045, z: p.z + ((goal.z - p.z) / d) * 0.045 }, back, front);
              }
            assert(Math.hypot(at.x - p.x, at.z - p.z) < 0.1, s.id + ' can be reached');
          } else {
            const at = advance({ x: c, z: 0 }, c + want.x, want.z, child, false, { [child]: land.shape });
            assert(Math.hypot(at.x - c - want.x, at.z - want.z) < 0.3, s.id + ' has ground for ' + pet.kind + ' at ' + JSON.stringify(progress));
          }
        }
    }
  }
});

test('the one action button can offer every single thing somewhere', () => {
  for (const child of girls)
    for (const progress of [all(10), all(14), all(15), all(16), all(20), { math: 0, english: 0, reading: 20 }]) {
      const land = island(child, progress),
        c = origin[child];
      for (const s of land.spots) {
        const rivals = land.spots.filter((q) => q !== s && q.floor === s.floor),
          plan = land.house?.plan[s.floor];
        let lead = -1;
        for (let x = s.x - 2.4; x <= s.x + 2.4; x += 0.12)
          for (let z = s.z - 2.4; z <= s.z + 2.4; z += 0.12) {
            const p = { x, z };
            if (s.floor) {
              const at = roomStep(plan, p, p, back, front);
              if (at.x !== x || at.z !== z || (plan.wall && x < plan.wall.x !== s.x < plan.wall.x)) continue;
            } else if (!onIsland(c + x, z, child, land.shape)) continue;
            const own = nearness(s, p);
            if (own < offered) lead = Math.max(lead, Math.min(offered - own, ...rivals.map((q) => nearness(q, p) - own)));
          }
        // Every new thing has a clear step of room around it.
        assert(lead > (catalog.find((i) => i.id === s.id)?.chapter === 1 ? 0.15 : 0.29), s.id + ' leads by ' + lead.toFixed(2) + ' for ' + child + ' at ' + Object.values(progress));
      }
    }
});

test('each half of the bridge follows the reading of its own girl, and the way across never changes', () => {
  const count = (gates) => {
    const deckMeshes = [],
      scene = new T.Scene(),
      draw = buildBridge(scene, 'advanced', false, deckMeshes, gates),
      half = { advanced: 0, beginner: 0 };
    draw(10, 1, { advanced: true, beginner: true });
    scene.updateMatrixWorld(true);
    const v = new T.Vector3();
    scene.traverse((m) => {
      const at = m.geometry?.attributes.position;
      if (!m.userData.baked) return;
      // The posts in the very middle belong to both.
      for (let i = 0; i < at.count; i++) {
        const d = v.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld).x - (west + east) / 2;
        if (Math.abs(d) > 0.6) half[d < 0 ? 'advanced' : 'beginner']++;
      }
    });
    // What a tap or a foot finds from above, all over the walkway.
    const ray = new T.Raycaster(),
      boards = [];
    // The game touches the boards where they are, not where they are drawn.
    ray.layers.enable(backstage);
    for (let x = west + 0.4; x < east; x += 0.7)
      for (const z of [-1.45, -0.6, 0.35, 1.45]) {
        ray.set(new T.Vector3(x, 9, z), new T.Vector3(0, -1, 0));
        boards.push(ray.intersectObjects(deckMeshes, false)[0]?.point.y.toFixed(4));
      }
    release(draw.root);
    return { half, boards };
  };
  const plain = count({}),
    left = count({ advanced: true }),
    right = count({ beginner: true }),
    both = count({ advanced: true, beginner: true });
  assert(plain.boards.length > 100 && plain.boards.every(Boolean));
  for (const other of [left, right, both]) assert.deepEqual(other.boards, plain.boards);
  assert(left.half.advanced > plain.half.advanced && left.half.beginner === plain.half.beginner);
  assert(right.half.beginner > plain.half.beginner && right.half.advanced === plain.half.advanced);
  assert.deepEqual(both.half, { advanced: left.half.advanced, beginner: right.half.beginner });
  assert.equal(deck((west + east) / 2).toFixed(2), '1.16');
});

// ---- The pictures ---------------------------------------------------------------------

test('the picture of a grown world shows exactly what the catalog says, safely', () => {
  // The first friend is drawn by the first chapter itself, unmarked.
  const alone = new Set(catalog.filter((i) => i.chapter === 1 && i.subject === 'math').map((i) => i.id));
  for (const child of girls)
    for (const progress of mixed) {
      const note = child + ' ' + Object.values(progress).join('/'),
        svg = renderWorld(child, progress),
        shown = new Set([...svg.matchAll(/data-item="([^"]+)"/g)].flatMap((m) => m[1].split(' ')));
      const wanted = [...inventory(child, progress)].filter((id) => !alone.has(id));
      assert.deepEqual([...shown].sort(), wanted.sort(), note);
      assert(!/<(style|script|image|use|foreignObject|a|animate)\b|href=|\son\w+=|NaN|undefined|Infinity/.test(svg), note);
      const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, 'unique ids ' + note);
      for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert(ids.includes(id), 'resolved ' + id + ' ' + note);
      // She is named once she is there, and the first friend is always the same.
      assert.equal(/aria-label="[^"]*(הפניקסית|ארנבת הירח)/.test(svg), progress.math >= 11, note);
      assert(svg.length < 330000, note + ' has ' + svg.length + ' characters');
    }
});

test('a picture without a second chapter is the first chapter, byte for byte', () => {
  for (const child of girls)
    for (const progress of [all(0), all(5), all(10), { math: 2, english: 7, reading: 0 }, { math: 10, english: 0, reading: 10 }])
      assert.equal(renderWorld(child, progress), firstChapter(child, progress));
  // Her home up to English 10 is the same drawing inside a grown world, once
  // the marks for its things are taken off.
  for (const child of girls)
    for (const english of [1, 4, 7, 10]) {
      const base = firstChapter(child, { math: 0, english, reading: 0 }),
        grown = renderWorld(child, { math: 0, english, reading: 11 });
      const part = (svg, stages) => {
        const from = svg.indexOf('data-world-part="home">'),
          to = svg.indexOf('data-world-part="character">');
        assert(from > 0 && to > from);
        // Names of gradients end with the stages of their picture.
        return svg.slice(from, to).split(stages).join('');
      };
      // Peel off one level of marks at a time; the drawings stay untouched.
      const peel = (art) => {
        const out = [],
          open = [];
        for (const tag of art.split(/(<g [^>]*>|<g>|<\/g>)/)) {
          if (/^<g[ >]/.test(tag)) open.push(/^<g data-item="[^"]*">$/.test(tag));
          if (tag === '</g>' ? open.pop() : /^<g data-item="[^"]*">$/.test(tag)) continue;
          out.push(tag);
        }
        return out.join('');
      };
      assert.equal(peel(part(grown, '-0-' + english + '-11')), peel(part(base, '-0-' + english + '-0')), child + ' ' + english);
    }
});

test('grown pictures load only for grown worlds, and only from this site', () => {
  const ui = readFileSync('public/ui.js', 'utf8');
  assert(!/^import .*worlds-two/m.test(ui), 'not part of the first download');
  assert.match(ui, /import\('\.\/worlds-two\.js\?v=\d+'\)/);
});
