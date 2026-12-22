// Response headers, public asset hygiene, snapshot privacy and 3D resource
// ownership. Synthetic keys only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createLocalServer, staticHeaders } from './local.mjs';
import { access } from './access.mjs';
import { group, oval, batch, release, tube } from './public/game/shape.js';

const tokens = { beginner: 'a'.repeat(64), advanced: 'b'.repeat(64), parent: 'c'.repeat(64) };
const keys = Object.fromEntries(Object.entries(tokens).map(([r, t]) => [createHash('sha256').update(t).digest('hex'), r]));

test('static assets carry a restrictive policy; the local server mirrors production headers', async (t) => {
  const headers = staticHeaders();
  const csp = headers['Content-Security-Policy'];
  for (const directive of [
    "default-src 'self'",
    "script-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
  ])
    assert(csp.includes(directive), directive);
  assert(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'));
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Referrer-Policy'], 'no-referrer');
  assert.match(headers['Permissions-Policy'], /microphone=\(\)/);
  const db = new DatabaseSync(':memory:');
  const server = createLocalServer(db, keys).listen(0, '127.0.0.1');
  t.after(() => {
    server.close();
    db.close();
  });
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const path of ['/', '/ui.js', '/progression.js', '/game/', '/game/main.js']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('content-security-policy'), csp, path);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  }
  const api = await fetch(origin + '/api/today', { headers: { Authorization: 'Bearer ' + tokens.beginner } });
  assert.equal(api.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(api.headers.get('cache-control'), 'no-store');
  assert.equal(api.headers.get('referrer-policy'), 'no-referrer');
  // Credentials are never accepted from the query string.
  const query = await fetch(origin + '/api/today?key=' + tokens.beginner);
  assert.equal(query.status, 401);
});

test('no public asset contains a link digest; pages load no inline or external script', () => {
  const digests = Object.keys(access);
  const walk = (dir) =>
    readdirSync(dir).flatMap((name) => {
      const path = dir + '/' + name;
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
  for (const path of walk('public')) {
    const text = readFileSync(path, 'latin1');
    for (const digest of digests) assert(!text.includes(digest), path);
  }
  for (const page of ['public/index.html', 'public/game/index.html']) {
    const html = readFileSync(page, 'utf8');
    assert(!/<script(?![^>]*\bsrc=)[^>]*>/.test(html), 'inline script in ' + page);
    assert(!/(src|href)="https?:/.test(html), 'external resource in ' + page);
    assert(!/\sstyle="/.test(html), 'inline style in ' + page);
  }
});

test('releasing one model disposes only what it owns', () => {
  const disposed = new Set();
  const watch = (resource) => resource.addEventListener('dispose', () => disposed.add(resource));
  const make = () => {
    const root = group();
    const a = oval(root, '#ffffff', 0, 0, 0, 1, 1, 1);
    const b = oval(root, '#000000', 1, 0, 0, 1, 1, 1);
    const swept = tube(root, '#ffffff', 0.1, [
      [0, 0, 0],
      [1, 1, 0],
    ]);
    return { root, a, b, swept };
  };
  const first = make(),
    second = make();
  const sharedGeometry = first.a.geometry,
    sharedMaterial = first.a.material,
    ownedGeometry = first.swept.geometry;
  assert.equal(sharedGeometry, second.a.geometry);
  batch(second.root, 'both', { own: true });
  const merged = second.root.children.find((c) => c.isMesh);
  for (const r of [sharedGeometry, sharedMaterial, ownedGeometry, merged.geometry, merged.material]) watch(r);
  const counts = release(second.root);
  assert(disposed.has(merged.geometry) && disposed.has(merged.material));
  assert(!disposed.has(sharedGeometry) && !disposed.has(sharedMaterial), 'shared cache stays alive');
  assert(!disposed.has(ownedGeometry), 'the other model keeps its own resources');
  assert.equal(second.root.parent, null);
  assert.deepEqual(counts, { geometries: 1, materials: 1, textures: 0 });
  release(first.root);
  assert(disposed.has(ownedGeometry));
  assert(!disposed.has(sharedGeometry));
  // By default every baked model draws with the one shared island material.
  const third = make(),
    fourth = make();
  const baked = [third, fourth].map(({ root }) => {
    batch(root);
    return root.children.find((c) => c.isMesh);
  });
  assert.equal(baked[0].material, baked[1].material);
  for (const mesh of baked) for (const r of [mesh.geometry, mesh.material]) watch(r);
  assert.deepEqual(release(third.root), { geometries: 1, materials: 0, textures: 0 });
  assert(disposed.has(baked[0].geometry) && !disposed.has(baked[1].geometry));
  assert(!disposed.has(baked[0].material), 'the island material outlives one model');
});
