import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMobilePhoneValidatorModule from 'validator/lib/isMobilePhone.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isMobilePhoneValidator = /* @__PURE__ */ fromModule(isMobilePhoneValidatorModule);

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
  locale?: ValidatorJS.MobilePhoneLocale | ValidatorJS.MobilePhoneLocale[] | 'any',
  options?: ValidatorJS.IsMobilePhoneOptions,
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
  locale?: ValidatorJS.MobilePhoneLocale | ValidatorJS.MobilePhoneLocale[] | 'any',
  options?: ValidatorJS.IsMobilePhoneOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  if (Array.isArray(locale) && locale.length === 0) {
    throw new TypeError('@IsMobilePhone() takes a locale, or a list of at least one.');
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
