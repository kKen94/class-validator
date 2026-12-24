// Loads the package through its own exports, as the import and the require of a user do, and checks that both builds
// export the same names, and what each entry needs: check-cross-build.mjs checks that they work as one library. Then
// bundles each entry for the browser, as the bundler of an application does, and packs the tarball that the release
// publishes (pack.mjs): it checks the files of the tarball, the modules that its declarations name, the sizes of the
// tarball and of the bundles against the budget below, and runs Are the Types Wrong on the tarball. A project then
// installs the tarball, as an application does, with the allowScripts of npm: the manifest it gets has no install
// scripts.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { builtinModules, createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';
import ts from 'typescript';
import * as esm from '@kken94/class-validator';
import * as esmJsonSchema from '@kken94/class-validator/json-schema';
import * as esmMappedTypes from '@kken94/class-validator/mapped-types';
import * as esmPhone from '@kken94/class-validator/phone';
import { INSTALL_SCRIPTS, installTarball, pack } from './pack.mjs';

// The size budget, in bytes. A change that makes the package bigger than this fails the check, so that the growth is
// a decision rather than a surprise: raise a number in the change that needs it, and say why in its pull request.
const BUDGET = {
  // The browser bundle of each entry with everything it exports, minified and gzipped, by entry of `exports`. The
  // bundles include validator.js, a dependency, and leave out the peer dependencies.
  bundles: { '.': 61_300, './phone': 3_140, './json-schema': 11_700, './mapped-types': 5_750 },
  // The tarball that npm publish uploads.
  tarball: 175_500,
};

const root = fileURLToPath(new URL('..', import.meta.url));
/** @type {{ name: string; exports: Record<string, unknown>; peerDependencies?: Record<string, string> }} */
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const entries = Object.keys(manifest.exports).filter(entry => entry !== './package.json');
const require = createRequire(import.meta.url);
const cjs = require('@kken94/class-validator');
const cjsPhone = require('@kken94/class-validator/phone');
const cjsJsonSchema = require('@kken94/class-validator/json-schema');
const cjsMappedTypes = require('@kken94/class-validator/mapped-types');

/** @param {object} module - The namespace of one entry of one build. */
const names = module =>
  Object.keys(module)
    .filter(name => name !== 'default' && name !== 'module.exports')
    .sort()
    .join(', ');

// Each entry of `exports`, as each build loads it: a new entry needs its line here, or the check below fails.
/** @type {[string, object, object][]} */
const loaded = [
  ['.', esm, cjs],
  ['./phone', esmPhone, cjsPhone],
  ['./json-schema', esmJsonSchema, cjsJsonSchema],
  ['./mapped-types', esmMappedTypes, cjsMappedTypes],
];
assert(
  loaded.map(([entry]) => entry).join() === entries.join(),
  `The checks load the entries ${loaded.map(([entry]) => entry).join(', ')}; package.json exports ${entries.join(', ')}.`,
);
for (const [entry, esmModule, cjsModule] of loaded) {
  assert(
    names(esmModule) === names(cjsModule),
    `The builds export different names from ${entry}.\nESM: ${names(esmModule)}\nCommonJS: ${names(cjsModule)}`,
  );
}
assert(names(esmPhone) === 'IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber', `./phone exports ${names(esmPhone)}.`);
assert(!('isPhoneNumber' in esm), 'The root entry exports the phone number check, which belongs to ./phone.');
assert(
  names(esmJsonSchema) === 'JSONSchema, defaultConverters, targetConstructorToSchema, validationMetadatasToSchemas',
  `./json-schema exports ${names(esmJsonSchema)}.`,
);
assert(
  names(esmMappedTypes) === 'IntersectionType, OmitType, PartialType, PickType',
  `./mapped-types exports ${names(esmMappedTypes)}.`,
);

// The peer dependencies are optional. Only the users of ./phone install libphonenumber-js, and the JSON Schema and the
// mapped types read the data that @kken94/class-transformer shares, without importing it: the other entries must load
// without both. A process of its own makes any attempt to resolve one of them fail.
execFileSync(
  process.execPath,
  [
    '--input-type=module',
    '--eval',
    `
    import { createRequire, registerHooks } from 'node:module';
    registerHooks({
      resolve(specifier, context, nextResolve) {
        if (/^(libphonenumber-js|@kken94\\/class-transformer)(\\/|$)/.test(specifier)) {
          throw new Error(context.parentURL + ' loads ' + specifier + '.');
        }
        return nextResolve(specifier, context);
      },
    });
    for (const entry of ${JSON.stringify(entries.filter(entry => entry !== './phone').map(entry => manifest.name + entry.slice(1)))}) {
      await import(entry);
      createRequire(import.meta.url)(entry);
    }
    `,
  ],
  { cwd: root, stdio: 'inherit' },
);

/**
 * Fails the bundle on any module of Node.js, with or without the `node:` prefix: the code a browser loads must not
 * import one, even behind a check of the platform.
 *
 * @type {import('esbuild').Plugin}
 */
const noNodeModules = {
  name: 'no-node-modules',
  setup(build) {
    build.onResolve({ filter: /.*/ }, ({ path, importer }) =>
      path.startsWith('node:') || builtinModules.includes(path)
        ? { errors: [{ text: `${importer} imports ${path}, a module of Node.js that browsers do not have` }] }
        : undefined,
    );
  },
};

/**
 * Bundles an entry of the package for the browser.
 *
 * @param {string} entry - The entry, as a key of `exports` such as `.`.
 * @param {string} imported - What the application imports: everything that the entry exports, or a list of names.
 * @returns {Promise<number>} The size of the bundle, minified and gzipped, in bytes.
 */
