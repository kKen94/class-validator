import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMobilePhoneValidatorModule from 'validator/lib/isMobilePhone.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';

/**
 * The locales whose mobile phone numbers `isMobilePhone` and `@IsMobilePhone()` know, as validator.js names them.
 */
export type MobilePhoneLocale =
  | 'am-AM'
  | 'ar-AE'
  | 'ar-BH'
  | 'ar-DZ'
  | 'ar-EG'
  | 'ar-EH'
  | 'ar-IQ'
  | 'ar-JO'
  | 'ar-KW'
  | 'ar-LB'
  | 'ar-LY'
  | 'ar-MA'
  | 'ar-OM'
  | 'ar-PS'
  | 'ar-QA'
  | 'ar-SA'
  | 'ar-SD'
  | 'ar-SY'
  | 'ar-TN'
  | 'ar-YE'
  | 'az-AZ'
  | 'be-BY'
  | 'bg-BG'
  | 'bn-BD'
  | 'bs-BA'
  | 'ca-AD'
  | 'cs-CZ'
  | 'da-DK'
  | 'de-AT'
  | 'de-CH'
  | 'de-DE'
  | 'de-LU'
  | 'dv-MV'
  | 'dz-BT'
  | 'el-CY'
  | 'el-GR'
  | 'en-AG'
  | 'en-AI'
  | 'en-AU'
  | 'en-BM'
  | 'en-BS'
  | 'en-BW'
  | 'en-CA'
  | 'en-GB'
  | 'en-GG'
  | 'en-GH'
  | 'en-GY'
  | 'en-HK'
  | 'en-IE'
  | 'en-IN'
  | 'en-JM'
  | 'en-KE'
  | 'en-KI'
  | 'en-KN'
  | 'en-LS'
  | 'en-MO'
  | 'en-MT'
  | 'en-MU'
  | 'en-MW'
  | 'en-NA'
  | 'en-NG'
  | 'en-NZ'
  | 'en-PG'
  | 'en-PH'
  | 'en-PK'
  | 'en-RW'
  | 'en-SG'
  | 'en-SL'
  | 'en-SS'
  | 'en-TZ'
  | 'en-UG'
  | 'en-US'
  | 'en-ZA'
  | 'en-ZM'
  | 'en-ZW'
  | 'es-AR'
  | 'es-BO'
  | 'es-CL'
  | 'es-CO'
  | 'es-CR'
  | 'es-CU'
  | 'es-DO'
  | 'es-EC'
  | 'es-ES'
  | 'es-GT'
  | 'es-HN'
  | 'es-MX'
  | 'es-NI'
  | 'es-PA'
  | 'es-PE'
  | 'es-PY'
  | 'es-SV'
  | 'es-UY'
  | 'es-VE'
  | 'et-EE'
  | 'fa-AF'
  | 'fa-IR'
  | 'fi-FI'
  | 'fj-FJ'
  | 'fo-FO'
  | 'fr-BE'
  | 'fr-BF'
  | 'fr-BJ'
  | 'fr-CA'
  | 'fr-CD'
  | 'fr-CF'
  | 'fr-CH'
  | 'fr-CM'
  | 'fr-DJ'
  | 'fr-FR'
  | 'fr-GF'
  | 'fr-GP'
  | 'fr-MQ'
  | 'fr-PF'
  | 'fr-RE'
  | 'fr-WF'
  | 'ga-IE'
  | 'he-IL'
  | 'hu-HU'
  | 'id-ID'
  | 'ir-IR'
  | 'it-CH'
  | 'it-IT'
  | 'it-SM'
  | 'ja-JP'
  | 'ka-GE'
  | 'kk-KZ'
  | 'kl-GL'
  | 'ko-KR'
  | 'ky-KG'
  | 'lt-LT'
  | 'lv-LV'
  | 'mg-MG'
  | 'mk-MK'
  | 'mn-MN'
  | 'ms-MY'
  | 'my-MM'
  | 'mz-MZ'
  | 'nb-NO'
  | 'ne-NP'
  | 'nl-AW'
  | 'nl-BE'
  | 'nl-NL'
  | 'nn-NO'
  | 'pl-PL'
  | 'pt-AO'
  | 'pt-BR'
  | 'pt-PT'
  | 'ro-MD'
  | 'ro-RO'
  | 'ru-RU'
  | 'si-LK'
  | 'sk-SK'
  | 'sl-SI'
  | 'so-SO'
  | 'sq-AL'
  | 'sr-RS'
  | 'sv-SE'
  | 'tg-TJ'
  | 'th-TH'
  | 'tk-TM'
  | 'tr-TR'
  | 'uk-UA'
  | 'uz-UZ'
  | 'vi-VN'
  | 'zh-CN'
  | 'zh-HK'
  | 'zh-MO'
  | 'zh-TW';

/**
 * The options of `isMobilePhone` and `@IsMobilePhone()`.
 */
export interface IsMobilePhoneOptions {
  /**
   * Whether the number must start with `+`, and so with a calling code. False by default.
   */
  strictMode?: boolean;
}

// @types/validator lacks some of these locales.
const isMobilePhoneValidator = /* @__PURE__ */ fromModule(isMobilePhoneValidatorModule) as (
  value: string,
  locale?: MobilePhoneLocale | MobilePhoneLocale[] | 'any',
  options?: IsMobilePhoneOptions,
) => boolean;

/**
 * The name of the rule of `@IsMobilePhone()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_MOBILE_PHONE = 'isMobilePhone';

/**
 * Checks if the string is a mobile phone number, as validator.js knows those of each locale: a number of the locale,
 * such as `it-IT`, of any locale of a list, such as `['it-IT', 'fr-FR']`, or, without a locale or with `any`, of any
 * locale that it knows. With the `strictMode` option, the number must start with `+` and its calling code.
 * If given value is not a string, then it returns false.
 */
export function isMobilePhone(
  value: unknown,
  locale?: MobilePhoneLocale | MobilePhoneLocale[] | 'any',
  options?: IsMobilePhoneOptions,
): boolean {
  return typeof value === 'string' && isMobilePhoneValidator(value, locale, options);
}

/**
 * Checks if the string is a mobile phone number, as validator.js knows those of each locale: a number of the locale,
 * such as `it-IT`, of any locale of a list, such as `['it-IT', 'fr-FR']`, or, without a locale or with `any`, of any
 * locale that it knows. With the `strictMode` option, the number must start with `+` and its calling code.
 * If given value is not a string, then it returns false.
 */
export function IsMobilePhone(
  locale?: MobilePhoneLocale | MobilePhoneLocale[] | 'any',
  options?: IsMobilePhoneOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  if (Array.isArray(locale) && locale.length === 0) {
    throw new TypeError('@IsMobilePhone() takes a locale, or a list of at least one.');
  }
  // One by one: validator.js skips the locales of a list that it does not know.
  for (const one of Array.isArray(locale) ? locale : [locale]) {
    checkLocale('@IsMobilePhone()', one, () => isMobilePhone('', one));
  }
  return namedValidateBy(
    '@IsMobilePhone()',
    {
      name: IS_MOBILE_PHONE,
      constraints: [locale, options],
      validator: {
        validate: (value): boolean => isMobilePhone(value, locale, options),
        defaultMessage: () => '$property must be a phone number',
      },
    },
    validationOptions,
  );
}
