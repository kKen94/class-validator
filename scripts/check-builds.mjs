// Loads the package through its own exports, as the import and the require of a user do, and checks that the ESM and
// CommonJS builds work as one library: an application can load both, for example an ESM application whose framework
// is CommonJS. Then bundles each entry for the browser, as the bundler of an application does, and packs the tarball
// that the release publishes (pack.mjs): it checks the files of the tarball, the sizes of the tarball and of the bundles
// against the budget below, and runs Are the Types Wrong on the tarball. A project then installs the tarball, as an
// application does, with the allowScripts of npm: the manifest it gets has no install scripts.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { builtinModules, createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';
import * as esm from '@kken94/class-validator';
import * as esmJsonSchema from '@kken94/class-validator/json-schema';
import * as esmMappedTypes from '@kken94/class-validator/mapped-types';
import * as esmPhone from '@kken94/class-validator/phone';
import { applyLegacy, applyLegacyToClass, applyStandard, applyStandardToClass } from './apply-decorators.mjs';
import { INSTALL_SCRIPTS, installTarball, pack } from './pack.mjs';

// The size budget, in bytes. A change that makes the package bigger than this fails the check, so that the growth is
// a decision rather than a surprise: raise a number in the change that needs it, and say why in its pull request.
const BUDGET = {
  // The browser bundle of each entry with everything it exports, minified and gzipped, by entry of `exports`. The
  // bundles include validator.js, a dependency, and leave out the peer dependencies.
  bundles: { '.': 58_000, './phone': 2_900, './json-schema': 10_000, './mapped-types': 5_500 },
  // The tarball that npm publish uploads.
  tarball: 201_500,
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

/**
 * @param {unknown} condition - What must hold.
 * @param {string} message - The error when it does not.
 */
function check(condition, message) {
  if (!condition) throw new Error(message);
}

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
check(
  loaded.map(([entry]) => entry).join() === entries.join(),
  `The checks load the entries ${loaded.map(([entry]) => entry).join(', ')}; package.json exports ${entries.join(', ')}.`,
);
for (const [entry, esmModule, cjsModule] of loaded) {
  check(
    names(esmModule) === names(cjsModule),
    `The builds export different names from ${entry}.\nESM: ${names(esmModule)}\nCommonJS: ${names(cjsModule)}`,
  );
}
check(names(esmPhone) === 'IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber', `./phone exports ${names(esmPhone)}.`);
check(!('isPhoneNumber' in esm), 'The root entry exports the phone number check, which belongs to ./phone.');
check(
  names(esmJsonSchema) === 'JSONSchema, defaultConverters, targetConstructorToSchema, validationMetadatasToSchemas',
  `./json-schema exports ${names(esmJsonSchema)}.`,
);
check(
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

// The two builds are two copies of the library: each has a storage of its own over the rules that every copy of the
// major version shares, plain data on the global object.
esm.getMetadataStorage().getTargets();
const sharedData = Reflect.get(globalThis, Symbol.for('@kken94/class-validator.metadata-storage.v2'));
check(
  Object.getPrototypeOf(sharedData) === Object.prototype && sharedData.version === 2,
  'The global object holds no shared data of version 2.',
);
check(esm.getMetadataStorage() !== cjs.getMetadataStorage(), 'The builds share the facade of the storage.');

// A schema as JSON with its keys sorted, so that two schemas compare whatever order their keywords were added in.
/** @param {unknown} schema - A schema. */
const canonical = schema =>
  JSON.stringify(schema, (key, value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1)))
      : value,
  );

// The errors as one line, such as 'email: isEmail; tags.1: isString', whatever order the rules ran in.
/** @param {import('@kken94/class-validator').ValidationError[]} errors - The errors of one validation. */
const failures = errors => {
  /**
   * @param {import('@kken94/class-validator').ValidationError} error - An error.
   * @param {string} parent - The path of the value that holds its value.
   * @returns {string[]} Its rules that failed, and those of the values below it.
   */
  const linesOf = (error, parent) => {
    const path = parent + (error.property || 'the object');
    const keys = Object.keys(error.constraints ?? {}).sort();
    return [
      ...(keys.length > 0 ? [`${path}: ${keys.join(', ')}`] : []),
      ...(error.children ?? []).flatMap(child => linesOf(child, `${path}.`)),
    ];
  };
  return errors
    .flatMap(error => linesOf(error, ''))
    .sort()
    .join('; ');
};

