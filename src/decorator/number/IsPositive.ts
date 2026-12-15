import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const IS_POSITIVE = 'isPositive';

/**
 * Checks if the value is a positive number greater than zero.
 */
export function isPositive(value: unknown): boolean {
  return typeof value === 'number' && value > 0;
}

/**
 * Checks if the value is a positive number greater than zero.
 */
export function IsPositive(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsPositive()',
    {
      name: IS_POSITIVE,
      validator: {
        validate: (value): boolean => isPositive(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a positive number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
