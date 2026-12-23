// The page around the real pages: a database in memory, the real Worker code
// in front of it, and a clock that can go faster. All data is invented.
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { handleApi } from '../../../app.mjs';
import { sqliteD1 } from '../../../sqlite-d1.mjs';

const $ = (id) => document.getElementById(id);
const names = { advanced: 'שקד', beginner: 'יובל' };
// Links that open nothing anywhere else.
const links = { advanced: 'a'.repeat(64), beginner: 'b'.repeat(64), parent: 'c'.repeat(64) };
const minute = 60000;

// One clock for all three pages.
const real = () => performance.timeOrigin + performance.now();
let mark = { real: real(), here: Date.now(), speed: 1 };
const now = () => Math.round(mark.here + (real() - mark.real) * mark.speed);
const set = (here, speed = mark.speed) => (mark = { real: real(), here, speed });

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

let db, keys, store;
// What a page of the family asks, the Worker code answers.
async function ask(path, { method = 'GET', headers, body } = {}) {
  return handleApi(new Request(new URL(path, 'https://preview.invalid'), { method, headers, body }), db, new Date(now()), keys);
}
const as = (role, path, body) =>
  ask(path, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + links[role] }, body: body && JSON.stringify(body) }).then((r) => r.json());

const frame = { child: $('childPage'), parent: $('parentPage') };
let child = 'advanced',
  time = { left: 0, running: false };
// A page that looks again hears at once what the other one has done.
function look(who) {
  try {
    frame[who].contentDocument.dispatchEvent(new Event('visibilitychange'));
  } catch {}
}
async function tell() {
  ({ time } = await as(child, '/api/world?game=1'));
  const name = names[child];
  $('hint').textContent = time.running
    ? time.left > 1.6 * minute
      ? 'העולם של ' + name + ' ער. השמש למעלה הולכת לאט עד סוף הזמן.'
      : 'עוד מעט שוקעת השמש, והעולם הולך לישון.'
    : time.left
      ? 'ל' + name + ' יש ' + Math.round(time.left / minute) + ' דקות. לחיצה על הציור פותחת את העולם.'
      : 'העולם של ' + name + ' ישן. אצל ההורה: ‎+1 בחשבון, באנגלית ובשפה יעירו אותו.';
  $('evening').disabled = !time.running || time.left <= 1.6 * minute;
}
window.preview = {
  now,
  async answer(path, init) {
    await new Promise((ready) => setTimeout(ready, 80));
    const response = await ask(path, init);
    if (init?.method === 'POST') {
      const parent = init.headers.Authorization === 'Bearer ' + links.parent;
      setTimeout(look, 60, parent ? 'child' : 'parent');
      tell();
    }
    return response;
  },
  // The frame of this preview shows no questions of the browser.
  confirm(question) {
    $('asked').textContent = 'ההורה נשאל ואישר: ' + question;
    clearTimeout(window.preview.quiet);
    window.preview.quiet = setTimeout(() => ($('asked').textContent = ''), 9000);
    return true;
  },
};

const choose = (group, chosen) => {
  for (const button of document.querySelectorAll('[data-group=' + group + ']')) button.setAttribute('aria-pressed', String(button.value === chosen));
};
const act = {
  // On a phone one page is seen at a time.
  page(value) {
    document.body.dataset.page = value;
    look(value);
  },
  child(value) {
    child = value;
    frame.child.src = './pages/index.html#key=' + links[child];
    // Only another place in the same page would not load it again.
    frame.child.contentWindow.location.reload?.();
    tell();
  },
  speed(value) {
    set(now(), +value);
    look('child');
    look('parent');
  },
};
for (const button of document.querySelectorAll('[data-group]'))
  button.onclick = () => {
    choose(button.dataset.group, button.value);
    act[button.dataset.group](button.value);
  };
// To the last minute and a half, in which the evening comes.
$('evening').onclick = async () => {
  await tell();
  if (!time.running) return;
  set(now() + Math.max(0, time.left - 1.55 * minute), 1);
  choose('speed', '1');
  look('child');
  look('parent');
  tell();
};

try {
  for (const key of Object.keys(localStorage)) localStorage.removeItem(key);
} catch {}
const { Database } = await initSqlJs();
store = database(new Database());
db = sqliteD1(store);
keys = Object.fromEntries(await Promise.all(Object.entries(links).map(async ([role, key]) => [await sha256(key), role])));
// The first question makes the tables. What both have learned until today is
// progress but no game time, as on the day this version goes live.
await as('parent', '/api/parent');
for (const [student, n] of [['advanced', 15], ['beginner', 11]]) {
  for (const subject of ['math', 'english', 'reading']) store.prepare('INSERT INTO world_manual_progress(student,subject,count) VALUES (?,?,?)').run(student, subject, n);
  store.prepare('UPDATE game_time SET baseline=? WHERE student=?').run(n, student);
}
frame.parent.src = './pages/index.html?view=results#key=' + links.parent;
frame.child.src = './pages/index.html#key=' + links[child];
await tell();
setInterval(() => document.hidden || tell(), 2000);
