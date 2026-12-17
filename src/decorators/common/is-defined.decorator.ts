import { customValidationArgs } from '../../metadata/register-decorator.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import { propertyDecorator } from '../../utils/decorator.util.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import { buildMessage } from './validate-by.decorator.js';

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
 * Checks if value is defined (!== undefined, !== null).
 */
export function IsDefined(validationOptions?: ValidationOptions): MemberDecorator {
  return propertyDecorator('@IsDefined()', () => ({
    ...customValidationArgs(
      {
        name: IS_DEFINED,
        validator: {
          validate: (value): boolean => isDefined(value),
          defaultMessage: buildMessage(
            eachPrefix => eachPrefix + '$property should not be null or undefined',
            validationOptions,
          ),
        },
      },
      validationOptions,
    ),
    // A type of its own makes the executor apply the rule even when skipMissingProperties skips the others.
    type: ValidationTypes.IS_DEFINED,
  }));
}
