// Loads the package through its own exports, as the import and the require of a user do, and checks that the ESM and
// CommonJS builds work as one library: an application can load both, for example an ESM application whose framework
// is CommonJS. Then packs the tarball that npm publish would upload, checks its files, and runs Are the Types Wrong on
// it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esm from '@kken94/class-validator';
import * as esmJsonSchema from '@kken94/class-validator/json-schema';
import * as esmPhone from '@kken94/class-validator/phone';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(import.meta.url);
const cjs = require('@kken94/class-validator');
const cjsPhone = require('@kken94/class-validator/phone');
const cjsJsonSchema = require('@kken94/class-validator/json-schema');

function check(condition, message) {
  if (!condition) throw new Error(message);
}

const names = module =>
  Object.keys(module)
    .filter(name => name !== 'default' && name !== 'module.exports')
    .sort()
    .join(', ');

for (const [entry, esmModule, cjsModule] of [
  ['the root entry', esm, cjs],
  ['./phone', esmPhone, cjsPhone],
  ['./json-schema', esmJsonSchema, cjsJsonSchema],
]) {
  check(
    names(esmModule) === names(cjsModule),
    `The builds export different names from ${entry}.\nESM: ${names(esmModule)}\nCommonJS: ${names(cjsModule)}`
  );
}
check(names(esmPhone) === 'IS_PHONE_NUMBER, IsPhoneNumber, isPhoneNumber', `./phone exports ${names(esmPhone)}.`);
check(!('isPhoneNumber' in esm), 'The root entry exports the phone number check, which belongs to ./phone.');
check(
  names(esmJsonSchema) === 'JSONSchema, defaultConverters, targetConstructorToSchema, validationMetadatasToSchemas',
  `./json-schema exports ${names(esmJsonSchema)}.`
);

// libphonenumber-js is an optional peer dependency: only the users of ./phone install it, so the root entry and
// ./json-schema must load without it. A process of its own makes any attempt to resolve it fail.
execFileSync(
  process.execPath,
  [
    '--input-type=module',
    '--eval',
    `
    import { createRequire, registerHooks } from 'node:module';
    registerHooks({
      resolve(specifier, context, nextResolve) {
        if (/^libphonenumber-js(\\/|$)/.test(specifier)) throw new Error(context.parentURL + ' loads ' + specifier + '.');
        return nextResolve(specifier, context);
      },
    });
    for (const entry of ['@kken94/class-validator', '@kken94/class-validator/json-schema']) {
      await import(entry);
      createRequire(import.meta.url)(entry);
    }
    `,
  ],
  { cwd: root, stdio: 'inherit' }
);

// The state of the library lives on the global object, so that both builds share it.
check(
  esm.getMetadataStorage() === cjs.getMetadataStorage(),
  'The ESM and CommonJS builds do not share the metadata storage.'
);

// The two ways TypeScript applies a field decorator: experimentalDecorators pass the prototype and the name of the
// field; standard decorators pass a context whose metadata object becomes the Symbol.metadata of the class.
const applyLegacy = (target, property, decorators) => {
  for (const decorator of decorators) decorator(target.prototype, property);
};
const applyStandard = (target, property, decorators) => {
  const metadata = Object.hasOwn(target, Symbol.metadata)
    ? target[Symbol.metadata]
    : Object.create(Object.getPrototypeOf(target)[Symbol.metadata] ?? null);
  const access = { has: object => property in object, get: object => object[property], set: () => {} };
  const context = { kind: 'field', name: property, static: false, private: false, access, metadata };
  for (const decorator of decorators) decorator(undefined, { ...context, addInitializer: () => {} });
  Object.defineProperty(target, Symbol.metadata, {
    value: metadata,
    enumerable: true,
    configurable: true,
    writable: true,
  });
};

// A class decorator: experimentalDecorators pass the class; standard decorators pass a context with the same metadata
// object that the decorators of the members got.
const applyLegacyToClass = (target, decorators) => {
  for (const decorator of decorators) decorator(target);
};
const applyStandardToClass = (target, decorators) => {
  const metadata = Object.hasOwn(target, Symbol.metadata)
    ? target[Symbol.metadata]
    : Object.create(Object.getPrototypeOf(target)[Symbol.metadata] ?? null);
  const context = { kind: 'class', name: target.name, metadata, addInitializer: () => {} };
  for (const decorator of decorators) decorator(target, context);
  Object.defineProperty(target, Symbol.metadata, {
    value: metadata,
    enumerable: true,
    configurable: true,
    writable: true,
  });
};

// A schema as JSON with its keys sorted, so that two schemas compare whatever order their keywords were added in.
const canonical = schema =>
  JSON.stringify(schema, (key, value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1)))
      : value
  );

// The errors as one line, such as 'email: isEmail; title: isString', whatever order the rules ran in.
const failures = errors =>
  errors
    .map(error => {
      const keys = Object.keys(error.constraints ?? {}).sort();
      return `${error.property || 'the object'}: ${keys.join(', ')}`;
    })
    .sort()
    .join('; ');

