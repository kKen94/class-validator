# Mapped types

`PartialType`, `PickType`, `OmitType` and `IntersectionType`, from `@kken94/class-validator/mapped-types`, make a class
from others, with their rules, as the helpers of `@nestjs/mapped-types` do. Use them for the body of an update, or for a
part of a class:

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

## What the new class has

For the properties that it takes, the new class has:

- the rules and the `@JSONSchema()` annotations;
- the decorators of class-transformer, and the declared types when reflect-metadata is loaded;
- the initial values of the fields, from a new instance of each class that can be built without arguments. An `accessor`
  field becomes a data property without its initial value.

`PartialType` makes every property optional with `@IsOptional()`, or with `@IsUndefinable()` given
`{ skipNullProperties: false }`, as in `PartialType(CreateUserDto, { skipNullProperties: false })`, so that `null` is
still validated.

`IntersectionType` gives a property declared by several classes all their rules; it refuses classes that disagree on
whether such a property, or its items, may be missing. A subclass adds rules of its own, with either implementation of
decorators.

A rule that a subclass adds to a property takes the inherited conditions away, as in
[Inheritance](conditions.md#inheritance): a subclass of a `PartialType` repeats `@IsOptional()` on the properties that
it decorates, unless they are required.

The new class does not extend the classes it comes from: it has their data properties, not their methods or getters, and
`instanceof` does not match them; `PickType` refuses a getter or a method. Object rules (`@ValidateObject()`) are kept
by `IntersectionType` only. An initial value fills a property the client left out, which an update DTO built with
`PartialType` may not want.

The classes are named `PartialUser`, `PickUser`, `OmitUser`, `IntersectionUserAudit`: as names can repeat,
`validationMetadatasToSchemas` then needs the `classes` option, and a schema that reaches two classes of one name, such
as `PickType(User, ['name'])` and `PickType(User, ['email'])`, needs a class of its own for each:
`class UserName extends PickType(User, ['name']) {}`.

## With class-transformer

class-transformer treats the new class as the one it comes from:

```typescript
import { Exclude, Expose, instanceToPlain, plainToInstance } from '@kken94/class-transformer';
import { IsString } from '@kken94/class-validator';
import { PickType } from '@kken94/class-validator/mapped-types';

export class Account {
  @IsString()
  @Expose({ name: 'user_name' })
  userName!: string;

  @IsString()
  @Exclude({ toPlainOnly: true })
  password!: string;

  @IsString()
  country!: string;
}

export class Login extends PickType(Account, ['userName', 'password']) {}

const login = plainToInstance(Login, { user_name: 'ada', password: 'secret' });
// Login { userName: 'ada', password: 'secret' }
instanceToPlain(login); // { user_name: 'ada' }
```

A property has every `@Exclude()` and `@Transform()` of the class and of its ancestors, the `@Type()` of the nearest
class that has one, and, for each direction, the `@Expose()` of the nearest class that has one there: one name to read
and another to write stay two. With `IntersectionType`, each kind of decorator of a property comes from the last class
that has one.

The `@Expose()` and `@Exclude()` of a class say how class-transformer treats its properties by default. The new class
gets those of the class or, when it has neither, of its nearest ancestor with either; with both, the `strategy` option
of the transformation decides. Two cases, which one class cannot say, throw a `TypeError` that names the classes:

- The classes of an `IntersectionType` treat their properties differently by default, or in different transformations,
  by the `toClassOnly`, `toPlainOnly`, `groups`, `since` or `until` of those decorators.
- All of those of a class are for some transformations only, and an ancestor has others for the rest.

`@Discriminator()` is not copied: the new class is none of the subtypes that it names.

## The mapped types of NestJS

The helpers of `@nestjs/mapped-types` load the packages named `class-validator` and `class-transformer`, and those of
`@nestjs/swagger` are built on them. The classes that they make have none of the rules of this package. With
`forbidUnknownValues: true` every body is refused, with `an unknown value was passed to the validate function`; without
it, every body passes. Import the helpers from here instead:

```bash
grep -rnE "@nestjs/(mapped-types|swagger)" src
```

The helpers of this package do not copy the `@ApiProperty()` of `@nestjs/swagger`: the OpenAPI document shows the new
class empty, without an error. Write it again, or make the document from the [schemas](json-schema.md) of your classes.

These helpers read the decorators of [`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) through
the data that it shares with other libraries, so use the two packages at the same major version.
