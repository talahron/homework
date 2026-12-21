// Local/test subset of D1. Each batch runs synchronously on one SQLite
// connection so another request cannot interleave statements in it.
export function sqliteD1(database, onWrite = () => {}) {
  const execute = Symbol('execute');
  return {
    prepare(sql) {
      const stmt = database.prepare(sql);
      function bind(...args) {
        function run() {
          if (stmt.columns().length) {
            return { success: true, results: stmt.all(...args), meta: { changes: 0 } };
          }
          onWrite();
          const { changes, lastInsertRowid } = stmt.run(...args);
          return { success: true, results: [], meta: { changes, last_row_id: lastInsertRowid } };
        }
        return {
          bind,
          [execute]: run,
          run: async () => run(),
          all: async () => run(),
          first: async () => stmt.get(...args) ?? null,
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