async function browserBundleSize(entry, imported = '*') {
  const specifier = manifest.name + entry.slice(1);
  try {
    const result = await esbuild.build({
      stdin: { contents: `export ${imported} from '${specifier}';`, resolveDir: root, loader: 'js' },
      bundle: true,
      platform: 'browser',
      format: 'esm',
      minify: true,
      write: false,
      logLevel: 'silent',
      // The application installs the peer dependencies and bundles them anyway: they stay out of the budget.
      external: Object.keys(manifest.peerDependencies ?? {}),
      plugins: [noNodeModules],
    });
    return gzipSync(Buffer.concat(result.outputFiles.map(file => file.contents))).length;
  } catch (error) {
    // esbuild rejects with the list of its errors.
    const { errors } = /** @type {{ errors?: { text: string }[] }} */ (error);
    throw new Error(
      `The browser bundle of ${specifier} fails:\n${errors?.map(({ text }) => text).join('\n') ?? error}`,
      { cause: error },
    );
  }
}

const budgeted = Object.keys(BUDGET.bundles);
assert(
  entries.join() === budgeted.join(),
  `The size budget lists the entries ${budgeted.join(', ')}; package.json exports ${entries.join(', ')}.`,
);
/** @type {string[]} */
const sizes = [];
for (const entry of entries) {
  const size = await browserBundleSize(entry);
  const budget = BUDGET.bundles[/** @type {keyof typeof BUDGET.bundles} */ (entry)];
  assert(size <= budget, `The browser bundle of ${entry} is ${size} bytes gzipped, over its budget of ${budget}.`);
  sizes.push(`${entry} ${size} bytes gzipped (budget ${budget})`);
}

// An application that translates the errors imports the keys of the rules, and no validator with them.
const keys = Object.keys(esm).filter(name => /^IS_[A-Z\d_]+$/.test(name));
const keysSize = await browserBundleSize('.', `{ ${keys.join(', ')} }`);
assert(keysSize < 3_000, `The ${keys.length} keys of the rules take ${keysSize} bytes in a bundle, with validators.`);

// The tarball goes into a folder that is removed at the end.
const folder = mkdtempSync(join(tmpdir(), 'class-validator-pack-'));
try {
  const packed = pack(folder);
  const tarball = join(folder, packed.filename);
  const files = packed.files.map(file => file.path);
  const unexpected = files.filter(path => /\.(spec|test)\.|\.map$/.test(path));
  if (unexpected.length > 0) throw new Error(`The tarball contains tests or source maps:\n${unexpected.join('\n')}`);
  assert(packed.size <= BUDGET.tarball, `The tarball is ${packed.size} bytes, over its budget of ${BUDGET.tarball}.`);
  const installed = installTarball(tarball);
  const scripts = INSTALL_SCRIPTS.filter(script => installed.manifest.scripts?.[script] !== undefined);
  assert(scripts.length === 0, `The packed manifest has the install scripts ${scripts.join(', ')}.`);
  for (const path of [
    'LICENSE',
    'dist/esm/phone/index.js',
    'dist/cjs/phone/index.js',
    'dist/esm/json-schema/index.js',
    'dist/cjs/json-schema/index.js',
    'dist/esm/mapped-types/index.js',
    'dist/cjs/mapped-types/index.js',
    'dist/cjs/package.json',
  ]) {
    assert(files.includes(path), `The tarball lacks ${path}.`);
  }
  // A project type-checks the declarations with the packages that npm installs next to this one: they name the files of
  // the package and the peer dependencies, and no module whose types are a development dependency, such as validator.
  const peers = Object.keys(manifest.peerDependencies ?? {});
  const declarations = files.filter(path => path.endsWith('.d.ts'));
  const foreign = declarations.flatMap(path => {
    const { importedFiles, typeReferenceDirectives } = ts.preProcessFile(readFileSync(join(root, path), 'utf8'));
    return [...importedFiles, ...typeReferenceDirectives]
      .filter(({ fileName: name }) => !/^\.\.?\//.test(name) && !peers.some(peer => `${name}/`.startsWith(`${peer}/`)))
      .map(({ fileName }) => `${path}: ${fileName}`);
  });
  assert(foreign.length === 0, `The declarations name modules that a project may lack:\n${foreign.join('\n')}`);
  // The JSON Schema entry derives from class-validator-jsonschema, whose MIT notice LICENSE carries: each of its
  // files says so, in its subfolders too.
  const derived = files.filter(path => /^dist\/(esm|cjs)\/json-schema\/.+\.js$/.test(path));
  assert(derived.length > 2, 'The tarball lacks the files of the JSON Schema entry.');
  for (const path of derived) {
    assert(readFileSync(join(root, path), 'utf8').includes('see LICENSE'), `${path} lost its pointer to LICENSE.`);
  }
  assert(
    readFileSync(join(root, 'LICENSE'), 'utf8').includes('Copyright (c) 2017 Aleksi Pekkala'),
    'LICENSE lacks the notice of class-validator-jsonschema.',
  );

  const attw = fileURLToPath(new URL('../node_modules/.bin/attw', import.meta.url));
  execFileSync(attw, [tarball], { stdio: 'inherit' });

  console.log('Both builds export the same names.');
  console.log(`The ${declarations.length} declaration files name only their own package and its peer dependencies.`);
  console.log(`The ${derived.length} files of the JSON Schema entry point to LICENSE.`);
  console.log(`Browser bundles: ${sizes.join('; ')}.`);
  console.log(`The tarball has ${packed.files.length} files, ${packed.size} bytes (budget ${BUDGET.tarball}).`);
  console.log(
    installed.allowScripts
      ? 'A project installs it under --strict-allow-scripts: its manifest has no install scripts.'
      : 'A project installs it: its manifest has no install scripts. This npm has no allowScripts to check it with.',
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
