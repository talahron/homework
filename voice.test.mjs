// Voice bubbles on the server: who may send, hear and delete one, that nothing
// is ever sent twice or lost, and that an ordinary look at the world never
// touches a recording. The recordings are silence, made by the tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sqliteD1 } from './sqlite-d1.mjs';
import { handleApi } from './app.mjs';
import { isVoice, soundLength } from './game-voice.mjs';
import { migrations, SCHEMA_VERSION, tables } from './schema.mjs';
import { blowers, heaviest, kind, longest, opens, spoken } from './public/game/voice-rules.js';
import { silence } from './scripts/voice-sample.mjs';

const roles = ['beginner', 'advanced', 'parent'];
const tokens = Object.fromEntries(roles.map((r, i) => [r, 'abc'[i].repeat(64)]));
const keys = Object.fromEntries(roles.map((r) => [createHash('sha256').update(tokens[r]).digest('hex'), r]));
const morning = Date.parse('2026-12-21T08:00:00Z');
const minutes = (n) => n * 60000;
const night = { left: 0, running: false, sun: 0 };
const voice = silence(spoken),
  // Another one, to tell them apart.
  other = silence(spoken, { packet: [0xf8, 0xff, 0xfe, 0] });

// Both children play, and the elder one is at stage 11.
async function family(t, { stages = { advanced: opens }, playing = true, sql = new DatabaseSync(':memory:') } = {}) {
  t.after(() => sql.close());
  let now = morning;
  const asked = [];
  const isolate = () => {
    const db = sqliteD1(sql);
    return { ...db, prepare: (text) => (asked.push(text), db.prepare(text)) };
  };
  const db = isolate();
  const call = (role, method, path, { body, type, on = db } = {}) =>
    handleApi(
      new Request('https://local.invalid/api/' + path, {
        method,
        headers: { Authorization: 'Bearer ' + tokens[role], ...(type && { 'Content-Type': type }) },
        body,
      }),
      on,
      new Date(now),
      keys,
    );
  const json = async (role, method, path, options) => {
    const r = await call(role, method, path, options);
    assert.equal(r.status, 200, await r.clone().text());
    return r.json();
  };
  const reply = async (r) => [r.status, await r.json()];
  const parent = (path, body) => json('parent', 'POST', 'parent/' + path, { body: JSON.stringify(body) });
  const give = (student, n = 1) => Promise.all(Array.from({ length: n }, () => parent('game-time', { student, commandId: randomUUID() })));
  await json('parent', 'GET', 'parent');
  for (const [student, n] of Object.entries(stages)) for (let i = 0; i < n; i++) await parent('manual-progress', { student, subject: 'english', commandId: randomUUID() });
  const enter = (student) => json(student, 'POST', 'game/enter');
  if (playing)
    for (const student of ['beginner', 'advanced']) {
      await give(student, 4);
      await enter(student);
    }
  return {
    sql, call, json, reply, parent, give, enter, isolate, asked,
    pass: (ms) => (now += ms),
    look: (student) => json(student, 'GET', 'world?game=1'),
    send: (student, id, body = voice, type = kind, on) => call(student, 'POST', 'game/voice?id=' + id, { body, type, on }),
    hear: (student, id) => call(student, 'GET', 'game/voice?id=' + id),
    heard: (student, id) => call(student, 'DELETE', 'game/voice?id=' + id),
    rows: (table) => sql.prepare('SELECT * FROM ' + table).all().map((row) => ({ ...row })),
  };
}
const bytes = async (r) => new Uint8Array(await r.arrayBuffer());

