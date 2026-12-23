# Changelog

The notable changes of each release, in the format of [Keep a Changelog][keep-a-changelog]. The versions follow
[Semantic Versioning][semver], and these changes are breaking, so they come only in a major version:

- removing or renaming an export, a decorator or an option, or changing what one of them does as documented;
- changing the public types so that code that compiled before, with a supported version of TypeScript and the same
  settings, fails to compile;
- raising a floor: the oldest supported version of Node.js or of TypeScript, in the Requirements of the README, or of a
  peer dependency, in package.json. A peer floor that moves to the release that fixes a security advisory is the
  exception: it comes in a minor version, and its entry under Security says so.

A fix that makes the library do what its documentation says comes in a patch version, even when code relied on the bug,
and its entry under Fixed says so.

## [Unreleased]

The items of a collection and the nested objects are now values of their own: a wrong item has an error of its own, a
value of another shape fails instead of passing in silence, and so does a missing nested object. A validation can give
its rules a context, name the properties as the client does, and check only some of them. The decorators take more of
the options of validator.js, lists of locales and of regions, and arrow functions for what a cycle of imports leaves
undefined, and twelve more checks have a decorator, `@IsBigInt()` among them. validator.js is the only package that
comes along with this one.

### Breaking Changes

#### Package

- `@kken94/class-transformer` `^2.0.0` is an optional peer dependency: the JSON Schema generation and the mapped types
  read its decorators. With an earlier release of it npm stops with an `ERESOLVE` error.
- The rules, the container and the schemas of `@JSONSchema` are shared under keys that end in `.v2`, such as
  `Symbol.for('@kken94/class-validator.metadata-storage.v2')`, since the rules have another shape. A copy of 1.x and one
  of 2.x loaded in one process do not see each other's rules: when 1.x decorated a class or one of its ancestors, the
  validation, the schemas and the mapped types throw a `TypeError` that names it, because without its rules anything
  would pass where `forbidUnknownValues` is off. Use one version in a program, that of the libraries that depend on the
  package included.
