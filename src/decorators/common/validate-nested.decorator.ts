import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * Validates the object that the property holds against the rules of its class, or each item of an array, a Set or a
 * Map. With `each`, the values of a record, a plain object whose prototype is `Object.prototype` or null, are validated
 * as those of a Map. A value that is not an object fails with the key `nestedValidation`; undefined is skipped, unless
 * `@IsDefined()` makes the property required.
 */
export function ValidateNested(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@ValidateNested()', () => ({
    type: ValidationTypes.NESTED_VALIDATION,
    validationOptions: { ...validationOptions },
  }));
}