// Each build with the other one, and the direction from the first to the second.
/** @type {[typeof esm, typeof esm, string][]} */
const directions = [
  [esm, cjs, 'ESM to CommonJS'],
  [cjs, esm, 'CommonJS to ESM'],
];

for (const apply of [applyLegacy, applyStandard]) {
  const mode = apply === applyLegacy ? 'experimentalDecorators' : 'standard decorators';

  // A class decorated through one build validates through the other.
  for (const [decorating, validating, direction] of directions) {
    class Post {
      title = 7;
      email = 'not an email';
    }
    apply(Post, 'title', [decorating.IsString()]);
    apply(Post, 'email', [decorating.IsEmail()]);
    const result = failures(validating.validateSync(new Post()));
    check(result === 'email: isEmail; title: isString', `${mode}, ${direction}: ${result || 'no errors'}.`);
  }

  // The decorators of both builds on one class all apply, whichever build validates it: those of a value, those of the
  // items of a collection, whose conditions skip them, and those of a nested object.
  class Profile {
    name = 1;
    tags = 'none';
    scores = [1, null, 'x'];
    votes = { ada: 1, grace: 'x' };
    parent = {};
  }
  apply(Profile, 'name', [esm.IsString(), cjs.MinLength(3)]);
  apply(Profile, 'tags', [cjs.IsArray(), esm.ArrayNotEmpty()]);
  apply(Profile, 'scores', [esm.IsInt({ each: true }), cjs.IsOptional({ each: true })]);
  apply(Profile, 'votes', [cjs.IsInt({ each: 'record' }), esm.IsObject()]);
  apply(Profile, 'parent', [cjs.ValidateNested(), esm.IsDefined()]);
  const expectedFailures = [
    'name: isString, minLength',
    'parent.the object: unknownValue',
    'scores.2: isInt',
    'tags: arrayNotEmpty, isArray',
    'votes.grace: isInt',
  ];
  for (const validating of [esm, cjs]) {
    const result = failures(validating.validateSync(new Profile()));
    check(
      result === expectedFailures.join('; '),
      `${mode}, decorators of both builds: ${result || 'no errors'} instead of ${expectedFailures.join('; ')}.`,
    );
    // The rules enter the shared data once, whichever build reads them first.
    const rules = validating.getMetadataStorage().getTargetValidationMetadatas(Profile, false, false).length;
    check(rules === 10, `${mode}, decorators of both builds: ${rules} rules instead of 10.`);
    // Either build makes the class a Standard Schema validator, which answers at once for these rules.
    const answer = validating.toStandardSchema(Profile)['~standard'].validate(new Profile());
    const issues = answer instanceof Promise ? 'a promise' : String(answer.issues?.length ?? 0);
    check(issues === '7', `${mode}, toStandardSchema with decorators of both builds: ${issues} instead of 7 issues.`);
  }

  // Both builds describe a class with the rules and the @JSONSchema schemas that either build gave it.
  class Article {
    title = '';
  }
  apply(Article, 'title', [cjs.IsString(), esmJsonSchema.JSONSchema({ description: 'The title' })]);
  (apply === applyLegacy ? applyLegacyToClass : applyStandardToClass)(Article, [
    cjsJsonSchema.JSONSchema({ title: 'An article' }),
  ]);
  const expected = canonical({
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    title: 'An article',
    properties: { title: { type: 'string', description: 'The title' } },
    required: ['title'],
  });
  for (const [describing, name] of /** @type {[typeof esmJsonSchema, string][]} */ ([
    [esmJsonSchema, 'ESM'],
    [cjsJsonSchema, 'CommonJS'],
  ])) {
    const schema = canonical(describing.targetConstructorToSchema(Article));
    check(schema === expected, `${mode}, the JSON Schema of the ${name} build: ${schema}.`);
  }
}

