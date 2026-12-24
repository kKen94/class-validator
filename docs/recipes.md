# Recipes

Answers to the questions that come up most, each with a complete example. They use what the other guides describe:
[decorators](decorators.md), [conditions](conditions.md), [nested objects](nested-objects.md) and
[custom rules](custom-rules.md).

## How do I refuse a text that is blank?

```typescript
import { Matches } from '@kken94/class-validator';

export class Comment {
  @Matches(/\S/, { message: '$property must not be blank' })
  text!: string; // '' and '   ' fail
}
```

`@IsNotEmpty()` refuses `''` only: a space is a character. `\S` asks for one that is no white space.

## How do I treat an empty field of a form as missing?

```typescript
import { plainToInstance, Transform } from '@kken94/class-transformer';
import { IsOptional, IsUrl, validate } from '@kken94/class-validator';

export class Profile {
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsUrl()
  website?: string;
}

const profile = plainToInstance(Profile, { website: '' }); // Profile { website: undefined }
await validate(profile); // []
```

An HTML form sends `''` for a field left empty, which `@IsOptional()` does not skip. To keep the empty string, use a
[condition](conditions.md#empty-fields-of-a-form).

## How do I ask for one of two properties, and not both?

```typescript
import { IsEmail, IsOptional, IsString, ValidateObject } from '@kken94/class-validator';

@ValidateObject(
  { validate: (login: Login) => (login.email == null) !== (login.userName == null) },
  { name: 'emailOrUserName', message: 'give either email or userName' },
)
export class Login {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  userName?: string;
}
```

A rule of the whole object sees both properties. `== null` counts `null` as missing, as `@IsOptional()` does. The error
has an empty `property`, unless the option `property` names one: see [Object rules](conditions.md#object-rules).

## How do I validate a date from a body?

```typescript
import { plainToInstance, Type } from '@kken94/class-transformer';
import { IsDate, IsDateString, validate } from '@kken94/class-validator';

export class Booking {
  @Type(() => Date)
  @IsDate()
  start!: Date;

  @IsDateString()
  birthday!: string; // stays a text
}

await validate(plainToInstance(Booking, { start: '2026-01-01T10:00:00Z', birthday: '1990-12-31' })); // []
await validate(plainToInstance(Booking, { start: '2026-01-01', birthday: '1990-12-31' })); // start must be a Date instance
```

JSON has no dates, so a body holds a text, and `@IsDate()` needs a `Date`. `@Type(() => Date)` makes one of a date with
its time and its offset. It leaves the others as they are, since their time would depend on the time zone of the server.
To accept them, see [dates without a time][dates-without-a-time].

## How do I validate the numbers of a query or a form?

```typescript
import { plainToInstance, Type } from '@kken94/class-transformer';
import { IsInt, Min, validate } from '@kken94/class-validator';

export class Paging {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page!: number;
}

await validate(plainToInstance(Paging, { page: '3' })); // [], and page is the number 3
await validate(plainToInstance(Paging, { page: 'x' })); // page must be an integer number, and not less than 1
```

A query and a form hold only texts, which `@IsInt()` refuses. `@Type(() => Number)` converts those that are numbers, and
leaves the others for the rules to refuse.

## How do I compare two properties?

```typescript
import { EqualsProperty, IsDate, MinLength, ValidateObject } from '@kken94/class-validator';

export class Signup {
  @MinLength(12)
  password!: string;

  @EqualsProperty('password')
  passwordConfirmation!: string;
}

@ValidateObject(
  { validate: (stay: Stay) => stay.from < stay.to },
  { name: 'fromBeforeTo', message: 'to must come after from', properties: ['from', 'to'], property: 'to' },
)
export class Stay {
  @IsDate()
  from!: Date;

  @IsDate()
  to!: Date;
}
```

With `properties`, the rule runs only once these two passed their own rules, so it never compares wrong values.

## How do I validate a page of any class?

```typescript
import { type ClassConstructor, plainToInstance, Type } from '@kken94/class-transformer';
import { IsInt, IsString, validate, ValidateNested } from '@kken94/class-validator';

export class City {
  @IsString()
  name!: string;
}

export function pageOf<T extends object>(itemType: ClassConstructor<T>) {
  class Page {
    @IsInt()
    total!: number;

    @ValidateNested({ each: true })
    @Type(() => itemType)
    items!: T[];
  }
  return Page;
}

export class CityPage extends pageOf(City) {}

const page = plainToInstance(CityPage, { total: 1, items: [{ name: 7 }] });
await validate(page); // items[0].name must be a string
```

TypeScript does not keep the `T` of a `Page<T>` when the code runs, so a function makes a class for each type of item.
Call it once for each, at module level. The named subclass gives each one a [schema](json-schema.md) of its own.

## How do I validate the body of a PATCH?

```typescript
import { plainToInstance } from '@kken94/class-transformer';
import { IsEmail, IsString, validate } from '@kken94/class-validator';
import { PartialType } from '@kken94/class-validator/mapped-types';

export class CreateUser {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;
}

export class UpdateUser extends PartialType(CreateUser, { skipNullProperties: false }) {}

const changes = plainToInstance(UpdateUser, { email: 'ada' }, { exposeUnsetFields: false });
await validate(changes); // email must be an email, and nothing about the missing name
```

`skipNullProperties: false` still refuses `null`. `exposeUnsetFields: false` leaves the fields that nobody sent out of
the instance: see [the recipe of class-transformer][patch]. [Mapped types](mapped-types.md) has the other helpers.

## How do I check that a value is unique in a database?

```typescript
import {
  Validate,
  validate,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

interface Context {
  isEmailTaken(email: string): Promise<boolean>;
}

@ValidatorConstraint({ name: 'isEmailFree', async: true })
export class IsEmailFree implements ValidatorConstraintInterface {
  async validate(email: unknown, { context }: ValidationArguments<object, Context>): Promise<boolean> {
    return typeof email === 'string' && !(await context.isEmailTaken(email));
  }

  defaultMessage(): string {
    return '$value is already taken';
  }
}

export class NewAccount {
  @Validate(IsEmailFree)
  email!: string;
}

export const validateAccount = (account: NewAccount, context: Context) =>
  validate(account, { context, stopAtFirstError: true });
```

The [context](custom-rules.md#a-context-for-the-rules) gives the rule its query. A
[container](custom-rules.md#using-a-service-container) can inject a service instead. With `stopAtFirstError`, the query
waits for the cheaper rules written above it. Keep the unique index in the database too: two requests can pass the check
at the same time.

## How do I write a message that depends on the value?

```typescript
import { MaxLength } from '@kken94/class-validator';

export class Post {
  @MaxLength(20, {
    message: ({ value, constraints: [max] }) =>
      typeof value === 'string' ? `title is ${value.length - Number(max)} characters too long` : 'title must be a text',
  })
  title!: string;
}
```

The function receives the value, the constraints and the object: see [Messages](messages.md#the-message-of-a-rule).

## How do I translate the messages?

```typescript
import { validate } from '@kken94/class-validator';

const texts: Record<string, Record<string, string>> = {
  it: { isEmail: '$property deve essere un indirizzo email', minLength: '$property: almeno $constraint1 caratteri' },
  de: { isEmail: '$property muss eine E-Mail-Adresse sein' },
};

export const validateIn = (language: string, object: object) =>
  validate(object, { messages: ({ rule }) => texts[language]?.[rule] });
```

The keys are those of `constraints`, which the [decorators](decorators.md#keys-of-the-errors) list. A rule without a
text keeps its default message. A client can also translate by itself, from the keys and from the
[`constraintValues`](validation.md#validation-errors).

## Why does `@IsUrl()` accept `user@example.com`?

```typescript
import { IsUrl, isURL } from '@kken94/class-validator';

isURL('user@example.com'); // true: the user "user" on the host "example.com"

export class Link {
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  href!: string; // 'user@example.com' and 'example.com' fail
}
```

validator.js takes a URL without its protocol, and a URL may hold a user. Ask for the protocol.

## How do I validate a Unix time?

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

Any function that tells whether a value is right becomes a decorator this way, yours or that of another library.

## How do I validate a cron expression?

```typescript
import { ValidateBy, type MemberDecorator, type ValidationOptions } from '@kken94/class-validator';

// The minute, the hour, the day of the month, the month and the day of the week.
const LIMITS = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 7],
] as const;

export function isCron(value: unknown): boolean {
  const fields = typeof value === 'string' ? value.split(' ') : [];
  return (
    fields.length === LIMITS.length &&
    LIMITS.every(([min, max], index) =>
      fields[index]?.split(',').every(part => {
        const match = /^(?:\*|(\d+)(?:-(\d+))?)(?:\/[1-9]\d*)?$/.exec(part);
        const from = match?.[1] ?? min;
        const to = match?.[2] ?? from;
        return match !== null && Number(from) >= min && Number(to) <= max;
      }),
    )
  );
}

export function IsCron(validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    { name: 'isCron', validator: { validate: isCron, defaultMessage: () => '$property must be a cron expression' } },
    validationOptions,
  );
}

export class Job {
  @IsCron()
  schedule!: string; // '*/5 8-18 * * 1,3'
}
```

Schedulers differ: this one takes five fields of numbers, and refuses names such as `MON` and `@daily`. When yours has a
parser, call it instead of `isCron`.

## How do I validate a file name?

```typescript
import { Length, NotMatches } from '@kken94/class-validator';

export class Upload {
  @Length(1, 255)
  @NotMatches(/[<>:"/\\|?*\p{Cc}]|^\.+$|[. ]$/u, { message: '$property must be a file name' })
  fileName!: string; // 'photo.jpg' passes; '../photo.jpg', 'a:b' and 'photo.' fail
}
```

These are the characters that Windows, macOS and Linux refuse in a name, and the names made of dots. Windows also
reserves a few names, such as `CON`.

[dates-without-a-time]: https://github.com/kKen94/class-transformer/blob/main/docs/values.md#dates-without-a-time
[patch]:
  https://github.com/kKen94/class-transformer/blob/main/docs/recipes.md#how-do-i-know-which-properties-the-client-sent-in-a-patch
