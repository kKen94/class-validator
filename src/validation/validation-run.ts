import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import type { KnownObjects } from './union-trial.js';
import { startPath, type Path } from './validation-path.js';
import { NO_RULES, type ValueRules } from './value-rules.js';

/** What a rule that failed leaves for the error of its value. */
export interface Failure {
  /** The key of the failure in the constraints of the error. */
  readonly key: string;
  readonly message: string;
  /** The `context` option of the rule. */
  readonly context: unknown;
  /** The constraints of the rule. */
  readonly constraints: unknown[];
  /** The place of the rule in the order in which the rules of the value started, whatever settles first. */
  readonly order: number;
}

/**
 * The validation of one value, and what it found. The errors are made from the runs once the validation is over, for
 * the values that failed: those that passed, which are most of them, cost none.
 */
export interface Run {
  /**
   * What the value is: a property of an object, an item of the collection that `holder` validates, an object as a
   * whole, or a value whose class has no rules. The last two are the value of `holder` once more: validated by one
   * alternative of `@AnyOf()`, or as an object whose outcome the alternatives share.
   */
  readonly kind: 'property' | 'item' | 'object' | 'unknown' | 'alternative' | 'shared';
  /** The name of the class of the object; empty for an object without a class. */
  readonly targetName: string;
  /** The object that holds the property, or the object as a whole. */
  readonly object: object;
  /** The name of the property in its class; empty for an object as a whole. An item has that of its collection. */
  readonly property: string;
  /**
   * The keys that lead to the property for whoever sent the object, when its class does not say them: those of a key
   * that the object did not take, whose last one is its `property`.
   */
  readonly keys: readonly [string, ...string[]] | undefined;
  /** The position of an item, or its key. */
  readonly key: unknown;
  /** The value: that of a promise takes the place of the promise once it has resolved. */
  value: unknown;
  /** The run whose value holds this one; undefined for the value given to the validation. */
  readonly holder: Run | undefined;
  readonly rules: ValueRules;
  /** The objects and collections above the value. */
  readonly path: Path;
  /**
   * For an item, whether its rules apply, for those whose `validateIf` option was asked about the collection: once for
   * all the items. The option of the other rules is still to be asked.
   */
  readonly answers: ReadonlyMap<ValidationMetadata, boolean> | undefined;
  /**
   * What the whitelist, which asks the conditions of `@AllowIf()` before the rules run, decided about a property.
   * Undefined when it did not apply.
   */
  readonly access: 'allowed' | 'refused' | undefined;
  /**
   * The place of the run in the order in which the runs of the validation were made. The runs of the values that one
   * value holds are made in the order of the values, whatever fails first.
   */
  readonly order: number;

  /** Whether a rule of the value failed, or one of a value that it holds. */
  hasFailed: boolean;
  /** Whether the `maxErrors` option left the value unchecked, or items of it, or a value that it holds. */
  isUnchecked: boolean;
  /** The rules of the items by their positions, for each `@IsTuple()` whose shape the value has. */
  tuples: (readonly ValueRules[])[] | undefined;
  /** What its unions found about the objects they met, outside of any other union. */
  known: KnownObjects | undefined;
  /** The failures of its own rules, in the order in which they failed. */
  failures: Failure[] | undefined;
  /** The runs of the values that it holds and that failed, in the order in which they failed. */
  children: Run[] | undefined;
}

/** An object whose properties are validated. */
export interface ObjectPlace {
  readonly object: object;
  /** The name of its class; empty for an object without a class. */
  readonly targetName: string;
  /** The run whose value the object is. */
  readonly holder: Run;
  /** The path of its properties, whose last object is the object. */
  readonly path: Path;
}

// The runs are made here only, all with the same fields in the same order: the engine then gives them one shape, which
// keeps the code that reads them fast.

/** The run of an object as a whole, or of a value without rules. */
export function objectRun(
  kind: 'object' | 'unknown',
  object: object,
  targetName: string,
  value: unknown,
  holder: Run | undefined,
  path: Path,
): Run {
  return {
    kind,
    targetName,
    object,
    property: '',
    keys: undefined,
    key: undefined,
    value,
    holder,
    rules: NO_RULES,
    path,
    answers: undefined,
    access: undefined,
    order: path.counts.places++,
    hasFailed: false,
    isUnchecked: false,
    tuples: undefined,
    known: undefined,
    failures: undefined,
    children: undefined,
  };
}

/** The run of the value given to a validation, which holds all the others: its value is set when the validation starts. */
export function startRun(): Run {
  return objectRun('object', {}, '', undefined, undefined, startPath());
}

/**
 * The run of a property of an object.
 *
 * @param keys - For a key that the object did not take, those that lead to it: the object does not have its value.
 */
