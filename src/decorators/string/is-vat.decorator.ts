import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isVATValidatorModule from 'validator/lib/isVAT.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

const isVATValidator = /* @__PURE__ */ fromModule(isVATValidatorModule);

/**
 * The countries whose VAT numbers `isVAT` and `@IsVAT()` know, by their ISO 3166-1 alpha-2 codes, but `EL` for Greece,
 * as in the VAT numbers of the European Union.
 */
export type VATCountryCode =
  | 'AL'
  | 'AR'
  | 'AT'
  | 'AU'
  | 'BE'
  | 'BG'
  | 'BO'
  | 'BR'
  | 'BY'
  | 'CA'
  | 'CH'
  | 'CL'
  | 'CO'
  | 'CR'
  | 'CY'
  | 'CZ'
  | 'DE'
  | 'DK'
  | 'DO'
  | 'EC'
  | 'EE'
  | 'EL'
  | 'ES'
  | 'FI'
  | 'FR'
  | 'GB'
  | 'GT'
  | 'HN'
  | 'HR'
  | 'HU'
  | 'ID'
  | 'IE'
  | 'IL'
  | 'IN'
  | 'IS'
  | 'IT'
  | 'KZ'
  | 'LT'
  | 'LU'
  | 'LV'
  | 'MK'
  | 'MT'
  | 'MX'
  | 'NG'
  | 'NI'
  | 'NL'
  | 'NO'
  | 'NZ'
  | 'PA'
  | 'PE'
  | 'PH'
  | 'PL'
  | 'PT'
  | 'PY'
  | 'RO'
  | 'RS'
  | 'RU'
  | 'SA'
  | 'SE'
  | 'SI'
  | 'SK'
  | 'SM'
  | 'SV'
  | 'TR'
  | 'UA'
  | 'UY'
  | 'UZ'
  | 'VE';

/**
 * The name of the rule of `@IsVAT()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_VAT = 'isVAT';

/**
 * Checks if the string is a VAT number of a country, with or without the prefix of the country, which France (`FR`) and
 * the United Kingdom (`GB`) require. It checks the form of the number, and its check digits for some countries only.
 * If given value is not a string, then it returns false.
 */
export function isVAT(value: unknown, countryCode: VATCountryCode): boolean {
  return typeof value === 'string' && isVATValidator(value, countryCode);
}

/**
 * Checks if the string is a VAT number of a country, with or without the prefix of the country, which France (`FR`) and
 * the United Kingdom (`GB`) require. It checks the form of the number, and its check digits for some countries only.
 * If given value is not a string, then it returns false.
 */
export function IsVAT(countryCode: VATCountryCode, validationOptions?: ValidationOptions): MemberDecorator {
  checkLocale('@IsVAT()', countryCode, () => isVAT('', countryCode));
  return namedValidateBy(
    '@IsVAT()',
    {
      name: IS_VAT,
      constraints: [countryCode],
      validator: {
        validate: (value): boolean => isVAT(value, countryCode),
        defaultMessage: () => '$property must be a VAT number of $constraint1',
      },
    },
    validationOptions,
  );
}
