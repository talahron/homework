// Schema evolution: fresh and legacy synthetic databases are upgraded by the
// same steps the Worker runs, with every persisted row preserved and the
// progress counters equal to the original ledger computation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { sqliteD1 } from './sqlite-d1.mjs';
import { migrations, migrate, schemaVersion, SCHEMA_VERSION, tables } from './schema.mjs';
import { generated } from './scripts/schema.mjs';
import { handleApi } from './app.mjs';
import { auditProgress, ledgerProgress, allProgress } from './world.mjs';
import { exercises } from './curriculum.mjs';

const tokens = { beginner: 'a'.repeat(64), advanced: 'b'.repeat(64), parent: 'c'.repeat(64) };
const keys = Object.fromEntries(Object.entries(tokens).map(([r, t]) => [createHash('sha256').update(t).digest('hex'), r]));
const today = '2026-12-21';
const now = new Date('2026-12-21T08:00:00Z');
const send = (db, role, path, body, at = now) =>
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
  const response = await send(...args);
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
};
const night = { left: 0, running: false, sun: 0 };
// Five minutes from the parent, so that the world can be looked at.
const give = (db, student) => json(db, 'parent', 'parent/game-time', { student, commandId: 'five-minutes-' + student });
const userTables = (sql) =>
  sql
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    .all()
    .map((r) => r.name);
const dump = (sql, names = userTables(sql)) =>
  Object.fromEntries(
    names.map((n) => {
      const columns = sql.prepare('SELECT * FROM ' + n).columns().map((_, i) => i + 1);
      return [n, sql.prepare('SELECT * FROM ' + n + ' ORDER BY ' + columns.join()).all()];
    }),
  );

test('generated migration files match schema.mjs; legacy files match their steps', () => {
  for (const { path, text } of generated) assert.equal(readFileSync(path, 'utf8'), text, path.pathname);
  for (const m of migrations.filter((m) => m.legacy)) {
    const file = readFileSync(new URL('./migrations/' + m.name + '.sql', import.meta.url), 'utf8');
    assert.equal(file, m.steps.join(';\n') + ';\n', m.name);
  }
  assert.deepEqual(
    migrations.map((m) => m.version),
    migrations.map((_, i) => i + 1),
  );
});

test('fresh database: every table, repeatable, concurrent isolates converge', async () => {
  const sql = new DatabaseSync(':memory:');
  const db = sqliteD1(sql);
  // Two isolates read version 0 and both apply every step.
  const results = await Promise.all([migrate(db, { day: today }), migrate(db, { day: today })]);
  assert.equal(results[0].from, 0);
  assert.equal(await schemaVersion(db), SCHEMA_VERSION);
  assert.deepEqual(userTables(sql), [...Object.keys(tables)].sort());
  const before = dump(sql);
  const again = await migrate(db, { day: today });
  assert.deepEqual(again.applied, []);
  assert.deepEqual(dump(sql), before);
  assert.deepEqual({ ...sql.prepare('SELECT * FROM world_launch').get() }, { id: 1, starts: today });
  // The same steps applied as SQL files (wrangler's path) reach the same state.
  const viaFiles = new DatabaseSync(':memory:');
  for (const m of migrations)
    viaFiles.exec(readFileSync(new URL('./migrations/' + m.name + '.sql', import.meta.url), 'utf8'));
  assert.deepEqual(userTables(viaFiles), userTables(sql));
  assert.equal(viaFiles.prepare('SELECT version FROM app_schema').get().version, SCHEMA_VERSION);
  assert.equal(await schemaVersion(sqliteD1(viaFiles)), SCHEMA_VERSION);
  sql.close();
  viaFiles.close();
});

