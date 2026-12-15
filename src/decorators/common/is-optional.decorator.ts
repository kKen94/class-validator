import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

export const IS_OPTIONAL = 'isOptional';

/**
 * Checks if value is missing and if so, ignores all validators.
 */
export function IsOptional(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsOptional()', propertyName => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: IS_OPTIONAL,
    constraints: [
      (object: Record<string, unknown>): boolean => object[propertyName] !== null && object[propertyName] !== undefined,
    ],
    validationOptions,
  }));
}
