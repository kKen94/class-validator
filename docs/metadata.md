# Metadata

How a library reads the rules of a class, and where they are kept. An application does not need this page.

## Read the rules

The decorators keep their rules in the storage that `getMetadataStorage()` returns. `getTargetValidationMetadatas` gives
those of a class and its ancestors. After the class it takes the `always`, `strictGroups` and `groups` options of a
validation, to list the rules that apply to it:

```typescript
import { getMetadataStorage } from '@kken94/class-validator';

// the rules of Post and its ancestors, of every group
const rules = getMetadataStorage().getTargetValidationMetadatas(Post);
```

Each rule is a plain object, a `ValidationMetadata`:

| Field                | What it holds                                                                   |
| -------------------- | ------------------------------------------------------------------------------- |
| `target`             | the class that declares the rule, which can be an ancestor                      |
| `propertyName`       | the name of the property in the class                                           |
| `type`, `name`       | the kind of the rule, and for a check its name, such as `isEmail`               |
| `constraints`        | the arguments of the decorator, such as `[10, 20]` for `@Length(10, 20)`        |
| `each`               | `true` or `'record'` for a rule about the items, or `false`                     |
| `groups`, `always`   | when the rule applies: see [Validation groups](conditions.md#validation-groups) |
| `message`, `context` | the options of the decorator with these names                                   |
| `validateIf`         | the condition of the rule, to call with the object, the value and the arguments |
| `rules`              | the lists of a rule [made of lists](nested-objects.md#what-a-list-may-hold)     |
| `async`, `builtIn`   | whether the check returns a promise, and whether it is one of this package      |

The rules of [`@ValidateObject()`](conditions.md#object-rules) are listed apart, by
`getTargetObjectValidationMetadatas`, which takes the same arguments. `getTargets()` lists the classes that have rules
of their own. With standard decorators, a class is there once it was validated or described for the first time.

## The classes of nested objects

`nestedClassesOf(rule)` returns the classes of the objects that a rule validates, so that a framework can check them
when it starts:

```typescript
import { getMetadataStorage, nestedClassesOf } from '@kken94/class-validator';

const storage = getMetadataStorage();

export function classesWithoutRules(target: typeof Post): string[] {
  return storage
    .getTargetValidationMetadatas(target)
    .flatMap(rule => nestedClassesOf(rule))
    .filter(nested => nested !== undefined)
    .filter(nested => storage.getTargetValidationMetadatas(nested).length === 0)
    .map(nested => nested.name);
}
```

It gives `[Circle, Square]` for the `@AnyOf()` of a [drawing](nested-objects.md#one-of-several-rules), and an empty list
for a rule that only checks its value. `@ValidateNested()` gives `[undefined]`: the class is the one that the property
declares, which `findDeclaredType` of class-transformer tells.

## Data shared between copies

The rules are plain data on `globalThis`. Every copy of version 2 loaded in one process shares them, such as the ESM and
the CommonJS build, or two installs. Each copy has a storage of its own, with the methods of its release, and every
storage reads and changes the same rules, whichever copy loaded first.

| Key, a `Symbol.for`                            | What is there                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| `@kken94/class-validator.metadata-storage.v2`  | the rules, and the keys that instances did not take                |
| `@kken94/class-validator.container.v2`         | the container of `useContainer`                                    |
| `@kken94/class-validator.json-schema.v2`       | the schemas that `@JSONSchema` gives with `experimentalDecorators` |
| `@kken94/class-validator.decorator-entries.v2` | on the decorator metadata of a class, its rules                    |

Standard decorators leave their rules in the last place, and the first storage that looks the class up adds them to the
shared ones. Read the rules through `getMetadataStorage()` rather than by these keys.

`plainToInstance` of class-transformer 2 leaves there, for each instance, the keys of the plain object that its class
did not take, which [`forbidNonWhitelisted`](conditions.md#whitelisting) reports.

Within 2.x this data only gains fields. A value of another shape under one of the keys of `globalThis` makes the library
throw a `TypeError` instead of replacing it.

## Classes decorated with 1.x

The rules of version 1.x have another shape, under keys of their own, which this version cannot read. When 1.x decorated
a class or one of its ancestors, the validation, the schemas and the mapped types throw a `TypeError` that names it:
without its rules, anything would pass where `forbidUnknownValues` is off. Use one version of the package in a program,
that of the libraries that depend on it included:

```bash
npm ls @kken94/class-validator
```
