# JSON Schema and OpenAPI

`@kken94/class-validator/json-schema` turns the rules of your classes into JSON Schema 2020-12, the dialect of OpenAPI
3.1. It derives from [class-validator-jsonschema](https://github.com/epiphone/class-validator-jsonschema) 5.2.0 by
Aleksi Pekkala, under the MIT License: see [LICENSE](../LICENSE). It has no dependencies of its own.

## The schemas of your classes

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

### Without the `classes` option

For the document of an API, always pass its classes in the `classes` option. Without it, `validationMetadatasToSchemas`
describes the classes that the store knows, and leaves out these, without an error:

- a subclass without rules of its own, such as `class UserName extends PickType(User, ['name']) {}`;
- a class that a mapped type makes, such as `PartialUser`, until it is first validated or described;
- with standard decorators, any class until then.

### Required properties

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

### Dates, bigints, unions and tuples

A `Date` property, and `@IsDate()`, `@MinDate()` and `@MaxDate()`, are described as a string in the `date-time` format:
the RFC 3339 date-time with an offset that `@Type(() => Date)` of class-transformer turns into a `Date`. The rules of
date strings, `@IsDateString()` and `@IsISO8601()`, accept a date or a date-time.

JSON has no `bigint`: `@IsBigInt()` is described as a string of decimal digits, with or without a sign, which
`@Type(() => BigInt)` of class-transformer turns into a `bigint`.

`@AnyOf()` is described by an `anyOf` with the schema of each alternative, `@IsTuple()` by the `prefixItems` of its
positions, and `@ValidateEach()` by the schema that its list gives to the items. For the examples of
[lists of lists](nested-objects.md#lists-of-lists), [tuples](nested-objects.md#tuples) and
[unions](nested-objects.md#one-of-several-rules):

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

### The schema of one class

`targetConstructorToSchema(Post, options)` returns the schema of one class, as a document of its own: it declares its
dialect with `"$schema": "https://json-schema.org/draft/2020-12/schema"`, which a `@JSONSchema` on the class can
replace. With the default `refPointerPrefix`, `'#/$defs/'`, it holds the classes it refers to in its `$defs`, so it
stands alone. The schemas of `validationMetadatasToSchemas` are parts of a document, such as an OpenAPI one, and declare
no dialect.

### @JSONSchema

`@JSONSchema` adds to the schema of a class or a property. It takes an object, merged into the schema, or a function
that receives the schema and the options and returns the new one. On a class, it applies to that class only, not to its
subclasses.

A rule with `each: 'record'` describes an object whose `additionalProperties` are its values. With
`experimentalDecorators`, `emitDecoratorMetadata` and a `Reflect.getMetadata` polyfill such as reflect-metadata loaded
by your application, the declared types of the properties are read too.

## Schemas with class-transformer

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

## Schema options

| Option                             | Default      | Description                                                                                                                                |
| ---------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `classes`                          | none         | The classes to describe, with the classes they refer to. Without it, only the classes [that the store knows](#without-the-classes-option). |
| `refPointerPrefix`                 | `'#/$defs/'` | The `$ref` of a schema: a prefix of its name, or a function of its name.                                                                   |
| `classTransformerMetadataStorage`  | none         | The `defaultMetadataStorage` of `@kken94/class-transformer`; see [Schemas with class-transformer](#schemas-with-class-transformer).        |
| `classTransformerOptions`          | none         | The options of the transformation that decide its plain objects, such as `groups`, `version` and `namingPolicy`.                           |
| `direction`                        | `'input'`    | `'output'` describes what `instanceToPlain` writes, for responses, and `'input'` what `plainToInstance` reads.                             |
| `additionalConverters`             | none         | Schemas for rules, by rule name; see [Converters](#converters).                                                                            |
| `groups`, `always`, `strictGroups` | none         | Select the rules as validation does.                                                                                                       |
| `skipMissingProperties`            | `false`      | Makes every property optional, except those with `@IsDefined`.                                                                             |
| `inline`                           | `false`      | Writes the schemas of nested classes in place, instead of a `$ref`.                                                                        |
| `schemaNameField`                  | none         | A static property whose string names the schema of a class, instead of the class name.                                                     |

Two classes with the same schema name throw a `TypeError`, and so does an anonymous class that needs a `$ref`. When a
rule of another class reaches the class, such as `@ValidateNested()`, the error thrown is an `Error` that names that
class and the property of the rule, with the `TypeError` as its `cause`.

## Converters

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

## Using the schemas with Ajv

Ajv reads JSON Schema 2020-12 with the `Ajv2020` class of `ajv/dist/2020`, and checks the formats once ajv-formats adds
them. The default class of Ajv reads draft-07: it refuses the schemas of `targetConstructorToSchema`, whose `$schema`
names 2020-12, with the error `no schema with key or ref "https://json-schema.org/draft/2020-12/schema"`. Schemas with a
class-transformer discriminator carry OpenAPI's `discriminator` keyword with a `mapping`, which the `discriminator`
option of Ajv rejects. Declare it as a plain keyword instead, with `ajv.addKeyword('discriminator')`: the `oneOf` beside
it does the validation. The strict mode of Ajv warns about a tuple whose last positions may be missing, and with
`strict: true` refuses it: set `strictTuples: false`.

## AsyncAPI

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

## Limits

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
