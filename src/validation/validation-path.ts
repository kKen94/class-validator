import type { ValidatorOptions } from '../interfaces/validator-options.interface.js';
import type { Scope } from './pending-work.js';
import { ValidationDepthExceededError } from './validation-depth-exceeded-error.js';

/**
 * The limits of a validation whose options leave them out: 64 levels of nesting, as in System.Text.Json and in
 * class-transformer, and 1,000 failed values.
 */
const DEFAULT_LIMITS = { maxDepth: 64, maxErrors: 1000 } as const;

/** A limit of the options, checked: a positive integer or Infinity. */
export function limitOf(options: ValidatorOptions, name: keyof typeof DEFAULT_LIMITS): number {
  const { [name]: limit = DEFAULT_LIMITS[name] } = options;
  if (limit === Infinity || (Number.isInteger(limit) && limit > 0)) return limit;
  throw new RangeError(`The ${name} option must be a positive integer or Infinity, not ${String(limit)}.`);
}

/** What one validation has counted so far. */
interface Counts {
  /** The values that have failed. */
  failures: number;
  /** The runs that have been made. */
  runs: number;
}

/**
 * The objects and collections whose validation is in progress, from the innermost one up to the root. A nested value
 * found among them closes a cycle. A path, unlike a set of every object seen, still validates an object that two
 * properties share at both places.
 */
export interface Path {
  /** The object or the collection; undefined at the start of the path, outside the value given to the validation. */
  readonly value: object | undefined;
  readonly parent: Path | undefined;
  /** How many objects and collections the path holds, the value given to the validation included. */
  readonly depth: number;
  /** The scope that the work deferred under this value joins. */
  readonly scope: Scope | undefined;
  /** The counts of the validation, which every path of it shares. */
  readonly counts: Counts;
}

/** The start of the path of a validation. */
export function startPath(): Path {
  return { value: undefined, parent: undefined, depth: 0, scope: undefined, counts: { failures: 0, runs: 0 } };
}

/**
 * The step into an object or a collection whose properties or items the validation walks: one level deeper, within
 * the limit. The work deferred under it joins the scope given, the one of the parent by default.
 */
export function enter(parent: Path, value: object, maxDepth: number, scope: Scope | undefined = parent.scope): Path {
  const depth = parent.depth + 1;
  if (depth > maxDepth) throw new ValidationDepthExceededError(maxDepth);
  return { value, parent, depth, scope, counts: parent.counts };
}

/** Tells whether a value is on a path: validating it again would close a cycle. */
export function isInPath(path: Path, value: unknown): boolean {
  for (let node: Path | undefined = path; node !== undefined; node = node.parent) if (node.value === value) return true;
  return false;
}
