// Single source of truth for the D1 schema.
//
// Every table, trigger and one-time data step is listed here once, in order.
// The same list is used in three places:
//   1. migrate() applies the pending steps at runtime, the first time a
//      Worker isolate handles a worksheet or parent request;
//   2. scripts/schema.mjs writes migrations/NNNN_*.sql for audit and for
//      `wrangler d1 migrations apply` (both paths converge on one version);
//   3. migrations.test.mjs upgrades fresh and legacy synthetic databases.
//
// Rules for a new migration (see docs/architecture-improvements.md):
//   - append only; never edit or reorder a released step;
//   - every statement must be safe to repeat (IF NOT EXISTS, OR IGNORE,
//     recompute-from-ledger), because two isolates can race the same step and
//     `wrangler d1 migrations apply` may run after the Worker already did;
//   - never delete or rewrite persisted family data to simplify a step;
//   - a step that cannot be made repeatable (e.g. ALTER TABLE ADD COLUMN)
//     must first check the live schema in code, and must be tested both ways.
export const SUBJECT_CHECK = "CHECK(subject IN ('math','english','reading'))";
const STUDENT_CHECK = "CHECK(student IN ('beginner','advanced'))";

export const tables = Object.freeze({
  submissions: `CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY,
  profile TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  answers TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL
)`,
  daily: `CREATE TABLE IF NOT EXISTS daily (
  student TEXT NOT NULL,
  day TEXT NOT NULL,
  version INTEGER NOT NULL,
  submitted TEXT,
  score INTEGER,
  details TEXT,
  PRIMARY KEY(student, day, version)
)`,
  practice_plans: `CREATE TABLE IF NOT EXISTS practice_plans (
  student TEXT NOT NULL,
  starts TEXT NOT NULL,
  plan TEXT NOT NULL,
  PRIMARY KEY(student, starts)
)`,
  // Legacy once-a-day rewards. Read only; kept forever as part of the total.
  world_approvals: `CREATE TABLE IF NOT EXISTS world_approvals (student TEXT NOT NULL, day TEXT NOT NULL, subject TEXT NOT NULL ${SUBJECT_CHECK}, PRIMARY KEY(student,day,subject))`,
  // One row per approved (set, subject). credited=0 reserves a legacy reward.
  world_set_approvals: `CREATE TABLE IF NOT EXISTS world_set_approvals (student TEXT NOT NULL, day TEXT NOT NULL, version INTEGER NOT NULL, subject TEXT NOT NULL ${SUBJECT_CHECK}, credited INTEGER NOT NULL CHECK(credited IN (0,1)), PRIMARY KEY(student,day,version,subject))`,
  // Six aggregate counters of parent +1 awards.
  world_manual_progress: `CREATE TABLE IF NOT EXISTS world_manual_progress (student TEXT NOT NULL, subject TEXT NOT NULL ${SUBJECT_CHECK}, count INTEGER NOT NULL CHECK(count>0), PRIMARY KEY(student,subject))`,
  world_launch: 'CREATE TABLE IF NOT EXISTS world_launch (id INTEGER PRIMARY KEY CHECK(id=1), starts TEXT NOT NULL)',
  english_progress: 'CREATE TABLE IF NOT EXISTS english_progress (student TEXT NOT NULL, word_index INTEGER NOT NULL, repetitions INTEGER NOT NULL, last_seen TEXT NOT NULL, next_due TEXT NOT NULL, PRIMARY KEY(student,word_index))',
  refreshed_english: 'CREATE TABLE IF NOT EXISTS refreshed_english (student TEXT PRIMARY KEY, day TEXT NOT NULL, version INTEGER NOT NULL, words TEXT NOT NULL)',
  // The player can hold only one item. SQLite allows multiple NULLs in a
  // UNIQUE column. No history, text, credentials or gameplay traces are kept.
  game_gifts: `CREATE TABLE IF NOT EXISTS game_gifts (
 id TEXT PRIMARY KEY NOT NULL,
 creator TEXT NOT NULL CHECK(creator IN ('beginner','advanced')),
 source TEXT NOT NULL,
 version INTEGER NOT NULL CHECK(version>0),
 holder TEXT UNIQUE CHECK(holder IN ('beginner','advanced')),
 island TEXT CHECK(island IN ('beginner','advanced')),
 x REAL, z REAL,
 CHECK(id=creator||'.'||source),
 CHECK((holder IS NOT NULL AND island IS NULL AND x IS NULL AND z IS NULL)
    OR (holder IS NULL AND island IS NOT NULL AND x IS NOT NULL AND z IS NOT NULL))
)`,
  // Derived counter of every approval reward (legacy daily + credited set
  // approvals). Maintained only by the triggers below, inside the same SQLite
  // transaction as the ledger write, whichever Worker version performs it.
  world_progress: `CREATE TABLE IF NOT EXISTS world_progress (student TEXT NOT NULL, subject TEXT NOT NULL ${SUBJECT_CHECK}, earned INTEGER NOT NULL CHECK(earned>=0), PRIMARY KEY(student,subject))`,
  // Idempotency keys for parent commands. A retried command ID is a no-op.
  // Rows are retained for a short window only (see COMMAND_RETENTION_DAYS).
  parent_commands: `CREATE TABLE IF NOT EXISTS parent_commands (
 id TEXT PRIMARY KEY NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('manual','new-set')),
 student TEXT NOT NULL ${STUDENT_CHECK},
 subject TEXT CHECK(subject IS NULL OR subject IN ('math','english','reading')),
 day TEXT NOT NULL,
 version INTEGER,
 CHECK((kind='manual' AND subject IS NOT NULL) OR (kind='new-set' AND subject IS NULL))
)`,
  // Earned game time, one row per child. A full series of approvals (math,
  // English and Hebrew) is worth one part of five minutes. The parts she has
  // not spent yet follow from this row and her raw totals:
  //   min(math, english, reading) - baseline + bonus - used
  // baseline: the series approved before game time existed. used: the parts
  // already handed to a visit. A visit runs from since to ends by the server's
  // clock, in milliseconds; path (0-1) is where its sun stood at since.
  game_time: `CREATE TABLE IF NOT EXISTS game_time (
 student TEXT PRIMARY KEY NOT NULL ${STUDENT_CHECK},
 baseline INTEGER NOT NULL CHECK(baseline>=0),
 bonus INTEGER NOT NULL DEFAULT 0 CHECK(bonus>=0),
 used INTEGER NOT NULL DEFAULT 0 CHECK(used>=0),
 since INTEGER,
 ends INTEGER,
 path REAL NOT NULL DEFAULT 0,
 CHECK((since IS NULL)=(ends IS NULL))
)`,
  // Idempotency keys of the parent's five bonus minutes, kept as briefly as
  // the other command keys. They are no part of the learning record.
  game_bonus: `CREATE TABLE IF NOT EXISTS game_bonus (id TEXT PRIMARY KEY NOT NULL, student TEXT NOT NULL ${STUDENT_CHECK}, day TEXT NOT NULL)`,
  // The voice bubble that waits for a child: at most one each, so never more
  // than two rows. Only she can read the recording, and it is deleted as soon
  // as she has heard it to the end.
  voice_bubbles: `CREATE TABLE IF NOT EXISTS voice_bubbles (
 recipient TEXT PRIMARY KEY NOT NULL CHECK(recipient IN ('beginner','advanced')),
 id TEXT NOT NULL CHECK(length(id) BETWEEN 16 AND 64),
 audio BLOB NOT NULL CHECK(typeof(audio)='blob' AND length(audio) BETWEEN 1 AND 49152)
)`,
  // Keys of the bubbles that were delivered, kept as briefly as the other
  // command keys. They say nothing about a recording.
  voice_receipts: `CREATE TABLE IF NOT EXISTS voice_receipts (id TEXT PRIMARY KEY NOT NULL, student TEXT NOT NULL ${STUDENT_CHECK}, day TEXT NOT NULL)`,
  app_schema: 'CREATE TABLE IF NOT EXISTS app_schema (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL CHECK(version>=0))',
});

