# Migrating to class-validator 2.0

Two guides, each straight to 2.0: [from 0.15](#from-015), the original `class-validator`, and [from 1.x](#from-1x), the
earlier versions of `@kken94/class-validator`.

Some changes give no error, and accept or refuse other values than before. These need your attention first:

| Look at                                            | Because now                                                                                                              | From      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------- |
| `@ValidateNested()` without `@IsOptional()`        | [the object is required](#missing-nested-objects)                                                                        | 0.15, 1.x |
| `each: true`, and `@ValidateNested()` on a list    | [any other kind of value fails](#lists-records-and-single-objects)                                                       | 0.15, 1.x |
| subclasses that decorate an inherited property     | [the conditions of the parent are off](#conditions-of-subclasses), and its other rules on                                | 0.15, 1.x |
| code and clients that read the errors of a list    | [each item has an error of its own](#the-errors-of-the-items)                                                            | 0.15, 1.x |
| every `new ValidationPipe()` of NestJS             | without these packages it [accepts every body](docs/nestjs.md#the-pipe), if the original is still installed              | 0.15      |
| `PartialType` and the other mapped types of NestJS | they lose these rules, and [those to use instead](docs/mapped-types.md#the-mapped-types-of-nestjs) lose `@ApiProperty()` | 0.15      |
| `forbidNonWhitelisted` with class-transformer      | [the keys that the class drops](#keys-that-the-class-does-not-take) fail too, such as those with `@Exclude()`            | 0.15, 1.x |
| `@Type(() => Date)` of class-transformer           | a date [without a time or an offset][dates-without-a-time] is refused                                                    | 0.15      |

## From 0.15

This guide is for those who use the original [`class-validator`](https://github.com/typestack/class-validator), 0.14 or
0.15, directly or through NestJS.

1. Check that you have Node.js 22.12 or later, or a bundler for the browser, and TypeScript 5.2 or later. Then change
   the package:

   ```bash
   npm uninstall class-validator
   npm install @kken94/class-validator
   ```

2. Change the imports from `class-validator` to `@kken94/class-validator`. `IsPhoneNumber` and `isPhoneNumber` come from
   `@kken94/class-validator/phone`, after `npm install libphonenumber-js`.
3. In NestJS, give the package to every `ValidationPipe` and `ParseArrayPipe`, as in [the guide](docs/nestjs.md). A pipe
   without it accepts every body, without an error, while the original is still installed: check with
   `npm ls class-validator class-transformer`, and send a wrong body to each route.
4. If you use class-transformer, move to `@kken94/class-transformer` too, with [its own
   guide][class-transformer-from-05]. Two of its changes show in the validation:
   - `@Type(() => Date)` leaves `'2026-01-01'` and `'2026-01-01T10:00'` as they are, so `@IsDate()` refuses them with
     `from must be a Date instance`: see [dates without a time][dates-without-a-time];
   - a body that it cannot transform, such as an object whose discriminator names no class, throws a
     `TransformationError` before the validation: answer it as a bad request, as [this pipe](docs/nestjs.md#the-pipe)
     does.
5. Replace what loads the original package by its name, and does not see the rules of this one:
   - `PartialType`, `PickType`, `OmitType` and `IntersectionType` of `@nestjs/mapped-types` and `@nestjs/swagger`:
     import them from [`@kken94/class-validator/mapped-types`](docs/mapped-types.md). They do not copy `@ApiProperty()`:
     the OpenAPI document shows these classes empty, without an error, until you write it again or make the document
     from the [schemas](docs/json-schema.md). Their classes have no methods of the originals, and `IntersectionType`
     keeps the initial value of the last class that gives one, not the first;
   - [the libraries built on the original package](docs/setup.md#libraries-built-on-the-original-package), such as
     routing-controllers and [class-validator-jsonschema](#from-class-validator-jsonschema).
6. Run [the script that finds the places](#find-the-places), and compare them with
   [the changes that give no error](#changes-that-give-no-error).
7. Compile, and settle [what the compiler finds](#what-the-compiler-finds). Then start the program: a decorator that
   cannot work [throws when its class is defined](#errors-when-the-program-starts).
8. Run your tests.

`experimentalDecorators` goes on working as it is. Moving to standard decorators is
[a step of its own](#moving-to-standard-decorators), for later or never.

### Find the places

Run this in the folder of your project. It changes nothing, and works for 0.15 and for 1.x. Where a title has no lines
below it, the script found nothing:

```bash
find_in() { grep -rn --include='*.ts' --exclude='*.d.ts' --exclude-dir=node_modules --exclude-dir=dist "$@" .; }
look() { printf '\n== %s\n' "$1"; find_in -E -e "$2"; }

look 'Mapped types' '@nestjs/(mapped-types|swagger)'
look 'Pipes that need the packages' 'new [A-Za-z]*(Validation|ParseArray)Pipe\('
look 'Missing nested objects' '@ValidateNested\('
look 'Lists and records' 'each: *true'
look 'Keys that the class does not take' 'forbidNonWhitelisted|excludeExtraneousValues|@Exclude\('
look 'Subclasses of mapped types' 'extends (Partial|Pick|Omit|Intersection)Type\('
look 'Groups' 'groups:|strictGroups'
look 'Order of the rules' 'stopAtFirstError|registerDecorator\('
look 'Promises' '@ValidatePromise\('
look 'Code that reads the errors' '\.(constraints|contexts|target)\b|each value in|validateOrReject'
look 'Limits' 'maxDepth'
look 'Phone numbers' '[iI]sPhoneNumber'
look 'Enums given as a list' '@IsEnum\( *\['
look 'Removed' 'getFromContainer|registerSchema|new Validator\(|fallback: *(true|false)|enableDebugMessages|isValidationOptions'
look 'Options of a check' '@Is(HexColor|JSON|Base32|CreditCard|Alpha|Alphanumeric|RgbColor|MACAddress)\([^)]'
look 'Schemas' 'class-validator-jsonschema|class-validator/json-schema|namingPolicy'
look 'Metadata' 'getMetadataStorage|MetadataStorage'
```

### Changes that give no error

The most common ones come first. "Before" is 0.15, and 1.x too where the text says so.

#### Missing nested objects

From 0.15 and from 1.x. `@ValidateNested()` requires its object. Before, a missing one passed, unless the property had
`@IsDefined()` too:

```typescript
import { IsOptional, IsString, ValidateNested } from '@kken94/class-validator';

export class Address {
  @IsString()
  city!: string;
}

export class Order {
  @ValidateNested()
  address!: Address; // {} fails with 'address must be an object'

  @IsOptional()
  @ValidateNested()
  billing?: Address; // may be missing
}
```

Look at the properties with `@ValidateNested()` whose type has a `?`, and give them `@IsOptional()`. An `@IsDefined()`
next to `@ValidateNested()` can go. With `each: true` a missing list fails too, with `addresses must be an array`.

#### Lists, records and single objects

From 0.15 and from 1.x. A rule with `each: true` takes an array, a Set or a Map, and `@ValidateNested()` without `each`
takes one object. Any other value fails. Before, it was checked as something else, so that `'a'` passed
`@IsString({ each: true })`.

| What the property holds                                                    | What 2.0 says                 | What to do                                                         |
| -------------------------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| one value in place of a list, such as the `?tags=a` of a query             | `tags must be an array`       | make a list of it before the validation, as below                  |
| a record, also one built with `@Type(() => Photo, { collection: Object })` | `photos must be an array`     | write `each: 'record'` in all the rules of its values              |
| a list, with `@ValidateNested()`                                           | `photos must be an object`    | write `@ValidateNested({ each: true })`                            |
| a list of objects where some may be `null` or `undefined`                  | `photos[1] must be an object` | add `@IsOptional({ each: true })`                                  |
| a list of lists of objects, with `@ValidateNested({ each: true })`         | `grid[0] must be an object`   | write `@ValidateEach([IsArray(), ValidateNested({ each: true })])` |

The skip options, such as `skipMissingProperties`, are about properties only. Before, they also skipped the items that
are `null` or `undefined`, and an item that is `undefined` always passed.

With class-transformer, a `@Transform` makes a list of one value:

```typescript
import { Transform } from '@kken94/class-transformer';
import { IsString } from '@kken94/class-validator';

export class Search {
  @Transform(({ value }) => (value === undefined || Array.isArray(value) ? value : [value]))
  @IsString({ each: true })
  tags!: string[];
}
```

#### Keys that the class does not take

From 0.15 and from 1.x, with `forbidNonWhitelisted` and class-transformer. `plainToInstance` drops some keys of a body:
those of the properties with `@Exclude()`, the name in the class of a property that `@Expose({ name })` renames, those
that `excludeExtraneousValues` leaves out, and names such as `constructor`, or that of a method. Before, the client got
no error for them. Now each fails with `property isAdmin should not exist`.

Where a client sends such a key and is right to, such as the `id` that a form sends back, write
`@Transform(() => undefined, { toClassOnly: true })` in place of the `@Exclude()`. An instance that you make from a row
of your database, and validate with that option, fails too when the row has a column that the class excludes: validate
it without the option.

#### The errors of the items

From 0.15 and from 1.x. Each wrong item of a list, a Set, a Map or a record has an error of its own, among the
`children` of the error of the property. For `@IsString({ each: true }) @MaxLength(5, { each: true })` and the tags
`["ok", 5, "too long"]`, before:

```json
{
  "property": "tags",
  "value": ["ok", 5, "too long"],
  "children": [],
  "constraints": {
    "isString": "each value in tags must be a string",
    "maxLength": "each value in tags must be shorter than or equal to 5 characters"
  }
}
```

and now:

```json
{
  "property": "tags",
  "value": ["ok", 5, "too long"],
  "children": [
    {
      "property": "1",
      "value": 5,
      "children": [],
      "constraints": {
        "isString": "tags[1] must be a string",
        "maxLength": "tags[1] must be shorter than or equal to 5 characters"
      }
    },
    {
      "property": "2",
      "value": "too long",
      "children": [],
      "constraints": { "maxLength": "tags[2] must be shorter than or equal to 5 characters" }
    }
  ]
}
```

Check these:

- **Code that reads the `constraints` of a list**, such as a form that shows them under the field. They are there only
  for the rules about the list itself, such as `@ArrayMaxSize()`; the others are in `children`, as those of nested
  objects always were. This function collects the messages of both, each with the path of its value, such as `tags.1`:

  ```typescript
  import type { ValidationError } from '@kken94/class-validator';

  export function issuesOf(errors: ValidationError[], parents: string[] = []): { path: string; message: string }[] {
    return errors.flatMap(({ property, constraints = {}, children = [] }) => {
      const path = property === '' ? parents : [...parents, property];
      const own = Object.values(constraints).map(message => ({ path: path.join('.'), message }));
      return [...own, ...issuesOf(children, path)];
    });
  }
  ```

- **Translations and tests** that look for `each value in`. The messages name the item instead, as in `tags[1]`. The
  default text of `@ValidateNested()`, `nested property a must be either object or array`, is now `a must be an object`,
  and an empty string among the constraints shows as `""`.
- **Custom messages of rules with `each`.** They are for the items. A value that is no list fails with
  `a must be an array`, whatever the `message` of the rule.
- **`contexts`** of rules with `each`: they are in the errors of the items, with the `constraints`.
- **Message functions and constraint classes.** For a rule with `each`, `args.value` is the item. The whole list is
  `args.object[args.property]`. In a string message, `$value` is the item too.
- **The issues of `toStandardSchema()`** have the path of the item, `['tags', 1]`, instead of that of the list.
- **NestJS.** Its pipe writes the names of the parents before the messages, `tags.tags[1] must be a string`: see
  [NestJS](docs/nestjs.md) for an `exceptionFactory` that leaves them as they are, with the path of each.

#### Conditions of subclasses

From 0.15 and from 1.x. The conditions of a property, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()` and
`@ValidateIf()`, come from the nearest class that has a rule on it. Before, those of the parent held in the subclass
too, so that it could not make the property required, not even with `@IsDefined()`:

```typescript
import { IsOptional, IsString, MaxLength } from '@kken94/class-validator';

export class Draft {
  @IsOptional()
  @IsString()
  title?: string;
}

export class Article extends Draft {
  @MaxLength(50) // {} passed; now it fails with 'title must be a string'
  override title?: string = undefined;
}

export class Note extends Draft {
  @IsOptional() // {} still passes
  @MaxLength(50)
  override title?: string = undefined;
}
```

Look first at the classes that extend a `PartialType(…)` and decorate its properties again.

From 0.15 only: the other rules of the parent now apply too, except the same decorator, which the subclass replaces,
also for its own subclasses. Before, a custom decorator in the subclass, such as `@MaxLength()`, dropped all those of
the parent on that property. Remove the rules of the parent that should not apply to the subclass.

#### Conditions

From 0.15 and from 1.x:

- A condition that returns a promise makes the validation throw a `TypeError`. Before, any promise counted as `true`.
  Read what it needs before the validation, and pass it in
  [the `context` option](docs/custom-rules.md#a-context-for-the-rules).
- A condition with `each`, as in `@IsOptional({ each: true })`, is about the items. Before, `each` was ignored: write
  `@IsOptional()` where the list itself may be missing.

From 0.15 only:

- **`@ValidatePromise()` with `@IsOptional()`.** A promise of `null` or `undefined` now skips the rules of its property.
  To keep checking such a promise, replace `@IsOptional()` with a `@ValidateIf()` that reads the property, which holds
  the promise, as in `@ValidateIf((order: Order) => order.quantity != null)`. The JSON Schema of the property then no
  longer allows `null`, since a schema cannot hold that condition (see [Limits](docs/json-schema.md#limits)): allow it
  again with `@JSONSchema()`, as in `@JSONSchema({ type: ['number', 'null'] })`.

#### Groups

From 0.15 only. The properties with `@IsOptional`, `@ValidateIf`, `@ValidateNested`, `@ValidatePromise` or `@Allow` and
no groups of their own now apply to every group: optional properties stay optional, nested values are validated, and
`whitelist` keeps those properties. Give them groups to limit them. A `@ValidateNested()` without groups does not
require its object in a validation with groups.

#### The order of the rules

From 0.15 only. The rules of a property run in the order in which you read its decorators, from the top down, and the
keys of `constraints` have that order; the rules with `each` come after those about the value itself. With
`stopAtFirstError`, put the cheap checks first and the costly asynchronous ones, such as lookups in a database, last:
they no longer run for values that an earlier rule rejected. Custom decorators of `experimentalDecorators` that call
`registerDecorator` run after the built-in decorators of their property: build them on `ValidateBy` to keep them in
place.

From 0.15 and from 1.x. The rules about a value run before those about its items, wherever they are written: in
`@IsString({ each: true }) @ArrayMaxSize(10)` the size is checked first. With `stopAtFirstError`, the items of a list
that is too long are not looked at. The errors have the order of the properties, those with `@ValidatePromise()`
included, which came last before.

#### The limits

From 0.15 and from 1.x:

- After 1,000 failed values the validation looks at no more items, and reports no more unknown properties. A program
  that lists all the wrong rows of a file passes `maxErrors: Infinity`.
- Every collection whose items have rules counts as a level of `maxDepth`; before, only those of nested objects did. If
  you pass a `maxDepth` of your own, raise it by one: a list of objects that hold a list of strings has 4 levels, where
  it had 3.

From 0.15 only:

- **A value nested deeper than 64 levels** throws a `ValidationDepthExceededError`. Catch it where you validate input,
  and answer it as a bad request; pass `maxDepth` for data that is deeper.

#### What you get back

From 0.15 only:

- **`validateOrReject`** rejects with a `ValidationFailedError`: read its `errors`, instead of treating it as the list.
- **`error.target`** is there only with `{ validationError: { target: true } }`.
- **Names in messages.** Those that are not identifiers, or hold control characters, are quoted and escaped in the
  messages and in `toString()`. `error.property` has the raw name.
- **A `context` that is not a plain object**, such as an error code given as a string, is in `contexts` as it is.

#### Smaller changes

From 0.15 and from 1.x:

| What you have                                                                  | What 2.0 does                                          | What to do                                                |
| ------------------------------------------------------------------------------ | ------------------------------------------------------ | --------------------------------------------------------- |
| functions checked with `@IsObject()`, `@IsNotEmptyObject()` or their functions | refuses them                                           | check `typeof value === 'function'` in a rule of your own |
| `bigint` values under `@Min()`, `@Max()` and the other rules on numbers        | compares them; before, they failed                     | add `@IsInt()` or `@IsNumber()` where a number is needed  |
| a rule of your own named `isBigInt`                                            | describes it in the schemas as its own `@IsBigInt()`   | use `@IsBigInt()`, or give the rule another name          |
| an `@Allow()` written only because `forbidNonWhitelisted` reports empty fields | reports no property that is `undefined`                | remove it                                                 |
| `$property{…}` in a message, with text in the braces                           | writes the name of the property that the braces name   | put a space before the brace                              |
| names of more than 100 characters in messages                                  | cuts them; `error.property` has the whole name         | nothing                                                   |
| code that reads the shared data by its `Symbol.for` key                        | uses keys that end in `.v2`, for data of another shape | read them through `getMetadataStorage()`                  |
| `getMetadataStorage().groupByPropertyName(rules)`                              | returns a `Map`, no longer an object                   | read it with `get(name)`, or as `[name, rules]` pairs     |

From 0.15 only:

- **Checks.** These changed: boxed strings and booleans, the names of numeric enums, `@IsDivisibleBy` with a divisor
  that is not an integer, `@ValidateNested` with `validateIf`, which now applies, messages that print dates or the
  `$target` of nested values, offsets in `@IsTimeZone`, and the numbers with an exponent and the strings with blanks or
  parentheses in `@IsLatitude` and `@IsLongitude`. So did some of validator.js between 13.15.22, the version that 0.15
  required, and 13.15.35:
  - `@IsPassportNumber('MX')` takes a letter and 8 digits instead of 10 or 11 digits;
  - `@IsIBAN` takes more Iranian IBANs, and `@IsTaxId('pt-BR')` a formatted CPF, such as `529.982.247-25`, and the
    alphanumeric CNPJ;
  - `@IsMobilePhone('fr-DJ')` and `@IsPostalCode('MC')` take the numbers of Djibouti and the postal codes of Monaco;
  - `@IsUrl` rejects a script hidden before an `@` when it is percent-encoded.

The [notes of 1.0.0](CHANGELOG.md#100---2026-12-17) have the smallest ones, such as the texts of `toString()`.

### What the compiler finds

These went away, or changed their name:

| 0.15                                                  | 2.0                                                                         |
| ----------------------------------------------------- | --------------------------------------------------------------------------- |
| `new Validator().validate(object)`                    | `validate(object)`                                                          |
| `registerSchema(schema)` and `validate(name, object)` | classes with decorators, or `registerDecorator` for classes you cannot edit |
| `getFromContainer(MetadataStorage)`                   | `getMetadataStorage()`                                                      |
| `useContainer(container, { fallback: true })`         | `useContainer(container)`: `undefined` and `null` results fall back         |
| `error.toString(true, false, '', true)`               | `error.toString({ decorate: true, showConstraintMessages: true })`          |
| `IsMACAddress(validationOptions)`                     | `IsMACAddress(undefined, validationOptions)`                                |
| `ValidationTypes.isValid(type)`                       | `Object.values<string>(ValidationTypes).includes(type)`                     |
| `enableDebugMessages: true`                           | nothing: the library no longer logs                                         |
| `isValidationOptions(value)`                          | nothing: check the options in your own code                                 |

The compiler finds these too:

- What a validator, a condition or an error receives is typed `unknown`: the `value` and the `constraints` of
  `ValidationArguments`, the parameters of the conditions of `@ValidateIf()` and `validateIf`, and the `value` and
  `contexts` of `ValidationError`. Check their types, or declare them, as in `(post: Post) => post.published` and
  `args.constraints as [number, number]`.
- `isObject`, `isArray` and `ArrayUnique` have no type parameters.
- Code that builds `ValidationArguments` itself, such as a test that calls the `validate` of a constraint class, adds
  `root` and `context`.
- The type of a decorator is `MemberDecorator`: use it for your own too.

From 0.15 and from 1.x, every decorator that takes options of its check has them before the validation options, and some
types changed:

| Before                                                                                           | Now                                                      |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `@IsHexColor({ each: true })`, and so `@IsJSON()`, `@IsBase32()` and `@IsCreditCard()`           | `@IsHexColor(undefined, { each: true })`                 |
| `@IsAlpha('it-IT', { each: true })`, and so `@IsAlphanumeric()`                                  | `@IsAlpha('it-IT', undefined, { each: true })`           |
| `@IsRgbColor(false)`                                                                             | `@IsRgbColor({ includePercentValues: false })`           |
| `isRgbColor(value, false)`                                                                       | `isRgbColor(value, { includePercentValues: false })`     |
| `@IsUrl({ max_allowed_length: false })`, which failed every URL                                  | `@IsUrl({ validate_length: false })`                     |
| `message`, `context` or `validateIf` in `@IsOptional()`, `@ValidateIf()` and the like            | nothing: they had no effect, since these never fail      |
| `defaultMessage: buildMessage(prefix => prefix + '$property must be a slug', validationOptions)` | `defaultMessage: () => '$property must be a slug'`       |
| `args.each`, in the function of the `messages` option                                            | `args.key !== undefined`                                 |
| `namingPolicy` in the options of the schemas                                                     | `classTransformerOptions: { namingPolicy }`              |
| `ValidatorJS.IsEmailOptions` and the other types of `@types/validator`                           | `IsEmailOptions` and so on, exported from the root       |
| `ValidatorJS.IsNumericOptions` and `ValidatorJS.StrongPasswordOptions`                           | `IsNumberStringOptions` and `IsStrongPasswordOptions`    |
| `{ require_tld: undefined }`, with `exactOptionalPropertyTypes`                                  | `{}`: leave the option out                               |
| an object of type `ValidationArguments` that you build, such as in a test                        | the same with a `context`, which can be `undefined`      |
| `rule.each === true`, in code that reads the rules of a class                                    | `rule.each !== false`, since it can be `'record'` too    |
| `new rule.constraintCls()`, in such code                                                         | `constraintCls` can be a function that returns the class |
| `rule.validateIf(object, value)`, in such code                                                   | `rule.validateIf(object, value, args)`                   |
| an object of type `SchemaConverterContext` that you build, such as in a test                     | the same with a `listsOf` function                       |

In JavaScript, where nothing compiles the calls, `@IsHexColor({ each: true })` and the others of the first two rows, and
`@IsRgbColor(false)`, throw a `TypeError` when the class is defined, and `isRgbColor(value, false)` when it is called. A
`namingPolicy` in its old place is ignored: [the script](#find-the-places) lists it under "Schemas".

`@types/validator` no longer comes along with the package. If your own code imports validator.js, or names
`ValidatorJS`, run `npm install --save-dev @types/validator`.

Some locales no longer compile, since they never worked: `es-AR` in `@IsAlpha()` and `@IsAlphanumeric()`, for which
validator.js throws, and `es-AR`, `he` and `sk-SK` in `@IsNumberString()`, which let `1n5` pass.

### Errors when the program starts

A decorator that cannot work throws a `TypeError` when its class is defined. From 0.15 only:

- Give `@ValidatorConstraint` to every class used with `@Validate`, `ValidateBy` or `registerDecorator`.
- Where a cycle of imports leaves a class or an enum `undefined`, give an arrow function, as in
  `@Validate(() => IsUnique)`, `@IsEnum(() => Role)` and `@IsInstance(() => Team)`.
- Move decorators off `static` members, members named with a symbol, methods and classes.
- With a service container, register the constraint classes that need injection, and pass `fallbackOnErrors: true` if it
  throws for the others: TypeDI throws for classes without `@Service()`, and NestJS for classes that are not providers.

From 0.15 and from 1.x:

- `@IsEnum(Role)` and `@IsInstance(Team)` where a cycle of imports leaves the enum or the class `undefined`: give a
  function, as in `@IsEnum(() => Role)`. Before, every value failed `@IsInstance()`.
- `@IsEnum(['draft', 'published'])`: use `@IsIn(['draft', 'published'])`.
- `ValidateBy` and `registerDecorator` with a `validator` that is `undefined`. Before, the rule never ran.
- `@ValidateIf()` without a function, and `@Min()` and `@Max()` without a number or a `bigint`.
- A locale or a country that validator.js does not know, as in `@IsTaxId('IT')`: write `@IsTaxId('it-IT')`. Before, it
  threw when the first string arrived, and `@IsMobilePhone()` ignored it in a list.

`isInstance(value, undefined)` throws where it is called.

### Schemas and mapped types

From class-validator-jsonschema and from 1.x. Compare the document of your API before and after the upgrade: a client
generated from it sees these changes.

- `classTransformerMetadataStorage` takes the `defaultMetadataStorage` of `@kken94/class-transformer` 2.
- A property with `@Expose({ groups: ['admin'] })` is described only when `classTransformerOptions` has that group, as
  class-transformer writes it only then. Before, the groups and the versions were ignored.
- `required` also lists the properties with `@ValidateNested()` and those with rules that have `each`, unless a
  condition lets them be missing.
- `required` leaves out, in the input, the properties whose default in the class passes their rules, such as `page = 1`
  with `@IsInt()`, and those with a `default` in `@JSONSchema()`: the schema states the `default`. The generation calls
  the constructor of each class that has such a property, without arguments. A default that fails the rules, such as an
  empty string for an email, makes even an optional property required, since a body without it fails. For a property
  that clients must always send, remove the initializer.
- Without a `@Type()`, the value of `@ValidateNested()` is described as an object. Before, it had no description.
- A record is described by the rules with `each: 'record'`, no longer by the `collection: Object` of `@Type`.
- `@IsInstance()` of a class without rules, such as an `ObjectId`, gives `{}`, which accepts anything. Before, it gave
  an object without properties, which refuses the text that such a class has in JSON.
- The classes of the mapped types keep a different `@Expose()` for each direction, which threw a `TypeError`.
  `IntersectionType` throws one for classes whose `@Exclude()` or `@Expose()` on the class have different options, such
  as `toPlainOnly`, and for classes that disagree on whether the items of a property may be missing. Every helper throws
  one for a class whose `@Exclude()` and `@Expose()` on the class all have such options when an ancestor has others: see
  [Mapped types](docs/mapped-types.md#with-class-transformer).

#### From class-validator-jsonschema

Import from `@kken94/class-validator/json-schema`, and uninstall it. Read the JSON Schema part of
[the changes of 1.0.0](CHANGELOG.md#100---2026-12-17) too.

- A property with `@IsOptional()` is described with `null` too, as in `"type": ["string", "null"]`, which changes the
  clients generated from the document. Use `@IsUndefinable()` where a client may only leave it out.
- Pass the classes of your requests and responses in `classes`, which collects the classes they refer to. Without it
  `validationMetadatasToSchemas()` [leaves some out](docs/json-schema.md#without-the-classes-option), without an error,
  such as those of the mapped types.
- References move from `#/definitions/` to `#/$defs/`: pass `refPointerPrefix` for OpenAPI documents.
- Validate the schemas of `targetConstructorToSchema` with `Ajv2020`, since they declare JSON Schema 2020-12, and expect
  `format: 'date-time'` for `Date` properties.
- Two classes of one name throw a `TypeError`, such as those that the mapped types or a generic `Paginated(Item)` make.
  Give each a class of its own, as in `class UserName extends PickType(User, ['name']) {}`.

### Moving to standard decorators

You can stay on `experimentalDecorators`. To move to standard decorators, remove it from `tsconfig.json`, set a `target`
that [your compiler](docs/setup.md#compilers-and-runtimes) turns into JavaScript that runs, such as `es2022`, give an
initializer to the fields that a subclass declares again (`override password = '';`), build your custom decorators on
`ValidateBy`, and pass the `classes` option to `validationMetadatasToSchemas`.

## From 1.x

1. Still on 1.x, run [the script](#find-the-optional-properties) that finds the optional properties that will be
   required.
2. Install the packages that you use at 2.0 with one command, since each asks for the others at that version:

   ```bash
   npm install @kken94/class-validator@2 @kken94/class-transformer@2 @kken94/routing-controllers@2
   ```

3. Run `npm ls @kken94/class-validator`: no dependency may bring 1.x. The two versions do not know each other's rules,
   and 2.0 throws a `TypeError` that names a class decorated with 1.x.
4. Answer the `TransformationError` that class-transformer throws for a wrong body as a bad request. An unknown
   discriminator, which failed the validation before, now throws one. With NestJS, take
   [this pipe](docs/nestjs.md#the-pipe), which does it.
5. Run [the script that finds the places](#find-the-places), and compare them with the changes below.
6. Compile, start the program, and run your tests.

### Changes from 1.x that give no error

These entries of the guide above hold for 1.x, but for the parts that say "from 0.15 only". The first ones come first:

1. [Missing nested objects](#missing-nested-objects): `@ValidateNested()` requires its object.
2. [Lists, records and single objects](#lists-records-and-single-objects): a value of another kind fails.
3. [Keys that the class does not take](#keys-that-the-class-does-not-take): `forbidNonWhitelisted` reports them.
4. [Conditions of subclasses](#conditions-of-subclasses): they lose the conditions of their parent on what they decorate
   again.
5. [The errors of the items](#the-errors-of-the-items): each wrong item has its own.
6. [Conditions](#conditions): `@IsOptional({ each: true })` is about the items.
7. [The order of the rules](#the-order-of-the-rules), [the limits](#the-limits) and [smaller changes](#smaller-changes).
8. [Schemas and mapped types](#schemas-and-mapped-types): the document of your API changes.

### Errors from 1.x

- The table of the signatures, in [What the compiler finds](#what-the-compiler-finds).
- The second list of [Errors when the program starts](#errors-when-the-program-starts).

### Find the optional properties

This script finds the properties that [a subclass](#conditions-of-subclasses) makes required, such as `Article.title`.
Run it on 1.x, once the modules of your classes are loaded; with standard decorators, call `validateSync(new Article())`
for each class first, which makes it known:

```typescript
import { getMetadataStorage, ValidationTypes, type ValidationMetadata } from '@kken94/class-validator';

const storage = getMetadataStorage();
const isCondition = (rule: ValidationMetadata) => rule.type === ValidationTypes.CONDITIONAL_VALIDATION;
for (const target of storage.getTargets()) {
  const rules = storage.getTargetValidationMetadatas(target, false, false);
  const own = rules.filter(rule => rule.target === target);
  for (const property of new Set(own.map(rule => rule.propertyName))) {
    const isConditional = (list: ValidationMetadata[]) =>
      list.some(rule => rule.propertyName === property && isCondition(rule));
    if (isConditional(rules) && !isConditional(own)) console.log(`${target.name}.${property}`);
  }
}
```

[dates-without-a-time]: https://github.com/kKen94/class-transformer/blob/main/docs/values.md#dates-without-a-time
[class-transformer-from-05]: https://github.com/kKen94/class-transformer/blob/main/MIGRATION.md#from-05
