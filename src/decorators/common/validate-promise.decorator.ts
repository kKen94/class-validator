import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Waits for the value that a promise, or any other thenable, resolves to, and validates it by the other rules of the
 * property. With `each`, it waits for each item of a collection. `validateSync`, which cannot wait, skips such values.
 */
export function ValidatePromise(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@ValidatePromise()', () => ({
    type: ValidationTypes.PROMISE_VALIDATION,
    validationOptions,
  }));
}
