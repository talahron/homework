import { spawnSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
function node(...args) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const files = globSync(['*.mjs', 'public/**/*.js', 'scripts/**/*.{js,mjs}'], {
  cwd, exclude: ['**/node_modules/**'],
}).sort();
const tests = files.filter(path => !path.includes('/') && path.endsWith('.test.mjs'));
if (!tests.length) throw Error('No tests found');
for (const path of files) node('--check', path);
console.log('Syntax OK for %d files. Running %d test files.', files.length, tests.length);
node('--test', ...tests);
