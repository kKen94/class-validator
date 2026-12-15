import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isBtcAddressValidatorModule from 'validator/lib/isBtcAddress.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBtcAddressValidator = /* @__PURE__ */ fromModule(isBtcAddressValidatorModule);

export const IS_BTC_ADDRESS = 'isBtcAddress';

/**
 * Check if the string is a valid BTC address.
 * If given value is not a string, then it returns false.
 */
export function isBtcAddress(value: unknown): boolean {
  return typeof value === 'string' && isBtcAddressValidator(value);
}

/**
 * Check if the string is a valid BTC address.
 * If given value is not a string, then it returns false.
 */
export function IsBtcAddress(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBtcAddress()',
    {
      name: IS_BTC_ADDRESS,
      validator: {
        validate: (value): boolean => isBtcAddress(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a BTC address', validationOptions),
      },
    },
    validationOptions
  );
}
