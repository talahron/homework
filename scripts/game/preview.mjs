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
  plugins: [{
    // `worlds.js?v=5` and `worlds.js` are one file, and it is needed once.
    name: 'one copy',
    setup: ({ onResolve }) => onResolve({ filter: /\?v=\d+$/ }, ({ path, resolveDir }) => ({ path: resolve(resolveDir, path.replace(/\?.*/, '')) })),
  }, {
    // The menu of the wand fetches its style sheet, and there is nothing to
    // fetch from here.
    name: 'style sheet inside',
    setup: ({ onLoad }) => onLoad({ filter: /game\/fan\.js$/ }, ({ path }) => {
      const text = readFileSync(path, 'utf8'),
        link = "Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('fan.css', import.meta.url).href })";
      if (!text.includes(link)) throw Error('fan.js fetches its style sheet in another way');
      return { contents: text.replace(link, () => "Object.assign(document.createElement('style'), { textContent: " + JSON.stringify(read('../../public/game/fan.css')) + ' })') };
    }),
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
