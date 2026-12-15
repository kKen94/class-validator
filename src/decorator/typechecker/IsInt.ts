import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const IS_INT = 'isInt';

/**
 * Checks if value is an integer.
 */
export function isInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isInteger(val);
}

/**
 * Checks if value is an integer.
 */
export function IsInt(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsInt()',
    {
      name: IS_INT,
      validator: {
        validate: (value): boolean => isInt(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be an integer number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