test('only a short WebM recording with one Opus track is a voice', () => {
  assert.equal(soundLength(voice), 5000);
  assert(isVoice(kind, voice) && isVoice('audio/webm', voice) && isVoice('Audio/WebM; codecs="opus"', voice));
  // Browsers differ in how they write one down.
  for (const [name, options] of Object.entries({
    'written while recording, without sizes': { live: true },
    'blocks in groups': { grouped: true },
    'the second track number': { number: 2 },
    'three frames in a packet': { packet: [0xfb, 3, 0xff, 0xfe], each: 60 },
    'two frames of ten milliseconds': { packet: [0xf1, 0xff, 0xfe] },
    'speech at low quality': { packet: [0x58, 0xff], each: 60 },
  }))
    assert.equal(soundLength(silence(spoken, options)).toFixed(), options.each === 60 ? '5040' : '5000', name);
  const refused = {
    nothing: new Uint8Array(),
    'some text': new TextEncoder().encode('{"audio":"hello"}'),
    'random bytes': Uint8Array.from({ length: 9000 }, (_, i) => (i * 7919) & 255),
    'a video container': silence(5, { type: 'matroska' }),
    'another codec': silence(5, { codec: 'A_VORBIS' }),
    'two tracks': silence(5, { tracks: 2 }),
    'packed blocks': silence(5, { flags: 0x82 }),
    'an impossible packet': silence(5, { packet: [0xfb, 48, 1] }),
    'no sound': silence(0),
    'one that is cut off': voice.subarray(0, voice.length - 1),
    'one with something behind it': Uint8Array.from([...voice, 7]),
    'one inside another': Uint8Array.from([...voice, ...voice]),
    'too long': silence(longest + 1),
    'too heavy': silence(5, { packet: [0xf8, ...Array(250).fill(1)] }),
  };
  for (const [name, file] of Object.entries(refused)) assert.equal(isVoice(kind, file), false, name);
  assert(refused['too heavy'].length > heaviest && soundLength(refused['too heavy']) === 5000);
  for (const type of [null, '', 'audio/mpeg', 'application/json', 'text/html; audio/webm', 'audio/webm;codecs=vorbis', 'video/webm']) assert.equal(isVoice(type, voice), false, String(type));
  // No cut and no single wrong byte ever makes it hang or throw.
  for (let i = 0; i < voice.length; i += 13) {
    soundLength(voice.subarray(0, i));
    soundLength(voice.with(i, voice[i] ^ 0xff));
  }
  assert(tables.voice_bubbles.includes('AND ' + heaviest + ')'), 'the table allows what the rules allow');
});

test('a bubble goes to the sister and to nobody else, in both directions', async (t) => {
  const { send, hear, heard, look, call, reply, rows } = await family(t);
  for (const [from, to, sound] of [['advanced', 'beginner', voice], ['beginner', 'advanced', other]]) {
    const id = randomUUID();
    assert.deepEqual((await look(to)).voice.waiting, null);
    // Whatever else a request says about the way, the link alone decides.
    const [status, answer] = await reply(await call(from, 'POST', 'game/voice?id=' + id + '&recipient=' + from + '&student=' + from, { body: sound, type: kind }));
    assert.deepEqual([status, answer.voice.sent], [200, id]);
    assert.deepEqual((await look(from)).voice.sent, id);
    assert.deepEqual((await look(to)).voice.waiting, id);
    assert.equal(rows('voice_bubbles').find((row) => row.id === id).recipient, to);
    // Its sender cannot listen to it or take it back, and a parent neither.
    assert.equal((await hear(from, id)).status, 404);
    assert.equal((await heard(from, id)).status, 200);
    assert.deepEqual([(await hear('parent', id)).status, (await heard('parent', id)).status, (await send('parent', randomUUID())).status], [403, 403, 403]);
    assert.deepEqual([(await call('nobody', 'GET', 'game/voice?id=' + id)).status, (await call('nobody', 'DELETE', 'game/voice?id=' + id)).status], [401, 401]);
    // A key in the address instead of the link opens nothing.
    assert.equal((await call('nobody', 'GET', 'game/voice?id=' + id + '&key=' + tokens[to])).status, 401);
    const r = await hear(to, id);
    assert.equal(r.status, 200);
    assert.deepEqual([r.headers.get('content-type'), r.headers.get('cache-control'), r.headers.get('x-content-type-options')], ['audio/webm', 'no-store', 'nosniff']);
    assert.deepEqual(await bytes(r), sound);
  }
  assert.equal(rows('voice_bubbles').length, 2);
});