export function propertyRun(
  place: ObjectPlace,
  property: string,
  rules: ValueRules,
  access?: Run['access'],
  keys?: Run['keys'],
): Run {
  const { object, targetName, holder, path } = place;
  return {
    kind: 'property',
    targetName,
    object,
    property,
    keys,
    key: undefined,
    value: keys === undefined ? (object as Record<string, unknown>)[property] : undefined,
    holder,
    rules,
    path,
    answers: undefined,
    access,
    order: path.counts.places++,
    hasFailed: false,
    isUnchecked: false,
    tuples: undefined,
    known: undefined,
    failures: undefined,
    children: undefined,
  };
}

/** The run of an item of the collection that a run validates. Its rules see the object that holds the property. */
export function itemRun(
  holder: Run,
  key: unknown,
  value: unknown,
  rules: ValueRules,
  path: Path,
  answers: Run['answers'],
): Run {
  const { targetName, object, property } = holder;
  return {
    kind: 'item',
    targetName,
    object,
    property,
    keys: undefined,
    key,
    value,
    holder,
    rules,
    path,
    answers,
    access: undefined,
    order: path.counts.places++,
    hasFailed: false,
    isUnchecked: false,
    tuples: undefined,
    known: undefined,
    failures: undefined,
    children: undefined,
  };
}

/**
 * The run of the value of another one, by one alternative of `@AnyOf()` or as an object that the alternatives share.
 *
 * @param order - Its place among the runs that the holder has.
 */
export function partRun(
  kind: 'alternative' | 'shared',
  holder: Run,
  rules: ValueRules,
  path: Path,
  order: number,
): Run {
  const { targetName, object, property, key, value } = holder;
  return {
    kind,
    targetName,
    object,
    property,
    keys: undefined,
    key,
    value,
    holder,
    rules,
    path,
    answers: undefined,
    access: undefined,
    order,
    hasFailed: false,
    isUnchecked: false,
    tuples: undefined,
    known: undefined,
    failures: undefined,
    children: undefined,
  };
}

/**
 * The run that shares the outcome of another one. An alternative keeps its own to itself: the value fails only when it
 * passes none.
 */
function runAbove(run: Run): Run | undefined {
  return run.kind === 'alternative' ? undefined : run.holder;
}

/** Records that the validation leaves a value unchecked, or items of it, and so every value above it too. */
export function leaveUnchecked(run: Run): void {
  for (let current: Run | undefined = run; current?.isUnchecked === false; current = runAbove(current)) {
    current.isUnchecked = true;
  }
}

/** Whether a value passed its rules, and every value that it holds passed its own. */
export function hasPassed(run: Run): boolean {
  return !run.hasFailed && !run.isUnchecked;
}

/** Records that a value failed, and so every value above it, each of which holds the one below. */
function markFailed(run: Run): void {
  let current: Run | undefined = run;
  while (current?.hasFailed === false) {
    current.hasFailed = true;
    const above = runAbove(current);
    if (above !== undefined) (above.children ??= []).push(current);
    current = above;
  }
}

/** Records the failure of a rule on the run of its value: the value counts once. */
export function addFailure(run: Run, failure: Failure): void {
  if (run.failures === undefined) run.path.counts.failures++;
  (run.failures ??= []).push(failure);
  markFailed(run);
}

/** How many values failed in a run, among its own and those that it holds. */
function countFailures({ failures, children = [] }: Run): number {
  return children.reduce((count, child) => count + countFailures(child), failures === undefined ? 0 : 1);
}

/** Sorts by the places: what fails first depends on the promises. */
export function byOrder(first: { readonly order: number }, second: { readonly order: number }): number {
  return first.order - second.order;
}

/**
 * Gives a value what other runs of the same value found inside it: those that an alternative of `@AnyOf()` holds, or
 * that of a shared object. The outcome of an object counts once, however many rules of the value validate it: twice at
 * each level, objects that hold one another would double it.
 *
 * @param order - Their place among the runs that the value holds.
 */
export function adopt(run: Run, parts: readonly Run[], order: number): void {
  const held = new Set(run.children?.map(({ children }) => children));
  for (const part of parts) {
    if (!part.hasFailed || (part.kind === 'shared' && held.has(part.children))) continue;
    run.path.counts.failures += countFailures(part);
    (run.children ??= []).push({ ...part, order });
    markFailed(run);
  }
}

/** The first of the failures or of the children of a run by their places: what fails first depends on the promises. */
function firstOf<T extends { readonly order: number }>(list: readonly T[]): T {
  return list.reduce((first, other) => (other.order < first.order ? other : first));
}

/** The message of the first failure of a run that failed: its own come first, then those of the values that it holds. */
export function firstMessage({ failures, children }: Run): string {
  if (failures !== undefined) return firstOf(failures).message;
  // A run without failures of its own fails for one of its children.
  return firstMessage(firstOf(children as readonly Run[]));
}
