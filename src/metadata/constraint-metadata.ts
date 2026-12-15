import type { ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';

/**
 * What `@ValidatorConstraint` declares about a constraint class. The executor takes the instance from the user's
 * container, which can inject services into it.
 */
export class ConstraintMetadata {
  // -------------------------------------------------------------------------
  // Properties
  // -------------------------------------------------------------------------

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

  // -------------------------------------------------------------------------
  // Constructor
  // -------------------------------------------------------------------------

  constructor(target: ClassConstructor<ValidatorConstraintInterface>, name?: string, async = false) {
    this.target = target;
    this.name = name;
    this.async = async;
  }
}
