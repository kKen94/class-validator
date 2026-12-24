// Builds the ESM and the CommonJS versions of the library into dist/.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * @param {string} project - The configuration to compile.
 * @param {string[]} options - The options that change it.
 */
const tsc = (project, ...options) =>
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', project, ...options], { stdio: 'inherit' });

rmSync('dist', { recursive: true, force: true });
for (const project of ['tsconfig.json', 'tsconfig.cjs.json']) {
  // Editors read the documentation comments in the declarations: the JavaScript goes without any, a fifth of the
  // tarball. TypeScript removes the comments of all the files that it writes, or of none, so it writes them apart.
  tsc(project, '--emitDeclarationOnly');
  tsc(project, '--removeComments', '--declaration', 'false', '--isolatedDeclarations', 'false');
}
// An application that imports the key of a rule alone, to translate its errors, gets no validator.js in its bundle, if
// an annotation tells that the call which takes the validator has no other effect: it went with the comments.
for (const name of readdirSync('dist/esm', { recursive: true, encoding: 'utf8' })) {
  if (!name.endsWith('.decorator.js')) continue;
  const file = join('dist/esm', name);
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('= fromModule(', '= /* @__PURE__ */ fromModule('));
}
// The package is "type": "module": this file makes Node read the files in dist/cjs as CommonJS.
writeFileSync('dist/cjs/package.json', '{\n  "type": "commonjs"\n}\n');
