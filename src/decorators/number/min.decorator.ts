import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { checkLimit, isNumeric } from '../../utils/numeric.util.js';

/**
 * The name of the rule of `@Min()`: the key of its failures in `ValidationError.constraints`.
 */
export const MIN = 'min';

/**
 * Checks if the first number is greater than or equal to the second. Either can be a `bigint`: a number and a `bigint`
 * compare by their values.
 */
export function min(num: unknown, min: number | bigint): boolean {
  return isNumeric(num) && isNumeric(min) && num >= min;
}

/**
 * Checks if the value is a number greater than or equal to the allowed minimum value. Either can be a `bigint`.
 */
export function Min(minValue: number | bigint, validationOptions?: ValidationOptions): MemberDecorator {
  checkLimit('@Min()', minValue);
  return namedValidateBy(
    '@Min()',
    {
      name: MIN,
      constraints: [minValue],
      validator: {
        validate: (value): boolean => min(value, minValue),
        defaultMessage: () => '$property must not be less than $constraint1',
      },
    },
    validationOptions,
  );
}
