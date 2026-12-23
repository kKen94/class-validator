import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsBigInt()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BIG_INT = 'isBigInt';

/**
 * Checks if value is a `bigint`, such as `10n`: a number is not one.
 */
export function isBigInt(value: unknown): value is bigint {
  return typeof value === 'bigint';
}

/**
 * Checks if value is a `bigint`, such as `10n`: a number is not one. JSON has none, and carries it as a string of
 * digits, which `@Type(() => BigInt)` of class-transformer turns into a `bigint`.
 */
export function IsBigInt(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBigInt()',
    {
      name: IS_BIG_INT,
      validator: {
        validate: (value): boolean => isBigInt(value),
        defaultMessage: () => '$property must be a bigint',
      },
    },
    validationOptions,
  );
}
