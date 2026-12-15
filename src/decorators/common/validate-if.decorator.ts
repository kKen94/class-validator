import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Ignores the other validators on a property when the provided condition function returns false.
 */
export function ValidateIf(
  condition: (object: any, value: any) => boolean,
  validationOptions?: ValidationOptions
): MemberDecorator {
  return propertyDecorator('@ValidateIf()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    constraints: [condition],
    validationOptions,
  }));
}
