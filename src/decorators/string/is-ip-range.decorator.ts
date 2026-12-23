import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIPRangeValidatorModule from 'validator/lib/isIPRange.js';
import { fromModule } from '../../utils/from-module.util.js';
import type { IsIpVersion } from './is-ip.decorator.js';

const isIPRangeValidator = /* @__PURE__ */ fromModule(isIPRangeValidatorModule);

/**
 * The name of the rule of `@IsIPRange()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IP_RANGE = 'isIPRange';

/**
 * Checks if the string is a range of IP addresses in CIDR notation, such as `10.0.0.0/8`, of the version given or of
 * either: an address, one `/`, and a prefix length without leading zeros, up to 32 for version 4 and to 128 for
 * version 6.
 * If given value is not a string, then it returns false.
 */
export function isIPRange(value: unknown, version?: IsIpVersion): boolean {
  return typeof value === 'string' && isIPRangeValidator(value, version);
}

/**
 * Checks if the string is a range of IP addresses in CIDR notation, such as `10.0.0.0/8`, of the version given or of
 * either: an address, one `/`, and a prefix length without leading zeros, up to 32 for version 4 and to 128 for
 * version 6.
 * If given value is not a string, then it returns false.
 */
export function IsIPRange(version?: IsIpVersion, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsIPRange()',
    {
      name: IS_IP_RANGE,
      constraints: [version],
      validator: {
        validate: (value): boolean => isIPRange(value, version),
        defaultMessage: () => '$property must be an ip range in CIDR notation',
      },
    },
    validationOptions,
  );
}