export const COMMAND_RETENTION_DAYS = 7;

// Recompute counters from the ledgers. Exact, so repeating it is harmless.
const recomputeProgress = `INSERT OR REPLACE INTO world_progress(student,subject,earned)
  SELECT student,subject,COUNT(*) FROM (
    SELECT student,subject FROM world_approvals
    UNION ALL SELECT student,subject FROM world_set_approvals WHERE credited=1
  ) GROUP BY student,subject`;
const add = (row) => `INSERT INTO world_progress(student,subject,earned) VALUES (${row}.student,${row}.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET earned=earned+1`;
const remove = (row) => `UPDATE world_progress SET earned=MAX(0,earned-1) WHERE student=${row}.student AND subject=${row}.subject`;
// The full series of the child that `row` (a table or its alias) stands for:
// the smallest of her three raw totals, approvals and parent +1 together.
export const fullSeries = (row) => `MIN(${['math', 'english', 'reading']
  .map(
    (subject) => `COALESCE((SELECT earned FROM world_progress WHERE student=${row}.student AND subject='${subject}'),0)
    +COALESCE((SELECT count FROM world_manual_progress WHERE student=${row}.student AND subject='${subject}'),0)`,
  )
  .join(',\n    ')})`;
const trigger = (name, event, table, when, body) =>
  `CREATE TRIGGER IF NOT EXISTS ${name} ${event} ON ${table}${when ? ' WHEN ' + when : ''}
BEGIN
  ${body};
END`;

