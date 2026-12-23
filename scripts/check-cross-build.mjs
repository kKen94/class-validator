// Loads both builds of the package through its own exports, as the import and the require of a user do, and checks that
// they work as one library: an application can load both, for example an ESM application whose framework is CommonJS.
// What one build makes, such as the rules of a class, a container or an error, the other one must read, and both must
// give the answers of validator.js, whose CommonJS each imports in its own way.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '@kken94/class-validator';
import * as esmJsonSchema from '@kken94/class-validator/json-schema';
import * as esmPhone from '@kken94/class-validator/phone';
import { applyLegacy, applyLegacyToClass, applyStandard, applyStandardToClass } from './apply-decorators.mjs';

const require = createRequire(import.meta.url);
const cjs = require('@kken94/class-validator');
const cjsPhone = require('@kken94/class-validator/phone');
const cjsJsonSchema = require('@kken94/class-validator/json-schema');

// The two builds are two copies of the library: each has a storage of its own over the rules that every copy of the
// major version shares, plain data on the global object.
esm.getMetadataStorage().getTargets();
const sharedData = Reflect.get(globalThis, Symbol.for('@kken94/class-validator.metadata-storage.v2'));
assert(
  Object.getPrototypeOf(sharedData) === Object.prototype && sharedData.version === 2,
  'The global object holds no shared data of version 2.',
);
assert(esm.getMetadataStorage() !== cjs.getMetadataStorage(), 'The builds share the facade of the storage.');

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
    assert(result === 'email: isEmail; title: isString', `${mode}, ${direction}: ${result || 'no errors'}.`);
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
    assert(
      result === expectedFailures.join('; '),
      `${mode}, decorators of both builds: ${result || 'no errors'} instead of ${expectedFailures.join('; ')}.`,
    );
    // The rules enter the shared data once, whichever build reads them first.
    const rules = validating.getMetadataStorage().getTargetValidationMetadatas(Profile, false, false).length;
    assert(rules === 10, `${mode}, decorators of both builds: ${rules} rules instead of 10.`);
    // Either build makes the class a Standard Schema validator, which answers at once for these rules.
    const answer = validating.toStandardSchema(Profile)['~standard'].validate(new Profile());
    const issues = answer instanceof Promise ? 'a promise' : String(answer.issues?.length ?? 0);
    assert(issues === '7', `${mode}, toStandardSchema with decorators of both builds: ${issues} instead of 7 issues.`);
  }

  // The rules made of others take the decorators of either build, and either one validates them.
  for (const [composing, listed, direction] of directions) {
    class Order {
      code = true;
      line = { sku: 1 };
      size = ['a', 'b'];
      names = [['Ada'], [1]];
    }
    class Line {
      sku = 1;
    }
    apply(Line, 'sku', [listed.IsString()]);
    apply(Order, 'code', [composing.AnyOf([listed.IsInt(), [listed.IsString(), composing.MinLength(3)]])]);
    apply(Order, 'line', [composing.AnyOf([listed.IsInt(), listed.ValidateNested()])]);
    apply(Order, 'size', [composing.IsTuple([listed.IsInt(), listed.IsString()])]);
    apply(Order, 'names', [composing.ValidateEach([listed.IsString({ each: true })])]);
    const order = Object.assign(new Order(), { line: new Line() });
    for (const validating of [esm, cjs]) {
      const result = failures(validating.validateSync(order));
      assert(
        result === 'code: anyOf; line.sku: isString; names.1.0: isString; size.0: isInt',
        `${mode}, ${direction}, rules made of others: ${result || 'no errors'}.`,
      );
    }
  }

  // A class or an enum given to the decorators of one build as an arrow function is read by the other.
  for (const [decorating, validating, direction] of directions) {
    class IsShort {
      /** @param {unknown} value - The value to check. */
      validate(value) {
        return typeof value === 'string' && value.length < 5;
      }
    }
    decorating.ValidatorConstraint({ name: 'isShort' })(IsShort);
    class Member {
      role = 'boss';
      manager = {};
      nick = 'too long';
    }
    apply(Member, 'role', [decorating.IsEnum(() => ({ Admin: 'admin' }))]);
    apply(Member, 'manager', [decorating.IsInstance(() => Member)]);
    apply(Member, 'nick', [decorating.Validate(() => IsShort)]);
    const result = failures(validating.validateSync(new Member()));
    assert(
      result === 'manager: isInstance; nick: isShort; role: isEnum',
      `${mode}, ${direction}, classes given as functions: ${result || 'no errors'}.`,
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
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    title: 'An article',
    // The default passes a rule that the other build may have made, which each build knows as one of the package.
    properties: { title: { type: 'string', description: 'The title', default: '' } },
  });
  for (const [describing, name] of /** @type {[typeof esmJsonSchema, string][]} */ ([
    [esmJsonSchema, 'ESM'],
    [cjsJsonSchema, 'CommonJS'],
  ])) {
    const schema = canonical(describing.targetConstructorToSchema(Article));
    assert(schema === expected, `${mode}, the JSON Schema of the ${name} build: ${schema}.`);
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
    assert(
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
    assert(result === 'text: isShort', `Container, ${direction}: ${result || 'no errors'}.`);
    assert(created.includes(IsShort), `Container, ${direction}: the container set through one build was not used.`);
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
  assert(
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
  assert(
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
    assert(build[method](value) === expected, `${name}: ${method}('${value}') is not ${expected}.`);
  }
  for (const [value, region, expected] of phoneChecks) {
    assert(
      phone.isPhoneNumber(value, region) === expected,
      `${name}: isPhoneNumber('${value}', '${region}') is not ${expected}.`,
    );
  }
}

console.log('Each build works with the rules, the container and the errors of the other.');
