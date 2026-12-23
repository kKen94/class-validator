import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { StandardSchemaV1 } from '../interfaces/standard-schema.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { isPromise } from '../utils/index.js';
import { segmentOf } from './error-segments.js';
import { validateEagerly } from './validate.js';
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
 * A `transform` that returns anything but an instance of the class throws a `TypeError`, as does an error thrown by a
 * validator: the promise rejects instead when the validation is asynchronous.
 *
 * @param cls - The class whose rules validate the values.
 * @param options - How the instance is built, and the options of the validation.
 * @returns The validator, frozen.
 */
export function toStandardSchema<T extends object>(
  cls: ClassConstructor<T>,
  options: StandardSchemaOptions<T> = {},
): StandardSchemaV1<unknown, T> {
  const { transform, validator } = options;
  const name = cls.name || 'the class';

  const check = (instance: T): Result<T> | Promise<Result<T>> => {
    const resultOf = (errors: ValidationError[]): Result<T> =>
      errors.length === 0 ? { value: instance } : { issues: issuesOf(errors) };
    const errors = validateEagerly(instance, validator);
    return Array.isArray(errors) ? resultOf(errors) : errors.then(resultOf);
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
    const built = transform(value);
    return isPromise(built) ? Promise.resolve(built).then(checkBuilt) : checkBuilt(built);
  };

  return Object.freeze({
    '~standard': Object.freeze({ version: 1 as const, vendor: '@kken94/class-validator', validate }),
  });
}