for (const apply of [applyLegacy, applyStandard]) {
  const mode = apply === applyLegacy ? 'experimentalDecorators' : 'standard decorators';

  // A class decorated through one build validates through the other.
  for (const [decorating, validating, direction] of [
    [esm, cjs, 'ESM to CommonJS'],
    [cjs, esm, 'CommonJS to ESM'],
  ]) {
    class Post {
      title = 7;
      email = 'not an email';
    }
    apply(Post, 'title', [decorating.IsString()]);
    apply(Post, 'email', [decorating.IsEmail()]);
    const result = failures(validating.validateSync(new Post()));
    check(result === 'email: isEmail; title: isString', `${mode}, ${direction}: ${result || 'no errors'}.`);
  }

  // The decorators of both builds on one class all apply, whichever build validates it.
  class Profile {
    name = 1;
    tags = 'none';
  }
  apply(Profile, 'name', [esm.IsString(), cjs.MinLength(3)]);
  apply(Profile, 'tags', [cjs.IsArray(), esm.ArrayNotEmpty()]);
  for (const validating of [esm, cjs]) {
    const result = failures(validating.validateSync(new Profile()));
    check(
      result === 'name: isString, minLength; tags: arrayNotEmpty, isArray',
      `${mode}, decorators of both builds: ${result || 'no errors'}.`
    );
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
    type: 'object',
    title: 'An article',
    properties: { title: { type: 'string', description: 'The title' } },
    required: ['title'],
  });
  for (const [describing, name] of [
    [esmJsonSchema, 'ESM'],
    [cjsJsonSchema, 'CommonJS'],
  ]) {
    const schema = canonical(describing.targetConstructorToSchema(Article));
    check(schema === expected, `${mode}, the JSON Schema of the ${name} build: ${schema}.`);
  }
}

// A container set through one build creates the constraint classes that the other build validates with.
for (const [setting, validating, direction] of [
  [esm, cjs, 'ESM to CommonJS'],
  [cjs, esm, 'CommonJS to ESM'],
]) {
  class IsShort {
    validate(value) {
      return typeof value === 'string' && value.length < 5;
    }
  }
  validating.ValidatorConstraint({ name: 'isShort' })(IsShort);
  class Comment {
    text = 'too long';
  }
  applyLegacy(Comment, 'text', [validating.Validate(IsShort)]);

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
for (const [validating, catching, direction] of [
  [esm, cjs, 'ESM to CommonJS'],
  [cjs, esm, 'CommonJS to ESM'],
]) {
  class Draft {
    title = 7;
  }
  applyLegacy(Draft, 'title', [validating.IsString()]);
  const failure = await validating.validateOrReject(new Draft()).then(
    () => undefined,
    error => error
  );
  check(
    failure instanceof catching.ValidationFailedError && failure.errors[0] instanceof catching.ValidationError,
    `instanceof, ${direction}: the classes of one build do not recognize the errors of the other.`
  );
}

// validator.js publishes CommonJS, which each build imports in its own way: the answers must be the same, and right.
const checks = [
  ['isEmail', 'user@example.com', true],
  ['isEmail', 'user@example', false],
  ['isIBAN', 'GB82WEST12345698765432', true],
  ['isIBAN', 'GB82WEST12345698765433', false],
  ['isStrongPassword', 'Str0ng!Passw0rd', true],
  ['isStrongPassword', 'password', false],
];
const phoneChecks = [
  ['+41 31 633 60 01', 'CH', true],
  ['031 633 60 01', 'CH', true],
  ['+41 31 633 60', 'CH', false],
  ['+1 213 373 4253', 'CH', false],
];
for (const [build, phone, name] of [
  [esm, esmPhone, 'ESM'],
  [cjs, cjsPhone, 'CommonJS'],
]) {
  for (const [method, value, expected] of checks) {
    check(build[method](value) === expected, `${name}: ${method}('${value}') is not ${expected}.`);
  }
  for (const [value, region, expected] of phoneChecks) {
    check(
      phone.isPhoneNumber(value, region) === expected,
      `${name}: isPhoneNumber('${value}', '${region}') is not ${expected}.`
    );
  }
}

// Under `npm publish --dry-run`, npm passes its dry-run setting to this script as npm_config_dry_run, and npm pack would
// then write no tarball. Turning it off packs the real file, into a folder that is removed at the end.
const env = { ...process.env, npm_config_dry_run: 'false' };
const folder = mkdtempSync(join(tmpdir(), 'class-validator-pack-'));
try {
  const [pack] = JSON.parse(
    execFileSync('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', folder], {
      cwd: root,
      encoding: 'utf8',
      env,
    })
  );
  const files = pack.files.map(file => file.path);
  const unexpected = files.filter(path => /\.(spec|test)\.|\.map$/.test(path));
  if (unexpected.length > 0) throw new Error(`The tarball contains tests or source maps:\n${unexpected.join('\n')}`);
  for (const path of [
    'LICENSE',
    'dist/esm/phone/index.js',
    'dist/cjs/phone/index.js',
    'dist/esm/json-schema/index.js',
    'dist/cjs/json-schema/index.js',
    'dist/cjs/package.json',
  ]) {
    check(files.includes(path), `The tarball lacks ${path}.`);
  }
  // The JSON Schema entry derives from class-validator-jsonschema, whose MIT notice LICENSE carries: each of its
  // files says so.
  const derived = files.filter(path => /^dist\/(esm|cjs)\/json-schema\/[^/]+\.js$/.test(path));
  check(derived.length > 2, 'The tarball lacks the files of the JSON Schema entry.');
  for (const path of derived) {
    check(readFileSync(join(root, path), 'utf8').includes('see LICENSE'), `${path} lost its pointer to LICENSE.`);
  }
  check(
    readFileSync(join(root, 'LICENSE'), 'utf8').includes('Copyright (c) 2017 Aleksi Pekkala'),
    'LICENSE lacks the notice of class-validator-jsonschema.'
  );

  const attw = fileURLToPath(new URL('../node_modules/.bin/attw', import.meta.url));
  execFileSync(attw, [join(folder, pack.filename)], { stdio: 'inherit', env });

  console.log(
    `Both builds export the same names and share their state; the tarball has ${pack.files.length} files, ` +
      `${pack.size} bytes.`
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