// Each step is a SQL string, or {sql, args, file} where args name runtime
// context values and file is the equivalent literal for the .sql export.
export const migrations = Object.freeze([
  // 0001–0003 predate this module. Their SQL files are kept byte-for-byte.
  { version: 1, name: '0001_submissions', legacy: true, steps: [tables.submissions] },
  { version: 2, name: '0002_daily', legacy: true, steps: [tables.daily] },
  { version: 3, name: '0003_practice_plans', legacy: true, steps: [tables.practice_plans] },
  {
    version: 4,
    name: '0004_world_english_gifts',
    steps: [
      tables.world_approvals,
      tables.world_set_approvals,
      tables.world_manual_progress,
      tables.world_launch,
      tables.english_progress,
      tables.refreshed_english,
      tables.game_gifts,
      // A previously reviewed, still-open subject already earned its legacy
      // daily reward. Reserve that exact set key (credited=0) once.
      `INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited)
  SELECT d.student,d.day,d.version,a.subject,0 FROM daily d JOIN world_approvals a
    ON a.student=d.student AND a.day=d.day
  WHERE d.details IS NOT NULL AND d.submitted IS NOT NULL
    AND CASE WHEN json_valid(d.details) THEN
      json_type(d.details,'$.reviewedSubjects') IS NULL OR EXISTS
        (SELECT 1 FROM json_each(d.details,'$.reviewedSubjects') WHERE value=a.subject)
    ELSE 0 END`,
      {
        sql: 'INSERT OR IGNORE INTO world_launch (id,starts) VALUES (1,?)',
        args: ['day'],
        file: "INSERT OR IGNORE INTO world_launch (id,starts) VALUES (1,date('now'))",
      },
      // The owner asked for history before the first live use to be removed.
      // Once world_launch exists this matches nothing; it never widens.
      'DELETE FROM daily WHERE day < (SELECT starts FROM world_launch WHERE id=1)',
    ],
  },
  {
    version: 5,
    name: '0005_progress_counters',
    steps: [
      tables.world_progress,
      // Current code only ever inserts credited approvals. The delete and
      // update triggers keep the counter exact under manual repair as well.
      trigger('world_progress_legacy_insert', 'AFTER INSERT', 'world_approvals', '', add('NEW')),
      trigger('world_progress_legacy_delete', 'AFTER DELETE', 'world_approvals', '', remove('OLD')),
      trigger('world_progress_set_insert', 'AFTER INSERT', 'world_set_approvals', 'NEW.credited=1', add('NEW')),
      trigger('world_progress_set_delete', 'AFTER DELETE', 'world_set_approvals', 'OLD.credited=1', remove('OLD')),
      trigger('world_progress_set_uncredit', 'AFTER UPDATE OF credited', 'world_set_approvals', 'OLD.credited=1 AND NEW.credited IS NOT 1', remove('OLD')),
      trigger('world_progress_set_credit', 'AFTER UPDATE OF credited', 'world_set_approvals', 'OLD.credited IS NOT 1 AND NEW.credited=1', add('NEW')),
      // Backfill in the same transaction as the triggers: no gap, no double count.
      recomputeProgress,
    ],
  },
  {
    version: 6,
    name: '0006_parent_commands',
    steps: [
      tables.parent_commands,
      'CREATE INDEX IF NOT EXISTS parent_commands_day ON parent_commands(day)',
      // A manual award is recorded by inserting its command. A repeated command
      // ID inserts nothing, so a retried request can never award twice.
      trigger(
        'parent_commands_manual',
        'AFTER INSERT',
        'parent_commands',
        "NEW.kind='manual'",
        `INSERT INTO world_manual_progress(student,subject,count) VALUES (NEW.student,NEW.subject,1)
    ON CONFLICT(student,subject) DO UPDATE SET count=count+1`,
      ),
    ],
  },
  {
    version: 7,
    name: '0007_game_time',
    steps: [
      tables.game_time,
      tables.game_bonus,
      trigger('game_bonus_minutes', 'AFTER INSERT', 'game_bonus', '', 'UPDATE game_time SET bonus=bonus+1 WHERE student=NEW.student'),
      // The rollout baseline. Whatever was approved until now earned its place
      // in the world, not game time; only the first run of this step counts.
      `INSERT OR IGNORE INTO game_time(student,baseline)
  SELECT child.student,${fullSeries('child')}
  FROM (SELECT 'beginner' AS student UNION ALL SELECT 'advanced') AS child`,
    ],
  },
  {
    version: 8,
    name: '0008_voice_bubbles',
    steps: [
      tables.voice_bubbles,
      // Whether a bubble waits is asked with every look at the world. This
      // index answers it, so those looks never open a recording.
      'CREATE INDEX IF NOT EXISTS voice_bubbles_signs ON voice_bubbles(recipient,id)',
      tables.voice_receipts,
      'CREATE INDEX IF NOT EXISTS voice_receipts_day ON voice_receipts(day)',
    ],
  },
]);
export const SCHEMA_VERSION = migrations.at(-1).version;

