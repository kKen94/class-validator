/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { ValidationMetadata } from '../../metadata/validation-metadata.js';
import type { JsonSchema, SchemaConverter, SchemaConverters } from '../interfaces/json-schema.interface.js';
import { constraintOf, finite, optionsOf } from '../utils/rule-constraints.util.js';

const string = (): JsonSchema => ({ type: 'string' });

/** A string matching a pattern. Every pattern here is also valid in the Unicode mode of ECMA-262 that JSON Schema uses. */
const matching =
  (pattern: string): SchemaConverter =>
  () => ({ type: 'string', pattern });

const formatted =
  (format: string): SchemaConverter =>
  () => ({ type: 'string', format });

/**
 * A string in a format, unless one of the options that make validator.js accept values outside the format is on.
 */
const formattedUnless =
  (format: string, widening: Readonly<Record<string, unknown>>): SchemaConverter =>
  metadata => {
    const options = optionsOf(metadata);
    const wide = Object.entries(widening).some(([option, value]) => options[option] === value);
    return wide ? string() : { type: 'string', format };
  };

/** A date or a date-time, as the validators of date strings accept them. */
const date = (): JsonSchema => ({ type: 'string', anyOf: [{ format: 'date' }, { format: 'date-time' }] });

/** Characters with a meaning in a regular expression: escaping only these keeps the pattern valid in Unicode mode. */
function escapePattern(text: string): string {
  return text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
}

/** Whether a pattern compiles in the Unicode mode of ECMA-262, in which JSON Schema validators such as Ajv run it. */
function isUnicodePattern(source: string): boolean {
  try {
    return new RegExp(source, 'u') instanceof RegExp;
  } catch {
    return false;
  }
}

/**
 * The pattern of `@Matches()` or `@NotMatches()` as a schema can state it. Undefined when the pattern has one of the
 * flags given, which make it match other texts than it does in a schema, or when Unicode mode refuses it.
 */
function patternOf(metadata: ValidationMetadata, changingFlags: RegExp): string | undefined {
  const pattern = constraintOf(metadata, 0);
  if (!(pattern instanceof RegExp) && typeof pattern !== 'string') return undefined;
  const source = pattern instanceof RegExp ? pattern.source : pattern;
  const modifiers = constraintOf(metadata, 1);
  const flags = `${pattern instanceof RegExp ? pattern.flags : ''}${typeof modifiers === 'string' ? modifiers : ''}`;
  return changingFlags.test(flags) || !isUnicodePattern(source) ? undefined : source;
}

/**
 * The characters of `en-US`, the default locale of `@IsAlpha()` and `@IsAlphanumeric()`. Another locale is a string only,
 * and so is one with the `ignore` option, which lets other characters pass.
 */
const ofDefaultLocale =
  (pattern: string): SchemaConverter =>
  metadata => {
    const locale = constraintOf(metadata, 0);
    const isDefault = (locale === undefined || locale === 'en-US') && !optionsOf(metadata, 1).ignore;
    return isDefault ? { type: 'string', pattern } : string();
  };

/** validator.js lengths of the hashes, in hexadecimal digits. */
const HASH_LENGTHS: Readonly<Record<string, number>> = {
  md5: 32,
  md4: 32,
  sha1: 40,
  sha256: 64,
  sha384: 96,
  sha512: 128,
  ripemd128: 32,
  ripemd160: 40,
  tiger128: 32,
  tiger160: 40,
  tiger192: 48,
  crc32: 8,
  crc32b: 8,
};

const FULL_WIDTH = '[^\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]';
const HALF_WIDTH = '[\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]';
const HEXADECIMAL = '^(0[xXhH])?[0-9a-fA-F]+$';
/** The minutes of a time, or its seconds, after what comes before them. */
const SIXTIETHS = ':([0-5][0-9])';
const SEM_VER =
  '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)' +
  '(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?' +
  '(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$';

