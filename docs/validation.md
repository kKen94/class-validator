# Validation

How to validate an object, which options there are, in which order the rules run, and what the errors look like. The
[decorators](decorators.md) say what each rule checks, and [messages](messages.md) how to write the texts.

## validate, validateSync and validateOrReject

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

### An unknown value was passed to the validate function

A value that is not an object whose class has rules, such as `null`, a string or a plain object, gives one error with
this message, the constraint `unknownValue` and an empty `property`. The `forbidUnknownValues: false` option turns it
off; then such values give no errors of their own, but [`whitelist`](conditions.md#whitelisting) still removes or
reports every property of such an object, since no rule names them. To validate a plain object, such as a parsed request
body, create an instance of the class first, for example with `plainToInstance` of
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer).

An array has no rules either: validate each item, or a class that holds the list with `@ValidateNested({ each: true })`.

### Some properties only

The `properties` option validates a part of an object, such as the field of a form that was just filled:

```typescript
import { validate } from '@kken94/class-validator';

const errors = await validate(post, { properties: ['title'] }); // only the rules of title run
```

A list is about the object given to the validation: the objects nested in the properties it names are validated whole. A
function, `(property, target, object) => boolean`, is asked for the properties of every object instead, those of nested
objects included. The names are those of the class, so the keys of a request body, `Object.keys(body)`, miss a property
that `@Expose()` of class-transformer renames, and a name without rules checks nothing. The
[whitelist](conditions.md#whitelisting) treats the properties without rules as always, whatever the option says: an
unknown property of the body is still removed or reported.

## Options

The validation functions take these options:

| Option                             | Default | Description                                                                                                                                       |
| ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skipMissingProperties`            | `false` | Skips the rules of properties that are `null` or `undefined`, except `@IsDefined`.                                                                |
| `skipUndefinedProperties`          | `false` | Skips the rules of properties that are `undefined`, except `@IsDefined`.                                                                          |
| `skipNullProperties`               | `false` | Skips the rules of properties that are `null`, except `@IsDefined`.                                                                               |
| `properties`                       | all     | The properties whose rules run, as a list or a function; see [Some properties only](#some-properties-only).                                       |
| `whitelist`                        | `false` | Removes the properties without decorators from the object; see [Whitelisting](conditions.md#whitelisting).                                        |
| `forbidNonWhitelisted`             | `false` | With `whitelist`, reports the properties without decorators, and [the keys that their class did not take](conditions.md#whitelisting), as errors. |
| `groups`                           | none    | The groups of the validation; see [Validation groups](conditions.md#validation-groups).                                                           |
| `always`                           | `false` | With `groups`, also applies the rules without groups; a decorator's `always` wins. See [Validation groups](conditions.md#validation-groups).      |
| `strictGroups`                     | `false` | Without `groups`, ignores the decorators that have groups.                                                                                        |
| `context`                          | none    | What the application gives to its rules, messages and conditions; see [A context for the rules](custom-rules.md#a-context-for-the-rules).         |
| `propertyPath`                     | none    | Gives the keys of the client that lead to a property; see [Names of the client](#names-of-the-client).                                            |
| `dismissDefaultMessages`           | `false` | Leaves the messages empty, except those given with the `message` option or the `messages` option.                                                 |
| `messages`                         | none    | Gives the message of each failure whose decorator gives none; see [Messages for every rule](messages.md#messages-for-every-rule).                 |
| `validationError.target`           | `false` | Adds the validated object to each error, as `target`.                                                                                             |
| `validationError.value`            | `true`  | Adds the validated value to each error, as `value`.                                                                                               |
| `validationError.constraintValues` | `false` | Adds the constraints of the failed rules to each error; see [Validation errors](#validation-errors).                                              |
| `forbidUnknownValues`              | `true`  | Fails for `null`, `undefined`, primitives, and objects whose class and its ancestors have no rules.                                               |
| `stopAtFirstError`                 | `false` | Stops at the first failed rule of each property and of each item; see [Order of the rules](#order-of-the-rules).                                  |
| `maxErrors`                        | `1000`  | After how many failed values the validation looks at no more [items](nested-objects.md#arrays-sets-maps-and-records) of collections.              |
| `maxDepth`                         | `64`    | The deepest nesting that validation walks; see [Nested objects](nested-objects.md#nested-objects).                                                |

Every decorator takes validation options as its last argument. Those that check nothing themselves take fewer:
`@IsOptional()`, `@IsNullable()`, `@IsUndefinable()`, `@ValidateIf()` and `@ValidatePromise()` take `each`, `groups` and
`always`, and `@Allow()` and `@AllowIf()` only the last two. [`@ValidateEach()`](nested-objects.md#lists-of-lists) takes
neither `message` nor `context`, since its rules have their own:

| Option       | Description                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `message`    | The error message, as a string or a function; see [Validation messages](messages.md).                                                        |
| `each`       | Checks the [items](nested-objects.md#arrays-sets-maps-and-records) of an array, a Set or a Map with `true`, and of a record with `'record'`. |
| `groups`     | The groups the rule belongs to.                                                                                                              |
| `always`     | Applies the rule whatever the groups of the validation.                                                                                      |
| `context`    | Data held by the error of the rule; see [Passing context to decorators](custom-rules.md#passing-context-to-decorators).                      |
| `validateIf` | A function of the object, the value and the [arguments](conditions.md#conditional-validation): the rule applies only when it returns `true`. |

## Order of the rules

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
[tuple](nested-objects.md#tuples) and then the rules with `each`; and last the rules of the object that
`@ValidateNested` validates. So `@IsString({ each: true }) @ArrayMaxSize(10)` checks the size of the list before its
items. An [`@AnyOf()`](nested-objects.md#one-of-several-rules) is a rule about the value itself, with all that its
alternatives check inside it. Of the rules on a property of a subclass, those of its ancestors run first, from the root
of the hierarchy down.

With `stopAtFirstError`, the first rule that fails ends the validation of its property, and an asynchronous rule is
awaited before the next one starts: a costly check, such as a lookup in a database, never runs for a value that an
earlier rule rejected, and the items and the nested object wait for the rules of their property. Each item is a value of
its own, which reports its first failure. Without the option, the asynchronous rules of an object run together, and its
errors have the order of its properties whatever settles first.

The rules that `registerDecorator` adds run after those of the decorators of their property, in the order of the calls.
So do the rules of the custom decorators of `experimentalDecorators` that call `registerDecorator`: build them on
`ValidateBy`, as in [Custom decorators](custom-rules.md#custom-decorators), to keep them in their place. A decorator
takes its place when it is created, so a decorator created once and applied to many properties runs before the
decorators created after it.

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

### The errors as text

`toString()` describes the errors, nested ones included:

```typescript
console.log(errors[0].toString());
// An instance of an object has failed the validation:
//  - property title has failed the following constraints: isLength

console.log(errors[0].toString({ showConstraintMessages: true }));
// An instance of an object has failed the validation:
//  - property title has failed the following constraints: title must be longer than or equal to 10 characters
```

An error whose `property` is `''` is about the object itself: a failed rule of
[`@ValidateObject()`](conditions.md#object-rules), or a value without rules under `forbidUnknownValues`. Nested, it is a
child of the error of the property that holds the object.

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
  [`@ValidateObject()`](conditions.md#object-rules).

The `ValidationPipe` of [NestJS](nestjs.md) has no such option: give it a `validate` that adds it, as in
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

The class may be abstract, such as the base of a hierarchy that `@Discriminator()` of class-transformer tells apart. A
`TransformationError` of class-transformer becomes an issue with the path of the value that it cannot transform: for an
object whose discriminator names none of its classes,
`{ message: 'kind must be one of the following values: circle, square', path: ['shapes', 1, 'kind'] }`. An input nested
deeper than the `maxDepth` of class-transformer, or of the validation, gets an issue without a path.

Any other error of `transform` is thrown, and so are an error of a validator and the `TypeError` of a `transform` that
returns anything but an instance of the class. The promise rejects instead when the validation is asynchronous.

The types of the specification are copied in this package, as the specification asks, and exported as
`StandardSchemaV1`: `StandardSchemaV1.InferOutput<typeof createUserSchema>` is `CreateUserDto`.

### In an Angular signal form

`validateStandardSchema()` of Angular takes the schema as it is, here in the class of a component:

```typescript
import { signal } from '@angular/core';
import { form, validateStandardSchema } from '@angular/forms/signals';

export class UserForm {
  readonly user = signal({ name: '', email: '' });
  readonly userForm = form(this.user, path => validateStandardSchema(path, createUserSchema));
}
```

- Each message goes to the field of its path, also in nested objects and in lists: here `userForm.email().errors()` has
  one whose `message` is `email must be an email`. While an asynchronous rule runs, `userForm().pending()` is true.
- The schema needs its `transform`. The value of a form is a plain object, and an instance does not stay one, since
  Angular copies it into a new plain object at each change. Without `transform`, the form is invalid with the right
  values too, and no field says why: the error is on the form, `value must be an instance of CreateUserDto`.
- The model of the form needs every property that the rules check. The error of a missing one goes to the form itself,
  and for an error inside a missing object Angular throws a `TypeError`.

Tried with Angular 22.3.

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

A promise that rejects makes `validate` reject with its reason. One that `validate` does not get to, because a validator
threw before it or an option left it out, needs a handler of its own: Node.js ends the process on a rejection that
nobody handles.
