import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isNumeric } from '../../utils/numeric.util.js';

/**
 * The name of the rule of `@IsPositive()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_POSITIVE = 'isPositive';

/**
 * Checks if the value is a positive number greater than zero, or a `bigint` that is.
 */
export function isPositive(value: unknown): boolean {
  return isNumeric(value) && value > 0;
}

/**
 * Checks if the value is a positive number greater than zero, or a `bigint` that is.
 */
export function IsPositive(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsPositive()',
    {
      name: IS_POSITIVE,
      validator: {
        validate: (value): boolean => isPositive(value),
        defaultMessage: () => '$property must be a positive number',
      },
    },
    validationOptions,
  );
}
