import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isLocaleValidatorModule from 'validator/lib/isLocale.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLocaleValidator = /* @__PURE__ */ fromModule(isLocaleValidatorModule);

export const IS_LOCALE = 'isLocale';

/**
 * Check if the string is a locale.
 * If given value is not a string, then it returns false.
 */
export function isLocale(value: unknown): boolean {
  return typeof value === 'string' && isLocaleValidator(value);
}

/**
 * Check if the string is a locale.
 * If given value is not a string, then it returns false.
 */
export function IsLocale(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLocale()',
    {
      name: IS_LOCALE,
      validator: {
        validate: (value): boolean => isLocale(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be locale', validationOptions),
      },
    },
    validationOptions
  );
}
