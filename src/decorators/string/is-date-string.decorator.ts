import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import type * as ValidatorJS from 'validator';
import { isISO8601 } from './is-iso8601.decorator.js';

/**
 * The name of the rule of `@IsDateString()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DATE_STRING = 'isDateString';

/**
 * Checks if the string is a valid ISO 8601 date, as `isISO8601` does: it need not have a time or its offset.
 * If given value is not a string, then it returns false.
 */
export function isDateString(value: unknown, options?: ValidatorJS.IsISO8601Options): boolean {
  return isISO8601(value, options);
}

/**
 * Checks if the string is a valid ISO 8601 date, as `isISO8601` does: it need not have a time or its offset.
 * If given value is not a string, then it returns false.
 */
export function IsDateString(
  options?: ValidatorJS.IsISO8601Options,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsDateString()',
    {
      name: IS_DATE_STRING,
      constraints: [options],
      validator: {
        validate: (value): boolean => isDateString(value, options),
        defaultMessage: () => '$property must be a valid ISO 8601 date string',
      },
    },
    validationOptions,
  );
}