// The rules of class-validator 1.x are under keys of their own: both builds refuse a class that has some, which would
// otherwise have no rules for them.
const EARLIER_DATA = Symbol.for('@kken94/class-validator.metadata-storage.v1');
class Legacy {
  title = 7;
}
Reflect.set(globalThis, EARLIER_DATA, { version: 1, validations: new Map([[Legacy, [{ propertyName: 'title' }]]]) });
try {
  for (const [validating, name] of /** @type {[typeof esm, string][]} */ ([
    [esm, 'ESM'],
    [cjs, 'CommonJS'],
  ])) {
    let answer;
    try {
      answer = failures(validating.validateSync(new Legacy(), { forbidUnknownValues: false })) || 'no errors';
    } catch (error) {
      answer = error;
    }
    check(
      answer instanceof TypeError && answer.message.startsWith('Legacy is decorated with class-validator 1.x'),
      `The ${name} build validates a class decorated by class-validator 1.x: ${String(answer)}.`,
    );
  }
} finally {
  Reflect.deleteProperty(globalThis, EARLIER_DATA);
}

// A container set through one build creates the constraint classes that the other build validates with.
for (const [setting, validating, direction] of directions) {
  class IsShort {
    /** @param {unknown} value - The value to check. */
    validate(value) {
      return typeof value === 'string' && value.length < 5;
    }
  }
  validating.ValidatorConstraint({ name: 'isShort' })(IsShort);
  class Comment {
    text = 'too long';
  }
  applyLegacy(Comment, 'text', [validating.Validate(IsShort)]);

  /** @type {unknown[]} */
  const created = [];
  setting.useContainer({
    get: cls => {
      created.push(cls);
      return new cls();
    },
  });
  try {
    const result = failures(validating.validateSync(new Comment()));
    check(result === 'text: isShort', `Container, ${direction}: ${result || 'no errors'}.`);
    check(created.includes(IsShort), `Container, ${direction}: the container set through one build was not used.`);
  } finally {
    setting.useContainer(undefined);
  }
}

// Each build has its own error classes: instanceof must still recognize the errors of the other build.
for (const [validating, catching, direction] of directions) {
  class Draft {
    title = 7;
  }
  applyLegacy(Draft, 'title', [validating.IsString()]);
  const failure = await validating.validateOrReject(new Draft()).then(
    () => undefined,
    error => error,
  );
  check(
    failure instanceof catching.ValidationFailedError && failure.errors[0] instanceof catching.ValidationError,
    `instanceof, ${direction}: the classes of one build do not recognize the errors of the other.`,
  );
}

// Each build walks 64 levels of nesting by default, and stops past them with an error that the other build recognizes.
for (const [validating, catching, direction] of directions) {
  class Level {
    /** @type {Level | undefined} */
    next = undefined;
  }
  applyLegacy(Level, 'next', [validating.IsOptional(), validating.ValidateNested()]);
  /** @param {number} levels - The number of objects in the chain. */
  const chain = levels => {
    const root = new Level();
    let last = root;
    for (let level = 1; level < levels; level++) last = last.next = new Level();
    return root;
  };
  const deepest = failures(validating.validateSync(chain(64)));
  let failure;
  try {
    validating.validateSync(chain(65));
  } catch (error) {
    failure = error;
  }
  check(
    deepest === '' && failure instanceof catching.ValidationDepthExceededError && failure.maxDepth === 64,
    `maxDepth, ${direction}: ${deepest || 'no errors'} at 64 levels, ${String(failure)} at 65.`,
  );
}

