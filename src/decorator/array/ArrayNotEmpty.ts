import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const ARRAY_NOT_EMPTY = 'arrayNotEmpty';

/**
 * Checks if given array is not empty.
 * If null or undefined is given then this function returns false.
 */
export function arrayNotEmpty(array: unknown): boolean {
  return Array.isArray(array) && array.length > 0;
}

/**
 * Checks if given array is not empty.
 * If null or undefined is given then this function returns false.
 */
export function ArrayNotEmpty(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@ArrayNotEmpty()',
    {
      name: ARRAY_NOT_EMPTY,
      validator: {
        validate: (value): boolean => arrayNotEmpty(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property should not be empty', validationOptions),
      },
    },
    validationOptions
  );
}
