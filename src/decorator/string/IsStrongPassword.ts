import type * as ValidatorJS from 'validator';
import * as isStrongPasswordValidatorModule from 'validator/lib/isStrongPassword.js';
import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import { fromModule } from '../../utils/from-module.util.js';

const isStrongPasswordValidator = /* @__PURE__ */ fromModule(isStrongPasswordValidatorModule);

export const IS_STRONG_PASSWORD = 'isStrongPassword';

/**
 * Options to be passed to IsStrongPassword decorator.
 */
export type IsStrongPasswordOptions = Pick<
  ValidatorJS.StrongPasswordOptions,
  'minLength' | 'minLowercase' | 'minUppercase' | 'minNumbers' | 'minSymbols'
>;

/**
 * Checks if the string is a strong password.
 * If given value is not a string, then it returns false.
 */
export function isStrongPassword(value: unknown, options?: IsStrongPasswordOptions): boolean {
  return typeof value === 'string' && isStrongPasswordValidator(value, options);
}

/**
 * Checks if the string is a strong password.
 * If given value is not a string, then it returns false.
 */
export function IsStrongPassword(
  options?: IsStrongPasswordOptions,
  validationOptions?: ValidationOptions
): MemberDecorator {
  return namedValidateBy(
    '@IsStrongPassword()',
    {
      name: IS_STRONG_PASSWORD,
      constraints: [options],
      validator: {
        validate: (value): boolean => isStrongPassword(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property is not strong enough', validationOptions),
      },
    },
    validationOptions
  );
}
