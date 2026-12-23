import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * The options of `@ValidateNested()`.
 */
export interface ValidateNestedOptions extends ValidationOptions {
  /**
   * Whether the `whitelist` option of the validation holds for the object. With false its unknown properties are neither
   * removed nor reported; the objects nested in it follow their own `@ValidateNested()`. By default true.
   */
  whitelist?: boolean;
}

/**
 * Validates the object that the property holds against the rules of its class. With `each: true` it validates each item
 * of an array, a Set or a Map, and with `each: 'record'` each value of a plain object used as a dictionary.
 *
 * A value that is not one object, such as an array without `each`, fails with the key `nestedValidation`. So does a
 * missing one, unless a condition such as `@IsOptional()` lets it be missing.
 */
export function ValidateNested(validationOptions?: ValidateNestedOptions): MemberDecorator {
  return propertyDecorator('@ValidateNested()', () => ({
    type: ValidationTypes.NESTED_VALIDATION,
    validationOptions: { ...validationOptions },
    whitelist: validationOptions?.whitelist,
  }));
}
