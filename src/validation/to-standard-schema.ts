import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { StandardSchemaV1 } from '../interfaces/standard-schema.type.js';
import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import { isPromise } from '../utils/index.js';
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

/** The segment of the path of an issue that names a property of a value, and the value of that property. */
interface Step {
  readonly segment: PropertyKey | undefined;
  readonly value: unknown;
}

function isPropertyKey(value: unknown): value is PropertyKey {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'symbol';
}

/**
 * How the errors of the properties of a value find their segments: the position of an item of an array or a Set, the
 * key of an entry of a Map, the name of a property of any other object. A value that cannot be followed, such as the
 * promise of a `@ValidatePromise()` property, gives the names of the properties, and nothing to follow below them.
 */
function stepsIn(container: unknown): (property: string) => Step {
  if (Array.isArray(container) || container instanceof Set) {
    const items: readonly unknown[] = Array.isArray(container) ? container : [...container];
    return property => {
      const index = Number(property);
      return Number.isInteger(index) && index >= 0 && String(index) === property
        ? { segment: index, value: items[index] }
        : { segment: property, value: undefined };
    };
  }
  if (container instanceof Map) {
    // The executor names an entry of a Map by its key as a string: the first entry whose key gives that string.
    const entries = new Map<string, [unknown, unknown]>();
    for (const [key, value] of container as Map<unknown, unknown>) {
      if (!entries.has(String(key))) entries.set(String(key), [key, value]);
    }
    return property => {
      const entry = entries.get(property);
      if (entry === undefined) return { segment: property, value: undefined };
      const [key, value] = entry;
      return { segment: isPropertyKey(key) ? key : property, value };
    };
  }
  if (typeof container === 'object' && container !== null && !isPromise(container)) {
    return property => ({ segment: property, value: Reflect.get(container, property) });
  }
  return property => ({ segment: property, value: undefined });
}

/**
 * The issues of the errors of a validation, depth first: one for each failed constraint, with its message, or its key
 * when its message is empty, and the path of its property from the validated instance. An error of the object itself,
 * such as the error of an unknown value, adds no segment to the path, and an issue with an empty path has none.
 */
function issuesOf(instance: object, errors: readonly ValidationError[]): Issue[] {
  const issues: Issue[] = [];
  const walk = (container: unknown, children: readonly ValidationError[], path: readonly PropertyKey[]): void => {
    const steps = stepsIn(container);
    for (const error of children) {
      const step: Step = error.property ? steps(error.property) : { segment: undefined, value: container };
      const errorPath = step.segment === undefined ? path : [...path, step.segment];
      for (const [key, message] of Object.entries(error.constraints ?? {})) {
        const text = message || key;
        issues.push(errorPath.length > 0 ? { message: text, path: errorPath } : { message: text });
      }
      if (error.children?.length) walk(step.value, error.children, errorPath);
    }
  };
  walk(instance, errors, []);
  return issues;
}

/**
 * Makes a class a [Standard Schema](https://standardschema.dev) validator, which the libraries that accept one, such
 * as form libraries and frameworks, use as they use the schemas of zod or valibot. The validator validates an object
 * with the rules of the class: `transform` builds the instance from the input, and without it only instances of the
 * class pass. It answers at once when `transform` and the rules are synchronous, and with a promise otherwise.
 *
 * The result holds the instance when it passes, or an issue for each failed constraint, with its message and the path
 * of its property: the positions of the items of arrays and Sets, the keys of Maps and the names of properties. A
 * value that is not an object, or is an array, fails with one issue without a path, and is not given to `transform`.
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
      errors.length === 0 ? { value: instance } : { issues: issuesOf(instance, errors) };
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
