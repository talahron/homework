// Earned game time: how many minutes there are, who may add to them, and that
// nothing a child, a second tab or a lost reply does can make more of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { sqliteD1 } from './sqlite-d1.mjs';
import { handleApi } from './app.mjs';
import { PART } from './game-time.mjs';
import { bedtime, daylight, evening, nightfall, noon } from './public/game/daylight.js';

const roles = ['beginner', 'advanced', 'parent'];
const tokens = Object.fromEntries(roles.map((r, i) => [r, 'abc'[i].repeat(64)]));
const keys = Object.fromEntries(roles.map((r) => [createHash('sha256').update(tokens[r]).digest('hex'), r]));
const morning = Date.parse('2026-12-21T08:00:00Z');
const minutes = (n) => n * 60000;
const night = { left: 0, running: false, sun: 0 };
const subjects = ['math', 'english', 'reading'];

function family(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  let now = morning,
    writes = 0;
  // Another isolate has a connection object of its own.
  const isolate = () => sqliteD1(sql, () => writes++);
  let db = isolate();
  const send = (role, path, body, on = db) =>
    handleApi(
      new Request('https://local.invalid/api/' + path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Authorization: 'Bearer ' + tokens[role] },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      on,
      new Date(now),
      keys,
    );
  const json = async (...args) => {
    const r = await send(...args);
    assert.equal(r.status, 200, await r.clone().text());
    return r.json();
  };
  // Practice at home, confirmed by a parent.
  const practise = async (student, ...list) => {
    for (const subject of list) await json('parent', 'parent/manual-progress', { student, subject, commandId: randomUUID() });
  };
  const series = async (student, n = 1) => {
    for (let i = 0; i < n; i++) await practise(student, ...subjects);
  };
  const bonus = (student, commandId = randomUUID()) => send('parent', 'parent/game-time', { student, commandId });
  const look = (student, on) => json(student, 'world?game=1', undefined, on);
  const enter = (student, on) => json(student, 'game/enter', {}, on);
  const minutesOf = async (student) => (await look(student)).time.left / 60000;
  const row = (student) => ({ ...sql.prepare('SELECT * FROM game_time WHERE student=?').get(student) });
  return {
    sql, send, json, practise, series, bonus, look, enter, minutesOf, row, isolate,
    pass: (ms) => (now += ms),
    restart: () => (db = isolate()),
    get writes() {
      return writes;
    },
  };
}

test('a full series is five minutes, a partial one nothing, in any order and on any day', async (t) => {
  const { practise, minutesOf, pass, json } = family(t);
  await json('parent', 'parent');
  assert.equal(await minutesOf('beginner'), 0);
  await practise('beginner', 'reading');
  assert.equal(await minutesOf('beginner'), 0);
  pass(minutes(60 * 24));
  await practise('beginner', 'math', 'math', 'math');
  assert.equal(await minutesOf('beginner'), 0, 'three of one subject are no series');
  pass(minutes(60 * 24 * 3));
  await practise('beginner', 'english');
  assert.equal(await minutesOf('beginner'), 5);
  // Unequal totals: the subject that lags behind decides.
  await practise('beginner', 'english', 'english', 'english');
  assert.equal(await minutesOf('beginner'), 5);
  await practise('beginner', 'reading');
  assert.equal(await minutesOf('beginner'), 10);
  await practise('beginner', 'reading');
  assert.equal(await minutesOf('beginner'), 15);
  await practise('beginner', 'reading', 'reading');
  assert.equal(await minutesOf('beginner'), 15, 'math has only three');
  assert.equal(await minutesOf('advanced'), 0, 'her sister has earned her own');
});

test('real worksheets count like practice at home, and a repeated approval never counts twice', async (t) => {
  const { json, send, practise, minutesOf, sql } = family(t);
  const { day, version, questions, english } = await json('advanced', 'today');
  const { submitted } = await json('advanced', 'submit', {
    day,
    version,
    answers: questions.map(() => 1),
    englishPracticed: english.map((w) => w.index),
    readingAnswer: 'תשובה',
  });
  const approve = (subject) => send('parent', 'parent/approve', { student: 'advanced', day, version, submitted, subject });
  assert.equal(await minutesOf('advanced'), 0, 'handing in is not an approval');
  await approve('math');
  await approve('math');
  await approve('english');
  assert.equal(await minutesOf('advanced'), 0);
  const replies = await Promise.all([approve('reading'), approve('reading'), approve('reading')]);
  assert(replies.every((r) => r.status === 200));
  assert.equal(await minutesOf('advanced'), 5);
  await approve('math');
  await approve('reading');
  assert.equal(await minutesOf('advanced'), 5);
  // One worksheet and one practice at home make a series together.
  await practise('advanced', 'math', 'english');
  assert.equal(await minutesOf('advanced'), 5);
  await practise('advanced', 'reading');
  assert.equal(await minutesOf('advanced'), 10);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM world_set_approvals WHERE credited=1').get().n, 3);
});

