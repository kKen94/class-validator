import type { AnyClass, ClassConstructor } from '../interfaces/class-constructor.type.js';
import type { ValidationArguments } from '../interfaces/validation-arguments.interface.js';
import type { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidatorConstraintInterface } from '../interfaces/validator-constraint.interface.js';
import type { ValidationMetadataArgs } from '../interfaces/validation-metadata-args.interface.js';

/**
 * This metadata contains validation rules.
 */
export class ValidationMetadata {
  // -------------------------------------------------------------------------
  // Properties
  // -------------------------------------------------------------------------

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
   * Constraint class that performs validation, through an instance that the user's container may give. Used only for
   * custom validations.
   */
  constraintCls?: ClassConstructor<ValidatorConstraintInterface>;

  /**
   * Validator object that performs validation, such as those of the built-in decorators. The executor calls it
   * directly: nothing can be injected into it. Used only for custom validations.
   */
  validator?: ValidatorConstraintInterface;

  /**
   * Whether the validator object returns promises, so that validateSync skips it. A constraint class declares it in
   * `@ValidatorConstraint` instead.
   */
  async: boolean;

  /**
   * Array of constraints of this validation. Empty when the decorator has none, as ValidationArguments promises an
   * array to validators and messages.
   */
  constraints: any[];

  /**
   * Validation message to be shown in the case of error.
   */
  message?: string | ((args: ValidationArguments) => string);

  /**
   * Validation groups used for this validation.
   */
  groups: string[] = [];

  /**
   * Indicates if validation must be performed always, no matter of validation groups used.
   */
  always?: boolean;

  /**
   * Specifies if validated value is an array and each of its item must be validated.
   */
  each = false;

  /*
   * A transient set of data passed through to the validation result for response mapping
   */
  context?: any;

  /**
   * validation will be performed while the result is true
   */
  validateIf?: (object: any, value: any) => boolean;

  // -------------------------------------------------------------------------
  // Constructor
  // -------------------------------------------------------------------------

  constructor(args: ValidationMetadataArgs) {
    this.type = args.type;
    this.name = args.name;
    this.target = args.target;
    this.propertyName = args.propertyName;
    this.constraints = args.constraints ?? [];
    this.constraintCls = args.constraintCls;
    this.validator = args.validator;
    this.async = args.async ?? false;
    if (args.validationOptions) {
      this.message = args.validationOptions.message;
      this.groups = args.validationOptions.groups ?? [];
      this.always = args.validationOptions.always;
      this.each = args.validationOptions.each ?? false;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- the user's own value, any in the options too.
      this.context = args.validationOptions.context;
      this.validateIf = args.validationOptions.validateIf;
    }
  }
}
