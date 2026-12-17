import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@NotEquals()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
