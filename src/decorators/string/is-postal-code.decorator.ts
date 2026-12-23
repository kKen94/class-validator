import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isPostalCodeValidatorModule from 'validator/lib/isPostalCode.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

/**
 * The countries whose postal codes `isPostalCode` and `@IsPostalCode()` know, by their ISO 3166-1 alpha-2 codes.
 */
export type PostalCodeLocale =
  | 'AD'
  | 'AT'
  | 'AU'
  | 'AZ'
  | 'BA'
  | 'BD'
  | 'BE'
  | 'BG'
  | 'BR'
  | 'BY'
  | 'CA'
  | 'CH'
  | 'CN'
  | 'CO'
  | 'CZ'
  | 'DE'
  | 'DK'
  | 'DO'
  | 'DZ'
  | 'EE'
  | 'ES'
  | 'FI'
  | 'FR'
  | 'GB'
  | 'GR'
  | 'HR'
  | 'HT'
  | 'HU'
  | 'ID'
  | 'IE'
  | 'IL'
  | 'IN'
  | 'IR'
  | 'IS'
  | 'IT'
  | 'JP'
  | 'KE'
  | 'KR'
  | 'LI'
  | 'LK'
  | 'LT'
  | 'LU'
  | 'LV'
  | 'MC'
  | 'MG'
  | 'MT'
  | 'MX'
  | 'MY'
  | 'NL'
  | 'NO'
  | 'NP'
  | 'NZ'
  | 'PK'
  | 'PL'
  | 'PR'
  | 'PT'
  | 'RO'
  | 'RU'
  | 'SA'
  | 'SE'
  | 'SG'
  | 'SI'
  | 'SK'
  | 'TH'
  | 'TN'
  | 'TW'
  | 'UA'
  | 'US'
  | 'ZA'
  | 'ZM';

// @types/validator lacks some of these locales.
const isPostalCodeValidator = /* @__PURE__ */ fromModule(isPostalCodeValidatorModule) as (
  value: string,
  locale: 'any' | PostalCodeLocale,
) => boolean;

/**
 * The name of the rule of `@IsPostalCode()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_POSTAL_CODE = 'isPostalCode';

/**
 * Check if the string is a postal code, in the specified locale, or of any locale when none is given.
 * If given value is not a string, then it returns false.
 */
export function isPostalCode(value: unknown, locale: 'any' | PostalCodeLocale = 'any'): boolean {
  return typeof value === 'string' && isPostalCodeValidator(value, locale);
}

/**
 * Check if the string is a postal code, in the specified locale, or of any locale when none is given.
 * If given value is not a string, then it returns false.
 */
export function IsPostalCode(
  locale?: 'any' | PostalCodeLocale,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  checkLocale('@IsPostalCode()', locale, () => isPostalCode('', locale));
  return namedValidateBy(
    '@IsPostalCode()',
    {
      name: IS_POSTAL_CODE,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isPostalCode(value, locale),
        defaultMessage: () => '$property must be a postal code',
      },
    },
    validationOptions,
  );
}
