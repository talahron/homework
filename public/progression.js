// Shared progression contract for the server, the parent table, the
// worksheet SVG and the 3D game. Imported by the Worker and by browsers.
//
// Raw progress is an unbounded count of approvals and manual awards per
// subject. It is never capped or reduced. Visual stages are derived from it:
//
//   base stage       = min(raw, CHAPTER_ONE_STAGES)            (0–10 today)
//   extension stage  = clamp(raw - CHAPTER_ONE_STAGES, 0, ...)  (Chapter Two)
//
// Every Chapter One builder (public/worlds.js, catalog.js inventory, the 3D
// home/garden/creature builders) receives only the base stage, so an item
// visible at stage 10 stays visible for every larger raw total. Chapter Two
// adds new builders and catalog rows keyed by the extension stage; it must
// not change the meaning of stages 0–10. See docs/architecture-improvements.md.
export const subjects = Object.freeze(['math', 'english', 'reading']);
export const CHAPTER_ONE_STAGES = 10;
// The highest visual stage that has art. Raise to 20 only together with the
// Chapter Two builders; the base stage stays capped at CHAPTER_ONE_STAGES.
export const VISUAL_STAGE_CAP = 10;

const whole = (n) => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
export const visualStage = (raw, cap = VISUAL_STAGE_CAP) => Math.min(cap, whole(raw));
export const baseStage = (raw) => Math.min(CHAPTER_ONE_STAGES, whole(raw));
export const extensionStage = (raw, cap = VISUAL_STAGE_CAP) =>
  Math.max(0, visualStage(raw, cap) - CHAPTER_ONE_STAGES);

const each = (progress, fn) => Object.fromEntries(subjects.map((s) => [s, fn(Number(progress?.[s]))]));
export const baseStages = (progress) => each(progress, baseStage);
export const visualStages = (progress, cap = VISUAL_STAGE_CAP) => each(progress, (n) => visualStage(n, cap));
export const extensionStages = (progress, cap = VISUAL_STAGE_CAP) => each(progress, (n) => extensionStage(n, cap));
