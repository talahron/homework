// Serves a folder that was built for trying the game without its server, on
// loopback and not at the root of its address: wherever such a folder is put,
// it does not know where that is.
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
export async function shelf(folder) {
  const server = createServer((request, response) => {
    const path = folder + new URL(request.url, 'http://localhost').pathname.replace(/^\/deep\//, '/').replace(/\/$/, '/index.html');
    if (!existsSync(path)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': types[extname(path)] }).end(readFileSync(path));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/deep/',
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
