import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isAlphanumericValidatorModule from 'validator/lib/isAlphanumeric.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isAlphanumericValidator = /* @__PURE__ */ fromModule(isAlphanumericValidatorModule);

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
export function isAlphanumeric(
  value: unknown,
  locale?: ValidatorJS.AlphanumericLocale,
  options?: ValidatorJS.IsAlphanumericOptions,
): boolean {
  return typeof value === 'string' && isAlphanumericValidator(value, locale, options);
}

/**
 * Checks if the string contains only the letters and the digits of a locale: those of `en-US`, a-z, A-Z and 0-9, by
 * default. The `ignore` option lets other characters pass, as a string of them, such as `' -'`, or as a regular
 * expression that matches them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function IsAlphanumeric(
  locale?: ValidatorJS.AlphanumericLocale,
  options?: ValidatorJS.IsAlphanumericOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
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
