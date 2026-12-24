# Conditions

When a rule applies: optional properties, conditions, groups and inherited rules, and which properties an object may
have. What each rule checks is in [decorators](decorators.md).

## Optional properties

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

These three decorators, `@ValidateIf()`, `@AllowIf()`, `@ValidateNested()`, `@ValidatePromise()` and `@Allow()` apply
whatever the groups of the validation, unless they have groups of their own: see
[Validation groups](#validation-groups).

### Empty fields of a form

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
[One of several rules](nested-objects.md#one-of-several-rules).

## Skipping missing properties

To validate a partial object, such as the body of a `PATCH` request, the `skipMissingProperties: true` option skips the
rules of the properties that are `null` or `undefined`. `@IsDefined()` still applies, so it marks the properties that
are always required. `skipUndefinedProperties` and `skipNullProperties` skip only one of the two. The three are about
properties: a `null` item of a list still fails.

For one property, `@IsOptional()` does the same whatever the options and the groups; `@IsUndefinable()` and
`@IsNullable()` do it for `undefined` or for `null` only.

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
and the [`context`](custom-rules.md#a-context-for-the-rules) of the validation. So a line can look at the order that
holds it:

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

## Properties that only some objects may have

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
client sent it, and a class with [class fields](setup.md#class-fields) holds one for each field without a value. After
[`maxErrors`](validation.md#options) failed values it reports no more of them.

An instance that `plainToInstance` of `@kken94/class-transformer` makes lacks the keys that its class does not take,
such as that of an excluded property, or the name in the class of a property that `@Expose({ name })` renames.
`forbidNonWhitelisted` reports those too, by the name and at the place that the client gave them:

```typescript
import { Exclude, plainToInstance } from '@kken94/class-transformer';
import { IsOptional, IsString, validate } from '@kken94/class-validator';

export class Member {
  @IsString()
  name!: string;

  @Exclude({ toClassOnly: true })
  @IsOptional()
  isAdmin?: boolean;
}

const member = plainToInstance(Member, { name: 'Ada', isAdmin: true }); // Member { name: 'Ada' }

await validate(member, { whitelist: true, forbidNonWhitelisted: true }); // property isAdmin should not exist
```

For a key to accept and ignore, such as the `id` that a form sends back, write
`@Transform(() => undefined, { toClassOnly: true })` in place of the `@Exclude()`. A `null` that a condition such as
`@Exclude({ if: ({ value }) => value === null })` leaves out stands for no value, and is not reported.

`@Allow()` marks a property as known without checking it. With `groups`, the properties whose decorators all belong to
other groups are removed or reported too; `@Allow()`, `@IsOptional()`, `@IsNullable()`, `@IsUndefinable()`,
`@ValidateIf()`, `@AllowIf()`, `@ValidateNested()` and `@ValidatePromise()` without groups of their own belong to every
group, so they keep their property. So are all the properties of an object whose class has no rules removed or reported,
such as a plain object under `@ValidateNested()`, when `forbidUnknownValues: false` lets it pass.

[`@AllowIf()`](#properties-that-only-some-objects-may-have) removes or reports a property that the class knows, when its
condition says that the object may not have it.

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
conditions in place. [`@AllowIf()`](#properties-that-only-some-objects-may-have) is always inherited, since it restricts
who may send a property: only another `@AllowIf()` on the property replaces it.

The ancestors are those on the prototype chain of the class, as `extends` and `util.inherits` set it.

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
object, and receives its services from the container, as in
[Using a service container](custom-rules.md#using-a-service-container): one query can then check several properties. The
rules of a class apply to its subclasses, and a rule of a subclass replaces an inherited one of the same name; `groups`
and `always` select them as they select the rules of properties. JSON Schema cannot express these rules: the generated
schemas leave them out.

With the [`properties` option](validation.md#validate-validatesync-and-validateorreject) of the validation, a rule that
lists its `properties` runs when all of them are validated. One that lists none reads the whole object: it does not run
with a list of names, which leaves the rest of the object unchecked, and runs with a function.
