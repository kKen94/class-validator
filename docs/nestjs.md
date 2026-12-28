# NestJS

How to give this package to NestJS: the pipe that validates the requests and answers 400 to every wrong body, the errors
with their paths, groups, services in your rules, and what the request tells them. Tried with NestJS 11.2 and 12.7.

The `ValidationPipe` of NestJS loads the packages named `class-validator` and `class-transformer`, unless [two of its
options][nest-options] give it others. Give it this package and
[`@kken94/class-transformer`](https://github.com/kKen94/class-transformer), which makes the instances that this one
validates.

## The pipe

```typescript
import { BadRequestException, ValidationPipe, type ArgumentMetadata, type INestApplication } from '@nestjs/common';
import { instanceToPlain, plainToInstance, TransformationError } from '@kken94/class-transformer';
import { validate, ValidationDepthExceededError } from '@kken94/class-validator';

export class BodyPipe extends ValidationPipe {
  override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    // toValidate() tells whether the parameter declares a class of yours, which a list cannot fill.
    if (this.toValidate(metadata) && Array.isArray(value)) {
      throw new BadRequestException('Validation failed (object is expected)');
    }
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (error instanceof TransformationError || error instanceof ValidationDepthExceededError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }
}

export function useValidation(app: INestApplication): void {
  app.useGlobalPipes(
    new BodyPipe({
      transform: true,
      validatorPackage: { validate },
      transformerPackage: { plainToInstance, classToPlain: instanceToPlain },
      forbidUnknownValues: true,
    }),
  );
}
```

`BodyPipe` answers 400, with the message of the error, to the bodies for which the `ValidationPipe` alone answers 500,
since class-transformer throws before there is an instance to validate:

- an object whose discriminator names none of its classes, as in
  `shape.kind must be one of the following values: circle, square`;
- a text or a number in place of the object;
- an object nested too deep;
- a value that a function of your own in `@Transform()` refuses [with a `TransformationError`][refuse-a-value].

It also refuses a list in place of the object. The `ValidationPipe` alone gives `[{ "name": 1 }]` to the controller as
it is, without validating its items, unless `forbidUnknownValues` is on.

About its options:

- `transform: true` gives the instance to your controller. Without it, the controller receives a plain object.
- `forbidUnknownValues: true` restores the default of class-validator, which the pipe turns off. Without it, an object
  whose class has no rules passes, such as one of [the mapped types of NestJS](#the-mapped-types-of-nestjs).
- Pass `{ validate }`, not the whole module: from a module with `getMetadataStorage`, the pipe reads the rules as those
  of the original package, which fails for a class with groups. It then leaves out its own search for binary values,
  such as a `Buffer`, in nested objects.
- The [options](validation.md#options) of the validation, such as `whitelist` and `stopAtFirstError`, go beside these.

NestJS keeps one validator for all its pipes, that of the last `ValidationPipe` that the program made. Give the same
packages to every one, as in the next two examples. A `new ValidationPipe()` without them looks for `class-validator`:

- When it is not installed, the program stops.
- When it is, for example because another dependency asks for it, the pipe finds no rules and accepts every body,
  without an error. Check with `npm ls class-validator class-transformer`, and send a wrong body to each route.

## A body that is a list

TypeScript does not keep the type of the items of a list, so NestJS needs a `ParseArrayPipe`. This one validates each
item with the `BodyPipe` above:

```typescript
import { ParseArrayPipe } from '@nestjs/common';
import { instanceToPlain, plainToInstance } from '@kken94/class-transformer';
import { IsString, validate } from '@kken94/class-validator';

const packages = {
  validatorPackage: { validate },
  transformerPackage: { plainToInstance, classToPlain: instanceToPlain },
};

export class ListPipe extends ParseArrayPipe {
  protected override readonly validationPipe = new BodyPipe({ transform: true, ...packages });
}

export class CreateCity {
  @IsString()
  name!: string;
}

export const citiesPipe = new ListPipe({ items: CreateCity, stopAtFirstError: false, ...packages });
// in the controller: create(@Body(citiesPipe) cities: CreateCity[])
```

With `stopAtFirstError: false` the answer has the errors of every item, each with its position, as in
`[1] name must be a string`. By default it has those of the first wrong item, without a position.

## Groups

A route that validates a [group](conditions.md#validation-groups) has a pipe of its own:

```typescript
import { ValidationPipe } from '@nestjs/common';
import { instanceToPlain, plainToInstance } from '@kken94/class-transformer';
import { validate } from '@kken94/class-validator';

export const adminPipe = new ValidationPipe({
  groups: ['admin'],
  validatorPackage: { validate },
  transformerPackage: { plainToInstance, classToPlain: instanceToPlain },
});
// on the route: @UsePipes(adminPipe)
```

The global pipe runs too, before that of the route. It has no groups, so it applies every rule: with
`strictGroups: true` it leaves out those that belong to a group.

## The errors with their paths

By default the pipe answers with a list of messages, and writes the names of the parents before those of the children.
The message of an item, `tags[1] must be a string`, becomes `tags.tags[1] must be a string`. From NestJS 12, the option
`errorFormat: 'grouped'` of the pipe gives the messages as they are, under the path of each value:

```json
{
  "message": { "tags.1": ["tags[1] must be a string"], "billing.city": ["city must be a string"] },
  "error": "Bad Request",
  "statusCode": 400
}
```

With NestJS 11, or for another shape, write an `exceptionFactory`:

```typescript
import { BadRequestException, type ValidationError } from '@nestjs/common';

interface Issue {
  path: string;
  message: string;
}

function issuesOf(errors: ValidationError[], parents: string[] = []): Issue[] {
  return errors.flatMap(({ property, constraints = {}, children = [] }) => {
    // The error of a rule about a whole object has no property.
    const path = property === '' ? parents : [...parents, property];
    const own = Object.values(constraints).map(message => ({ path: path.join('.'), message }));
    return [...own, ...issuesOf(children, path)];
  });
}
// { path: 'tags.1', message: 'tags[1] must be a string' }
// { path: 'billing.city', message: 'city must be a string' }

export const exceptionFactory = (errors: ValidationError[]) => new BadRequestException(issuesOf(errors));
```

The pipe has no option for [the names of the client](validation.md#names-of-the-client), which an `@Expose({ name })`
gives to a property. Give it a `validate` that adds them:

```typescript
import { defaultMetadataStorage, TransformationType } from '@kken94/class-transformer';
import { validate, type ValidatorOptions } from '@kken94/class-validator';

export const validatorPackage = {
  validate: (object: object, options?: ValidatorOptions) =>
    validate(object, {
      ...options,
      propertyPath: (property, target) =>
        defaultMetadataStorage.findPlainPlace(target, property, TransformationType.PLAIN_TO_CLASS)?.path ?? [],
    }),
};
```

## Services in your rules

A [constraint class](custom-rules.md#custom-validation-classes) receives the providers of your application once
class-validator asks NestJS for it. In `main.ts`, after the application is made:

```typescript
import { useContainer } from '@kken94/class-validator';

useContainer(app.select(AppModule), { fallbackOnErrors: true });
```

Decorate the constraint class with `@Injectable()` too, and list it among the `providers` of the module.
[Using a service container](custom-rules.md#using-a-service-container) says what `fallbackOnErrors` does.

## A context for each request

A pipe is made once, and so are its options. For a [context](custom-rules.md#a-context-for-the-rules) of each request,
such as its user or its language, give the pipe a `validate` that reads an `AsyncLocalStorage`, which a middleware
fills:

```typescript
import { AsyncLocalStorage } from 'node:async_hooks';
import { type INestApplication } from '@nestjs/common';
import { validate, type ValidatorOptions } from '@kken94/class-validator';

const requests = new AsyncLocalStorage<{ language: string | undefined }>();

export function useRequestContext(app: INestApplication): void {
  app.use((request: { headers: Record<string, string | undefined> }, _response: unknown, next: () => void) => {
    requests.run({ language: request.headers['accept-language'] }, next);
  });
}

export const validatorPackage = {
  validate: (object: object, options?: ValidatorOptions) =>
    validate(object, { ...options, context: requests.getStore() }),
};
```

Your rules, conditions and messages read it as `args.context`. For [messages](messages.md#messages-for-every-rule) in
the language of the request, add the `messages` option in the same place.

## The mapped types of NestJS

`PartialType`, `PickType`, `OmitType` and `IntersectionType` of `@nestjs/mapped-types` load the original packages by
their names, and those of `@nestjs/swagger` are built on them. The classes that they make have none of the rules of this
package, nor the decorators of `@kken94/class-transformer`, and nothing says so when you compile. With
`forbidUnknownValues: true` every body of such a class is refused, with
`an unknown value was passed to the validate function`. Without it, every body passes.

Import them from this package instead. [Mapped types](mapped-types.md) has what they do:

```typescript
import { IsInt, IsString } from '@kken94/class-validator';
import { PartialType } from '@kken94/class-validator/mapped-types';

export class CreateUser {
  @IsString()
  name!: string;

  @IsInt()
  age!: number;
}

export class UpdateUser extends PartialType(CreateUser) {}
```

[nest-options]: https://docs.nestjs.com/application/validation#using-the-built-in-validationpipe
[refuse-a-value]:
  https://github.com/kKen94/class-transformer/blob/main/docs/recipes.md#how-do-i-answer-400-to-a-wrong-body
