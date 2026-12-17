import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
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
 * Checks if the string contains only letters (a-zA-Z).
 * If given value is not a string, then it returns false.
 */
export function isAlpha(value: unknown, locale?: ValidatorJS.AlphaLocale): boolean {
  return typeof value === 'string' && isAlphaValidator(value, locale);
}

/**
 * Checks if the string contains only letters (a-zA-Z).
 * If given value is not a string, then it returns false.
 */
export function IsAlpha(locale?: ValidatorJS.AlphaLocale, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsAlpha()',
    {
      name: IS_ALPHA,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isAlpha(value, locale),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain only letters (a-zA-Z)',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
