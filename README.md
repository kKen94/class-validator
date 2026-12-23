# class-validator

[![CI](https://github.com/kKen94/class-validator/actions/workflows/continuous-integration-workflow.yml/badge.svg)](https://github.com/kKen94/class-validator/actions/workflows/continuous-integration-workflow.yml)
[![npm version](https://img.shields.io/npm/v/@kken94/class-validator)](https://www.npmjs.com/package/@kken94/class-validator)

Validate class instances with decorators, or single values with the same checks as plain functions. The checks of
strings come from [validator.js](https://github.com/validatorjs/validator.js).

> This is a maintained fork of [typestack/class-validator](https://github.com/typestack/class-validator), from its
> release 0.15.1, for current TypeScript and Node.js: standard decorators, ESM and CommonJS builds, a stricter core, an
> error for each wrong item of a list, rules for a value of several kinds, and JSON Schema generation for OpenAPI 3.1,
> folded in from [class-validator-jsonschema](https://github.com/epiphone/class-validator-jsonschema). The
> [migration guide](https://github.com/kKen94/class-validator/blob/main/MIGRATION.md) leads here from 0.15 and from 1.x,
> and the [changelog](https://github.com/kKen94/class-validator/blob/main/CHANGELOG.md) lists the changes of each
> release.
>
> It is published on npm as [`@kken94/class-validator`](https://www.npmjs.com/package/@kken94/class-validator). The
> original work is by the [TypeStack contributors](https://github.com/typestack/class-validator/graphs/contributors),
> and the JSON Schema generation by Aleksi Pekkala and the contributors of class-validator-jsonschema.

## Table of contents

- [What is class-validator](#what-is-class-validator)
- [Installation](#installation)
  - [Requirements](#requirements)
  - [Standard decorators and experimentalDecorators](#standard-decorators-and-experimentaldecorators)
  - [Compilers and runtimes](#compilers-and-runtimes)
  - [Class fields](#class-fields)
  - [NestJS](#nestjs)
- [Validation](#validation)
  - [validate, validateSync and validateOrReject](#validate-validatesync-and-validateorreject)
  - [Options](#options)
  - [Order of the rules](#order-of-the-rules)
- [Validation errors](#validation-errors)
- [Names of the client](#names-of-the-client)
- [Standard Schema](#standard-schema)
- [Validation messages](#validation-messages)
  - [Messages for every rule](#messages-for-every-rule)
- [Arrays, Sets, Maps and records](#arrays-sets-maps-and-records)
  - [Lists of lists](#lists-of-lists)
  - [Tuples](#tuples)
- [Nested objects](#nested-objects)
- [One of several rules](#one-of-several-rules)
  - [What a list may hold](#what-a-list-may-hold)
- [Promises](#promises)
- [Inheritance](#inheritance)
- [Mapped types](#mapped-types)
- [Conditional validation](#conditional-validation)
- [Object rules](#object-rules)
- [Whitelisting](#whitelisting)
- [Passing context to decorators](#passing-context-to-decorators)
- [A context for the rules](#a-context-for-the-rules)
- [Skipping missing properties](#skipping-missing-properties)
- [Validation groups](#validation-groups)
- [Custom validation classes](#custom-validation-classes)
  - [Cycles of imports](#cycles-of-imports)
- [Custom decorators](#custom-decorators)
  - [registerDecorator](#registerdecorator)
- [Using a service container](#using-a-service-container)
- [Validation functions](#validation-functions)
- [Phone numbers](#phone-numbers)
- [JSON Schema and OpenAPI](#json-schema-and-openapi)
  - [Schemas with class-transformer](#schemas-with-class-transformer)
  - [Schema options](#schema-options)
  - [Converters](#converters)
  - [Using the schemas with Ajv](#using-the-schemas-with-ajv)
  - [AsyncAPI](#asyncapi)
  - [Limits](#limits)
- [Decorators reference](#decorators-reference)
- [The metadata storage](#the-metadata-storage)
- [Development](#development)
- [Release notes](#release-notes)

## What is class-validator

You declare the rules of a class with decorators on its properties, and validate its instances against them:

```typescript
import { Contains, IsDate, IsEmail, IsFQDN, IsInt, Length, Max, Min, validate } from '@kken94/class-validator';

export class Post {
  @Length(10, 20)
  title!: string;

  @Contains('hello')
  text!: string;

  @IsInt()
  @Min(0)
  @Max(10)
  rating!: number;

  @IsEmail()
  email!: string;

  @IsFQDN()
  site!: string;

  @IsDate()
  createDate!: Date;
}

const post = new Post();
post.title = 'Hello'; // too short
post.text = 'this is a great post about hell world'; // does not contain "hello"
post.rating = 11; // greater than 10
post.email = 'google.com'; // not an email
post.site = 'googlecom'; // not a domain name
post.createDate = new Date();

const errors = await validate(post);
// [] when the post is valid; here, one ValidationError for each of the five invalid properties
```

Each error names the property, its value and the failed rules, with their messages:

<!-- not compiled: the shape of an error, not a module -->

```typescript
{
  property: 'title',
  value: 'Hello',
  children: [],
  constraints: { isLength: 'title must be longer than or equal to 10 characters' },
}
```

The checks of strings, such as `@IsEmail`, are those of validator.js. The checks are functions too, such as
`isEmail(value)`, for values outside a class.

## Installation

```bash
npm install @kken94/class-validator
```

Coming from class-validator 0.15, change your imports from `class-validator` to `@kken94/class-validator`: the
[migration guide](https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-015) lists the other changes.
`@IsPhoneNumber` moved to [`@kken94/class-validator/phone`](#phone-numbers). Coming from `@kken94/class-validator` 1.x,
see [From 1.x](https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-1x).

Libraries built on the original package, such as routing-controllers 0.11, class-validator-jsonschema 5 and
`@nestjs/mapped-types`, depend on it by name: npm installs it next to this one, and the two packages keep their rules
apart, so neither sees the rules declared through the other. Do not use those libraries together with this package:
[`@kken94/routing-controllers`](https://github.com/kKen94/routing-controllers) builds on this one,
[`@kken94/class-validator/json-schema`](#json-schema-and-openapi) takes the place of class-validator-jsonschema, and
[`@kken94/class-validator/mapped-types`](#mapped-types) the place of the helpers of `@nestjs/mapped-types`.

### Requirements

- Node.js 22.12 or later, or a browser through a bundler. The code targets ES2022.
- TypeScript 5.2 or later, for the type declarations and for standard decorators.

The package has an ESM build for `import` and a CommonJS build for `require`. Both keep their rules as plain data on
`globalThis`, which every copy of this major version shares, so classes decorated through one build are validated by the
other, and `instanceof` recognizes the errors of either build: see [The metadata storage](#the-metadata-storage).

validator.js is the only dependency. The types of its options and of its locales, such as `IsEmailOptions` and
`MobilePhoneLocale`, are exports of this package, with a comment for what each option does and its default: install
`@types/validator` only for code of your own that imports validator.js.

Two packages are optional peer dependencies, which npm installs only when your application asks for them:
libphonenumber-js, needed by [`@kken94/class-validator/phone`](#phone-numbers), and
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) 2.x, whose decorators the
[JSON Schema](#json-schema-and-openapi) generation and the [mapped types](#mapped-types) read. With an earlier release
of class-transformer npm stops with an `ERESOLVE` error: the schemas could not read its decorators, and would fail only
when they are made.

### Standard decorators and experimentalDecorators

TypeScript has two implementations of decorators, and class-validator works with both:

- **Standard decorators**, the default since TypeScript 5.0, need no setting. class-validator needs TypeScript 5.2 or
  later, which gives decorators their metadata.
- **`experimentalDecorators`**, the earlier implementation, is turned on with `"experimentalDecorators": true` in
  `tsconfig.json`. Frameworks such as NestJS and routing-controllers use it.

Every decorator works in both, with these differences:

| Feature                          | Standard decorators                                                                           | `experimentalDecorators`                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Members that take the decorators | public instance fields, `accessor` fields, getters and setters                                | public instance properties, getters and setters                                         |
| `declare` fields                 | not allowed by TypeScript                                                                     | allowed                                                                                 |
| When the rules exist             | once the decorators of the class have run: static blocks see them, a class decorator does not | as soon as each decorator runs                                                          |
| Order of the errors              | accessors, getters and setters first, then the other fields                                   | the order of the members in the class                                                   |
| Custom decorators                | built on [`ValidateBy`](#custom-decorators)                                                   | built on `ValidateBy`, or functions that call [`registerDecorator`](#registerdecorator) |
| Declared types in JSON Schema    | not available                                                                                 | with `emitDecoratorMetadata` and a `Reflect.getMetadata` polyfill                       |

In both, a decorator on a `static` member, on a member named with a symbol, on a method or on a class throws a
`TypeError` when the class is defined, and so does a decorator on a `#private` member with standard decorators. Such
rules could never run, since validation reads the public instance properties.

Standard decorators keep their rules in the decorator metadata of the class. TypeScript 5.2 and later creates that
metadata only where `Symbol.metadata` exists, so class-validator defines `Symbol.metadata` when the runtime lacks it, as
it loads. A decorator that gets no metadata, as with TypeScript 5.0 and 5.1, throws a `TypeError` that says so when the
class is defined.

A class compiled with one implementation can extend a class compiled with the other: the rules of both apply.

### Compilers and runtimes

Decorators run in the JavaScript that a compiler emits for them, and the compilers differ:

- `tsc` compiles both implementations of decorators. swc compiles `experimentalDecorators` with its `legacyDecorator`
  setting, and records the declared types with `decoratorMetadata`, as `emitDecoratorMetadata` does.
- esbuild, and the tools built on it such as tsx, compile `experimentalDecorators` but record no declared types: the
  [JSON Schema](#json-schema-and-openapi) of a nested object then needs `@Type()` of class-transformer, or a
  [`@JSONSchema()`](#json-schema-and-openapi) annotation. Validation needs no declared types.
- The type stripping of Node.js, which runs `.ts` files without compiling them, cannot run decorators: a decorated class
  is a syntax error there.

Standard decorators follow the TC39 proposals for decorators and for decorator metadata, at Stage 2.7 in December 2026:
what TypeScript emits for them may change before they become part of JavaScript.

### Class fields

From target ES2022, TypeScript compiles class fields with `useDefineForClassFields`: every field of a new instance is an
own property, `undefined` until it gets a value. A subclass that declares a field of its parent again, to add rules to
it, must then give it an initializer, such as `override password = '';`, or TypeScript reports error TS2612. With
`experimentalDecorators`, `declare password: string;` also works.

### NestJS

The `ValidationPipe` of NestJS loads the packages named `class-validator` and `class-transformer`, unless its options
give it others. Give it this package and [`@kken94/class-transformer`](https://github.com/kKen94/class-transformer),
whose `instanceToPlain` takes the place of `classToPlain`, in a pipe that also answers the wrong bodies that throw:

```typescript
import { BadRequestException, ValidationPipe, type ArgumentMetadata, type INestApplication } from '@nestjs/common';
import { DiscriminatorError, instanceToPlain, MaxDepthExceededError, plainToInstance } from '@kken94/class-transformer';
import { validate, ValidationDepthExceededError } from '@kken94/class-validator';

const BODY_ERRORS = [DiscriminatorError, MaxDepthExceededError, ValidationDepthExceededError];

export class BodyPipe extends ValidationPipe {
  override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (error instanceof Error && BODY_ERRORS.some(type => error instanceof type)) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}

export function useValidation(app: INestApplication): void {
  app.useGlobalPipes(
    new BodyPipe({
      validatorPackage: { validate },
      transformerPackage: { plainToInstance, classToPlain: instanceToPlain },
      forbidUnknownValues: true,
    }),
  );
}
```

An object whose discriminator names none of its classes, and one nested too deep, never become an instance to validate:
class-transformer throws, and with the `ValidationPipe` alone NestJS answers 500. `BodyPipe` answers 400, with the
message of the error, such as `shape.kind must be one of the following values: circle, square`.

`forbidUnknownValues: true` restores the default of class-validator, which the pipe turns off. Without it, a request
body that is a string or an array passes the validation of a class: the pipe marks such a body with an own `constructor`
key, and class-validator takes the class of a value from its prototype, not from that key.

Pass `{ validate }`, not the whole module: from a module with `getMetadataStorage`, the pipe reads the rules as those of
the original package, which fails for a class with groups. It then leaves out its own search for binary values, such as
a `Buffer`, in nested objects.

The pipe answers with a list of messages, and writes the names of the parents before those of the children, so that the
message of an item, `tags[1] must be a string`, becomes `tags.tags[1] must be a string`. An `exceptionFactory` can give
each message as it is, with the path of its value:

```typescript
import { BadRequestException, type ValidationError } from '@nestjs/common';

interface Issue {
  path: string;
  message: string;
}

function issuesOf(errors: ValidationError[], parents: string[] = []): Issue[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    // The error of a rule about a whole object has no property.
    const path = property === '' ? parents : [...parents, property];
    const own = Object.values(constraints).map(message => ({ path: path.join('.'), message }));
    return [...own, ...issuesOf(children, path)];
  });
}
// { path: 'tags.1', message: 'tags[1] must be a string' }
// { path: 'billing.city', message: 'city must be a string' }

export const exceptionFactory = (errors: ValidationError[]) => new BadRequestException(issuesOf(errors));
```

A pipe is made once, and so are its options. For a [context](#a-context-for-the-rules) of each request, such as its user
or its language, give it a `validate` that reads an `AsyncLocalStorage`, which a middleware fills:

```typescript
import { AsyncLocalStorage } from 'node:async_hooks';
import { type INestApplication } from '@nestjs/common';
import { validate, type ValidatorOptions } from '@kken94/class-validator';

const requests = new AsyncLocalStorage<{ language: string | undefined }>();

export function useRequestContext(app: INestApplication): void {
  app.use((request: { headers: Record<string, string | undefined> }, _response: unknown, next: () => void) => {
    requests.run({ language: request.headers['accept-language'] }, next);
  });
}

export const validatorPackage = {
  validate: (object: object, options?: ValidatorOptions) =>
    validate(object, { ...options, context: requests.getStore() }),
};
```

The `PartialType`, `PickType`, `OmitType` and `IntersectionType` of `@nestjs/mapped-types` copy no rules of this
package: use those of [`@kken94/class-validator/mapped-types`](#mapped-types).

## Validation

### validate, validateSync and validateOrReject

```typescript
import { validate, validateOrReject, validateSync, ValidationFailedError } from '@kken94/class-validator';

const errors = await validate(post); // a ValidationError[], empty when the post is valid

const syncErrors = validateSync(post); // the same, without the asynchronous rules

try {
  await validateOrReject(post);
} catch (error) {
  if (error instanceof ValidationFailedError) {
    console.log(error.message); // 'Validation failed with 5 errors'
    console.log(error.errors); // the ValidationError[]
  }
}
```

- `validate(object, options?)` resolves with the list of errors. If a validator throws or rejects, it rejects with that
  error, once every asynchronous validator has settled.
- `validateOrReject(object, options?)` resolves with nothing when the object is valid, and otherwise rejects with a
  `ValidationFailedError`: an `AggregateError` whose `errors` are the `ValidationError` list.
- `validateSync(object, options?)` returns the list of errors. It skips the validators declared `async` and the values
  of [`@ValidatePromise`](#promises) properties. A validator not declared `async` that returns a promise makes it throw
  an `Error` that names the validator and the property.

A value that is not an object whose class has rules, such as `null`, a string or a plain object, gives one error with
the constraint `unknownValue` and an empty `property`. The `forbidUnknownValues: false` option turns it off; then such
values give no errors of their own, but [`whitelist`](#whitelisting) still removes or reports every property of such an
object, since no rule names them. To validate a plain object, such as a parsed request body, create an instance of the
class first, for example with `plainToInstance` of
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer).

The `properties` option validates a part of an object, such as the field of a form that was just filled:

```typescript
import { validate } from '@kken94/class-validator';

const errors = await validate(post, { properties: ['title'] }); // only the rules of title run
```

A list is about the object given to the validation: the objects nested in the properties it names are validated whole. A
function, `(property, target, object) => boolean`, is asked for the properties of every object instead, those of nested
objects included. The names are those of the class, so the keys of a request body, `Object.keys(body)`, miss a property
that `@Expose()` of class-transformer renames, and a name without rules checks nothing. The [whitelist](#whitelisting)
treats the properties without rules as always, whatever the option says: an unknown property of the body is still
removed or reported.

### Options

The validation functions take these options:

| Option                             | Default | Description                                                                                                                      |
| ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `skipMissingProperties`            | `false` | Skips the rules of properties that are `null` or `undefined`, except `@IsDefined`.                                               |
| `skipUndefinedProperties`          | `false` | Skips the rules of properties that are `undefined`, except `@IsDefined`.                                                         |
| `skipNullProperties`               | `false` | Skips the rules of properties that are `null`, except `@IsDefined`.                                                              |
| `properties`                       | all     | The properties whose rules run, as a list or a function; see [above](#validate-validatesync-and-validateorreject).               |
| `whitelist`                        | `false` | Removes the properties without decorators from the object; see [Whitelisting](#whitelisting).                                    |
| `forbidNonWhitelisted`             | `false` | With `whitelist`, reports the properties without decorators as errors instead of removing them.                                  |
| `groups`                           | none    | The groups of the validation; see [Validation groups](#validation-groups).                                                       |
| `always`                           | `false` | With `groups`, also applies the rules without groups; a decorator's `always` wins. See [Validation groups](#validation-groups).  |
| `strictGroups`                     | `false` | Without `groups`, ignores the decorators that have groups.                                                                       |
| `context`                          | none    | What the application gives to its rules, messages and conditions; see [A context for the rules](#a-context-for-the-rules).       |
| `propertyPath`                     | none    | Gives the keys of the client that lead to a property; see [Names of the client](#names-of-the-client).                           |
| `dismissDefaultMessages`           | `false` | Leaves the messages empty, except those given with the `message` option or the `messages` option.                                |
| `messages`                         | none    | Gives the message of each failure whose decorator gives none; see [Messages for every rule](#messages-for-every-rule).           |
| `validationError.target`           | `false` | Adds the validated object to each error, as `target`.                                                                            |
| `validationError.value`            | `true`  | Adds the validated value to each error, as `value`.                                                                              |
| `validationError.constraintValues` | `false` | Adds the constraints of the failed rules to each error; see [Validation errors](#validation-errors).                             |
| `forbidUnknownValues`              | `true`  | Fails for values with no rules: `null`, `undefined`, primitives, and objects whose class and its ancestors have no rules at all. |
| `stopAtFirstError`                 | `false` | Stops at the first failed rule of each property and of each item; see [Order of the rules](#order-of-the-rules).                 |
| `maxErrors`                        | `1000`  | After how many failed values the validation looks at no more [items](#arrays-sets-maps-and-records) of collections.              |
| `maxDepth`                         | `64`    | The deepest nesting that validation walks; see [Nested objects](#nested-objects).                                                |

Every decorator that checks a value takes validation options as its last argument. `@AllowIf()` takes `groups` and
`always` only, and [`@ValidateEach()`](#lists-of-lists) neither `message` nor `context`, since its rules have their own:

| Option       | Description                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `message`    | The error message, as a string or a function; see [Validation messages](#validation-messages).                                  |
| `each`       | Checks the [items](#arrays-sets-maps-and-records) of an array, a Set or a Map with `true`, and of a record with `'record'`.     |
| `groups`     | The groups the rule belongs to.                                                                                                 |
| `always`     | Applies the rule whatever the groups of the validation.                                                                         |
| `context`    | Data held by the error of the rule; see [Passing context to decorators](#passing-context-to-decorators).                        |
| `validateIf` | A function of the object, the value and the [arguments](#conditional-validation): the rule applies only when it returns `true`. |

### Order of the rules

The rules of a property run in the order their decorators are written, from the top down, and their failures are listed
in that order in `constraints`. A decorator that applies others, such as `applyDecorators` of NestJS, keeps the order it
applies them in:

```typescript
import { IsString, MinLength, validateSync } from '@kken94/class-validator';

export class Signup {
  @IsString()
  @MinLength(3)
  username: unknown = 42;
}

validateSync(new Signup()); // constraints: { isString: ..., minLength: ... }
validateSync(new Signup(), { stopAtFirstError: true }); // constraints: { isString: 'username must be a string' }
```

The conditions of `@IsOptional`, `@IsNullable`, `@IsUndefinable`, `@ValidateIf` and `@AllowIf` apply before any rule.
Then come the rules about the value itself, `@IsDefined` first; the rules about its items, which are the positions of a
[tuple](#tuples) and then the rules with `each`; and last the rules of the object that `@ValidateNested` validates. So
`@IsString({ each: true }) @ArrayMaxSize(10)` checks the size of the list before its items. An
[`@AnyOf()`](#one-of-several-rules) is a rule about the value itself, with all that its alternatives check inside it. Of
the rules on a property of a subclass, those of its ancestors run first, from the root of the hierarchy down.

With `stopAtFirstError`, the first rule that fails ends the validation of its property, and an asynchronous rule is
awaited before the next one starts: a costly check, such as a lookup in a database, never runs for a value that an
earlier rule rejected, and the items and the nested object wait for the rules of their property. Each item is a value of
its own, which reports its first failure. Without the option, the asynchronous rules of an object run together, and its
errors have the order of its properties whatever settles first.

The rules that `registerDecorator` adds run after those of the decorators of their property, in the order of the calls.
So do the rules of the custom decorators of `experimentalDecorators` that call `registerDecorator`: build them on
`ValidateBy`, as in [Custom decorators](#custom-decorators), to keep them in their place. A decorator takes its place
when it is created, so a decorator created once and applied to many properties runs before the decorators created after
it.

## Validation errors

`validate` resolves with a list of `ValidationError`:

<!-- not compiled: the shape of an error, not a module -->

```typescript
{
  target?: object; // the validated object, only with the validationError.target option
  property: string; // the property that failed, or the position or the key of an item
  value?: unknown; // the value that failed, unless validationError.value is false
  constraints?: Record<string, string>; // the failed rules, with their messages
  constraintValues?: Record<string, unknown[]>; // their constraints, only with validationError.constraintValues
  children?: ValidationError[]; // the errors of the items, or of the properties of a nested object
  contexts?: Record<string, unknown>; // the context of each failed rule that has one
}
```

The keys of `constraints` name the rules, such as `isLength` for `@Length`. The package exports each key as a constant,
such as `IS_LENGTH`. An error without `constraints` has no failed rule of its own: only its `children` do. The `target`
is left out by default because it repeats the whole object, secrets included, in every error; turn it on with the
`validationError: { target: true }` option.

`validationError: { constraintValues: true }` adds the constraints of each failed rule that has some, under the key of
the rule, for the clients that write texts of their own: `{ isLength: [10, 20] }` for `@Length(10, 20)`, whose message
shows them as `$constraint1` and `$constraint2`. `@IsEnum()` has the enum first and the list of its values second,
`{ isEnum: [Role, ['admin', 'user']] }`, `@IsIn()` its list alone, `{ isIn: [['admin', 'user']] }`, and `@AnyOf()` the
messages of its alternatives. They are left out by default because they are the values of the rule itself, which can be
a class, a function or a list of a thousand names: turn them on when your clients read them and your rules hold plain
values.

An error holds the value that failed as it is, and `JSON.stringify` throws on a `bigint`: before you send the errors of
a class with `bigint` properties to a client, turn the values off with `validationError: { value: false }`.

`toString()` describes the errors, nested ones included:

```typescript
console.log(errors[0].toString());
// An instance of an object has failed the validation:
//  - property title has failed the following constraints: isLength

console.log(errors[0].toString({ showConstraintMessages: true }));
// An instance of an object has failed the validation:
//  - property title has failed the following constraints: title must be longer than or equal to 10 characters
```

An error whose `property` is `''` is about the object itself: a failed rule of [`@ValidateObject()`](#object-rules), or
a value without rules under `forbidUnknownValues`. Nested, it is a child of the error of the property that holds the
object.

`toString()` names the class when the error has a `target`. A property whose rules failed and whose nested values failed
too gets a line for its constraints, followed by the lines of the nested values. An error about the object itself gets
the line ` - the object has failed the following constraints: ...` at the root, and the path of the object below it. A
path writes the position of an item as `[1]` and a name that is not an identifier in quotes, as `["first name"]`, cuts a
name after 100 characters, and escapes the control characters, as the messages do. The `decorate` option makes the
property names and the constraints bold with ANSI codes, for terminals.

## Names of the client

An error names a property as its class does. Where the client knows it by another name, because `@Expose()` of
class-transformer renames it or takes it from a nested object, the `propertyPath` option gives the keys that lead to it,
the outermost first. The errors, their messages and the issues of [`toStandardSchema()`](#standard-schema) then follow
the document that the client sent:

```typescript
import { Expose, TransformationType, defaultMetadataStorage, plainToInstance } from '@kken94/class-transformer';
import { IsInt, IsString, validate } from '@kken94/class-validator';

export class NewUser {
  @IsString()
  @Expose({ name: 'first_name' })
  firstName!: string;

  @IsString()
  @Expose({ path: ['address', 'street'] })
  street!: string;

  @IsInt()
  @Expose({ path: ['address', 'number'] })
  houseNumber!: number;
}

const user = plainToInstance(NewUser, { first_name: 1, address: { street: 2 } });

const errors = await validate(user, {
  propertyPath: (property, target) =>
    defaultMetadataStorage.findPlainPlace(target, property, TransformationType.PLAIN_TO_CLASS)?.path ?? [],
});
// first_name: 'first_name must be a string'
// address, with two children:
//   street: 'address.street must be a string'
//   number: 'address.number must be an integer number'
```

When the transformation has options, such as groups or a naming policy, give them to `findPlainPlace` too.

- The `property` of an error is the last key, and a longer path gives it a parent for each key. Properties that share a
  key share its error, so that `address` above comes once. Two properties read from the same key give one error with the
  failures of both.
- The function is asked for each property that fails, in nested objects and items too, and for the unknown ones that the
  whitelist reports, whose names the client chose. An empty list, or a result that is not an array, leaves the property
  its own name. What the function throws rejects the validation.
- The rules keep the names of the class: `property` in their arguments, the `properties` option, and the options of
  [`@ValidateObject()`](#object-rules).

The `ValidationPipe` of [NestJS](#nestjs) has no such option: give it a `validate` that adds it, as in
`validatorPackage: { validate: (object: object, options) => validate(object, { ...options, propertyPath }) }`.

## Standard Schema

`toStandardSchema()` makes a class a [Standard Schema](https://standardschema.dev) validator, which many libraries
accept next to the schemas of zod or valibot. Its `transform` builds the instance to validate from the input, usually
with class-transformer:

```typescript
import { plainToInstance } from '@kken94/class-transformer';
import { IsEmail, IsString, toStandardSchema } from '@kken94/class-validator';

export class CreateUserDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;
}

export const createUserSchema = toStandardSchema(CreateUserDto, {
  transform: plain => plainToInstance(CreateUserDto, plain),
  validator: { whitelist: true, forbidNonWhitelisted: true },
});
```

The validator answers at once when the transform and the rules are synchronous, and with a promise otherwise. When the
input passes, the result holds the instance as `value`. Otherwise it holds an issue for each failed constraint, with its
message and the path of its value: the names of the properties, the positions of the items of arrays and Sets, as
numbers, and the keys of Maps and records, as in
`{ message: 'name should not be empty', path: ['members', 1, 'name'] }`. With `propertyPath` among the options of
`validator`, the names are [those of the client](#names-of-the-client). An input that is not an object, or is an array,
fails with one issue without a path, and never reaches `transform`. Without `transform`, only instances of the class
pass.

The class may be abstract, such as the base of a hierarchy that `@Discriminator()` of class-transformer tells apart. An
object whose discriminator names none of its classes gets an issue with the path of the name, as in
`{ message: 'kind must be one of the following values: circle, square', path: ['shapes', 1, 'kind'] }`. One nested
deeper than the `maxDepth` of class-transformer, or of the validation, gets an issue without a path.

Any other error of `transform` is thrown, and so are an error of a validator and the `TypeError` of a `transform` that
returns anything but an instance of the class. The promise rejects instead when the validation is asynchronous.

The types of the specification are copied in this package, as the specification asks, and exported as
`StandardSchemaV1`: `StandardSchemaV1.InferOutput<typeof createUserSchema>` is `CreateUserDto`.

## Validation messages

Each decorator has a default message, and takes another one with the `message` option:

```typescript
import { Max, MinLength } from '@kken94/class-validator';

export class Post {
  @MinLength(10, {
    message: 'Title is too short. Minimal length is $constraint1 characters, but actual is $value',
  })
  title!: string;

  @Max(5, {
    message: ({ property, constraints, value }) =>
      `${property} is ${String(value)}, more than ${String(constraints[0])}`,
  })
  stars!: number;
}
```

A string message can contain these tokens:

- `$value`: the validated value, when it is a string, a number, a `bigint` or a boolean, and the token as written
  otherwise;
- `$property`: where the value is, from the object that holds the property: `title`, and for an item also its position
  or its key, as in `tags[1]` and `notes.en`. A name that is not an identifier is in double quotes, as in `"first name"`
  and `notes["a b"]`, and one longer than 100 characters is cut;
- `$property{password}`: the name of another property of the same object, `password`, written in the same way;
- `$target`: the name of the class of the validated object;
- `$constraint1`, `$constraint2`, ... `$constraintN`: the constraints of the rule, usually the arguments of the
  decorator. A `Date` prints in ISO 8601 and UTC, an empty string as `""`, and an array as its elements separated by
  commas.

With the [`propertyPath`](#names-of-the-client) option, `$property` and `$property{password}` show the names of the
client.

A function receives the `ValidationArguments`: `value`, which is the item for a rule with `each`; `constraints`;
`targetName`; `object`; `property`, the name in the class; `key`, the position or the key of an item, `undefined` for a
property; `root`, the object given to the validation; and `context`, its [`context` option](#a-context-for-the-rules).
What it returns is a template as well, which can contain the tokens. For `@EqualsProperty()`, `$constraint1` is the name
of the other property, never its value.

The control characters of a message, whether they come from the template, the value or the name of a property, are
written as escapes, such as `\n` for a line break and `\u001b` for the start of an ANSI code, and so are the characters
that change the direction of text: a value or a key sent by a client cannot add lines or colors to a log. The `property`
of an error keeps the name as it is.

`@MinDate` and `@MaxDate` take a date or a function that returns one. Their default messages show the date the function
returns; in a string message, `$constraint1` prints the source of the function, so give a function message instead.

### Messages for every rule

The `messages` option gives the message of every failure whose decorator gives none. It receives the failure, with its
`rule` key, its default message and the usual arguments, and returns a template, or `undefined` for the default:

```typescript
import { validate } from '@kken94/class-validator';

const italian: Record<string, string> = { isEmail: '$property deve essere un indirizzo email' };

export async function validateInItalian(user: object) {
  return validate(user, { messages: ({ rule }) => italian[rule] });
}
```

The function runs when a failure is recorded, so it can read the language of the current request from the
[`context`](#a-context-for-the-rules) of the validation. It also names the failures that the validation reports itself:
`whitelistValidation`, `unknownValue`, `nestedValidation`, `isArray` and `isObject` for a value that is not the
collection that a rule with `each` needs, and the rules of [`@ValidateObject()`](#object-rules). What it throws rejects
the validation. The keys of `constraints` are the same rule names, which lets a client translate the errors itself
instead. `dismissDefaultMessages` leaves empty only the messages that neither the decorator nor `messages` gives.

The default message is a template too, so the function can show the labels of a form in place of the names:

```typescript
import { validate } from '@kken94/class-validator';

const labels = new Map([
  ['email', 'Email address'],
  ['password', 'Password'],
  ['passwordConfirmation', 'Confirm password'],
]);

export async function validateForm(form: object) {
  return validate(form, {
    messages: ({ property, defaultMessage }) =>
      defaultMessage.replaceAll(
        /\$property(?:\{([^}]*)\})?/g,
        (token, other: string = property) => labels.get(other) ?? token,
      ),
  });
}
// 'Email address must be an email', and with @EqualsProperty('password') 'Confirm password must match Password'
```

The expression finds both tokens that name a property, `$property` and `$property{password}`. The label of a list takes
the place of `tags[1]` whole: the `key` that the function receives has the position. The labels are in a `Map` because
the client chooses the names of the unknown properties: an object literal would find a function under `constructor`.

## Arrays, Sets, Maps and records

The `each` option makes a rule about the items of a value. With `each: true` the value must be an array, a Set or a Map,
and with `each: 'record'` a record, which is a plain object such as one that `JSON.parse` returns:

```typescript
import { ArrayMaxSize, IsInt, IsString, MaxLength } from '@kken94/class-validator';

export class Post {
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(5, { each: true })
  tags!: string[];

  @IsString({ each: true })
  labels!: Set<string>;

  @MaxLength(20, { each: true })
  notes!: Map<string, string>;

  @IsInt({ each: 'record' })
  votes!: Record<string, number>;
}
```

Each item that fails has an error of its own, among the `children` of the error of the property. Its `property` is the
position of the item in an array or a Set, or its key in a Map or a record. For the tags `['ok', 5, 'too long']`:

<!-- not compiled: the shape of an error, not a module -->

```typescript
{
  property: 'tags',
  value: ['ok', 5, 'too long'],
  children: [
    { property: '1', value: 5, children: [], constraints: {
      isString: 'tags[1] must be a string',
      maxLength: 'tags[1] must be shorter than or equal to 5 characters',
    } },
    { property: '2', value: 'too long', children: [], constraints: {
      maxLength: 'tags[2] must be shorter than or equal to 5 characters',
    } },
  ],
}
```

A value of another shape fails, and so does a missing one: with the key `isArray` and the message
`tags must be an array` for `each: true`, and with the key `isObject` and the message `votes must be an object` for
`each: 'record'`. These are the keys of `@IsArray()` and `@IsObject()`, which such a property does not need: when it has
one, the message of the decorator stays. The `message` option of a rule with `each` is about the items only. An empty
collection passes, unless `@ArrayNotEmpty()` refuses it, and a hole of an array is an item that is `undefined`.

The rules without `each`, such as `@ArrayMaxSize()` above, are about the collection itself. The same holds for the
conditions: `@IsOptional()` accepts a missing list, and `@IsOptional({ each: true })` accepts the items that are `null`
or `undefined`. A list may need both:

```typescript
import { IsInt, IsOptional } from '@kken94/class-validator';

export class Grades {
  @IsOptional({ each: true })
  @IsInt({ each: true })
  grades!: (number | null)[]; // [2, null, 'x'] fails with 'grades[2] must be an integer number'
}
```

The prototype of a record is `Object.prototype` or `null`: an instance of a class is not a record. Keys such as
`__proto__` and `constructor` are keys like the others. With class-transformer,
`@Type(() => Photo, { collection: Object })` builds a record of instances, whose rules
`@ValidateNested({ each: 'record' })` runs.

After 1,000 failed values the validation looks at no more items, so that a body of half a million wrong ones costs
little work and gets a short answer. The rules of the other properties still run, but not the
[object rules](#object-rules) that read a value whose items were left unchecked. The `maxErrors` option sets another
limit: a positive integer, or `Infinity` for none; any other value throws a `RangeError`.

The asynchronous rules of the items all start before one of them can fail: the errors are still those of the first
1,000, but every check runs. Give a list with such rules an `@ArrayMaxSize()`, and validate with `stopAtFirstError`,
which looks at no item of a list that is too long.

### Lists of lists

`each` is about the items of a value. `@ValidateEach()` gives a list of rules to each item, and the rules of the list
that have `each` are about the items of the item:

```typescript
import { IsArray, IsNumber, IsString, ValidateEach } from '@kken94/class-validator';

export class Report {
  @ValidateEach([IsArray(), IsNumber({}, { each: true })])
  matrix!: number[][]; // [[1, 2], ['x', 4]] fails at matrix[1][0]

  @ValidateEach([IsArray(), IsString({ each: true })], { each: 'record' })
  headers!: Record<string, string[]>; // { accept: ['a', 1] } fails with 'headers.accept[1] must be a string'
}
```

The list holds decorators, called and without the `@`, or is one decorator:
[what a list may hold](#what-a-list-may-hold) is the same for the three decorators that take lists. The errors are those
of the rules inside, each at the place of the value that fails, and never have a key of `@ValidateEach()`. The property
must be an array, a Set or a Map, or a record with `each: 'record'`, as for any rule with `each`. The other options are
`groups`, `always` and `validateIf`.

A condition in the list is about the item: `@ValidateEach([IsOptional(), IsArray(), IsInt({ each: true })])` accepts
`[null, [1]]`. `@ValidateEach([IsArray(), ValidateNested({ each: true })])` validates the objects of a grid, and a
`ValidateEach()` in the list goes one level deeper, as in
`@ValidateEach([IsArray(), ValidateEach([IsArray(), IsInt({ each: true })])])` for a `number[][][]`.

### Tuples

`@IsTuple()` gives each position of an array its rules, as a decorator or a list of them:

```typescript
import { IsLatitude, IsLongitude, IsNumber, IsOptional, IsTuple } from '@kken94/class-validator';

export class Track {
  @IsTuple([IsLatitude(), IsLongitude(), [IsOptional(), IsNumber()]])
  start!: [latitude: number, longitude: number, altitude?: number];

  @IsTuple([IsLatitude(), IsLongitude()], { each: true })
  points!: [latitude: number, longitude: number][];
}
// { start: [45], points: [[45, 9], [45, 9, 1]] } fails with
//   'start[1] must be a longitude string or number'
//   'points[1] must be an array of at most 2 elements'
```

A missing item is validated as `undefined`, so a position may be left out when it has `IsOptional()` or
`IsUndefinable()`. The errors of the items are among the `children`, as those of any other items. Anything but an array,
a Set included, and an array with more items than positions, fails itself, with the key `isTuple`, and its items are not
looked at. With `each`, the property is a collection of tuples. A tuple with a rest, such as `[string, ...number[]]`,
has no decorator.

## Nested objects

`@ValidateNested()` validates one object with the rules of its class. With `each: true` it validates each object of an
array, a Set or a Map, and with `each: 'record'` each one of a record:

```typescript
import { IsString, MinLength, ValidateNested } from '@kken94/class-validator';

export class Tag {
  @IsString()
  @MinLength(3)
  name!: string;
}

export class Post {
  @ValidateNested()
  author!: Tag;

  @ValidateNested({ each: true })
  tags!: Tag[];
}
```

The errors of the nested object are the `children` of the error of the property. With `each`, the error of each object
is a child whose property is its position or its key:

<!-- not compiled: the shape of an error, not a module -->

```typescript
{
  property: 'tags',
  value: [/* the tags */],
  children: [
    { property: '1', value: { name: 'ab' }, children: [
      { property: 'name', value: 'ab', children: [], constraints: { minLength: 'name must be longer than or equal to 3 characters' } },
    ] },
  ],
}
```

and `toString()` writes its path as `tags[1].name`.

The nested values must be instances of their classes: a plain object has no rules, and gives an `unknownValue` child
error. Create the instances with `plainToInstance` of
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) and its `@Type` decorator.

`@ValidateNested()` requires its object, as the other rules require their value. `undefined`, `null`, a string, or an
array, a Set or a Map without `each`, gives the constraint `nestedValidation` with the message
`author must be an object`, and so does an item, with `tags[2] must be an object`. `@IsOptional()` makes the object
optional:

```typescript
import { IsOptional, IsString, ValidateNested } from '@kken94/class-validator';

export class Address {
  @IsString()
  street!: string;
}

export class Order {
  @ValidateNested()
  shipping!: Address; // required

  @IsOptional()
  @ValidateNested()
  billing?: Address;
}
```

An object that refers back to an object of the path being validated, such as a child that points to its parent, is not
validated again, so cycles end.

Validation walks 64 levels of nesting at most: the object given to it is the first level, and each nested object, and
each collection whose items have rules, is one more, as in JSON. A list of strings with `@IsString({ each: true })` in
the object given is at the second level. A deeper value makes `validate` reject, and `validateSync` throw, a
`ValidationDepthExceededError`, a `RangeError` whose message names the limit only, instead of overflowing the stack on a
hostile body such as thousands of nested arrays. Answer it as a bad request. The `maxDepth` option sets another limit: a
positive integer, or `Infinity` for none; any other value throws a `RangeError`.

```typescript
import { ValidationDepthExceededError, validate } from '@kken94/class-validator';

try {
  await validate(post, { maxDepth: 16 });
} catch (error) {
  if (error instanceof ValidationDepthExceededError) console.log(error.maxDepth); // 16
}
```

## One of several rules

`@AnyOf()` is for a value of several kinds, such as a word or a list of words, or an id in either of two formats. It
takes the alternatives, each a decorator or a list of decorators whose rules apply together, and the value must pass
one:

```typescript
import { AnyOf, IsArray, IsMongoId, IsString, IsUUID } from '@kken94/class-validator';

export class Search {
  @AnyOf([IsUUID(), IsMongoId()])
  id!: string;

  @AnyOf([IsString(), [IsArray(), IsString({ each: true })]])
  words!: string | string[];
}
// { id: 'x', words: ['one', 2] } fails with
//   'id must be a UUID or id must be a mongodb id', under the key anyOf
//   'words[1] must be a string', under the key isString of the item
```

The alternatives are tried in their order, until the value passes one. In each, the rules about the value itself run
first, and the first that fails ends the alternative; its items and its nested objects are looked at only when all of
those passed. So the errors tell what the client meant:

- When one alternative alone failed only inside the value, in its items or its properties, the value was of that kind:
  its errors are the errors of the value, as for `words` above.
- Otherwise the value fails with the key `anyOf`. The message joins the first one of each alternative with `or`, each
  text once. These messages are the `constraints` of the rule, so a `message` function can write a text of its own from
  them, and so can the [`messages` option](#messages-for-every-rule).

With `each`, each item passes one alternative, not always the same:

```typescript
import { Type } from '@kken94/class-transformer';
import { AnyOf, IsNumber, IsString, ValidateNested } from '@kken94/class-validator';

export class Tag {
  @IsString()
  name!: string;
}

export class Post {
  @AnyOf([ValidateNested(), IsNumber()], { each: true })
  @Type(() => Tag)
  tags!: (Tag | number)[]; // new tags, and the ids of those that exist
}
```

Where every alternative is an object, `@ValidateNested()` alone is enough: it validates an object by the rules of its
own class, which a discriminator of class-transformer chooses for each value. `@IsInstance()` next to it says which
classes are accepted, and lets the [schemas](#json-schema-and-openapi) describe them without class-transformer:

```typescript
import { AnyOf, IsInstance, IsNumber, ValidateNested } from '@kken94/class-validator';

export class Circle {
  @IsNumber()
  radius!: number;
}

export class Square {
  @IsNumber()
  side!: number;
}

export class Drawing {
  @AnyOf([
    [IsInstance(Circle), ValidateNested()],
    [IsInstance(Square), ValidateNested()],
  ])
  shape!: Circle | Square;
}
```

Give no rule to the discriminator: class-transformer checks its name, and throws a `DiscriminatorError` for one that it
does not know, before the validation. Answer it as a bad request, as the pipe for [NestJS](#nestjs) does;
[`toStandardSchema()`](#standard-schema) makes an issue of it. class-transformer also leaves the property out of the
instance. A rule on it, such as `@IsString()`, then fails for every body, with `kind must be a string`, unless the
discriminator has `keepDiscriminatorProperty: true`:

```typescript
import { Discriminator, Type } from '@kken94/class-transformer';
import { IsNumber, IsString, ValidateNested } from '@kken94/class-validator';

@Discriminator({
  property: 'kind',
  subTypes: () => [
    { name: 'circle', value: Circle },
    { name: 'square', value: Square },
  ],
  keepDiscriminatorProperty: true, // without it, no body passes the rule of `kind`
})
export abstract class Shape {
  @IsString()
  kind!: string;
}

export class Circle extends Shape {
  @IsNumber()
  radius!: number;
}

export class Square extends Shape {
  @IsNumber()
  side!: number;
}

export class Drawing {
  @ValidateNested()
  @Type(() => Shape)
  shape!: Shape;
}
```

`@AnyOf()` is a rule like the others: the other rules of the property apply too, and `@IsOptional()` next to it makes
the property optional. An alternative waits for its asynchronous rules before the next one is tried, so that a query of
the second never runs for a value that passes the first, and the rules after `@AnyOf()` wait for it; `validateSync`
skips them. With the [`whitelist`](#whitelisting) option, only the alternative that the value passes removes unknown
properties.

### What a list may hold

The lists of `@AnyOf()`, `@IsTuple()` and `@ValidateEach()` take the decorators of this package and
[your own](#custom-decorators), called and without the `@`. They are read once, when the class is defined, and a mistake
throws a `TypeError` there, such as `IsString` in place of `IsString()`, or an empty list.

- The options `message`, `each`, `context` and `validateIf` work inside a list. `groups` and `always` go to the
  decorator that takes the list, which applies with all that it holds or not at all.
- A condition is about the value of its list: `[IsNullable(), IsString()]` accepts `null`. A list with nothing but
  conditions accepts any value, and is refused: `Allow()` says it.
- `ValidateNested()` always requires its object, whatever the groups of the validation.
- `@ValidatePromise()` and `@AllowIf()` are about the property: they go next to the decorator that takes the list.

## Promises

`@ValidatePromise()` validates the value a promise resolves with:

```typescript
import { Min, ValidatePromise } from '@kken94/class-validator';

export class Order {
  @ValidatePromise()
  @Min(0)
  quantity!: Promise<number>;
}
```

`validate` waits for the promise; `validateSync` skips such properties. With `@ValidateNested()`, the resolved object is
validated with the rules of its class, and with `@ValidatePromise({ each: true })` each promise of a collection is
awaited. `@IsOptional()`, `@IsNullable()` and `@IsUndefinable()` look at the resolved value too, as does the condition
of `@ValidateIf()` through its second argument: with `@IsOptional()`, a promise of `null` or `undefined` skips the other
rules of the property.

## Inheritance

A class inherits the rules of its ancestors:

```typescript
import { Contains, IsEmail, IsString, MaxLength, MinLength, validate } from '@kken94/class-validator';

export class BaseContent {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}

export class User extends BaseContent {
  @MinLength(10)
  @MaxLength(20)
  name!: string;

  @Contains('hello')
  welcome!: string;

  @MinLength(20)
  override password = '';
}

const user = new User();
user.email = 'invalid email'; // the rule of BaseContent applies
user.password = 'too short'; // the rules of User and of BaseContent apply
user.name = 'not valid';
user.welcome = 'helo';

const errors = await validate(user); // errors for name, welcome, password and email
```

A subclass that decorates a property of its parent adds its rules to the parent's. A decorator replaces only the same
decorator of the parent, for the same property: `@MaxLength(20)` in the subclass replaces `@MaxLength(50)` of the
parent, and the parent's `@IsString()` still applies. The replacement holds in the subclasses of the subclass too: of
the same decorator, the one of the nearest class applies. The errors of a class's own properties come first, and on each
property the rules of the ancestors run before those of the subclass, from the root of the hierarchy down.

The conditions of a property, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()` and `@ValidateIf()`, come from the
nearest class that has a rule on it. So a subclass that decorates an inherited property decides whether it is optional,
and repeats the condition to keep it:

```typescript
import { IsNotEmpty, IsOptional, IsString } from '@kken94/class-validator';

export class Draft {
  @IsOptional()
  @IsString()
  title?: string;
}

export class Article extends Draft {
  @IsNotEmpty()
  override title = ''; // required now, and still a string
}
```

Only the rules that apply count: a rule of the subclass whose groups the validation does not select leaves the inherited
conditions in place. [`@AllowIf()`](#conditional-validation) is always inherited, since it restricts who may send a
property: only another `@AllowIf()` on the property replaces it.

The ancestors are those on the prototype chain of the class, as `extends` and `util.inherits` set it.

## Mapped types

`PartialType`, `PickType`, `OmitType` and `IntersectionType`, from `@kken94/class-validator/mapped-types`, make a class
from others, with their rules, as the helpers of `@nestjs/mapped-types` do:

```typescript
import { IsEmail, IsString, MinLength } from '@kken94/class-validator';
import { OmitType, PartialType } from '@kken94/class-validator/mapped-types';

export class CreateUserDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(12)
  password!: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}
export class PublicUserDto extends OmitType(CreateUserDto, ['password']) {}
```

The new class has the rules, the `@JSONSchema()` annotations and the class-transformer decorators of the properties it
takes, their declared types when reflect-metadata is loaded, and the initial values of the fields of a new instance of
each class that can be built without arguments; an `accessor` field becomes a data property without its initial value.
`PartialType` makes every property optional with `@IsOptional()`, or with `@IsUndefinable()` given
`{ skipNullProperties: false }`, as in `PartialType(CreateUserDto, { skipNullProperties: false })`, so that `null` is
still validated. `IntersectionType` gives a property declared by several classes all their rules; it refuses classes
that disagree on whether such a property, or its items, may be missing. A subclass adds rules of its own, with either
implementation of decorators. A rule that it adds to a property takes the inherited conditions away, as in
[Inheritance](#inheritance): a subclass of a `PartialType` repeats `@IsOptional()` on the properties that it decorates,
unless they are required.

class-transformer treats the new class as the one it comes from. A property has every `@Exclude()` and `@Transform()` of
the class and of its ancestors, the `@Type()` of the nearest class that has one, and, for each direction, the
`@Expose()` of the nearest class that has one there: one name to read and another to write stay two. With
`IntersectionType`, each kind of decorator of a property comes from the last class that has one.

The `@Expose()` and `@Exclude()` of a class say how class-transformer treats its properties by default. The new class
gets those of the class or, when it has neither, of its nearest ancestor with either; with both, the `strategy` option
of the transformation decides. Two cases, which one class cannot say, throw a `TypeError` that names the classes:

- The classes of an `IntersectionType` treat their properties differently by default, or in different transformations,
  by the `toClassOnly`, `toPlainOnly`, `groups`, `since` or `until` of those decorators.
- All of those of a class are for some transformations only, and an ancestor has others for the rest.

`@Discriminator()` is not copied: the new class is none of the subtypes that it names.

The new class does not extend the classes it comes from: it has their data properties, not their methods or getters, and
`instanceof` does not match them; `PickType` refuses a getter or a method. Object rules (`@ValidateObject()`) are kept
by `IntersectionType` only. An initial value fills a property the client left out, which an update DTO built with
`PartialType` may not want. The classes are named `PartialUser`, `PickUser`, `OmitUser`, `IntersectionUserAudit`: as
names can repeat, `validationMetadatasToSchemas` then needs the `classes` option, and a schema that reaches two classes
of one name, such as `PickType(User, ['name'])` and `PickType(User, ['email'])`, needs a class of its own for each:
`class UserName extends PickType(User, ['name']) {}`.

The helpers of `@nestjs/mapped-types` load the packages named `class-validator` and `class-transformer`, so they copy
none of the rules of these packages: use these helpers instead. They read the decorators of
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) through the data it shares with other
libraries, so the two packages must come from releases of the same major version.

## Conditional validation

`@ValidateIf()` takes a function of the object, the value and the arguments of the rule. When the function returns
`false`, the other rules of the property are skipped. The function receives an `object` and an `unknown` value: declare
the class of the object, as below, to read its properties.

```typescript
import { IsNotEmpty, ValidateIf } from '@kken94/class-validator';

export class Post {
  otherProperty!: string;

  @ValidateIf((post: Post) => post.otherProperty === 'value')
  @IsNotEmpty()
  example!: string;
}
```

The `validateIf` option does the same for one rule only:

```typescript
import { Max, Min } from '@kken94/class-validator';

export class Range {
  mode!: 'min' | 'max';

  @Min(5, { validateIf: (range: Range) => range.mode === 'min' })
  @Max(3, { validateIf: (range: Range) => range.mode === 'max' })
  value!: number;
}
```

The third argument holds what the validators receive too: `root`, the object given to the validation, `property`, `key`
and the [`context`](#a-context-for-the-rules) of the validation. So a line can look at the order that holds it:

```typescript
import { IsNumber, ValidateIf, ValidateNested } from '@kken94/class-validator';

export class Line {
  @ValidateIf((_line, _value, { root }) => (root as Order).kind === 'physical')
  @IsNumber()
  weight?: number;
}

export class Order {
  kind!: 'physical' | 'digital';

  @ValidateNested({ each: true })
  lines!: Line[];
}
```

`root` is what the validation started from, not the parent: where a list of orders is validated, it is the object that
holds the list. A search by identity finds the parent there:

```typescript
import { IsNumber, ValidateIf, ValidateNested } from '@kken94/class-validator';

export class Line {
  @ValidateIf((line: Line, _value, { root }) => orderOf(line, root as Basket)?.kind === 'physical')
  @IsNumber()
  weight?: number;
}

export class Order {
  kind!: 'physical' | 'digital';

  @ValidateNested({ each: true })
  lines!: Line[];
}

export class Basket {
  @ValidateNested({ each: true })
  orders!: Order[];
}

const orderOf = (line: Line, basket: Basket) => basket.orders.find(order => order.lines.includes(line));
```

A condition with `each` is asked for each item, which is then its value, while the `validateIf` option of a rule with
`each` is asked once, about the collection. A condition answers at once: one that returns a promise makes the validation
throw a `TypeError`, since any promise would count as `true`.

`@IsOptional()` skips every rule of the property when its value is `null` or `undefined`. `@IsNullable()` skips them for
`null` only, so the property must still be there, and `@IsUndefinable()` for `undefined` only, so a missing property
passes and `null` is checked:

```typescript
import { IsNullable, IsString, IsUndefinable } from '@kken94/class-validator';

export class Contact {
  @IsNullable()
  @IsString()
  phone!: string | null; // a string or null, never missing

  @IsUndefinable()
  @IsString()
  email?: string; // a string or missing, never null
}
```

An HTML form sends `''` for a field left empty, which none of the three skips. `@ValidateIf()` does:

```typescript
import { IsUrl, ValidateIf } from '@kken94/class-validator';

export class Profile {
  @ValidateIf((_profile, value) => value !== '')
  @IsUrl()
  website!: string; // a URL or an empty string
}
```

The condition skips every rule of the property. Where the others must hold for the empty string too, one rule can accept
it: `@AnyOf([Equals(''), IsUrl()], { message: '$property must be a URL or empty' })`. See
[One of several rules](#one-of-several-rules).

`@AllowIf()` says when a property may be there at all. When its condition returns `false`, the rules of the property are
skipped, and with the [`whitelist`](#whitelisting) option the property is removed, or reported with
`forbidNonWhitelisted`, as one that the class does not know. With `@ValidateIf()` it stays in the object, unchecked.

```typescript
import { AllowIf, IsArray, IsIn, IsString, validate } from '@kken94/class-validator';

export class Account {
  @IsIn(['user', 'admin'])
  role!: string;

  @AllowIf((account: Account) => account.role === 'admin')
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

const account = Object.assign(new Account(), { role: 'user', permissions: ['delete'] });

await validate(account, { whitelist: true }); // [], and account no longer has permissions
```

The condition reads an object that the client sent, so what it reads needs a rule too, such as `@IsIn()` above. When it
returns `true`, the rules of the property run as those of any other, which makes the property required unless it has
`@IsOptional()` too. Several `@AllowIf()` on one property must all allow it. The conditions are asked before anything is
removed, whatever the order of the properties, and must have no effects. The decorator takes the `groups` and `always`
options.

All these decorators, and `@ValidateNested()`, `@ValidatePromise()` and `@Allow()`, apply whatever the groups of the
validation, unless they have groups of their own: see [Validation groups](#validation-groups).

## Object rules

A rule that needs several properties at once, such as two dates in order, or one lookup for several of them, decorates
the class with `@ValidateObject()`. It runs after the rules of the properties, once those it reads passed: all of them,
or those listed in `properties`. Its failure is reported on the object, as an error whose `property` is `''`, or on the
property that `property` names.

```typescript
import { IsDate, IsString, ValidateObject } from '@kken94/class-validator';

@ValidateObject(
  { validate: (booking: Booking) => booking.start < booking.end },
  { name: 'startBeforeEnd', message: 'end must come after start', properties: ['start', 'end'], property: 'end' },
)
export class Booking {
  @IsDate() start!: Date;
  @IsDate() end!: Date;
  @IsString() note!: string;
}
```

Without `name`, the key of the failure is `validateObject`, and the default message
`$target does not satisfy validateObject`. A validator that returns a promise needs `async: true`, as a constraint class
does: `validate` waits for the rules of the properties and of the nested objects, async ones included, before it runs
it, and `validateSync` skips it. A constraint class decorated with `@ValidatorConstraint()` can take the place of the
object, and receives its services from the container, as in [Using a service container](#using-a-service-container): one
query can then check several properties. The rules of a class apply to its subclasses, and a rule of a subclass replaces
an inherited one of the same name; `groups` and `always` select them as they select the rules of properties. JSON Schema
cannot express these rules: the generated schemas leave them out.

With the [`properties` option](#validate-validatesync-and-validateorreject) of the validation, a rule that lists its
`properties` runs when all of them are validated. One that lists none reads the whole object: it does not run with a
list of names, which leaves the rest of the object unchecked, and runs with a function.

## Whitelisting

Validation can also remove the properties that have no decorators, so that only what the class declares is kept:

```typescript
import { IsInt, IsString, Min, validate } from '@kken94/class-validator';

export class Post {
  @IsString()
  title!: string;

  @IsInt()
  @Min(0)
  views!: number;
}

const post = Object.assign(new Post(), { title: 'Hello world', views: 420, nonWhitelistedProperty: 69 });

await validate(post, { whitelist: true }); // [], and post no longer has nonWhitelistedProperty
```

With `forbidNonWhitelisted: true` as well, such properties are kept and reported instead, with the constraint
`whitelistValidation` and the message `property nonWhitelistedProperty should not exist`; a name that is not an
identifier is quoted, as in `property "first name" should not exist`. A property that is `undefined` is not reported: no
client sent it, and a class with [class fields](#class-fields) holds one for each field without a value. After
[`maxErrors`](#options) failed values it reports no more of them.

`@Allow()` marks a property as known without checking it. With `groups`, the properties whose decorators all belong to
other groups are removed or reported too; `@Allow()`, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()`,
`@ValidateIf()`, `@AllowIf()`, `@ValidateNested()` and `@ValidatePromise()` without groups of their own belong to every
group, so they keep their property. So are all the properties of an object whose class has no rules removed or reported,
such as a plain object under `@ValidateNested()`, when `forbidUnknownValues: false` lets it pass.

[`@AllowIf()`](#conditional-validation) removes or reports a property that the class knows, when its condition says that
the object may not have it.

`@ValidateNested({ whitelist: false })` lets one object keep what its class does not know, while the rest of the body is
strict:

```typescript
import { IsString, ValidateNested, validate } from '@kken94/class-validator';

export class Event {
  @IsString()
  type!: string;
}

export class Webhook {
  @ValidateNested({ whitelist: false })
  event!: Event;
}

const event = Object.assign(new Event(), { type: 'paid', amount: 12 });

await validate(Object.assign(new Webhook(), { event }), { whitelist: true }); // [], and event still has amount
```

The properties that the class knows are validated as always, and `@AllowIf()` removes none of them. The option is about
that object, or about each item with `each`: an object nested deeper is strict again, unless its own `@ValidateNested()`
says otherwise.

## Passing context to decorators

The `context` option attaches data to the error of a rule, for example an error code for your API:

```typescript
import { MinLength, validate } from '@kken94/class-validator';

export class Account {
  @MinLength(32, {
    message: 'EIC code must be at least 32 characters',
    context: { errorCode: 1003, developerNote: 'The validated string must contain 32 or more characters.' },
  })
  eicCode!: string;
}

const [error] = await validate(Object.assign(new Account(), { eicCode: 'too short' }));
// error.contexts is { minLength: { errorCode: 1003, developerNote: 'The validated string must contain 32 or more characters.' } }
```

Only the rules that fail add their context. It can be any value but `undefined`, which means no context, and `contexts`
holds it as it is. When two rules with one key fail, such as two `@Validate()` of one constraint class, their contexts
merge if both are plain objects, the later rule winning, and otherwise the later one replaces the earlier.

## A context for the rules

The `context` option of the validation is another thing: what the application knows during a call, such as the user of
the request, a transaction or a language. Every validator, message and condition receives it as `args.context`:

```typescript
import {
  Validate,
  ValidatorConstraint,
  validate,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

interface RequestContext {
  tenant: string;
  exists(tenant: string, userId: string): Promise<boolean>;
}

@ValidatorConstraint({ name: 'isUserOfTenant', async: true })
export class IsUserOfTenant implements ValidatorConstraintInterface {
  async validate(id: unknown, { context }: ValidationArguments<object, RequestContext>): Promise<boolean> {
    return typeof id === 'string' && (await context.exists(context.tenant, id));
  }
}

export class Task {
  @Validate(IsUserOfTenant)
  assignee!: string;
}

export async function validateTask(task: Task, context: RequestContext) {
  return validate(task, { context });
}
```

|                     | `context` of a decorator                   | `context` of the validation                                       |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Given               | when the class is written                  | at each call                                                      |
| Read by             | whoever receives the errors, as `contexts` | the rules, their messages and their conditions, as `args.context` |
| Found in the errors | yes, of the rules that fail                | never                                                             |

The value is passed on as it is: the validation neither copies nor reads it. It is `undefined` when the option is not
given. The second type parameter of `ValidationArguments`, and of `MessageArguments` for the `messages` option, states
its type, as a cast does.

The arguments of the decorators are fixed when the class is written. For a limit that changes, write a rule that reads
it from the context:

```typescript
import { min, ValidateBy, type ValidationArguments, type ValidationOptions } from '@kken94/class-validator';

interface PayContext {
  minimumWage: number;
}

export const IsLegalWage = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'isLegalWage',
      validator: {
        validate: (value, args) => min(value, (args.context as PayContext).minimumWage),
        defaultMessage: ({ context }: ValidationArguments<object, PayContext>) =>
          `$property must not be less than ${context.minimumWage}`,
      },
    },
    options,
  );
```

A rule does not see the options of the validation. One that validates something itself, such as the items of a
collection of your own, which is no array, Set or Map, takes them from the context too:

```typescript
import {
  ValidateBy,
  validate,
  type ValidationArguments,
  type ValidationOptions,
  type ValidatorOptions,
} from '@kken94/class-validator';

export const ValidateItems = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'validateItems',
      async: true,
      validator: {
        validate: async (items, { context }: ValidationArguments<object, ValidatorOptions>) => {
          const errors = await Promise.all([...(items as Iterable<object>)].map(item => validate(item, context)));
          return errors.flat().length === 0;
        },
        defaultMessage: () => '$property has wrong items',
      },
    },
    options,
  );

export const validateWith = (object: object, options: ValidatorOptions) =>
  validate(object, { ...options, context: options });
```

One arguments object serves the check and the message of a failure. A `WeakMap` with it as the key hands what the check
found to the message:

```typescript
import {
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

const reserved = ['admin', 'root'];
const found = new WeakMap<ValidationArguments, string>();

@ValidatorConstraint({ name: 'hasNoReservedWord' })
export class HasNoReservedWord implements ValidatorConstraintInterface {
  validate(text: unknown, args: ValidationArguments): boolean {
    const word = reserved.find(name => typeof text === 'string' && text.includes(name));
    if (word !== undefined) found.set(args, word);
    return word === undefined;
  }

  defaultMessage(args: ValidationArguments): string {
    return `$property contains the reserved word ${found.get(args)}`;
  }
}
```

## Skipping missing properties

To validate a partial object, such as the body of a `PATCH` request, the `skipMissingProperties: true` option skips the
rules of the properties that are `null` or `undefined`. `@IsDefined()` still applies, so it marks the properties that
are always required. `skipUndefinedProperties` and `skipNullProperties` skip only one of the two. The three are about
properties: a `null` item of a list still fails.

For one property, `@IsOptional()` does the same whatever the options and the groups; `@IsUndefinable()` and
`@IsNullable()` do it for `undefined` or for `null` only.

## Validation groups

A rule can belong to groups, and a validation can select them:

```typescript
import { Length, Min, validate } from '@kken94/class-validator';

export class User {
  @Min(12, { groups: ['registration'] })
  age!: number;

  @Length(2, 20, { groups: ['registration', 'admin'] })
  name!: string;
}

const user = Object.assign(new User(), { age: 10, name: 'Alex' });

await validate(user, { groups: ['registration'] }); // fails: age is under 12
await validate(user, { groups: ['admin'] }); // passes: the rule of age belongs to another group
await validate(user, { groups: ['registration', 'admin'] }); // fails
await validate(user); // fails: without groups, every rule applies
await validate(user, { strictGroups: true }); // passes: without groups, the rules with groups are ignored
```

A rule with `always: true` applies whatever the groups. The `always` option of the validation applies the rules without
groups when groups are given, as if they had `always: true`: a rule with groups still applies only to its groups, unless
it has `always: true` of its own, and a rule with `always: false` stays out.

The rules that shape the validation rather than check a value, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()`,
`@ValidateIf()`, `@AllowIf()`, `@ValidateNested()`, `@ValidatePromise()` and `@Allow()`, apply whatever the groups when
they have none of their own: an optional property stays optional in every group, and nested values are validated with
the groups of the validation. Give them groups to limit them.

In a validation with groups, a `@ValidateNested()` without groups validates the object that is there, but does not
require one. To require it, give the decorator one of those groups, or `always: true`.

## Custom validation classes

A constraint class holds a check that the built-in decorators lack. Decorate it with `@ValidatorConstraint`, and use it
with `@Validate`:

```typescript
import {
  Validate,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

@ValidatorConstraint({ name: 'customText' })
export class CustomTextLength implements ValidatorConstraintInterface {
  validate(text: unknown, args: ValidationArguments): boolean {
    const [min, max] = args.constraints as [number, number];
    return typeof text === 'string' && text.length > min && text.length < max;
  }

  defaultMessage(): string {
    return 'Text ($value) is too short or too long!';
  }
}

export class Post {
  @Validate(CustomTextLength, [3, 20], { message: 'Title is too short or long!' })
  title!: string;

  @Validate(CustomTextLength, [3, 20])
  text!: string;
}
```

The second argument of `@Validate` gives the constraints, which the class reads as `args.constraints` and the messages
as `$constraint1` and so on. `args.object` is the object that holds the property, whose name is `args.property`, and
`args.root` the object the validation started from, which the rules of nested objects may need. With `each`, the value
is the item, and `args.key` its position or its key. `args.context` is the [context](#a-context-for-the-rules) of the
validation. The `name` of `@ValidatorConstraint` is the key of the error, and the class name when it is not given.

`@ValidatorConstraint` checks that the class implements `ValidatorConstraintInterface`, and throws a `TypeError` when it
decorates anything but a class. `@Validate` throws a `TypeError` when the class has no `@ValidatorConstraint`, or is
`undefined`, as a [cycle of imports](#cycles-of-imports) can make it.

A check that returns a promise needs `async: true`:

```typescript
import { ValidatorConstraint, type ValidatorConstraintInterface } from '@kken94/class-validator';

@ValidatorConstraint({ name: 'isUserNameFree', async: true })
export class UserNameFree implements ValidatorConstraintInterface {
  async validate(userName: unknown): Promise<boolean> {
    // userExists is a query of the application, such as a lookup in its database.
    return typeof userName === 'string' && !(await userExists(userName));
  }

  defaultMessage(): string {
    return 'User $value already exists. Choose another name.';
  }
}
```

`validate` waits for it, and `validateSync` skips it.

### Cycles of imports

When two modules import each other, the decorators of the first one that runs cannot read the classes and the enums of
the other: they are `undefined`, or throw a `ReferenceError`, as a class of an ES module does. Give `@Validate`,
`@ValidateObject`, `@IsEnum` and `@IsInstance`, and the `validator` of `ValidateBy` and `registerDecorator`, an arrow
function that returns the class or the enum. It is called when the rule is first used, by a validation or by a
[schema](#json-schema-and-openapi):

```typescript
import { IsEnum, IsInstance, IsString, Validate } from '@kken94/class-validator';

export class Member {
  @Validate(() => UserNameFree)
  userName!: string;

  @IsInstance(() => Team)
  team!: unknown;

  @IsEnum(() => Role)
  role!: string;
}

// In a module that imports the one of Member.
export class Team {
  @IsString()
  name!: string;
}
export const Role = { Admin: 'admin', User: 'user' } as const;
```

Write it as an arrow function: one declared with `function` is taken for the class itself. For `undefined`, or anything
else that is not a class or an enum, the decorators throw a `TypeError`, and so does the validation when the function
returns it.

## Custom decorators

`ValidateBy` builds a decorator from a check, and works with both implementations of decorators. Type your decorator as
`MemberDecorator`, the type of the built-in ones:

```typescript
import {
  ValidateBy,
  type MemberDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from '@kken94/class-validator';

export function IsLongerThan(property: string, validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name: 'isLongerThan',
      constraints: [property],
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          const related: unknown = (args.object as Record<string, unknown>)[property];
          return typeof value === 'string' && typeof related === 'string' && value.length > related.length;
        },
        defaultMessage: () => `$property must be longer than $property{${property}}`,
      },
    },
    validationOptions,
  );
}

export class Post {
  title!: string;

  @IsLongerThan('title', { message: 'Text must be longer than the title' })
  text!: string;
}
```

The decorator needs nothing for `each`: the validator then receives each item, and `$property` shows it, as in
`tags[1]`. A validator that returns a promise needs `async: true` next to its `name`.

So a check that this package does not have, such as one for a Unix time, a cron expression or a CUID, takes one
function, yours or that of another library:

```typescript
import { ValidateBy, type MemberDecorator, type ValidationOptions } from '@kken94/class-validator';

/** Whether a value is a whole number of seconds since 1970 that a Date can hold. */
export function isUnixTime(value: unknown): boolean {
  return Number.isInteger(value) && !Number.isNaN(new Date(Number(value) * 1000).getTime());
}

export function IsUnixTime(validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    { name: 'isUnixTime', validator: { validate: isUnixTime, defaultMessage: () => '$property must be a Unix time' } },
    validationOptions,
  );
}

export class Session {
  @IsUnixTime()
  expires!: number;
}
```

The `validator` can also be a constraint class, such as `UserNameFree` above, which is how a decorator gets services
from a [container](#using-a-service-container):

```typescript
import { ValidateBy, type MemberDecorator, type ValidationOptions } from '@kken94/class-validator';

export function IsUserNameFree(validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy({ name: 'isUserNameFree', validator: UserNameFree }, validationOptions);
}
```

The error key of a constraint class is the `name` of its `@ValidatorConstraint`.

### registerDecorator

`registerDecorator` adds a rule to a property of a class that you cannot decorate:

```typescript
import { registerDecorator } from '@kken94/class-validator';
import { Invoice } from 'some-library';

registerDecorator({
  name: 'isPositiveTotal',
  target: Invoice,
  propertyName: 'total',
  validator: { validate: (value: unknown) => typeof value === 'number' && value > 0 },
});
```

With `experimentalDecorators`, a decorator can also call it with the class of the decorated object, as decorators did in
class-validator 0.x:

```typescript
import { registerDecorator, type ValidationOptions } from '@kken94/class-validator';

export function IsLongerThan(property: string, validationOptions: ValidationOptions = {}) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isLongerThan',
      target: object.constructor,
      propertyName,
      constraints: [property],
      options: validationOptions,
      validator: {
        validate(value: unknown, args): boolean {
          const related: unknown = (args.object as Record<string, unknown>)[property];
          return typeof value === 'string' && typeof related === 'string' && value.length > related.length;
        },
      },
    });
  };
}
```

Standard decorators receive no prototype, so TypeScript rejects such a decorator there (error TS1240): build it on
`ValidateBy` instead.

The rules of `registerDecorator` run after the rules of the decorators of their property, in the order of the calls, so
such a decorator runs after the built-in decorators of its property wherever it is written. A decorator built on
`ValidateBy` runs where it is written; see [Order of the rules](#order-of-the-rules).

## Using a service container

Constraint classes are created once, with `new` and no arguments. A container can create them instead, to inject their
dependencies:

```typescript
import { useContainer } from '@kken94/class-validator';
import { Container } from 'typedi';

useContainer(Container, { fallbackOnErrors: true });
```

The container is any object with a `get(cls)` method. It is asked only for the constraint classes of your `@Validate`,
`ValidateBy` and `registerDecorator` rules, never for the built-in validators. When `get` returns `undefined` or `null`,
class-validator creates the instance itself. When `get` throws, the error reaches the caller of `validate`, unless
`fallbackOnErrors` is `true`: then class-validator creates the instance itself.

Containers often throw for classes they do not manage: TypeDI for classes without `@Service()`, NestJS for classes that
are not providers. Register the constraint classes that need injection with the container, and pass
`fallbackOnErrors: true` for the others. With NestJS:

```typescript
import { useContainer } from '@kken94/class-validator';

useContainer(app.select(AppModule), { fallbackOnErrors: true });
```

`useContainer(undefined)` goes back to the default.

## Validation functions

Every check of one value is also exported as a function, which takes the value first and the arguments of the decorator
after it:

```typescript
import { isEmail, isHexColor, isInstance, isInt, isUUID, maxLength, notMatches } from '@kken94/class-validator';

isEmail('user@example.com'); // true
isInt(3.5); // false
isUUID('a4e1e1a2-3a35-4c0b-9b4f-1d1f0d2b2c6a', 4); // true
maxLength('hello', 3); // false
isHexColor('6633FF', { require_hashtag: true }); // false
notMatches('ada', /^admin/); // true

export const yearOf = (value: unknown): number | undefined =>
  isInstance(value, Date) ? value.getFullYear() : undefined;
```

The functions return `false` for values of other types, such as `isEmail(42)`. `isInstance` tells TypeScript the class
of the value, as above, and `isString`, `isBoolean`, `isDate`, `isNumber`, `isInt`, `isBigInt`, `isArray` and `isObject`
its type. `isInstance` and `isEnum` take the class and the enum, not a function that returns them, and `isInstance`
throws a `TypeError` without a class. The names are those of the decorators in camel case, except `isURL`, the function
of `@IsUrl`.

## Phone numbers

`@IsPhoneNumber` lives in its own entry point, because it needs libphonenumber-js, which is not installed with this
package:

```bash
npm install libphonenumber-js
```

```typescript
import { IsPhoneNumber, isPhoneNumber } from '@kken94/class-validator/phone';

export class Contact {
  @IsPhoneNumber('CH')
  phone!: string;

  @IsPhoneNumber(['US', 'PR'])
  office!: string;
}

isPhoneNumber('+41 44 668 18 00'); // true: the number has its country code
isPhoneNumber('044 668 18 00', 'CH'); // true: the region gives the country
isPhoneNumber('044 668 18 00'); // false: without a region, the number needs its country code
isPhoneNumber('+41 44 668 18 00', 'DE'); // false: the number belongs to another region
isPhoneNumber('+1 787 234 5678', 'US'); // false: the number is one of Puerto Rico
isPhoneNumber('(787) 234-5678', ['US', 'PR']); // true: the number is valid in one of the regions
```

The region is the two-letter code of one country. The numbers of many countries start with +1, such as those of the
United States (`US`), Canada (`CA`) and Puerto Rico (`PR`), and `'US'` refuses those of the others. With a list of
regions, a number with its country code passes when its country is one of them, and a number without it when it is valid
in any of them. An empty list throws a `TypeError` when the class is defined. The check uses the full metadata of
libphonenumber-js, and its error key is `isPhoneNumber`.

## JSON Schema and OpenAPI

`@kken94/class-validator/json-schema` turns the rules of your classes into JSON Schema 2020-12, the dialect of OpenAPI
3.1. It derives from [class-validator-jsonschema](https://github.com/epiphone/class-validator-jsonschema) 5.2.0 by
Aleksi Pekkala, under the MIT License: see [LICENSE](LICENSE). It has no dependencies of its own.

`validationMetadatasToSchemas` returns a schema for each class, ready for the `components.schemas` of an OpenAPI
document:

```typescript
import { Type, defaultMetadataStorage } from '@kken94/class-transformer';
import {
  ArrayMaxSize,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from '@kken94/class-validator';
import { JSONSchema, validationMetadatasToSchemas } from '@kken94/class-validator/json-schema';

export class Tag {
  @IsString()
  @MaxLength(20)
  name!: string;
}

@JSONSchema({ description: 'A blog post' })
export class Post {
  @IsString()
  @MinLength(10)
  @MaxLength(100)
  title!: string;

  @IsOptional()
  @IsString()
  @JSONSchema({ description: 'Shown in lists', examples: ['A short summary'] })
  summary?: string;

  @IsIn(['draft', 'published'])
  status!: 'draft' | 'published';

  @IsInt()
  @Min(0)
  views!: number;

  @ValidateNested({ each: true })
  @ArrayMaxSize(10)
  @Type(() => Tag)
  tags!: Tag[];

  @IsEmail()
  authorEmail!: string;
}

const schemas = validationMetadatasToSchemas({
  classes: [Post],
  classTransformerMetadataStorage: defaultMetadataStorage,
  refPointerPrefix: '#/components/schemas/',
});

export const document = {
  openapi: '3.1.0',
  info: { title: 'Blog', version: '1.0.0' },
  paths: {},
  components: { schemas },
};
```

`schemas` holds `Post` and the `Tag` it refers to:

```json
{
  "Post": {
    "type": "object",
    "properties": {
      "title": { "type": "string", "minLength": 10, "maxLength": 100 },
      "summary": { "type": ["string", "null"], "description": "Shown in lists", "examples": ["A short summary"] },
      "status": { "type": "string", "enum": ["draft", "published"] },
      "views": { "type": "integer", "minimum": 0 },
      "tags": { "type": "array", "items": { "$ref": "#/components/schemas/Tag" }, "maxItems": 10 },
      "authorEmail": { "type": "string", "format": "email" }
    },
    "required": ["title", "status", "views", "tags", "authorEmail"],
    "description": "A blog post"
  },
  "Tag": {
    "type": "object",
    "properties": { "name": { "type": "string", "maxLength": 20 } },
    "required": ["name"]
  }
}
```

A property is required when one of its rules fails for `undefined`, as validation does: `@ValidateNested()` and the
rules with `each` are among them, and `@AnyOf()` when all its alternatives refuse a missing value. A custom rule counts
as one that fails, since the generator cannot run its check. `@IsOptional()` and the `skipMissingProperties` option make
the property optional and allow `null`; `@IsUndefinable()` makes it optional, and `@IsNullable()` allows `null` and
keeps it required. With `each`, the conditions are about the items: `@IsOptional({ each: true })` allows `null` in the
list.

A property with a default in the class is not required in the input, since `plainToInstance` keeps the default of a key
that the body lacks, and its schema states the default:

```typescript
import { IsEmail, IsInt, IsString, Min } from '@kken94/class-validator';
import { targetConstructorToSchema } from '@kken94/class-validator/json-schema';

export class Search {
  @IsInt()
  @Min(1)
  page = 1;

  @IsString()
  note = '';

  @IsEmail()
  email = '';
}

const { properties, required } = targetConstructorToSchema(Search);
console.log(properties?.page); // { type: 'integer', minimum: 1, default: 1 }
console.log(required); // ['email']
```

The default counts when it passes the rules of its property. The empty `email` fails them, as a body without an email
does: it stays required, and would with `@IsOptional()` too, since the property then has the empty string. To read the
defaults, the generation makes one instance of the class, with `new` and no arguments; a constructor that throws gives
none. It states only strings, finite numbers, booleans and empty arrays, and none for a property with a rule that it
cannot try: a custom one, `@EqualsProperty()`, `@ValidateIf()`, `@AllowIf()` or a `validateIf` option. A `default` in
`@JSONSchema()` replaces that of the class, and makes the property optional in the input too. An optional property also
states its default, and the schemas of the output state none of the class.

A `Date` property, and `@IsDate()`, `@MinDate()` and `@MaxDate()`, are described as a string in the `date-time` format:
the RFC 3339 date-time with an offset that `@Type(() => Date)` of class-transformer turns into a `Date`. The rules of
date strings, `@IsDateString()` and `@IsISO8601()`, accept a date or a date-time.

JSON has no `bigint`: `@IsBigInt()` is described as a string of decimal digits, with or without a sign, which
`@Type(() => BigInt)` of class-transformer turns into a `bigint`.

`@AnyOf()` is described by an `anyOf` with the schema of each alternative, `@IsTuple()` by the `prefixItems` of its
positions, and `@ValidateEach()` by the schema that its list gives to the items. For the examples of
[lists of lists](#lists-of-lists), [tuples](#tuples) and [unions](#one-of-several-rules):

```json
{
  "matrix": { "type": "array", "items": { "type": "array", "items": { "type": "number" } } },
  "start": {
    "type": "array",
    "prefixItems": [
      { "type": ["number", "string"], "minimum": -90, "maximum": 90 },
      { "type": ["number", "string"], "minimum": -180, "maximum": 180 },
      { "type": ["number", "null"] }
    ],
    "items": false,
    "minItems": 2
  },
  "words": { "anyOf": [{ "type": "string" }, { "type": "array", "items": { "type": "string" } }] }
}
```

`targetConstructorToSchema(Post, options)` returns the schema of one class, as a document of its own: it declares its
dialect with `"$schema": "https://json-schema.org/draft/2020-12/schema"`, which a `@JSONSchema` on the class can
replace. With the default `refPointerPrefix`, `'#/$defs/'`, it holds the classes it refers to in its `$defs`, so it
stands alone. The schemas of `validationMetadatasToSchemas` are parts of a document, such as an OpenAPI one, and declare
no dialect.

`@JSONSchema` adds to the schema of a class or a property. It takes an object, merged into the schema, or a function
that receives the schema and the options and returns the new one. On a class, it applies to that class only, not to its
subclasses.

A rule with `each: 'record'` describes an object whose `additionalProperties` are its values. With
`experimentalDecorators`, `emitDecoratorMetadata` and a `Reflect.getMetadata` polyfill such as reflect-metadata loaded
by your application, the declared types of the properties are read too.

With standard decorators, the rules of a class reach the store when the class is first validated or described. Pass your
classes in the `classes` option: without it, `validationMetadatasToSchemas` describes only the classes the store already
knows.

### Schemas with class-transformer

With the `defaultMetadataStorage` of class-transformer, as above, the schemas describe the plain objects that it reads
or writes. The `direction` option says which: `'input'`, the default, is what `plainToInstance` reads, such as the body
of a request, and `'output'` what `instanceToPlain` writes, such as a response.

- The class of a nested property is that of its `@Type()`. Without the storage, the items of `tags` above would be
  described as objects, and nothing more, and so is a property whose `@Type()` reads the value to choose the class.
- A property has the name or the path that `@Expose()` gives it in that direction, and is left out where `@Exclude()`
  leaves it out. The objects that a path goes through are required when a property under them is.
- One value of the input may fill two properties: it is described by both, in an `allOf`. In the output, the last of two
  properties with one name is the one written. The other cases throw the `TypeError` of class-transformer: two paths
  that meet in the output, and a naming policy that gives two properties one name.
- A property that a condition of `@Exclude({ if })` may leave out of the output is not required there.

The options of the transformation decide these things too. Pass those that you give to `plainToInstance` or to
`instanceToPlain`:

```typescript
import { Expose, defaultMetadataStorage, snakeCaseNaming } from '@kken94/class-transformer';
import { IsBoolean, IsString } from '@kken94/class-validator';
import { targetConstructorToSchema } from '@kken94/class-validator/json-schema';

export class CreateUser {
  @IsString()
  firstName!: string;

  @Expose({ groups: ['admin'] })
  @IsBoolean()
  isActive!: boolean;
}

export const schema = targetConstructorToSchema(CreateUser, {
  classTransformerMetadataStorage: defaultMetadataStorage,
  classTransformerOptions: { namingPolicy: snakeCaseNaming, groups: ['admin'] },
});
// the properties first_name and is_active, and without the group only first_name
```

With `exposeNullFields: false`, class-transformer writes no `null`, and takes one that it reads for a missing value: the
output has no `null`, and a property that may be `null` is not required there. The `namingPolicy` and `exposeNullFields`
work without the storage too.

A class with `@Discriminator()` has a schema of its own, which the others refer to, with one alternative for each of its
subtypes:

```json
{
  "Shape": {
    "oneOf": [
      { "$ref": "#/components/schemas/Circle", "properties": { "kind": { "const": "circle" } }, "required": ["kind"] },
      { "$ref": "#/components/schemas/Square", "properties": { "kind": { "const": "square" } }, "required": ["kind"] }
    ],
    "discriminator": {
      "propertyName": "kind",
      "mapping": { "circle": "#/components/schemas/Circle", "square": "#/components/schemas/Square" }
    }
  }
}
```

The schema of `Circle` has the property `kind` too, which only the output requires, since `instanceToPlain` always
writes it. A `fallback` is one more alternative, for the other names and for none; the `discriminator` keyword, which
would refuse them, is then left out. The discriminator of a `@Type()` gives the same `oneOf`, in the property itself.

### Schema options

| Option                             | Default      | Description                                                                                                                         |
| ---------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `classes`                          | none         | The classes to describe, with the classes they refer to. Without it, every named class the store knows.                             |
| `refPointerPrefix`                 | `'#/$defs/'` | The `$ref` of a schema: a prefix of its name, or a function of its name.                                                            |
| `classTransformerMetadataStorage`  | none         | The `defaultMetadataStorage` of `@kken94/class-transformer`; see [Schemas with class-transformer](#schemas-with-class-transformer). |
| `classTransformerOptions`          | none         | The options of the transformation that decide its plain objects, such as `groups`, `version` and `namingPolicy`.                    |
| `direction`                        | `'input'`    | `'output'` describes what `instanceToPlain` writes, for responses, and `'input'` what `plainToInstance` reads.                      |
| `additionalConverters`             | none         | Schemas for rules, by rule name; see [Converters](#converters).                                                                     |
| `groups`, `always`, `strictGroups` | none         | Select the rules as validation does.                                                                                                |
| `skipMissingProperties`            | `false`      | Makes every property optional, except those with `@IsDefined`.                                                                      |
| `inline`                           | `false`      | Writes the schemas of nested classes in place, instead of a `$ref`.                                                                 |
| `schemaNameField`                  | none         | A static property whose string names the schema of a class, instead of the class name.                                              |

Two classes with the same schema name throw a `TypeError`, and so does an anonymous class that needs a `$ref`. When a
rule of another class reaches the class, such as `@ValidateNested()`, the error thrown is an `Error` that names that
class and the property of the rule, with the `TypeError` as its `cause`.

### Converters

Each rule becomes part of the schema through a converter, chosen by the rule name: the `name` of a `ValidateBy`
decorator, or of a `@ValidatorConstraint`. `additionalConverters` adds converters, or replaces the built-in ones in
`defaultConverters`:

```typescript
import { IS_STRING } from '@kken94/class-validator';
import { targetConstructorToSchema } from '@kken94/class-validator/json-schema';

const schema = targetConstructorToSchema(Page, {
  additionalConverters: {
    isPagePath: { type: 'string', pattern: '^(/[a-z0-9-]+)+$' },
    [IS_STRING]: (metadata, options) => ({ type: 'string', description: `the ${metadata.propertyName}` }),
  },
});
```

A converter is a schema, or a function of the rule's metadata, the options and a context, which returns a schema or
`undefined` for none. The context gives `target`, the class described, and `schemaOf(cls)`, which returns a `$ref` to
another class and adds that class to the result. For a rule made of lists, such as that of `@AnyOf()`,
`listsOf(metadata)` gives the `schema` of each list, and whether it is `required`, which is whether the list refuses a
missing value. A custom rule without a converter describes the declared type of the property, when there is one other
than `Object`, which TypeScript also declares for unions, interfaces, `unknown` and `any`.

### Using the schemas with Ajv

Ajv reads JSON Schema 2020-12 with the `Ajv2020` class of `ajv/dist/2020`, and checks the formats once ajv-formats adds
them. The default class of Ajv reads draft-07: it refuses the schemas of `targetConstructorToSchema`, whose `$schema`
names 2020-12, with the error `no schema with key or ref "https://json-schema.org/draft/2020-12/schema"`. Schemas with a
class-transformer discriminator carry OpenAPI's `discriminator` keyword with a `mapping`, which the `discriminator`
option of Ajv rejects. Declare it as a plain keyword instead, with `ajv.addKeyword('discriminator')`: the `oneOf` beside
it does the validation. The strict mode of Ajv warns about a tuple whose last positions may be missing, and with
`strict: true` refuses it: set `strictTuples: false`.

### AsyncAPI

AsyncAPI 3 reads the payloads of its messages as JSON Schema draft-07, its default schema format. Put the schemas of
`validationMetadatasToSchemas` in `components.schemas`, generated with `refPointerPrefix: '#/components/schemas/'` as
for OpenAPI. Draft-07 ignores the keywords next to a `$ref`, such as the `description` that `@JSONSchema()` gives a
nested property, or the names that tell the subtypes of a discriminator apart: a `@JSONSchema()` function can move the
reference into an `allOf`, next to which they apply.

Draft-07 has no `prefixItems`, and reads the `items: false` next to it as a list that must be empty: no tuple passes. A
converter of yours can describe the items without their positions:

```typescript
import { IS_TUPLE } from '@kken94/class-validator';
import { validationMetadatasToSchemas } from '@kken94/class-validator/json-schema';

export const schemas = validationMetadatasToSchemas({
  refPointerPrefix: '#/components/schemas/',
  additionalConverters: {
    [IS_TUPLE]: (metadata, _options, { listsOf }) => {
      const positions = listsOf(metadata).map(({ schema }) => schema);
      return { type: 'array', items: { anyOf: positions }, maxItems: positions.length };
    },
  },
});
```

### Limits

The schemas describe validation as far as JSON Schema can, and differ from it in the cases below. Where your clients, or
a validator in front of your API, must accept what validation accepts, replace the schema of such a property with a
`@JSONSchema` function.

- The conditions of `@ValidateIf`, `@AllowIf` and the `validateIf` option cannot be written in a schema: those
  properties are not required, unless the condition is about their items, and their rules are described as if they
  always applied. The input is also described as if no `@Exclude({ if })` left anything out of it.
- A custom rule makes its property required, even when its check accepts `undefined`. `@IsOptional()`, or a
  `@JSONSchema` function on the class that edits `required`, lifts that.
- The `default` is the value that the instance has. Where a `@Transform()` makes it from another one, state the value
  for the body, as in `@JSONSchema({ default: 5 })`.
- Formats are annotations, which some validators check. They follow their standards, not validator.js:
  - `@IsDateString()` and `@IsISO8601()` accept more forms of ISO 8601 than the `date` and `date-time` formats, which
    follow RFC 3339. A local date-time without an offset, such as `2020-01-01T10:30` from an HTML `datetime-local`
    input, fails the formats, and so do week dates, ordinal dates and reduced precision such as `2020-01`.
  - By default `@IsUrl()` accepts URLs without a scheme, such as `example.com`, which the `uri` format rejects; the
    format accepts schemes such as `mailto:`, and hosts such as `localhost`, which `@IsUrl()` rejects. Likewise the
    `hostname` format accepts `localhost` and a trailing dot, which `@IsFQDN()` rejects.
  - `@IsEmail()`, `@IsFQDN()` and `@IsUrl()` accept non-ASCII characters, which the `email`, `hostname` and `uri`
    formats reject, and `@IsIP()` accepts IPv6 zone ids such as `fe80::1%eth0`. The options of `@IsEmail()` and
    `@IsFQDN()` that accept more than the format, such as `allow_display_name`, leave the format out.
  - The `date` and `date-time` formats check that the day exists in its month: `@IsRFC3339()` does not, nor do
    `@IsDateString()` and `@IsISO8601()` without `strict`.
- `@Min()`, `@Max()`, `@IsPositive()`, `@IsNegative()` and `@IsDivisibleBy()` are left out next to `@IsBigInt()`,
  whatever their converter: `minimum` says nothing about the string that carries a `bigint`. Elsewhere they describe a
  number, without the limit when it is a `bigint`, as in `@Max(10n)`.
- `@ArrayUnique()` compares the items by identity, or by what its identifier returns, and `uniqueItems` by value: an
  array of two equal objects passes validation and fails the schema.
- `@IsInstance(Child)` refers to the schema of `Child`, whose rules validation checks only with `@ValidateNested()`. For
  a class without rules, such as the `ObjectId` of a database driver, the schema accepts anything, since the JSON of its
  instances is not known. Say it on the property with a function, which replaces the schema, as in
  `@JSONSchema(() => ({ type: 'string' }))`.
- The path of an `@Expose({ path })` is described as objects, all the way. Where the input has something else,
  class-transformer reads a missing property, which passes when it is optional and fails the schema.
- A pattern of `@Matches` or `@NotMatches` without the `u` flag reads a character outside the Basic Multilingual Plane,
  such as an emoji, as two, and the same pattern in a schema as one: `.`, `\S` and negated classes then match
  differently.
- `@Length()`, `@MinLength()` and `@MaxLength()` do not count a variation selector, U+FE0E or U+FE0F, that follows
  another character, as one does after some emoji, and `minLength` and `maxLength` count it: such a value can pass
  `@MaxLength()` and fail `maxLength`, or fail `@MinLength()` and pass `minLength`.
- The rules of `@ValidateObject()` compare properties, which JSON Schema cannot: the schemas leave them out.
- A Set is described as an array with `uniqueItems`, and a Map as an object with `additionalProperties`. A class that
  extends `Array`, `Map` or `Set` is described as the built-in class.
- A property that a subclass declares again with the same decorator moves to the place of the subclass's properties.

## Decorators reference

Every decorator that checks a value takes [validation options](#options) as its last argument. A locale or a country
that validator.js does not know throws a `TypeError` when the class is defined. The functions of the same checks are
listed in [Validation functions](#validation-functions).

| Decorator                                                  | Checks that the value                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Common**                                                 |                                                                                                                                                                    |
| `@IsDefined()`                                             | is not `undefined` or `null`, whatever the skip options say. `@IsOptional()` and the other conditions win over it: with `@IsUndefinable()`, only `null` fails.     |
| `@IsOptional()`                                            | may be `undefined` or `null`, which skips the other rules of the property.                                                                                         |
| `@IsNullable()`                                            | may be `null`, which skips the other rules of the property; `undefined` is still checked.                                                                          |
| `@IsUndefinable()`                                         | may be `undefined`, which skips the other rules of the property; `null` is still checked.                                                                          |
| `@Equals(comparison)`                                      | is `===` to `comparison`.                                                                                                                                          |
| `@NotEquals(comparison)`                                   | is `!==` to `comparison`.                                                                                                                                          |
| `@EqualsProperty(property: string)`                        | is `===` to the value of another property of the object, such as a password confirmation.                                                                          |
| `@IsEmpty()`                                               | is `''`, `null` or `undefined`.                                                                                                                                    |
| `@IsNotEmpty()`                                            | is not `''`, `null` or `undefined`.                                                                                                                                |
| `@IsIn(values: readonly unknown[])`                        | is one of `values`.                                                                                                                                                |
| `@IsNotIn(values: readonly unknown[])`                     | is none of `values`.                                                                                                                                               |
| `@AnyOf(alternatives: RuleList[])`                         | passes one of `alternatives`, each a decorator or a list of decorators; see [One of several rules](#one-of-several-rules).                                         |
| **Type**                                                   |                                                                                                                                                                    |
| `@IsBoolean()`                                             | is a `boolean`; a `Boolean` object is not.                                                                                                                         |
| `@IsDate()`                                                | is a `Date` that holds a time, not an invalid date.                                                                                                                |
| `@IsString()`                                              | is a `string`; a `String` object is not.                                                                                                                           |
| `@IsNumber(options?: IsNumberOptions)`                     | is a `number`: `NaN` only with `allowNaN`, infinities only with `allowInfinity`, and at most `maxDecimalPlaces` decimals.                                          |
| `@IsInt()`                                                 | is an integer `number`.                                                                                                                                            |
| `@IsBigInt()`                                              | is a `bigint`, such as `10n`. JSON has none: `@Type(() => BigInt)` of class-transformer makes one from a string of digits.                                         |
| `@IsArray()`                                               | is an array.                                                                                                                                                       |
| `@IsEnum(entity: object \| (() => object))`                | is one of the values of the enum or object. The names of a numeric enum are not values. An array throws a `TypeError`: use `@IsIn()`.                              |
| `@IsObject()`                                              | is an object, and not `null`, an array or a function.                                                                                                              |
| **Number**                                                 |                                                                                                                                                                    |
| `@IsDivisibleBy(num: number \| bigint)`                    | is a number or a `bigint` divisible by `num`, which must be an integer other than zero.                                                                            |
| `@IsPositive()`                                            | is a number or a `bigint` greater than zero.                                                                                                                       |
| `@IsNegative()`                                            | is a number or a `bigint` less than zero.                                                                                                                          |
| `@Min(minValue: number \| bigint)`                         | is a number or a `bigint` greater than or equal to `minValue`; the two compare by their values.                                                                    |
| `@Max(maxValue: number \| bigint)`                         | is a number or a `bigint` less than or equal to `maxValue`; the two compare by their values.                                                                       |
| **Date**                                                   |                                                                                                                                                                    |
| `@MinDate(date: Date \| (() => Date))`                     | is a `Date` on or after `date`. A function is called at each validation.                                                                                           |
| `@MaxDate(date: Date \| (() => Date))`                     | is a `Date` on or before `date`. A function is called at each validation.                                                                                          |
| **Strings of other types**                                 |                                                                                                                                                                    |
| `@IsBooleanString()`                                       | is `'true'`, `'false'`, `'1'` or `'0'`.                                                                                                                            |
| `@IsDateString(options?)`                                  | is an ISO 8601 date, as with `@IsISO8601()`, also without a time or an offset, which `@IsRFC3339()` requires.                                                      |
| `@IsNumberString(options?)`                                | is a number written as a string.                                                                                                                                   |
| **Strings**                                                |                                                                                                                                                                    |
| `@Contains(seed: string)`                                  | contains `seed`.                                                                                                                                                   |
| `@NotContains(seed: string)`                               | does not contain `seed`.                                                                                                                                           |
| `@IsAlpha(locale?, options?)`                              | has only letters, of the locale or of `en-US`, and what the `ignore` option lets pass: a string, such as `' -'`, or an expression with the flag `g`.               |
| `@IsAlphanumeric(locale?, options?)`                       | has only letters and digits, of the locale or of `en-US`, and what the `ignore` option lets pass, as for `@IsAlpha()`.                                             |
| `@IsDecimal(options?)`                                     | is a decimal number. The options default to `force_decimal: false`, `decimal_digits: '1,'` and `locale: 'en-US'`.                                                  |
| `@IsAscii()`                                               | has only ASCII characters.                                                                                                                                         |
| `@IsBase32(options?)`                                      | is base32 encoded, as RFC 4648 writes it, or, with `crockford: true`, in Crockford's alphabet.                                                                     |
| `@IsBase58()`                                              | is base58 encoded.                                                                                                                                                 |
| `@IsBase64(options?)`                                      | is base64 encoded.                                                                                                                                                 |
| `@IsIBAN(options?)`                                        | is an IBAN (International Bank Account Number).                                                                                                                    |
| `@IsBIC()`                                                 | is a BIC (Bank Identification Code) or SWIFT code.                                                                                                                 |
| `@IsAbaRouting()`                                          | is an ABA routing number, which identifies a bank of the United States.                                                                                            |
| `@IsByteLength(min: number, max?: number)`                 | has a length in bytes between `min` and `max`.                                                                                                                     |
| `@IsCreditCard(options?)`                                  | is a credit card number, of the `provider` when the options name one, such as `'visa'`.                                                                            |
| `@IsLuhnNumber()`                                          | is a number with a valid check digit by the Luhn algorithm. Spaces and hyphens are ignored, and `0` passes.                                                        |
| `@IsCurrency(options?)`                                    | is an amount of money.                                                                                                                                             |
| `@IsISO4217CurrencyCode()`                                 | is an ISO 4217 currency code.                                                                                                                                      |
| `@IsEthereumAddress()`                                     | is an Ethereum address, without checking its checksum.                                                                                                             |
| `@IsBtcAddress()`                                          | is a Bitcoin address.                                                                                                                                              |
| `@IsDataURI()`                                             | is a data URI.                                                                                                                                                     |
| `@IsEmail(options?)`                                       | is an email address.                                                                                                                                               |
| `@IsFQDN(options?)`                                        | is a fully qualified domain name, such as `example.com`.                                                                                                           |
| `@IsFullWidth()`                                           | contains full-width characters.                                                                                                                                    |
| `@IsHalfWidth()`                                           | contains half-width characters.                                                                                                                                    |
| `@IsVariableWidth()`                                       | contains both full-width and half-width characters.                                                                                                                |
| `@IsHexColor(options?)`                                    | is a hexadecimal color, with or without the `#`, which `require_hashtag: true` requires.                                                                           |
| `@IsHSL()`                                                 | is an HSL color, as in [CSS Colors Level 4](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value).                                                         |
| `@IsRgbColor(options?)`                                    | is an `rgb()` or `rgba()` color, also of percentages, unless `includePercentValues` is `false`; with `allowSpaces: true`, also `rgb(5, 5, 5)`.                     |
| `@IsIdentityCard(locale?)`                                 | is an identity card number of the locale, or of any supported locale.                                                                                              |
| `@IsPassportNumber(countryCode: string)`                   | is a passport number of the country.                                                                                                                               |
| `@IsPostalCode(locale?)`                                   | is a postal code of the locale, or of any supported locale.                                                                                                        |
| `@IsHexadecimal()`                                         | is a hexadecimal number.                                                                                                                                           |
| `@IsOctal()`                                               | is an octal number.                                                                                                                                                |
| `@IsMACAddress(options?)`                                  | is a MAC address.                                                                                                                                                  |
| `@IsIP(version?: 4 \| 6 \| '4' \| '6')`                    | is an IP address, of the version or of either.                                                                                                                     |
| `@IsIPRange(version?: 4 \| 6 \| '4' \| '6')`               | is an IP range in CIDR notation, such as `10.0.0.0/8`, of the version or of either; the prefix length fits the version, without leading zeros.                     |
| `@IsPort()`                                                | is a port number.                                                                                                                                                  |
| `@IsIMEI(options?)`                                        | is an IMEI: 15 digits, such as `490154203237518`, or, with `allow_hyphens: true`, only the form `49-015420-323751-8`.                                              |
| `@IsISBN(version?: 10 \| 13 \| '10' \| '13')`              | is an ISBN, of the version or of either.                                                                                                                           |
| `@IsEAN()`                                                 | is an EAN (European Article Number).                                                                                                                               |
| `@IsISIN()`                                                | is an ISIN (security identifier).                                                                                                                                  |
| `@IsISO8601(options?)`                                     | is an ISO 8601 date, also without a time or an offset, which `@IsRFC3339()` requires; with `strict: true`, also a date that exists.                                |
| `@IsJSON(options?)`                                        | is the JSON of an object or an array; with `allow_primitives: true`, also of `true`, `false` or `null`; with `allow_any_value: true`, any JSON.                    |
| `@IsJWT()`                                                 | is a JSON Web Token.                                                                                                                                               |
| `@IsLowercase()`                                           | is lowercase.                                                                                                                                                      |
| `@IsUppercase()`                                           | is uppercase.                                                                                                                                                      |
| `@IsSlug()`                                                | is a slug, such as `my-first-post`: lowercase ASCII letters and digits, with single `-` or `_` between them.                                                       |
| `@IsLatLong()`                                             | is a `'latitude,longitude'` pair.                                                                                                                                  |
| `@IsLatitude()`                                            | is a latitude: a finite number from -90 to 90, or a string of one in decimal degrees, such as `'-45.5'`.                                                           |
| `@IsLongitude()`                                           | is a longitude: a finite number from -180 to 180, or a string of one in decimal degrees, such as `'120.25'`.                                                       |
| `@IsMobilePhone(locale?, options?)`                        | is a mobile phone number of the locale, of one of a list, such as `['it-IT', 'fr-FR']`, or of any; with `strictMode: true`, starting with `+`.                     |
| `@IsISO31661Alpha2()`                                      | is an ISO 3166-1 alpha-2 country code.                                                                                                                             |
| `@IsISO31661Alpha3()`                                      | is an ISO 3166-1 alpha-3 country code.                                                                                                                             |
| `@IsISO31661Numeric()`                                     | is an ISO 3166-1 numeric country code.                                                                                                                             |
| `@IsISO6391()`                                             | is an ISO 639-1 language code.                                                                                                                                     |
| `@IsISO15924()`                                            | is an ISO 15924 script code, such as `Latn`, with a capital first letter only.                                                                                     |
| `@IsLocale()`                                              | is a locale, such as `en-US`.                                                                                                                                      |
| `@IsMongoId()`                                             | is a MongoDB ObjectId in hexadecimal.                                                                                                                              |
| `@IsMultibyte()`                                           | contains multibyte characters.                                                                                                                                     |
| `@IsSurrogatePair()`                                       | contains surrogate pairs.                                                                                                                                          |
| `@IsTaxId(locale?: string)`                                | is a tax ID of the locale, or of `en-US`.                                                                                                                          |
| `@IsVAT(countryCode: VATCountryCode)`                      | is a VAT number of the country, with or without the prefix of the country, which `FR` and `GB` require.                                                            |
| `@IsUrl(options?)`                                         | is a URL.                                                                                                                                                          |
| `@IsMagnetURI()`                                           | is a [magnet URI](https://en.wikipedia.org/wiki/Magnet_URI_scheme).                                                                                                |
| `@IsMailtoURI(options?)`                                   | is a mailto URI, such as `mailto:ada@example.com?subject=Hello`, whose addresses are emails by the options of `@IsEmail()`.                                        |
| `@IsUUID(version?)`                                        | is a UUID, of the version or one of the versions: 1 to 8, `'nil'`, `'max'`, `'loose'` or `'all'`.                                                                  |
| `@IsULID()`                                                | is a [ULID](https://github.com/ulid/spec), in any case.                                                                                                            |
| `@IsFirebasePushId()`                                      | is a Firebase push ID.                                                                                                                                             |
| `@Length(min: number, max?: number)`                       | has a length between `min` and `max`. The message names the bound that the value breaks.                                                                           |
| `@MinLength(min: number)`                                  | has a length of at least `min`.                                                                                                                                    |
| `@MaxLength(max: number)`                                  | has a length of at most `max`.                                                                                                                                     |
| `@Matches(pattern: RegExp)`                                | matches the regular expression.                                                                                                                                    |
| `@Matches(pattern: string, modifiers?: string)`            | matches the pattern, compiled with the flags in `modifiers`; an invalid pattern throws when the class is defined.                                                  |
| `@NotMatches(pattern: RegExp)`                             | is a string that does not match the regular expression.                                                                                                            |
| `@NotMatches(pattern: string, modifiers?: string)`         | is a string that does not match the pattern, compiled as that of `@Matches()`.                                                                                     |
| `@IsMilitaryTime()`                                        | is a time of the day on 24 hours as `HH:MM` or `HHMM`, from `00:00` to `23:59`.                                                                                    |
| `@IsTime(options?)`                                        | is a time such as `21:05` or `9:05`; `mode` can be `'withSeconds'` or `'withOptionalSeconds'`, and `hourFormat: 'hour12'` takes `9:05 PM`.                         |
| `@IsTimeZone()`                                            | is the name of an IANA time zone, such as `'Europe/Rome'`, in any case, or an alias such as `'UTC'`; not an offset such as `'+01:00'`.                             |
| `@IsHash(algorithm: string)`                               | is a hash of the algorithm: `md4`, `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `ripemd128`, `ripemd160`, `tiger128`, `tiger160`, `tiger192`, `crc32` or `crc32b`. |
| `@IsMimeType()`                                            | is a [MIME type](https://en.wikipedia.org/wiki/Media_type).                                                                                                        |
| `@IsSemVer()`                                              | is a [semantic version](https://semver.org).                                                                                                                       |
| `@IsISSN(options?)`                                        | is an ISSN.                                                                                                                                                        |
| `@IsISRC()`                                                | is an [ISRC](https://en.wikipedia.org/wiki/International_Standard_Recording_Code).                                                                                 |
| `@IsRFC3339()`                                             | is an [RFC 3339](https://tools.ietf.org/html/rfc3339) date and time with its offset, such as `2023-09-25T10:00:00Z`.                                               |
| `@IsStrongPassword(options?)`                              | is a strong password: by default 8 characters, with a lowercase and an uppercase letter, a digit and a symbol.                                                     |
| **Arrays**                                                 |                                                                                                                                                                    |
| `@ArrayContains(values: readonly unknown[])`               | is an array that contains every one of `values`.                                                                                                                   |
| `@ArrayNotContains(values: readonly unknown[])`            | is an array that contains none of `values`.                                                                                                                        |
| `@ArrayNotEmpty()`                                         | is an array with at least one element.                                                                                                                             |
| `@ArrayMinSize(min: number)`                               | is an array with at least `min` elements.                                                                                                                          |
| `@ArrayMaxSize(max: number)`                               | is an array with at most `max` elements.                                                                                                                           |
| `@IsTuple(positions: RuleList[])`                          | is an array whose items follow the rules of their positions; see [Tuples](#tuples).                                                                                |
| `@ValidateEach(rules: RuleList)`                           | is an array, a Set or a Map whose items follow `rules`, or a record with `each: 'record'`; see [Lists of lists](#lists-of-lists).                                  |
| `@ArrayUnique(identifier?: (item) => unknown)`             | is an array without repeated elements, compared as they are or by what `identifier` returns.                                                                       |
| **Objects**                                                |                                                                                                                                                                    |
| `@IsNotEmptyObject(options?: { nullable?: boolean })`      | is an object with at least one key; with `nullable: false`, one whose value is not `null` or `undefined`.                                                          |
| `@IsInstance(targetType: AnyClass \| (() => AnyClass))`    | is an instance of `targetType`, or of the class that the function returns; see [Cycles of imports](#cycles-of-imports).                                            |
| **Others**                                                 |                                                                                                                                                                    |
| `@Allow()`                                                 | is anything: it keeps the property under [whitelisting](#whitelisting).                                                                                            |
| `@ValidateNested()`                                        | is an object, valid by the rules of its class; see [Nested objects](#nested-objects).                                                                              |
| `@ValidatePromise()`                                       | is a promise whose value the other rules check; see [Promises](#promises).                                                                                         |
| `@ValidateIf(condition: (object, value, args) => boolean)` | is checked by the other rules of the property only when `condition` returns `true`; see [Conditional validation](#conditional-validation).                         |
| `@AllowIf(condition: (object, value, args) => boolean)`    | may be there only when `condition` returns `true`, or else [whitelisting](#whitelisting) removes it; see [Conditional validation](#conditional-validation).        |
| `@Validate(constraintClass, constraints?: unknown[])`      | is valid by the constraint class; see [Custom validation classes](#custom-validation-classes).                                                                     |
| `ValidateBy(options: ValidateByOptions)`                   | is valid by the validator of `options`; see [Custom decorators](#custom-decorators).                                                                               |
| `@ValidateObject(validator, options?)`                     | on a class: is an object valid by `validator`; see [Object rules](#object-rules).                                                                                  |

`@IsPhoneNumber(region?)` is in [`@kken94/class-validator/phone`](#phone-numbers), and `@ValidatorConstraint` marks the
classes of [custom validation classes](#custom-validation-classes).

The key of a failed rule in `constraints` is the name of its function, except `isFqdn` for `@IsFQDN`, `IsFirebasePushId`
for `@IsFirebasePushId`, `isIp` for `@IsIP`, `isIsbn` for `@IsISBN`, `isIsin` for `@IsISIN`, `isIso8601` for
`@IsISO8601`, `isJson` for `@IsJSON`, `isJwt` for `@IsJWT`, `isMacAddress` for `@IsMACAddress`, `isUuid` for `@IsUUID`,
`isUrl` for `@IsUrl` and `isLength` for `@Length`. Three rules have no function, since they look at another property or
run other rules: `@EqualsProperty()`, `@AnyOf()` and `@IsTuple()`, whose keys are `equalsProperty`, `anyOf` and
`isTuple`. `@ValidateEach()` has no key either: the errors are those of the rules in its list.

## The metadata storage

The decorators keep their rules in the storage that `getMetadataStorage()` returns. Libraries that build on the rules,
such as the JSON Schema generation, read them with `getTargetValidationMetadatas`:

```typescript
import { getMetadataStorage } from '@kken94/class-validator';

// the rules of Post and its ancestors, with always and strictGroups false, for every group
const rules = getMetadataStorage().getTargetValidationMetadatas(Post, false, false);
```

Each rule is a plain object, a `ValidationMetadata`, with the `propertyName`, the `type` and `name` of the rule, its
`constraints`, its `groups` and its options. A rule [made of lists of rules](#what-a-list-may-hold), such as that of
`@AnyOf()`, holds them in `rules`. The rules of [`@ValidateObject()`](#object-rules) are listed apart, by
`getTargetObjectValidationMetadatas`, which takes the same arguments.

`nestedClassesOf(rule)` returns the classes of the objects that a rule validates, such as `[Circle, Square]` for the
`@AnyOf()` of [the drawing above](#one-of-several-rules), so that a framework can check them when it starts. `undefined`
in the list is the class that the property declares, which `findDeclaredType` of class-transformer gives:
`@ValidateNested()` returns `[undefined]`, and a rule that only checks its value an empty list.

The rules are plain data on `globalThis`, under `Symbol.for('@kken94/class-validator.metadata-storage.v2')`, which every
copy of this major version loaded in one process shares, such as the ESM and the CommonJS build, or two installs of 2.x.
Standard decorators leave their rules on the class, under `Symbol.for('@kken94/class-validator.decorator-entries.v2')`
of its decorator metadata, and the first storage that looks the class up adds them to the shared rules. Each copy has a
storage of its own, with the methods of its release, and every storage reads and changes the same rules, whichever copy
loaded first. The container of `useContainer`, under `Symbol.for('@kken94/class-validator.container.v2')`, and the
schemas that `@JSONSchema` gives with `experimentalDecorators`, under
`Symbol.for('@kken94/class-validator.json-schema.v2')`, are shared the same way. Within 2.x this data only gains fields:
a value of another shape under one of these keys makes the library throw a `TypeError` instead of replacing it.

The rules of class-validator 1.x have another shape, under keys of their own, which this version cannot read. When 1.x
decorated a class or one of its ancestors, the validation, the schemas and the mapped types throw a `TypeError` that
names it: without its rules, anything would pass where `forbidUnknownValues` is off. Use one version of the package in a
program, that of the libraries that depend on it included.

## Development

Development needs Node.js `^22.22.1 || >=24`, because lint-staged 17 needs Node.js 22.22.1 or later and ESLint 10 does
not support Node.js 23. The range is declared in `devEngines`, so npm 11 stops `npm ci` and `npm run` on another
version; `.nvmrc` names the version used day to day.

TypeScript is pinned to `~6.0.3`, because typescript-eslint 8 supports TypeScript below 6.1 and ts-jest 29 below 7.

```bash
npm ci
npm run verify
```

`npm run verify` runs the checks that need nothing but the repository: Prettier, ESLint and secretlint on every file,
Knip on the files, exports and dependencies that nothing uses, the pins of the GitHub Actions, the length of the release
notes that CHANGELOG.md gives, the licenses of the production dependencies, the type checks of the sources, the tests
and the scripts, the TSDoc comments through TypeDoc, the tests with their coverage floors, the build, and the package
checks: publint, both builds loaded in one application, Are the Types Wrong on the packed tarball, a browser bundle of
each entry within its size budget, the size of the tarball, an install of the tarball in a new project that fails on any
install script in its package.json, and the TypeScript examples of this README, compiled against the build with both
decorator implementations. The tests in `test/functional` run twice, with standard decorators and with
`experimentalDecorators`; `test/standard-decorators` and `test/experimental-decorators` hold the tests of one
implementation only, and `test/types` the checks of the public types.

CI runs the same checks and, besides them, the dependency audit, the tests on Node.js 22.12.0 and on the newest 22, 24
and 26, the type checks, the tests and the audit of the oldest versions that the peer dependencies allow, a clean
install of the packed package that checks the README examples and every entry with TypeScript 5.2.2, 6.0 and 7 and loads
it on Node.js 22.12.0, Bun and Deno, and actionlint and zizmor on `.github/workflows`. `npm run test:mutation` runs the
mutation tests of Stryker, which CI also runs once a month; they only report. `npm run bench` measures `validate` and
`validateSync` on the build and on the previous release, which it fetches from npm into a temporary folder:
`npm run bench -- <spec>` compares with another release, or with a tarball of `npm pack`. The git hooks, the release
steps and what each check expects are in [CONTRIBUTING.md](CONTRIBUTING.md).

ESLint caps a file at 400 lines and a function at 50, blank lines and comments aside; the tests are exempt. The specs
directly in `test/` check the project itself: the names and folders of the files (`naming.spec.ts`, with the settings of
this repository in `naming.config.ts`), and that no module of `src/` imports itself through other modules
(`import-cycles.spec.ts`). Jest runs the tests of each file in a random order and prints its seed, which
`npm test -- --seed=<seed>` repeats. The tests run in the America/St_Johns time zone unless `TZ` names another one, and
CI runs them once more in UTC.

## Release notes

See the [changelog](https://github.com/kKen94/class-validator/blob/main/CHANGELOG.md).
