import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isAlphaValidatorModule from 'validator/lib/isAlpha.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isAlphaValidator = /* @__PURE__ */ fromModule(isAlphaValidatorModule);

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
export function isAlpha(
  value: unknown,
  locale?: ValidatorJS.AlphaLocale,
  options?: ValidatorJS.IsAlphaOptions,
): boolean {
  return typeof value === 'string' && isAlphaValidator(value, locale, options);
}

/**
 * Checks if the string contains only the letters of a locale: those of `en-US`, a-z and A-Z, by default. The `ignore`
 * option lets other characters pass, as a string of them, such as `' -'`, or as a regular expression that matches
 * them, with the flag `g`.
 * If given value is not a string, then it returns false.
 */
export function IsAlpha(
  locale?: ValidatorJS.AlphaLocale,
  options?: ValidatorJS.IsAlphaOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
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
