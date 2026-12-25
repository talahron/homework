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
import { batch, box, flat, group, leaf, oval, release, sculpt, tube } from './public/game/shape.js';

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
  // Only the game may ask for the microphone, for itself and nobody else.
  assert.deepEqual(staticHeaders('/game/'), { ...headers, 'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()' });
  assert.deepEqual(staticHeaders('/index.html'), headers);
  // As Cloudflare reads the file: every block that fits adds, "!" takes back.
  assert.deepEqual(staticHeaders('/a/b', '# no\n/*\n  X: 1\n  Y: 1\n/a/*\n  X: 2\n  ! Y\n  Y: 3\n/b/*\n  X: 4\n'), { X: '1, 2', Y: '3' });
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
    assert.match(response.headers.get('permissions-policy'), path.startsWith('/game/') ? /^microphone=\(self\), camera=\(\)/ : /^microphone=\(\), camera=\(\)/, path);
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

test('a preview of a branch gets its own database, never the one with the real homework', () => {
  const config = JSON.parse(readFileSync('./wrangler.jsonc', 'utf8')),
    [real, ...others] = config.d1_databases,
    previews = config.previews.d1_databases;
  assert.deepEqual([others.length, real.binding, real.database_name], [0, 'DB', 'homework-demo']);
  assert.deepEqual(previews.map((d) => [d.binding, d.database_name]), [['DB', 'homework-preview']]);
  assert.match(previews[0].database_id, /^[0-9a-f-]{36}$/);
  assert.notEqual(previews[0].database_id, real.database_id);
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

test('the game page asks for exactly the modules that the game imports, all at once', () => {
  // Everything about voices and soap bubbles waits until it is needed: only the
  // station knows of it, and asks for it in the middle of the game. So it is
  // with the magic of Chapter Three, which only the wand knows of.
  const later = {
      'public/game/bubbles.js': ['public/game/beckon.js', 'public/game/bubbles.js', 'public/game/soap.js', 'public/game/voice-rules.js', 'public/game/voice.js'],
      'public/game/spells.js': ['public/abilities.js', ...['fan', 'lightwork', 'spells-cat', 'spells-dragon', 'spells-phoenix', 'spells-rabbit', 'spells', 'voices'].map((name) => 'public/game/' + name + '.js')],
    },
    asks = [];
  const follow = (path, found = new Set()) => {
    if (found.has(path)) return found;
    found.add(path);
    if (path.endsWith('/three.js')) return found;
    const text = readFileSync(new URL(path, 'file:///x/').pathname.replace('/x/', ''), 'utf8');
    for (const [, a, b] of text.matchAll(/^import[^;]*?from '([^']+)'|\bimport\('([^']+)'\)/gms)) {
      const next = new URL(a ?? b, 'file:///x/' + path).pathname.replace('/x/', '');
      if (later[next]) asks.push([path, !!b]);
      else follow(next, found);
    }
    return found;
  };
  const found = follow('public/game/main.js');
  assert.deepEqual(asks, [['public/game/blower.js', true], ['public/game/wand.js', true]]);
  for (const [entry, all] of Object.entries(later)) assert.deepEqual([...follow(entry)].filter((path) => !found.has(path)).sort(), all);
  const html = readFileSync('public/game/index.html', 'utf8'),
    ahead = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map(([, href]) => new URL(href, 'file:///x/public/game/').pathname.replace('/x/', ''));
  assert.equal(new Set(ahead).size, ahead.length, 'a module is listed twice');
  assert.deepEqual([...ahead, 'public/game/main.js'].sort(), [...found].sort());
  // The first request needs two small modules only: it never waits for the game.
  const main = readFileSync('public/game/main.js', 'utf8');
  assert.deepEqual([...main.matchAll(/^import[^;]*?from '([^']+)'/gms)].map(([, from]) => from), ['./progress.js', './daylight.js']);
});
test('a part that comes on demand is fetched with all of its files before it is imported', () => {
  // A browser may never repeat an import that has failed, so a lost connection
  // has to be noticed before it.
  const at = (file, from) => new URL(file, 'file:///' + from).pathname.slice(1),
    text = (path) => readFileSync(path, 'utf8'),
    needs = (path, found = new Set()) => {
      if (found.has(path)) return found;
      found.add(path);
      if (!path.endsWith('/three.js')) for (const [, file] of text(path).matchAll(/^import[^;]*?from '([^']+)'/gms)) needs(at(file, path), found);
      return found;
    },
    game = needs('public/game/play.js'),
    parts = [];
  for (const name of readdirSync('public/game').filter((name) => name.endsWith('.js') && name !== 'three.js' && name !== 'main.js')) {
    const path = 'public/game/' + name,
      calls = [...text(path).matchAll(/bring\(\[([^\]]*)\], \(\) => import\('([^']+)'\)\)/g)];
    assert.equal(calls.length, text(path).split(/\bimport\(/).length - 1, path + ' imports nothing without fetching it first');
    for (const [, files, entry] of calls) {
      const named = [...files.matchAll(/'([^']+\.js)'/g)].map(([, file]) => at(file, path)),
        there = needs(path);
      assert.deepEqual(named.sort(), [...needs(at(entry, path))].filter((file) => !game.has(file) && !there.has(file)).sort(), entry);
      parts.push(entry);
    }
  }
  assert.deepEqual(parts, ['./bubbles.js', './spells-dragon.js', './spells-phoenix.js', './spells-cat.js', './spells-rabbit.js', './spells.js']);
});
test('a painted shape is a light note until it is baked', () => {
  const root = group(),
    arm = group(root, 1, 0, 0, true);
  const parts = [
    oval(root, '#ff0000', 1, 2, 3, 1, 2, 1),
    box(root, ['#000000', '#ffffff'], 0, 0, 0, 1, 1, 1),
    leaf(root, { c: '#00ff00', sway: 1 }, [0, 0, 0], [0, 1, 0], 0.2),
    sculpt(root, [[0, 0, 0, 0.3, 0.3, 0.3, '#0000ff']]),
  ];
  oval(arm, '#ff0000', 0, 0, 0, 1, 1, 1);
  // Builders may still turn, move and stretch what they got back.
  parts[1].rotation.z = Math.PI / 2;
  parts[1].scale.x = 3;
  parts[1].position.y = 5;
  for (const part of parts) {
    assert(part.isMesh && !part.visible && part.parent === root);
    assert.equal(part.material, undefined);
  }
  batch(root);
  assert(parts.every((part) => !part.parent));
  // One mesh for the still parts, one for the arm that moves by itself.
  assert.deepEqual(root.children.map((c) => !!c.userData.baked), [false, true]);
  assert.deepEqual(arm.children.map((c) => !!c.userData.baked), [true]);
  const { position, normal, tone, fx } = root.children[1].geometry.attributes;
  assert(position.count === normal.count && position.count === tone.count && position.count === fx.count);
  // Turned by a quarter, the box is three units tall around its new place.
  const { count } = parts[0].geometry.attributes.position,
    ys = Array.from({ length: 24 }, (_, i) => position.getY(count + i));
  assert.equal(Math.min(...ys).toFixed(3), '3.500');
  assert.equal(Math.max(...ys).toFixed(3), '6.500');
});
test('releasing one model disposes only what it owns', () => {
  const disposed = new Set();
  const watch = (resource) => resource.addEventListener('dispose', () => disposed.add(resource));
  const make = () => {
    const root = group();
    // Shapes with a material of their own; painted ones own nothing before
    // they are baked.
    const a = oval(root, flat('#ffffff'), 0, 0, 0, 1, 1, 1);
    const b = oval(root, flat('#000000'), 1, 0, 0, 1, 1, 1);
    const swept = tube(root, flat('#ffffff'), 0.1, [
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