test('what was approved before the rollout stays progress, but is no game time', async (t) => {
  const { sql, json, practise, minutesOf, row, look, restart } = family(t);
  await json('parent', 'parent');
  // Back to the version before, with a long history: 9 full series and more.
  sql.exec('DROP TRIGGER game_bonus_minutes; DROP TABLE game_bonus; DROP TABLE game_time; UPDATE app_schema SET version=6');
  for (const [subject, n] of [['math', 12], ['english', 9], ['reading', 30]])
    sql.prepare('INSERT INTO world_manual_progress VALUES (?,?,?)').run('beginner', subject, n);
  // The new version starts on it.
  restart();
  assert.deepEqual(await look('beginner'), { student: 'beginner', time: night }, 'nothing opens before the upgrade');
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE name='game_time'").get().n, 0);
  const { progress, today } = await json('parent', 'parent');
  assert.deepEqual(progress.beginner, { math: 12, english: 9, reading: 30 });
  assert.deepEqual(today.map((girl) => girl.time), [night, night]);
  assert.equal(row('beginner').baseline, 9);
  // Only English is behind, so one more of it completes the tenth series.
  await practise('beginner', 'math', 'reading');
  assert.equal(await minutesOf('beginner'), 0);
  await practise('beginner', 'english');
  assert.equal(await minutesOf('beginner'), 5);
  assert.deepEqual((await look('beginner')).progress, { math: 13, english: 10, reading: 31 });
});

test('three series wait as fifteen minutes and are spent in one visit, whose sun needs all of it', async (t) => {
  const { series, enter, look, pass, row } = family(t);
  await series('beginner', 3);
  assert.deepEqual((await look('beginner')).time, { left: minutes(15), running: false, sun: 0 });
  // Unspent time does not expire.
  pass(minutes(60 * 24 * 40));
  assert.deepEqual((await look('beginner')).time, { left: minutes(15), running: false, sun: 0 });
  assert.equal(row('beginner').since, null, 'looking does not start a visit');
  const world = await enter('beginner');
  assert.deepEqual(world.time, { left: minutes(15), running: true, sun: 0 });
  assert.deepEqual(world.progress, { math: 3, english: 3, reading: 3 });
  assert.equal(row('beginner').ends - row('beginner').since, 3 * PART);
  let gone = 0;
  for (const [at, sun] of [[5, 0.3333], [10, 0.6667], [14, 0.9333]]) {
    pass(minutes(at - gone));
    gone = at;
    assert.deepEqual((await look('beginner')).time, { left: minutes(15 - gone), running: true, sun });
  }
  pass(minutes(1) - 1);
  assert.equal((await look('beginner')).time.left, 1);
  pass(1);
  assert.deepEqual(await look('beginner'), { student: 'beginner', time: night });
});

test('reload, second tab, other device, crossing back and forth: the visit stays as it is', async (t) => {
  const { series, enter, look, pass, row, isolate } = family(t);
  await series('advanced', 2);
  // Two tabs at the very same moment, on two isolates.
  const [a, b] = await Promise.all([enter('advanced'), enter('advanced', isolate())]);
  assert.deepEqual(a, b);
  assert.equal(a.time.left, minutes(10));
  const visit = row('advanced');
  for (let i = 1; i <= 9; i++) {
    pass(minutes(1));
    const on = i % 2 ? isolate() : undefined;
    assert.equal((await (i % 3 ? enter('advanced', on) : look('advanced', on))).time.left, minutes(10 - i));
    assert.deepEqual(row('advanced'), visit);
  }
  pass(minutes(1));
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(await enter('advanced', isolate()), { student: 'advanced', time: night });
    assert.deepEqual(await look('advanced'), { student: 'advanced', time: night });
  }
  assert.deepEqual(row('advanced'), visit, 'coming again after the end writes nothing');
  // A machine whose clock is behind cannot open a visit again or shorten it.
  pass(-minutes(3));
  assert.equal((await enter('advanced')).time.left, minutes(3));
  pass(-minutes(9));
  assert.equal((await enter('advanced')).time.left, minutes(12), 'no more than it says itself');
  assert.deepEqual(row('advanced'), visit);
});

