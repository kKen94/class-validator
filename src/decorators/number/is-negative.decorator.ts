import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isNumeric } from '../../utils/numeric.util.js';

/**
 * The name of the rule of `@IsNegative()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NEGATIVE = 'isNegative';

/**
 * Checks if the value is a negative number smaller than zero, or a `bigint` that is.
 */
export function isNegative(value: unknown): boolean {
  return isNumeric(value) && value < 0;
}

/**
 * Checks if the value is a negative number smaller than zero, or a `bigint` that is.
 */
export function IsNegative(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsNegative()',
    {
      name: IS_NEGATIVE,
      validator: {
        validate: (value): boolean => isNegative(value),
        defaultMessage: () => '$property must be a negative number',
      },
    },
    validationOptions,
  );
}
