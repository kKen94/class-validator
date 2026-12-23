import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { checkLimit, isNumeric } from '../../utils/numeric.util.js';

/**
 * The name of the rule of `@Max()`: the key of its failures in `ValidationError.constraints`.
 */
export const MAX = 'max';

/**
 * Checks if the first number is less than or equal to the second. Either can be a `bigint`: a number and a `bigint`
 * compare by their values.
 */
export function max(num: unknown, max: number | bigint): boolean {
  return isNumeric(num) && isNumeric(max) && num <= max;
}

/**
 * Checks if the value is a number less than or equal to the allowed maximum value. Either can be a `bigint`.
 */
export function Max(maxValue: number | bigint, validationOptions?: ValidationOptions): MemberDecorator {
  checkLimit('@Max()', maxValue);
  return namedValidateBy(
    '@Max()',
    {
      name: MAX,
      constraints: [maxValue],
      validator: {
        validate: (value): boolean => max(value, maxValue),
        defaultMessage: () => '$property must not be greater than $constraint1',
      },
    },
    validationOptions,
  );
}
