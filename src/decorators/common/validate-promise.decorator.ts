import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Resolve promise before validation
 */
export function ValidatePromise(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@ValidatePromise()', () => ({
    type: ValidationTypes.PROMISE_VALIDATION,
    validationOptions,
  }));
}
