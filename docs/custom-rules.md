# Custom rules

How to write a check of your own, as a decorator or as a class, and how to give it what it needs: a database, the user
of the request, a service of your container. Look at the [decorators](decorators.md) first: there are more than 100.

## Custom decorators

`ValidateBy` builds a decorator from a check, and works with both implementations of decorators. Type your decorator as
`MemberDecorator`, the type of the built-in ones:

```typescript
import {
  ValidateBy,
  type MemberDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from '@kken94/class-validator';

export function IsLongerThan(property: string, validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name: 'isLongerThan',
      constraints: [property],
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          const related: unknown = (args.object as Record<string, unknown>)[property];
          return typeof value === 'string' && typeof related === 'string' && value.length > related.length;
        },
        defaultMessage: () => `$property must be longer than $property{${property}}`,
      },
    },
    validationOptions,
  );
}

export class Post {
  title!: string;

  @IsLongerThan('title', { message: 'Text must be longer than the title' })
  text!: string;
}
```

The decorator needs nothing for `each`: the validator then receives each item, and `$property` shows it, as in
`tags[1]`. A validator that returns a promise needs `async: true` next to its `name`.

A check that this package does not have takes one function, yours or that of another library: the recipes have one for a
[Unix time](recipes.md#how-do-i-validate-a-unix-time) and one for a
[cron expression](recipes.md#how-do-i-validate-a-cron-expression).

The `validator` can also be a constraint class, such as the `UserNameFree` of
[Custom validation classes](#custom-validation-classes), which is how a decorator gets services from a
[container](#using-a-service-container):

```typescript
import { ValidateBy, type MemberDecorator, type ValidationOptions } from '@kken94/class-validator';

export function IsUserNameFree(validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy({ name: 'isUserNameFree', validator: UserNameFree }, validationOptions);
}
```

The error key of a constraint class is the `name` of its `@ValidatorConstraint`.

### registerDecorator

`registerDecorator` adds a rule to a property of a class that you cannot decorate:

```typescript
import { registerDecorator } from '@kken94/class-validator';
import { Invoice } from 'some-library';

registerDecorator({
  name: 'isPositiveTotal',
  target: Invoice,
  propertyName: 'total',
  validator: { validate: (value: unknown) => typeof value === 'number' && value > 0 },
});
```

With `experimentalDecorators`, a decorator can also call it with the class of the decorated object, as decorators did in
class-validator 0.x:

```typescript
import { registerDecorator, type ValidationOptions } from '@kken94/class-validator';

export function IsLongerThan(property: string, validationOptions: ValidationOptions = {}) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'isLongerThan',
      target: object.constructor,
      propertyName,
      constraints: [property],
      options: validationOptions,
      validator: {
        validate(value: unknown, args): boolean {
          const related: unknown = (args.object as Record<string, unknown>)[property];
          return typeof value === 'string' && typeof related === 'string' && value.length > related.length;
        },
      },
    });
  };
}
```

Standard decorators receive no prototype, so TypeScript rejects such a decorator there (error TS1240): build it on
`ValidateBy` instead.

The rules of `registerDecorator` run after the rules of the decorators of their property, in the order of the calls, so
such a decorator runs after the built-in decorators of its property wherever it is written. A decorator built on
`ValidateBy` runs where it is written; see [Order of the rules](validation.md#order-of-the-rules).

## Custom validation classes

A constraint class holds a check that the built-in decorators lack. Decorate it with `@ValidatorConstraint`, and use it
with `@Validate`:

```typescript
import {
  Validate,
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

@ValidatorConstraint({ name: 'customText' })
export class CustomTextLength implements ValidatorConstraintInterface {
  validate(text: unknown, args: ValidationArguments): boolean {
    const [min, max] = args.constraints as [number, number];
    return typeof text === 'string' && text.length > min && text.length < max;
  }

  defaultMessage(): string {
    return 'Text ($value) is too short or too long!';
  }
}

export class Post {
  @Validate(CustomTextLength, [3, 20], { message: 'Title is too short or long!' })
  title!: string;

  @Validate(CustomTextLength, [3, 20])
  text!: string;
}
```

The second argument of `@Validate` gives the constraints, which the class reads as `args.constraints` and the messages
as `$constraint1` and so on. `args.object` is the object that holds the property, whose name is `args.property`, and
`args.root` the object the validation started from, which the rules of nested objects may need. With `each`, the value
is the item, and `args.key` its position or its key. `args.context` is the [context](#a-context-for-the-rules) of the
validation. The `name` of `@ValidatorConstraint` is the key of the error, and the class name when it is not given.

`@ValidatorConstraint` checks that the class implements `ValidatorConstraintInterface`, and throws a `TypeError` when it
decorates anything but a class. `@Validate` throws a `TypeError` when the class has no `@ValidatorConstraint`, or is
`undefined`, as a [cycle of imports](#cycles-of-imports) can make it.

A check that returns a promise needs `async: true`:

```typescript
import { ValidatorConstraint, type ValidatorConstraintInterface } from '@kken94/class-validator';

@ValidatorConstraint({ name: 'isUserNameFree', async: true })
export class UserNameFree implements ValidatorConstraintInterface {
  async validate(userName: unknown): Promise<boolean> {
    // userExists is a query of the application, such as a lookup in its database.
    return typeof userName === 'string' && !(await userExists(userName));
  }

  defaultMessage(): string {
    return 'User $value already exists. Choose another name.';
  }
}
```

`validate` waits for it, and `validateSync` skips it.

### Cycles of imports

When two modules import each other, the decorators of the first one that runs cannot read the classes and the enums of
the other: they are `undefined`, or throw a `ReferenceError`, as a class of an ES module does. Give `@Validate`,
`@ValidateObject`, `@IsEnum` and `@IsInstance`, and the `validator` of `ValidateBy` and `registerDecorator`, an arrow
function that returns the class or the enum. It is called when the rule is first used, by a validation or by a
[schema](json-schema.md):

```typescript
import { IsEnum, IsInstance, IsString, Validate } from '@kken94/class-validator';

export class Member {
  @Validate(() => UserNameFree)
  userName!: string;

  @IsInstance(() => Team)
  team!: unknown;

  @IsEnum(() => Role)
  role!: string;
}

// In a module that imports the one of Member.
export class Team {
  @IsString()
  name!: string;
}
export const Role = { Admin: 'admin', User: 'user' } as const;
```

Write it as an arrow function: one declared with `function` is taken for the class itself. For `undefined`, or anything
else that is not a class or an enum, the decorators throw a `TypeError`, and so does the validation when the function
returns it.

## Using a service container

Constraint classes are created once, with `new` and no arguments. A container can create them instead, to inject their
dependencies:

```typescript
import { useContainer } from '@kken94/class-validator';
import { Container } from 'typedi';

useContainer(Container, { fallbackOnErrors: true });
```

The container is any object with a `get(cls)` method. It is asked only for the constraint classes of your `@Validate`,
`ValidateBy` and `registerDecorator` rules, never for the built-in validators. When `get` returns `undefined` or `null`,
class-validator creates the instance itself. When `get` throws, the error reaches the caller of `validate`, unless
`fallbackOnErrors` is `true`: then class-validator creates the instance itself.

Containers often throw for classes they do not manage: TypeDI for classes without `@Service()`, NestJS for classes that
are not providers. Register the constraint classes that need injection with the container, and pass
`fallbackOnErrors: true` for the others. With NestJS:

```typescript
import { useContainer } from '@kken94/class-validator';

useContainer(app.select(AppModule), { fallbackOnErrors: true });
```

`useContainer(undefined)` goes back to the default.

## A context for the rules

The `context` option of the validation is another thing: what the application knows during a call, such as the user of
the request, a transaction or a language. Every validator, message and condition receives it as `args.context`:

```typescript
import {
  Validate,
  ValidatorConstraint,
  validate,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

interface RequestContext {
  tenant: string;
  exists(tenant: string, userId: string): Promise<boolean>;
}

@ValidatorConstraint({ name: 'isUserOfTenant', async: true })
export class IsUserOfTenant implements ValidatorConstraintInterface {
  async validate(id: unknown, { context }: ValidationArguments<object, RequestContext>): Promise<boolean> {
    return typeof id === 'string' && (await context.exists(context.tenant, id));
  }
}

export class Task {
  @Validate(IsUserOfTenant)
  assignee!: string;
}

export async function validateTask(task: Task, context: RequestContext) {
  return validate(task, { context });
}
```

|                     | `context` of a decorator                   | `context` of the validation                                       |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------------- |
| Given               | when the class is written                  | at each call                                                      |
| Read by             | whoever receives the errors, as `contexts` | the rules, their messages and their conditions, as `args.context` |
| Found in the errors | yes, of the rules that fail                | never                                                             |

The value is passed on as it is: the validation neither copies nor reads it. It is `undefined` when the option is not
given. The second type parameter of `ValidationArguments`, and of `MessageArguments` for the `messages` option, states
its type, as a cast does.

The arguments of the decorators are fixed when the class is written. For a limit that changes, write a rule that reads
it from the context:

```typescript
import { min, ValidateBy, type ValidationArguments, type ValidationOptions } from '@kken94/class-validator';

interface PayContext {
  minimumWage: number;
}

export const IsLegalWage = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'isLegalWage',
      validator: {
        validate: (value, args) => min(value, (args.context as PayContext).minimumWage),
        defaultMessage: ({ context }: ValidationArguments<object, PayContext>) =>
          `$property must not be less than ${context.minimumWage}`,
      },
    },
    options,
  );
```

A rule does not see the options of the validation. One that validates something itself, such as the items of a
collection of your own, which is no array, Set or Map, takes them from the context too:

```typescript
import {
  ValidateBy,
  validate,
  type ValidationArguments,
  type ValidationOptions,
  type ValidatorOptions,
} from '@kken94/class-validator';

export const ValidateItems = (options?: ValidationOptions) =>
  ValidateBy(
    {
      name: 'validateItems',
      async: true,
      validator: {
        validate: async (items, { context }: ValidationArguments<object, ValidatorOptions>) => {
          const errors = await Promise.all([...(items as Iterable<object>)].map(item => validate(item, context)));
          return errors.flat().length === 0;
        },
        defaultMessage: () => '$property has wrong items',
      },
    },
    options,
  );

export const validateWith = (object: object, options: ValidatorOptions) =>
  validate(object, { ...options, context: options });
```

One arguments object serves the check and the message of a failure. A `WeakMap` with it as the key hands what the check
found to the message:

```typescript
import {
  ValidatorConstraint,
  type ValidationArguments,
  type ValidatorConstraintInterface,
} from '@kken94/class-validator';

const reserved = ['admin', 'root'];
const found = new WeakMap<ValidationArguments, string>();

@ValidatorConstraint({ name: 'hasNoReservedWord' })
export class HasNoReservedWord implements ValidatorConstraintInterface {
  validate(text: unknown, args: ValidationArguments): boolean {
    const word = reserved.find(name => typeof text === 'string' && text.includes(name));
    if (word !== undefined) found.set(args, word);
    return word === undefined;
  }

  defaultMessage(args: ValidationArguments): string {
    return `$property contains the reserved word ${found.get(args)}`;
  }
}
```

## Passing context to decorators

The `context` option attaches data to the error of a rule, for example an error code for your API:

```typescript
import { MinLength, validate } from '@kken94/class-validator';

export class Account {
  @MinLength(32, {
    message: 'EIC code must be at least 32 characters',
    context: { errorCode: 1003, developerNote: 'The validated string must contain 32 or more characters.' },
  })
  eicCode!: string;
}

const [error] = await validate(Object.assign(new Account(), { eicCode: 'too short' }));
// error.contexts is { minLength: { errorCode: 1003, developerNote: 'The validated string must contain 32 or more characters.' } }
```

Only the rules that fail add their context. It can be any value but `undefined`, which means no context, and `contexts`
holds it as it is. When two rules with one key fail, such as two `@Validate()` of one constraint class, their contexts
merge if both are plain objects, the later rule winning, and otherwise the later one replaces the earlier.
