import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import { cycleHint, isLazy } from '../utils/lazy-value.util.js';
import { getSharedData } from './shared-data.js';
import type { ValidationMetadata } from './validation-metadata.js';

type ConstraintClass = ClassConstructor<ValidatorConstraintInterface>;

/**
 * Throws unless a value is a class decorated with `@ValidatorConstraint`: the executor finds how to run a constraint
 * class through that decorator alone, and would skip the rule without it.
 *
 * @param place - Where its rule is, for the error, such as ` on User.email`; empty while the rule is being made.
 * @param hint - The sentence that ends the error about a value that is no class.
 */
function assertDecorated(value: unknown, place: string, hint: string): asserts value is ConstraintClass {
  if (typeof value !== 'function') {
    throw new TypeError(
      `A class decorated with @ValidatorConstraint was expected${place}, got ${typeof value}.${hint}`,
    );
  }
  if (!getSharedData().constraints.has(value as ConstraintClass)) {
    throw new TypeError(
      `${value.name || 'An anonymous class'} is used as a constraint${place}, but has no @ValidatorConstraint ` +
        'decorator.',
    );
  }
}

/**
 * Throws unless a decorator was given a class decorated with `@ValidatorConstraint`, or an arrow function, whose class
 * is checked when its rule is first used.
 *
 * @param example - The same call with an arrow function, for the error, such as `@Validate(() => IsUnique)`.
 */
export function assertConstraintClass(
  given: unknown,
  example: string,
): asserts given is ConstraintClass | (() => ConstraintClass) {
  if (!isLazy(given)) assertDecorated(given, '', cycleHint(example));
}

/**
 * The constraint class of a rule that a validation or a schema is about to use; undefined for a rule without one. A
 * class given as an arrow function is read here, and checked, which its decorator could not do.
 */
export function usedConstraintClassOf(metadata: ValidationMetadata): ConstraintClass | undefined {
  const { constraintCls, target, propertyName } = metadata;
  if (!isLazy(constraintCls)) return constraintCls;
  const constraintClass = constraintCls();
  assertDecorated(constraintClass, ` on ${propertyName === '' ? target.name : `${target.name}.${propertyName}`}`, '');
  return constraintClass;
}

/** The constraint class of a rule; undefined for a rule without one, or while a cycle of imports keeps it unread. */
export function constraintClassOf(metadata: ValidationMetadata): ConstraintClass | undefined {
  try {
    return usedConstraintClassOf(metadata);
  } catch {
    // A lookup of the rules of a class can come before the modules of the cycle have run: the class is used later.
    return undefined;
  }
}
