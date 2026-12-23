import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isAlphaValidatorModule from 'validator/lib/isAlpha.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

/**
 * The locales whose letters `isAlpha` and `isAlphanumeric` know, as validator.js names them.
 */
export type AlphaLocale =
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
  | 'az-AZ'
  | 'bg-BG'
  | 'bn'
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
  | 'fa'
  | 'fa-AF'
  | 'fa-IR'
  | 'fi-FI'
  | 'fr-CA'
  | 'fr-FR'
  | 'gu-IN'
  | 'he'
  | 'hi-IN'
  | 'hu-HU'
  | 'it-IT'
  | 'ja-JP'
  | 'kk-KZ'
  | 'kn-IN'
  | 'ko-KR'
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
  | 'sk-SK'
  | 'sl-SI'
  | 'sr-RS'
  | 'sr-RS@latin'
  | 'sv-SE'
  | 'ta-IN'
  | 'te-IN'
  | 'th-TH'
  | 'tr-TR'
  | 'uk-UA'
  | 'vi-VN';

/**
 * The options of `isAlpha` and `@IsAlpha()`.
 */
export interface IsAlphaOptions {
  /**
   * What passes besides the letters: a string of characters, such as `' -'`, or a regular expression that matches them,
   * with the flag `g`, without which only its first match passes. Nothing by default.
   */
  ignore?: string | RegExp;
}

// @types/validator lacks some of these locales.
const isAlphaValidator = /* @__PURE__ */ fromModule(isAlphaValidatorModule) as (
  value: string,
  locale?: AlphaLocale,
  options?: IsAlphaOptions,
) => boolean;

/**
 * The name of the rule of `@IsAlpha()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ALPHA = 'isAlpha';

/**
 * Checks if the string contains only the letters of a locale: those of `en-US`, a-z and A-Z, by default. The `ignore`
 * option lets other characters pass, as a string of them, such as `' -'`, or as a regular expression that matches
 * them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function isAlpha(value: unknown, locale?: AlphaLocale, options?: IsAlphaOptions): boolean {
  return typeof value === 'string' && isAlphaValidator(value, locale, options);
}

/**
 * Checks if the string contains only the letters of a locale: those of `en-US`, a-z and A-Z, by default. The `ignore`
 * option lets other characters pass, as a string of them, such as `' -'`, or as a regular expression that matches
 * them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function IsAlpha(
  locale?: AlphaLocale,
  options?: IsAlphaOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  checkLocale('@IsAlpha()', locale, () => isAlpha('', locale));
  checkOptions('@IsAlpha()', options);
  return namedValidateBy(
    '@IsAlpha()',
    {
      name: IS_ALPHA,
      constraints: [locale, options],
      validator: {
        validate: (value): boolean => isAlpha(value, locale, options),
        defaultMessage: () => '$property must contain only letters (a-zA-Z)',
      },
    },
    validationOptions,
  );
}