test('only when she has heard it to the end is a bubble deleted, and then all of it', async (t) => {
  const { send, hear, heard, look, reply, rows } = await family(t);
  const id = randomUUID();
  await send('advanced', id);
  // Listening, also many times and from many tabs, keeps it.
  for (const r of await Promise.all([1, 2, 3].map(() => hear('beginner', id)))) assert.deepEqual(await bytes(r), voice);
  assert.equal((await look('beginner')).voice.waiting, id);
  // A key that is not hers deletes nothing.
  await heard('beginner', randomUUID());
  assert.equal(rows('voice_bubbles').length, 1);
  // Two tabs say so at once, and one of them again later.
  assert.deepEqual((await Promise.all([heard('beginner', id), heard('beginner', id)])).map((r) => r.status), [200, 200]);
  assert.deepEqual(rows('voice_bubbles'), []);
  assert.deepEqual([(await look('beginner')).voice, (await look('advanced')).voice], [{ waiting: null, sent: null }, { waiting: null, sent: null }]);
  assert.deepEqual(await reply(await hear('beginner', id)), [404, { error: 'gone', voice: { waiting: null, sent: null } }]);
  // What stays for a week is a key, her name and the day: nothing to listen to.
  assert.deepEqual(rows('voice_receipts'), [{ id, student: 'advanced', day: '2026-12-21' }]);
  // The late word of a slow tab does not delete the next bubble.
  const next = randomUUID();
  assert.equal((await send('advanced', next, other)).status, 200);
  await heard('beginner', id);
  assert.deepEqual(await bytes(await hear('beginner', next)), other);
});

test('a lost answer, a double tap and a second tab never send a bubble twice', async (t) => {
  const { send, heard, look, reply, rows, isolate } = await family(t);
  const id = randomUUID();
  const again = () => send('beginner', id, voice, kind, isolate());
  for (const [status, answer] of await Promise.all((await Promise.all([again(), again(), again()])).map(reply))) assert.deepEqual([status, answer.voice.sent], [200, id]);
  assert.equal(rows('voice_bubbles').length, 1);
  assert.deepEqual(await reply(await again()), [200, { voice: { waiting: null, sent: id } }]);
  // Her sister hears it before the page, which never got its answer, asks again.
  await heard('advanced', id);
  assert.deepEqual(await reply(await again()), [200, { voice: { waiting: null, sent: null } }]);
  assert.equal((await look('advanced')).voice.waiting, null);
  assert.deepEqual([rows('voice_bubbles').length, rows('voice_receipts').length], [0, 1]);
  // The same key from the other child is no second bubble and no answer to hers.
  assert.equal((await send('advanced', id)).status, 409);
  assert.deepEqual(rows('voice_bubbles'), []);
});

test('an unheard bubble is never replaced, and says that it is still there', async (t) => {
  const { send, hear, heard, look, reply, rows } = await family(t);
  const [first, second, answer] = [randomUUID(), randomUUID(), randomUUID()];
  // Two tabs send at the same moment: one of them wins, whole.
  const results = await Promise.all([send('advanced', first), send('advanced', second, other)].map(async (r) => reply(await r)));
  assert.deepEqual(results, [[200, { voice: { waiting: null, sent: first } }], [409, { error: 'waiting', voice: { waiting: null, sent: first } }]]);
  assert.deepEqual(await bytes(await hear('beginner', first)), voice);
  assert.deepEqual(rows('voice_receipts').map((row) => row.id), [first]);
  // Her sister can answer meanwhile: each has a place of her own.
  assert.equal((await send('beginner', answer, other)).status, 200);
  assert.deepEqual((await look('advanced')).voice, { waiting: answer, sent: first });
  assert.deepEqual((await look('beginner')).voice, { waiting: first, sent: answer });
  // After it was heard there is room again, for the same recording as well.
  await heard('beginner', first);
  assert.equal((await send('advanced', second, other)).status, 200);
  assert.deepEqual(await bytes(await hear('beginner', second)), other);
});

test('an ordinary look tells that a bubble waits and never opens a recording', async (t) => {
  const { send, look, json, call, asked, sql } = await family(t);
  const id = randomUUID();
  await send('advanced', id);
  asked.length = 0;
  const world = await look('beginner');
  assert.deepEqual(world.voice, { waiting: id, sent: null });
  assert.deepEqual(Object.keys(world).sort(), ['gifts', 'progress', 'student', 'time', 'visit', 'voice']);
  await json('beginner', 'POST', 'game/enter');
  for (const [role, path] of [['beginner', 'world'], ['beginner', 'today'], ['parent', 'parent']]) {
    const text = await (await call(role, 'GET', path)).text();
    assert(!/voice|audio|webm/i.test(text) && !text.includes(id), path);
  }
  const about = [...new Set(asked.filter((text) => /voice_/.test(text) && !text.includes('sqlite_master')))];
  assert.deepEqual(about, ['SELECT recipient,id FROM voice_bubbles']);
  assert(asked.every((text) => !/\baudio\b|\*/.test(text.replace(/COUNT\(\*\)/g, '')) || !text.includes('voice')), 'nobody asks for the sound');
  const plan = sql.prepare('EXPLAIN QUERY PLAN ' + about[0]).all().map((row) => row.detail).join();
  assert.match(plan, /COVERING INDEX voice_bubbles_signs/);
});

