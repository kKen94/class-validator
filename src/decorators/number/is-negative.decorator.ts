import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsNegative()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NEGATIVE = 'isNegative';

/**
 * Checks if the value is a negative number smaller than zero.
 */
export function isNegative(value: unknown): boolean {
  return typeof value === 'number' && value < 0;
}

/**
 * Checks if the value is a negative number smaller than zero.
 */
export function IsNegative(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsNegative()',
    {
      name: IS_NEGATIVE,
      validator: {
        validate: (value): boolean => isNegative(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a negative number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
