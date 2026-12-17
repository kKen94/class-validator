import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@Equals()`: the key of its failures in `ValidationError.constraints`.
 */
export const EQUALS = 'equals';

/**
 * Checks if value matches ("===") the comparison.
 */
export function equals(value: unknown, comparison: unknown): boolean {
  return value === comparison;
}

/**
 * Checks if value matches ("===") the comparison.
 */
export function Equals(comparison: unknown, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@Equals()',
    {
      name: EQUALS,
      constraints: [comparison],
      validator: {
        validate: (value): boolean => equals(value, comparison),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be equal to $constraint1',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
