import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO31661NumericValidatorModule from 'validator/lib/isISO31661Numeric.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO31661NumericValidator = /* @__PURE__ */ fromModule(isISO31661NumericValidatorModule);

/**
 * The name of the rule of `@IsISO31661Numeric()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO31661_NUMERIC = 'isISO31661Numeric';

/**
 * Check if the string is a valid [ISO 3166-1 numeric](https://en.wikipedia.org/wiki/ISO_3166-1_numeric) officially assigned country code.
 */
export function isISO31661Numeric(value: unknown): boolean {
  return typeof value === 'string' && isISO31661NumericValidator(value);
}

/**
 * Check if the string is a valid [ISO 3166-1 numeric](https://en.wikipedia.org/wiki/ISO_3166-1_numeric) officially assigned country code.
 */
export function IsISO31661Numeric(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO31661Numeric()',
    {
      name: IS_ISO31661_NUMERIC,
      validator: {
        validate: (value): boolean => isISO31661Numeric(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid ISO 3166-1 numeric country code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
