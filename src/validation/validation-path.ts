import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import type { ValidationError } from './validation-error.js';

/**
 * The deepest nesting that validation walks when the options leave `maxDepth` out: 64 levels, as in System.Text.Json
 * and in class-transformer.
 */
const DEFAULT_MAX_DEPTH = 64;

/** The `maxDepth` option, checked: a positive integer or Infinity, 64 by default. */
export function maxDepthOf(options: ValidatorOptions): number {
  const { maxDepth = DEFAULT_MAX_DEPTH } = options;
  if (maxDepth === Infinity || (Number.isInteger(maxDepth) && maxDepth > 0)) return maxDepth;
  throw new RangeError(`The maxDepth option must be a positive integer or Infinity, not ${String(maxDepth)}.`);
}

/**
 * The work deferred while an object with rules of `@ValidateObject()` is validated: the async validators of its
 * properties and of the values nested in it. The object rules run once it has settled.
 */
export interface Scope {
  /** The deferred work, which more work can join while it runs. */
  readonly pending: Promise<void>[];
  /** The scope of the nearest object above with object rules, which waits for this one. */
  readonly parent: Scope | undefined;
}

/**
 * The objects and collections whose validation is in progress, from the innermost one up to the root. A nested value
 * found among them closes a cycle. A path, unlike a set of every object seen, still validates an object that two
 * properties share at both places.
 */
export interface Path {
  readonly value: object;
  readonly parent: Path | undefined;
  /** How many objects and collections the path holds, the value given to the validation included. */
  readonly depth: number;
  /** The scope that the work deferred under this value joins. */
  readonly scope: Scope | undefined;
}

/** Tells whether a value is on a path: validating it again would close a cycle. */
export function isInPath(path: Path | undefined, value: object): boolean {
  for (let node = path; node !== undefined; node = node.parent) if (node.value === value) return true;
  return false;
}

/** Waits for the work of a scope, including the work that joins it while it runs. */
export async function settleScope(scope: Scope): Promise<void> {
  while (scope.pending.length > 0) await Promise.all(scope.pending.splice(0));
}

/** Tells whether an error has failed constraints of its own. */
export function hasConstraints(error: ValidationError): boolean {
  return error.constraints !== undefined && Object.keys(error.constraints).length > 0;
}

/** Tells whether an error, or an error nested in it, has failed constraints. */
export function hasFailure(error: ValidationError): boolean {
  return hasConstraints(error) || error.children?.some(hasFailure) === true;
}

/**
 * Removes the errors of the values that passed, and the empty constraints of those whose nested values failed.
 */
export function stripEmptyErrors(errors: ValidationError[]): ValidationError[] {
  return errors.filter(error => {
    if (error.children) error.children = stripEmptyErrors(error.children);
    if (error.constraints && Object.keys(error.constraints).length > 0) return true;
    // Most errors belong to values that passed, and go as they are: deleting a key of each would turn it into a slow
    // dictionary object, which made validation a third slower.
    if (!error.children?.length) return false;
    delete error.constraints;
    return true;
  });
}
