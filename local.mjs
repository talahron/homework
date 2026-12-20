import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleApi } from './app.mjs';

export function createLocalServer(database, keys) {
  database.exec(readFileSync(new URL('./migrations/0002_daily.sql', import.meta.url), 'utf8'));
  const db = {
    prepare(sql) {
      const stmt = database.prepare(sql);
      return {
        all: async () => ({ results: stmt.all() }),
        run: async () => stmt.run(),
        bind: (...values) => ({
          run: async () => stmt.run(...values),
          all: async () => ({ results: stmt.all(...values) }),
          first: async () => stmt.get(...values) ?? null,
        }),
      };
    },
  };
  const files = new Map([
    ['/', ['index.html', 'text/html; charset=utf-8']],
    ['/style.css', ['style.css', 'text/css; charset=utf-8']],
    ['/homework-icon.svg', ['homework-icon.svg', 'image/svg+xml']],
    ['/homework-icon.png', ['homework-icon.png', 'image/png']],
    ['/english-pictures.webp', ['english-pictures.webp', 'image/webp']],
    ['/english-audio.js', ['english-audio.js', 'text/javascript; charset=utf-8']],
    ...['easy', 'medium', 'hard'].map((level) => [
      '/reading-audio-' + level + '.js',
      ['reading-audio-' + level + '.js', 'text/javascript; charset=utf-8'],
    ]),
    ['/ui.js', ['ui.js', 'text/javascript; charset=utf-8']],
    ['/worlds.js', ['worlds.js', 'text/javascript; charset=utf-8']],
  ]);
  files.set('/game/', ['game/index.html', 'text/html; charset=utf-8']);
  for (const name of readdirSync(new URL('./public/game/', import.meta.url))) {
    if (!/^[a-z-]+\.(js|css)$/.test(name)) continue;
    files.set('/game/' + name, [
      'game/' + name,
      name.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8',
    ]);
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
            if (bytes > 4096) {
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
          undefined,
          keys
        );
      } else if (files.has(url.pathname) && req.method === 'GET') {
        const [file, type] = files.get(url.pathname);
        response = new Response(readFileSync(new URL('./public/' + file, import.meta.url)), {
          headers: { 'Content-Type': type },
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