test('a series completed during a visit lengthens it exactly, and the sun goes on from where it is', async (t) => {
  const { series, practise, enter, look, pass, row } = family(t);
  await series('beginner');
  await practise('beginner', 'math', 'english');
  await enter('beginner');
  pass(minutes(4));
  assert.deepEqual((await look('beginner')).time, { left: minutes(1), running: true, sun: 0.8 });
  // Six taps at once complete it, but only one series.
  await Promise.all(Array.from({ length: 6 }, () => practise('beginner', 'reading')));
  assert.deepEqual((await look('beginner')).time, { left: minutes(6), running: true, sun: 0.8 });
  assert.deepEqual([row('beginner').used, row('beginner').bonus], [2, 0]);
  pass(minutes(3));
  assert.deepEqual((await look('beginner')).time, { left: minutes(3), running: true, sun: 0.9 });
  // And once more, from a parent.
  await practise('beginner', 'math', 'english');
  assert.deepEqual((await look('beginner')).time, { left: minutes(8), running: true, sun: 0.9 });
  pass(minutes(8) - 1);
  assert.deepEqual((await look('beginner')).time, { left: 1, running: true, sun: 1 });
  pass(1);
  assert.deepEqual((await enter('beginner')).time, night);
});

test('a series completed after the end waits for the next visit, which begins with a new sun', async (t) => {
  const { series, enter, look, pass } = family(t);
  await series('beginner');
  await enter('beginner');
  pass(minutes(5));
  await series('beginner');
  const { time } = await look('beginner');
  assert.deepEqual(time, { left: minutes(5), running: false, sun: 0 });
  pass(minutes(200));
  assert.deepEqual((await enter('beginner')).time, { left: minutes(5), running: true, sun: 0 });
});

test('five minutes from a parent: once per command, for parents only, and no learning progress', async (t) => {
  const { sql, send, json, bonus, series, enter, look, minutesOf, pass, isolate } = family(t);
  await json('parent', 'parent');
  const tables = () =>
    sql
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'game_%' ORDER BY name")
      .all()
      .map(({ name }) => [name, sql.prepare('SELECT * FROM ' + name).all()]);
  const learning = tables();
  const id = randomUUID();
  // The reply is lost and the page sends the same command again, twice at once.
  assert.deepEqual(await (await bonus('beginner', id)).json(), { ok: true, applied: true, time: { left: minutes(5), running: false, sun: 0 } });
  for (const r of await Promise.all([bonus('beginner', id), bonus('beginner', id)])) {
    assert.equal(r.status, 200);
    assert.equal((await r.json()).applied, false);
  }
  assert.equal(await minutesOf('beginner'), 5);
  // The same command for her sister is refused.
  assert.equal((await bonus('advanced', id)).status, 409);
  assert.equal(await minutesOf('advanced'), 0);
  // A deliberate second press is a second command.
  await bonus('beginner');
  assert.equal(await minutesOf('beginner'), 10);
  assert.deepEqual(tables(), learning, 'no approval, no total and no worksheet has changed');
  assert((await json('parent', 'parent')).commands.includes(id), 'a reloaded page can tell that it was saved');
  // Not without a command, not for somebody else and not a different amount.
  for (const body of [{ student: 'beginner' }, { student: 'beginner', commandId: 'short' }, { student: 'parent', commandId: randomUUID() }, {}, null])
    assert.equal((await send('parent', 'parent/game-time', body)).status, 400);
  assert.notEqual((await send('parent', 'parent/game-time')).status, 200, 'reading an address gives nothing');
  await json('parent', 'parent/game-time', { student: 'advanced', commandId: randomUUID(), minutes: 500, left: 1e9 });
  assert.equal(await minutesOf('advanced'), 5);
  // A child cannot reach it, whatever she sends.
  for (const role of ['beginner', 'advanced']) {
    const r = await send(role, 'parent/game-time', { student: role, commandId: randomUUID() });
    assert.equal(r.status, 403);
    assert.equal((await send(role, 'parent')).status, 403);
  }
  assert.equal((await send('nobody', 'parent/game-time', { student: 'beginner', commandId: randomUUID() })).status, 401);
  assert.deepEqual([await minutesOf('beginner'), await minutesOf('advanced')], [10, 5]);
  // During a visit it lengthens that visit, and earned time adds up with it.
  await enter('beginner');
  pass(minutes(9));
  const late = randomUUID();
  await Promise.all([bonus('beginner', late), bonus('beginner', late)]);
  assert.deepEqual((await look('beginner', isolate())).time, { left: minutes(6), running: true, sun: 0.9 });
  await series('beginner');
  assert.equal((await look('beginner')).time.left, minutes(11));
  // The keys are forgotten after a week, the minutes are not.
  pass(minutes(60 * 24 * 9));
  await bonus('advanced');
  await json('parent', 'parent');
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM game_bonus').get().n, 1);
  assert.equal(await minutesOf('advanced'), 10);
});

