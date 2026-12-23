import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isVATValidatorModule from 'validator/lib/isVAT.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isVATValidator = /* @__PURE__ */ fromModule(isVATValidatorModule);

/**
 * The name of the rule of `@IsVAT()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_VAT = 'isVAT';

/**
 * Checks if the string is a VAT number of a country, with or without the prefix of the country, which France (`FR`) and
 * the United Kingdom (`GB`) require. It checks the form of the number, and its check digits for some countries only.
 * If given value is not a string, then it returns false.
 */
export function isVAT(value: unknown, countryCode: ValidatorJS.VATCountryCode): boolean {
  return typeof value === 'string' && isVATValidator(value, countryCode);
}

/**
 * Checks if the string is a VAT number of a country, with or without the prefix of the country, which France (`FR`) and
 * the United Kingdom (`GB`) require. It checks the form of the number, and its check digits for some countries only.
 * If given value is not a string, then it returns false.
 */
export function IsVAT(countryCode: ValidatorJS.VATCountryCode, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsVAT()',
    {
      name: IS_VAT,
      constraints: [countryCode],
      validator: {
        validate: (value): boolean => isVAT(value, countryCode),
        defaultMessage: () => '$property must be a VAT number of $constraint1',
      },
    },
    validationOptions,
  );
}
