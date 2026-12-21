import test from 'node:test';
import assert from 'node:assert/strict';
import { watchWorld, sendGift } from './public/game/progress.js';

for (const hidden of [false, true]) {
  test('lost gift reply needs a new read after an older poll, hidden=' + hidden, async (t) => {
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const globals = { document: doc, window: new EventTarget(), location: { hash: '#key=' + 'a'.repeat(64) } };
    for (const [name, value] of Object.entries(globals)) {
      const original = Object.getOwnPropertyDescriptor(globalThis, name);
      t.after(() => original ? Object.defineProperty(globalThis, name, original) : delete globalThis[name]);
      globalThis[name] = value;
    }
    t.mock.method(globalThis, 'setInterval', () => {});
    const student = 'beginner', progress = { math: 0, english: 0, reading: 3 };
    const gift = { id: 'beginner.rose', source: 'rose', creator: student, holder: student,
      version: 1, island: null, x: null, z: null };
    const poll = Promise.withResolvers(), calls = [], changes = [];
    t.mock.method(globalThis, 'fetch', async (_, { method }) => {
      calls.push(method);
      if (method === 'POST') throw Error('lost reply');
      const gifts = calls.length === 1 ? await poll.promise : [gift];
      return Response.json({ student, progress, visit: progress, gifts });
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
