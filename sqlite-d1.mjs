// Local/test subset of D1. Each batch runs synchronously on one SQLite
// connection so another request cannot interleave statements in it.
//
// Fidelity notes (checked against workerd's local D1 in scripts/workerd):
// - Statements are compiled when they run, as in D1, so a batch may create a
//   table and use it in a later statement.
// - meta.changes counts every row changed by the statement, including rows
//   changed by triggers, as D1 does. Callers compare it with zero only.
// - A batch is one transaction. A conditional statement that changes zero
//   rows is not an error and does not roll the batch back.
export function sqliteD1(database, onWrite = () => {}) {
  const execute = Symbol('execute');
  const total = () => database.prepare('SELECT total_changes() AS n').get().n;
  return {
    prepare(sql) {
      function bind(...args) {
        function run() {
          const stmt = database.prepare(sql);
          if (stmt.columns().length) {
            return { success: true, results: stmt.all(...args), meta: { changes: 0 } };
          }
          onWrite();
          const before = total();
          const { lastInsertRowid } = stmt.run(...args);
          return { success: true, results: [], meta: { changes: total() - before, last_row_id: lastInsertRowid } };
        }
        return {
          bind,
          [execute]: run,
          run: async () => run(),
          all: async () => run(),
          first: async () => database.prepare(sql).get(...args) ?? null,
        };
      }
      return bind();
    },
    async batch(statements) {
      database.exec('BEGIN');
      try {
        const results = statements.map(statement => statement[execute]());
        database.exec('COMMIT');
        return results;
      } catch (error) {
        if (database.isTransaction) database.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
