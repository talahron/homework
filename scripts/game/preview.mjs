import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = new URL('.', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const js = await build({
  absWorkingDir: fileURLToPath(root),
  entryPoints: ['review.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  write: false,
  legalComments: 'none',
  // faces.mjs writes files only when it is run by itself.
  define: { 'import.meta.main': 'false', 'import.meta.url': '""' },
  // `worlds.js?v=5` and `worlds.js` are one file, and it is needed once.
  plugins: [{
    name: 'one copy',
    setup: ({ onResolve }) => onResolve({ filter: /\?v=\d+$/ }, ({ path, resolveDir }) => ({ path: resolve(resolveDir, path.replace(/\?.*/, '')) })),
  }, {
    // Every part is in the one file already.
    name: 'nothing to fetch',
    setup: ({ onLoad }) => onLoad({ filter: /game\/parts\.js$/ }, () => ({ contents: 'export const bring = (files, load) => load();' })),
  }],
});
const html = read('../../public/game/index.html')
  .replace('<title>שני איים</title>', '<title>שני איים · הדגמה</title>')
  // One file holds everything, so there is nothing to fetch ahead.
  .replace(/\s*<!-- Every module[\s\S]*?-->/, '')
  .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
  .replace(
    /<link rel="stylesheet" href="\.\/game\.css"\s*\/?>/,
    () => '<style>' + read('../../public/game/game.css') + read('review.css') + '</style>'
  )
  .replace(
    '<script type="module" src="./main.js"></script>',
    () =>
      '<script>/*\n' +
      read('node_modules/three/LICENSE') +
      '*/\n' +
      js.outputFiles[0].text.replaceAll('</script', '<\\/script') +
      '</script>'
  );
if (!html.includes('<style>') || !html.includes('<script>') || html.includes('modulepreload') || html.includes('/api/world')) {
  throw Error('Incomplete standalone build or live endpoint included');
}
writeFileSync(process.argv[2] ?? 'game-preview.html', html);
