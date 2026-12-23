import { sqliteD1 } from './sqlite-d1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, readdirSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import worker, { handleApi } from './app.mjs';
import * as entry from './worker.mjs';
import { approvalSchema } from './world.mjs';
import { renderWorld } from './public/worlds.js';
import { VISUAL_STAGE_CAP } from './public/progression.js';
import { catalog, inventory, children, levels, subjects, flowerColor } from './public/game/catalog.js';
import { decode, readWorld } from './public/game/progress.js';
import { matrix } from './scripts/game/matrix.mjs';

const zero = { math: 0, english: 0, reading: 0 };
const night = { left: 0, running: false, sun: 0 },
  waiting = { left: 300000, running: false, sun: 0 };
const students = Object.keys(children);
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
test('only the original default handler is exposed as the Worker entry point', () => {
  assert.deepEqual(Object.keys(entry), ['default']);
  assert.equal(entry.default, worker);
  assert.equal(JSON.parse(read('./wrangler.jsonc')).main, 'worker.mjs');
});

test('catalog, generated matrix and deployment limits', () => {
  assert.equal(read('./docs/matrix.md'), matrix);
  assert.equal(new Set(catalog.map((x) => x.id)).size, catalog.length);
  for (const child of students) {
    assert.deepEqual([...inventory(child, zero)], ['sky', 'island', child === 'beginner' ? 'orbit' : 'peaks', 'egg']);
    for (const subject of subjects) {
      const stages = new Set();
      for (let n = 0; n <= VISUAL_STAGE_CAP; n++) stages.add([...inventory(child, { [subject]: n })].join('|'));
      assert.equal(stages.size, 21);
    }
  }
  const paths = readdirSync('./public', { recursive: true });
  assert(paths.length < 20000);
  for (const path of paths) assert(statSync('public/' + path).size < 25 * 1024 * 1024);
});

// Instrument a disposable copy to observe which drawing functions the real
// SVG calls. Verify its exact output against the unaltered module every time.
const trace = [];
const instrumented = read('./public/worlds.js')
  .replace('export function renderWorld', 'function renderWorld')
  .replace(
    /function (\w+)\(([^)]*)\)\s*\{/g,
    (_, fn, args) => 'function ' + fn + '(' + args + '){ trace.push(["' + fn + '",...arguments]);'
  );
