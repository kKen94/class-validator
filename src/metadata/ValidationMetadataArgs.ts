import type { AnyClass, ClassConstructor } from '../class-constructor.type.js';
import type { ValidationOptions } from '../decorator/ValidationOptions.js';
import type { ValidationTypes } from '../validation/ValidationTypes.js';
import type { ValidatorConstraintInterface } from '../validation/ValidatorConstraintInterface.js';

/**
 * Constructor arguments for ValidationMetadata class.
 */
export interface ValidationMetadataArgs {
  /**
   * Validation type.
   */
  type: ValidationTypes;

  /**
   * Validator name.
   */
  name?: string;

  /**
   * The class whose instances are validated.
   */
  target: AnyClass;

  /**
   * Property of the object to be validated.
   */
  propertyName: string;

  /**
   * Constraint class that performs validation. Used only for custom validations.
   */
  constraintCls?: ClassConstructor<ValidatorConstraintInterface>;

  /**
   * Validator object that performs validation, such as those of the built-in decorators. Used only for custom
   * validations.
   */
  validator?: ValidatorConstraintInterface;

  /**
   * Whether the validator object returns promises.
   */
  async?: boolean;

  /**
   * Array of constraints of this validation.
   */
  constraints?: unknown[];

  /**
   * Validation options.
   */
  validationOptions?: ValidationOptions;
}
