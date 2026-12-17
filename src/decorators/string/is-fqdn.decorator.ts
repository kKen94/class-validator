import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isFqdnValidatorModule from 'validator/lib/isFQDN.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isFqdnValidator = /* @__PURE__ */ fromModule(isFqdnValidatorModule);

/**
 * The name of the rule of `@IsFQDN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_FQDN = 'isFqdn';

/**
 * Checks if the string is a fully qualified domain name (e.g. domain.com).
 * If given value is not a string, then it returns false.
 */
export function isFQDN(value: unknown, options?: ValidatorJS.IsFQDNOptions): boolean {
  return typeof value === 'string' && isFqdnValidator(value, options);
}

/**
 * Checks if the string is a fully qualified domain name (e.g. domain.com).
 * If given value is not a string, then it returns false.
 */
export function IsFQDN(options?: ValidatorJS.IsFQDNOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsFQDN()',
    {
      name: IS_FQDN,
      constraints: [options],
      validator: {
        validate: (value): boolean => isFQDN(value, options),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid domain name',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
