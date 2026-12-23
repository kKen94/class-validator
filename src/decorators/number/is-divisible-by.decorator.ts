import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isNumeric } from '../../utils/numeric.util.js';

/**
 * The name of the rule of `@IsDivisibleBy()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DIVISIBLE_BY = 'isDivisibleBy';

/** An integer as a bigint; undefined for any other value, such as a fraction, which no bigint holds. */
function integerOf(value: number | bigint): bigint | undefined {
  return typeof value === 'bigint' || Number.isInteger(value) ? BigInt(value) : undefined;
}

/**
 * Checks if value is a number that's divisible by another. Either can be a `bigint`. The answer is exact for integer
 * divisors. A fractional divisor meets the rounding of binary floating point: 0.3 is not a multiple of 0.1, because
 * neither is stored exactly.
 */
export function isDivisibleBy(value: unknown, num: number | bigint): boolean {
  if (!isNumeric(value) || !isNumeric(num)) return false;
  if (typeof value === 'bigint' || typeof num === 'bigint') {
    // `%` throws for a bigint next to a number, and for a bigint divided by zero.
    const dividend = integerOf(value);
    const divisor = integerOf(num);
    if (dividend !== undefined && divisor !== undefined) return divisor !== 0n && dividend % divisor === 0n;
  }
  return Number(value) % Number(num) === 0;
}

/**
 * Checks if value is a number that's divisible by another, which must be an integer other than zero. Either can be a
 * `bigint`.
 */
export function IsDivisibleBy(num: number | bigint, validationOptions?: ValidationOptions): MemberDecorator {
  // Fails when the class is defined: with zero no value would ever pass, and a fractional divisor would reject some
  // of its multiples because of floating-point rounding.
  if (!integerOf(num)) {
    throw new RangeError(`@IsDivisibleBy needs an integer divisor other than zero, got ${String(num)}.`);
  }
  return namedValidateBy(
    '@IsDivisibleBy()',
    {
      name: IS_DIVISIBLE_BY,
      constraints: [num],
      validator: {
        validate: (value): boolean => isDivisibleBy(value, num),
        defaultMessage: () => '$property must be divisible by $constraint1',
      },
    },
    validationOptions,
  );
}
