import test from 'node:test';
import assert from 'node:assert/strict';
import { watchWorld, sendGift } from './public/game/progress.js';

const student = 'beginner', progress = { math: 0, english: 0, reading: 3 };
const awake = { left: 200000, running: true, sun: 0.3 }, night = { left: 0, running: false, sun: 0 };
const gift = { id: 'beginner.rose', source: 'rose', creator: student, holder: student,
  version: 1, island: null, x: null, z: null };
// The page around the game: an address with a key, a document and a window.
function page(t) {
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const globals = { document: doc, window: new EventTarget(), location: { hash: '#key=' + 'a'.repeat(64) } };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
    globalThis[name] = value;
  }
  t.mock.method(globalThis, 'setInterval', () => {});
  return doc;
}

for (const hidden of [false, true]) {
  test('lost gift reply needs a new read after an older poll, hidden=' + hidden, async (t) => {
    const doc = page(t);
    const poll = Promise.withResolvers(), calls = [], changes = [];
    t.mock.method(globalThis, 'fetch', async (_, { method }) => {
      calls.push(method);
      if (method === 'POST') throw Error('lost reply');
      const gifts = calls.length === 1 ? await poll.promise : [gift];
      return Response.json({ student, progress, visit: progress, gifts, time: awake });
    });
    const refresh = watchWorld((_, changed) => changes.push(changed), assert.fail);
    doc.hidden = hidden;
    const result = sendGift({ op: 'make', source: 'rose' }, refresh);
    window.dispatchEvent(new Event('online'));
    await Promise.resolve();
    assert.deepEqual(calls, ['GET', 'POST']);
    poll.resolve([]);
    assert.deepEqual(await result, { gifts: [gift] });
    assert.deepEqual(calls, ['GET', 'POST', 'GET']);
    assert.deepEqual(changes, [true, false]);
  });
}

for (const lost of [false, true]) {
  test('a gift that arrives after sunset ends quietly, lost reply=' + lost, async (t) => {
    page(t);
    const seen = [];
    let asleep = false;
    t.mock.method(globalThis, 'fetch', async (path) => {
      if (path === '/api/game/gift') {
        asleep = true;
        if (lost) throw Error('lost reply');
        return Response.json({ error: 'asleep', time: night }, { status: 403 });
      }
      return Response.json(asleep ? { student, time: night } : { student, progress, visit: progress, gifts: [], time: awake });
    });
    const refresh = watchWorld((next, changed) => seen.push([next.time.running, changed, !!next.gifts]), assert.fail);
    await refresh();
    assert.deepEqual(await sendGift({ op: 'make', source: 'rose' }, refresh), { error: 'asleep' });
    await refresh();
    // The page hears that the sun has set, and the world is not built again.
    assert.deepEqual(seen.slice(0, 2), [[true, true, true], [false, false, false]]);
  });
}

test('going in waits for the look before it, asks once, and knows when it asked', async (t) => {
  const doc = page(t);
  const poll = Promise.withResolvers(), calls = [], seen = [];
  let clock = 0;
  t.mock.method(globalThis, 'fetch', async (path, { method, headers, body }) => {
    calls.push(method + ' ' + path);
    assert.equal(headers.Authorization, 'Bearer ' + 'a'.repeat(64));
    assert.equal(body, undefined);
    if (method === 'GET') await poll.promise;
    clock += 100;
    return Response.json({ student, progress, visit: progress, gifts: [], time: method === 'POST' ? awake : { left: 300000, running: false, sun: 0 } });
  });
  const refresh = watchWorld((next, changed, asked) => seen.push([next.time.running, changed, asked]), assert.fail, () => clock);
  const inside = refresh({ enter: true });
  // An ordinary look in between shares the answer, also in a hidden tab.
  doc.hidden = true;
  window.dispatchEvent(new Event('online'));
  poll.resolve();
  assert.equal((await inside).time.running, true);
  assert.deepEqual(calls, ['GET /api/world?game=1', 'POST /api/game/enter']);
  assert.deepEqual(seen, [[false, true, 0], [true, false, 100]]);
});
