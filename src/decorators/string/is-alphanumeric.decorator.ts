import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isAlphanumericValidatorModule from 'validator/lib/isAlphanumeric.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';
import type { AlphaLocale } from './is-alpha.decorator.js';

/**
 * The locales whose letters and digits `isAlphanumeric` and `@IsAlphanumeric()` know: those of `isAlpha`.
 */
export type AlphanumericLocale = AlphaLocale;

/**
 * The options of `isAlphanumeric` and `@IsAlphanumeric()`.
 */
export interface IsAlphanumericOptions {
  /**
   * What passes besides the letters and the digits: a string of characters, such as `' -'`, or a regular expression
   * that matches them, with the flag `g`, without which only its first match passes. Nothing by default.
   */
  ignore?: string | RegExp;
}

// @types/validator lacks some of these locales.
const isAlphanumericValidator = /* @__PURE__ */ fromModule(isAlphanumericValidatorModule) as (
  value: string,
  locale?: AlphanumericLocale,
  options?: IsAlphanumericOptions,
) => boolean;

/**
 * The name of the rule of `@IsAlphanumeric()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ALPHANUMERIC = 'isAlphanumeric';

/**
 * Checks if the string contains only the letters and the digits of a locale: those of `en-US`, a-z, A-Z and 0-9, by
 * default. The `ignore` option lets other characters pass, as a string of them, such as `' -'`, or as a regular
 * expression that matches them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function isAlphanumeric(value: unknown, locale?: AlphanumericLocale, options?: IsAlphanumericOptions): boolean {
  return typeof value === 'string' && isAlphanumericValidator(value, locale, options);
}

/**
 * Checks if the string contains only the letters and the digits of a locale: those of `en-US`, a-z, A-Z and 0-9, by
 * default. The `ignore` option lets other characters pass, as a string of them, such as `' -'`, or as a regular
 * expression that matches them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function IsAlphanumeric(
  locale?: AlphanumericLocale,
  options?: IsAlphanumericOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  checkLocale('@IsAlphanumeric()', locale, () => isAlphanumeric('', locale));
  checkOptions('@IsAlphanumeric()', options);
  return namedValidateBy(
    '@IsAlphanumeric()',
    {
      name: IS_ALPHANUMERIC,
      constraints: [locale, options],
      validator: {
        validate: (value): boolean => isAlphanumeric(value, locale, options),
        defaultMessage: () => '$property must contain only letters and numbers',
      },
    },
    validationOptions,
  );
}
