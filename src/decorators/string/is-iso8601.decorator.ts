import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIso8601ValidatorModule from 'validator/lib/isISO8601.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIso8601Validator = /* @__PURE__ */ fromModule(isIso8601ValidatorModule);

/**
 * The options of `isISO8601` and `@IsISO8601()`, and of `isDateString` and `@IsDateString()`.
 */
export interface IsISO8601Options {
  /**
   * Whether the date must exist, so that `2009-02-29` fails. False by default.
   */
  strict?: boolean;

  /**
   * Whether a `T` must separate the date and the time, so that a space fails. False by default.
   */
  strictSeparator?: boolean;
}

/**
 * The name of the rule of `@IsISO8601()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO8601 = 'isIso8601';

/**
 * Checks if the string is a valid ISO 8601 date, which need not have a time or its offset: `isRFC3339` requires both.
 * If given value is not a string, then it returns false.
 * Use the option strict = true for additional checks for a valid date, e.g. invalidates dates like 2019-02-29.
 */
export function isISO8601(value: unknown, options?: IsISO8601Options): boolean {
  return typeof value === 'string' && isIso8601Validator(value, options);
}

/**
 * Checks if the string is a valid ISO 8601 date, which need not have a time or its offset: `isRFC3339` requires both.
 * If given value is not a string, then it returns false.
 * Use the option strict = true for additional checks for a valid date, e.g. invalidates dates like 2019-02-29.
 */
export function IsISO8601(options?: IsISO8601Options, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO8601()',
    {
      name: IS_ISO8601,
      constraints: [options],
      validator: {
        validate: (value): boolean => isISO8601(value, options),
        defaultMessage: () => '$property must be a valid ISO 8601 date string',
      },
    },
    validationOptions,
  );
}