// --- Synthetic legacy states, from oldest to the production shape before
// this branch. All names, answers and keys are fake.
function snapshotQuestions(student, version, answered) {
  return exercises(student, today, version).map(([question, expected], i) => ({
    question,
    expected,
    answer: i < answered ? expected : null,
    correct: i < answered,
  }));
}
const reading = { id: 'easy-001', level: 'easy', title: 'ת', passage: 'פ', question: 'ש', answer: 'א', response: 'תשובה' };
function legacyPerSetEra(sql, { totals }) {
  // Exactly the lazily created tables of b2bc664 (initWorld, english, gifts).
  for (const name of [
    'daily',
    'practice_plans',
    'world_approvals',
    'world_set_approvals',
    'world_manual_progress',
    'world_launch',
    'english_progress',
    'refreshed_english',
    'game_gifts',
  ])
    sql.exec(tables[name]);
  sql.prepare('INSERT INTO world_launch VALUES (1,?)').run('2026-12-01');
  const days = (n) => Array.from({ length: n }, (_, i) => '2026-1' + (i < 30 ? '1-' + String(i + 1).padStart(2, '0') : '0-01'));
  // Raw totals are split between legacy daily rewards, credited per-set
  // approvals, uncredited reservations (must not count) and manual awards.
  for (const [student, subjects] of Object.entries(totals)) {
    for (const [subject, total] of Object.entries(subjects)) {
      const legacy = Math.min(3, total),
        manual = total > 5 ? 2 : 0,
        sets = total - legacy - manual;
      days(legacy).forEach((day) => sql.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run(student, day, subject));
      for (let i = 0; i < sets; i++)
        sql.prepare('INSERT INTO world_set_approvals VALUES (?,?,?,?,1)').run(student, '2026-12-1' + (i % 10), i, subject);
      sql.prepare('INSERT INTO world_set_approvals VALUES (?,?,?,?,0)').run(student, '2026-11-05', 99, subject);
      if (manual) sql.prepare('INSERT INTO world_manual_progress VALUES (?,?,?)').run(student, subject, manual);
    }
  }
  // Current-day work: a pending partial set, a rejected set and a receipt.
  const pending = { math: snapshotQuestions('beginner', 0, 1), english: [], englishPracticed: [], reading, reviewedSubjects: ['math'] };
  sql.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('beginner', today, 0, '2026-12-21T07:00:00.000Z', 1, JSON.stringify(pending));
  const rejected = { math: snapshotQuestions('advanced', 1, 2), english: [{ index: 3, word: 'ball', hebrew: 'כדור' }], englishPracticed: [3], reading: null, reviewedSubjects: [], rejectedSubjects: ['math'] };
  sql.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced', today, 1, '2026-12-21T07:30:00.000Z', 2, JSON.stringify(rejected));
  sql.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced', today, 0, '2026-12-21T06:00:00.000Z', 4, null);
  // An older day's unreviewed submission stays pending forever.
  const old = { math: snapshotQuestions('advanced', 0, 4), english: [], englishPracticed: [], reading: null, reviewedSubjects: [] };
  sql.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced', '2026-12-18', 0, '2026-12-18T15:00:00.000Z', 4, JSON.stringify(old));
  sql.prepare('INSERT INTO practice_plans VALUES (?,?,?)').run('beginner', '2026-12-10', JSON.stringify({ count: 5, level: 'medium', topics: ['addition'], englishCount: 2 }));
  sql.prepare('INSERT INTO english_progress VALUES (?,?,?,?,?)').run('beginner', 7, 3, '2026-12-20', '2026-12-27');
  sql.prepare('INSERT INTO refreshed_english VALUES (?,?,?,?)').run('advanced', today, 1, JSON.stringify([{ index: 3, word: 'ball', hebrew: 'כדור' }]));
  sql.prepare("INSERT INTO game_gifts VALUES ('beginner.rose','beginner','rose',3,NULL,'advanced',6,1)").run();
  sql.prepare("INSERT INTO game_gifts VALUES ('advanced.crystals','advanced','crystals',2,'advanced',NULL,NULL,NULL)").run();
}
const asymmetric = {
  beginner: { math: 9, english: 10, reading: 11 },
  advanced: { math: 20, english: 21, reading: 10 },
};

