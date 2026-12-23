import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isUrlValidatorModule from 'validator/lib/isURL.js';
import { fromModule } from '../../utils/from-module.util.js';

const isUrlValidator = /* @__PURE__ */ fromModule(isUrlValidatorModule);

/**
 * The options of `isURL` and `@IsUrl()`.
 */
export interface IsURLOptions {
  /**
   * The protocols that pass. `['http', 'https', 'ftp']` by default.
   */
  protocols?: string[];

  /**
   * Whether a protocol that is not among `protocols` fails. True by default.
   */
  require_valid_protocol?: boolean;

  /**
   * Whether the protocol must be there, so that `example.com` fails. False by default.
   */
  require_protocol?: boolean;

  /**
   * Whether a URL without a protocol may start with `//`, as in `//example.com`. False by default.
   */
  allow_protocol_relative_urls?: boolean;

  /**
   * Whether the host must be there, so that `file:///notes.txt` fails even when `file` is among `protocols`. True by
   * default.
   */
  require_host?: boolean;

  /**
   * Whether the host must have a top-level domain, so that `http://localhost` fails. True by default.
   */
  require_tld?: boolean;

  /**
   * Whether the port must be there. False by default.
   */
  require_port?: boolean;

  /**
   * Whether the host may have underscores. False by default.
   */
  allow_underscores?: boolean;

  /**
   * Whether the host may end with a dot, as in `http://example.com.`. False by default.
   */
  allow_trailing_dot?: boolean;

  /**
   * The only hosts that pass: strings, each a whole host in the case that the URL has, or regular expressions without
   * the flag `g`, which would remember the last URL. Any host by default.
   */
  host_whitelist?: (string | RegExp)[];

  /**
   * The hosts that fail, written as in `host_whitelist`, next to which this option has no effect. None by default.
   */
  host_blacklist?: (string | RegExp)[];

  /**
   * Whether a URL with a user fails, as in `http://ada@example.com`. False by default.
   */
  disallow_auth?: boolean;

  /**
   * Whether a fragment passes, as in `#top`. True by default.
   */
  allow_fragments?: boolean;

  /**
   * Whether a query passes, as in `?page=2`. True by default.
   */
  allow_query_components?: boolean;

  /**
   * Whether a URL longer than `max_allowed_length` fails. True by default.
   */
  validate_length?: boolean;

  /**
   * How many characters the URL may have. 2084 by default.
   */
  max_allowed_length?: number;
}

/**
 * The name of the rule of `@IsUrl()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_URL = 'isUrl';

/**
 * Checks if the string is a url.
 * If given value is not a string, then it returns false.
 */
export function isURL(value: unknown, options?: IsURLOptions): boolean {
  return typeof value === 'string' && isUrlValidator(value, options);
}

/**
 * Checks if the string is a url.
 * If given value is not a string, then it returns false.
 */
export function IsUrl(options?: IsURLOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsUrl()',
    {
      name: IS_URL,
      constraints: [options],
      validator: {
        validate: (value): boolean => isURL(value, options),
        defaultMessage: () => '$property must be a URL address',
      },
    },
    validationOptions,
  );
}
