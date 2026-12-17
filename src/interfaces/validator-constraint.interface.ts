import type { ValidationArguments } from './validation-arguments.interface.js';

/**
 * Custom validators must implement this interface to provide custom validation logic.
 */
export interface ValidatorConstraintInterface {
  /**
   * Method to be called to perform custom validation over given value. A validator that returns a promise must be
   * declared async, so that validateSync skips it. The value is whatever the property holds: an implementation that
   * declares a narrower type, such as `validate(text: string)`, still receives values of other types, and checks them.
   */
  validate(value: unknown, validationArguments: ValidationArguments): Promise<boolean> | boolean;

  /**
   * Gets default message when validation for this constraint fail.
   */
  defaultMessage?(validationArguments: ValidationArguments): string;
}