test('bubbles belong to a visit: none without time, none after it, and never more time', async (t) => {
  const { send, hear, heard, look, reply, rows, give, enter, pass } = await family(t, { playing: false });
  const id = randomUUID(),
    late = randomUUID();
  const asleep = async (r, time = night) => assert.deepEqual(await reply(await r), [403, { error: 'asleep', time }]);
  await asleep(send('advanced', id));
  // Minutes that wait are not a visit yet.
  await give('advanced');
  await asleep(send('advanced', id), { left: minutes(5), running: false, sun: 0 });
  assert.deepEqual([rows('voice_bubbles'), rows('voice_receipts')], [[], []]);
  await enter('advanced');
  pass(minutes(2));
  const before = rows('game_time');
  assert.equal((await send('advanced', id)).status, 200);
  assert.deepEqual(rows('game_time'), before, 'sending changes no minute');
  // Her sister has no time: she neither sees nor hears it, and it waits.
  assert.deepEqual(await look('beginner'), { student: 'beginner', time: night });
  await asleep(hear('beginner', id));
  pass(minutes(3));
  await asleep(send('advanced', late));
  pass(minutes(60 * 24 * 30));
  await give('beginner');
  await enter('beginner');
  const visit = rows('game_time');
  assert.equal((await look('beginner')).voice.waiting, id);
  assert.deepEqual(await bytes(await hear('beginner', id)), voice);
  // The sun sets while it plays its last second. She has heard it, so it may go.
  pass(minutes(5));
  await asleep(hear('beginner', id));
  assert.equal((await heard('beginner', id)).status, 200);
  assert.deepEqual(rows('voice_bubbles'), []);
  assert.deepEqual(rows('game_time'), visit, 'neither listening nor letting go changes a minute');
});

test('the blowers stand in both worlds or in none, from stage 11 of either child on', async (t) => {
  const { look, parent, send, reply, call } = await family(t, { stages: { beginner: opens - 1 } });
  const grow = (student, subject) => parent('manual-progress', { student, subject, commandId: randomUUID() });
  for (const child of ['beginner', 'advanced']) {
    assert.equal('voice' in (await look(child)), false);
    assert.deepEqual(await reply(await send(child, randomUUID())), [403, { error: 'locked' }]);
  }
  await grow('beginner', 'english');
  for (const child of ['beginner', 'advanced']) assert.deepEqual((await look(child)).voice, { waiting: null, sent: null });
  // Any subject counts, and no total is read as text.
  const at = (math, english, reading) => ({ math, english, reading });
  assert.deepEqual([blowers(at(10, 10, 10), at(10, 10, 10)), blowers(at(0, 0, 11), at(0, 0, 0)), blowers(at(0, 0, 0), at(25, 0, 0))], [false, true, true]);
  // Somebody else's method or a key that is none.
  assert.equal((await call('beginner', 'PUT', 'game/voice?id=' + randomUUID(), { body: voice, type: kind })).status, 405);
  for (const id of ['', 'short', 'x'.repeat(65), "a' OR '1'='1' --"]) assert.equal((await send('beginner', encodeURIComponent(id))).status, 400);
});

test('what is no voice is not saved, and the answer says so', async (t) => {
  const { send, reply, rows } = await family(t);
  const id = randomUUID();
  assert.deepEqual(await reply(await send('advanced', id, Uint8Array.from({ length: heaviest + 1 }))), [413, { error: 'large' }]);
  for (const [body, type] of [[voice, 'text/html'], [new TextEncoder().encode('hello, how are you?'), kind], [silence(longest + 1), kind], [new Uint8Array(), kind]])
    assert.deepEqual(await reply(await send('advanced', id, body, type)), [400, { error: 'invalid' }]);
  assert.deepEqual([rows('voice_bubbles'), rows('voice_receipts')], [[], []]);
  // The key is still good for the real recording.
  assert.equal((await send('advanced', id)).status, 200);
});

