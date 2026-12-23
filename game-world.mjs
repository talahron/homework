import { readGifts } from './game-gifts.mjs';
import { enterGame, noTime, timeLeft, timeRows } from './game-time.mjs';
import { allProgress } from './world.mjs';
import { visualStages } from './public/progression.js';

// A game read never initializes or migrates D1. A game bookmark can be the
// first request on an empty installation, or the first read after an upgrade:
// there is no game time yet then, and the homework page brings the rest.
const upgraded = new WeakSet();
async function hasTime(db) {
  if (upgraded.has(db)) return true;
  const table = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='game_time'").first();
  if (table) upgraded.add(db);
  return Boolean(table);
}
// The snapshot contains the player's raw totals, the other island's visual
// stages only, and the bounded gift rows. Never homework, answers, keys or
// the other child's raw totals.
// It opens a world, so only a child who has game time left receives it; for
// anyone else the answer says just that. Looking is free: time begins to run
// with `enter`.
export async function gameWorld(db, student, now, enter = false) {
  if (!(await hasTime(db))) return { student, time: noTime };
  if (enter) await enterGame(db, student, now);
  const [counts, rows, gifts] = await Promise.all([allProgress(db), timeRows(db), readGifts(db)]);
  const time = timeLeft(rows[student], counts[student], now);
  if (!time.left) return { student, time };
  const guest = counts[student === 'beginner' ? 'advanced' : 'beginner'];
  return { student, progress: counts[student], visit: visualStages(guest), gifts, time };
}
