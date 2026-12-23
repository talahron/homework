// Shared progression contract for the server, the parent table, the
// worksheet SVG and the 3D game. Imported by the Worker and by browsers.
//
// Raw progress is an unbounded count of approvals and manual awards per
// subject. It is never capped or reduced. Visual stages are derived from it:
//
//   visual stage     = min(raw, VISUAL_STAGE_CAP)               (0–20)
//   base stage       = min(raw, CHAPTER_ONE_STAGES)             (0–10)
//   extension stage  = clamp(raw - CHAPTER_ONE_STAGES, 0, 10)   (Chapter Two)
//
// Chapter One rows and pictures are judged by the base stage, so an item
// visible at stage 10 stays visible for every larger raw total. Chapter Two
// adds its own rows and builders for the visual stages 11–20; it must not
// change the meaning of stages 0–10. See docs/architecture-improvements.md
// and docs/chapter-two.md.
//
// Chapter Three has no art of its own and is earned by all subjects together:
//
//   shared stage     = min(raw math, raw English, raw reading, SHARED_STAGE_CAP)
//
// Every shared stage from 21 to 40 teaches one companion one ability for good:
// the odd ones the companion who was there first, the even ones the second. It
// is worked out from the raw totals each time and saved nowhere, so nothing can
// be earned twice, spent or lost. See docs/chapter-three.md.
export const subjects = Object.freeze(['math', 'english', 'reading']);
export const CHAPTER_ONE_STAGES = 10;
// The highest visual stage that has art. The base stage stays capped at
// CHAPTER_ONE_STAGES.
export const VISUAL_STAGE_CAP = 20;

// The last shared stage, and the first one that teaches an ability.
export const SHARED_STAGE_CAP = 40;
export const FIRST_ABILITY = VISUAL_STAGE_CAP + 1;

const whole = (n) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
export const visualStage = (raw, cap = VISUAL_STAGE_CAP) => Math.min(cap, whole(raw));
export const baseStage = (raw) => Math.min(CHAPTER_ONE_STAGES, whole(raw));
export const extensionStage = (raw, cap = VISUAL_STAGE_CAP) =>
  Math.max(0, visualStage(raw, cap) - CHAPTER_ONE_STAGES);

const each = (progress, fn) => Object.fromEntries(subjects.map((s) => [s, fn(Number(progress?.[s]))]));
export const baseStages = (progress) => each(progress, baseStage);
export const visualStages = (progress, cap = VISUAL_STAGE_CAP) => each(progress, (n) => visualStage(n, cap));
export const extensionStages = (progress, cap = VISUAL_STAGE_CAP) => each(progress, (n) => extensionStage(n, cap));

export const sharedStage = (progress) => Math.min(SHARED_STAGE_CAP, ...subjects.map((s) => whole(Number(progress?.[s]))));
// The stages of all abilities that a companion has at a shared stage. `second`
// is 0 for the companion who was there first and 1 for the one who came later.
export function abilityStages(shared, second) {
  const stages = [];
  for (let n = FIRST_ABILITY + second; n <= Math.min(shared, SHARED_STAGE_CAP); n += 2) stages.push(n);
  return stages;
}