for (const [label, totals] of [
  ['9/10/11 and 20/21/10', asymmetric],
  ['zero and single', { beginner: { math: 0, english: 1, reading: 0 }, advanced: { math: 1, english: 0, reading: 2 } }],
]) {
  test('per-set era database upgrades with every row intact: ' + label, async () => {
    const sql = new DatabaseSync(':memory:');
    const db = sqliteD1(sql);
    legacyPerSetEra(sql, { totals });
    const before = dump(sql);
    const ledger = await ledgerProgress(db);
    assert.deepEqual(ledger, totals);
    // The first real request (a game read stays read-only; a worksheet
    // request migrates) upgrades the database.
    assert.deepEqual(await json(db, 'beginner', 'world?game=1'), { student: 'beginner', time: night });
    assert.deepEqual(await json(db, 'beginner', 'game/enter', {}), { student: 'beginner', time: night });
    assert.deepEqual(dump(sql), before, 'the closed game writes nothing');
    const dashboard = await json(db, 'parent', 'parent');
    assert.equal(await schemaVersion(db), SCHEMA_VERSION);
    const after = dump(sql);
    // Every pre-existing row is unchanged. New tables are additive.
    for (const name of Object.keys(before)) assert.deepEqual(after[name], before[name], name);
    assert.deepEqual(dashboard.progress, totals);
    assert.deepEqual(await allProgress(db), totals);
    assert.deepEqual(await auditProgress(db), []);
    // What was approved before earns no game time, however much it was.
    assert.deepEqual(dashboard.today.map((girl) => girl.time), [night, night]);
    assert.deepEqual(
      after.game_time.map((r) => [r.student, r.baseline, r.bonus, r.used, r.since, r.ends]),
      ['advanced', 'beginner'].map((student) => [student, Math.min(...Object.values(totals[student])), 0, 0, null, null]),
    );
    // Raw totals above the cap are kept; the table shows the visual cap and the extra.
    assert.equal(dashboard.worldMax, 20);
    // Pending work, rejection state and the old day's submission survive.
    assert.deepEqual(
      dashboard.reviews.map((r) => [r.student, r.day, r.version]),
      [['advanced', '2026-12-18', 0], ['advanced', today, 1], ['beginner', today, 0]],
    );
    const child = await json(db, 'advanced', 'today');
    assert.equal(child.needsRevision, true);
    const stored = JSON.parse(before.daily.find((r) => r.student === 'advanced' && r.version === 1).details);
    assert.deepEqual(child.answers, stored.math.map((q) => q.answer));
    await give(db, 'advanced');
    const visit = await json(db, 'advanced', 'world?game=1');
    assert.deepEqual(visit.progress, totals.advanced);
    assert.deepEqual(visit.visit, Object.fromEntries(Object.entries(totals.beginner).map(([k, v]) => [k, Math.min(20, v)])));
    assert.deepEqual(visit.gifts.map((g) => [g.id, g.version]), [['advanced.crystals', 2], ['beginner.rose', 3]]);
    // Repeating initialization on a new isolate changes nothing.
    const stable = dump(sql);
    await json(sqliteD1(sql), 'parent', 'parent');
    assert.deepEqual(dump(sql), stable);
    sql.close();
  });
}

test('oldest shapes: migrations 0001–0003 only, or the first daily-reward era', async () => {
  // Wrangler-only installation of the three original files.
  const a = new DatabaseSync(':memory:');
  for (const m of migrations.filter((m) => m.legacy))
    a.exec(readFileSync(new URL('./migrations/' + m.name + '.sql', import.meta.url), 'utf8'));
  a.prepare('INSERT INTO submissions VALUES (1,?,?,?,?,?)').run('beginner', '2026-11-01', '[]', 0, 0);
  const keep = dump(a);
  await json(sqliteD1(a), 'beginner', 'today');
  assert.deepEqual(dump(a, ['submissions', 'practice_plans']), { submissions: keep.submissions, practice_plans: keep.practice_plans });
  assert.equal(await schemaVersion(sqliteD1(a)), SCHEMA_VERSION);
  // Daily-reward era: tables created without CHECK constraints, before
  // world_set_approvals existed. The reservation step runs once.
  const b = new DatabaseSync(':memory:');
  b.exec(`CREATE TABLE daily (student TEXT, day TEXT, version INTEGER, submitted TEXT, score INTEGER, details TEXT, PRIMARY KEY(student,day,version));
    CREATE TABLE world_approvals (student TEXT, day TEXT, subject TEXT, PRIMARY KEY(student,day,subject));
    CREATE TABLE world_launch (id INTEGER PRIMARY KEY, starts TEXT);
    INSERT INTO world_launch VALUES (1,'2026-12-01')`);
  const legacy = { math: snapshotQuestions('advanced', 0, 4), english: [], englishPracticed: [], reading: null };
  b.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced', today, 0, '2026-12-21T06:00:00.000Z', 4, JSON.stringify(legacy));
  for (const subject of ['math', 'english']) b.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run('advanced', today, subject);
  b.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run('advanced', '2026-12-05', 'math');
  const db = sqliteD1(b);
  assert.deepEqual((await json(db, 'advanced', 'world?game=1')).time, night);
  await give(db, 'advanced');
  assert.deepEqual((await json(db, 'advanced', 'world?game=1')).progress, { math: 2, english: 1, reading: 0 });
  // The reviewed legacy subjects are reserved, not credited a second time.
  assert.deepEqual(
    b.prepare('SELECT subject,credited FROM world_set_approvals ORDER BY subject').all().map((r) => [r.subject, r.credited]),
    [['english', 0], ['math', 0]],
  );
  assert.deepEqual((await json(db, 'advanced', 'world')).progress, { math: 2, english: 1, reading: 0 });
  assert.deepEqual(await auditProgress(db), []);
  a.close();
  b.close();
});

