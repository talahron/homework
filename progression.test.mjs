// The shared progression contract and the Chapter Two regression guard.
// Raw totals are never capped; Chapter One art only ever sees stages 0–10,
// so items unlocked by stage 10 cannot disappear when more stages are added.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTER_ONE_STAGES,
  VISUAL_STAGE_CAP,
  baseStage,
  baseStages,
  extensionStage,
  visualStage,
  visualStages,
} from './public/progression.js';
import { catalog, children, inventory, levels, subjects, giftKinds } from './public/game/catalog.js';
import { sources, change } from './public/game/gift-rules.js';
import { gardenSites } from './public/game/places.js';
import { renderWorld } from './public/worlds.js';
import { MAX_WORLD_LEVEL } from './world.mjs';

const students = Object.keys(children);
const uniform = (n) => ({ math: n, english: n, reading: n });

test('one definition of the stage contract, used by server, SVG and game', () => {
  assert.equal(CHAPTER_ONE_STAGES, 10);
  assert.equal(VISUAL_STAGE_CAP, 10);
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
  // Today there is no art past 10, so nothing reaches an extension stage.
  assert.equal(extensionStage(21), 0);
  // The Chapter Two cap changes only the extension, never the base.
  assert.equal(visualStage(15, 20), 15);
  assert.equal(extensionStage(15, 20), 5);
  assert.equal(extensionStage(25, 20), 10);
  assert.equal(baseStage(15), 10);
  assert.deepEqual(levels({ math: 9, english: 10, reading: 11 }), { math: 9, english: 10, reading: 10 });
  assert.deepEqual(visualStages({ math: 20, english: 21, reading: 10 }), uniform(10));
  assert.deepEqual(visualStages({ math: 20, english: 21, reading: 10 }, 20), { math: 20, english: 20, reading: 10 });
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
      // Every item visible at its subject's base stage is still visible.
      assert.deepEqual(ids, inventory(student, baseStages(raw)));
      for (const item of catalog.filter((i) => i.child === 'both' || i.child === student)) {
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

test('the SVG worksheet image is identical for any raw total past ten', () => {
  for (const student of students) {
    assert.equal(renderWorld(student, { math: 20, english: 21, reading: 10 }), renderWorld(student, uniform(10)));
    assert.equal(
      renderWorld(student, { math: 9, english: 10, reading: 11 }),
      renderWorld(student, { math: 9, english: 10, reading: 10 }),
    );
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
    assert(catalog.filter((i) => i.id === id).every((i) => i.through === CHAPTER_ONE_STAGES), id);
  }
  for (const subject of subjects)
    for (const item of catalog.filter((i) => i.subject === subject)) {
      assert(item.from >= 0 && item.through <= CHAPTER_ONE_STAGES && item.from <= item.through, item.id);
    }
});
