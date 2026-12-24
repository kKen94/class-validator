# Nested objects and collections

How to give rules to the items of a list, a `Map` or a record, to an object inside another one, and to a value of
several kinds. When a rule applies at all is in [conditions](conditions.md).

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

### The limit of the errors

After 1,000 failed values the validation looks at no more items, so that a body of half a million wrong ones costs
little work and gets a short answer. The rules of the other properties still run, but not the
[object rules](conditions.md#object-rules) that read a value whose items were left unchecked. The `maxErrors` option
sets another limit: a positive integer, or `Infinity` for none; any other value throws a `RangeError`.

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

### Cycles and depth

An object that refers back to an object of the path being validated, such as a child that points to its parent, is not
validated again, so cycles end. A relation that loads a new object at each access, such as a lazy one of an ORM, never
gives back the same object: its cycle ends at the limit that follows.

Validation walks 64 levels of nesting at most: the object given to it is the first level, and each nested object, and
each collection whose items have rules, is one more, as in JSON. A list of strings with `@IsString({ each: true })` in
the object given is at the second level. A deeper value makes `validate` reject, and `validateSync` throw, a
`ValidationDepthExceededError`, a `RangeError` whose message names the limit only, instead of overflowing the stack on
thousands of objects sent one inside the other. Answer it as a bad request. The `maxDepth` option sets another limit: a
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
  them, and so can the [`messages` option](messages.md#messages-for-every-rule).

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
classes are accepted, and lets the [schemas](json-schema.md) describe them without class-transformer:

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

### The property that names the class

Give no rule to the discriminator: class-transformer checks its name, and throws a `DiscriminatorError` for one that it
does not know, before the validation. Answer it as a bad request, as the pipe for [NestJS](nestjs.md) does;
[`toStandardSchema()`](validation.md#standard-schema) makes an issue of it. class-transformer also leaves the property
out of the instance. A rule on it, such as `@IsString()`, then fails for every body, with `kind must be a string`,
unless the discriminator has `keepDiscriminatorProperty: true`:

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
skips them. With the [`whitelist`](conditions.md#whitelisting) option, only the alternative that the value passes
removes unknown properties.

### What a list may hold

The lists of `@AnyOf()`, `@IsTuple()` and `@ValidateEach()` take the decorators of this package and
[your own](custom-rules.md#custom-decorators), called and without the `@`. They are read once, when the class is
defined, and a mistake throws a `TypeError` there, such as `IsString` in place of `IsString()`, or an empty list.

- The options `message`, `each`, `context` and `validateIf` work inside a list. `groups` and `always` go to the
  decorator that takes the list, which applies with all that it holds or not at all.
- A condition is about the value of its list: `[IsNullable(), IsString()]` accepts `null`. A list with nothing but
  conditions accepts any value, and is refused: `Allow()` says it.
- `ValidateNested()` always requires its object, whatever the groups of the validation.
- `@ValidatePromise()` and `@AllowIf()` are about the property: they go next to the decorator that takes the list.