/** The converters of the rules about strings, keyed by name as the others, among which `defaultConverters` lists them. */
export const stringConverters: SchemaConverters = {
  contains: metadata => {
    const seed = constraintOf(metadata, 0);
    return typeof seed === 'string' ? { type: 'string', pattern: escapePattern(seed) } : string();
  },
  notContains: metadata => {
    const seed = constraintOf(metadata, 0);
    return typeof seed === 'string' ? { type: 'string', not: { pattern: escapePattern(seed) } } : string();
  },
  isAbaRouting: matching('^\\d{9}$'),
  isAlpha: ofDefaultLocale('^[A-Za-z]+$'),
  isAlphanumeric: ofDefaultLocale('^[0-9A-Za-z]+$'),
  isAscii: matching('^[\\x00-\\x7F]+$'),
  isBase32: metadata => {
    // contentEncoding names the alphabet of RFC 4648, which is not that of Crockford.
    if (optionsOf(metadata).crockford === true) return { type: 'string', pattern: '^[A-HJKMNP-TV-Z0-9]+$' };
    return { type: 'string', contentEncoding: 'base32' };
  },
  isBase58: matching('^[A-HJ-NP-Za-km-z1-9]*$'),
  isBase64: metadata => ({
    type: 'string',
    contentEncoding: optionsOf(metadata).urlSafe === true ? 'base64url' : 'base64',
  }),
  isBIC: matching('^[A-Za-z]{6}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$'),
  isBooleanString: () => ({ type: 'string', enum: ['true', 'false', '1', '0'] }),
  isBtcAddress: string,
  isByteLength: metadata => {
    // validator.js counts UTF-8 bytes, JSON Schema characters, which take one to four bytes.
    const schema: JsonSchema = { type: 'string' };
    const min = finite(constraintOf(metadata, 0));
    const max = finite(constraintOf(metadata, 1));
    if (min !== undefined && min > 0) schema.minLength = Math.ceil(min / 4);
    if (max !== undefined) schema.maxLength = max;
    return schema;
  },
  isCreditCard: string,
  isCurrency: string,
  isDataURI: string,
  isDateString: date,
  isDecimal: metadata => {
    const { force_decimal: forceDecimal, decimal_digits: digits, locale } = optionsOf(metadata);
    const defaults =
      !forceDecimal && (digits === undefined || digits === '1,') && (locale === undefined || locale === 'en-US');
    return defaults ? { type: 'string', pattern: '^[-+]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)$' } : string();
  },
  isEAN: matching('^(\\d{8}|\\d{13}|\\d{14})$'),
  // Display names, single-label and IP domains, and underscores are not in the email format.
  isEmail: formattedUnless('email', {
    allow_display_name: true,
    require_display_name: true,
    require_tld: false,
    allow_ip_domain: true,
    allow_underscores: true,
  }),
  isEthereumAddress: matching('^0[xX][0-9a-fA-F]{40}$'),
  IsFirebasePushId: matching('^[a-zA-Z0-9_-]{20}$'),
  // Underscores, wildcards, a trailing dot and labels longer than 63 characters are not in the hostname format.
  isFqdn: formattedUnless('hostname', {
    allow_underscores: true,
    allow_wildcard: true,
    allow_trailing_dot: true,
    ignore_max_length: true,
  }),
  isFullWidth: matching(FULL_WIDTH),
  isHalfWidth: matching(HALF_WIDTH),
  isVariableWidth: () => ({ type: 'string', allOf: [{ pattern: FULL_WIDTH }, { pattern: HALF_WIDTH }] }),
  isHash: metadata => {
    const algorithm = constraintOf(metadata, 0);
    const length =
      typeof algorithm === 'string' && Object.hasOwn(HASH_LENGTHS, algorithm) ? HASH_LENGTHS[algorithm] : undefined;
    return length === undefined ? string() : { type: 'string', pattern: `^[a-fA-F0-9]{${String(length)}}$` };
  },
  isHexColor: metadata => {
    const hashtag = optionsOf(metadata).require_hashtag === true ? '#' : '#?';
    const digits = '([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})';
    return { type: 'string', pattern: `^${hashtag}${digits}$` };
  },
  isHexadecimal: matching(HEXADECIMAL),
  isHSL: string,
  isIBAN: string,
  isIdentityCard: string,
  isIMEI: metadata => ({
    type: 'string',
    pattern: optionsOf(metadata).allow_hyphens === true ? '^\\d{2}-\\d{6}-\\d{6}-\\d$' : '^\\d{15}$',
  }),
  isIPRange: string,
  isIp: metadata => {
    const version = String(constraintOf(metadata, 0));
    if (version === '4') return { type: 'string', format: 'ipv4' };
    if (version === '6') return { type: 'string', format: 'ipv6' };
    return { type: 'string', anyOf: [{ format: 'ipv4' }, { format: 'ipv6' }] };
  },
  isIsbn: string,
  isIsin: matching('^[A-Z]{2}[0-9A-Z]{9}[0-9]$'),
  isIso8601: date,
  isISO15924: matching('^[A-Z][a-z]{3}$'),
  isISO31661Alpha2: matching('^[A-Za-z]{2}$'),
  isISO31661Alpha3: matching('^[A-Za-z]{3}$'),
  isISO31661Numeric: matching('^[0-9]{3}$'),
  isISO4217CurrencyCode: matching('^[A-Za-z]{3}$'),
  isISO6391: matching('^[a-z]{2}$'),
  isISRC: matching('^[A-Z]{2}[0-9A-Z]{3}\\d{2}\\d{5}$'),
  isISSN: metadata => {
    const { require_hyphen: requireHyphen, case_sensitive: caseSensitive } = optionsOf(metadata);
    const check = caseSensitive === true ? '[\\dX]' : '[\\dXx]';
    return { type: 'string', pattern: `^\\d{4}-${requireHyphen === true ? '' : '?'}\\d{3}${check}$` };
  },
  isJson: () => ({ type: 'string', contentMediaType: 'application/json' }),
  isJwt: string,
  isLocale: string,
  isLowercase: string,
  isLuhnNumber: string,
  isMacAddress: string,
  isMagnetURI: matching('^magnet:\\?'),
  isMailtoURI: matching('^mailto:'),
  isMilitaryTime: matching('^([01]\\d|2[0-3]):?([0-5]\\d)$'),
  isMimeType: string,
  isMobilePhone: string,
  // A Mongo id is 24 characters of hexadecimal, and validator.js counts a 0x prefix among them.
  isMongoId: () => ({ type: 'string', minLength: 24, maxLength: 24, pattern: HEXADECIMAL }),
  isMultibyte: matching('[^\\x00-\\x7F]'),
  isNumberString: metadata => {
    const { no_symbols: noSymbols, locale } = optionsOf(metadata);
    if (noSymbols === true) return { type: 'string', pattern: '^[0-9]+$' };
    return locale === undefined ? { type: 'string', pattern: '^[+-]?([0-9]*[.])?[0-9]+$' } : string();
  },
  isOctal: matching('^(0[oO])?[0-7]+$'),
  isPassportNumber: string,
  isPhoneNumber: string,
  // An integer from 0 to 65535, without leading zeros, as validator.js reads it.
  isPort: matching(
    '^(?:[-+]?0|\\+?(?:[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))$',
  ),
  isPostalCode: string,
  isRFC3339: formatted('date-time'),
  isRgbColor: string,
  isSemVer: matching(SEM_VER),
  isSlug: matching('^[a-z0-9](?!.*[-_]{2,})(?:[a-z0-9_-]*[a-z0-9])?$'),
  isStrongPassword: metadata => {
    const minLength = finite(optionsOf(metadata).minLength) ?? 8;
    return { type: 'string', minLength };
  },
  // A surrogate pair is one character in Unicode mode, and two code units otherwise: either way it matches.
  isSurrogatePair: matching('(?:[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[^\\u0000-\\uFFFF])'),
  isTaxId: string,
  isTime: metadata => {
    const { hourFormat, mode } = optionsOf(metadata);
    let rest = SIXTIETHS;
    if (mode === 'withSeconds') rest += SIXTIETHS;
    if (mode === 'withOptionalSeconds') rest += `(?:${SIXTIETHS})?`;
    const pattern = hourFormat === 'hour12' ? `^(0?[1-9]|1[0-2])${rest} (A|P)M$` : `^([01]?[0-9]|2[0-3])${rest}$`;
    return { type: 'string', pattern };
  },
  isTimeZone: string,
  isULID: matching('^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$'),
  isUppercase: string,
  isUrl: formatted('uri'),
  isUuid: formatted('uuid'),
  isVAT: string,
  isLength: metadata => {
    const schema: JsonSchema = { type: 'string' };
    const min = finite(constraintOf(metadata, 0));
    const max = finite(constraintOf(metadata, 1));
    if (min !== undefined) schema.minLength = min;
    if (max !== undefined) schema.maxLength = max;
    return schema;
  },
  minLength: metadata => {
    const minLength = finite(constraintOf(metadata, 0));
    return minLength === undefined ? string() : { type: 'string', minLength };
  },
  maxLength: metadata => {
    const maxLength = finite(constraintOf(metadata, 0));
    return maxLength === undefined ? string() : { type: 'string', maxLength };
  },
  matches: metadata => {
    // Case-insensitive, multiline and dotAll patterns accept what the same pattern in a schema rejects.
    const pattern = patternOf(metadata, /[ims]/);
    return pattern === undefined ? string() : { type: 'string', pattern };
  },
  notMatches: metadata => {
    // A sticky pattern matches at the start of a text only, and with the flag v `&&` and `--` are operations on sets:
    // without them the pattern would match, and so forbid, texts that the rule accepts.
    const pattern = patternOf(metadata, /[imsvy]/);
    return pattern === undefined ? string() : { type: 'string', not: { pattern } };
  },
};