test('the direct address opens nothing without time, and says nothing about the world', async (t) => {
  const f = family(t);
  // An installation that has never been used is not even created.
  for (const path of ['world?game=1', 'game/enter']) {
    assert.deepEqual(await f.json('beginner', path, path === 'game/enter' ? {} : undefined), { student: 'beginner', time: night });
  }
  assert.equal(f.sql.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n, 0);
  await f.practise('beginner', 'math', 'english');
  const before = f.writes;
  assert.deepEqual(await f.look('beginner'), { student: 'beginner', time: night });
  assert.equal(f.writes, before, 'a look never writes');
  assert.deepEqual(await f.enter('beginner'), { student: 'beginner', time: night });
  assert.equal(f.row('beginner').since, null);
  const gift = await f.send('beginner', 'game/gift', { op: 'make', source: 'bloom' });
  assert.equal(gift.status, 403);
  assert.deepEqual(await gift.json(), { error: 'asleep', time: night });
  for (const [role, path, status] of [['parent', 'game/enter', 403], ['nobody', 'game/enter', 401], ['parent', 'world?game=1', 403]])
    assert.equal((await f.send(role, path, path === 'game/enter' ? {} : undefined)).status, status);
  assert.equal((await f.send('beginner', 'game/enter')).status, 405);
  // One child's address never tells or spends the time of the other.
  await f.series('advanced');
  assert.deepEqual((await f.json('beginner', 'game/enter?student=advanced', { student: 'advanced' })).time, night);
  assert.equal(f.row('advanced').since, null);
  assert.equal(JSON.stringify(await f.json('beginner', 'world')).includes('300000'), false);
});

test('gifts move only during a visit. What she holds when the sun sets is still hers the next time', async (t) => {
  const { series, practise, send, enter, look, pass, sql } = family(t);
  await series('beginner', 3);
  await practise('beginner', 'reading', 'reading', 'reading');
  const act = async (body) => {
    const r = await send('beginner', 'game/gift', body);
    return { status: r.status, ...(await r.json()) };
  };
  const make = { op: 'make', source: 'crystals' };
  // Time is there, but she has not gone in yet.
  assert.equal((await act(make)).error, 'asleep');
  await enter('beginner');
  const [gift] = (await act(make)).gifts;
  assert.equal(gift.holder, 'beginner');
  pass(minutes(15));
  const put = { op: 'put', id: gift.id, version: gift.version, island: 'advanced', x: 6, z: 1 };
  assert.deepEqual(await act(put), { status: 403, error: 'asleep', time: night });
  assert.equal('gifts' in (await look('beginner')), false);
  assert.deepEqual({ ...sql.prepare('SELECT holder,version FROM game_gifts').get() }, { holder: 'beginner', version: 1 });
  // Her sister sees it in her hands meanwhile, and the next day it is there.
  await series('advanced');
  assert.equal((await look('advanced')).gifts[0].holder, 'beginner');
  await series('beginner');
  assert.deepEqual((await enter('beginner')).gifts, [gift]);
  const placed = await act(put);
  assert.equal(placed.status, 200);
  assert.deepEqual([placed.gifts[0].island, placed.gifts[0].holder], ['advanced', null]);
});

