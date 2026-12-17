import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * The name of the rule of `@IsNullable()`: a condition of the other rules of its property, which never fails itself.
 */
export const IS_NULLABLE = 'isNullable';

/**
 * Ignores the other validators of the property when its value is null. An undefined value is still validated, so the
 * property stays required: `@IsOptional` accepts both null and undefined, `@IsUndefinable` only undefined.
 */
export function IsNullable(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsNullable()', () => ({
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: IS_NULLABLE,
    constraints: [(_object: object, value: unknown): boolean => value !== null],
    validationOptions,
  }));
}