const sqlOf = (step) => (typeof step === 'string' ? step : step.sql);
export async function runBatch(db, statements) {
  if (typeof db.batch === 'function') return db.batch(statements);
  const results = [];
  for (const statement of statements) results.push(await statement.run());
  return results;
}
export const changes = (result) => Number(result?.meta?.changes ?? result?.changes ?? 0);

export async function schemaVersion(db) {
  try {
    const row = await db.prepare('SELECT version FROM app_schema WHERE id=1').first();
    return row ? Number(row.version) : 0;
  } catch (error) {
    // Distinguish a database that predates app_schema from a failed read.
    const known = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_schema'").first();
    if (known) throw error;
    return 0;
  }
}

// Apply pending migrations. Each migration and its version bump commit in one
// D1 batch (a SQLite transaction): either all of it applies or none of it.
export async function migrate(db, context) {
  const from = await schemaVersion(db);
  if (from >= SCHEMA_VERSION) return { from, to: from, applied: [] };
  const applied = [];
  for (const migration of migrations) {
    if (migration.version <= from) continue;
    const statements = [tables.app_schema, 'INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0)', ...migration.steps].map(
      (step) => {
        const statement = db.prepare(sqlOf(step));
        const args = (typeof step === 'object' && step.args) || [];
        if (args.some((name) => context?.[name] === undefined)) throw Error('Missing migration context');
        return args.length ? statement.bind(...args.map((name) => context[name])) : statement;
      },
    );
    statements.push(
      db.prepare('UPDATE app_schema SET version=? WHERE id=1 AND version<?').bind(migration.version, migration.version),
    );
    await runBatch(db, statements);
    applied.push(migration.name);
  }
  return { from, to: await schemaVersion(db), applied };
}

// SQL text for migrations/NNNN_name.sql. The legacy files are not regenerated.
export function migrationFile(migration) {
  const steps = migration.steps.map((step) => (typeof step === 'string' ? step : step.file));
  return [
    '-- Generated from schema.mjs by `node scripts/schema.mjs --write`. Do not edit by hand.',
    '-- Every statement is repeatable; the Worker applies the same steps at runtime.',
    tables.app_schema + ';',
    'INSERT OR IGNORE INTO app_schema (id,version) VALUES (1,0);',
    ...steps.map((sql) => sql + ';'),
    `UPDATE app_schema SET version=${migration.version} WHERE id=1 AND version<${migration.version};`,
    '',
  ].join('\n');
}
