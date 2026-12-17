import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import type { ValidationError } from './validation-error.js';
import type { Path, Scope } from './validation-path.js';

// The steps of the validation of an object, which the executor runs.

/** The condition of `@ValidateIf` and `@IsOptional`, kept as the first constraint of their rule. */
export type Condition = (object: object, value: unknown) => boolean;

/** One validator of a rule: a rule of a constraint class has one for each `@ValidatorConstraint` of the class. */
export interface Check {
  readonly metadata: ValidationMetadata;
  readonly validator: ValidatorConstraintInterface | ClassConstructor<ValidatorConstraintInterface>;
  /** The key of its failure in the constraints of the error. */
  readonly key: string;
  readonly async: boolean;
}

/** The rules of a class for one validation. */
export interface ClassRules {
  /** The rules of each property, in the order they run. */
  readonly byProperty: Readonly<Record<string, ValidationMetadata[]>>;
  /** The checks of the rules of `@ValidateObject()`, in the order they run. */
  readonly objectChecks: readonly Check[];
}

/** The validation of one property: its checks in the order they run, and whether its nested values follow them. */
export interface PropertyRun {
  readonly object: object;
  readonly value: unknown;
  readonly metadatas: ValidationMetadata[];
  readonly checks: Check[];
  readonly validatesNested: boolean;
  readonly error: ValidationError;
  readonly path: Path;
}

/** The rules of `@ValidateObject()` of one object, which run once its properties have been validated. */
export interface ObjectRun {
  readonly object: object;
  readonly checks: readonly Check[];
  /** The errors of the properties of the object, which the object rules read and report into. */
  readonly errors: ValidationError[];
  /** The error of the object itself, whose property is empty. */
  readonly objectError: ValidationError;
  /** The properties whose rules, or nested values, failed before the object rules ran. */
  readonly failed: ReadonlySet<string>;
  /** The scope that the work of the object rules joins: the one of the nearest object above with object rules. */
  readonly scope: Scope | undefined;
}

/**
 * Tells whether an object rule reads a property that failed: one of its `properties`, or any property of the object
 * when it lists none. The failures of the other object rules do not count: they never make a value unfit to read.
 */
export function readsFailure(run: ObjectRun, metadata: ValidationMetadata): boolean {
  const { properties } = metadata;
  return properties === undefined ? run.failed.size > 0 : properties.some(property => run.failed.has(property));
}
