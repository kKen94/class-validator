import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsDivisibleBy()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DIVISIBLE_BY = 'isDivisibleBy';

/**
 * Checks if value is a number that's divisible by another. The answer is exact for integer divisors. A fractional
 * divisor meets the rounding of binary floating point: 0.3 is not a multiple of 0.1, because neither is stored exactly.
 */
export function isDivisibleBy(value: unknown, num: number): boolean {
  return typeof value === 'number' && typeof num === 'number' && value % num === 0;
}

/**
 * Checks if value is a number that's divisible by another, which must be an integer other than zero.
 */
export function IsDivisibleBy(num: number, validationOptions?: ValidationOptions): MemberDecorator {
  // Fails when the class is defined: with zero no value would ever pass, and a fractional divisor would reject some
  // of its multiples because of floating-point rounding.
  if (!Number.isInteger(num) || num === 0) {
    throw new RangeError(`@IsDivisibleBy needs an integer divisor other than zero, got ${String(num)}.`);
  }
  return namedValidateBy(
    '@IsDivisibleBy()',
    {
      name: IS_DIVISIBLE_BY,
      constraints: [num],
      validator: {
        validate: (value): boolean => isDivisibleBy(value, num),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be divisible by $constraint1',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
