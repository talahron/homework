// The shared progression contract and the Chapter Two regression guard.
// Raw totals are never capped; Chapter One rows only ever see stages 0–10,
// so items unlocked by stage 10 stay when stages 11–20 add theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_ONE_STAGES,
  FIRST_ABILITY,
  SHARED_STAGE_CAP,
  VISUAL_STAGE_CAP,
  abilityStages,
  baseStage,
  baseStages,
  extensionStage,
  sharedStage,
  visualStage,
  visualStages,
} from './public/progression.js';
import { abilities, abilityName } from './public/abilities.js';
import { catalog, children, inventory, levels, subjects, giftKinds, visible } from './public/game/catalog.js';
import { sources, change } from './public/game/gift-rules.js';
import { gardenSites } from './public/game/places.js';
import { renderWorld } from './public/worlds.js';
import { MAX_WORLD_LEVEL } from './world.mjs';

const students = Object.keys(children);
const uniform = (n) => ({ math: n, english: n, reading: n });

test('one definition of the stage contract, used by server, SVG and game', () => {
  assert.equal(CHAPTER_ONE_STAGES, 10);
  assert.equal(VISUAL_STAGE_CAP, 20);
  assert.equal(MAX_WORLD_LEVEL, VISUAL_STAGE_CAP);
  for (const [raw, base] of [
    [-3, 0],
    [NaN, 0],
    [0, 0],
    [9.7, 9],
    [10, 10],
    [11, 10],
    [21, 10],
  ])
    assert.equal(baseStage(raw), base, String(raw));
  // The second chapter changes only the extension, never the base.
  for (const [raw, visual, extension] of [
    [0, 0, 0],
    [10, 10, 0],
    [11, 11, 1],
    [15.9, 15, 5],
    [20, 20, 10],
    [21, 20, 10],
    [400, 20, 10],
  ]) {
    assert.equal(visualStage(raw), visual, String(raw));
    assert.equal(extensionStage(raw), extension, String(raw));
  }
  assert.deepEqual(levels({ math: 9, english: 10, reading: 11 }), { math: 9, english: 10, reading: 11 });
  assert.deepEqual(visualStages({ math: 20, english: 21, reading: 10 }), { math: 20, english: 20, reading: 10 });
});

test('asymmetric totals 9/10/11 and 20/21/10 keep every stage-10 item and gift', () => {
  for (const student of students) {
    const atTen = inventory(student, uniform(10));
    for (const raw of [
      { math: 9, english: 10, reading: 11 },
      { math: 20, english: 21, reading: 10 },
      uniform(11),
      uniform(25),
    ]) {
      const ids = inventory(student, raw);
      // Every item of the first chapter is there exactly as at the base stage.
      const old = (progress) => visible(student, progress).filter((i) => i.chapter === 1);
      assert.deepEqual(old(raw), old(baseStages(raw)));
      // Beyond the cap nothing changes any more.
      assert.deepEqual(ids, inventory(student, visualStages(raw)));
      for (const item of catalog.filter((i) => i.chapter === 1 && (i.child === 'both' || i.child === student))) {
        const s = baseStages(raw)[item.subject] ?? 0;
        if (item.subject !== 'base' && s === 10) assert.equal(ids.has(item.id), atTen.has(item.id), item.id);
      }
    }
    // Every gift source unlocked at 10 stays makeable at 11, 20 and 21.
    for (const raw of [10, 11, 20, 21]) {
      for (const source of Object.keys(sources)) {
        const made = change([], student, uniform(raw), { op: 'make', source });
        assert.equal(made.status, undefined, source + ' at ' + raw);
        assert.equal(made.gift.creator, student);
      }
    }
  }
});

test('the first chapter picture is identical for any raw total past ten', () => {
  for (const student of students) {
    assert.equal(renderWorld(student, { math: 20, english: 21, reading: 10 }), renderWorld(student, uniform(10)));
    assert.equal(
      renderWorld(student, { math: 9, english: 10, reading: 11 }),
      renderWorld(student, { math: 9, english: 10, reading: 10 }),
    );
  }
});

