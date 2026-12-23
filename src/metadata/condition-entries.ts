import { ValidationTypes } from '../constants/validation-types.constant.js';
import type { ValidationOptions } from '../interfaces/validation-options.interface.js';
import type { StandardEntry } from './standard-metadata.js';

// The names of the conditions that more than their decorators look for, and the rules of those that the mapped types add
// too, so that they never differ.

/**
 * The name of the rule of `@IsOptional()`: a condition of the other rules of its property, which never fails itself.
 */
export const IS_OPTIONAL = 'isOptional';

/**
 * The name of the rule of `@IsUndefinable()`: a condition of the other rules of its property, which never fails itself.
 */
export const IS_UNDEFINABLE = 'isUndefinable';

/**
 * The name of the rule of `@AllowIf()`: a condition of the other rules of its property, which also tells the whitelist
 * whether the object may have the property.
 */
export const ALLOW_IF = 'allowIf';

/**
 * The rule of `@IsOptional()` on a property: the other rules of the property apply only when its value is neither null
 * nor undefined. It reads the value that the condition receives, as `@IsNullable` and `@IsUndefinable` do: under
 * `@ValidatePromise()`, the value that the promise resolves to.
 */
export function isOptionalEntry(propertyName: string, validationOptions?: ValidationOptions): StandardEntry {
  return {
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: IS_OPTIONAL,
    propertyName,
    constraints: [(_object: object, value: unknown): boolean => value !== null && value !== undefined],
    validationOptions,
  };
}

/**
 * The rule of `@IsUndefinable()` on a property: the other rules of the property apply only when its value is not
 * undefined, so that null is still validated.
 */
export function isUndefinableEntry(propertyName: string, validationOptions?: ValidationOptions): StandardEntry {
  return {
    type: ValidationTypes.CONDITIONAL_VALIDATION,
    name: IS_UNDEFINABLE,
    propertyName,
    constraints: [(_object: object, value: unknown): boolean => value !== undefined],
    validationOptions,
  };
}
