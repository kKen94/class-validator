# @kken94/class-validator

[![CI](https://github.com/kKen94/class-validator/actions/workflows/continuous-integration-workflow.yml/badge.svg)](https://github.com/kKen94/class-validator/actions/workflows/continuous-integration-workflow.yml)
[![npm version](https://img.shields.io/npm/v/@kken94/class-validator)](https://www.npmjs.com/package/@kken94/class-validator)

Checks the instances of your classes by the rules that decorators give them, and tells what is wrong and where.

```typescript
import { IsEmail, IsInt, IsString, Min, validate } from '@kken94/class-validator';

class User {
  @IsEmail()
  email!: string;
  @IsInt()
  @Min(18)
  age!: number;
  @IsString({ each: true })
  tags!: string[];
}

const user = Object.assign(new User(), { email: 'ada', age: 17, tags: ['math', 7] });

const errors = await validate(user); // [] when everything is right
// errors[0].constraints: { isEmail: 'email must be an email' }
// errors[1].constraints: { min: 'age must not be less than 18' }
// errors[2].children[0].constraints: { isString: 'tags[1] must be a string' }
```

This is a maintained fork of [class-validator](https://github.com/typestack/class-validator), with the same decorators.
From the rules it also makes a [JSON Schema][json-schema] of your classes, and a [Standard Schema][standard-schema],
which many libraries accept, among them the signal forms of Angular.

The rules belong to a class, so a plain object, such as a parsed body, has none. Make an instance of it first, with
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer):
`await validate(plainToInstance(User, body))`.

## Why this fork

| When you                                                   | class-validator 0.15.1                 | This package, 2.0                              |
| ---------------------------------------------------------- | -------------------------------------- | ---------------------------------------------- |
| receive a body without its `@ValidateNested()` address     | it passes                              | `address must be an object`                    |
| receive `"abc"` for a list of strings                      | it passes `@IsString({ each: true })`  | `tags must be an array`                        |
| receive a list with a wrong item                           | `each value in tags must be a string`  | `tags[1] must be a string`, for each item      |
| add `@MaxLength()` to a property of the parent class       | the `@IsString()` of the parent is off | both rules apply                               |
| validate with `groups` a property that has `@IsOptional()` | the property is required               | it stays optional                              |
| validate objects nested 5,000 levels deep                  | the call stack overflows               | a `ValidationDepthExceededError`, at 64 levels |
| use standard decorators, without `experimentalDecorators`  | the compiler refuses them              | they work, and `experimentalDecorators` too    |
| install it                                                 | 16.4 MB, with all it needs             | 2.2 MB                                         |

Measured on 23 December 2026 with class-validator 0.15.1 (26 February 2026) and Node.js 24.

## Install

```bash
npm install @kken94/class-validator
```

Some examples also need `npm install @kken94/class-transformer`. Then set one of these in `tsconfig.json`:

- With NestJS or routing-controllers, `"experimentalDecorators": true` and `"emitDecoratorMetadata": true`.
- Otherwise `"target": "es2022"`, for the standard decorators of TypeScript. With `esnext`, which `tsc --init` writes,
  Node.js stops at the first decorator with a `SyntaxError`.

[Setup][setup] has the settings of esbuild, swc, Vite, Vitest and Jest.

## Nested objects and lists

`@ValidateNested()` checks an object by the rules of its own class. With `each: true`, a rule is about the items of an
array, a Set or a Map:

```typescript
import { Type } from '@kken94/class-transformer';
import { IsString, ValidateNested } from '@kken94/class-validator';

class Item {
  @IsString()
  name!: string;
}

class Order {
  @ValidateNested({ each: true })
  @Type(() => Item)
  items!: Item[];
}
```

[Nested objects and collections][nested-objects] covers records, lists of lists, tuples and limits.

## Optional properties

Every rule requires its value, until a condition lets it be missing:

```typescript
import { IsNullable, IsOptional, IsString, ValidateIf } from '@kken94/class-validator';

class Contact {
  @IsOptional()
  @IsString()
  nickname?: string | null; // a string, null or missing
  @IsNullable()
  @IsString()
  phone!: string | null; // a string or null, never missing
  @ValidateIf((contact: Contact) => contact.phone === null)
  @IsString()
  email?: string; // checked only without a phone
}
```

[Conditions][conditions] also has groups, inheritance, and rules that compare two properties.

## Refuse unknown properties

Validation can keep only the properties that have a decorator, so that a client cannot add an `isAdmin` to its body:

```typescript
import { IsString, validate } from '@kken94/class-validator';

class Profile {
  @IsString()
  name!: string;
}

const profile = Object.assign(new Profile(), { name: 'Ada', isAdmin: true });
await validate(profile, { whitelist: true, forbidNonWhitelisted: true }); // property isAdmin should not exist
await validate(profile, { whitelist: true }); // [], and profile has no isAdmin any more
```

[Validation][validation] has the other options, the shape of the errors, and `validateSync`.

## One of several rules

`@AnyOf()` takes a value that passes one of its rules, or one of its lists of rules:

```typescript
import { AnyOf, IsArray, IsString } from '@kken94/class-validator';

class Search {
  @AnyOf([IsString(), [IsArray(), IsString({ each: true })]])
  words!: string | string[]; // 7 fails with 'words must be a string or words must be an array'
}
```

[Nested objects and collections][nested-objects] has the same for objects of several classes.

## Messages

A rule takes a message, as in `@MinLength(12, { message: '$property needs $constraint1 characters' })`. The `messages`
option gives those of all the other rules, for example in another language:

```typescript
import { validate } from '@kken94/class-validator';

const italian: Record<string, string> = { isEmail: '$property deve essere un indirizzo email' };

const inItalian = (object: object) => validate(object, { messages: ({ rule }) => italian[rule] });
```

[Messages][messages] lists the tokens, and shows the labels of a form in place of the names.

## Your own rules

`ValidateBy` makes a decorator of a function. The function also receives the `context` of the validation, such as the
user of a request:

```typescript
import { validate, ValidateBy } from '@kken94/class-validator';

const IsOwnProject = () =>
  ValidateBy({
    name: 'isOwnProject',
    validator: {
      validate: (value, { context }) => (context as { projects: string[] }).projects.includes(String(value)),
      defaultMessage: () => '$property is not a project of yours',
    },
  });

class Task {
  @IsOwnProject()
  project!: string;
}

const task = Object.assign(new Task(), { project: 'moon' });
await validate(task, { context: { projects: ['mars'] } }); // project is not a project of yours
```

[Custom rules][custom-rules] shows checks that ask a database, and services from a container.

## JSON Schema and OpenAPI

The same rules describe your classes to the clients of your API:

```typescript
import { IsEmail } from '@kken94/class-validator';
import { validationMetadatasToSchemas } from '@kken94/class-validator/json-schema';

class Customer {
  @IsEmail()
  email!: string;
}

const schemas = validationMetadatasToSchemas({ classes: [Customer], refPointerPrefix: '#/components/schemas/' });
// { Customer: { type: 'object', properties: { email: { type: 'string', format: 'email' } }, required: ['email'] } }
```

[JSON Schema and OpenAPI][json-schema] has the options, and takes the place of class-validator-jsonschema.

## With NestJS

The `ValidationPipe` loads the packages named `class-validator` and `class-transformer`, unless given others:

```typescript
import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { instanceToPlain, plainToInstance } from '@kken94/class-transformer';
import { validate } from '@kken94/class-validator';

const packages = {
  validatorPackage: { validate },
  transformerPackage: { plainToInstance, classToPlain: instanceToPlain },
};

export function useValidation(app: INestApplication): void {
  app.useGlobalPipes(new ValidationPipe({ transform: true, forbidUnknownValues: true, ...packages }));
}
```

- The mapped types of NestJS, such as `PartialType`, lose the rules of this package without an error. Import them from
  [`@kken94/class-validator/mapped-types`][mapped-types].
- The `ValidationPipe` answers 500 to a body that names an unknown class or is nested too deep. [This pipe][nestjs]
  answers 400.

Tried with NestJS 11 and 12.

## With the other two packages

- [`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) makes the instances, and converts, renames
  and hides their properties.
- [`@kken94/routing-controllers`](https://github.com/kKen94/routing-controllers) does both for each request of an
  Express or Koa server.

Use the three at the same major version. Libraries built on the original package do not see the rules of this one:
[Setup][setup] has what to use instead.

## Guides

| Guide                                            | What it answers                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| [Setup][setup]                                   | Which settings does my compiler or test runner need? Which libraries work with this? |
| [Validation][validation]                         | Which options are there, in which order do rules run, what is in an error?           |
| [Decorators][decorators]                         | Which checks are there, for emails, dates, ids and phone numbers, also as functions? |
| [Nested objects and collections][nested-objects] | How do I check lists, Maps, records, tuples, nested objects and unions?              |
| [Conditions][conditions]                         | How do optional properties, groups, `whitelist`, inheritance and object rules work?  |
| [Messages][messages]                             | How do I change or translate the messages?                                           |
| [Custom rules][custom-rules]                     | How do I write a decorator, ask a database, inject a service?                        |
| [JSON Schema and OpenAPI][json-schema]           | How do I describe my classes in OpenAPI, AsyncAPI or Ajv?                            |
| [Mapped types][mapped-types]                     | How do I use `PartialType`, `PickType`, `OmitType` and `IntersectionType`?           |
| [NestJS][nestjs]                                 | How do I answer 400 to every wrong body, with paths, groups and the user?            |
| [Metadata][metadata]                             | How does my library read the rules of a class?                                       |
| [Recipes][recipes]                               | How do I check a date, a query, a PATCH, a unique email, one of two properties?      |

## Migrating

- [From class-validator 0.15](https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-015): change the
  imports, then look at a short list of changes that give no error.
- [From 1.x](https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-1x) of this package. The
  [changelog](https://github.com/kKen94/class-validator/blob/main/CHANGELOG.md) lists the changes of each version.

## Requirements and stability

Node.js 22.12 or later, or a browser through a bundler, and TypeScript 5.2 or later. The only dependency is
[validator.js](https://github.com/validatorjs/validator.js). There is an ESM and a CommonJS build.

It follows [Semantic Versioning](https://semver.org/): removing or changing what these documents describe, breaking code
that compiled, or raising a requirement comes only in a major version.

## Contributing

[CONTRIBUTING.md](https://github.com/kKen94/class-validator/blob/main/CONTRIBUTING.md) has the steps. Report a
vulnerability privately, as [SECURITY.md](https://github.com/kKen94/class-validator/blob/main/SECURITY.md) says.

## Credits and licence

The original work is by the [TypeStack contributors](https://github.com/typestack/class-validator/graphs/contributors),
and the JSON Schema generation by Aleksi Pekkala and the contributors of
[class-validator-jsonschema](https://github.com/epiphone/class-validator-jsonschema). Released under the
[MIT License](https://github.com/kKen94/class-validator/blob/main/LICENSE).

[setup]: https://github.com/kKen94/class-validator/blob/main/docs/setup.md
[validation]: https://github.com/kKen94/class-validator/blob/main/docs/validation.md
[standard-schema]: https://github.com/kKen94/class-validator/blob/main/docs/validation.md#standard-schema
[decorators]: https://github.com/kKen94/class-validator/blob/main/docs/decorators.md
[nested-objects]: https://github.com/kKen94/class-validator/blob/main/docs/nested-objects.md
[conditions]: https://github.com/kKen94/class-validator/blob/main/docs/conditions.md
[messages]: https://github.com/kKen94/class-validator/blob/main/docs/messages.md
[custom-rules]: https://github.com/kKen94/class-validator/blob/main/docs/custom-rules.md
[json-schema]: https://github.com/kKen94/class-validator/blob/main/docs/json-schema.md
[mapped-types]: https://github.com/kKen94/class-validator/blob/main/docs/mapped-types.md
[nestjs]: https://github.com/kKen94/class-validator/blob/main/docs/nestjs.md
[metadata]: https://github.com/kKen94/class-validator/blob/main/docs/metadata.md
[recipes]: https://github.com/kKen94/class-validator/blob/main/docs/recipes.md
