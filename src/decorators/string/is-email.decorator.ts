import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isEmailValidatorModule from 'validator/lib/isEmail.js';
import { fromModule } from '../../utils/from-module.util.js';
import { toWellFormed } from '../../utils/surrogates.util.js';

const isEmailValidator = /* @__PURE__ */ fromModule(isEmailValidatorModule);

/**
 * The options of `isEmail` and `@IsEmail()`, and of `isMailtoURI` and `@IsMailtoURI()` for the addresses of the URI.
 */
export interface IsEmailOptions {
  /**
   * Whether a name may come before the address, as in `Ada <ada@example.com>`. False by default.
   */
  allow_display_name?: boolean;

  /**
   * Whether a name must come before the address, as in `Ada <ada@example.com>`. False by default.
   */
  require_display_name?: boolean;

  /**
   * Whether the part before the `@` may have letters outside ASCII, as in `zoë@example.com`. True by default.
   */
  allow_utf8_local_part?: boolean;

  /**
   * Whether the domain must have a top-level domain, so that `ada@localhost` fails. True by default.
   */
  require_tld?: boolean;

  /**
   * Whether an IP address may take the place of the domain, as in `ada@127.0.0.1` or `ada@[127.0.0.1]`. False by
   * default.
   */
  allow_ip_domain?: boolean;

  /**
   * Whether the domain may have underscores: the part before the `@` always may. False by default.
   */
  allow_underscores?: boolean;

  /**
   * Whether an address of any length passes. False by default: it may have 254 characters in all, 64 bytes before the
   * `@` and 63 characters in each part of the domain.
   */
  ignore_max_length?: boolean;

  /**
   * Whether the addresses of `gmail.com` and `googlemail.com` must follow the rules of Gmail: 6 to 30 letters and
   * digits, with single dots between them, before the `@` or the `+`. False by default.
   */
  domain_specific_validation?: boolean;

  /**
   * The domains that fail: strings in lowercase, each a whole domain, or regular expressions without the flag `g`,
   * which would remember the last address. None by default.
   */
  host_blacklist?: (string | RegExp)[];

  /**
   * The only domains that pass, written as in `host_blacklist`. Any domain by default.
   */
  host_whitelist?: (string | RegExp)[];

  /**
   * The characters that fail before the `@`. They go as they are between the brackets of a regular expression, where
   * `a-z` is a range. None by default.
   */
  blacklisted_chars?: string;
}

/**
 * The name of the rule of `@IsEmail()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_EMAIL = 'isEmail';

/**
 * Checks if the string is an email.
 * If given value is not a string, then it returns false.
 */
export function isEmail(value: unknown, options?: IsEmailOptions): boolean {
  return typeof value === 'string' && isEmailValidator(toWellFormed(value), options);
}

/**
 * Checks if the string is an email.
 * If given value is not a string, then it returns false.
 */
export function IsEmail(options?: IsEmailOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsEmail()',
    {
      name: IS_EMAIL,
      constraints: [options],
      validator: {
        validate: (value): boolean => isEmail(value, options),
        defaultMessage: () => '$property must be an email',
      },
    },
    validationOptions,
  );
}
