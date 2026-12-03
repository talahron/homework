import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('two tracks, instant feedback, shared results, and disk persistence', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'homework-'));
  const db = join(dir, 'test.sqlite');
  let server;
  async function start() {
    server = spawn(process.execPath, [fileURLToPath(new URL('./local.mjs', import.meta.url))], {
      env: { ...process.env, DB_PATH: db, PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const address = await Promise.race([
      once(server.stdout, 'data').then(([data]) => String(data).trim()),
      once(server, 'exit').then(() => { throw new Error('Local server exited before starting'); }),
    ]);
    return (path, payload) => fetch(address + path, payload === undefined ? undefined : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
  }
  async function stop() {
    if (server && server.exitCode === null && server.signalCode === null) {
      const exited = once(server, 'exit');
      server.kill();
      await exited;
    }
  }

  try {
    let request = await start();
    assert.match(await (await request('/?child=beginner')).text(), /lang="he" dir="rtl"/);
    assert.equal((await (await request('/api/profiles')).json()).length, 2);
    assert.deepEqual(await (await request('/api/work/beginner')).json(), {
      label: 'מסלול א׳', exercises: ['3 + 4', '11 − 5', '6 + 3'],
    });
    assert.deepEqual(await (await request('/api/work/beginner/check', { index: 0, answer: 7 })).json(), { correct: true });
    assert.deepEqual(await (await request('/api/work/beginner/check', { index: 1, answer: 5 })).json(), { correct: false });
    assert.equal((await request('/api/work/advanced/submit', { answers: [56, 8] })).status, 400);
    let response = await request('/api/work/beginner/submit', { answers: [7, 5, 9] });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { score: 2, total: 3 });
    response = await request('/api/work/advanced/submit', { answers: [56, 8, 383, 269] });
    assert.deepEqual(await response.json(), { score: 4, total: 4 });
    await stop();
    request = await start();
    const results = await (await request('/api/results')).json();
    assert.equal(results.length, 2);
    assert.deepEqual(results.map(row => [row.score, row.total]), [[4, 4], [2, 3]]);
    assert.equal(results[1].exercises[1].expected, 6);
    assert.equal(results[1].exercises[1].answer, 5);
  } finally {
    await stop();
    await rm(dir, { recursive: true, force: true });
  }
});
