import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isEthereumAddressValidatorModule from 'validator/lib/isEthereumAddress.js';
import { fromModule } from '../../utils/from-module.util.js';

const isEthereumAddressValidator = /* @__PURE__ */ fromModule(isEthereumAddressValidatorModule);

/**
 * The name of the rule of `@IsEthereumAddress()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
