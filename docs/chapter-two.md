# Chapter Two: a growing family (stages 11–20)

Implementation plan and decisions. The art direction and the unlock list come
from the approved Chapter Two brief. This page records how they fit the
existing code, and what had to be adapted.

## Progression

- `public/progression.js`: `VISUAL_STAGE_CAP` becomes 20. The base stage stays capped at 10.
- `public/game/catalog.js`: new rows use absolute stages 11–20. Chapter One rows are still judged by the base stage, Chapter Two rows by the visual stage, so nothing unlocked at 10 can disappear. The matrix document is generated from the same rows.
- The snapshot decoder, the visiting-island view, the parent table, the worksheet picture and the 3D builders all read the visual stages. No schema change, no backfill, no new write.

## Two companions

- `phoenix.js` and `rabbit.js` each build ten stages: egg, hatchling (12–14), juvenile (15–16), young adult (17–19), mature (20). Proportions change between the groups; every stage also adds its own feathers, fur, markings or light. They expose the same interface as `creature.js`.
- The first pet and the second pet of one girl each keep a position. The two-portrait switch (from math 12) moves the camera and the controls to the other pet. The pet that is left behind rests, or keeps sleeping if it was put to bed. The choice lives in memory only.
- Custody of a gift belongs to the girl, not to a pet. Switching never sends, cancels or repeats a request.
- The egg at stage 11 is not controlled. It rests on ground that was always reserved, glows and rocks when approached or touched.

## Island

- The walkable ellipse grows in depth only: 21.1 × 11.9 becomes 21.1 × 17.85, exactly 1.5 times the area. Both bridge landings, every old coordinate and the gift rules stay as they are.
- New features stand only outside the ellipse where gifts may lie, or on ground that was always reserved. A gift that was placed in Chapter One is never under or behind a new model, and stays reachable.
- When reading runs ahead of math, each new garden feature sits on its own small floating terrace joined to the rim, at the same coordinates it keeps after the island grows.

## Home

- The house grows upwards inside its reserved footprint, in every combination of levels. The kitchenette fills the free back wall of the ground floor. A third storey holds the bathroom (15) and the private bedroom (16), divided by a wall with a doorway.
- Nothing from Chapter One moves. The second bed stands on the shared bedroom floor from 11 to 15 and moves to its own room at 16.

## Activities

- `activities-two.js` adds timed activities to the existing engine: one table of kinds with duration, approach, pose channels and reusable props. Poses are described in body-neutral channels (head, lean, lift, turn, squash) that each creature maps to its own anatomy, eggs included.
- One action button as before. When an object has two uses, they alternate, as on the existing table.

## Pictures

- `public/worlds.js` keeps drawing stages 0–10 byte for byte. `public/worlds-two.js` composes the grown picture around it through one optional hook, with a wider view box.

## Order of work

1. Progression, catalog, decoding and parent table.
2. Both creatures, reviewed stage by stage in a small render harness.
3. Two-pet play, switch, idle, interaction and celebration.
4. Island, home, garden and their activities.
5. The worksheet picture.
6. Tests, measurements, comparisons, creature gallery and playable preview.
