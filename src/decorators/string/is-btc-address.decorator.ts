import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBtcAddressValidatorModule from 'validator/lib/isBtcAddress.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBtcAddressValidator = /* @__PURE__ */ fromModule(isBtcAddressValidatorModule);

/**
 * The name of the rule of `@IsBtcAddress()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
