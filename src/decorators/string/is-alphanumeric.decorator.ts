import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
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
 * Checks if the string contains only letters and numbers.
 * If given value is not a string, then it returns false.
 */
export function isAlphanumeric(value: unknown, locale?: ValidatorJS.AlphanumericLocale): boolean {
  return typeof value === 'string' && isAlphanumericValidator(value, locale);
}

/**
 * Checks if the string contains only letters and numbers.
 * If given value is not a string, then it returns false.
 */
export function IsAlphanumeric(
  locale?: ValidatorJS.AlphanumericLocale,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsAlphanumeric()',
    {
      name: IS_ALPHANUMERIC,
      constraints: [locale],
      validator: {
        validate: (value): boolean => isAlphanumeric(value, locale),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain only letters and numbers',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
