import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const ARRAY_MAX_SIZE = 'arrayMaxSize';

/**
 * Checks if the array's length is less or equal to the specified number.
 * If null or undefined is given then this function returns false.
 */
export function arrayMaxSize(array: unknown, max: number): boolean {
  return Array.isArray(array) && array.length <= max;
}

/**
 * Checks if the array's length is less or equal to the specified number.
 * If null or undefined is given then this function returns false.
 */
export function ArrayMaxSize(max: number, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@ArrayMaxSize()',
    {
      name: ARRAY_MAX_SIZE,
      constraints: [max],
      validator: {
        validate: (value): boolean => arrayMaxSize(value, max),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain no more than $constraint1 elements',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
