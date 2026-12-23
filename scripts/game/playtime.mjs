// Game time for the browser suites: plenty of it from the parent's own button,
// and a way to the end of a visit without waiting for it.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

export const minutes = (n) => n * 60000;
export const girls = ['beginner', 'advanced'];
// `parts` of five minutes each, for both girls or for one.
export async function allow(host, parent, students = girls, parts = 12) {
  for (const student of [students].flat())
    for (let i = 0; i < parts; i++) {
      const r = await fetch(host + '/api/parent/game-time', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + parent },
        body: JSON.stringify({ student, commandId: randomUUID() }),
      });
      assert.equal(r.status, 200);
    }
}
export const visit = (db, student) => ({ ...db.prepare('SELECT * FROM game_time WHERE student=?').get(student) });
// What she has learned until now becomes the time before the rollout: progress,
// but no minutes.
export const settle = (db, student) =>
  db
    .prepare('UPDATE game_time SET baseline=(SELECT MIN(n) FROM (SELECT COALESCE(SUM(m.count),0) n FROM (SELECT ? s UNION SELECT ? UNION SELECT ?) LEFT JOIN world_manual_progress m ON m.subject=s AND m.student=? GROUP BY s)) WHERE student=?')
    .run('math', 'english', 'reading', student, student);
// Move her visit into the past, so that only `ms` of it are left now. How long
// it lasts altogether stays the same.
export function leave(db, student, ms) {
  const by = Math.round(visit(db, student).ends - Date.now() - ms);
  db.prepare('UPDATE game_time SET since=since-?, ends=ends-? WHERE student=?').run(by, by, student);
}
