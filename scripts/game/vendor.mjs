import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const license = readFileSync(new URL('node_modules/three/LICENSE', import.meta.url), 'utf8');
// The game draws only with short shaders of its own (frame.test.mjs keeps it
// so). The shader texts of the ready-made materials, a third of the whole file,
// would only be downloaded and read by the phone, so they are left out. One is
// needed: three.js puts its colour functions at the head of every shader.
const ownShadersOnly = {
  name: 'own shaders only',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /^three$/ }, () => ({ path: fileURLToPath(new URL('node_modules/three/src/Three.js', import.meta.url)), sideEffects: false }));
    onLoad({ filter: /[\\/]shaders[\\/]Shader(Chunk|Lib)[\\/].*\.glsl\.js$/ }, ({ path }) =>
      path.includes('colorspace_pars_fragment') ? null : { contents: "export default ''; export const vertex = '', fragment = '';" },
    );
  },
};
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
  plugins: [ownShadersOnly],
});
