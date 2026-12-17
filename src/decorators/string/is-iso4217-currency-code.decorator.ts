import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO4217ValidatorModule from 'validator/lib/isISO4217.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO4217Validator = /* @__PURE__ */ fromModule(isISO4217ValidatorModule);

/**
 * The name of the rule of `@IsISO4217CurrencyCode()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO4217_CURRENCY_CODE = 'isISO4217CurrencyCode';

/**
 * Check if the string is a valid [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217) officially assigned currency code.
 */
export function isISO4217CurrencyCode(value: unknown): boolean {
  return typeof value === 'string' && isISO4217Validator(value);
}

/**
 * Check if the string is a valid [ISO 4217](https://en.wikipedia.org/wiki/ISO_4217) officially assigned currency code.
 */
export function IsISO4217CurrencyCode(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO4217CurrencyCode()',
    {
      name: IS_ISO4217_CURRENCY_CODE,
      validator: {
        validate: (value): boolean => isISO4217CurrencyCode(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid ISO4217 currency code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