test('an ability is earned by all three subjects together, and by no two of them', () => {
  assert.deepEqual([FIRST_ABILITY, SHARED_STAGE_CAP], [VISUAL_STAGE_CAP + 1, 40]);
  // The example of the assignment: English is what is still missing.
  assert.equal(sharedStage({ math: 24, reading: 22, english: 20 }), 20);
  assert.equal(sharedStage({ math: 24, reading: 22, english: 21 }), 21);
  for (const [raw, shared] of [
    [{}, 0],
    [undefined, 0],
    [{ math: 40, english: 40 }, 0],
    [{ math: 400, english: 21, reading: 20 }, 20],
    [{ math: 21.9, english: 21, reading: 21 }, 21],
    [{ math: 39, english: 40, reading: 41 }, 39],
    [uniform(40), 40],
    [uniform(977), 40],
    [{ math: NaN, english: 30, reading: 30 }, 0],
    [{ math: -3, english: 30, reading: 30 }, 0],
  ])
    assert.equal(sharedStage(raw), shared, JSON.stringify(raw));
  // Whatever is still missing in one subject cannot be made up for by another.
  for (const low of subjects)
    for (const n of [0, 10, 20, 21, 33]) assert.equal(sharedStage({ ...uniform(60), [low]: n }), n);
});

test('the two companions learn in turn: ten abilities each, one at a time, and none is ever taken back', () => {
  let before = [[], []];
  for (let n = 0; n <= 60; n++) {
    const now = [0, 1].map((second) => abilityStages(sharedStage(uniform(n)), second)),
      learned = now.flat().length;
    assert.equal(learned, Math.min(20, Math.max(0, n - 20)), 'at ' + n);
    for (const who of [0, 1]) assert.deepEqual(now[who].slice(0, before[who].length), before[who]);
    assert(learned - before.flat().length <= 1);
    before = now;
  }
  assert.deepEqual(before, [
    [21, 23, 25, 27, 29, 31, 33, 35, 37, 39],
    [22, 24, 26, 28, 30, 32, 34, 36, 38, 40],
  ]);
  // Whoever had more than twenty in every subject before has all of it at once.
  assert.deepEqual([0, 1].map((second) => abilityStages(sharedStage({ math: 31, english: 26, reading: 48 }), second)), [[21, 23, 25], [22, 24, 26]]);
  // Forty abilities, each with a name of its own.
  const names = students.flatMap((student) => abilities[student]);
  assert.equal(new Set(names).size, 40);
  for (const student of students) {
    assert.equal(abilities[student].length, 20);
    assert.equal(abilityName(student, FIRST_ABILITY), abilities[student][0]);
    assert.equal(abilityName(student, SHARED_STAGE_CAP), abilities[student].at(-1));
    assert.equal(abilityName(student, FIRST_ABILITY - 1), undefined);
  }
});

test('the pictures, the pages and the pets stay as they were beyond stage 20', () => {
  for (const student of students) {
    const grown = inventory(student, uniform(20));
    for (const n of [21, 22, 39, 40, 41, 400]) {
      assert.deepEqual(inventory(student, uniform(n)), grown);
      assert.deepEqual(levels(uniform(n)), uniform(20));
      assert.deepEqual(baseStages(uniform(n)), uniform(10));
    }
  }
});

test('gift sources, garden sites and catalog items share stable IDs', () => {
  const ids = new Set(catalog.map((item) => item.id));
  assert.deepEqual(sources, giftKinds);
  for (const [id, kind] of Object.entries(giftKinds)) {
    assert(ids.has(id), id + ' is a catalog item');
    assert(['flower', 'mushroom', 'crystal'].includes(kind));
    assert(Object.hasOwn(gardenSites, id), id + ' has a reserved garden site');
    // A gift source never stops being available at a higher stage.
    assert(catalog.filter((i) => i.id === id).every((i) => i.chapter === 1 && i.through === CHAPTER_ONE_STAGES), id);
  }
  for (const item of catalog) {
    const [low, high] = item.chapter === 2 ? [CHAPTER_ONE_STAGES + 1, VISUAL_STAGE_CAP] : [0, CHAPTER_ONE_STAGES];
    assert(item.from >= low && item.through <= high && item.from <= item.through, item.id);
    assert(item.subject === 'base' || subjects.includes(item.subject), item.id);
  }
});
