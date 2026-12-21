import { readGifts } from './game-gifts.mjs';
import { allProgress, blankProgress, MAX_WORLD_LEVEL, SUBJECTS } from './world.mjs';

// A game read never initializes D1. A game bookmark can be the first request
// on an empty installation, or the first read after the per-set upgrade.
async function tablesForVisit(db) {
  const { results } = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('world_approvals','world_set_approvals','world_manual_progress','game_gifts')",
    )
    .all();
  return new Set(results.map((row) => row.name));
}
async function countsForVisit(db, tables) {
  if (tables.has('world_set_approvals')) return allProgress(db, tables.has('world_manual_progress'));
  const counts = { beginner: blankProgress(), advanced: blankProgress() };
  if (tables.has('world_approvals')) {
    // Legacy-only snapshot before the next worksheet initializes set approvals.
    const { results: rows } = await db
      .prepare('SELECT student,subject,COUNT(*) AS count FROM world_approvals GROUP BY student,subject')
      .all();
    for (const { student, subject, count } of rows) {
      if (Object.hasOwn(counts, student) && Object.hasOwn(SUBJECTS, subject)) counts[student][subject] = count;
    }
  }
  return counts;
}
export async function gameWorld(db, student) {
  const tables = await tablesForVisit(db);
  const counts = await countsForVisit(db, tables);
  const gifts = tables.has('game_gifts') ? await readGifts(db) : [];
  const guest = counts[student === 'beginner' ? 'advanced' : 'beginner'];
  const visit = Object.fromEntries(Object.keys(SUBJECTS).map((k) => [k, Math.min(MAX_WORLD_LEVEL, guest[k])]));
  return { student, progress: counts[student], visit, gifts };
}
