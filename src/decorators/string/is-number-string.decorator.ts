import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isNumericValidatorModule from 'validator/lib/isNumeric.js';
import { fromModule } from '../../utils/from-module.util.js';
import { checkLocale } from '../../utils/locale.util.js';
import { isDecimal } from './is-decimal.decorator.js';
import type { DecimalLocale } from './is-decimal.decorator.js';

/**
 * The options of `isNumberString` and `@IsNumberString()`.
 */
export interface IsNumberStringOptions {
  /**
   * Whether only digits pass, without a sign or a decimal separator. False by default.
   */
  no_symbols?: boolean;

  /**
   * The locale whose decimal separator the number uses. `en-US`, whose separator is the point, by default.
   */
  locale?: DecimalLocale;
}

// @types/validator lacks some of these locales.
const isNumericValidator = /* @__PURE__ */ fromModule(isNumericValidatorModule) as (
  value: string,
  options?: IsNumberStringOptions,
) => boolean;

/**
 * The name of the rule of `@IsNumberString()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NUMBER_STRING = 'isNumberString';

/**
 * Checks if the string is numeric.
 * If given value is not a string, then it returns false.
 */
export function isNumberString(value: unknown, options?: IsNumberStringOptions): boolean {
  return typeof value === 'string' && isNumericValidator(value, options);
}

/**
 * Checks if the string is numeric.
 * If given value is not a string, then it returns false.
 */
export function IsNumberString(
  options?: IsNumberStringOptions,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  const locale = options?.locale;
  // validator.js does not throw for a locale without a decimal separator: with it, 1n5 is a number.
  if (locale !== undefined) checkLocale('@IsNumberString()', locale, () => isDecimal('', { locale }));
  return namedValidateBy(
    '@IsNumberString()',
    {
      name: IS_NUMBER_STRING,
      constraints: [options],
      validator: {
        validate: (value): boolean => isNumberString(value, options),
        defaultMessage: () => '$property must be a number string',
      },
    },
    validationOptions,
  );
}
