import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsTimeZone()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_TIMEZONE = 'isTimeZone';

/**
 * How the runtime writes the offsets from UTC that it takes as time zones, such as '+01:00': Node.js 22 and later accept
 * them, also written with other signs such as U+2212 MINUS SIGN, but they name no zone of the IANA database, and have
 * none of its rules, such as daylight saving time.
 */
const OFFSET = /^[+-]/;

/**
 * Checks if the string names a time zone of the IANA database, such as 'Europe/Rome', as the `Intl` API of the
 * runtime knows it: names are matched whatever their case, and the aliases it keeps, such as 'UTC' or 'Asia/Calcutta',
 * count too. Offsets such as '+01:00' are not time zones, however their sign is written. If the given value is not a
 * valid IANA timezone, then it returns false.
 */
export function isTimeZone(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  let zone: string;
  try {
    // An unknown time zone throws a RangeError.
    zone = new Intl.DateTimeFormat(undefined, { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return false;
  }
  // The zone as the runtime resolved it, which writes every offset it accepts with an ASCII sign.
  return !OFFSET.test(zone);
}

/**
 * Checks if the string names a time zone of the IANA database, such as 'Europe/Rome'. Names are matched whatever
 * their case, aliases such as 'UTC' count, and offsets such as '+01:00' do not. If the given value is not a valid IANA
 * timezone, then it returns false.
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
