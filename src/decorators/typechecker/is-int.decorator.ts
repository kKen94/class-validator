import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsInt()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_INT = 'isInt';

/**
 * Checks if value is an integer.
 */
export function isInt(val: unknown): val is number {
  return typeof val === 'number' && Number.isInteger(val);
}

/**
 * Checks if value is an integer.
 */
export function IsInt(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsInt()',
    {
      name: IS_INT,
      validator: {
        validate: (value): boolean => isInt(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be an integer number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
