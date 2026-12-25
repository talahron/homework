// Builds a folder in which the family can be tried without a server: the real
// pages, answered by the real Worker code from an invented database in the
// browser.
//
//   node scripts/game/family-preview.mjs <folder>
//     the homework page and the game of one girl beside the page of her parent
//   node scripts/game/family-preview.mjs <folder> sisters
//     the games of both girls, with voice bubbles between them
//
// Open its index.html over HTTP. Everything is forgotten when it is closed.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('./family-preview/', import.meta.url)),
  site = fileURLToPath(new URL('../../public/', import.meta.url)),
  out = resolve(process.argv[2] ?? 'review/family-preview'),
  [page, script] = process.argv[3] === 'sisters' ? ['sisters.html', 'sisters.js'] : ['index.html', 'around.js'],
  pages = join(out, 'pages');
rmSync(pages, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(site, pages, { recursive: true, filter: (path) => !path.endsWith('_headers') });

// The pages live in a folder here, so their few absolute links become relative.
// Each has to be found exactly as often as it is written down.
function link(name, changes) {
  const path = join(pages, name);
  let text = readFileSync(path, 'utf8');
  for (const [from, to] of changes) {
    if (text.split(from).length !== 2) throw Error(name + ' has changed: ' + from);
    text = text.replace(from, () => to);
  }
  writeFileSync(path, text);
}
link('index.html', [
  ['<meta charset="utf-8">', '<meta charset="utf-8"><script src="./preview.js"></script>'],
  ['"/homework-icon.svg"', '"./homework-icon.svg"'],
  ['"/homework-icon.png"', '"./homework-icon.png"'],
  ['"/style.css', '"./style.css'],
  ['href="/"', 'href="./index.html"'],
  ['"/ui.js', '"./ui.js'],
]);
link('style.css', [["'/english-pictures.webp'", "'./english-pictures.webp'"]]);
link('ui.js', [["'/game/#'", "'./game/index.html#'"]]);
link('game/index.html', [['<meta charset="utf-8" />', '<meta charset="utf-8" /><script src="../preview.js"></script>']]);
link('game/main.js', [["'/#'", "'../index.html#'"]]);
for (const name of readdirSync(pages, { recursive: true }))
  if (/\.(html|js)$/.test(name) && !name.endsWith('three.js')) {
    const path = join(pages, name);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/(\.(?:js|css))\?v=\d+/g, '$1'));
  }

cpSync(join(here, 'inside.js'), join(pages, 'preview.js'));
cpSync(join(here, page), join(out, 'index.html'));
await build({
  entryPoints: [join(here, script)],
  outfile: join(out, 'around.js'),
  bundle: true,
  format: 'esm',
  target: 'es2022',
  charset: 'utf8',
  // The database engine asks for these in Node only.
  external: ['node:*'],
  logLevel: 'error',
});
console.log(out);