test('counters follow every ledger change, including writes from an older Worker during rollout', async () => {
  const sql = new DatabaseSync(':memory:');
  const db = sqliteD1(sql);
  legacyPerSetEra(sql, { totals: asymmetric });
  await migrate(db, { day: today });
  // An isolate still running b2bc664 writes the ledgers directly.
  sql.prepare("INSERT INTO world_set_approvals VALUES ('beginner','2026-12-21',5,'math',1)").run();
  sql.prepare("INSERT INTO world_manual_progress VALUES ('advanced','reading',1) ON CONFLICT(student,subject) DO UPDATE SET count=count+1").run();
  sql.prepare("INSERT OR IGNORE INTO world_set_approvals VALUES ('beginner','2026-12-21',5,'math',1)").run();
  // Manual repair paths also stay exact.
  sql.prepare("UPDATE world_set_approvals SET credited=1 WHERE student='advanced' AND version=99 AND subject='math'").run();
  sql.prepare("DELETE FROM world_approvals WHERE student='beginner' AND subject='english' AND day='2026-11-01'").run();
  sql.prepare("UPDATE world_set_approvals SET credited=0 WHERE student='advanced' AND version=99 AND subject='math'").run();
  assert.deepEqual(await auditProgress(db), []);
  const p = await allProgress(db);
  assert.equal(p.beginner.math, 10);
  assert.equal(p.beginner.english, 9);
  assert.equal(p.advanced.reading, 11);
  sql.close();
});

test('a failed migration rolls back completely and is retried by the next isolate', async () => {
  const sql = new DatabaseSync(':memory:');
  const real = sqliteD1(sql);
  legacyPerSetEra(sql, { totals: asymmetric });
  const before = dump(sql);
  let fail = true;
  const flaky = {
    ...real,
    prepare(text) {
      if (fail && text.includes('world_progress_set_credit')) {
        const broken = real.prepare('SELECT RAISE(ABORT, ?)').bind('simulated D1 failure');
        return { ...broken, bind: () => broken };
      }
      return real.prepare(text);
    },
  };
  // RAISE outside a trigger is itself an error, which is the point.
  await assert.rejects(migrate(flaky, { day: today }));
  assert.equal(await schemaVersion(real), 4, 'migrations 1–4 committed, 5 rolled back');
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='world_progress'").get().n, 0);
  assert.deepEqual(dump(sql, Object.keys(before)), before);
  // The world stays closed in between, and says so instead of failing.
  assert.deepEqual(await json(real, 'advanced', 'world?game=1'), { student: 'advanced', time: night });
  fail = false;
  await migrate(flaky, { day: today });
  assert.equal(await schemaVersion(real), SCHEMA_VERSION);
  assert.deepEqual(await auditProgress(real), []);
  await give(real, 'advanced');
  assert.deepEqual((await json(real, 'advanced', 'world?game=1')).progress, asymmetric.advanced);
  sql.close();
});

