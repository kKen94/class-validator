import * as isStrongPasswordValidatorModule from 'validator/lib/isStrongPassword.js';
import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { fromModule } from '../../utils/from-module.util.js';

const isStrongPasswordValidator = /* @__PURE__ */ fromModule(isStrongPasswordValidatorModule);

/**
 * The options of `isStrongPassword` and `@IsStrongPassword()`: what the password must have at least.
 */
export interface IsStrongPasswordOptions {
  /**
   * The number of characters. 8 by default.
   */
  minLength?: number;

  /**
   * The number of lowercase letters, from `a` to `z`. 1 by default.
   */
  minLowercase?: number;

  /**
   * The number of uppercase letters, from `A` to `Z`. 1 by default.
   */
  minUppercase?: number;

  /**
   * The number of digits. 1 by default.
   */
  minNumbers?: number;

  /**
   * The number of symbols: the punctuation of ASCII, the pound sign and the space. 1 by default.
   */
  minSymbols?: number;
}

/**
 * The name of the rule of `@IsStrongPassword()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_STRONG_PASSWORD = 'isStrongPassword';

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
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsStrongPassword()',
    {
      name: IS_STRONG_PASSWORD,
      constraints: [options],
      validator: {
        validate: (value): boolean => isStrongPassword(value, options),
        defaultMessage: () => '$property is not strong enough',
      },
    },
    validationOptions,
  );
}
