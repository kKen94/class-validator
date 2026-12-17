import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIPValidatorModule from 'validator/lib/isIP.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIPValidator = /* @__PURE__ */ fromModule(isIPValidatorModule);

/**
 * The IP versions that `isIP` and `@IsIP()` accept as their version: without one, both versions pass.
 */
export type IsIpVersion = '4' | '6' | 4 | 6;

/**
 * The name of the rule of `@IsIP()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IP = 'isIp';

/**
 * Checks if the string is an IP (version 4 or 6).
 * If given value is not a string, then it returns false.
 */
export function isIP(value: unknown, version?: IsIpVersion): boolean {
  const versionStr = version ? (String(version) as '4' | '6') : undefined;
  return typeof value === 'string' && isIPValidator(value, versionStr);
}

/**
 * Checks if the string is an IP (version 4 or 6).
 * If given value is not a string, then it returns false.
 */
export function IsIP(version?: IsIpVersion, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsIP()',
    {
      name: IS_IP,
      constraints: [version],
      validator: {
        validate: (value): boolean => isIP(value, version),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an ip address', validationOptions),
      },
    },
    validationOptions,
  );
}
