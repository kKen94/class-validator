import { customValidationArgs } from '../../register-decorator.js';
import { ValidationTypes } from '../../validation/ValidationTypes.js';
import { propertyDecorator } from '../decorator-helpers.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import type { ValidationOptions } from '../ValidationOptions.js';
import { buildMessage } from './ValidateBy.js';

export const IS_DEFINED = ValidationTypes.IS_DEFINED;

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
            validationOptions
          ),
        },
      },
      validationOptions
    ),
    // A type of its own makes the executor apply the rule even when skipMissingProperties skips the others.
    type: ValidationTypes.IS_DEFINED,
  }));
}
