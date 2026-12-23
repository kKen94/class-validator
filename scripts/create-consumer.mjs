// Writes a project that installs the packed package as an application does, for the checks of CI that need one: the
// type check of the examples of the documents and of every entry with each supported version of TypeScript, in both
// decorator implementations, and the smoke tests that import and require every entry on the oldest supported Node.js,
// on Bun and on Deno. The project installs the peer dependencies at the oldest versions that package.json supports
// (peer-floors.mjs). Run it after `npm run build`:
//
//   node scripts/create-consumer.mjs <folder>
//
// Then, in the folder: `npx --no -- tsc -p tsconfig.standard.json`, `npx --no -- tsc -p tsconfig.experimental.json`,
// `node smoke.mjs` and `node smoke.cjs`.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DOCUMENTS, readExamples, root } from './documents.mjs';
import { COMPILER_OPTIONS, PRELUDE } from './example-settings.mjs';
import { pack } from './pack.mjs';
import { peerFloors } from './peer-floors.mjs';

const [target] = process.argv.slice(2);
if (target === undefined) throw new Error('Usage: node scripts/create-consumer.mjs <folder>');
const folder = resolve(target);
/** @type {{ name: string; exports: Record<string, unknown> }} */
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const entries = Object.keys(manifest.exports)
  .filter(entry => entry !== './package.json')
  .map(entry => manifest.name + entry.slice(1));

mkdirSync(join(folder, 'examples'), { recursive: true });
// The tarball that the release publishes.
const packed = pack(folder);

/**
 * Writes a file of the project.
 *
 * @param {string} path - The path of the file in the project.
 * @param {string} text - Its content.
 */
const write = (path, text) => writeFileSync(join(folder, path), text);

write(
  'package.json',
  `${JSON.stringify(
    {
      name: 'consumer',
      private: true,
      type: 'module',
      // The peer dependencies, which npm does not install since they are optional: some examples import
      // class-transformer, and that of the phone entry and the smoke tests libphonenumber-js.
      dependencies: { [manifest.name]: `file:./${packed.filename}`, ...peerFloors() },
    },
    null,
    2,
  )}\n`,
);
for (const [mode, compilerOptions] of Object.entries(COMPILER_OPTIONS)) {
  write(
    `tsconfig.${mode}.json`,
    `${JSON.stringify({ compilerOptions, include: ['*.ts', 'examples/*.ts'] }, null, 2)}\n`,
  );
}
write('prelude.d.ts', PRELUDE);
for (const document of DOCUMENTS) {
  for (const { line, code } of readExamples(document)) {
    write(`examples/${document.replace('/', '-')}-${line}.ts`, `${code}\nexport {};\n`);
  }
}
write(
  'entries.ts',
  `${entries.map((entry, index) => `import * as entry${index} from '${entry}';\n`).join('')}` +
    `export const entries: object[] = [${entries.map((_, index) => `entry${index}`).join(', ')}];\n`,
);

// The smoke tests run on Node.js, Bun and Deno alike. The rules given through one build reach the other, and the phone
// entry checks numbers with the oldest supported libphonenumber-js.
const runtime =
  'const runtime = globalThis.Bun ? `Bun ${Bun.version}` : globalThis.Deno ? `Deno ${Deno.version.deno}` : `Node.js ${process.version}`;\n';
const check = `class Contact {}
// Member decorators called as experimentalDecorators calls them: on the prototype, with the name of the property.
other.IsEmail()(Contact.prototype, 'email');
otherPhone.IsPhoneNumber('CH')(Contact.prototype, 'phone');
const invalid = own.validateSync(Object.assign(new Contact(), { email: 'ada@example', phone: '+41 31 633 60' }));
const failed = invalid.map(error => error.property).sort().join(', ');
if (failed !== 'email, phone') throw new Error(\`validateSync failed \${failed || 'no property'} of an invalid Contact\`);
const valid = own.validateSync(Object.assign(new Contact(), { email: 'ada@example.com', phone: '+41 31 633 60 01' }));
if (valid.length > 0) throw new Error(\`validateSync failed a valid Contact: \${valid.join('; ')}\`);
const schema = JSON.stringify(ownJsonSchema.targetConstructorToSchema(Contact));
if (!schema.includes('"format":"email"')) throw new Error(\`targetConstructorToSchema returned \${schema}\`);
`;
write(
  'smoke.mjs',
  `import { createRequire } from 'node:module';\n${runtime}` +
    `const require = createRequire(import.meta.url);\n` +
    `for (const entry of ${JSON.stringify(entries)}) {\n  await import(entry);\n  require(entry);\n}\n` +
    `const own = await import('${manifest.name}');\nconst other = require('${manifest.name}');\n` +
    `const otherPhone = require('${manifest.name}/phone');\n` +
    `const ownJsonSchema = await import('${manifest.name}/json-schema');\n${check}` +
    `console.log(\`\${runtime}: the import of every entry works.\`);\n`,
);
write(
  'smoke.cjs',
  `${runtime}for (const entry of ${JSON.stringify(entries)}) require(entry);\n` +
    `const own = require('${manifest.name}');\nconst other = own;\n` +
    `const otherPhone = require('${manifest.name}/phone');\n` +
    `const ownJsonSchema = require('${manifest.name}/json-schema');\n${check}` +
    `console.log(\`\${runtime}: the require of every entry works.\`);\n`,
);

execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' });
console.log(`The project in ${folder} installs ${packed.filename}.`);