test('the end of a visit issues no worksheet and erases no answer', async (t) => {
  const { json, series, enter, pass, look, sql } = family(t);
  await series('beginner');
  const work = await json('beginner', 'today');
  await json('beginner', 'submit', { day: work.day, version: work.version, answers: [1, ...work.questions.slice(1).map(() => null)], englishPracticed: [], readingAnswer: 'חצי' });
  const saved = await json('beginner', 'today'),
    rows = () => ['daily', 'practice_plans', 'refreshed_english', 'english_progress', 'world_set_approvals', 'world_manual_progress'].map((name) => sql.prepare('SELECT * FROM ' + name).all());
  const learning = rows();
  await enter('beginner');
  pass(minutes(6));
  await look('beginner');
  await enter('beginner');
  const after = await json('beginner', 'today');
  assert.deepEqual({ ...after, time: null }, { ...saved, time: null });
  assert.deepEqual(rows(), learning);
  assert.deepEqual(after.time, night);
});

test('the parent sees the time of both girls, waiting and running', async (t) => {
  const { series, json, enter, pass, bonus } = family(t);
  const time = async () => Object.fromEntries((await json('parent', 'parent')).today.map((girl) => [girl.student, girl.time]));
  assert.deepEqual(await time(), { beginner: night, advanced: night });
  await series('beginner', 2);
  await bonus('advanced');
  await enter('advanced');
  pass(minutes(1) + 30500);
  assert.deepEqual(await time(), {
    beginner: { left: minutes(10), running: false, sun: 0 },
    advanced: { left: 209500, running: true, sun: 0.3017 },
  });
  // Each girl reads only her own.
  assert.deepEqual((await json('beginner', 'today')).time, { left: minutes(10), running: false, sun: 0 });
  assert.deepEqual((await json('advanced', 'world')).time.running, true);
  pass(minutes(4));
  assert.deepEqual((await time()).advanced, night);
});

test('writes of an older Worker, corrected totals and foreign rows cannot make time', async (t) => {
  const { sql, series, json, minutesOf, enter, pass, row } = family(t);
  await series('advanced', 2);
  // An isolate that does not know game time yet approves the old way.
  const old = (subject, version) =>
    sql.prepare('INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited) VALUES (?,?,?,?,1)').run('advanced', '2026-12-20', version, subject);
  for (const subject of subjects) old(subject, 1);
  assert.equal(await minutesOf('advanced'), 15);
  await enter('advanced');
  pass(minutes(15));
  // A correction takes an approval back, and later it is given again.
  sql.prepare("DELETE FROM world_set_approvals WHERE student='advanced' AND subject='math'").run();
  assert.equal(await minutesOf('advanced'), 0);
  old('math', 1);
  assert.equal(await minutesOf('advanced'), 0, 'the same series is not paid twice');
  for (const subject of subjects) old(subject, 2);
  assert.equal(await minutesOf('advanced'), 5);
  assert.deepEqual(row('advanced').used, 3);
  const { today } = await json('parent', 'parent');
  assert.equal(today.find((girl) => girl.student === 'advanced').time.left, minutes(5));
  assert.throws(() => sql.prepare("INSERT INTO game_time(student,baseline) VALUES ('guest',0)").run());
  assert.throws(() => sql.prepare("UPDATE game_time SET ends=1 WHERE student='beginner'").run());
});

