import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLocaleValidatorModule from 'validator/lib/isLocale.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLocaleValidator = /* @__PURE__ */ fromModule(isLocaleValidatorModule);

/**
 * The name of the rule of `@IsLocale()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
