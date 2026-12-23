import { readGifts } from './game-gifts.mjs';
import { enterGame, noTime, timeLeft, timeRows } from './game-time.mjs';
import { voiceSigns } from './game-voice.mjs';
import { allProgress } from './world.mjs';
import { blowers } from './public/game/voice-rules.js';
import { visualStages } from './public/progression.js';

// A game read never initializes or migrates D1. A game bookmark can be the
// first request on an empty installation, or the first read after an upgrade:
// what the homework page has not brought yet, game time or voice bubbles, is
// simply not there.
const upgraded = new WeakSet();
export async function gameTables(db) {
  if (upgraded.has(db)) return { time: true, voice: true };
  const { results } = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('game_time','voice_bubbles')").all(),
    has = (name) => results.some((table) => table.name === name),
    made = { time: has('game_time'), voice: has('voice_bubbles') };
  if (made.time && made.voice) upgraded.add(db);
  return made;
}
// The snapshot contains the player's raw totals, the other island's visual
// stages only, the bounded gift rows, and whether a voice bubble waits (its key,
// never its sound). Never homework, answers, keys or the other child's raw
// totals.
// It opens a world, so only a child who has game time left receives it; for
// anyone else the answer says just that. Looking is free: time begins to run
// with `enter`.
export async function gameWorld(db, student, now, enter = false) {
  const made = await gameTables(db);
  if (!made.time) return { student, time: noTime };
  if (enter) await enterGame(db, student, now);
  const [counts, rows, gifts, voice] = await Promise.all([allProgress(db), timeRows(db), readGifts(db), made.voice ? voiceSigns(db, student) : null]);
  const time = timeLeft(rows[student], counts[student], now);
  if (!time.left) return { student, time };
  const guest = counts[student === 'beginner' ? 'advanced' : 'beginner'];
  const world = { student, progress: counts[student], visit: visualStages(guest), gifts, time };
  return voice && blowers(counts[student], guest) ? { ...world, voice } : world;
}
