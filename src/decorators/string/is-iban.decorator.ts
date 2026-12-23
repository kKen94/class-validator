import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIBANValidatorModule from 'validator/lib/isIBAN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIBANValidator = /* @__PURE__ */ fromModule(isIBANValidatorModule);

/**
 * The countries whose IBANs `isIBAN` and `@IsIBAN()` know, by the two letters that the IBAN starts with.
 */
export type IBANLocale =
  | 'AD'
  | 'AE'
  | 'AL'
  | 'AT'
  | 'AZ'
  | 'BA'
  | 'BE'
  | 'BG'
  | 'BH'
  | 'BR'
  | 'BY'
  | 'CH'
  | 'CR'
  | 'CY'
  | 'CZ'
  | 'DE'
  | 'DK'
  | 'DO'
  | 'DZ'
  | 'EE'
  | 'EG'
  | 'ES'
  | 'FI'
  | 'FO'
  | 'FR'
  | 'GB'
  | 'GE'
  | 'GI'
  | 'GL'
  | 'GR'
  | 'GT'
  | 'HR'
  | 'HU'
  | 'IE'
  | 'IL'
  | 'IQ'
  | 'IR'
  | 'IS'
  | 'IT'
  | 'JO'
  | 'KW'
  | 'KZ'
  | 'LB'
  | 'LC'
  | 'LI'
  | 'LT'
  | 'LU'
  | 'LV'
  | 'MA'
  | 'MC'
  | 'MD'
  | 'ME'
  | 'MK'
  | 'MR'
  | 'MT'
  | 'MU'
  | 'MZ'
  | 'NL'
  | 'NO'
  | 'PK'
  | 'PL'
  | 'PS'
  | 'PT'
  | 'QA'
  | 'RO'
  | 'RS'
  | 'SA'
  | 'SC'
  | 'SE'
  | 'SI'
  | 'SK'
  | 'SM'
  | 'SV'
  | 'TL'
  | 'TN'
  | 'TR'
  | 'UA'
  | 'VA'
  | 'VG'
  | 'XK';

/**
 * The options of `isIBAN` and `@IsIBAN()`.
 */
export interface IsIBANOptions {
  /**
   * The only countries whose IBANs pass. Any country by default.
   */
  whitelist?: IBANLocale[];

  /**
   * The countries whose IBANs fail. None by default.
   */
  blacklist?: IBANLocale[];
}

/**
 * The name of the rule of `@IsIBAN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IBAN = 'isIBAN';

/**
 * Check if a string is a IBAN (International Bank Account Number).
 * If given value is not a string, then it returns false.
 */
export function isIBAN(value: unknown, options?: IsIBANOptions): boolean {
  return typeof value === 'string' && isIBANValidator(value, options);
}

/**
 * Check if a string is a IBAN (International Bank Account Number).
 * If given value is not a string, then it returns false.
 */
export function IsIBAN(options?: IsIBANOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsIBAN()',
    {
      name: IS_IBAN,
      constraints: [options],
      validator: {
        validate: (value): boolean => isIBAN(value, options),
        defaultMessage: () => '$property must be an IBAN',
      },
    },
    validationOptions,
  );
}
