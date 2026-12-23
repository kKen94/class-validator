import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLuhnNumberValidatorModule from 'validator/lib/isLuhnNumber.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLuhnNumberValidator = /* @__PURE__ */ fromModule(isLuhnNumberValidatorModule);

/**
 * The name of the rule of `@IsLuhnNumber()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LUHN_NUMBER = 'isLuhnNumber';

/**
 * Checks if the string is a number whose last digit is its check digit by the Luhn algorithm, as those of payment
 * cards. Spaces and hyphens are ignored, and `0` passes.
 * If given value is not a string, then it returns false.
 */
export function isLuhnNumber(value: unknown): boolean {
  return typeof value === 'string' && isLuhnNumberValidator(value);
}

/**
 * Checks if the string is a number whose last digit is its check digit by the Luhn algorithm, as those of payment
 * cards. Spaces and hyphens are ignored, and `0` passes.
 * If given value is not a string, then it returns false.
 */
export function IsLuhnNumber(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLuhnNumber()',
    {
      name: IS_LUHN_NUMBER,
      validator: {
        validate: (value): boolean => isLuhnNumber(value),
        defaultMessage: () => '$property must be a number with a valid Luhn check digit',
      },
    },
    validationOptions,
  );
}
