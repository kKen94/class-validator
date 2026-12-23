// The TypeScript examples of README.md, as check-readme.mjs type-checks them against the build in dist/, and as
// create-consumer.mjs writes them into a project that installs the packed package, for CI to type-check them with
// each supported version of TypeScript.
import { readFileSync } from 'node:fs';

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
declare class UserNameFree {
  validate(userName: unknown): Promise<boolean>;
  defaultMessage(): string;
}
declare const post: Post;
declare const errors: import('@kken94/class-validator').ValidationError[];
declare const app: import('@nestjs/common').INestApplication;
declare function userExists(userName: string): Promise<boolean>;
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
  }
  export class ValidationPipe {
    constructor(options?: {
      validatorPackage?: object;
      transformerPackage?: object;
      forbidUnknownValues?: boolean;
      exceptionFactory?: (errors: ValidationError[]) => unknown;
    });
  }
}
declare module '@kken94/class-transformer' {
  export enum TransformationType {
    PLAIN_TO_CLASS,
    CLASS_TO_PLAIN,
    CLASS_TO_CLASS,
  }
  export function plainToInstance<T>(cls: abstract new (...args: never[]) => T, plain: object): T;
  export function instanceToPlain(object: unknown): Record<string, unknown>;
  export function Expose(options?: { name?: string; path?: string[] }): (target: any, context: any) => void;
  export function Type(typeFunction: () => abstract new (...args: any[]) => unknown): (target: any, context: any) => void;
  export const defaultMetadataStorage: import('@kken94/class-validator/json-schema').ClassTransformerMetadataStorage & {
    findPlainPlace(
      target: abstract new (...args: never[]) => unknown,
      propertyName: string,
      transformationType: TransformationType,
    ): { readonly path: readonly string[] } | undefined;
  };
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

const OPENING_FENCE = /^( *)(`{3,}|~{3,})\s*(\S*)/;
const SKIPPED = /^<!-- not compiled: .+ -->$/;

/**
 * Reads the examples of a Markdown file: its code blocks fenced as `typescript` or `ts`, but the ones that follow a
 * line `<!-- not compiled: <reason> -->`. Blank lines may come between that line and its block, as Prettier puts one
 * there.
 *
 * @param {string} path - The Markdown file.
 * @returns {{ line: number; code: string }[]} Each example with the line of the file where its code starts.
 */
export function readExamples(path) {
  const lines = readFileSync(path, 'utf8').split('\n');
  /** @type {{ line: number; code: string }[]} */
  const examples = [];
  for (let index = 0; index < lines.length; index++) {
    const opening = OPENING_FENCE.exec(lines[index] ?? '');
    if (!opening) continue;
    const [, indent = '', fence = '', language] = opening;
    // The block ends at a line of the same fence character, at least as long as the opening fence.
    const closing = lines.findIndex((line, after) => {
      const trimmed = line.trim();
      return after > index && trimmed.length >= fence.length && [...trimmed].every(char => char === fence[0]);
    });
    const end = closing === -1 ? lines.length : closing;
    const previous = lines.slice(0, index).findLast(line => line.trim() !== '') ?? '';
    if ((language === 'typescript' || language === 'ts') && !SKIPPED.test(previous.trim())) {
      const code = lines.slice(index + 1, end).map(line => line.slice(indent.length));
      examples.push({ line: index + 2, code: code.join('\n') });
    }
    index = end;
  }
  return examples;
}
