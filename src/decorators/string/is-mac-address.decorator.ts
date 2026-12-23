import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMacAddressValidatorModule from 'validator/lib/isMACAddress.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMacAddressValidator = /* @__PURE__ */ fromModule(isMacAddressValidatorModule);

/**
 * The options of `isMACAddress` and `@IsMACAddress()`.
 */
export interface IsMACAddressOptions {
  /**
   * The length of the address in bits: `48` for six bytes, `64` for eight. Either one by default.
   */
  eui?: '48' | '64';

  /**
   * Whether the address has no separators, as in `0123456789ab`: one with them then fails. False by default: it needs
   * colons, hyphens, spaces, or dots, as in `0123.4567.89ab`.
   */
  no_separators?: boolean;

  /**
   * Another name of `no_separators`.
   *
   * @deprecated Use `no_separators`: validator.js is to remove this one.
   */
  no_colons?: boolean;
}

/**
 * The name of the rule of `@IsMACAddress()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_MAC_ADDRESS = 'isMacAddress';

/**
 * Check if the string is a MAC address.
 * If given value is not a string, then it returns false.
 */
export function isMACAddress(value: unknown, options?: IsMACAddressOptions): boolean {
  return typeof value === 'string' && isMacAddressValidator(value, options);
}

/**
 * Check if the string is a MAC address.
 * If given value is not a string, then it returns false.
 */
export function IsMACAddress(options?: IsMACAddressOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMACAddress()',
    {
      name: IS_MAC_ADDRESS,
      constraints: [options],
      validator: {
        validate: (value): boolean => isMACAddress(value, options),
        defaultMessage: () => '$property must be a MAC Address',
      },
    },
    validationOptions,
  );
}
