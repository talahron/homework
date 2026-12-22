// Retry and concurrency safety for parent commands, verified by the final
// durable state rather than by HTTP status alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { sqliteD1 } from './sqlite-d1.mjs';
import { handleApi } from './app.mjs';
import { auditProgress } from './world.mjs';

const tokens = { beginner: 'a'.repeat(64), advanced: 'b'.repeat(64), parent: 'c'.repeat(64) };
const keys = Object.fromEntries(Object.entries(tokens).map(([r, t]) => [createHash('sha256').update(t).digest('hex'), r]));
const now = new Date('2026-12-21T08:00:00Z');
function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const db = sqliteD1(sql);
  const send = (role, path, body, at = now) =>
    handleApi(
      new Request('https://local.invalid/api/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Authorization: 'Bearer ' + tokens[role] },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      db,
      at,
      keys,
    );
  const json = async (...args) => {
    const r = await send(...args);
    assert.equal(r.status, 200, await r.clone().text());
    return r.json();
  };
  const versions = (student) =>
    sql.prepare('SELECT version FROM daily WHERE student=? ORDER BY version').all(student).map((r) => r.version);
  return { sql, db, send, json, versions };
}

test('manual +1: a retried command awards once; distinct and parallel commands each award', async (t) => {
  const { json, send, sql, db } = fixture(t);
  const award = (commandId, subject = 'math', student = 'beginner') =>
    send('parent', 'parent/manual-progress', { student, subject, commandId });
  const first = randomUUID();
  // The reply to the first request is lost; the client repeats the same ID.
  await award(first);
  const retry = await (await award(first)).json();
  assert.equal(retry.applied, false);
  assert.equal(retry.progress.math, 1);
  // Two parents, or two deliberate taps, are independent commands.
  const results = await Promise.all([award(randomUUID()), award(randomUUID()), award(first)]);
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.equal((await json('beginner', 'world')).progress.math, 3);
  // The parent dashboard lists recent command keys, so a reloaded page can
  // tell that its unanswered command was saved instead of sending it again.
  assert((await json('parent', 'parent')).commands.includes(first));
  assert.equal((await json('beginner', 'today')).commands, undefined);
  // Reusing an ID for a different award is refused and changes nothing.
  assert.equal((await award(first, 'reading')).status, 409);
  assert.equal((await award(first, 'math', 'advanced')).status, 409);
  assert.deepEqual((await json('beginner', 'world')).progress, { math: 3, english: 0, reading: 0 });
  // An already-open older page sends no ID: still accepted, as before.
  const legacy = await json('parent', 'parent/manual-progress', { student: 'beginner', subject: 'english' });
  assert.equal(legacy.applied, true);
  for (const bad of ['short', 'x'.repeat(65), 'bad id with spaces!', 7]) {
    // A malformed ID is ignored rather than trusted: a fresh one is used.
    assert.equal((await send('parent', 'parent/manual-progress', { student: 'advanced', subject: 'math', commandId: bad })).status, 200);
  }
  assert.equal((await json('advanced', 'world')).progress.math, 4);
  assert.equal(sql.prepare("SELECT SUM(count) n FROM world_manual_progress").get().n, 8);
  assert.deepEqual(await auditProgress(db), []);
});

test('new set: a retried command creates one set; a stale screen cannot add an orphan set', async (t) => {
  const { json, send, versions } = fixture(t);
  const child = await json('advanced', 'today');
  assert.equal(child.version, 0);
  const id = randomUUID();
  const body = { student: 'advanced', commandId: id, expectedVersion: 0 };
  const first = await json('parent', 'new-set', body);
  assert.deepEqual([first.version, first.applied], [1, true]);
  // Lost reply, repeated request: same answer, no second set.
  const again = await json('parent', 'new-set', body);
  assert.deepEqual([again.version, again.applied], [1, false]);
  assert.deepEqual(versions('advanced'), [1], 'opening a page stores no row; one new set');
  // Another parent's screen still shows version 0: refused, nothing created.
  const stale = await send('parent', 'new-set', { student: 'advanced', commandId: randomUUID(), expectedVersion: 0 });
  assert.equal(stale.status, 409);
  assert.deepEqual(versions('advanced'), [1], 'opening a page stores no row; one new set');
  // A deliberate second set from the current screen is a new operation.
  assert.equal((await json('parent', 'new-set', { student: 'advanced', commandId: randomUUID(), expectedVersion: 1 })).version, 2);
  // The command ID belongs to one child.
  assert.equal((await send('parent', 'new-set', { student: 'beginner', commandId: id })).status, 409);
  assert.equal((await json('advanced', 'today')).version, 2);
  // An older parent page without the new fields still works as before.
  assert.equal((await json('parent', 'new-set', { student: 'advanced' })).version, 3);
});