// validator.js publishes CommonJS, which each build imports in its own way: the answers must be the same, and right.
/** @type {['isEmail' | 'isIBAN' | 'isStrongPassword', string, boolean][]} */
const checks = [
  ['isEmail', 'user@example.com', true],
  ['isEmail', 'user@example', false],
  ['isIBAN', 'GB82WEST12345698765432', true],
  ['isIBAN', 'GB82WEST12345698765433', false],
  ['isStrongPassword', 'Str0ng!Passw0rd', true],
  ['isStrongPassword', 'password', false],
];
/** @type {[string, 'CH', boolean][]} */
const phoneChecks = [
  ['+41 31 633 60 01', 'CH', true],
  ['031 633 60 01', 'CH', true],
  ['+41 31 633 60', 'CH', false],
  ['+1 213 373 4253', 'CH', false],
];
for (const [build, phone, name] of /** @type {[typeof esm, typeof esmPhone, string][]} */ ([
  [esm, esmPhone, 'ESM'],
  [cjs, cjsPhone, 'CommonJS'],
])) {
  for (const [method, value, expected] of checks) {
    check(build[method](value) === expected, `${name}: ${method}('${value}') is not ${expected}.`);
  }
  for (const [value, region, expected] of phoneChecks) {
    check(
      phone.isPhoneNumber(value, region) === expected,
      `${name}: isPhoneNumber('${value}', '${region}') is not ${expected}.`,
    );
  }
}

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
 * Bundles an entry of the package for the browser, with everything it exports.
 *
 * @param {string} entry - The entry, as a key of `exports` such as `.`.
 * @returns {Promise<number>} The size of the bundle, minified and gzipped, in bytes.
 */
async function browserBundleSize(entry) {
  const specifier = manifest.name + entry.slice(1);
  try {
    const result = await esbuild.build({
      stdin: { contents: `export * from '${specifier}';`, resolveDir: root, loader: 'js' },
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
check(
  entries.join() === budgeted.join(),
  `The size budget lists the entries ${budgeted.join(', ')}; package.json exports ${entries.join(', ')}.`,
);
/** @type {string[]} */
const sizes = [];
for (const entry of entries) {
  const size = await browserBundleSize(entry);
  const budget = BUDGET.bundles[/** @type {keyof typeof BUDGET.bundles} */ (entry)];
  check(size <= budget, `The browser bundle of ${entry} is ${size} bytes gzipped, over its budget of ${budget}.`);
  sizes.push(`${entry} ${size} bytes gzipped (budget ${budget})`);
}

// The tarball goes into a folder that is removed at the end.
const folder = mkdtempSync(join(tmpdir(), 'class-validator-pack-'));
try {
  const packed = pack(folder);
  const tarball = join(folder, packed.filename);
  const files = packed.files.map(file => file.path);
  const unexpected = files.filter(path => /\.(spec|test)\.|\.map$/.test(path));
  if (unexpected.length > 0) throw new Error(`The tarball contains tests or source maps:\n${unexpected.join('\n')}`);
  check(packed.size <= BUDGET.tarball, `The tarball is ${packed.size} bytes, over its budget of ${BUDGET.tarball}.`);
  const installed = installTarball(tarball);
  const scripts = INSTALL_SCRIPTS.filter(script => installed.manifest.scripts?.[script] !== undefined);
  check(scripts.length === 0, `The packed manifest has the install scripts ${scripts.join(', ')}.`);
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
    check(files.includes(path), `The tarball lacks ${path}.`);
  }
  // The JSON Schema entry derives from class-validator-jsonschema, whose MIT notice LICENSE carries: each of its
  // files says so, in its subfolders too.
  const derived = files.filter(path => /^dist\/(esm|cjs)\/json-schema\/.+\.js$/.test(path));
  check(derived.length > 2, 'The tarball lacks the files of the JSON Schema entry.');
  for (const path of derived) {
    check(readFileSync(join(root, path), 'utf8').includes('see LICENSE'), `${path} lost its pointer to LICENSE.`);
  }
  check(
    readFileSync(join(root, 'LICENSE'), 'utf8').includes('Copyright (c) 2017 Aleksi Pekkala'),
    'LICENSE lacks the notice of class-validator-jsonschema.',
  );

  const attw = fileURLToPath(new URL('../node_modules/.bin/attw', import.meta.url));
  execFileSync(attw, [tarball], { stdio: 'inherit' });

  console.log('Both builds export the same names and share their state.');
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
