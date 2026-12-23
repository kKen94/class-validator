import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import type { CountryCode } from 'libphonenumber-js/max';
// The max metadata is the full metadata of Google's libphonenumber. The min metadata accepts many numbers that the
// full one rejects, and the mobile metadata rejects every fixed-line number.
import { parsePhoneNumber } from 'libphonenumber-js/max';

/**
 * The name of the rule of `@IsPhoneNumber()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_PHONE_NUMBER = 'isPhoneNumber';

/** Whether a text is a valid number of a region, or of any country when it has its calling code. */
function isNumberOf(text: string, region: CountryCode | undefined): boolean {
  try {
    const phoneNumber = parsePhoneNumber(text, region);

    // A number whose calling code belongs to another country than the given region fails.
    if (region && phoneNumber.country !== region) {
      return false;
    }

    return phoneNumber.isValid();
  } catch {
    // parsePhoneNumber throws on text it cannot read as a phone number, such as letters or too few digits.
    return false;
  }
}

/**
 * Checks if the string is a valid phone number. To successfully validate any phone number the text must include
 * the intl. calling code, if the calling code wont be provided then the region must be set.
 *
 * @param value the potential phone number string to test
 * @param region 2 characters uppercase country code (e.g. DE, US, CH) of the country that the number must belong to, or
 * a list of them, for a number of any of those countries.
 * If text doesn't start with the international calling code (e.g. +41), then you must set this parameter.
 */
export function isPhoneNumber(value: unknown, region?: CountryCode | CountryCode[]): boolean {
  if (typeof value !== 'string' || value.trim() !== value) {
    return false;
  }
  return Array.isArray(region) ? region.some(code => isNumberOf(value, code)) : isNumberOf(value, region);
}

/**
 * Checks if the string is a valid phone number. To successfully validate any phone number the text must include
 * the intl. calling code, if the calling code wont be provided then the region must be set.
 *
 * It comes from `@kken94/class-validator/phone`, which needs libphonenumber-js installed next to this package.
 *
 * @param region 2 characters uppercase country code (e.g. DE, US, CH) of the country that the number must belong to, or
 * a list of them, for a number of any of those countries.
 * If text doesn't start with the international calling code (e.g. +41), then you must set this parameter.
 */
export function IsPhoneNumber(
  region?: CountryCode | CountryCode[],
  validationOptions?: ValidationOptions,
): MemberDecorator {
  if (Array.isArray(region) && region.length === 0) {
    throw new TypeError('@IsPhoneNumber() takes a region, or a list of at least one.');
  }
  return namedValidateBy(
    '@IsPhoneNumber()',
    {
      name: IS_PHONE_NUMBER,
      constraints: [region],
      validator: {
        validate: (value): boolean => isPhoneNumber(value, region),
        defaultMessage: () => '$property must be a valid phone number',
      },
    },
    validationOptions,
  );
}