test('two parents issue a set from the same screen at once: exactly one applies', async (t) => {
  const { json, send, versions } = fixture(t);
  await json('beginner', 'today');
  const results = await Promise.all(
    [randomUUID(), randomUUID()].map((commandId) =>
      send('parent', 'new-set', { student: 'beginner', commandId, expectedVersion: 0 }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.deepEqual(versions('beginner'), [1]);
});

test('a submission racing a new set never lands on the superseded version', async (t) => {
  const { json, send, sql } = fixture(t);
  const child = await json('beginner', 'today');
  const answers = child.questions.map(() => 1);
  const [submitted, issued] = await Promise.all([
    send('beginner', 'submit', { day: child.day, version: 0, answers, readingAnswer: 'תשובה' }),
    send('parent', 'new-set', { student: 'beginner', commandId: randomUUID(), expectedVersion: 0 }),
  ]);
  assert.equal(issued.status, 200);
  const rows = sql.prepare("SELECT version, submitted IS NOT NULL s FROM daily WHERE student='beginner' ORDER BY version").all();
  if (submitted.status === 200) {
    // The submission committed first; it stays pending for review on v0.
    assert.deepEqual(rows.map((r) => [r.version, r.s]), [[0, 1], [1, 0]]);
    assert.equal((await json('parent', 'parent')).reviews.length, 1);
  } else {
    assert.equal(submitted.status, 409);
    assert.deepEqual(rows.map((r) => r.version), [1]);
  }
  assert.equal((await json('beginner', 'today')).version, 1);
});

test('parallel approvals of different subjects and a duplicate approval credit exactly once each', async (t) => {
  const { json, send, sql, db } = fixture(t);
  const child = await json('advanced', 'today');
  const row = await json('advanced', 'submit', {
    day: child.day,
    version: 0,
    answers: child.questions.map(() => 1),
    englishPracticed: child.english.map((w) => w.index),
    readingAnswer: 'תשובה',
  });
  const approve = (subject) =>
    send('parent', 'parent/approve', { student: 'advanced', day: child.day, version: 0, submitted: row.submitted, subject });
  const results = await Promise.all(['math', 'math', 'english', 'reading'].map(approve));
  // Every approval compares the exact snapshot: one wins each round, the rest
  // see a changed snapshot (409) or an already-approved subject (no growth).
  for (const r of results) assert([200, 409].includes(r.status));
  for (const subject of ['math', 'english', 'reading']) {
    const retry = await approve(subject);
    if (retry.status === 409) {
      // The snapshot was cleared once all subjects were approved.
      continue;
    }
    assert.equal(retry.status, 200);
  }
  const pending = (await json('parent', 'parent')).reviews;
  for (const review of pending) for (const subject of Object.keys(review.approved)) await approve(subject);
  const credited = sql.prepare("SELECT subject, COUNT(*) n FROM world_set_approvals WHERE credited=1 GROUP BY subject").all();
  assert.deepEqual(credited.map((r) => [r.subject, r.n]), [['english', 1], ['math', 1], ['reading', 1]]);
  assert.deepEqual((await json('advanced', 'world')).progress, { math: 1, english: 1, reading: 1 });
  assert.deepEqual(await auditProgress(db), []);
});

test('command keys are pruned after a week without touching awarded progress', async (t) => {
  const { json, sql } = fixture(t);
  await json('parent', 'parent/manual-progress', { student: 'beginner', subject: 'reading', commandId: randomUUID() });
  await json('parent', 'new-set', { student: 'beginner', commandId: randomUUID() });
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM parent_commands').get().n, 2);
  await json('parent', 'parent', undefined, new Date('2026-12-28T08:00:00Z'));
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM parent_commands').get().n, 2, 'kept for seven days');
  await json('parent', 'parent', undefined, new Date('2026-12-29T08:00:00Z'));
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM parent_commands').get().n, 0);
  assert.equal((await json('beginner', 'world', undefined, new Date('2026-12-29T08:00:00Z'))).progress.reading, 1);
});
