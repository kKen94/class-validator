import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const IS_NEGATIVE = 'isNegative';

/**
 * Checks if the value is a negative number smaller than zero.
 */
export function isNegative(value: unknown): boolean {
  return typeof value === 'number' && value < 0;
}

/**
 * Checks if the value is a negative number smaller than zero.
 */
export function IsNegative(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsNegative()',
    {
      name: IS_NEGATIVE,
      validator: {
        validate: (value): boolean => isNegative(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a negative number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
