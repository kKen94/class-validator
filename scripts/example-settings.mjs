// What the TypeScript examples of the documents need to compile: the names that they share, and the compiler settings.
// check-examples.mjs type-checks them against the build in dist/, and create-consumer.mjs writes them into a project
// that installs the packed package, for CI to type-check them with each supported version of TypeScript.

/**
 * The names the examples use without declaring them: the objects and the functions that an application would have,
 * and the classes that other examples declare. Each example is a module of its own, in which what it declares hides
 * these. The packages that an example imports and this repository does not install are declared here too, with only the
 * members that the examples use.
 */
export const PRELUDE = `declare class Post {
  title: string;
  text: string;
}
declare class Page {
  slug: string;
}
declare class AppModule {}
declare const BodyPipe: typeof import('@nestjs/common').ValidationPipe;
declare class UserNameFree {
  validate(userName: unknown): Promise<boolean>;
  defaultMessage(): string;
}
declare const post: Post;
declare const errors: import('@kken94/class-validator').ValidationError[];
declare const app: import('@nestjs/common').INestApplication;
declare const createUserSchema: import('@kken94/class-validator').StandardSchemaV1<unknown, object>;
declare function userExists(userName: string): Promise<boolean>;
declare module '@angular/core' {
  export interface WritableSignal<T> {
    (): T;
    set(value: T): void;
  }
  export function signal<T>(initialValue: T): WritableSignal<T>;
}
declare module '@angular/forms/signals' {
  import type { WritableSignal } from '@angular/core';
  import type { StandardSchemaV1 } from '@kken94/class-validator';
  export function form<T>(model: WritableSignal<T>, schema: (path: object) => void): object;
  export function validateStandardSchema(path: object, schema: StandardSchemaV1): void;
}
declare module '@nestjs/common' {
  export interface ValidationError {
    property: string;
    constraints?: Record<string, string>;
    children?: ValidationError[];
  }
  export class BadRequestException {
    constructor(response?: string | string[] | object);
  }
  export interface INestApplicationContext {
    select(module: abstract new (...args: any[]) => unknown): INestApplicationContext;
    get<TInput = any, TResult = TInput>(typeOrToken: (new (...args: any[]) => TInput) | Function | string | symbol): TResult;
  }
  export interface INestApplication extends INestApplicationContext {
    useGlobalPipes(...pipes: object[]): this;
    use(...args: any[]): this;
  }
  export interface ArgumentMetadata {
    type: 'body' | 'query' | 'param' | 'custom';
  }
  interface ValidationPipeOptions {
    transform?: boolean;
    groups?: string[];
    validatorPackage?: object;
    transformerPackage?: object;
    forbidUnknownValues?: boolean;
    exceptionFactory?: (errors: ValidationError[]) => unknown;
  }
  export class ValidationPipe {
    transform(value: any, metadata: ArgumentMetadata): Promise<any>;
    protected toValidate(metadata: ArgumentMetadata): boolean;
    constructor(options?: ValidationPipeOptions);
  }
  export class ParseArrayPipe {
    protected readonly validationPipe: ValidationPipe;
    constructor(options?: ValidationPipeOptions & { items?: new (...args: any[]) => unknown; stopAtFirstError?: boolean });
  }
}
declare module 'node:async_hooks' {
  export class AsyncLocalStorage<T> {
    run(store: T, callback: () => void): void;
    getStore(): T | undefined;
  }
}
declare module 'typedi' {
  export const Container: { get<T>(type: new (...args: any[]) => T): T };
}
declare module 'some-library' {
  export class Invoice {
    total: number;
  }
}
`;

/** The settings of the two compilations, as in a tsconfig.json: standard decorators, and experimentalDecorators. */
export const COMPILER_OPTIONS = {
  standard: {
    target: 'es2022',
    lib: ['es2022', 'dom'],
    module: 'nodenext',
    moduleResolution: 'nodenext',
    types: [],
    strict: true,
    // An example may declare a field without an initializer, as most applications do: the application or a
    // transformation sets it before the validation.
    strictPropertyInitialization: false,
    skipLibCheck: false,
    noEmit: true,
  },
  experimental: {
    target: 'es2022',
    lib: ['es2022', 'dom'],
    module: 'nodenext',
    moduleResolution: 'nodenext',
    types: [],
    strict: true,
    strictPropertyInitialization: false,
    skipLibCheck: false,
    noEmit: true,
    experimentalDecorators: true,
    emitDecoratorMetadata: true,
  },
};
