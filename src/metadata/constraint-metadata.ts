import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';

/**
 * What `@ValidatorConstraint` declares about a constraint class. The executor takes the instance from the user's
 * container, which can inject services into it. It is plain data, which every copy of the library loaded in one
 * process shares.
 */
export interface ConstraintMetadata {
  /**
   * Target class which performs validation.
   */
  target: ClassConstructor<ValidatorConstraintInterface>;

  /**
   * Custom validation's name, that will be used as validation error type.
   */
  name?: string;

  /**
   * Indicates if this validation is asynchronous or not.
   */
  async: boolean;
}

/**
 * What `@ValidatorConstraint` declares about a constraint class: its name, and whether it is asynchronous, which it is
 * not by default.
 */
export function createConstraintMetadata(
  target: ClassConstructor<ValidatorConstraintInterface>,
  name?: string,
  async = false,
): ConstraintMetadata {
  return { target, name, async };
}
