// Runs the real API module in workerd with Cloudflare's local D1 (Miniflare).
// Covers what the SQLite adapter cannot prove: D1 statement compilation,
// trigger support and change counting, the D1 function allow-list, batch
// atomicity and concurrent requests through one Worker. Synthetic data only.
//
//   npm ci --prefix scripts/workerd --ignore-scripts --no-audit --no-fund
//   node scripts/workerd/d1.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { heaviest, kind } from '../../public/game/voice-rules.js';
import { silence } from '../voice-sample.mjs';
import { asVoice } from '../../voice-sound.mjs';

const roles = ['beginner', 'advanced', 'parent'];
const tokens = Object.fromEntries(roles.map((r) => [r, randomBytes(32).toString('hex')]));
const keys = Object.fromEntries(roles.map((r) => [createHash('sha256').update(tokens[r]).digest('hex'), r]));
const today = '2026-12-21';
const clock = '2026-12-21T08:00:00Z';

// The static ES module graph of the test entry, every file as an ES module
// (wrangler bundles .js and .mjs alike). No dynamic imports are involved.
const root = new URL('../../', import.meta.url);
function graph(entry, seen = new Map()) {
  const path = fileURLToPath(entry);
  if (seen.has(path)) return seen;
  seen.set(path, { type: 'ESModule', path });
  const source = readFileSync(entry, 'utf8');
  for (const [, spec] of source.matchAll(/^\s*(?:import|export)\b[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/gm))
    graph(new URL(spec, entry), seen);
  return seen;
}
const modules = [...graph(new URL('./entry.mjs', import.meta.url)).values()];

async function worker(t) {
  // Miniflare 5 still accepts the documented v4 shape through its converter.
  const mf = new Miniflare(convertV4MiniflareOptions({
    workers: [
      {
        name: 'homework',
        modules,
        modulesRoot: fileURLToPath(root),
        // Same date as wrangler.jsonc.
        compatibilityDate: '2026-12-03',
        bindings: { KEYS: JSON.stringify(keys) },
        d1Databases: ['DB'],
      },
    ],
  }));
  t.after(() => mf.dispose());
  const send = async (role, path, body, at = clock) => {
    const response = await mf.dispatchFetch('http://local.test/api/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: 'Bearer ' + tokens[role], 'X-Test-Now': at, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  };
  // A voice bubble travels as it is, not as JSON.
  const voice = (role, method, id, body, at = clock) =>
    mf.dispatchFetch('http://local.test/api/game/voice?id=' + id, {
      method,
      headers: { Authorization: 'Bearer ' + tokens[role], 'X-Test-Now': at, ...(body && { 'Content-Type': kind }) },
      body,
    });
  const json = async (...args) => {
    const r = await send(...args);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return r.body;
  };
  const sql = async (text, params = [], mode = 'all') => {
    const response = await mf.dispatchFetch('http://local.test/__test/sql', {
      method: 'POST',
      body: JSON.stringify({ sql: text, params, mode }),
    });
    const body = await response.json();
    assert.equal(response.status, 200, JSON.stringify(body));
    return body;
  };
  return { send, json, sql, voice };
}

test('fresh D1: concurrent first requests migrate once and agree', async (t) => {
  const { send, sql } = await worker(t);
  const results = await Promise.all([
    send('parent', 'parent'),
    send('beginner', 'today'),
    send('advanced', 'world'),
    send('beginner', 'world?game=1'),
  ]);
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200, 200]);
  const { results: version } = await sql('SELECT version FROM app_schema');
  assert.deepEqual(version, [{ version: 8 }]);
  const { results: triggers } = await sql("SELECT name FROM sqlite_master WHERE type='trigger' ORDER BY name");
  assert.equal(triggers.length, 8);
  const { results: time } = await sql('SELECT student,baseline,bonus,used,since,ends,path FROM game_time ORDER BY student');
  assert.deepEqual(time, ['advanced', 'beginner'].map((student) => ({ student, baseline: 0, bonus: 0, used: 0, since: null, ends: null, path: 0 })));
});

test('earned game time on D1: one visit for every tab, exact milliseconds, nothing twice', async (t) => {
  const { json, send, sql } = await worker(t);
  await json('parent', 'parent');
  const at = (seconds) => new Date(Date.parse(clock) + seconds * 1000).toISOString();
  const award = (subject, seconds, commandId = randomUUID()) =>
    send('parent', 'parent/manual-progress', { student: 'beginner', subject, commandId }, at(seconds));
  const look = (seconds) => json('beginner', 'world?game=1', undefined, at(seconds));
  const night = { left: 0, running: false, sun: 0 };
  assert.deepEqual(await look(0), { student: 'beginner', time: night });
  await Promise.all(['math', 'english', 'reading', 'math', 'english'].map((subject) => award(subject, 0)));
  assert.deepEqual((await look(1)).time, { left: 300000, running: false, sun: 0 });
  // Ten tabs go in at once.
  const inside = await Promise.all(Array.from({ length: 10 }, () => json('beginner', 'game/enter', {}, at(2))));
  for (const { time, progress } of inside) {
    assert.deepEqual(time, { left: 300000, running: true, sun: 0 });
    assert.deepEqual(progress, { math: 2, english: 2, reading: 1 });
  }
  // The last subject of the second series, sent five times with one command,
  // while a parent's bonus is sent three times.
  const id = randomUUID(),
    bonus = randomUUID();
  const replies = await Promise.all([
    ...Array.from({ length: 5 }, () => award('reading', 122, id)),
    ...Array.from({ length: 3 }, () => send('parent', 'parent/game-time', { student: 'beginner', commandId: bonus }, at(122))),
    ...Array.from({ length: 3 }, () => send('beginner', 'game/enter', {}, at(122))),
  ]);
  assert(replies.every((r) => r.status === 200));
  assert.equal(replies.slice(5, 8).filter((r) => r.body.applied).length, 1);
  assert.deepEqual((await look(122)).time, { left: 780000, running: true, sun: 0.4 });
  const { results } = await sql("SELECT bonus,used,ends-since AS span,typeof(since) AS kind,typeof(ends) AS kinds,typeof(used) AS whole FROM game_time WHERE student='beginner'");
  assert.deepEqual(results, [{ bonus: 1, used: 3, span: 780000, kind: 'integer', kinds: 'integer', whole: 'integer' }]);
  assert.equal((await send('beginner', 'parent/game-time', { student: 'beginner', commandId: randomUUID() })).status, 403);
  // Gifts move until the last moment, and stay where they are after it.
  await Promise.all(Array.from({ length: 4 }, () => award('reading', 200)));
  const [gift] = (await json('beginner', 'game/gift', { op: 'make', source: 'crystals' }, at(901.9))).gifts;
  assert.equal(gift.holder, 'beginner');
  const put = { op: 'put', id: gift.id, version: gift.version, island: 'advanced', x: 6, z: 1 };
  const late = await send('beginner', 'game/gift', put, at(902));
  assert.deepEqual([late.status, late.body], [403, { error: 'asleep', time: night }]);
  assert.deepEqual(await json('beginner', 'game/enter', {}, at(903)), { student: 'beginner', time: night });
  assert.deepEqual((await sql('SELECT holder,version FROM game_gifts')).results, [{ holder: 'beginner', version: 1 }]);
  const dashboard = await json('parent', 'parent', undefined, at(904));
  assert.deepEqual(dashboard.today.map((girl) => girl.time), [night, night]);
  assert(dashboard.commands.includes(bonus));
});

test('voice bubbles on D1: whole recordings, one per child, nothing twice, and looks that never open one', async (t) => {
  const { json, send, sql, voice } = await worker(t);
  await json('parent', 'parent');
  await Promise.all(Array.from({ length: 11 }, () => send('parent', 'parent/manual-progress', { student: 'advanced', subject: 'reading', commandId: randomUUID() })));
  for (const student of ['beginner', 'advanced']) {
    await json('parent', 'parent/game-time', { student, commandId: randomUUID() });
    await json(student, 'game/enter', {});
  }
  const [first, second, answer] = [randomUUID(), randomUUID(), randomUUID()],
    // As heavy as a recording may be: a packet of silence and what fills it.
    heavy = asVoice('audio/webm', silence(5, { packet: [0xf8, 0xff, 0xfe, ...Array.from({ length: 180 }, (_, i) => i)] })),
    light = asVoice('audio/webm', silence(5));
  assert(heavy.length > heaviest * 0.95 && heavy.length <= heaviest, String(heavy.length));
  // Two recordings and their repetitions, all at once.
  const replies = await Promise.all([first, second, first, second, first, second].map((id) => voice('advanced', 'POST', id, id === first ? heavy : light))),
    sent = (await json('beginner', 'world?game=1')).voice.waiting;
  assert.deepEqual(replies.map((r) => r.status), [first, second, first, second, first, second].map((id) => (id === sent ? 200 : 409)));
  assert.deepEqual((await json('advanced', 'world?game=1')).voice, { waiting: null, sent });
  assert.equal((await voice('beginner', 'POST', answer, light)).status, 200);
  const { results: rows } = await sql("SELECT recipient,id,typeof(audio) AS kind,length(audio) AS bytes FROM voice_bubbles ORDER BY recipient");
  assert.deepEqual(rows, [
    { recipient: 'advanced', id: answer, kind: 'blob', bytes: light.length },
    { recipient: 'beginner', id: sent, kind: 'blob', bytes: (sent === first ? heavy : light).length },
  ]);
  // Byte for byte, only for her, as often as she needs.
  const heard = await voice('beginner', 'GET', sent);
  assert.deepEqual([heard.status, heard.headers.get('content-type'), heard.headers.get('cache-control')], [200, 'audio/webm', 'no-store']);
  assert.deepEqual(new Uint8Array(await heard.arrayBuffer()), sent === first ? heavy : light);
  assert.deepEqual([(await voice('advanced', 'GET', sent)).status, (await voice('parent', 'GET', sent)).status], [404, 403]);
  assert.equal((await voice('advanced', 'POST', randomUUID(), new Uint8Array(heaviest + 1))).status, 413);
  // The question of every look is answered by the index.
  const { results: plan } = await sql('EXPLAIN QUERY PLAN SELECT recipient,id FROM voice_bubbles');
  assert.match(plan[0].detail, /COVERING INDEX voice_bubbles_signs/);
  const { meta } = await sql('SELECT recipient,id FROM voice_bubbles');
  assert(meta.rows_read <= 2, String(meta.rows_read));
  // Heard to the end, said twice at once. The other bubble stays.
  assert.deepEqual((await Promise.all([1, 2].map(() => voice('beginner', 'DELETE', sent)))).map((r) => r.status), [200, 200]);
  assert.deepEqual((await sql('SELECT recipient,id FROM voice_bubbles')).results, [{ recipient: 'advanced', id: answer }]);
  // A page that never got its answer asks again: delivered, and not once more.
  const late = await voice('advanced', 'POST', sent, light);
  assert.deepEqual([late.status, await late.json()], [200, { voice: { waiting: answer, sent: null } }]);
  // One that nobody can play goes only by the print of exactly this recording.
  const print = (sound) => createHash('sha256').update(sound).digest('hex');
  assert.equal((await voice('advanced', 'DELETE', answer + '&unplayable=' + print(heavy))).status, 409);
  assert.equal((await sql('SELECT recipient,id FROM voice_bubbles')).results.length, 1);
  assert.equal((await voice('advanced', 'DELETE', answer + '&unplayable=' + print(light))).status, 200);
  assert.deepEqual((await sql('SELECT recipient,id FROM voice_bubbles')).results, []);
  assert.deepEqual((await sql('SELECT id,student,day FROM voice_receipts ORDER BY student')).results, [
    { id: sent, student: 'advanced', day: today },
    { id: answer, student: 'beginner', day: today },
  ]);
});

test('approval, manual awards and reads use D1 triggers, batches and allowed functions', async (t) => {
  const { json, send, sql } = await worker(t);
  const child = await json('advanced', 'today');
  const row = await json('advanced', 'submit', {
    day: child.day,
    version: child.version,
    answers: child.questions.map(() => 1),
    englishPracticed: child.english.map((w) => w.index),
    readingAnswer: 'תשובה',
  });
  const approval = { student: 'advanced', day: today, version: 0, submitted: row.submitted, subject: 'math' };
  // The reward insert changes two rows in D1 (ledger + counter trigger).
  assert.equal((await json('parent', 'parent/approve', approval)).grew, true);
  assert.equal((await json('parent', 'parent/approve', approval)).grew, false);
  const id = randomUUID();
  await json('parent', 'parent/manual-progress', { student: 'advanced', subject: 'math', commandId: id });
  await json('parent', 'parent/manual-progress', { student: 'advanced', subject: 'math', commandId: id });
  assert.deepEqual((await json('advanced', 'world')).progress, { math: 2, english: 0, reading: 0 });
  await json('parent', 'parent/game-time', { student: 'beginner', commandId: randomUUID() });
  assert.deepEqual((await json('beginner', 'world?game=1')).visit, { math: 2, english: 0, reading: 0 });
  const { results } = await sql(`SELECT p.subject, p.earned,
    (SELECT COUNT(*) FROM world_set_approvals s WHERE s.student=p.student AND s.subject=p.subject AND credited=1) AS ledger
    FROM world_progress p ORDER BY subject`);
  assert.deepEqual(results, [{ subject: 'math', earned: 1, ledger: 1 }]);
  // The worksheet poll reads the rejection count through json_valid/json_array_length.
  const reject = await send('parent', 'parent/reject', { ...approval, subject: 'english' });
  assert.equal(reject.status, 200);
  assert.equal((await json('advanced', 'world')).needsRevision, true);
});

test('concurrent parent commands through one Worker: exact durable totals', async (t) => {
  const { json, send, sql } = await worker(t);
  await json('beginner', 'today');
  const ids = Array.from({ length: 6 }, () => randomUUID());
  // Six distinct awards, each also sent twice (lost reply + retry), all at once.
  const awards = await Promise.all(
    [...ids, ...ids].map((commandId) =>
      send('parent', 'parent/manual-progress', { student: 'beginner', subject: 'reading', commandId }),
    ),
  );
  assert(awards.every((r) => r.status === 200));
  assert.equal((await json('beginner', 'world')).progress.reading, 6);
  const sets = await Promise.all(
    [randomUUID(), randomUUID(), randomUUID()].map((commandId) =>
      send('parent', 'new-set', { student: 'beginner', commandId, expectedVersion: 0 }),
    ),
  );
  assert.deepEqual(sets.map((r) => r.status).sort(), [200, 409, 409]);
  const { results } = await sql("SELECT version FROM daily WHERE student='beginner'");
  assert.deepEqual(results, [{ version: 1 }]);
});

test('a failing statement rolls back the whole new-set batch in D1', async (t) => {
  const { json, send, sql } = await worker(t);
  const before = await json('beginner', 'today');
  await sql(`CREATE TRIGGER fail_snapshot BEFORE INSERT ON refreshed_english
    BEGIN SELECT RAISE(ABORT, 'snapshot failed'); END`);
  const failed = await send('parent', 'new-set', { student: 'beginner', commandId: randomUUID(), expectedVersion: 0 });
  assert.equal(failed.status, 500);
  const { results } = await sql('SELECT COUNT(*) AS n FROM daily UNION ALL SELECT COUNT(*) FROM parent_commands');
  assert.deepEqual(results, [{ n: 0 }, { n: 0 }]);
  assert.deepEqual(await json('beginner', 'today'), before);
});

test('new-set applies saved settings in the same D1 transaction, and a failed plan write rolls back', async (t) => {
  const { json, send, sql } = await worker(t);
  const child = await json('beginner', 'today');
  const sibling = await json('advanced', 'today');
  const plan = { student: 'beginner', count: 8, englishCount: 6, readingLevel: 'hard', level: 'hard', topics: ['multiplication'] };
  await json('parent', 'parent/practice', plan);
  assert.deepEqual(await json('beginner', 'today'), child);
  const command = { student: 'beginner', commandId: randomUUID(), expectedVersion: 0 };
  // Reject only the adoption write for today, not the previously saved plan.
  await sql(`CREATE TRIGGER fail_today_plan BEFORE INSERT ON practice_plans
    WHEN NEW.starts='${today}' BEGIN SELECT RAISE(ABORT, 'plan failed'); END`);
  assert.equal((await send('parent', 'new-set', command)).status, 500);
  assert.deepEqual(await json('beginner', 'today'), child);
  const { results } = await sql("SELECT COUNT(*) AS n FROM daily UNION ALL SELECT COUNT(*) FROM parent_commands");
  assert.deepEqual(results,[{n:0},{n:0}]);
  await sql('DROP TRIGGER fail_today_plan');
  assert.equal((await json('parent', 'new-set', command)).applied, true);
  const issued = await json('beginner', 'today');
  assert.equal(issued.total,8);
  assert.equal(issued.english.length,6);
  assert.equal(issued.reading.level,'hard');
  assert(issued.questions.every(q=>q.includes('×')));
  assert.deepEqual(await json('advanced','today'),sibling);
  assert.equal((await json('parent','new-set',command)).applied,false);
  assert.deepEqual(await json('beginner','today'),issued);
});

test('rows read per progress poll: ledger scan before, counters after (three years of history)', async (t) => {
  const { json, sql } = await worker(t);
  await json('parent', 'parent');
  // ~3 years of one approval per child, subject and day, plus legacy rows.
  await sql(`WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i+1 FROM n WHERE i<1094),
      st(student) AS (VALUES ('beginner'),('advanced')),
      su(subject) AS (VALUES ('math'),('english'),('reading'))
    INSERT INTO world_set_approvals(student,day,version,subject,credited)
    SELECT student, date('2024-01-01', '+'||i||' days'), 0, subject, 1 FROM n, st, su`);
  const before = await sql(
    `SELECT subject,SUM(amount) AS count FROM (
      SELECT student,subject,1 AS amount FROM world_approvals
      UNION ALL SELECT student,subject,1 AS amount FROM world_set_approvals WHERE credited=1
      UNION ALL SELECT student,subject,count AS amount FROM world_manual_progress
    ) WHERE student=? GROUP BY subject`,
    ['beginner'],
  );
  const after = await sql(
    `SELECT student,subject,earned AS count FROM world_progress WHERE student=?
    UNION ALL SELECT student,subject,count FROM world_manual_progress WHERE student=?`,
    ['beginner', 'beginner'],
  );
  assert.deepEqual(
    before.results.map((r) => r.count),
    after.results.map((r) => r.count),
  );
  const progress = (await json('beginner', 'world')).progress;
  assert.deepEqual(progress, { math: 1095, english: 1095, reading: 1095 });
  console.log(
    'D1 rows read per child progress read: ledger %d, counters %d (%d set approvals stored)',
    before.meta.rows_read,
    after.meta.rows_read,
    2 * 3 * 1095,
  );
  assert(after.meta.rows_read <= 6);
});
