import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIMEIValidatorModule from 'validator/lib/isIMEI.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIMEIValidator = /* @__PURE__ */ fromModule(isIMEIValidatorModule);

/**
 * The options of `isIMEI` and `@IsIMEI()`.
 */
export interface IsIMEIOptions {
  /**
   * Whether the IMEI has the form `49-015420-323751-8`: without its hyphens it then fails. False by default.
   */
  allow_hyphens?: boolean;
}

/**
 * The name of the rule of `@IsIMEI()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IMEI = 'isIMEI';

/**
 * Checks if the string is the IMEI of a mobile phone, with a valid check digit: 15 digits, such as `490154203237518`,
 * or, with the `allow_hyphens` option, only the form `49-015420-323751-8`.
 * If given value is not a string, then it returns false.
 */
export function isIMEI(value: unknown, options?: IsIMEIOptions): boolean {
  return typeof value === 'string' && isIMEIValidator(value, options);
}

/**
 * Checks if the string is the IMEI of a mobile phone, with a valid check digit: 15 digits, such as `490154203237518`,
 * or, with the `allow_hyphens` option, only the form `49-015420-323751-8`.
 * If given value is not a string, then it returns false.
 */
export function IsIMEI(options?: IsIMEIOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsIMEI()',
    {
      name: IS_IMEI,
      constraints: [options],
      validator: {
        validate: (value): boolean => isIMEI(value, options),
        defaultMessage: () => '$property must be an IMEI',
      },
    },
    validationOptions,
  );
}
