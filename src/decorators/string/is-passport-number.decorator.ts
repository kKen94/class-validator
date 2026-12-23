import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isPassportNumberValidatorModule from 'validator/lib/isPassportNumber.js';
import { fromModule } from '../../utils/from-module.util.js';

const isPassportNumberValidator = /* @__PURE__ */ fromModule(isPassportNumberValidatorModule);

/**
 * The name of the rule of `@IsPassportNumber()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_PASSPORT_NUMBER = 'isPassportNumber';

/**
 * Check if the string is a valid passport number relative to a specific country code.
 * If given value is not a string, then it returns false.
 */
export function isPassportNumber(value: unknown, countryCode: string): boolean {
  // validator.js throws for the code of a country that it knows in lower case.
  return typeof value === 'string' && isPassportNumberValidator(value, countryCode.toUpperCase());
}

/**
 * Check if the string is a valid passport number relative to a specific country code.
 * If given value is not a string, then it returns false.
 */
export function IsPassportNumber(countryCode: string, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsPassportNumber()',
    {
      name: IS_PASSPORT_NUMBER,
      constraints: [countryCode],
      validator: {
        validate: (value): boolean => isPassportNumber(value, countryCode),
        defaultMessage: () => '$property must be valid passport number',
      },
    },
    validationOptions,
  );
}
