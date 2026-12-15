import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const NOT_EQUALS = 'notEquals';

/**
 * Checks if value does not match ("!==") the comparison.
 */
export function notEquals(value: unknown, comparison: unknown): boolean {
  return value !== comparison;
}

/**
 * Checks if value does not match ("!==") the comparison.
 */
export function NotEquals(comparison: unknown, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@NotEquals()',
    {
      name: NOT_EQUALS,
      constraints: [comparison],
      validator: {
        validate: (value): boolean => notEquals(value, comparison),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property should not be equal to $constraint1',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
