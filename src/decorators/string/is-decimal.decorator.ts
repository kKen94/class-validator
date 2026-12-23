import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isDecimalValidatorModule from 'validator/lib/isDecimal.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

/**
 * The locales whose decimal separator `isDecimal` and `isNumberString` know, as validator.js names them.
 */
export type DecimalLocale =
  | 'ar'
  | 'ar-AE'
  | 'ar-BH'
  | 'ar-DZ'
  | 'ar-EG'
  | 'ar-IQ'
  | 'ar-JO'
  | 'ar-KW'
  | 'ar-LB'
  | 'ar-LY'
  | 'ar-MA'
  | 'ar-QA'
  | 'ar-QM'
  | 'ar-SA'
  | 'ar-SD'
  | 'ar-SY'
  | 'ar-TN'
  | 'ar-YE'
  | 'bg-BG'
  | 'bn-BD'
  | 'bn-IN'
  | 'cs-CZ'
  | 'da-DK'
  | 'de-DE'
  | 'el-GR'
  | 'en-AU'
  | 'en-GB'
  | 'en-HK'
  | 'en-IN'
  | 'en-NZ'
  | 'en-US'
  | 'en-ZA'
  | 'en-ZM'
  | 'eo'
  | 'es-ES'
  | 'fa-AF'
  | 'fa-IR'
  | 'fr-CA'
  | 'fr-FR'
  | 'gu-IN'
  | 'hi-IN'
  | 'hu-HU'
  | 'id-ID'
  | 'it-IT'
  | 'kk-KZ'
  | 'kn-IN'
  | 'ku-IQ'
  | 'ml-IN'
  | 'nb-NO'
  | 'nl-NL'
  | 'nn-NO'
  | 'or-IN'
  | 'pa-IN'
  | 'pl-PL'
  | 'pl-Pl'
  | 'pt-BR'
  | 'pt-PT'
  | 'ru-RU'
  | 'si-LK'
  | 'sl-SI'
  | 'sr-RS'
  | 'sr-RS@latin'
  | 'sv-SE'
  | 'ta-IN'
  | 'te-IN'
  | 'tr-TR'
  | 'uk-UA'
  | 'vi-VN';

/**
 * The options of `isDecimal` and `@IsDecimal()`.
 */
export interface IsDecimalOptions {
  /**
   * Whether the decimals must be there, so that `1` fails. False by default.
   */
  force_decimal?: boolean;

  /**
   * How many decimals pass, as a regular expression counts them: `'2'`, `'1,3'` for one to three, or `'1,'` for one or
   * more, the default.
   */
  decimal_digits?: string;

  /**
   * The locale whose decimal separator the number uses. `en-US`, whose separator is the point, by default.
   */
  locale?: DecimalLocale;
}

// @types/validator lacks some of these locales.
const isDecimalValidator = /* @__PURE__ */ fromModule(isDecimalValidatorModule) as (
  value: string,
  options?: IsDecimalOptions,
) => boolean;

/**
 * The name of the rule of `@IsDecimal()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DECIMAL = 'isDecimal';

/**
 * Checks if the string is a valid decimal.
 * If given value is not a string, then it returns false.
 */
export function isDecimal(value: unknown, options?: IsDecimalOptions): boolean {
  return typeof value === 'string' && isDecimalValidator(value, options);
}

/**
 * Checks if the string is a valid decimal.
 * If given value is not a string, then it returns false.
 */
export function IsDecimal(options?: IsDecimalOptions, validationOptions?: ValidationOptions): MemberDecorator {
  checkLocale('@IsDecimal()', options?.locale, () => isDecimal('', options));
  return namedValidateBy(
    '@IsDecimal()',
    {
      name: IS_DECIMAL,
      constraints: [options],
      validator: {
        validate: (value): boolean => isDecimal(value, options),
        defaultMessage: () => '$property is not a valid decimal number.',
      },
    },
    validationOptions,
  );
}
