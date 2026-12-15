import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isEthereumAddressValidatorModule from 'validator/lib/isEthereumAddress.js';
import { fromModule } from '../../utils/from-module.util.js';

const isEthereumAddressValidator = /* @__PURE__ */ fromModule(isEthereumAddressValidatorModule);

export const IS_ETHEREUM_ADDRESS = 'isEthereumAddress';

/**
 * Check if the string is an Ethereum address using basic regex. Does not validate address checksums.
 * If given value is not a string, then it returns false.
 */
export function isEthereumAddress(value: unknown): boolean {
  return typeof value === 'string' && isEthereumAddressValidator(value);
}

/**
 * Check if the string is an Ethereum address using basic regex. Does not validate address checksums.
 * If given value is not a string, then it returns false.
 */
export function IsEthereumAddress(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsEthereumAddress()',
    {
      name: IS_ETHEREUM_ADDRESS,
      validator: {
        validate: (value): boolean => isEthereumAddress(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be an Ethereum address',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
