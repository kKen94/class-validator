import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isEmailValidatorModule from 'validator/lib/isEmail.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isEmailValidator = /* @__PURE__ */ fromModule(isEmailValidatorModule);

/**
 * The name of the rule of `@IsEmail()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_EMAIL = 'isEmail';

/**
 * Checks if the string is an email.
 * If given value is not a string, then it returns false.
 */
export function isEmail(value: unknown, options?: ValidatorJS.IsEmailOptions): boolean {
  return typeof value === 'string' && isEmailValidator(value, options);
}

/**
 * Checks if the string is an email.
 * If given value is not a string, then it returns false.
 */
export function IsEmail(options?: ValidatorJS.IsEmailOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsEmail()',
    {
      name: IS_EMAIL,
      constraints: [options],
      validator: {
        validate: (value): boolean => isEmail(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an email', validationOptions),
      },
    },
    validationOptions,
  );
}
