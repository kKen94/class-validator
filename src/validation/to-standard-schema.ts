import type { AbstractClass, AnyClass, ClosedClass } from '../interfaces/class-constructor.type.js';
import type { StandardSchemaV1 } from '../interfaces/standard-schema.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { checkClass } from '../utils/check-class.util.js';
import { isPromise } from '../utils/index.js';
import { placeInside, quoteName } from '../utils/printable-text.util.js';
import { segmentOf } from './error-segments.js';
import { validateEagerly } from './validate.js';
import { ValidationDepthExceededError } from './validation-depth-exceeded-error.js';
import type { ValidationError } from './validation-error.js';

/**
 * Options of `toStandardSchema`.
 */
export interface StandardSchemaOptions<T extends object> {
  /**
   * Builds the instance to validate from the input object, as `plain => plainToInstance(User, plain)` of
   * class-transformer does, and may return a promise of it. Without it, only instances of the class pass.
   */
  transform?: (value: object) => T | PromiseLike<T>;

  /**
   * The options of the validation.
   */
  validator?: ValidatorOptions;
}

type Result<T> = StandardSchemaV1.Result<T>;
type Issue = StandardSchemaV1.Issue;

/**
 * The issues of the errors of a validation, depth first: one for each failed constraint, with its message, or its key
 * when its message is empty, and the path that leads to its value. An error of an object as a whole, such as the error
 * of an unknown value, adds no segment to the path, and an issue with an empty path has none.
 */
function issuesOf(errors: readonly ValidationError[]): Issue[] {
  const issues: Issue[] = [];
  const walk = (children: readonly ValidationError[], path: readonly PropertyKey[]): void => {
    for (const error of children) {
      const segment = segmentOf(error);
      const errorPath = segment === undefined ? path : [...path, segment];
      for (const [key, message] of Object.entries(error.constraints ?? {})) {
        const text = message || key;
        issues.push(errorPath.length > 0 ? { message: text, path: errorPath } : { message: text });
      }
      if (error.children?.length) walk(error.children, errorPath);
    }
  };
  walk(errors, []);
  return issues;
}

/** The key of the name that class-transformer gives its errors on their prototypes, the same in each of its builds. */
const TRANSFORMER_CLASS_NAME = Symbol.for('@kken94/class-transformer.class-name.v2');

/** What a `TransformationError` of class-transformer says of the value of a client that it cannot transform. */
interface TransformationFailure {
  readonly message: string;
  readonly path: readonly (string | number)[];
  readonly reason: string;
}

/**
 * The issue of an error of class-transformer that tells what is wrong with the value of the client, such as the name of
 * a class that the discriminator does not list. Its message names the property alone, as those of the rules do, since
 * its path tells the rest; a value nested too deep has no path, which would have a key for each level. Undefined for
 * any other error.
 */
function transformIssueOf(error: unknown): Issue | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const name: unknown = Reflect.get(error, TRANSFORMER_CLASS_NAME);
  if (name === undefined) return undefined;
  const { message, path, reason } = error as TransformationFailure;
  if (name === 'MaxDepthExceededError' || path.length === 0) return { message };
  // The property that holds the value, and the positions of the value in the lists that it holds.
  const [first, ...others] = path.slice(Math.max(0, path.map(key => typeof key).lastIndexOf('string')));
  const property = typeof first === 'string' ? quoteName(first) : placeInside('', first);
  return { message: `${others.reduce(placeInside, property)} ${reason}`, path };
}

/** The issue of a value nested deeper than the validation walks; undefined for any other error, such as a validator's. */
function validationIssueOf(error: unknown): Issue | undefined {
  return error instanceof ValidationDepthExceededError ? { message: error.message } : undefined;
}

/** Makes what answers an error with its issue, and throws one that has none. */
function refusing(issueOf: typeof transformIssueOf): (error: unknown) => StandardSchemaV1.FailureResult {
  return error => {
    const issue = issueOf(error);
    if (issue === undefined) throw error;
    return { issues: [issue] };
  };
}

const refuseInput = refusing(transformIssueOf);
const refuseInstance = refusing(validationIssueOf);

/**
 * Makes a class a [Standard Schema](https://standardschema.dev) validator, which the libraries that accept one, such
 * as form libraries and frameworks, use as they use the schemas of zod or valibot. The validator validates an object
 * with the rules of the class: `transform` builds the instance from the input, and without it only instances of the
 * class pass. It answers at once when `transform` and the rules are synchronous, and with a promise otherwise.
 *
 * The result holds the instance when it passes, or an issue for each failed constraint, with its message and the path
 * of its value: the names of properties, the positions of the items of arrays and Sets, and the keys of Maps and of
 * records. With the `propertyPath` option of the validation, the names are those of the client. A value that is not an
 * object, or is an array, fails with one issue without a path, and is not given to `transform`.
 *
 * The errors that tell what is wrong with the input become issues: every `TransformationError` of class-transformer,
 * such as that of an object that names none of the classes it can have, with the path of the wrong value, and, without a
 * path, the error of a value nested deeper than the `maxDepth` of class-transformer or of the validation. Any other
 * error of `transform` is thrown, and so are the error of a validator and the `TypeError` of a `transform` that returns
 * anything but an instance of the class: the promise rejects instead when the validation is asynchronous.
 *
 * @param cls - The class whose rules validate the values. It may be abstract, when `transform` builds its subclasses.
 * @param options - How the instance is built, and the options of the validation.
 * @returns The validator, frozen.
 */
export function toStandardSchema<T extends object>(
  cls: AbstractClass<T>,
  options?: StandardSchemaOptions<T>,
): StandardSchemaV1<unknown, T>;
export function toStandardSchema<T extends object>(
  cls: ClosedClass<T>,
  options?: StandardSchemaOptions<T>,
): StandardSchemaV1<unknown, T>;
export function toStandardSchema<T extends object>(
  cls: AnyClass<T>,
  options: StandardSchemaOptions<T> = {},
): StandardSchemaV1<unknown, T> {
  checkClass('toStandardSchema', cls);
  const { transform, validator } = options;
  const name = cls.name || 'the class';

  const check = (instance: T): Result<T> | Promise<Result<T>> => {
    const resultOf = (errors: ValidationError[]): Result<T> =>
      errors.length === 0 ? { value: instance } : { issues: issuesOf(errors) };
    try {
      const errors = validateEagerly(instance, validator);
      return Array.isArray(errors) ? resultOf(errors) : errors.then(resultOf, refuseInstance);
    } catch (error) {
      return refuseInstance(error);
    }
  };
  const checkBuilt = (built: unknown): Result<T> | Promise<Result<T>> => {
    if (!(built instanceof cls)) {
      throw new TypeError(
        `The transform of toStandardSchema(${name}) returned a value that is not an instance of ${name}.`,
      );
    }
    return check(built);
  };

  const validate = (value: unknown): Result<T> | Promise<Result<T>> => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return { issues: [{ message: 'value must be an object' }] };
    }
    if (transform === undefined) {
      return value instanceof cls ? check(value) : { issues: [{ message: `value must be an instance of ${name}` }] };
    }
    let built: T | PromiseLike<T>;
    try {
      built = transform(value);
    } catch (error) {
      return refuseInput(error);
    }
    return isPromise(built) ? Promise.resolve(built).then(checkBuilt, refuseInput) : checkBuilt(built);
  };

  return Object.freeze({
    '~standard': Object.freeze({ version: 1 as const, vendor: '@kken94/class-validator', validate }),
  });
}
