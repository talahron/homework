// What stands in for the server in these previews: a database in memory, the
// real Worker code in front of it, and a clock that can go faster. All data is
// invented, and all of it is forgotten with the page.
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { handleApi } from '../../../app.mjs';
import { sqliteD1 } from '../../../sqlite-d1.mjs';

export const names = { advanced: 'שקד', beginner: 'יובל' };
// Links that open nothing anywhere else.
export const links = { advanced: 'a'.repeat(64), beginner: 'b'.repeat(64), parent: 'c'.repeat(64) };

// One clock for all pages.
const real = () => performance.timeOrigin + performance.now();
let mark = { real: real(), here: Date.now(), speed: 1 };
export const now = () => Math.round(mark.here + (real() - mark.real) * mark.speed);
export const setClock = (here, speed = mark.speed) => (mark = { real: real(), here, speed });

// As much of node:sqlite as sqlite-d1.mjs needs.
function database(engine) {
  let open = false;
  const use = (sql, work) => {
    const statement = engine.prepare(sql);
    try {
      return work(statement);
    } finally {
      statement.free();
    }
  };
  const all = (sql, args) =>
    use(sql, (statement) => {
      const rows = [];
      statement.bind(args);
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    });
  return {
    prepare: (sql) => ({
      columns: () => use(sql, (statement) => statement.getColumnNames()),
      all: (...args) => all(sql, args),
      get: (...args) => all(sql, args)[0],
      run: (...args) => ({ lastInsertRowid: all(sql, args).length }),
    }),
    exec(sql) {
      engine.exec(sql);
      open = sql === 'BEGIN';
    },
    get isTransaction() {
      return open;
    },
  };
}
const sha256 = async (text) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

// `learned` says how much both know on the day this version goes live, and
// `parts` how many times five minutes a parent has given them since.
export async function openHouse(learned, parts = 0) {
  try {
    for (const key of Object.keys(localStorage)) localStorage.removeItem(key);
  } catch {}
  const { Database } = await initSqlJs(),
    store = database(new Database()),
    db = sqliteD1(store),
    keys = Object.fromEntries(await Promise.all(Object.entries(links).map(async ([role, key]) => [await sha256(key), role])));
  // What a page of the family asks, the Worker code answers.
  const ask = async (path, { method = 'GET', headers, body } = {}) => handleApi(new Request(new URL(path, 'https://preview.invalid'), { method, headers, body }), db, new Date(now()), keys);
  const as = (role, path, body) => ask(path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + links[role] }, body: body && JSON.stringify(body) }).then((r) => r.json());
  // The first question makes the tables. What both have learned until today is
  // progress but no game time.
  await as('parent', '/api/parent');
  for (const [student, n] of Object.entries(learned)) {
    for (const subject of ['math', 'english', 'reading']) store.prepare('INSERT INTO world_manual_progress(student,subject,count) VALUES (?,?,?)').run(student, subject, n);
    store.prepare('UPDATE game_time SET baseline=?,bonus=? WHERE student=?').run(n, parts, student);
  }
  return { ask, as, store };
}