const observe = runInNewContext(instrumented + '\nrenderWorld', { trace });
function svgInventory(child, p, svg) {
  const space = child === 'beginner',
    ids = new Set(['sky', 'island', space ? 'orbit' : 'peaks']);
  const add = (flag, ...names) => {
    if (flag) for (const name of names) ids.add(name);
  };
  const calls = (name) => trace.filter((t) => t[0] === name);
  const called = (name) => calls(name).length > 0;
  const has = (str) => svg.includes(str);
  add(called('magicEgg'), 'egg');
  add(calls('magicEgg')[0]?.[4], 'crack');
  add(has('#ead7ee') || has('#e7d9f2'), 'shell');
  add(has('#f1b7d8'), 'tuft');
  add(has('#edb5d5'), 'bellyLines');
  add(has('#fff2e1'), 'earLines');
  add(called('cutePurpleDragon'), 'hatchling');
  add(called('magicDragon'), 'dragon');
  add(has('M-22 -34 Q-34 -76'), 'budWing');
  add(has('M13 -41 C13 -99'), 'sails');
  add(has('#e8a4cd'), 'mane');
  add(has('#ffe1f0'), 'scales');
  add(has('#edc98d'), 'dragonStar');
  add(called('babyCat'), 'kitten');
  if (called('babyCat') || called('cutePurpleDragon')) {
    const palette = space
      ? ['#efb9d3', '#e7be76', '#f6e8f2', '#eed9ef']
      : ['#ec94c2', '#efb9db', '#f4daa8', '#e2b77c', '#fce0ed', '#ffe4f0'];
    for (const color of palette) {
      assert(has(color));
      assert(catalog.find((item) => item.id === (space ? 'kitten' : 'hatchling')).detail.includes(color.slice(1)));
    }
  }
  add(has('M438 214 l5'), 'kittenGem');
  add(called('cat'), 'cat');
  add(has('translate(0 -19) scale(0.61)'), 'shortFeathers');
  add(has('#7d6eaf'), 'catFinery');
  add(called('matureCat'), 'lynx');
  add(has('translate(0 -10) scale(.72)'), 'foldedFans');
  add(called('matureCat') && !ids.has('foldedFans'), 'fans');
  add(has('#e4d5f3'), 'stripes');
  add(has('#8173b5'), 'collar');
  add(has('#f8d58d'), 'catStar');
  for (const id of [
    'room',
    'rug',
    'bed',
    'lamp',
    'sofa',
    'table',
    'chair',
    'dresser',
    'shelf',
    'mushrooms',
    'arch',
    'waterfall',
    'butterfly',
  ])
    add(called(id), id === 'waterfall' ? 'falls' : id);
  add(called('room'), space ? 'saucer' : 'castle');
  add(has('#dfd5c9'), 'path');
  add(calls('room').length === 2, 'upper');
  add(calls('lamp').length === 2, 'lampLow');
  add(called('windowArt'), 'windowLow');
  add(calls('windowArt').length === 2, 'windowHigh');
  add(called('wallArt'), 'pictureLow');
  add(calls('wallArt').length === 2, 'pictureHigh');
  add(calls('pathFlag').length === 2, 'flags');
  add(has('#f6da97'), 'beacon');
  add(called('sproutFirst'), 'sprout');
  add(called('pondNew'), 'pond');
  add(has('translate(510 145)'), 'glints');
  for (const [, x] of calls('treeNew')) ids.add({ 605: 'firEast', 292: 'firWest', 542: 'firBack' }[x]);
  for (const [, x] of calls('gems')) ids.add(x === 299 ? 'geodes' : 'crystals');
  for (const [, x, , , color] of calls('flower')) {
    if (x === 19) continue; // lily on the pond
    const id = { 539: 'bloom', 486: 'rose', 508: 'violet', 588: 'tall' }[x] ?? 'border' + (x - 35) / 48;
    assert.equal(color, flowerColor(id, space));
    ids.add(id);
  }
  for (const [name, low, high] of [
    ['bed', 43, 55],
    ['lamp', 92, 115],
    ['sofa', 153, 52],
    ['chair', 63, 173],
    ['table', 116, 117],
  ]) {
    if (called(name)) assert.equal(calls(name)[0][1], ids.has('upper') ? high : low);
  }
  if (called('magicEgg')) assert.equal(calls('magicEgg')[0][1], p.math === 0 ? 320 : 430);
  return ids;
}
test('every one of the 2662 catalog inventories agrees with the SVG calls, colours and gated motifs', () => {
  const fingerprint = createHash('sha256');
  for (const child of students)
    for (let math = 0; math <= 10; math++)
      for (let english = 0; english <= 10; english++)
        for (let reading = 0; reading <= 10; reading++) {
          const p = { math, english, reading };
          trace.length = 0;
          const svg = renderWorld(child, p);
          assert.equal(observe(child, p), svg);
          fingerprint.update(svg);
          // The page's strict policy ignores inline style, so paint with attributes only.
          assert(!/\sstyle=|<(script|image|use|foreignObject)\b|(href|src)=/.test(svg));
          // Every gradient a shape uses is defined in the same picture, under a name
          // no other stage uses, so several pictures can share one page.
          const names = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
          assert.equal(new Set(names).size, names.length);
          const own = (child === 'beginner' ? 'u-' : 's-') + [math, english, reading].join('-');
          assert(names.every((name) => name.endsWith(own)));
          for (const [, name] of svg.matchAll(/url\(#([^)]+)\)/g)) assert(names.includes(name), name);
          assert.deepEqual(inventory(child, p), svgInventory(child, p, svg), child + ' ' + JSON.stringify(p));
        }
  // The storybook redesign of the SVG, in the loop order above. An intended change
  // to the artwork updates this value together with the reviewed screenshots.
  assert.equal(fingerprint.digest('hex'), '23b1ccf4cad9ef1dca3d14731ecd248a9d584fa208603fd31f6848676b3b1a1a');
});

function family() {
  const sql = new DatabaseSync(':memory:');
  const keys = {},
    roles = {};
  for (const role of [...students, 'parent']) {
    const key = (roles[role] = randomBytes(32).toString('hex'));
    keys[createHash('sha256').update(key).digest('hex')] = role;
  }
  let writes = 0;
  const db = sqliteD1(sql, () => writes++);
  const now = new Date('2026-12-03T22:02:00Z');
  const send = (role, path, body) =>
    handleApi(
      new Request('https://test.invalid/api/' + path, {
        method: body ? 'POST' : 'GET',
        headers: role ? { Authorization: 'Bearer ' + roles[role] } : {},
        body: body && JSON.stringify(body),
      }),
      db,
      now,
      keys
    );
  async function live(role) {
    const before = writes;
    const result = await readWorld(roles[role], undefined, (path, options) => {
      assert.equal(path, '/api/world?game=1');
      assert.equal(options.method, 'GET');
      assert.equal(options.cache, 'no-store');
      return handleApi(new Request('https://test.invalid' + path, options), db, now, keys);
    });
    assert.equal(writes, before, 'game must not initialize, prune or write');
    return result;
  }
  // Without game time there is nothing to look at: five minutes for each.
  async function give() {
    for (const student of students)
      assert.equal((await send('parent', 'parent/game-time', { student, commandId: 'five-minutes-' + student })).status, 200);
  }
  return { sql, send, live, give };
}

test('game without a token or with parent access is denied. Empty DB stays empty', async () => {
  const { send, live, sql } = family();
  assert.equal((await send(null, 'world?game=1&student=advanced')).status, 401);
  assert.equal((await send('parent', 'world?game=1')).status, 403);
  assert.deepEqual(await live('beginner'), { player: 'beginner', time: night });
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n, 0);
  assert.equal((await (await send('advanced', 'world?game=1&student=beginner')).json()).student, 'advanced');
  sql.close();
});
for (const subject of subjects)
  test('real local submission and duplicate approval only affect Shaked ' + subject, async () => {
    const { send, live, give, sql } = family();
    await give();
    const role = 'advanced';
    const { day, version, questions } = await (await send(role, 'today')).json();
    assert.equal(day, '2026-12-04');
    const row = await (
      await send(role, 'submit', { day, version, answers: questions.map(() => 0), readingAnswer: 'דוגמה' })
    ).json();
    assert(row.submitted);
    assert.deepEqual((await live(role)).islands.advanced, zero);
    const body = { student: role, day, version, submitted: row.submitted, subject };
    for (let i = 0; i < 2; i++) {
      assert.equal((await send('parent', 'parent/approve', body)).status, 200);
      const expected = { ...zero, [subject]: 1 };
      const state = await live(role);
      assert.deepEqual(state.islands.advanced, expected);
      assert.deepEqual((await live('beginner')).islands, { beginner: zero, advanced: expected });
      assert.deepEqual(await (await send(role, 'world')).json(), {
        progress: expected,
        time: waiting,
        day,
        version,
        reviewed: false,
      });
      assert.deepEqual(await live(role), state);
    }
    assert.equal(sql.prepare('select count(*) n from world_set_approvals where credited=1').get().n, 1);
    sql.close();
  });
test('visual cap is independent of raw history and guest view only returns visual levels', async () => {
  const { send, live, give, sql } = family();
  await give();
  const insert = sql.prepare('INSERT INTO world_approvals VALUES (?,?,?)');
  const grow = (from, to) => {
    for (let i = from; i <= to; i++) insert.run('beginner', '2026-11-' + String(i).padStart(2, '0'), 'english');
  };
  for (const [from, n, seen] of [
    [1, 14, 14],
    [15, 20, 20],
    [21, 27, 20],
  ]) {
    grow(from, n);
    const raw = await (await send('beginner', 'world?game=1')).json();
    assert.equal(raw.progress.english, n);
    assert.equal(decode(raw).islands.beginner.english, seen);
    assert.equal(raw.progress.english, n);
    assert.equal((await live('advanced')).islands.beginner.english, seen);
    assert.equal((await (await send('beginner', 'world')).json()).progress.english, n);
  }
  assert.deepEqual(levels({ math: NaN, english: -1, reading: 11.22 }), { ...zero, reading: 11 });
  sql.close();
});
test('API errors and incomplete responses cannot become an empty world', async () => {
  const whole = { student: 'beginner', progress: zero, visit: zero, gifts: [], time: waiting };
  assert.deepEqual(decode(whole).islands, { beginner: zero, advanced: zero });
  for (const response of [
    Response.json({}, { status: 503 }),
    Response.json({ ...whole, visit: undefined }),
    Response.json({ ...whole, student: 'advanced', progress: { math: 4 } }),
    Response.json({ ...whole, student: 'parent' }),
    ...[undefined, {}, { ...waiting, left: -1 }, { ...waiting, left: '5' }, { ...waiting, running: 1 }, { ...waiting, sun: 2 }].map((time) =>
      Response.json({ ...whole, time }),
    ),
  ]) {
    await assert.rejects(readWorld(randomBytes(32).toString('hex'), undefined, async () => response));
  }
  // Without time there is no world, even if somebody were to send one.
  assert.deepEqual(decode({ ...whole, time: night }), { player: 'beginner', time: night });
});

test('old approvals wait for the upgrade. A legacy reservation cannot add a second credit', async () => {
  const { sql, send, live, give } = family();
  sql.exec(approvalSchema);
  sql.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run('advanced', '2026-12-01', 'english');
  assert.deepEqual(await live('advanced'), { player: 'advanced', time: night });
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='world_set_approvals'").get().n, 0);
  await give();
  const saved = await live('advanced');
  assert.deepEqual(saved.islands.advanced, { ...zero, english: 1 });
  sql.prepare('INSERT INTO world_set_approvals VALUES (?,?,?,?,0)').run('advanced', '2026-12-01', 0, 'english');
  assert.deepEqual(await live('advanced'), saved);
  sql.close();
});

test('partial sets on the same Israeli day earn separately. Same-set retries do not grow the game', async () => {
  const { sql, send, live, give } = family();
  await give();
  const student = 'advanced';
  for (let i = 0; i < 2; i++) {
    if (i) assert.equal((await send('parent', 'new-set', { student })).status, 200);
    const { version, day, questions } = await (await send(student, 'today')).json();
    const partial = {
      day,
      version,
      answers: questions.map((_, k) => (k === 0 ? 1 : null)),
      englishPracticed: [],
      readingAnswer: '',
    };
    const row = await (await send(student, 'submit', partial)).json();
    assert.equal(row.complete, false);
    assert.equal((await live(student)).islands[student].math, i);
    const approval = { student, day, version, submitted: row.submitted, subject: 'math' };
    assert.equal((await send('parent', 'parent/approve', { ...approval, subject: 'english' })).status, 400);
    assert.equal((await (await send('parent', 'parent/approve', approval)).json()).grew, true);
    assert.equal((await (await send('parent', 'parent/approve', approval)).json()).grew, false);
    assert.deepEqual((await live(student)).islands[student], { ...zero, math: i + 1 });
    assert.deepEqual((await live('beginner')).islands.beginner, zero);
  }
  sql.close();
});
