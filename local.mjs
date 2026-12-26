import { sqliteD1 } from './sqlite-d1.mjs';
import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleApi } from './app.mjs';

// Static responses get the same headers as Cloudflare's static assets, from
// public/_headers. Every block whose path fits adds its lines, in order. As
// there, "! Name" takes back what an earlier block has set.
export function staticHeaders(path = '/', text = readFileSync(new URL('./public/_headers', import.meta.url), 'utf8')) {
  const headers = {};
  let fits = false;
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const place = line.trim();
      fits = place.endsWith('*') ? path.startsWith(place.slice(0, -1)) : path === place;
      continue;
    }
    if (!fits) continue;
    const at = line.indexOf(':'),
      name = line.slice(0, at).trim(),
      value = line.slice(at + 1).trim();
    if (line.trim().startsWith('! ')) delete headers[line.trim().slice(2).trim()];
    else if (at > 0) headers[name] = name in headers ? headers[name] + ', ' + value : value;
  }
  return headers;
}

export function createLocalServer(database, keys, now = () => new Date()) {
  // The schema is applied by the Worker code itself (schema.mjs), as in production.
  const db = sqliteD1(database);
  const files = new Map([
    ['/', ['index.html', 'text/html; charset=utf-8']],
    ['/style.css', ['style.css', 'text/css; charset=utf-8']],
    ['/homework-icon.svg', ['homework-icon.svg', 'image/svg+xml']],
    ['/homework-icon.png', ['homework-icon.png', 'image/png']],
    ['/english-pictures.webp', ['english-pictures.webp', 'image/webp']],
    ['/english-audio.js', ['english-audio.js', 'text/javascript; charset=utf-8']],
    ['/english-letters.js', ['english-letters.js', 'text/javascript; charset=utf-8']],
    ['/english-letter-audio.js', ['english-letter-audio.js', 'text/javascript; charset=utf-8']],
    ...['', 'adventure-'].flatMap((prefix) =>
      ['easy', 'medium', 'hard'].map((level) => [
        '/reading-audio-' + prefix + level + '.js',
        ['reading-audio-' + prefix + level + '.js', 'text/javascript; charset=utf-8'],
      ])
    ),
    ['/ui.js', ['ui.js', 'text/javascript; charset=utf-8']],
    ...['', '-two', '-two-friends', '-two-garden', '-two-home'].map((part) => [
      '/worlds' + part + '.js',
      ['worlds' + part + '.js', 'text/javascript; charset=utf-8'],
    ]),
    ['/progression.js', ['progression.js', 'text/javascript; charset=utf-8']],
    ['/abilities.js', ['abilities.js', 'text/javascript; charset=utf-8']],
  ]);
  files.set('/game/', ['game/index.html', 'text/html; charset=utf-8']);
  const types = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav' };
  for (const folder of ['game/', 'game/faces/']) {
    for (const name of readdirSync(new URL('./public/' + folder, import.meta.url))) {
      const [, type] = /^[a-z0-9-]+\.(js|css|svg|m4a|mp3|ogg|wav)$/.exec(name) ?? [];
      if (type) files.set('/' + folder + name, [folder + name, types[type]]);
    }
  }
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let response;
      if (url.pathname.startsWith('/api/')) {
        const parts = [];
        let bytes = 0;
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          for await (const part of req) {
            bytes += part.length;
            // The Worker code has a smaller limit for each kind of request.
            if (bytes > 65536) {
              res.writeHead(413).end();
              return;
            }
            parts.push(part);
          }
        }
        response = await handleApi(
          new Request(url, {
            method: req.method,
            headers: req.headers,
            body: parts.length ? Buffer.concat(parts) : undefined,
          }),
          db,
          now(),
          keys
        );
      } else if (files.has(url.pathname) && req.method === 'GET') {
        const [file, type] = files.get(url.pathname);
        response = new Response(readFileSync(new URL('./public/' + file, import.meta.url)), {
          headers: { ...staticHeaders(url.pathname), 'Content-Type': type },
        });
      } else {
        response = new Response('Not found', { status: 404 });
      }
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      res.writeHead(500).end();
    }
  });
}

if (import.meta.main) {
  const server = createLocalServer(new DatabaseSync(process.env.DB_PATH ?? 'homework.sqlite'));
  server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => {
    console.log('http://127.0.0.1:' + server.address().port);
  });
}