test('unreadable snapshots, plans and English sets are reported and never overwritten or pruned', async (t) => {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  const db = sqliteD1(sql);
  legacyPerSetEra(sql, { totals: asymmetric });
  const warn = t.mock.method(console, 'warn', () => {});
  const broken = '{"math":[{"question":"1 + 1"';
  sql.prepare("UPDATE daily SET details=? WHERE student='advanced' AND day='2026-12-18'").run(broken);
  sql.prepare("UPDATE daily SET details=? WHERE student='beginner' AND day=?").run('{"math":"oops"}', today);
  sql.prepare("UPDATE practice_plans SET plan='not json'").run();
  sql.prepare("UPDATE refreshed_english SET words='[{\"index\":9999}]'").run();
  const keep = dump(sql, ['daily', 'practice_plans', 'refreshed_english']);
  const dashboard = await json(db, 'parent', 'parent');
  assert.deepEqual(
    dashboard.reviews.filter((r) => r.damaged).map((r) => [r.student, r.day]),
    [['advanced', '2026-12-18'], ['beginner', today]],
  );
  // The damaged practice plan falls back to the default plan.
  assert.equal(dashboard.practice.plans.find((p) => p.student === 'beginner').count, 3);
  const child = await json(db, 'beginner', 'today');
  assert.equal(child.damaged, true);
  assert.equal(child.questions.length, 3);
  const submit = await send(db, 'beginner', 'submit', { day: today, version: 0, answers: [1, 2, 3], readingAnswer: 'x' });
  assert.equal(submit.status, 409);
  const approve = await send(db, 'parent', 'parent/approve', { student: 'beginner', day: today, version: 0, submitted: child.submitted, subject: 'math' });
  assert.equal(approve.status, 409);
  assert.equal((await json(db, 'beginner', 'world')).version, 0);
  // Advanced's refreshed set is unreadable, so the regular queue is shown.
  assert((await json(db, 'advanced', 'today')).english.length >= 0);
  // The next day's pruning keeps every damaged row; other children work.
  const tomorrow = new Date('2026-12-22T08:00:00Z');
  await json(db, 'advanced', 'today', undefined, tomorrow);
  await json(db, 'beginner', 'world?game=1', undefined, tomorrow);
  const after = dump(sql, ['daily', 'practice_plans', 'refreshed_english']);
  for (const row of keep.daily.filter((r) => r.details === broken || r.details === '{"math":"oops"}'))
    assert(after.daily.some((r) => r.details === row.details && r.day === row.day));
  assert.deepEqual(after.practice_plans, keep.practice_plans);
  assert.deepEqual(after.refreshed_english, keep.refreshed_english);
  assert(warn.mock.callCount() > 0);
});

test('rehearsal script on an exported copy: passes when intact, reports a damaged ledger', async () => {
  const { rehearse } = await import('./scripts/rehearse-migration.mjs');
  const sql = new DatabaseSync(':memory:');
  legacyPerSetEra(sql, { totals: asymmetric });
  // A minimal SQL export, as `wrangler d1 export` produces (schema + rows).
  const quote = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replaceAll("'", "''") + "'");
  const exportSql = (sql) =>
    [
      ...sql
        .prepare("SELECT name, sql FROM sqlite_master WHERE type='table'")
        .all()
        .flatMap(({ name, sql: create }) => [
          create + ';',
          ...sql.prepare('SELECT * FROM ' + name).all().map((row) => 'INSERT INTO ' + name + ' VALUES (' + Object.values(row).map(quote).join(',') + ');'),
        ]),
      ...sql.prepare("SELECT sql FROM sqlite_master WHERE type IN ('index','trigger') AND sql IS NOT NULL").all().map((row) => row.sql + ';'),
    ].join('\n');
  const report = await rehearse(exportSql(sql), today);
  assert.equal(report.ok, true, JSON.stringify(report));
  assert.deepEqual([report.from, report.to], [0, SCHEMA_VERSION]);
  assert.deepEqual(report.counters, asymmetric);
  assert.deepEqual(report.minutes, { beginner: 0, advanced: 0 });
  assert.equal(report.rows.world_set_approvals > 0, true);
  // A dump whose history predates the recorded launch day would lose rows:
  // the rehearsal must say so rather than pass silently.
  sql.prepare("UPDATE world_launch SET starts='2026-12-20'").run();
  const flagged = await rehearse(exportSql(sql), today);
  assert.equal(flagged.ok, false);
  assert.deepEqual(flagged.changed, [{ table: 'daily', missingOrChanged: 1 }]);
  sql.close();
  // The database as it is before the newest migration: that the number of its
  // version changes is no damage, and a minute that was earned may be there.
  const last = migrations.at(-1),
    lately = new DatabaseSync(':memory:');
  for (const m of migrations.slice(0, -1)) lately.exec(readFileSync(new URL('./migrations/' + m.name + '.sql', import.meta.url), 'utf8'));
  lately.exec("INSERT INTO world_manual_progress VALUES ('advanced','math',14),('advanced','english',12),('advanced','reading',13); UPDATE game_time SET bonus=2 WHERE student='advanced'");
  const step = await rehearse(exportSql(lately), today);
  assert.equal(step.ok, true, JSON.stringify(step));
  assert.deepEqual([step.from, step.to, step.applied, step.changed], [last.version - 1, SCHEMA_VERSION, [last.name], []]);
  assert.deepEqual([step.counters.advanced, step.minutes], [{ math: 14, english: 12, reading: 13 }, { beginner: 0, advanced: 70 }]);
  lately.close();
});