test('gifts, progress and homework are what they were, and the keys go after a week', async (t) => {
  const { sql, send, hear, heard, look, json, pass, rows, give, enter } = await family(t, { stages: { advanced: 12, beginner: 11 } });
  await json('beginner', 'GET', 'today');
  sql.exec("INSERT INTO game_gifts VALUES ('beginner.rose','beginner','rose',3,NULL,'advanced',6,1)");
  const names = sql.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'voice_%'").all().map((row) => row.name),
    everything = () => names.map((name) => [name, rows(name)]),
    before = everything(),
    { progress, gifts } = await look('advanced');
  const id = randomUUID();
  await send('advanced', id);
  await hear('beginner', id);
  await heard('beginner', id);
  assert.deepEqual(everything(), before);
  const after = await look('advanced');
  assert.deepEqual([after.progress, after.gifts], [progress, gifts]);
  // A bubble that nobody has heard does not go with the keys.
  const waiting = randomUUID();
  await send('advanced', waiting);
  pass(minutes(60 * 24 * 9));
  await json('parent', 'GET', 'parent');
  assert.deepEqual(rows('voice_receipts'), []);
  await give('beginner');
  await enter('beginner');
  assert.deepEqual(await bytes(await hear('beginner', waiting)), voice);
});

test('the upgrade adds two empty tables and changes no row; until then the world is as before', async (t) => {
  const sql = new DatabaseSync(':memory:');
  // The version before, in use: progress, time, a present and a worksheet.
  for (const m of migrations.filter((m) => m.version < 8)) sql.exec(readFileSync(new URL('./migrations/' + m.name + '.sql', import.meta.url), 'utf8'));
  sql.exec(`INSERT INTO world_manual_progress VALUES ('advanced','math',14),('beginner','reading',12);
    INSERT INTO game_bonus VALUES ('an-old-command-id','advanced','2026-12-20');
    UPDATE game_time SET bonus=3 WHERE student='advanced';
    INSERT INTO game_gifts VALUES ('advanced.crystals','advanced','crystals',2,'advanced',NULL,NULL,NULL);
    INSERT INTO daily VALUES ('beginner','2026-12-20',0,'2026-12-20T15:00:00.000Z',1,'{"math":[{"question":"1 + 1","expected":2,"answer":2,"correct":true}],"reviewedSubjects":[]}')`);
  const names = sql.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((row) => row.name).filter((name) => name !== 'app_schema'),
    dump = () => names.map((name) => [name, sql.prepare('SELECT * FROM ' + name).all().map((row) => ({ ...row }))]),
    before = dump();
  const db = sqliteD1(sql),
    ask = (role, method, path, body, type) =>
      handleApi(new Request('https://local.invalid/api/' + path, { method, headers: { Authorization: 'Bearer ' + tokens[role], ...(type && { 'Content-Type': type }) }, body }), db, new Date(morning), keys);
  t.after(() => sql.close());
  // A game bookmark may be the first request after the deploy.
  const world = await (await ask('advanced', 'GET', 'world?game=1')).json();
  assert.deepEqual([world.time.left, 'voice' in world, world.gifts.length], [minutes(15), false, 1]);
  await ask('advanced', 'POST', 'game/enter');
  assert.deepEqual(await (await ask('advanced', 'POST', 'game/voice?id=' + randomUUID(), voice, kind)).json(), { error: 'locked' });
  assert.equal((await ask('advanced', 'DELETE', 'game/voice?id=' + randomUUID())).status, 200);
  assert.equal(sql.prepare('SELECT version FROM app_schema').get().version, 7);
  sql.exec("UPDATE game_time SET used=0,since=NULL,ends=NULL,path=0");
  assert.equal((await ask('parent', 'GET', 'parent')).status, 200);
  assert.equal(sql.prepare('SELECT version FROM app_schema').get().version, SCHEMA_VERSION);
  assert.deepEqual(dump(), before);
  assert.deepEqual([sql.prepare('SELECT COUNT(*) n FROM voice_bubbles').get().n, sql.prepare('SELECT COUNT(*) n FROM voice_receipts').get().n], [0, 0]);
  await ask('advanced', 'POST', 'game/enter');
  assert.deepEqual((await (await ask('advanced', 'GET', 'world?game=1')).json()).voice, { waiting: null, sent: null });
  // The table itself refuses what is no recording, or too much of one.
  const put = sql.prepare("INSERT INTO voice_bubbles VALUES ('beginner','0123456789abcdef',?)");
  for (const bad of ['a text', 7, new Uint8Array(), new Uint8Array(heaviest + 1), null]) assert.throws(() => put.run(bad));
  assert.throws(() => sql.prepare("INSERT INTO voice_bubbles VALUES ('parent','0123456789abcdef',?)").run(voice));
});
