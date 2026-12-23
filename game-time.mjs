// Earned game time. Every full series of approvals (one math, one English and
// one Hebrew credit, in any order and on any day) is worth five minutes in the
// interactive world. See `game_time` in schema.mjs for the row behind it.
//
// Time runs only between the two server timestamps of a visit. No clock of the
// browser is ever asked, no reading writes, and what is left is always worked
// out from the raw totals. So an approval that is partial or repeated adds
// nothing, and a second tab, a reload or another device joins the same visit.
import { changes, fullSeries, runBatch } from './schema.mjs';

export const PART = 5 * 60 * 1000;
export const noTime = Object.freeze({ left: 0, running: false, sun: 0 });

// The parts of a child that no visit has received yet.
const waiting = `MAX(0,${fullSeries('game_time')}-baseline+bonus-used)`;

// Hands new parts to a visit that is running, in the same transaction as the
// approval that earned them. The sun stays where it is and slows down. A child
// who is not playing keeps her parts, and this changes nothing.
export function extendVisit(db, student, now) {
  const t = now.getTime();
  return db
    .prepare(
      `UPDATE game_time SET path=MIN(1.0,path+(1.0-path)*MAX(0,?-since)/(ends-since)),
      since=MAX(since,?), ends=ends+${waiting}*${PART}, used=used+${waiting}
    WHERE student=? AND ends>? AND ${waiting}>0`,
    )
    .bind(t, t, student, t);
}

// Going into the world. A visit receives everything she has earned, at once.
// While one is running this changes nothing, however often it is asked for.
export function enterGame(db, student, now) {
  const t = now.getTime();
  return runBatch(db, [
    extendVisit(db, student, now),
    db
      .prepare(
        `UPDATE game_time SET since=?, ends=?+${waiting}*${PART}, path=0, used=used+${waiting}
    WHERE student=? AND (ends IS NULL OR ends<=?) AND ${waiting}>0`,
      )
      .bind(t, t, student, t),
  ]);
}

// Five minutes from a parent, for exceptional days. It touches no approval and
// no total. A repeated command ID inserts nothing, so it adds nothing.
export async function grantBonus(db, student, command, day, now) {
  const [result] = await runBatch(db, [
    db.prepare('INSERT INTO game_bonus(id,student,day) VALUES (?,?,?) ON CONFLICT(id) DO NOTHING').bind(command, student, day),
    extendVisit(db, student, now),
  ]);
  const row = await db.prepare('SELECT student FROM game_bonus WHERE id=?').bind(command).first();
  return { applied: changes(result) > 0, conflict: row?.student !== student };
}

export async function timeRows(db) {
  const { results } = await db.prepare('SELECT student,baseline,bonus,used,since,ends,path FROM game_time').all();
  return Object.fromEntries(results.map((row) => [row.student, row]));
}
// What a child has left at `now`, in milliseconds, whether a visit is running,
// and how far its sun has come (0-1).
export function timeLeft(row, progress, now) {
  if (!row) return noTime;
  const t = now.getTime(),
    series = Math.min(progress.math, progress.english, progress.reading),
    parts = Math.max(0, series - row.baseline + row.bonus - row.used),
    running = row.ends > t;
  if (!running) return { ...noTime, left: parts * PART };
  const come = row.path + (1 - row.path) * Math.max(0, (t - row.since) / (row.ends - row.since));
  return { left: row.ends - t + parts * PART, running, sun: Math.round(come * 1e4) / 1e4 };
}
