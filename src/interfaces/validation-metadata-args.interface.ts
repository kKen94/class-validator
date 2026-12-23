import type { AnyClass, ClassConstructor } from './class-constructor.type.js';
import type { ValidationOptions } from './validation-options.interface.js';
import type { ValidationMetadata } from '../metadata/validation-metadata.js';
import type { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorConstraintInterface } from './validator-constraint.interface.js';

/**
 * What describes a rule, from which the storage makes its `ValidationMetadata`: the options of the rule stay together,
 * as the decorator received them.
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
   * Property of the object to be validated; empty for a rule of the whole object.
   */
  propertyName: string;

  /**
   * Constraint class that performs validation, or an arrow function that returns it. Used only for custom validations.
   */
  constraintCls?:
    ClassConstructor<ValidatorConstraintInterface> | (() => ClassConstructor<ValidatorConstraintInterface>);

  /**
   * Validator object that performs validation, such as those of the built-in decorators. Used only for custom
   * validations.
   */
  validator?: ValidatorConstraintInterface;

  /**
   * Whether the validator object is one of this package.
   */
  builtIn?: boolean;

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

  /**
   * The lists of rules that a rule is made of, such as the alternatives of `@AnyOf()`.
   */
  rules?: readonly (readonly ValidationMetadata[])[];

  /**
   * The `whitelist` option of `@ValidateNested()`.
   */
  whitelist?: boolean;

  /**
   * The properties that a rule of the whole object reads; undefined for every property of the object.
   */
  properties?: readonly string[];

  /**
   * The property whose error reports a failure of a rule of the whole object; undefined for the object itself.
   */
  errorProperty?: string;
}
