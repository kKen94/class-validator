import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

export const IS_TIMEZONE = 'isTimeZone';

/**
 * Checks if the string represents a valid IANA timezone
 * If the given value is not a valid IANA timezone, then it returns false.
 */
export function isTimeZone(value: unknown): boolean {
  try {
    if (typeof value !== 'string') {
      return false;
    }

    /** Specifying an invalid time-zone will raise a `RangeError: Invalid time zone specified` error. */
    Intl.DateTimeFormat(undefined, { timeZone: value });

    return true;
  } catch {
    return false;
  }
}

/**
 * Checks if the string represents a valid IANA timezone
 * If the given value is not a valid IANA timezone, then it returns false.
 */
export function IsTimeZone(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsTimeZone()',
    {
      name: IS_TIMEZONE,
      validator: {
        validate: (value): boolean => isTimeZone(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid IANA time-zone',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
