import { readGifts } from './game-gifts.mjs';
import { allProgress, ledgerProgress, blankProgress } from './world.mjs';
import { visualStages } from './public/progression.js';

// A game read never initializes or migrates D1. A game bookmark can be the
// first request on an empty installation, or the first read after an upgrade.
async function tablesForVisit(db) {
  const { results } = await db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('world_approvals','world_set_approvals','world_manual_progress','world_progress','game_gifts')",
    )
    .all();
  return new Set(results.map((row) => row.name));
}
async function countsForVisit(db, tables) {
  // Migrated database: read the trigger-maintained counters (at most 12 rows).
  if (tables.has('world_progress') && tables.has('world_manual_progress')) return allProgress(db);
  // Not yet migrated: the original ledger computation, read-only.
  if (tables.has('world_approvals'))
    return ledgerProgress(db, { sets: tables.has('world_set_approvals'), manual: tables.has('world_manual_progress') });
  return { beginner: blankProgress(), advanced: blankProgress() };
}
// The snapshot contains the player's raw totals, the other island's visual
// stages only, and the bounded gift rows. Never homework, answers, keys or
// the other child's raw totals.
export async function gameWorld(db, student) {
  const tables = await tablesForVisit(db);
  const counts = await countsForVisit(db, tables);
  const gifts = tables.has('game_gifts') ? await readGifts(db) : [];
  const guest = counts[student === 'beginner' ? 'advanced' : 'beginner'];
  return { student, progress: counts[student], visit: visualStages(guest), gifts };
}