- `@types/validator` no longer comes along with the package: a project whose own code imports validator.js, or names its
  types, installs it itself (typestack/class-validator#2583).

#### Removed APIs

- `buildMessage`. A custom rule gives its default message as `defaultMessage: () => '$property must be a slug'`: for a
  rule with `each`, `$property` shows the item, as in `slugs[1]`.
- The `each` member of `MessageArguments`. A message function tells an item by `key`, which is `undefined` for a
  property.

#### Changed APIs

- `each` is `boolean | 'record'`, in the options of the decorators and in `ValidationMetadata`.
- For a rule with `each`, `args.value` is the item, in the validators and in the messages, where it was the whole
  collection, and `$value` shows it.
- `ValidationArguments` has a `context` member: objects built by hand, such as in tests that call the `validate` of a
  constraint class, need it. `ValidationArguments` and `MessageArguments` take its type as their second type parameter,
  `unknown` by default.
- `ValidationCondition` has a third parameter, the arguments of the rule: code that calls the `validateIf` of a
  `ValidationMetadata` itself needs them.
- In a string message, `$property{name}` is a token of its own, for another property of the object. Before, it was
  `$property` followed by the text in braces.
- `@IsHexColor()`, `@IsJSON()`, `@IsBase32()` and `@IsCreditCard()` take the options of their check before the
  validation options, as the other decorators with options do, and `@IsAlpha()` and `@IsAlphanumeric()` take them after
  the locale: `@IsJSON({ each: true })` becomes `@IsJSON(undefined, { each: true })`, and
  `@IsAlpha('it-IT', { each: true })` becomes `@IsAlpha('it-IT', undefined, { each: true })`. TypeScript refuses the
  earlier calls. JavaScript lets them through, and the validation options are lost.
- `@IsRgbColor()` and `isRgbColor` take options instead of a boolean: `@IsRgbColor(false)` becomes
  `@IsRgbColor({ includePercentValues: false })`. A boolean makes the decorator throw a `TypeError`.
- Three settings that never worked no longer compile: the locale `es-AR` of `@IsAlpha()` and `@IsAlphanumeric()`, for
  which validator.js throws; the locales `es-AR`, `he` and `sk-SK` of `@IsNumberString()`, whose decimal separator it
  does not know, so that `1n5` passed; and `max_allowed_length: false` of `@IsUrl()`, which failed every URL:
  `validate_length: false` lifts the limit. With `exactOptionalPropertyTypes`, an option of a check cannot be
  `undefined` either, as the other options of the package: leave it out.
- `isInstance` is a type guard: where it returns `true`, TypeScript takes the value for an instance of the class. It
  throws a `TypeError` for a class that is `undefined`, instead of returning `false` (typestack/class-validator#2233).
- `ValidationMetadata.constraintCls` can be an arrow function that returns the constraint class, as its decorator got
  it.

#### Validation

- A rule with `each: true`, `@ValidateNested({ each: true })` included, needs an array, a Set or a Map: any other value
  fails with the key `isArray`, as in `tags must be an array`. Before, it was checked as one value, so that `"abc"`
  passed `@IsString({ each: true })`, and `{}` every rule with `each`. The values of a plain object take
  `each: 'record'`, which refuses anything else with the key `isObject`, as in `votes must be an object`
  (typestack/class-validator#1858, typestack/class-validator#1597).
- `@ValidateNested()` without `each` takes one object. It refuses an array, a Set and a Map, whose items it used to
  validate: `[]` no longer passes for an object. With `each`, it refuses an array inside the array. The message of
  `nestedValidation` is `author must be an object`, or `tags[2] must be an object` for an item
  (typestack/class-validator#2480, typestack/class-validator#1033, typestack/class-validator#306,
  typestack/class-validator#1399, typestack/class-validator#2264).
- `@ValidateNested()` requires its value, as the other rules do: a missing object fails with
  `address must be an object`, unless `@IsOptional()`, another condition or a skip option lets it be missing, and with
  `each` a missing collection fails with the key `isArray`. `@IsDefined()` next to it is no longer needed. In a
  validation with groups, a `@ValidateNested()` without groups of its own does not require the object
  (typestack/class-validator#717, typestack/class-validator#1082).
- The conditions of a property, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()` and `@ValidateIf()`, come from the
  nearest class that has a rule on it. A subclass that decorates an inherited optional property makes it required,
  unless it repeats the condition, and so does a subclass of a `PartialType`: before, the condition of the parent held
  even next to the `@IsDefined()` of the subclass. The other rules of the parent still apply
  (typestack/class-validator#1267, typestack/class-validator#1201, typestack/class-validator#748,
  typestack/class-validator#2641, typestack/class-validator#2609, typestack/class-validator#1492).
- The failures of the items of a collection are no longer in the `constraints` of the property. Each item that fails has
  an error among its `children`, with the position or the key of the item as `property`, as the errors of nested objects
  always had, and `toString()` and the paths of `toStandardSchema()` name it. The default messages name the item,
  `tags[1] must be a string`, instead of `each value in tags must be a string` (typestack/class-validator#567,
  typestack/class-validator#2235, typestack/class-validator#1946).
- After 1,000 failed values, the limit of the new `maxErrors` option, the validation looks at no more items, and reports
  no more unknown properties. The rules of `@ValidateObject()` that read a value left unchecked do not run.
- The rules about a value run before those with `each`, about its items, wherever they are written.
- The skip options, such as `skipMissingProperties`, are about properties: an item of `@ValidateNested({ each: true })`
  that is `null` or `undefined` fails. Before, they skipped it, and an `undefined` item always passed.
- Every collection whose items have rules is a level of `maxDepth`: before, only those of `@ValidateNested()` were.
- A condition that returns a promise makes the validation throw a `TypeError`. Before, any promise counted as `true`.

#### Checks

- `isRgbColor` and `@IsRgbColor()` accept percentages, as in `rgb(5%,5%,5%)`, unless `includePercentValues` is `false`,
  as validator.js does. Before, they refused them unless it was `true`.
- `isObject` and `isNotEmptyObject`, and so `@IsObject()` and `@IsNotEmptyObject()`, refuse functions
  (typestack/class-validator#2515, typestack/class-validator#2684).
- `@IsEnum()` throws a `TypeError` when the class is defined if it gets an array: use `@IsIn()`. Before, the items of
  the array were its values. For `undefined`, as a cycle of imports can leave an enum, the error now says what to do
  (typestack/class-validator#2558).
- `@IsInstance()` throws a `TypeError` when the class is defined if it gets no class, and so do `ValidateBy` and
  `registerDecorator` if their `validator` is `undefined`. Before, every value failed `@IsInstance()`, and the rule of
  the other two never ran.

#### JSON Schema

- `required` follows validation: the properties with `@ValidateNested()` or with a rule that has `each` are in it,
  unless a condition or the groups say otherwise. Without a `@Type`, the value of `@ValidateNested()`, or each of its
  items, is described as an object, where it had no description.
- A rule with `each: 'record'` describes a record, no longer the `collection: Object` of class-transformer's `@Type`:
  with `each: true` such a property is described as an array.

#### Mapped types

- `IntersectionType` refuses classes that disagree on whether the items of a property that they share may be missing, as
  it does for the property itself.

### Added

- The `context` option of the validation, for what the application knows during a call, such as the user of the request,
  a transaction or a language: the validators, the messages and the conditions receive it as `args.context`, and the
  errors never hold it (typestack/class-validator#677, typestack/class-validator#613, typestack/class-validator#76,
  typestack/class-validator#1321, typestack/class-validator#2623, typestack/class-validator#631,
  typestack/class-validator#685).
- The conditions of `@ValidateIf()` and of the `validateIf` option receive the arguments of the rule as their third
  parameter, with the `root` of the validation (typestack/class-validator#1469, typestack/class-validator#2415).
- `ValidationArguments.key`, the position or the key of the item that a rule with `each` checks.
- The `validationError.constraintValues` option, which adds the constraints of the failed rules to the errors, as
  `ValidationError.constraintValues`, for clients that write texts of their own (typestack/class-validator#777,
  typestack/class-validator#382, typestack/class-validator#2070).
- The `propertyPath` option, which gives the keys that lead to a property for the client, such as those of the
  `@Expose()` of class-transformer: the errors, the messages and the issues of `toStandardSchema()` follow the document
  that the client sent. With it comes the `$property{name}` token, for the name of another property
  (typestack/class-validator#220, typestack/class-validator#1273, typestack/class-transformer#1705).
- The `maxErrors` option, which bounds the errors of a value sent to fail everywhere, and the work of the synchronous
  rules on its items.
- `@AllowIf()`, which says when a property may be there: when its condition returns `false`, the `whitelist` option
  removes the property, or reports it with `forbidNonWhitelisted`, where `@ValidateIf()` leaves it in the object,
  unchecked. With it comes the `ALLOW_IF` key (typestack/class-validator#1489, typestack/class-validator#2606,
  typestack/class-validator#1424).
- `@ValidateNested({ whitelist: false })`, which keeps the unknown properties of one nested object, and the
  `ValidateNestedOptions` type (typestack/class-validator#1486, typestack/class-validator#1090).
- The `properties` option, which runs the rules of some properties only, given as a list or as a function
  (typestack/class-validator#336).
- The options of validator.js that the decorators and the functions did not take: `require_hashtag` of `@IsHexColor()`,
  `allow_primitives` and `allow_any_value` of `@IsJSON()`, `crockford` of `@IsBase32()`, `provider` of
  `@IsCreditCard()`, `allowSpaces` of `@IsRgbColor()`, and `ignore` of `@IsAlpha()` and `@IsAlphanumeric()`. The schemas
  follow them (typestack/class-validator#2566, typestack/class-validator#297, typestack/class-validator#1842).
- Lists of locales for `@IsMobilePhone()`, as in `@IsMobilePhone(['it-IT', 'fr-FR'])`, and of regions for
  `@IsPhoneNumber()`, as in `@IsPhoneNumber(['US', 'PR'])`: a number of any of them passes. The locale of
  `@IsMobilePhone()` can also be `'any'` (typestack/class-validator#2489, typestack/class-validator#2604,
  typestack/class-validator#2492, typestack/class-validator#2493, typestack/class-validator#2637).
- Arrow functions for the classes and the enums that a cycle of imports leaves undefined, called when the rule is first
  used: `@IsEnum(() => Role)`, `@IsInstance(() => Team)`, `@Validate(() => IsUnique)`,
  `@ValidateObject(() => IsUnique)`, and the `validator` of `ValidateBy` and `registerDecorator`
  (typestack/class-validator#936, typestack/class-validator#1628, typestack/class-validator#1189).
- `@IsBigInt()`, `isBigInt` and `IS_BIG_INT`, for a `bigint`, which `@IsInt()` and `@IsNumber()` still refuse. `@Min()`,
  `@Max()`, `@IsPositive()`, `@IsNegative()` and `@IsDivisibleBy()`, with their functions, take a `bigint` as the value
  and as the limit, next to numbers: before, a `bigint` failed them. `$value` writes one in the messages, and the
  schemas describe it as the string of digits that class-transformer reads and writes (typestack/class-validator#1255).
- `@NotMatches()` and `notMatches`, for a string that must not match a pattern (typestack/class-validator#1551).
- `@IsIPRange()`, `@IsSlug()`, `@IsLuhnNumber()`, `@IsVAT()`, `@IsIMEI()`, `@IsULID()`, `@IsTime()`, `@IsISO15924()`,
  `@IsAbaRouting()` and `@IsMailtoURI()`, with a function and a schema each, for checks that validator.js already had
  (typestack/class-validator#727, typestack/class-validator#2269, typestack/class-validator#2590,
  typestack/class-validator#2519, typestack/class-validator#2441, typestack/class-validator#2497).

### Changed

- Releases are published on npm straight from GitHub Actions, from a tag that the maintainer signs with an SSH key of
  their GitHub account, instead of waiting for the approval on npm that 1.0.0 went through. The release workflow refuses
  any other tag.
- The options and the locales of validator.js have types of this package, exported from the root, such as
  `IsEmailOptions` and `MobilePhoneLocale`, with a comment for what each option does and its default. Before, they were
  those of `@types/validator`, 872 kB next to every install, which could change them in a minor version
  (typestack/class-validator#2583). They have the locales that those lacked: 23 of `@IsAlpha()` and `@IsAlphanumeric()`,
  such as `ja-JP` and `hi-IN`, 18 of `@IsDecimal()`, `fr-DJ` of `@IsMobilePhone()` and `MC` of `@IsPostalCode()`.
- A name or a key longer than 100 characters is cut in the messages and in `toString()`: the client that sends a long
  one could make every message of a list repeat it. `ValidationError.property` holds it whole.
- The errors have the order of the properties and of the items, whatever settles first. Before, the error of a
  `@ValidatePromise()` property came after those of the properties that wait for nothing.

### Fixed

- `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()` and `@ValidateIf()` with `each` are about the items, as the
  option says: `@IsOptional({ each: true })` lets the `null` and `undefined` items of a list pass, those of
  `@ValidateNested({ each: true })` included, and the schemas allow `null` in the list. Before, the option was ignored
  and the condition was about the property (typestack/class-validator#1382, typestack/class-validator#2587,
  typestack/class-validator#2474).
- A Set, a Map or a plain object of another realm, such as those that `structuredClone` returns in a test of Jest, is
  the collection that it is.
- `@ValidatePromise()` waits for every thenable, such as the promise of another realm, and with `each` for each item of
  a collection.
- The `constraints` of `@IsIBAN()` hold its options, as those of the other decorators do, for the messages and for the
  converters of the schemas.
- `forbidNonWhitelisted` no longer reports a property that is `undefined`, such as a field without decorators that
  nobody sent: from target ES2022 every field of a class is a property of its instances. `whitelist` alone still removes
  it (typestack/class-validator#1538).

## [1.0.0][v1.0.0] - 2026-12-17

First release of the fork, published on npm as `@kken94/class-validator`. It brings the library to current TypeScript
and Node.js: standard decorators next to `experimentalDecorators`, ESM and CommonJS builds, and a core that is stricter
and faster. Phone numbers move to their own entry point, and the JSON Schema generation of class-validator-jsonschema
5.2.0 is folded in. See [Migrating from 0.15](#migrating-from-015) below.

### Breaking Changes

#### Package

- Node.js 22.12 or later is required, and TypeScript 5.2 or later for the type declarations. The code targets ES2022.
- The package declares its entry points in `exports`: the root, `@kken94/class-validator/phone`,
  `@kken94/class-validator/json-schema` and `@kken94/class-validator/mapped-types`, each with an ESM build for `import`
  and a CommonJS build for `require`. Deep imports such as `class-validator/cjs/...` no longer resolve, and the UMD
  bundle and the ES5 and ES2015 builds are gone.
- `IsPhoneNumber`, `isPhoneNumber` and `IS_PHONE_NUMBER` are only in `@kken94/class-validator/phone`. libphonenumber-js
  `^1.13.0` is an optional peer dependency: install it to use them.
- The rules and the container are kept on `globalThis` under `Symbol.for('@kken94/class-validator.metadata-storage.v1')`
  and `Symbol.for('@kken94/class-validator.container.v1')`, instead of the `classValidatorMetadataStorage` property and
  a container per build. They are plain data, which every copy of this major version loaded in one process shares, such
  as the ESM and the CommonJS build or two installs of 1.x, and which each copy reads and changes with code of its own.
  The original class-validator no longer shares them: its decorators and this package do not see each other's rules. A
  value of another shape under one of these keys, such as the data of another major version, makes the library throw a
  `TypeError` instead of replacing it.

#### Removed APIs

- Validation schemas: `registerSchema`, `ValidationSchema`, the `schemaName` overloads of `validate`, `validateOrReject`
  and `validateSync`, and string targets. `MetadataStorage.getTargetValidationMetadatas` lost its `targetSchema`
  parameter and is now `(target, always, strictGroups, groups?)`. `validationTypeOptions` is gone from
  `ValidationMetadata` and its arguments.
- The `Validator` class: use `validate`, `validateSync` and `validateOrReject`.
- `getFromContainer` and `isValidationOptions`. `MetadataStorage`, `ValidationMetadata` and `ConstraintMetadata` are
  exported as types only; `getMetadataStorage` stays.
- `MetadataStorage.hasValidationMetaData` and `ConstraintMetadata.instance`.
- The `enableDebugMessages` option: the library no longer writes to the console.
- The `IsMACAddress(validationOptions)` overload: use `IsMACAddress(undefined, validationOptions)`.
- `ValidationTypes.isValid`. `ValidationTypes` is a constant object with a type of the same name, instead of a class.
- The `fallback` option of `useContainer`.

#### Changed APIs

- `useContainer(container, options?)` takes an `IocContainer`, `{ get<T>(cls: ClassConstructor<T>): T | undefined }`.
  When `get` returns `undefined` or `null`, the library creates the instance itself, which replaces the `fallback`
  option; `fallbackOnErrors` stays. `useContainer(undefined)` goes back to the default. The container is asked only for
  the constraint classes of your rules, no longer for the built-in validators or the `Validator` class.
- `validationError.target` defaults to `false` for every error: root, nested and unknown value. Pass
  `{ validationError: { target: true } }` to get it back. `value` still defaults to `true`.
- `validateOrReject` rejects with a `ValidationFailedError`, an `AggregateError` whose `errors` are the
  `ValidationError` list, instead of the bare list.
- `ValidationError.toString(options?)` takes `{ decorate?, showConstraintMessages? }` instead of four positional
  parameters.
- `Function` is replaced by `ClassConstructor` and `AnyClass` in the public types: the target of `@ValidatorConstraint`,
  the `constraintClass` of `@Validate`, the `validator` of `registerDecorator`, `ValidationMetadata.target` and
  `constraintCls`, `ConstraintMetadata.target`, and the methods of `MetadataStorage`.
- `ValidatorConstraintInterface`: the `validationArguments` parameter of `validate` and `defaultMessage` is required,
  and `ValidationArguments` takes a type parameter for `object`. Implementations that declare fewer parameters still
  conform.
- The decorator factories return `MemberDecorator` instead of `PropertyDecorator`. A wrapper typed `PropertyDecorator`
  still compiles with `experimentalDecorators`, but not with standard decorators: type custom decorators as
  `MemberDecorator`.
- Custom decorators written as in 0.x,
  `(object, propertyName) => registerDecorator({ target: object.constructor, ... })`, work only with
  `experimentalDecorators`. With standard decorators TypeScript rejects them (error TS1240): build them on `ValidateBy`,
  which works with both.
- `@ValidatorConstraint` returns a `ConstraintClassDecorator`, which accepts only classes that implement
  `ValidatorConstraintInterface`, and throws a `TypeError` when it decorates a member.
- `ValidationMetadata.constraints` defaults to `[]`, `groups` to `[]` and `each` to `false`, instead of `undefined`:
  validators always receive `args.constraints` as an array.
- `ValidationMetadata` and `ConstraintMetadata` are interfaces of plain objects instead of classes.
  `getMetadataStorage()` returns the storage of the copy of the package it comes from: the ESM and the CommonJS build
  each have one, and both read and change the same rules.
- The public types have no `any` left:
  - The `value` of `ValidationArguments` and of `ValidatorConstraintInterface.validate` is `unknown`, and
    `ValidationArguments.constraints` and `ValidationMetadata.constraints` are `unknown[]`: a validator checks the value
    and the constraints before using them, or states their types with a cast, as in
    `args.constraints as [number, number]`. A constraint class may still declare the type that its `validate` expects.
  - The conditions of `@ValidateIf()` and of the `validateIf` option are `ValidationCondition`,
    `(object: object, value: unknown) => boolean`, instead of `(object: any, value: any) => boolean`: a condition
    declares the class of the object to read its properties, as in `(post: Post) => post.published`.
  - `ValidationError.value`, the `context` option and `ValidationMetadata.context` are `unknown`, and
    `ValidationError.contexts` is `Record<string, unknown>`.
  - `isObject` narrows to `object` and `isArray` to `unknown[]`, without the type parameters they had. `ArrayUnique` and
    `ArrayUniqueIdentifier` lose theirs: the identifier receives each item as `unknown`, or declares its type, as in
    `(tag: Tag) => tag.id`.
  - `ClassConstructor<T>` is `new (...args: never[]) => T` and `AnyClass` is
    `abstract new (...args: never[]) => unknown`, instead of taking `any[]` arguments. A container whose `get` takes a
    union of tokens without `Function`, such as `(new (...args: any[]) => T) | string | symbol`, no longer matches
    `IocContainer`: add `Function` to the union, as NestJS does. The containers of TypeDI and NestJS match as they are.
  - The decorators take accessors as `ClassAccessorDecoratorTarget<unknown, unknown>`, and getters and setters as
    `(this: never, ...args: never[]) => unknown`, in their standard signatures.
- The rules of validator objects, those of the built-in decorators and the inline validators of `registerDecorator` and
  `ValidateBy`, carry `metadata.validator` and `metadata.async` instead of a generated `constraintCls` with its
  `ConstraintMetadata`.
- `registerDecorator` no longer turns names equal to a validation type, such as `conditionalValidation`,
  `nestedValidation` or `isDefined`, into that type: they stay custom validations.
- `isInt` narrows to `number` instead of the wrapper type `Number`. `isEnum` takes its entity as `object`, and the
  `values` of `arrayContains` and `arrayNotContains` are `readonly unknown[]`.
- `ValidationArguments` has a `root` member: objects built by hand, such as in tests that call the `validate` of a
  constraint class, need it.

#### Validation

- A decorator on a property that a subclass declares again replaces only the same decorator of the parent: same
  property, same type, and same name or constraint class. The parent's other rules now apply too; before, any custom
  decorator in the subclass dropped every inherited custom rule of that property. The replacement holds in the
  subclasses of the subclass too, where 0.15 applied the replaced decorator again. The errors of the class's own
  properties come first; on each property, the inherited rules run before the class's own, from the root of the
  hierarchy down.
- The rules of a property run in the order their decorators are written, from the top down, with both decorator
  implementations, and their failures are listed in that order in `constraints`: with `experimentalDecorators`, 0.15 ran
  them from the bottom up. A decorator that applies others, such as `applyDecorators` of NestJS, keeps their order.
  `@IsDefined` still runs first and nested values last. The rules of `registerDecorator` run after those of the
  decorators of their property, in the order of the calls, and so do the custom decorators of `experimentalDecorators`
  that call it. With `stopAtFirstError`, an asynchronous rule is awaited before the next rule of its property starts,
  and the nested values of the property wait for its rules: no rule runs after one that failed, where 0.15 started all
  the asynchronous rules at once (typestack/class-validator#958, typestack/class-validator#2634,
  typestack/class-validator#399).
- `@IsOptional`, `@ValidateIf`, `@ValidateNested`, `@ValidatePromise` and `@Allow` without groups of their own apply
  whatever the groups of the validation. With `groups`, 0.15 skipped them: the rules of the group ran on missing
  optional values, nested values went unvalidated, and `whitelist` removed the nested and allowed properties.
  `getTargetValidationMetadatas` lists them for any groups.
- `@IsOptional()` looks at the value that a promise resolves to under `@ValidatePromise()`, as `@IsNullable()`,
  `@IsUndefinable()` and the condition of `@ValidateIf()` do, so a promise of `null` or `undefined` skips the other
  rules of its property. 0.15 looked at the property, which holds the promise, and ran the rules on `null` or
  `undefined`.
- Validation walks 64 levels of nesting at most, the object given to it included, and throws, or rejects with, a
  `ValidationDepthExceededError` past them, instead of overflowing the stack on a deeply nested value. The `maxDepth`
  option sets another limit.
- Messages write their control characters, and the characters that change the direction of text, as escapes such as `\n`
  and `\u001b`, whether they come from the template, the value or the name of the property; `$property` and the message
  of `forbidNonWhitelisted` quote the names that are not identifiers, as in `"first name"`. A value or a key sent by a
  client can no longer forge lines or colors in a log. `toString()` escapes the names and the messages too, and writes
  such names in brackets, as in `items["first name"]`. `ValidationError.property` keeps the name as it is.
- `@Validate`, `ValidateBy` and `registerDecorator` throw a `TypeError` when given a class without
  `@ValidatorConstraint`, or a value that is not a class, such as the `undefined` of a circular import. Before, the rule
  was silently ignored.
- Decorators on `static` members, on members named with a symbol, on methods and on classes throw a `TypeError` when the
  class is defined, and so do decorators on `#private` members with standard decorators. Before, they registered rules
  that never ran.
- `null`, `undefined` and primitives no longer make validation throw a `TypeError`: they give the `unknownValue` error,
  or no errors with `forbidUnknownValues: false`. A nested object without a prototype is validated as an object, which
  gives an `unknownValue` child error, instead of a `nestedValidation` error.
- `ValidationError.property` is `''` on the `unknownValue` error, instead of `undefined`. The optional fields of
  `ValidationError` are declared, not defined, so an error has only the keys that were set.
- With `forbidUnknownValues`, a class whose rules all belong to other groups, or that is validated with `strictGroups`
  and no groups, is known: it gives no errors instead of the `unknownValue` error. With `whitelist`, its properties are
  removed or reported.
- The class of an object comes from its prototype: an own `constructor` key no longer changes the rules that apply.
  NestJS's `ValidationPipe` sets such a key on string and array bodies, which therefore pass unless
  `forbidUnknownValues` is `true`: see [NestJS](README.md#nestjs) in the README.
- `validate()` rejects, instead of throwing synchronously, when a validator throws, and it rejects only after every
  asynchronous validator has settled.
- `validateSync` throws an `Error` when a validator not declared `async` returns a promise. Before, the rule passed, and
  a rejection of the promise could crash the process.
- The `async` option of `ValidateBy` is honored, so `validateSync` skips those validators.
- Only the context of a failed rule is recorded, under its key. A context that is not a plain object, such as a string,
  an array or a `Date`, is recorded as it is, where 0.15 spread it into an object of its indexes or an empty object, and
  so is a falsy one, such as `0`, which 0.15 dropped. The plain contexts of two failures with one key still merge, the
  later one winning.
- When a nested value, or an item of a nested collection, is not an object, `args.object` and `$target` refer to the
  object that holds the property instead of the class, whose message read `Function.<property>`.
- `@ValidateNested` honors its `validateIf` option, which 0.15 ignored.
- A rule with `each: true`, `@ValidateNested({ each: true })` included, also checks each value of a plain object, whose
  prototype is `Object.prototype` or `null`, as it does those of a Map, and names the errors of the values by key; it
  used to check the object itself (typestack/class-validator#1378). An instance of a class is still one value.
- `dismissDefaultMessages` also drops the message of `@ValidateNested()` for a value that is not an object, which the
  decorator used to give as its own message.

#### Checks

- `isEnum` and `@IsEnum` reject the names of the members of numeric enums, the keys of their reverse mapping. The
  message of `@IsEnum` lists only the values.
- `arrayUnique` accepts an array with a single `NaN`, and `arrayContains` and `arrayNotContains` find `NaN`.
- `isDivisibleBy` no longer truncates the divisor: `isDivisibleBy(4, 2.5)` is `false` and `isDivisibleBy(1, 0.5)` is
  `true`. `@IsDivisibleBy` throws a `RangeError` when the class is defined if the divisor is not an integer, or is zero,
  `NaN` or `Infinity`.
- `isString` and `isBoolean`, and so `@IsString` and `@IsBoolean`, reject `String` and `Boolean` objects.
- `isNumber` with `maxDecimalPlaces` counts the decimals of numbers written with an exponent: `1.5e-7` has 8, and `1e-7`
  no longer throws.
- A `Date` in a message (`$constraint1` and so on), alone or in a list such as that of `@IsIn`, prints in ISO 8601 and
  UTC, instead of `Date#toString` in the time zone of the server. In a list, `null` and `undefined` print as such
  instead of nothing, and a symbol as its description instead of throwing a `TypeError`. The default messages of
  `@MinDate` and `@MaxDate` show the date that a function constraint returns, instead of the source of the function.
- `@Matches` with an invalid string pattern throws a `SyntaxError` when the class is defined, not at validation. A
  sticky (`y`) regular expression no longer carries its `lastIndex` from one validation to the next.
- `isTimeZone` and `@IsTimeZone` reject offsets from UTC, such as `+01:00`, also written with U+2212 MINUS SIGN, which
  Node.js 22 and later accept as time zones without rules.
- `isLatitude`, `isLongitude` and their decorators accept every finite number in range, such as `1e-7`, which they
  rejected, and check a string on its own: `isLongitude` no longer accepts a leading blank or a closing parenthesis, nor
  `isLatitude` an opening one.

#### JSON Schema, for users of class-validator-jsonschema 5.2.0

- Import from `@kken94/class-validator/json-schema`. It has no dependencies, where 5.2.0 needed lodash.groupby,
  lodash.merge, openapi3-ts, reflect-metadata and tslib. It does not import reflect-metadata: to read the declared types
  of properties, load a `Reflect.getMetadata` polyfill yourself and compile with `experimentalDecorators` and
  `emitDecoratorMetadata`.
- The output is JSON Schema 2020-12, the dialect of OpenAPI 3.1, instead of OpenAPI 3.0:
  - `$defs`, with `refPointerPrefix` defaulting to `'#/$defs/'` instead of `'#/definitions/'`;
  - `type: 'null'` instead of `nullable`;
  - `const` for `@Equals`, and `contains` for `@ArrayContains`;
  - standard formats only: `url` becomes `uri`; `credit-card`, `currency`, `isbn`, `isin` and `mobile-phone` are gone;
    base64 becomes `contentEncoding` and JSON `contentMediaType`.
- `validationMetadataArrayToSchemas` is removed, and so are the deep imports such as `getMetadataSchema`, `IOptions` and
  `defaultOptions`. The entry exports `defaultConverters` and the types, with `SchemaConverters` for `ISchemaConverters`
  and `JsonSchemaOptions` for `IOptions`. The `classValidatorMetadataStorage` option is gone: the store is read at each
  call. The options no longer extend `ValidatorOptions`; of those, only `skipMissingProperties`, `groups`, `always` and
  `strictGroups` are read.
- A converter receives a third argument, a context with `target` and `schemaOf`. Converters are chosen by rule name,
  then by `@ValidatorConstraint` name, then by validation type. `defaultConverters` is frozen: replace converters
  through `additionalConverters`.
- `required` follows validation: `@Allow`, `@ValidateNested`, `@ValidatePromise`, `@IsEmpty`, `@ValidateIf`, the rules
  with `validateIf`, and the rules of a property with `@IsOptional` no longer make it required. `@IsOptional` and
  `skipMissingProperties` also allow `null`.
- `targetConstructorToSchema` declares `"$schema": "https://json-schema.org/draft/2020-12/schema"` at its root, which a
  `@JSONSchema` on the class can replace. The default class of Ajv refuses such a schema: use `Ajv2020` of
  `ajv/dist/2020`. The schemas of `validationMetadatasToSchemas` declare no dialect.
- `@IsDate`, `@MinDate` and `@MaxDate` give `format: 'date-time'`, the strings that class-transformer turns into dates,
  instead of a date or a date-time.
- A class-level `@JSONSchema` no longer applies to subclasses, and a subclass without rules of its own gets its own
  schema. Two classes with the same name, or an anonymous class that needs a `$ref`, throw a `TypeError` instead of
  merging silently; `validationMetadatasToSchemas` without the `classes` option suggests it. A failing converter or
  `@JSONSchema` function is rethrown as an `Error` that names the class and the property, with the original error as its
  `cause`, and so is the `TypeError` of a class that a rule of another class reaches.
- `@Exclude` and `@Expose` with `toClassOnly` or `toPlainOnly` follow the new `direction` option, `'input'` by default:
  a property excluded with `toPlainOnly` stays in request schemas. Pass `direction: 'output'` for responses. As in
  class-transformer, a property is left out when its class or an ancestor excludes it in the direction of the schema,
  and takes the name of the nearest `@Expose` that applies there.
- With `each`, a Map is described as an object with `additionalProperties`, and a Set as an array with `uniqueItems`.
  Built-in classes such as `Date` get their JSON shape instead of a `$ref`. class-transformer discriminators give a
  `oneOf` with a `discriminator`. Nested classes are collected into the result.
- Some schemas follow validator.js more closely: `@Contains` escapes its seed, and `@Matches` drops the patterns it
  cannot express, those with the flags `i`, `m` or `s`. `@IsHexColor`, `@IsNumberString`, `@IsBooleanString`,
  `@IsDateString`, `@IsIP` and `@IsEnum` changed their schemas, and `@IsNotEmpty` no longer forces `type: 'string'`.
  `@IsPort` gives the range from 0 to 65535. `@IsEmail` and `@IsFQDN` leave out their format when their options accept
  more than it, such as `allow_display_name`. A custom rule on a property declared as `Object`, which TypeScript also
  declares for unions, interfaces, `unknown` and `any`, describes nothing instead of an object.

### Added

- Support for standard decorators, from TypeScript 5.2, next to `experimentalDecorators`. Every decorator works in both.
  With standard decorators, fields, `accessor` fields, getters and setters can be decorated, and the rules of a class
  exist once its decorators have run: its static blocks see them, a class decorator does not. The errors of accessors,
  getters and setters come before those of the other fields. The library defines `Symbol.metadata` when the runtime
  lacks it, and a decorator that gets no metadata throws a `TypeError` that says so.
- `@kken94/class-validator/json-schema`: the JSON Schema generation of class-validator-jsonschema 5.2.0, rewritten
  without dependencies, with the `direction` option for `@Exclude` and `@Expose`.
- `ValidationFailedError`, and the `MemberDecorator`, `ConstraintClassDecorator`, `IocContainer`, `ClassConstructor` and
  `AnyClass` types.
- `@IsNullable()` and `@IsUndefinable()`, which skip the other rules of a property for `null` only, or for `undefined`
  only. `@IsOptional()` keeps skipping them for both (typestack/class-validator#491). In JSON Schema, `@IsNullable()`
  allows `null` and keeps the property required, and `@IsUndefinable()` makes it optional.
- The `maxDepth` option and `ValidationDepthExceededError`, a `RangeError` with the `maxDepth` that the value went past.
- `MetadataStorage.getTargets()`, which lists the classes that have rules of their own in the storage.
- `toStandardSchema()`, which makes a class a [Standard Schema](https://standardschema.dev) validator for the libraries
  that accept one, and the `StandardSchemaV1` and `StandardSchemaOptions` types.
- The `ValidationCondition` type, of the conditions of `@ValidateIf()` and of the `validateIf` option.
- `instanceof ValidationError`, `instanceof ValidationFailedError` and `instanceof ValidationDepthExceededError`
  recognize the errors of both builds, for an application that loads the ESM and the CommonJS build together.
- `@ValidateObject()`, for the rules of a whole object: they run after the rules of its properties, once these passed,
  and report their failures on the object, as an error whose `property` is `''`, or on a property they name
  (typestack/class-validator#182). With it come the `VALIDATE_OBJECT` key, the `ObjectValidator`,
  `ObjectValidationOptions` and `ObjectDecorator` types, and `MetadataStorage.getTargetObjectValidationMetadatas()`,
  which lists the object rules of a class.
- The `messages` option, which gives the message of every failure whose decorator gives none, for translations or a
  house style, and the `MessageArguments` type (typestack/class-validator#169).
- `@EqualsProperty()`, which checks that a property equals another property of the same object, such as a password
  confirmation, and its key `EQUALS_PROPERTY` (typestack/class-validator#486).
- `ValidationArguments.root`, the object the validation started from, for the rules of the objects nested in it
  (typestack/class-validator#1431).
- `@kken94/class-validator/mapped-types`: `PartialType`, `PickType`, `OmitType` and `IntersectionType`, which make a
  class from others with their rules, their `@JSONSchema()` annotations and, when @kken94/class-transformer is loaded,
  its decorators, as `@nestjs/mapped-types` does for the original packages, with the `MappedType`, `FieldsOf` and
  `PartialTypeOptions` types; and the `AbstractClass` type. The new class takes the strategy that `@Expose()` or
  `@Exclude()` gives the class, also when an ancestor of the class carries it.
- JSON Schema: the `namingPolicy` option, which names the properties as class-transformer's option of the same name
  writes them; records, the properties whose `@Type` of class-transformer has `collection: Object`, described as objects
  whose `additionalProperties` are their values; and the properties that class-transformer's `@Expose({ path })` nests,
  described at their place.

### Changed

- validator.js is updated to 13.15.35, and tests pin the fixes of two of its advisories, which 0.14.3 and 0.14.4 took
  in: GHSA-9965-vmph-33xx, through which `@IsUrl` accepted a script URL hidden before an `@`, as in
  `javascript:alert(1)@example.com`, and GHSA-vghf-hv5q-vc2g, through which `@Length`, `@MinLength` and `@MaxLength`
  left every variation selector out of the length. `@IsUrl` now also rejects such a URL when its script is
  percent-encoded.
- A validation looks up the rules of each class once, however many of its instances it meets, such as the items of an
  array.
- The built-in decorators no longer create a class and a container lookup for each rule. The rules of the ancestors of a
  class come from its prototype chain, instead of a test of every class that has rules. The default container keeps its
  instances in a `Map`. `@Matches` compiles a string pattern once, `arrayUnique` uses a `Set`, and the tokens of a
  message are replaced in one pass.
- The package ships no source maps.
- Development needs Node.js `^22.22.1 || >=24` and uses TypeScript 6.0, Jest 30, ESLint 10 with its recommended rules
  and the strict type-checked rules of typescript-eslint, Prettier 3, husky 9 and lint-staged 17. The tests run with
  both decorator implementations, in a random order and in a time zone behind UTC, and CI runs them on Node.js 22.12.0
  and on the newest 22, 24 and 26, and with libphonenumber-js 1.13.0, the oldest version of the peer dependency. CI also
  installs the packed package in an empty project, compiles the README examples against it with TypeScript 5.2, 6.0 and
  7, and loads every entry on Node.js 22.12.0, Bun and Deno.
- `npm run bench` compares the speed of validation with the previous release, which it fetches from npm into a temporary
  folder, and property tests check with fast-check that the string checks answer as validator.js does.
- Commits run secretlint, Prettier and ESLint on the staged files, and commitlint on the message. CI also audits the
  production dependencies, their licenses and the oldest version of the peer dependency, checks the TSDoc comments with
  TypeDoc and the unused code with Knip, keeps the browser bundle of each entry and the tarball within a size budget,
  and lints the GitHub Actions files with actionlint and zizmor.
- Releases are staged on npm from GitHub Actions with trusted publishing and provenance, and published once the
  maintainer approves them with two-factor authentication. Each GitHub release carries the tarball, its SBOM in
  CycloneDX format and their SHA-256 checksums. The release and the package checks pack the tarball with one script,
  which leaves out of its package.json the install scripts, such as `prepare`, that npm warns about when the
  allowScripts of a project does not cover them: as in 0.15.1, the package has none.

### Fixed

- The tokens of a message are replaced in one pass, so a value that contains a token, such as `$property`, no longer
  changes the message.
- `isNotEmptyObject` no longer throws on objects without a prototype.
- `isPostalCode`, `isIdentityCard` and their decorators accept the codes of any locale when none is given, as with
  `'any'`, instead of throwing `Invalid locale 'undefined'`.
- Cyclic object graphs no longer overflow the stack: an object that refers back to an object of the path being validated
  is not validated again.
- A `null` key in a nested Map no longer makes validation throw.
- An own `__proto__` key no longer passes the whitelist.
- The asynchronous validators of `@ValidatePromise` properties are awaited.
- `useContainer` applies to both builds.
- `toString()` lists the nested failures of a property that has failed constraints of its own, which it dropped.
- The message of `@Length` names the bound that the value breaks, counting characters as the check does: with `each`,
  the bound of the first item that fails, instead of one chosen by the size of the collection, and a surrogate pair
  counts once (typestack/class-validator#2692, typestack/class-validator#2696). A value that is not a string, such as an
  array without `each`, `0` or `false`, breaks no bound: its message names both, or the lower one when the value is
  missing, `undefined` or `null`.
- The documentation of the `always` option of the validation says what it does: with `groups`, it also applies the rules
  without groups, while a rule with groups still needs one of them or `always: true` of its own.
- The documentation and the default message of `@IsMilitaryTime` name both formats that it accepts: the message ends
  with `in the format HH:MM or HHMM`.
- `toString()` writes an error about the object itself at the root, such as the `unknownValue` error, as
  `the object has failed the following constraints`, instead of naming an empty property.

### Migrating from 0.15

1. Install `@kken94/class-validator` in place of `class-validator`, and change your imports from `class-validator` to
   `@kken94/class-validator`. Libraries built on the original package keep using it: see
   [Installation](README.md#installation). With NestJS, pass this package to `ValidationPipe`: see
   [NestJS](README.md#nestjs).
2. If you use `@IsPhoneNumber` or `isPhoneNumber`, install libphonenumber-js and import them from
   `@kken94/class-validator/phone`.
3. Replace the removed APIs:

   | 0.15                                                  | 1.0                                                                         |
   | ----------------------------------------------------- | --------------------------------------------------------------------------- |
   | `new Validator().validate(object)`                    | `validate(object)`                                                          |
   | `registerSchema(schema)` and `validate(name, object)` | classes with decorators, or `registerDecorator` for classes you cannot edit |
   | `getFromContainer(MetadataStorage)`                   | `getMetadataStorage()`                                                      |
   | `useContainer(container, { fallback: true })`         | `useContainer(container)`: `undefined` and `null` results fall back         |
   | `error.toString(true, false, '', true)`               | `error.toString({ decorate: true, showConstraintMessages: true })`          |
   | `IsMACAddress(validationOptions)`                     | `IsMACAddress(undefined, validationOptions)`                                |
   | `ValidationTypes.isValid(type)`                       | `Object.values<string>(ValidationTypes).includes(type)`                     |
   | `enableDebugMessages: true`                           | nothing: the library no longer logs                                         |

4. Catch the rejection of `validateOrReject` as a `ValidationFailedError` and read its `errors`, instead of treating it
   as the list.
5. If you read `error.target`, pass `{ validationError: { target: true } }`.
6. Give `@ValidatorConstraint` to every class used with `@Validate`, `ValidateBy` or `registerDecorator`, and check for
   circular imports that make such a class `undefined`: both now throw when the class is defined.
7. Check the subclasses that decorate a property of their parent: the parent's rules now apply, except the same
   decorator, which the subclass replaces, also for its own subclasses. Remove the rules of the parent that should not
   apply to the subclass.
8. Move decorators off `static` members, members named with a symbol, methods and classes.
9. Type your custom decorators as `MemberDecorator`, and build them on `ValidateBy` if you move to standard decorators.
10. With a service container, register the constraint classes that need injection, and pass `fallbackOnErrors: true` if
    it throws for the others: TypeDI throws for classes without `@Service()`, and NestJS for classes that are not
    providers.
11. Review the checks that changed: boxed strings and booleans, the names of numeric enums, `@IsDivisibleBy` with a
    divisor that is not an integer, `@ValidateNested` with `validateIf`, which now applies, messages that print dates or
    the `$target` of nested values, offsets in `@IsTimeZone`, and the numbers with an exponent and the strings with
    blanks or parentheses in `@IsLatitude` and `@IsLongitude`. validator.js also changed checks between 13.15.22, the
    version that 0.15 required, and 13.15.35: `@IsPassportNumber('MX')` takes a letter and 8 digits instead of 10 or 11
    digits, `@IsIBAN` takes more Iranian IBANs, `@IsTaxId('pt-BR')` takes a formatted CPF, such as `529.982.247-25`, and
    the alphanumeric CNPJ, `@IsMobilePhone('fr-DJ')` and `@IsPostalCode('MC')` take the numbers of Djibouti and the
    postal codes of Monaco, and `@IsUrl` rejects a script hidden before an `@` when it is percent-encoded.
12. With class-validator-jsonschema, import from `@kken94/class-validator/json-schema`, uninstall it, and read the JSON
    Schema changes above: references move from `#/definitions/` to `#/$defs/`, so pass `refPointerPrefix` for OpenAPI
    documents. Validate the schemas of `targetConstructorToSchema` with `Ajv2020`, since they declare JSON Schema
    2020-12, and expect `format: 'date-time'` for `Date` properties. Helpers that make classes with one name, such as
    the mapped types or a generic `Paginated(Item)`, make `validationMetadatasToSchemas()` without `classes` throw a
    `TypeError`, since two schemas cannot share a name: pass the classes of your requests and responses in `classes`,
    which collects the classes they refer to, instead of generating every class and deleting the ones you do not need. A
    class that reaches two classes of one name still throws: give each a class of its own, as in
    `class UserName extends PickType(User, ['name']) {}`.
13. To move to standard decorators, remove `experimentalDecorators` from `tsconfig.json`, give an initializer to the
    fields that a subclass declares again (`override password = '';`), and pass the `classes` option to
    `validationMetadatasToSchemas`.
14. Read the decorators of each property from the top down: that is now the order their rules run in, and the order of
    the keys of `constraints`. With `stopAtFirstError`, put the cheap checks first and the costly asynchronous ones,
    such as lookups in a database, last: they no longer run for values that an earlier rule rejected. Custom decorators
    of `experimentalDecorators` that call `registerDecorator` run after the built-in decorators of their property: build
    them on `ValidateBy` to keep them in place.
15. With `groups`, check the properties with `@IsOptional`, `@ValidateIf`, `@ValidateNested`, `@ValidatePromise` or
    `@Allow` and no groups of their own: they now apply to every group, so optional properties stay optional, nested
    values are validated, and `whitelist` keeps those properties. Give them groups to limit them.
16. Catch `ValidationDepthExceededError` where you validate input, and answer it as a bad request; pass `maxDepth` for
    data nested deeper than 64 levels.
17. Tests that compare messages, or the output of `toString()`, with names that are not identifiers or with control
    characters see them quoted and escaped. Read `error.property` for the raw name.
18. Check the code that reads what a validator, a condition or an error receives, now typed `unknown`: the `value` and
    the `constraints` of `ValidationArguments`, the parameters of the conditions of `@ValidateIf()` and `validateIf`,
    and the `value` and `contexts` of `ValidationError`. Check their types, or declare them, as in
    `(post: Post) => post.published` and `args.constraints as [number, number]`, and drop the type parameters of
    `isObject`, `isArray` and `ArrayUnique`. Code that builds `ValidationArguments` itself, such as a test that calls
    the `validate` of a constraint class, adds `root`. A `context` that is not a plain object, such as an error code
    given as a string, is now in `contexts` as it is.
19. `@nestjs/mapped-types` copies no rules of this package: import `PartialType`, `PickType`, `OmitType` and
    `IntersectionType` from `@kken94/class-validator/mapped-types`. Their classes do not keep the methods of the classes
    they come from, and `IntersectionType` keeps the initial value of the last class that gives one, not the first.
20. Check the rules with `each` on properties that can hold a plain object: they now check its values. Add `@IsArray()`
    where only an array is allowed.
21. Check the properties with both `@ValidatePromise()` and `@IsOptional()`: a promise of `null` or `undefined` now
    skips their rules. To keep checking such a promise, replace `@IsOptional()` with a `@ValidateIf()` that reads the
    property, which holds the promise, as in `@ValidateIf((order: Order) => order.quantity != null)`. The JSON Schema of
    the property then no longer allows `null`, since a schema cannot hold that condition (see
    [Limits](README.md#limits)): allow it again with `@JSONSchema()`, as in `@JSONSchema({ type: ['number', 'null'] })`.

## [0.15.1](https://github.com/typestack/class-validator/compare/v0.14.4...v0.15.1) (2026-02-26)

### BREAKING CHANGES

- Added options argument to IsIBAN validator ([#2618](https://github.com/typestack/class-validator/pull/2618)), which
  breaks any existing usage of this decorator that pass an argument to the decorator, e.g.
  `@IsIBAN({forbidUnknownValues: false})`

### Fixed

- Updated lockfile to patch vulnerabilities ([#2669](https://github.com/typestack/class-validator/pull/2669))
- Fixed a small grammatical error in the docs ([#2596](https://github.com/typestack/class-validator/pull/2596))

### Added

- Added `validateIf` option to all validators, providing a lot more flexibility in using conditional validation
  ([#1579](https://github.com/typestack/class-validator/pull/1579))
- Added IsISO31661Numeric validator for country codes ([#2657](https://github.com/typestack/class-validator/pull/2657))
- Added IsISO6391 validator for language codes ([#2626](https://github.com/typestack/class-validator/pull/2626))
- Added more versions to IsUUID validator options. ([#2647](https://github.com/typestack/class-validator/pull/2647))
-

## [0.14.4](https://github.com/typestack/class-validator/compare/v0.14.3...v0.14.4) (2026-02-25)

- Updated validator.js to 13.15.22 ([#2649](https://github.com/typestack/class-validator/pull/2649))

## [0.14.3](https://github.com/typestack/class-validator/compare/v0.14.1...v0.14.3) (2025-11-24)

- Fixed a vulnerability by bumping validator.js ([#2638](https://github.com/typestack/class-validator/pull/2638) by
  [@weikangchia](https://github.com/weikangchia))

## [0.14.2](https://github.com/typestack/class-validator/compare/v0.14.1...v0.14.2) (2025-05-02)

### Fixed

- Fixed an issue where `forbidUnknownValues` did not default to `true` when `validatorOptions` was undefined.
  ([#2196](https://github.com/typestack/class-validator/pull/2196) by [@cduff](https://github.com/cduff))
- Fixed the `ValidationMetadata.name` property to work correctly with the `@IsOptional` decorator.
  ([#2044](https://github.com/typestack/class-validator/pull/2044) by [@Clashsoft](https://github.com/Clashsoft))
- Updated the Codecov configuration for continuous integration.
  ([#2556](https://github.com/typestack/class-validator/pull/2556) by [@haiweilian](https://github.com/haiweilian))
- Fixed an issue where options were not passed correctly to the `@IsBase64` decorator.
  ([#2549](https://github.com/typestack/class-validator/pull/2549) by [@aseyfpour](https://github.com/aseyfpour))
- Fixed argument handling for the `isBase64` function. ([#2574](https://github.com/typestack/class-validator/pull/2574)
  by [@braaar](https://github.com/braaar))

## [0.14.1](https://github.com/typestack/class-validator/compare/v0.14.0...v0.14.1) (2024-01-12)

### Added

- allow specifying options for `@IsBase64` decorator ([#1845](https://github.com/typestack/class-validator/issues/1845))
  , closes [#1013](https://github.com/typestack/class-validator/issues/1013)
- use official type for version in `@IsUUID` decorator
  ([#1846](https://github.com/typestack/class-validator/issues/1846)) , closes
  [#1497](https://github.com/typestack/class-validator/issues/1497)
- update `@IsPhoneNumber` decorator to use max dataset
  ([#1857](https://github.com/typestack/class-validator/issues/1857))

### Fixed

- fail for non-array constraint in `@IsIn` decorator ([#1844](https://github.com/typestack/class-validator/issues/1844))
  , closes [#1693](https://github.com/typestack/class-validator/issues/1693)
- allow number and boolean values in validation message "$value" tokens
  ([#1467](https://github.com/typestack/class-validator/issues/1467)) , closes
  [#921](https://github.com/typestack/class-validator/issues/921),
  [#1046](https://github.com/typestack/class-validator/issues/1046)
- read nullable option in `@IsNotEmptyObject` decorator correctly
  ([#1555](https://github.com/typestack/class-validator/issues/1555)) , closes
  [#1554](https://github.com/typestack/class-validator/issues/1554)

### Changed

- update `libphonenumber-js` to `^1.10.53` from `^1.10.14`
- update various dev-dependencies

## [0.14.0](https://github.com/typestack/class-validator/compare/v0.13.2...v0.14.0) (2022-12-09)

### Added

- add `@IsTimeZone` decorator to check if given string is valid IANA time zone
- add `@IsISO4217CurrencyCode` decorator to check if the string is an ISO 4217 currency code
- add `@IsStrongPassword` decorator to check if given password matches specific complexity criteria
- add `@IsBase58` decorator to check if a string is base58 encoded
- add `@IsTaxId` decorator to check if a given string is a valid tax ID in a given locale
- add support for passing function as date generator in `@MinDate` and `@MaxDate` decorators
- add option to print constraint error message instead of constraint type in validation error
- improve decorator metadata lookup performance
- return possible values in error message for `@IsEnum` decorator

### Fixed

- re-added `@types/validator` as dependency
- fix error generation when using `@NestedValidation`
- pass validation options correctly to validator in `@IsDateString` decorator
- support passing `Symbol` as parameter in error message generation
- specify supported locales for `@IsAlphanumeric` decorator
- correctly assign decorator name in metadata instead of loosing it
- fix various spelling errors in documentation
- fix various spelling errors and inconsistencies in JSDoc for decorators

### Changed

- enable `forbidUnknownValues` option by default
- remove documentation about deprecated schema based validation and added warning
- update warning message logged about missing decorator metadata
- update `libphonenumber-js` to `^1.10.14` from `^1.9.43`
- update various dev-dependencies

### BREAKING CHANGES

**`forbidUnknownValues` option is enabled by default**

From this release the `forbidUnknownValues` is enabled by default. This is the desired behavior for majority of
use-cases, but this change may break validation for some. The two scenarios that results in failed validation:

- when attempting to validate a class instance without metadata for it
- when using group validation and the specified validation group results in zero validation applied

The old behavior can be restored via specifying `forbidUnknownValues: false` option when calling the validate functions.

For more details see [PR #1798](https://github.com/typestack/class-validator/pull/1798) and
[#1422 (comment)](https://github.com/typestack/class-validator/issues/1422#issuecomment-1317953863).

**`@NestedValidation` decorator correctly assigns validation errors**

Until now the errors from a nested validation in some cases were incorrectly assigned to the parent instead of the child
being validated. Now the validation errors are correctly assigned.

For more details see [#679](https://github.com/typestack/class-validator/issues/679).

## [0.13.2](https://github.com/typestack/class-validator/compare/v0.13.1...v0.13.2) (2021-11-20)

> **NOTE:** This version fixes a security vulnerability allowing denial of service attacks with a specially crafted
> request payload. Please update as soon as possible.

### Fixed

- switched to use `Array.isArray` in array checks from `instanceof` operator

### Changed

- `libphonenumber-js` package updated to `1.9.43` from `1.9.7`
- `validator` package updated to `13.5.2` from `13.5.2`
- various dev-dependencies updated

## [0.13.1](https://github.com/typestack/class-validator/compare/v0.13.0...v0.13.1) (2021-01-14)

### Added

- optional mather function has been added to the `ArrayUnique` decorator

### Fixed

- a typo was fixed in the error message generated by the `IsUUID` decorator
- calling `ValidationError.toString()` doesn't result in an error when `forbidNonWhitelisted` parameter was used
- fixed typo in error message generated by `IsIn` decorator
- the `@types/validator` package is correctly installed
- `inlineSources` option is enabled in tsconfig preventing various sourcemap errors when consuming the package

### Changed

- various dev dependencies has been updated

## [0.13.0](https://github.com/typestack/class-validator/compare/v0.12.2...v0.13.0) (2021-01-11)

### Added

- **project is restructured to allow three-shaking**
- added option to fail on first validation error (#620)
- two new validator option is added:
  - `always` - allows setting global default for `always` option for decorators
  - `strictGroups` - ignore decorators with at least one group, when `ValidatorOptions.groups` is empty

### Fixed

- the 'any' locale is allowed in the `isPostalCode` decorator (#634)
- the `IsDateString()` decorator now aliases the `IsISO8601()` decorator (#672)

### Changed

- project tooling has been updated significantly
- google-libphonenumber has been replaced with libphonenumber-js (this should have no effect on validation)
- build process generates include both ES/CommonJS and UMD variations
- various dev dependencies has been updated

## [0.12.2](https://github.com/typestack/class-validator/compare/v0.12.1...v0.12.2) (2020-04-23)

### Fixed

- move `tslib` from `peerDependencies` to `dependencies`
  ([827eff1](https://github.com/typestack/class-validator/commit/827eff1)), closes
  [#588](https://github.com/typestack/class-validator/issues/588)

## [0.12.1](https://github.com/typestack/class-validator/compare/v0.12.0...v0.12.1) (2020-04-18)

### Fixed

- apply only nested validator for ValidateNested multi-dimensional array
  ([c463be5](https://github.com/typestack/class-validator/commit/c463be5))

## [0.12.0](https://github.com/typestack/class-validator/compare/v0.11.1...v0.12.0) (2020-04-18)

### Fixed

- accept negative timezone in isDateString ([#564](https://github.com/typestack/class-validator/issues/564))
  ([2012d72](https://github.com/typestack/class-validator/commit/2012d72)), closes
  [#565](https://github.com/typestack/class-validator/issues/565)
- apply all decorators type PropertyDecorator ([#556](https://github.com/typestack/class-validator/issues/556))
  ([5fb36e3](https://github.com/typestack/class-validator/commit/5fb36e3)), closes
  [#555](https://github.com/typestack/class-validator/issues/555)
- avoiding metadataStorage from DI ([#335](https://github.com/typestack/class-validator/issues/335))
  ([b57fef4](https://github.com/typestack/class-validator/commit/b57fef4)), closes
  [#328](https://github.com/typestack/class-validator/issues/328)
  [#261](https://github.com/typestack/class-validator/issues/261)
  [#132](https://github.com/typestack/class-validator/issues/132)
- correct registerDecorator options argument ([7909ec6](https://github.com/typestack/class-validator/commit/7909ec6)),
  closes [#302](https://github.com/typestack/class-validator/issues/302)
- IsNumberString accept isNumbericOptions as argument
  ([62b993f](https://github.com/typestack/class-validator/commit/62b993f)), closes
  [#518](https://github.com/typestack/class-validator/issues/518)
  [#463](https://github.com/typestack/class-validator/issues/463)
- optional `constraints` property in ValidationError ([#465](https://github.com/typestack/class-validator/issues/465))
  ([84680ad](https://github.com/typestack/class-validator/commit/84680ad)), closes
  [#309](https://github.com/typestack/class-validator/issues/309)
- pass context to ValidationError for async validations
  ([#533](https://github.com/typestack/class-validator/issues/533))
  ([4eb1216](https://github.com/typestack/class-validator/commit/4eb1216))
- switch isLatitude & isLongitude validators ([#513](https://github.com/typestack/class-validator/issues/513))
  ([5497179](https://github.com/typestack/class-validator/commit/5497179)), closes
  [#502](https://github.com/typestack/class-validator/issues/502)
- switch isLatitude & isLongitude validators ([#537](https://github.com/typestack/class-validator/issues/537))
  ([c27500b](https://github.com/typestack/class-validator/commit/c27500b))
- ValidateNested support multi-dimensional arrays ([#539](https://github.com/typestack/class-validator/issues/539))
  ([62678e1](https://github.com/typestack/class-validator/commit/62678e1))

### Changed

- update build process to enable tree shaking ([#568](https://github.com/typestack/class-validator/issues/568))
  ([11a7b8b](https://github.com/typestack/class-validator/commit/11a7b8b)), closes
  [#258](https://github.com/typestack/class-validator/issues/258)
  [#248](https://github.com/typestack/class-validator/issues/248)
  [#247](https://github.com/typestack/class-validator/issues/247)
  [#212](https://github.com/typestack/class-validator/issues/212)

### Added

- sync validatorjs version from v10.11.3 to v13.0.0
  ([09120b7](https://github.com/typestack/class-validator/commit/09120b7)), closes
  [#576](https://github.com/typestack/class-validator/issues/576)
  [#425](https://github.com/typestack/class-validator/issues/425)

### BREAKING CHANGES

- Validatorjs releases contain some breaking changes e.g. `IsMobileNumber` or `IsHexColor`. Please check validatorjs
  [CHANGELOG](https://github.com/validatorjs/validator.js/blob/master/CHANGELOG.md)
- Validation functions was removed from `Validator` class to enable tree shaking.

  BEFORE:

  ```ts
  import { Validator } from 'class-validator';

  const validator = new Validator();
  validator.isNotIn(value, possibleValues);
  validator.isBoolean(value);
  ```

  AFTER:

  ```ts
  import { isNotIn, isBoolean } from 'class-validator';

  isNotIn(value, possibleValues);
  isBoolean(value);
  ```

- IsNumberString decorator arguments changed to `@IsNumberString(ValidatorJS.IsNumericOptions, ValidationOptions)`.

## [0.11.1](https://github.com/typestack/class-validator/compare/v0.11.0...v0.11.1) (2020-03-18)

### Fixed

- IsNumber validator now works when maxDecimalPlaces=0 ([#524](https://github.com/typestack/class-validator/issues/524))
  ([b8aa922](https://github.com/typestack/class-validator/commit/b8aa922))

### Added

- add all option in isuuid validator ([#452](https://github.com/typestack/class-validator/issues/452))
  ([98e9382](https://github.com/typestack/class-validator/commit/98e9382))
- add IsFirebasePushId validator ([#548](https://github.com/typestack/class-validator/issues/548))
  ([e7e2e53](https://github.com/typestack/class-validator/commit/e7e2e53))
- add options for isISO8601 validator ([#460](https://github.com/typestack/class-validator/issues/460))
  ([90a6638](https://github.com/typestack/class-validator/commit/90a6638))

## [0.11.0](https://github.com/typestack/class-validator/compare/v0.10.2...v0.11.0) (2019-11-01)

### Fixed

- create instance of ValidationError for whitelist errors
  ([#434](https://github.com/typestack/class-validator/issues/434))
  ([a98f5dd](https://github.com/typestack/class-validator/commit/a98f5dd)), closes
  [#325](https://github.com/typestack/class-validator/issues/325)
- pass context for isDefined and custom validators ([#296](https://github.com/typestack/class-validator/issues/296))
  ([0ef898e](https://github.com/typestack/class-validator/commit/0ef898e)), closes
  [#292](https://github.com/typestack/class-validator/issues/292)

### Added

- add isHash validator ([#445](https://github.com/typestack/class-validator/issues/445))
  ([c454cf9](https://github.com/typestack/class-validator/commit/c454cf9))
- add isISSN validator ([#450](https://github.com/typestack/class-validator/issues/450))
  ([4bd586e](https://github.com/typestack/class-validator/commit/4bd586e))
- add isJWT validator ([#444](https://github.com/typestack/class-validator/issues/444))
  ([874861b](https://github.com/typestack/class-validator/commit/874861b))
- add isMACAddress validator ([#449](https://github.com/typestack/class-validator/issues/449))
  ([45b7df7](https://github.com/typestack/class-validator/commit/45b7df7))
- add support for maxDecimalPlaces on IsNumber ([#381](https://github.com/typestack/class-validator/issues/381))
  ([a4dc10e](https://github.com/typestack/class-validator/commit/a4dc10e))

### BREAKING CHANGES

- update @types/validator from 11.1.0 to version 12.0.0 - please check it's [changelog][validator-js-release-notes]

## [0.10.2](https://github.com/typestack/class-validator/compare/v0.10.1...v0.10.2) (2019-10-14)

### Fixed

- apply custom constraint class validation to each item in the array
  ([#295](https://github.com/typestack/class-validator/issues/295))
  ([5bb704e](https://github.com/typestack/class-validator/commit/5bb704e)), closes
  [#260](https://github.com/typestack/class-validator/issues/260)

### Added

- add isLatLong, isLatitude, isLongtitude validators ([#427](https://github.com/typestack/class-validator/issues/427))
  ([3fd15c4](https://github.com/typestack/class-validator/commit/3fd15c4)), closes
  [#415](https://github.com/typestack/class-validator/issues/415)
- add IsObject and IsNotEmptyObject new decorators ([#334](https://github.com/typestack/class-validator/issues/334))
  ([0a41aeb](https://github.com/typestack/class-validator/commit/0a41aeb))
- support ES6 Map and Set for regular validators with each option
  ([#430](https://github.com/typestack/class-validator/issues/430))
  ([a055bba](https://github.com/typestack/class-validator/commit/a055bba)), closes
  [#428](https://github.com/typestack/class-validator/issues/428)

## [0.10.1](https://github.com/typestack/class-validator/compare/v0.10.0...v0.10.1) (2019-09-25)

### Fixed

- add default message for isMilitaryTime validator ([#411](https://github.com/typestack/class-validator/issues/411))
  ([204b7df](https://github.com/typestack/class-validator/commit/204b7df)), closes
  [#287](https://github.com/typestack/class-validator/issues/287)
- add default message for isPort validator ([#404](https://github.com/typestack/class-validator/issues/404))
  ([74e568c](https://github.com/typestack/class-validator/commit/74e568c))
- add locale parameter for isAlpha and isAlphanumeric validat…
  ([#406](https://github.com/typestack/class-validator/issues/406))
  ([2f4bf4e](https://github.com/typestack/class-validator/commit/2f4bf4e))

### Added

- add `skipUndefinedProperties`, `skipNullProperties` options
  ([#414](https://github.com/typestack/class-validator/issues/414))
  ([76c948a](https://github.com/typestack/class-validator/commit/76c948a)), closes
  [#308](https://github.com/typestack/class-validator/issues/308)

## [0.10.0](https://github.com/typestack/class-validator/compare/v0.9.1...v0.10.0) (2019-08-10)

### Fixed

- add correct signature for custom error message handler
  ([249c41d](https://github.com/typestack/class-validator/commit/249c41d))

### Added

- add `IsISO31661Alpha3` and `IsISO31661Alpha2` validators
  ([#273](https://github.com/typestack/class-validator/issues/273))
  ([55c57b3](https://github.com/typestack/class-validator/commit/55c57b3))
- **IsDecimal:** implement `IsDecimal` from validatorjs
  ([#359](https://github.com/typestack/class-validator/issues/359))
  ([b4c8e21](https://github.com/typestack/class-validator/commit/b4c8e21))
- add `isPort` decorator ([#282](https://github.com/typestack/class-validator/issues/282))
  ([36684ec](https://github.com/typestack/class-validator/commit/36684ec))
- allow validate Map/Set ([#365](https://github.com/typestack/class-validator/issues/365))
  ([f6fcdc5](https://github.com/typestack/class-validator/commit/f6fcdc5))
- new `ValidatePromise` decorator - resolve promise before validate
  ([#369](https://github.com/typestack/class-validator/issues/369))
  ([35ec04d](https://github.com/typestack/class-validator/commit/35ec04d))
- replace instanceof Promise and support Promise/A+ ([#310](https://github.com/typestack/class-validator/issues/310))
  ([59eac09](https://github.com/typestack/class-validator/commit/59eac09))
- `isNumberString` now accept validator.js `IsNumericOptions` as second parameter
  ([#262](https://github.com/typestack/class-validator/issues/262))

### BREAKING CHANGES

- update @types/validator from 10.4.0 to version 10.11.2 - please check it's [changelog][validator-js-release-notes]
  ([cb960dd](https://github.com/typestack/class-validator/commit/cb960dd))
- `isDateString` now check to match only entire ISO Date
  ([#275](https://github.com/typestack/class-validator/issues/275))
  ([5012464](https://github.com/typestack/class-validator/commit/5012464))
- remove `IsCurrencyOptions`, `IsURLOptions`, `IsEmailOptions`, `IsFQDNOptions` interfaces and replace with interfaces
  from `@types/validator`

## [0.9.1](https://github.com/typestack/class-validator/compare/v0.9.0...v0.9.1)

### Added

- added option to pass custom context for the decorators

### Fixed

- validating against a schema will validate against that one instead of every registered one

## [0.9.0](https://github.com/typestack/class-validator/compare/v0.8.5...v0.9.0) [BREAKING CHANGE]

### Added

- updated [validator.js][validator-js] from 9.2.0 to 10.4.0 (Check it's [changelog][validator-js-release-notes] for what
  has changed.)
  - until now fractional numbers was not allowed in the `IsNumberString` decorator, now they are allowed
  - until now Gmail addresses could contain multiple dots or random text after a `+` symbol, this is not allowed anymore
- `IsPhoneNumber` decorator has been added which uses the [google-libphonenumber][google-libphonenumber] library to
  validate international phone numbers accurately

### Fixed

- update `IsURLOptions` to match underlying validator host list options
- added a console warning when no metadata decorator is found as it's possibly not intended
- the `Min` and `Max` decorator will corectly show an inclusive error message when failing
- fixed a runtime error when `validationArguments.value` is not a string

## [0.8.5](https://github.com/typestack/class-validator/compare/v0.8.4...v0.8.5)

### Fixed

- remove `ansicolor` package, because it's incompatible with IE

## [0.8.4](https://github.com/typestack/class-validator/compare/v0.8.3...v0.8.4)

### Added

- `ValidatorOptions` now has a `forbidUnknownValues` key to prevent unknown objects to pass validation
  - it's highly advised to turn this option on
  - now this option defaults to `false` but will be default to `true` after the **1.0** release

## [0.8.3](https://github.com/typestack/class-validator/compare/v0.8.2...v0.8.3)

### Fixed

- handle when `target` property is undefined when calling `ValidationError.toString()`

## [0.8.2](https://github.com/typestack/class-validator/compare/v0.8.1...v0.8.2)

### Added

- added `ValidationError.toString()` method for easier debugging
- added `printError` method to pretty-print errors in NodeJS or the browser

### Fixed

- fixed wrong type info in `ValidatorOptions`
- fixed wrong type info in `ValidationSchema` \(the `options` key now is optional\)
- corrected `IsNumericString` to `IsNumberString` in the README
- fixed type of `host_whitelist` and `host_backlist` in `IsURLOptions`

## [0.8.1](https://github.com/typestack/class-validator/compare/v0.8.0...v0.8.1)

### Fixed

- fixed wrong type info in `ValidatorOptions`

## 0.8.0 \[BREAKING CHANGE\]

### Added

- updated [validator.js][validator-js] from 7.0.0 to 9.2.0 (Check it's [changelog][validator-js-release-notes] for what
  has changed.)

  This caused breaking change, if you used the `IsUrl` decorator to validate `localhost` as a valid url, from now you
  must use the `require_tld: false` option

  ```typescript
  @IsUrl({ require_tld: false})
  url: string;
  ```

- added `@IsInstance` decorator and `validator.isInstance(value, target)` method.
- changed `@IsNumber` decorator has been changed to `@IsNumber(options: IsNumberOptions)`
- added option to strip unknown properties \(`whitelist: true`\)
- added option to throw error on unknown properties \(`forbidNonWhitelisted: true`\)
- added `@Allow` decorator to prevent stripping properties without other constraint

### Fixed

- fixed issue with `@IsDateString` now it allow dates without fraction seconds to be set
- fixed issue with `@IsDateString` now it allow dates without with timezones to be set
- `@ValidateNested` correctly generates validation error on non object and non array values

## 0.6.7

### Fixed

- fixed issue with `@ValidateNested` when nested property is not defined and it throw an error \(\#59\)

## 0.6.5

### Fixed

- fixed bugs with `@IsUrl`, `@IsEmail` and several other decorators

## 0.6.4

### Added

- added `@IsMilitaryTime` decorator.

## 0.6.3

### Added

- added `validateOrReject` method which rejects promise instead of returning array of errors in resolved result

## 0.6.1

### Added

- added `@IsArray` decorator.

## 0.6.0 \[BREAKING CHANGE\]

### Added

- breaking change with `@ValidateNested` on arrays: Validator now groups the validation errors by sub-object, rather
  than them all being grouped together. See \#32 for a demonstration of the updated structure.
- added `@ValidateIf` decorator, see conditional validation in docs.

## 0.5.0 \[BREAKING CHANGE\]

### Added

- async validations must be marked with `{ async: true }` option now.

  This is optional, but it helps to determine which decorators are async to prevent their execution in `validateSync`
  method.

- added `validateSync` method that performs non asynchronous validation and ignores validations that marked with
  `async: true`.
- there is a breaking change in `registerDecorator` method. Now it accepts options object.
- breaking change with `@ValidatorConstraint` decorator. Now it accepts option object instead of single name.

## 0.4.1

### Fixed

- fixed issue with wrong source maps packaged

## 0.4.0 \[BREAKING CHANGE\]

### Added

- everything should be imported from "class-validator" main entry point now
- `ValidatorInterface` has been renamed to `ValidatorConstraintInterface`
- contain can be set in the main entry point now
- some decorator's names changed. Be aware of this
- added few more non-string decorators
- validator now returns array of ValidationError instead of ValidationErrorInterface. Removed old ValidationError
- removed all other validation methods except `validator.validate`
- finally validate method is async now, so custom async validations are supported now
- added ability to validate inherited properties
- added support of separate validation schemas
- added support of default validation messages
- added support of special tokens in validation messages
- added support of message functions in validation options
- added support of custom decorators
- if no groups were specified, decorators with groups now are being ignored
- changed signature of the `ValidationError`. Now if it has nested errors it does not return them in a flat array

### Fixed

- fixed all decorators that should not work only with strings

## 0.3.0

### Added

- package has changed its name from `validator.ts` to `class-validator`.
- sanitation functionality has been removed from this library. Use [class-sanitizer][class-sanitizer] instead.

[unreleased]: https://github.com/kKen94/class-validator/commits/develop
[v1.0.0]: https://github.com/kKen94/class-validator/releases/tag/v1.0.0
[class-sanitizer]: https://github.com/typestack/class-validator/class-sanitizer
[validator-js]: https://github.com/chriso/validator.js
[validator-js-release-notes]: https://github.com/chriso/validator.js/blob/master/CHANGELOG.md
[google-libphonenumber]: https://github.com/ruimarinho/google-libphonenumber
[keep-a-changelog]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html
