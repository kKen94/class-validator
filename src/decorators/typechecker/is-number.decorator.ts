import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsNumber()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NUMBER = 'isNumber';

/**
 * Options to be passed to IsNumber decorator.
 */
export interface IsNumberOptions {
  /** Whether NaN passes: false by default. */
  allowNaN?: boolean;

  /** Whether Infinity and -Infinity pass: false by default. */
  allowInfinity?: boolean;

  /** The most decimal places that a finite number can have, counted as `String(value)` writes it. */
  maxDecimalPlaces?: number;
}

/**
 * The decimal places of a finite number. String(value) writes very small and very large numbers in exponent notation:
 * 1.5e-7 has the one decimal place of its mantissa plus seven from its exponent.
 */
function decimalPlaces(value: number): number {
  // split gives at least one part, the mantissa.
  const [mantissa, exponent = '0'] = String(value).split('e') as [string, string?];
  const fraction = mantissa.split('.')[1] ?? '';
  return Math.max(0, fraction.length - Number(exponent));
}

/**
 * Checks if a given value is a number.
 */
export function isNumber(value: unknown, options: IsNumberOptions = {}): value is number {
  if (typeof value !== 'number') {
    return false;
  }

  if (value === Infinity || value === -Infinity) {
    return !!options.allowInfinity;
  }

  if (Number.isNaN(value)) {
    return !!options.allowNaN;
  }

  if (options.maxDecimalPlaces !== undefined && decimalPlaces(value) > options.maxDecimalPlaces) {
    return false;
  }

  return Number.isFinite(value);
}

/**
 * Checks if a value is a number.
 */
export function IsNumber(options: IsNumberOptions = {}, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsNumber()',
    {
      name: IS_NUMBER,
      constraints: [options],
      validator: {
        validate: (value): boolean => isNumber(value, options),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a number conforming to the specified constraints',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
