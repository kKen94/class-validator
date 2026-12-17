import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@ArrayMaxSize()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
