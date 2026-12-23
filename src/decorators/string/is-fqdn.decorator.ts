import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isFqdnValidatorModule from 'validator/lib/isFQDN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isFqdnValidator = /* @__PURE__ */ fromModule(isFqdnValidatorModule);

/**
 * The options of `isFQDN` and `@IsFQDN()`.
 */
export interface IsFQDNOptions {
  /**
   * Whether the name must have a top-level domain, so that `localhost` fails. True by default.
   */
  require_tld?: boolean;

  /**
   * Whether the top-level domain may be a number, as in `example.1`. False by default.
   */
  allow_numeric_tld?: boolean;

  /**
   * Whether the name may have underscores. False by default.
   */
  allow_underscores?: boolean;

  /**
   * Whether the name may end with a dot, as in `example.com.`. False by default.
   */
  allow_trailing_dot?: boolean;

  /**
   * Whether the name may start with `*.`, as in `*.example.com`. False by default.
   */
  allow_wildcard?: boolean;

  /**
   * Whether a part of the name may have more than 63 characters. False by default.
   */
  ignore_max_length?: boolean;
}

/**
 * The name of the rule of `@IsFQDN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_FQDN = 'isFqdn';

/**
 * Checks if the string is a fully qualified domain name (e.g. domain.com).
 * If given value is not a string, then it returns false.
 */
export function isFQDN(value: unknown, options?: IsFQDNOptions): boolean {
  return typeof value === 'string' && isFqdnValidator(value, options);
}

/**
 * Checks if the string is a fully qualified domain name (e.g. domain.com).
 * If given value is not a string, then it returns false.
 */
export function IsFQDN(options?: IsFQDNOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsFQDN()',
    {
      name: IS_FQDN,
      constraints: [options],
      validator: {
        validate: (value): boolean => isFQDN(value, options),
        defaultMessage: () => '$property must be a valid domain name',
      },
    },
    validationOptions,
  );
}
