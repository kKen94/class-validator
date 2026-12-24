# Setup

What the package needs, the compiler settings for the two kinds of decorators of TypeScript, and what each compiler
supports. To install it, see the [README](../README.md#install); to move from another version, the
[migration guide](../MIGRATION.md).

## Requirements

- Node.js 22.12 or later, or a browser through a bundler. The code targets ES2022.
- TypeScript 5.2 or later, for the type declarations and for standard decorators.
- validator.js, which npm installs with this package. It is the only dependency.

The package has an ESM build for `import` and a CommonJS build for `require`. Both keep their rules as plain data on
`globalThis`, which every copy of this major version shares, so classes decorated through one build are validated by the
other, and `instanceof` recognizes the errors of either build: see
[The metadata storage](metadata.md#data-shared-between-copies).

Bundlers leave out the rules that nothing uses when they read the ESM build. A package of shared classes that is built
as CommonJS makes them read the other one, with every rule and the whole of validator.js: with esbuild, `validate()` and
a class with three rules are 323 kB of minified code, against 40 kB when that package is built as ES modules.

The types of the options of validator.js and of its locales, such as `IsEmailOptions` and `MobilePhoneLocale`, are
exports of this package, with a comment for what each option does and its default: install `@types/validator` only for
code of your own that imports validator.js.

Two packages are optional peer dependencies, which npm installs only when your application asks for them:

- libphonenumber-js, for [`@kken94/class-validator/phone`](decorators.md#phone-numbers);
- [`@kken94/class-transformer`](https://github.com/kKen94/class-transformer) 2.x, whose decorators the
  [JSON Schema](json-schema.md) generation and the [mapped types](mapped-types.md) read. With an earlier release of it
  npm stops with an `ERESOLVE` error.

## Standard decorators and experimentalDecorators

TypeScript has two implementations of decorators, and class-validator works with both:

- **Standard decorators**, the default since TypeScript 5.0, need a `target` other than `esnext`, such as `es2022`: see
  [Compilers and runtimes](#compilers-and-runtimes). class-validator needs TypeScript 5.2 or later, which gives
  decorators their metadata.
- **`experimentalDecorators`**, the earlier implementation, is turned on with `"experimentalDecorators": true` in
  `tsconfig.json`. Frameworks such as NestJS and routing-controllers use it.

Every decorator works in both, with these differences:

| Feature                          | Standard decorators                                                                           | `experimentalDecorators`                                                                               |
| -------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Members that take the decorators | public instance fields, `accessor` fields, getters and setters                                | public instance properties, getters and setters                                                        |
| `declare` fields                 | not allowed by TypeScript                                                                     | allowed                                                                                                |
| When the rules exist             | once the decorators of the class have run: static blocks see them, a class decorator does not | as soon as each decorator runs                                                                         |
| Order of the errors              | accessors, getters and setters first, then the other fields                                   | the order of the members in the class                                                                  |
| Custom decorators                | built on [`ValidateBy`](custom-rules.md#custom-decorators)                                    | built on `ValidateBy`, or functions that call [`registerDecorator`](custom-rules.md#registerdecorator) |
| Declared types in JSON Schema    | not available                                                                                 | with `emitDecoratorMetadata` and a `Reflect.getMetadata` polyfill                                      |

In both, a decorator on a `static` member, on a member named with a symbol, on a method or on a class throws a
`TypeError` when the class is defined, and so does a decorator on a `#private` member with standard decorators. Such
rules could never run, since validation reads the public instance properties.

Standard decorators keep their rules in the decorator metadata of the class. TypeScript 5.2 and later creates that
metadata only where `Symbol.metadata` exists, so class-validator defines `Symbol.metadata` when the runtime lacks it, as
it loads. A decorator that gets no metadata, as with TypeScript 5.0 and 5.1, throws a `TypeError` that says so when the
class is defined.

A class compiled with one implementation can extend a class compiled with the other: the rules of both apply.

## Compilers and runtimes

Node.js does not run decorators: a compiler turns them into JavaScript that it runs. Where a compiler leaves them as
they are, Node.js stops at the first with `SyntaxError: Invalid or unexpected token`. Each compiler needs its setting:

| Compiler                      | Standard decorators                                           | `experimentalDecorators`                                 |
| ----------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- |
| `tsc`, and Jest with ts-jest  | a `target` such as `es2022`, not `esnext`                     | the setting of that name                                 |
| esbuild                       | `--target=es2022`: it ignores the `target` of `tsconfig.json` | the setting of that name                                 |
| tsx                           | nothing                                                       | the setting of that name                                 |
| swc                           | `decorators: true` in `jsc.parser`                            | the same, and `legacyDecorator: true` in `jsc.transform` |
| Vite 8 and Vitest 5           | the plugin of swc, as below                                   | the setting of that name                                 |
| the type stripping of Node.js | never                                                         | never                                                    |

`tsc --init` writes `"target": "esnext"`: change it for standard decorators.

For standard decorators in Vite and Vitest, run `npm install --save-dev unplugin-swc @swc/core`, and write in
`vite.config.js`:

```js
import swc from 'unplugin-swc';

export default {
  plugins: [swc.vite({ jsc: { parser: { syntax: 'typescript', decorators: true } } })],
};
```

Vitest keeps the code that it compiled, and does not see that `tsconfig.json` changed: run `vitest --clearCache` after
you change these settings. Tried with Vite 8.4 and Vitest 5.1.

With `emitDecoratorMetadata`, `tsc`, Vite and Vitest also record the types that the properties declare, and swc does
with `decoratorMetadata: true` in `jsc.transform`; esbuild and tsx never do. Validation does not need them. Without
them, the [JSON Schema](json-schema.md) of a nested object needs the `@Type()` of class-transformer, or a
[`@JSONSchema()`](json-schema.md#jsonschema).

Standard decorators follow the TC39 proposals for decorators and for decorator metadata, at Stage 2.7 in December 2026:
what TypeScript emits for them may change before they become part of JavaScript.

## Class fields

From target ES2022, TypeScript compiles class fields with `useDefineForClassFields`: every field of a new instance is an
own property, `undefined` until it gets a value. A subclass that declares a field of its parent again, to add rules to
it, must then give it an initializer, such as `override password = '';`, or TypeScript reports error TS2612. With
`experimentalDecorators`, `declare password: string;` also works.

## Libraries built on the original package

Libraries such as routing-controllers 0.11 and class-validator-jsonschema 5 depend on `class-validator` by its name. npm
then installs it next to this package, and the two keep their rules apart: such a library does not see the rules that
you declare here. Take these instead:

| In place of                | Use                                                                            |
| -------------------------- | ------------------------------------------------------------------------------ |
| routing-controllers        | [`@kken94/routing-controllers`](https://github.com/kKen94/routing-controllers) |
| class-validator-jsonschema | [`@kken94/class-validator/json-schema`](json-schema.md)                        |
| `@nestjs/mapped-types`     | [`@kken94/class-validator/mapped-types`](mapped-types.md)                      |

The `ValidationPipe` of NestJS takes the packages that you give it: see [NestJS](nestjs.md).
