import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const license = readFileSync(new URL('node_modules/three/LICENSE', import.meta.url), 'utf8');
await build({
  absWorkingDir: root,
  entryPoints: ['engine.mjs'],
  bundle: true,
  format: 'esm',
  minify: true,
  target: 'es2020',
  legalComments: 'none',
  banner: { js: '/* Three.js r162\n' + license + '*/' },
  outfile: '../../public/game/three.js',
});
