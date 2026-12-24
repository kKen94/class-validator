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

## [2.0.0][v2.0.0] - 2026-12-24

In this version a wrong item of a list has an error of its own, and a value of the wrong kind fails instead of passing
in silence: `"abc"` for a list, or nothing for a nested object. It adds rules for a value of several kinds, a context
for your rules and the names of the client in the errors, and its schemas follow class-transformer 2.0.

This section lists the changes from 1.0. From class-validator 0.15, read [its migration guide][from-015] instead, which
has the changes of 1.0 too. Most projects meet the first four breaking changes and the errors of the items, which give
no error before a value comes in: [the guide from 1.x][from-1x] has a script that finds the places. Upgrade the
`@kken94` packages that you use together.

### Breaking Changes

#### Which values pass

- `@ValidateNested()` requires its object: a missing one fails with `address must be an object`, unless `@IsOptional()`
  or another condition lets it be missing. [#717], [#1082]
- `each: true` needs an array, a Set or a Map: any other value fails with `tags must be an array`. In 1.x `"abc"` passed
  `@IsString({ each: true })`. The values of a plain object take `each: 'record'`. [#1858], [#1597]
- `@ValidateNested()` without `each` takes one object, and refuses an array, a Set and a Map. In 1.x it validated their
  items. [#2480], [#1033], [#306], [#1399], [#2264]
- `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()` and `@ValidateIf()` come from the nearest class that decorates
  the property: a subclass that adds a rule makes it required, unless it repeats the condition. [#1267], [#1201],
  [#748], [#2641], [#2609], [#1492]
- `@IsOptional({ each: true })` and the other conditions with `each` are about the items, no longer about the property.
  [#1382], [#2587], [#2474]
- `forbidNonWhitelisted` reports the keys that `plainToInstance` of `@kken94/class-transformer` leaves out of the
  instance, such as `isAdmin` under an `@Exclude()`, or `constructor`. The client got no error for them.
  [class-transformer#1862]
- `skipMissingProperties` and the other skip options are about properties: a `null` or `undefined` item of a list fails.
- `@IsObject()`, `@IsNotEmptyObject()` and their functions refuse functions. [#2515], [#2684]
- `@Min()`, `@Max()`, `@IsPositive()`, `@IsNegative()` and `@IsDivisibleBy()` accept a `bigint`, which failed them.
  [#1255]

#### The errors

- The errors of the items are among the `children` of the error of the list, each with the position or the key of its
  item, and no longer in its `constraints`. [#567], [#2235], [#1946]
- The messages name the item: `tags[1] must be a string`, no longer `each value in tags must be a string`.
- `args.value` and `$value`, in a rule with `each`, are the item, no longer the whole list.
- The validation looks at no more items after 1,000 failed values, and reports no more unknown properties. The new
  option `maxErrors` sets another limit.
- The rules about a value run before those with `each`, about its items, wherever you write them.
- `maxDepth` counts every collection whose items have rules as a level.
- `$property{name}` in a message is the name of another property.

#### What throws

- A condition of `@ValidateIf()` or `validateIf` that returns a promise throws a `TypeError` during the validation. In
  1.x any promise counted as `true`.
- These throw a `TypeError` when the class is defined: `@IsEnum()` with an array; `@IsEnum()`, `@IsInstance()`,
  `ValidateBy` and `registerDecorator` with `undefined`; `@ValidateIf()` without a function; `@Min()` and `@Max()`
  without a number or a `bigint`. [#2558]
- So do `@IsTaxId('IT')` and other locales or countries that validator.js does not know, which threw when a value came
  in.
- A class decorated with 1.x throws a `TypeError` that names it.

#### Signatures and types

- `@IsHexColor()`, `@IsJSON()`, `@IsBase32()`, `@IsCreditCard()`, `@IsAlpha()` and `@IsAlphanumeric()` take the options
  of their check before the validation options: `@IsJSON(undefined, { each: true })`.
- `@IsRgbColor()` and `isRgbColor` take `{ includePercentValues: false }` instead of `false`.
- `@Allow()`, `@ValidatePromise()` and the conditions, such as `@IsOptional()`, no longer take a `message` and the other
  options that had no effect there: they never fail.
- `buildMessage` is gone. A custom rule gives `defaultMessage: () => '$property must be a slug'`.
- `isInstance` is a type guard, and throws a `TypeError` for a class that is `undefined`. [#2233]
- `@types/validator` no longer comes with the package, whose own types take its place. A project that imports
  validator.js installs it. [#2583]
- `es-AR` in `@IsAlpha()`, some locales of `@IsNumberString()` and `max_allowed_length: false` of `@IsUrl()`, which
  never worked, [no longer compile][compiler].

#### Schemas and mapped types

- `@kken94/class-transformer` must be 2.0 where it is installed: npm stops with `ERESOLVE` otherwise.
- `required` lists the properties with `@ValidateNested()` or a rule with `each`, and leaves out those whose default in
  the class passes their rules. The schema states the `default`.
- `namingPolicy` moves into the new option `classTransformerOptions`, whose `groups` and `version` choose the properties
  too.
- `each: 'record'` describes a record, no longer the `collection: Object` of `@Type`.
- `@IsInstance()` of a class without rules gives `{}`, which accepts anything, instead of an empty object.
- `IntersectionType` and the other helpers throw a `TypeError` for classes that [one class cannot stand
  for][mapped-types].

#### For authors of libraries

- `ValidationArguments` has a `context`, `ValidationCondition` a third parameter, and `SchemaConverterContext` a
  `listsOf`: code that builds or calls them adds these.
- `MessageArguments.each` is gone: `key` is `undefined` for a property.
- In the metadata, `each` can be `'record'`, `constraintCls` can be a function that returns the class, and
  `groupByPropertyName()` returns a `Map`.
- The [shared data][shared-data] has new keys, which end in `.v2`, and another shape.

### Added

#### Decorators

- `@AnyOf()`: a value that passes one of several rules, or lists of rules, such as a word or a list of words. [#160],
  [#710], [#2466], [#2575], [#1679], [#2008], [#2121], [#2650]
- `@IsTuple()` gives each position of an array its rules, and `@ValidateEach()` each item of a list of lists. [#538],
  [#1049], [#117]
- `@AllowIf()`: when a property may be there at all. `whitelist` removes or reports it otherwise. [#1489], [#2606],
  [#1424]
- `@IsBigInt()` and `isBigInt`, for a `bigint`. [#1255]
- `@NotMatches()` and `notMatches`, for a text that must not match a pattern. [#1551]
- `@IsIPRange()`, `@IsSlug()`, `@IsLuhnNumber()`, `@IsVAT()`, `@IsIMEI()`, `@IsULID()`, `@IsTime()`, `@IsISO15924()`,
  `@IsAbaRouting()` and `@IsMailtoURI()`. [#727], [#2269], [#2590], [#2519], [#2441], [#2497]
- `@IsMobilePhone(['it-IT', 'fr-FR'])` and `@IsPhoneNumber(['US', 'PR'])` take lists. [#2489], [#2604], [#2492],
  [#2493], [#2637]
- `@IsHexColor()`, `@IsJSON()`, `@IsBase32()`, `@IsCreditCard()`, `@IsRgbColor()`, `@IsAlpha()` and `@IsAlphanumeric()`
  take [the options of validator.js][decorators] that they lacked. [#2566], [#297], [#1842]
- `@ValidateNested({ whitelist: false })` keeps the unknown properties of one object. [#1486], [#1090]
- `@Validate(() => IsUnique)`, `@IsEnum(() => Role)` and `@IsInstance(() => Team)`: arrow functions, for cycles of
  imports. [#936], [#1628], [#1189]

#### Options and arguments

- `context`: what the application gives to its rules, messages and conditions, such as the user of a request. [#677],
  [#613], [#76], [#1321], [#2623], [#631], [#685]
- `propertyPath`: the errors name the properties as the client does, such as `first_name`. [#220], [#1273],
  [class-transformer#1705]
- `properties`: only the rules of some properties run. [#336]
- `validationError.constraintValues`: the errors hold the constraints, for clients with texts of their own. [#777],
  [#382], [#2070]
- `ValidationArguments.key`, the position or the key of an item, and the arguments of the rule for the conditions, with
  the `root` of the validation. [#1469], [#2415]
- `classTransformerOptions`, of the schemas: the options that you give to class-transformer.

#### Exports

- `nestedClassesOf`: the classes of the objects that a rule validates, for a framework that checks them when it starts.
- `IsEmailOptions`, `MobilePhoneLocale` and the other types of the options and locales of validator.js, with the locales
  that `@types/validator` lacked. [#2583]
- `toStandardSchema()` takes an abstract class, and makes an issue of every value that class-transformer cannot
  transform, such as an unknown discriminator, and of one nested too deep.
- `validationMetadatasToSchemas` describes the classes with `@Discriminator()` and the conditions of `@Exclude({ if })`.
- A class with a private or protected constructor is accepted wherever a class is named. `AnyClass` includes them, and
  `AbstractClass` and `ClosedClass` are its two halves.

### Changed

- `validate` is 2.8 times as fast as in 1.0.0 for a list of 50 nested objects. It is slower for a list of 1,000 strings,
  about 30 µs instead of 8, since each item is now a value of its own.
- `$property` and `toString()` cut a name after 100 characters, and `$constraint1` shows an empty string as `""`.
- `validate` gives the errors in the order of the properties, whatever settles first.
- The documentation is a short README and [guides][guides], one for each kind of question.

### Fixed

- `forbidNonWhitelisted` no longer reports a property that is `undefined`, such as a field that nobody sent. [#1538]
- `each` takes the arrays, Sets, Maps and plain objects of another realm, such as those of `structuredClone` in Jest.
- `@ValidatePromise()` waits for every thenable, and with `each` for each item of a collection.
- Relations that load new objects at each access, such as the lazy ones of an ORM, end at `maxDepth`. With promises or
  async rules between them, they filled the memory.
- `@AllowIf()` with an `each` that JavaScript lets through let the property in, whatever its condition said.
- `@IsEmail()` and `@IsByteLength()` answer for a text with half a surrogate pair, which threw a `URIError`.
- `@IsPassportNumber()` takes the code of a country in lower case, which threw.
- `@IsIBAN()` gives its options to the messages, as the other decorators do.
- A length or a size that is negative or a fraction, such as `@MinLength(-1)`, stays out of the JSON Schema, which was
  invalid with it.
- `PartialType` and the other mapped types keep a different `@Expose()` for each direction, which threw.

## [1.0.0][v1.0.0] - 2026-12-17

First release of the fork, published on npm as `@kken94/class-validator`. It brings the library to current TypeScript
and Node.js: standard decorators next to `experimentalDecorators`, ESM and CommonJS builds, and a core that is stricter.
Phone numbers move to their own entry point, and the JSON Schema generation of class-validator-jsonschema 5.2.0 is
folded in. The steps from 0.15 are in the [migration guide][from-015].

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
  `forbidUnknownValues` is `true`: see [NestJS][nestjs].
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
- `MetadataStorage.getTargets()`, which lists the classes that have rules of their own in the storage. The arguments of
  `getTargetValidationMetadatas()` after the class are optional.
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

The steps are in the [migration guide][from-015], which leads to the newest version.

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
[v2.0.0]: https://github.com/kKen94/class-validator/releases/tag/v2.0.0
[v1.0.0]: https://github.com/kKen94/class-validator/releases/tag/v1.0.0
[class-sanitizer]: https://github.com/typestack/class-validator/class-sanitizer
[validator-js]: https://github.com/chriso/validator.js
[validator-js-release-notes]: https://github.com/chriso/validator.js/blob/master/CHANGELOG.md
[google-libphonenumber]: https://github.com/ruimarinho/google-libphonenumber
[from-015]: https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-015
[from-1x]: https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#from-1x
[compiler]: https://github.com/kKen94/class-validator/blob/main/MIGRATION.md#what-the-compiler-finds
[shared-data]: https://github.com/kKen94/class-validator/blob/main/docs/metadata.md#data-shared-between-copies
[mapped-types]: https://github.com/kKen94/class-validator/blob/main/docs/mapped-types.md#with-class-transformer
[decorators]: https://github.com/kKen94/class-validator/blob/main/docs/decorators.md#strings
[nestjs]: https://github.com/kKen94/class-validator/blob/main/docs/nestjs.md#the-pipe
[guides]: https://github.com/kKen94/class-validator#guides
[class-transformer#1705]: https://github.com/typestack/class-transformer/issues/1705
[#76]: https://github.com/typestack/class-validator/issues/76
[#117]: https://github.com/typestack/class-validator/issues/117
[#160]: https://github.com/typestack/class-validator/issues/160
[#220]: https://github.com/typestack/class-validator/issues/220
[#297]: https://github.com/typestack/class-validator/issues/297
[#306]: https://github.com/typestack/class-validator/issues/306
[#336]: https://github.com/typestack/class-validator/issues/336
[#382]: https://github.com/typestack/class-validator/issues/382
[#538]: https://github.com/typestack/class-validator/issues/538
[#567]: https://github.com/typestack/class-validator/issues/567
[#613]: https://github.com/typestack/class-validator/issues/613
[#631]: https://github.com/typestack/class-validator/issues/631
[#677]: https://github.com/typestack/class-validator/issues/677
[#685]: https://github.com/typestack/class-validator/issues/685
[#710]: https://github.com/typestack/class-validator/issues/710
[#717]: https://github.com/typestack/class-validator/issues/717
[#727]: https://github.com/typestack/class-validator/issues/727
[#748]: https://github.com/typestack/class-validator/issues/748
[#777]: https://github.com/typestack/class-validator/issues/777
[#936]: https://github.com/typestack/class-validator/issues/936
[#1033]: https://github.com/typestack/class-validator/issues/1033
[#1049]: https://github.com/typestack/class-validator/issues/1049
[#1082]: https://github.com/typestack/class-validator/issues/1082
[#1090]: https://github.com/typestack/class-validator/issues/1090
[#1189]: https://github.com/typestack/class-validator/issues/1189
[#1201]: https://github.com/typestack/class-validator/issues/1201
[#1255]: https://github.com/typestack/class-validator/issues/1255
[#1267]: https://github.com/typestack/class-validator/issues/1267
[#1273]: https://github.com/typestack/class-validator/issues/1273
[#1321]: https://github.com/typestack/class-validator/issues/1321
[#1382]: https://github.com/typestack/class-validator/issues/1382
[#1399]: https://github.com/typestack/class-validator/issues/1399
[#1424]: https://github.com/typestack/class-validator/issues/1424
[#1469]: https://github.com/typestack/class-validator/issues/1469
[#1486]: https://github.com/typestack/class-validator/issues/1486
[#1489]: https://github.com/typestack/class-validator/issues/1489
[#1492]: https://github.com/typestack/class-validator/issues/1492
[#1538]: https://github.com/typestack/class-validator/issues/1538
[#1551]: https://github.com/typestack/class-validator/issues/1551
[#1597]: https://github.com/typestack/class-validator/issues/1597
[#1628]: https://github.com/typestack/class-validator/issues/1628
[#1679]: https://github.com/typestack/class-validator/issues/1679
[#1842]: https://github.com/typestack/class-validator/issues/1842
[#1858]: https://github.com/typestack/class-validator/issues/1858
[#1946]: https://github.com/typestack/class-validator/issues/1946
[#2008]: https://github.com/typestack/class-validator/issues/2008
[#2070]: https://github.com/typestack/class-validator/issues/2070
[#2121]: https://github.com/typestack/class-validator/issues/2121
[#2233]: https://github.com/typestack/class-validator/issues/2233
[#2235]: https://github.com/typestack/class-validator/issues/2235
[#2264]: https://github.com/typestack/class-validator/issues/2264
[#2269]: https://github.com/typestack/class-validator/issues/2269
[#2415]: https://github.com/typestack/class-validator/issues/2415
[#2441]: https://github.com/typestack/class-validator/issues/2441
[#2466]: https://github.com/typestack/class-validator/issues/2466
[#2474]: https://github.com/typestack/class-validator/issues/2474
[#2480]: https://github.com/typestack/class-validator/issues/2480
[#2489]: https://github.com/typestack/class-validator/issues/2489
[#2492]: https://github.com/typestack/class-validator/issues/2492
[#2493]: https://github.com/typestack/class-validator/issues/2493
[#2497]: https://github.com/typestack/class-validator/issues/2497
[#2515]: https://github.com/typestack/class-validator/issues/2515
[#2519]: https://github.com/typestack/class-validator/issues/2519
[#2558]: https://github.com/typestack/class-validator/issues/2558
[#2566]: https://github.com/typestack/class-validator/issues/2566
[#2575]: https://github.com/typestack/class-validator/issues/2575
[#2583]: https://github.com/typestack/class-validator/issues/2583
[#2587]: https://github.com/typestack/class-validator/issues/2587
[#2590]: https://github.com/typestack/class-validator/issues/2590
[#2604]: https://github.com/typestack/class-validator/issues/2604
[#2606]: https://github.com/typestack/class-validator/issues/2606
[#2609]: https://github.com/typestack/class-validator/issues/2609
[#2623]: https://github.com/typestack/class-validator/issues/2623
[#2637]: https://github.com/typestack/class-validator/issues/2637
[#2641]: https://github.com/typestack/class-validator/issues/2641
[#2650]: https://github.com/typestack/class-validator/issues/2650
[#2684]: https://github.com/typestack/class-validator/issues/2684
[keep-a-changelog]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html