// ---- The clock in the browser ---------------------------------------------
const clockAt = () => {
  const t = [1000, 5e12];
  return { t, read: t.map((_, i) => () => t[i]), pass: (ms, only) => t.forEach((_, i) => (only === undefined || only === i) && (t[i] += ms)) };
};
test('the clock of the page counts from the question, and never beyond the server', () => {
  const { read, pass } = clockAt(),
    day = daylight(read);
  assert.equal(day.left(), 0, 'nothing is open before the first answer');
  const asked = day.now();
  // The answer needs 800 ms; the time was measured somewhere in between.
  pass(800);
  day.take({ left: minutes(5), running: true, sun: 0 }, asked);
  assert.equal(day.left(), minutes(5) - 800);
  pass(minutes(1));
  assert.equal(day.left(), minutes(4) - 800);
  assert(Math.abs(day.sun() - 60800 / 300000) < 1e-9);
  // A phone that sleeps stops one of its clocks. The other one is believed.
  pass(minutes(2), 1);
  assert.equal(day.left(), minutes(2) - 800);
  // Setting the clock back gives nothing.
  pass(-minutes(30), 1);
  assert.equal(day.left(), minutes(4) - 800);
  pass(minutes(4) - 801);
  assert.equal(day.left(), 1);
  assert.equal(day.since(), 0);
  pass(4001);
  assert.deepEqual([day.left(), day.sun(), day.since()], [0, 1, 4000]);
});
test('the clock remembers when the sun has set, whatever it hears afterwards', () => {
  const { read, pass } = clockAt(),
    day = daylight(read);
  day.take({ left: 4000, running: true, sun: 0.9 });
  pass(4000 + minutes(2));
  for (const left of [0, minutes(5)]) {
    day.take({ left, running: false, sun: 0 });
    assert.deepEqual([day.left(), day.since(), day.sun()], [0, minutes(2), 1]);
  }
  // The server closes earlier than this page thought: that is now.
  day.take({ left: minutes(5), running: true, sun: 0 });
  assert.equal(day.sun(), 0);
  pass(1000);
  day.take({ left: 0, running: false, sun: 0 });
  assert.deepEqual([day.left(), day.since()], [0, 0]);
});
test('waiting minutes open nothing by themselves, and the last second is no new day', () => {
  const { read, pass } = clockAt(),
    day = daylight(read);
  day.take({ left: minutes(15), running: false, sun: 0 });
  assert.equal(day.left(), 0);
  day.take({ left: 900, running: true, sun: 0.997 });
  assert.equal(day.left(), 0);
  day.take({ left: 5000, running: true, sun: 0.98 });
  assert.equal(day.left(), 5000);
  // But while the sun is still up, every moment that is left counts.
  pass(4500);
  day.take({ left: 700, running: true, sun: 0.9977 });
  assert.equal(day.left(), 700);
  pass(700);
  day.take({ left: 300, running: true, sun: 0.999 });
  assert.equal(day.left(), 0);
});
test('an answer that was long on its way does not shorten the visit, a different one does', () => {
  const { read, pass } = clockAt(),
    day = daylight(read);
  day.take({ left: minutes(5), running: true, sun: 0 });
  pass(minutes(1));
  // This one took three seconds back and forth, and was measured at the end.
  const asked = day.now();
  pass(3000);
  day.take({ left: minutes(4) - 3000, running: true, sun: 0.21 }, asked);
  assert.equal(day.left(), minutes(4) - 3000);
  // More time and a visit that is really shorter are believed.
  day.take({ left: minutes(9) - 3000, running: true, sun: 0.21 });
  assert.equal(day.left(), minutes(9) - 3000);
  day.take({ left: minutes(2), running: true, sun: 0.5 });
  assert.equal(day.left(), minutes(2));
  day.take({ left: 0, running: false, sun: 0 });
  assert.equal(day.left(), 0);
});
test('the sun never steps back when time is added, only slows down; a new visit has a new sun', () => {
  const { read, pass } = clockAt(),
    day = daylight(read),
    seen = [];
  day.take({ left: minutes(5), running: true, sun: 0 });
  for (let i = 0; i < 4; i++) {
    pass(minutes(1));
    seen.push(day.sun());
  }
  // The server's figure is a little behind what is shown: nothing moves back.
  day.take({ left: minutes(6), running: true, sun: 0.7996 });
  seen.push(day.sun());
  const speed = [];
  for (let i = 0; i < 6; i++) {
    pass(minutes(1));
    const was = seen.at(-1);
    seen.push(day.sun());
    speed.push(seen.at(-1) - was);
  }
  assert(seen.every((v, i) => !i || v >= seen[i - 1]), String(seen));
  assert(speed.every((v) => v < 0.05), 'slower than the fifth of the way per minute before');
  assert.equal(seen.at(-1), 1);
  day.take({ left: minutes(5), running: true, sun: 0.001 });
  assert(Math.abs(day.sun() - 0.001) < 1e-9);
  assert.deepEqual([noon.left(), noon.since(), noon.sun()], [Infinity, 0, 0.5]);
});
test('evening comes gently in the last minute, and the night is over in a few seconds', () => {
  assert.deepEqual([evening(minutes(15)), evening(minutes(2)), evening(0)], [0, 0, 1]);
  const steps = Array.from({ length: 71 }, (_, i) => evening((70 - i) * 1000));
  assert(steps.every((v, i) => !i || (v >= steps[i - 1] && v - steps[i - 1] < 0.03)));
  assert.deepEqual(nightfall(0), { dark: 0, veil: 0 });
  assert.deepEqual(nightfall(bedtime), { dark: 1, veil: 1 });
  assert(nightfall(1).dark > 0.1 && nightfall(1).veil === 0, 'the world darkens before the stars cover it');
  assert(bedtime >= 4 && bedtime <= 7);
});
