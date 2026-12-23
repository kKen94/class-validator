import type { ValidationMetadata } from '../metadata/validation-metadata.js';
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
}

/**
 * The validation of one value, and what it found. The errors are made from the runs once the validation is over, for
 * the values that failed: those that passed, which are most of them, cost none.
 */
export interface Run {
  /**
   * What the value is: a property of an object, an item of the collection that `holder` validates, an object as a
   * whole, or a value whose class has no rules.
   */
  readonly kind: 'property' | 'item' | 'object' | 'unknown';
  /** The name of the class of the object; empty for an object without a class. */
  readonly targetName: string;
  /** The object that holds the property, or the object as a whole. */
  readonly object: object;
  /** The name of the property in its class; empty for an object as a whole. An item has that of its collection. */
  readonly property: string;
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
   * For an item, the rules that their `validateIf` option leaves out, which is asked once, about the collection.
   * Undefined when it is still to be asked.
   */
  readonly left: ReadonlySet<ValidationMetadata> | undefined;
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
  /** The failures of its own rules, in the order they failed. */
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
    key: undefined,
    value,
    holder,
    rules: NO_RULES,
    path,
    left: undefined,
    access: undefined,
    order: path.counts.runs++,
    hasFailed: false,
    isUnchecked: false,
    failures: undefined,
    children: undefined,
  };
}

/** The run of the value given to a validation, which holds all the others: its value is set when the validation starts. */
export function startRun(): Run {
  return objectRun('object', {}, '', undefined, undefined, startPath());
}

/** The run of a property of an object. */
export function propertyRun(place: ObjectPlace, property: string, rules: ValueRules, access?: Run['access']): Run {
  const { object, targetName, holder, path } = place;
  return {
    kind: 'property',
    targetName,
    object,
    property,
    key: undefined,
    value: (object as Record<string, unknown>)[property],
    holder,
    rules,
    path,
    left: undefined,
    access,
    order: path.counts.runs++,
    hasFailed: false,
    isUnchecked: false,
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
  left: Run['left'],
): Run {
  const { targetName, object, property } = holder;
  return {
    kind: 'item',
    targetName,
    object,
    property,
    key,
    value,
    holder,
    rules,
    path,
    left,
    access: undefined,
    order: path.counts.runs++,
    hasFailed: false,
    isUnchecked: false,
    failures: undefined,
    children: undefined,
  };
}

/** Records that the validation leaves a value unchecked, or items of it, and so every value above it too. */
export function leaveUnchecked(run: Run): void {
  for (let current: Run | undefined = run; current?.isUnchecked === false; current = current.holder) {
    current.isUnchecked = true;
  }
}

/** Whether a value passed its rules, and every value that it holds passed its own. */
export function hasPassed(run: Run): boolean {
  return !run.hasFailed && !run.isUnchecked;
}

/** Records the failure of a rule on the run of its value: the value counts once, and every value above it has failed. */
export function addFailure(run: Run, failure: Failure): void {
  if (run.failures === undefined) run.path.counts.failures++;
  (run.failures ??= []).push(failure);
  for (let current: Run | undefined = run; current?.hasFailed === false; current = current.holder) {
    current.hasFailed = true;
    if (current.holder !== undefined) (current.holder.children ??= []).push(current);
  }
}
