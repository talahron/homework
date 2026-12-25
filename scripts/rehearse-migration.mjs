// Rehearse the schema upgrade on a local copy of a database, before merging.
//
//   npx wrangler d1 export homework-demo --remote --output backup.sql   (run by the owner)
//   node scripts/rehearse-migration.mjs backup.sql [YYYY-MM-DD]
//
// Loads the SQL export into an in-memory SQLite database, runs exactly the
// migrations the Worker will run, and checks that every pre-existing row is
// unchanged (but for the number of the version), that the progress counters
// equal the original ledger totals, and that both children start game time with
// 0 minutes. Prints only counts and totals, never homework content or keys.
// The export file contains family data: keep it out of the repository.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sqliteD1 } from '../sqlite-d1.mjs';
import { migrate, schemaVersion, SCHEMA_VERSION } from '../schema.mjs';
import { allProgress, auditProgress, ledgerProgress } from '../world.mjs';
import { timeLeft, timeRows } from '../game-time.mjs';

function tablesOf(sql) {
  return sql
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'")
    .all()
    .map((r) => r.name);
}
function fingerprint(sql, table) {
  const rows = sql.prepare('SELECT * FROM "' + table.replaceAll('"', '""') + '"').all();
  return rows.map((r) => JSON.stringify(Object.values(r))).sort();
}

export async function rehearse(dump, day) {
  const sql = new DatabaseSync(':memory:');
  try {
    sql.exec(dump);
    const db = sqliteD1(sql);
    const tables = tablesOf(sql);
    const before = Object.fromEntries(tables.map((t) => [t, fingerprint(sql, t)]));
    const ledger = tables.includes('world_approvals') ? await ledgerProgress(db, {
      sets: tables.includes('world_set_approvals'),
      manual: tables.includes('world_manual_progress'),
    }) : null;
    const from = await schemaVersion(db);
    const result = await migrate(db, { day });
    const changed = [];
    for (const table of tables) {
      // Its one row is the number of the version, which has to change.
      if (table === 'app_schema') continue;
      const after = fingerprint(sql, table);
      // Rows may be added (reservations, launch day); none may change or vanish.
      const kept = new Set(after);
      const lost = before[table].filter((row) => !kept.has(row)).length;
      if (lost) changed.push({ table, missingOrChanged: lost });
    }
    const counters = await allProgress(db),
      played = await timeRows(db),
      now = new Date(),
      minutes = Object.fromEntries(Object.entries(counters).map(([child, progress]) => [child, timeLeft(played[child], progress, now).left / 60000]));
    return {
      from,
      to: result.to,
      applied: result.applied,
      rows: Object.fromEntries(tables.map((t) => [t, before[t].length])),
      changed,
      ledger,
      counters,
      minutes,
      mismatches: await auditProgress(db),
      ok:
        result.to === SCHEMA_VERSION &&
        !changed.length &&
        !(await auditProgress(db)).length &&
        (!ledger || JSON.stringify(ledger) === JSON.stringify(counters)) &&
        (from >= 7 || Object.values(minutes).every((n) => n === 0)),
    };
  } finally {
    sql.close();
  }
}

if (import.meta.main) {
  const [file, day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem' }).format(new Date())] =
    process.argv.slice(2);
  if (!file) {
    console.error('Usage: node scripts/rehearse-migration.mjs backup.sql [YYYY-MM-DD]');
    process.exit(2);
  }
  const report = await rehearse(readFileSync(file, 'utf8'), day);
  console.log(JSON.stringify(report, null, 2));
  console.log(report.ok ? 'Rehearsal passed: no row changed, counters equal the ledgers' + (report.from < 7 ? ', no game time for the past.' : '.') : 'Rehearsal FAILED.');
  process.exit(report.ok ? 0 : 1);
}
