import { customValidationArgs } from '../../metadata/register-decorator.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';

/**
 * The name of the rule of `@IsDefined()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DEFINED: 'isDefined' = ValidationTypes.IS_DEFINED;

/**
 * Checks if value is defined (!== undefined, !== null).
 */
export function isDefined<T>(value: T | undefined | null): value is T {
  return value !== undefined && value !== null;
}

/**
 * Checks if value is defined (!== undefined, !== null). The rule runs before the others, whatever the skip options say,
 * but not when a condition on the same property, such as `@IsOptional()`, skips its rules.
 */
export function IsDefined(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsDefined()', () => ({
    ...customValidationArgs(
      {
        name: IS_DEFINED,
        validator: {
          validate: (value): boolean => isDefined(value),
          defaultMessage: () => '$property should not be null or undefined',
        },
      },
      validationOptions,
    ),
    builtIn: true,
    // A type of its own makes the executor apply the rule even when skipMissingProperties skips the others.
    type: ValidationTypes.IS_DEFINED,
  }));
}
