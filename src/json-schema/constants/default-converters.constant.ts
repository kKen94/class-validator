/* Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { ValidationMetadata } from '../../metadata/validation-metadata.js';
import { ValidationTypes } from '../../constants/validation-types.constant.js';
import {
  collectionSchema,
  getDeclaredType,
  getDesignType,
  getTypeMetadata,
  propertyKind,
} from '../utils/declared-type.util.js';
import { intersect, typeValue } from '../utils/merge.util.js';
import type {
  ClassTransformerTypeMetadata,
  JsonSchema,
  JsonSchemaTypeName,
  SchemaConverter,
  SchemaConverterContext,
  SchemaConverters,
} from '../interfaces/json-schema.interface.js';

// The keys are the names of the decorators, written out rather than imported from them, so that this entry point
// loads none of the validators. A test checks that every name the decorators export has a converter.

type JsonPrimitive = string | number | boolean | null;

function constraintOf(metadata: ValidationMetadata, index: number): unknown {
  return metadata.constraints[index];
}

function optionsOf(metadata: ValidationMetadata): Record<string, unknown> {
  const options = constraintOf(metadata, 0);
  return typeof options === 'object' && options !== null ? (options as Record<string, unknown>) : {};
}

function listOf(metadata: ValidationMetadata, index: number): unknown[] {
  const list = constraintOf(metadata, index);
  return Array.isArray(list) ? (list as unknown[]) : [];
}

/** Values that JSON can carry, and that the validators compare with ===, as JSON Schema compares them. */
function isJsonPrimitive(value: unknown): value is JsonPrimitive {
  return (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}

function jsonPrimitives(values: unknown[]): JsonPrimitive[] {
  return [...new Set(values.filter(isJsonPrimitive))];
}

function typeOf(value: JsonPrimitive): JsonSchemaTypeName {
  if (value === null) return 'null';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value === 'string' ? 'string' : 'boolean';
}

/** The type of a list of values: integer when they all are, number when some are not. */
function typeOfAll(values: JsonPrimitive[]): JsonSchemaTypeName | JsonSchemaTypeName[] {
  const types = new Set(values.map(typeOf));
  if (types.has('number')) types.delete('integer');
  return typeValue([...types]);
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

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

/**
 * A date as JSON carries it to the validators of Date objects: an RFC 3339 date-time, the string that
 * class-transformer's `@Type(() => Date)` turns into a Date.
 */
const dateTime = (): JsonSchema => ({ type: 'string', format: 'date-time' });

/** A date or a date-time, as the validators of date strings accept them. */
const date = (): JsonSchema => ({ type: 'string', anyOf: [{ format: 'date' }, { format: 'date-time' }] });

/** A bound of `@MinDate` or `@MaxDate`. One given as a function changes over time, so only a Date is described. */
const dateBound =
  (relation: 'after' | 'before'): SchemaConverter =>
  metadata => {
    const bound = constraintOf(metadata, 0);
    const schema = dateTime();
    if (bound instanceof Date && !Number.isNaN(bound.getTime())) {
      schema.description = `On or ${relation} ${bound.toISOString()}.`;
    }
    return schema;
  };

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
const SEM_VER =
  '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)' +
  '(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?' +
  '(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$';

/**
 * The class of the values of a property that `@Type` gives. A type function may read the plain object to choose the
 * class: it gets an empty one, and a function that throws on it describes nothing.
 */
function typeFunctionResult(typeMetadata: ClassTransformerTypeMetadata, propertyName: string): unknown {
  try {
    return typeMetadata.typeFunction({ newObject: undefined, object: {}, property: propertyName });
  } catch {
    return undefined;
  }
}

/**
 * The schema of a value that `@Type` describes. With a discriminator, the value is one of the subtypes, chosen by a
 * property of the plain object: each alternative pins that property, so that exactly one applies, and the OpenAPI
 * `discriminator` keyword maps the values to the schemas.
 */
function typeSchema(
  typeMetadata: ClassTransformerTypeMetadata,
  propertyName: string,
  context: SchemaConverterContext,
): JsonSchema {
  const discriminator = typeMetadata.options?.discriminator;
  if (discriminator && discriminator.subTypes.length > 0) {
    const property = discriminator.property;
    const alternatives = discriminator.subTypes.map(subType =>
      intersect(context.schemaOf(subType.value), {
        properties: { [property]: { const: subType.name } },
        required: [property],
      }),
    );
    const mapping = discriminator.subTypes.flatMap((subType, index) => {
      const ref = alternatives[index]?.$ref;
      return typeof ref === 'string' ? [[String(subType.name), ref] as const] : [];
    });
    const keyword: Record<string, unknown> = { propertyName: property };
    if (mapping.length > 0) keyword.mapping = Object.fromEntries(mapping);
    return { oneOf: alternatives, discriminator: keyword };
  }
  return context.schemaOf(typeFunctionResult(typeMetadata, propertyName));
}

/**
 * `@ValidateNested()`: the class of the value from `@Type`, else from the declared type. Nested validation goes
 * through arrays, Sets and Maps, and through the records of class-transformer's `collection: Object`, so a declared
 * collection describes its items. With `each`, the rule describes one item, as every rule with `each` does.
 */
const nestedValidation: SchemaConverter = (metadata, options, context) => {
  const typeMetadata = getTypeMetadata(options, context.target, metadata.propertyName);
  const declared = getDeclaredType(options, context.target, metadata.propertyName);
  const kind = propertyKind(options, context.target, metadata.propertyName);
  const item = typeMetadata
    ? typeSchema(typeMetadata, metadata.propertyName, context)
    : kind === 'value'
      ? context.schemaOf(declared)
      : {};
  if (metadata.each || kind === undefined || kind === 'value') return item;
  return collectionSchema(kind, item);
};

/**
 * A rule without a converter of its own, such as a constraint class: the declared type of the property, when
 * `emitDecoratorMetadata` and a Reflect.getMetadata polyfill provide it. The declared type of a collection says
 * nothing about one item, which a rule with `each` describes. Neither does Object, which TypeScript declares for
 * unions, interfaces, `unknown` and `any` as well as for objects.
 */
const customValidation: SchemaConverter = (metadata, _options, context) => {
  const declared = metadata.each ? undefined : getDesignType(context.target, metadata.propertyName);
  return declared === Object ? {} : context.schemaOf(declared);
};

const empty = (): JsonSchema => ({});

const converters: SchemaConverters = {
  // Validation types: the rules that carry no name of their own.
  [ValidationTypes.CUSTOM_VALIDATION]: customValidation,
  [ValidationTypes.NESTED_VALIDATION]: nestedValidation,
  [ValidationTypes.PROMISE_VALIDATION]: empty,
  [ValidationTypes.CONDITIONAL_VALIDATION]: empty,
  [ValidationTypes.WHITELIST]: empty,
  [ValidationTypes.IS_DEFINED]: () => ({ not: { type: 'null' } }),
  // The rules of @ValidateObject() compare properties, which JSON Schema cannot express: the storage never lists them
  // with the rules of properties, and `@JSONSchema()` on the class can describe them.
  [ValidationTypes.OBJECT_VALIDATION]: empty,

  // Common
  isOptional: empty,
  isNullable: empty,
  isUndefinable: empty,
  equals: metadata => {
    const value = constraintOf(metadata, 0);
    return isJsonPrimitive(value) ? { type: typeOf(value), const: value } : {};
  },
  // Nothing in JSON Schema says that two properties are equal: the declared type, as for a rule of its own.
  equalsProperty: customValidation,
  notEquals: metadata => {
    const value = constraintOf(metadata, 0);
    return isJsonPrimitive(value) ? { not: { const: value } } : {};
  },
  isEmpty: () => ({ type: ['string', 'null'], enum: ['', null] }),
  // Not empty means not '', null or undefined: minLength applies to strings only, so numbers and objects still pass.
  isNotEmpty: () => ({ minLength: 1, not: { type: 'null' } }),
  isIn: metadata => {
    // Objects and functions in the list are compared by identity, which no value parsed from JSON has.
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { type: typeOfAll(values), enum: values } : {};
  },
  isNotIn: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { not: { enum: values } } : {};
  },
  isLatitude: () => ({ type: ['number', 'string'], minimum: -90, maximum: 90 }),
  isLongitude: () => ({ type: ['number', 'string'], minimum: -180, maximum: 180 }),
  isLatLong: string,

  // Type checkers
  isBoolean: () => ({ type: 'boolean' }),
  isDate: dateTime,
  isNumber: () => ({ type: 'number' }),
  isInt: () => ({ type: 'integer' }),
  isString: string,
  isArray: () => ({ type: 'array' }),
  isObject: () => ({ type: 'object' }),
  isEnum: metadata => {
    const values = jsonPrimitives(listOf(metadata, 1));
    return values.length > 0 ? { type: typeOfAll(values), enum: values } : {};
  },

  // Numbers
  isDivisibleBy: metadata => {
    const divisor = finite(constraintOf(metadata, 0));
    return divisor ? { type: 'number', multipleOf: Math.abs(divisor) } : { type: 'number' };
  },
  isPositive: () => ({ type: 'number', exclusiveMinimum: 0 }),
  isNegative: () => ({ type: 'number', exclusiveMaximum: 0 }),
  min: metadata => {
    const minimum = finite(constraintOf(metadata, 0));
    return minimum === undefined ? { type: 'number' } : { type: 'number', minimum };
  },
  max: metadata => {
    const maximum = finite(constraintOf(metadata, 0));
    return maximum === undefined ? { type: 'number' } : { type: 'number', maximum };
  },

  // Dates
  minDate: dateBound('after'),
  maxDate: dateBound('before'),

  // Strings
  contains: metadata => {
    const seed = constraintOf(metadata, 0);
    return typeof seed === 'string' ? { type: 'string', pattern: escapePattern(seed) } : string();
  },
  notContains: metadata => {
    const seed = constraintOf(metadata, 0);
    return typeof seed === 'string' ? { type: 'string', not: { pattern: escapePattern(seed) } } : string();
  },
  isAlpha: metadata => {
    const locale = constraintOf(metadata, 0);
    return locale === undefined || locale === 'en-US' ? { type: 'string', pattern: '^[A-Za-z]+$' } : string();
  },
  isAlphanumeric: metadata => {
    const locale = constraintOf(metadata, 0);
    return locale === undefined || locale === 'en-US' ? { type: 'string', pattern: '^[0-9A-Za-z]+$' } : string();
  },
  isAscii: matching('^[\\x00-\\x7F]+$'),
  isBase32: () => ({ type: 'string', contentEncoding: 'base32' }),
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
  isHexColor: matching('^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$'),
  isHexadecimal: matching(HEXADECIMAL),
  isHSL: string,
  isIBAN: string,
  isIdentityCard: string,
  isIp: metadata => {
    const version = String(constraintOf(metadata, 0));
    if (version === '4') return { type: 'string', format: 'ipv4' };
    if (version === '6') return { type: 'string', format: 'ipv6' };
    return { type: 'string', anyOf: [{ format: 'ipv4' }, { format: 'ipv6' }] };
  },
  isIsbn: string,
  isIsin: matching('^[A-Z]{2}[0-9A-Z]{9}[0-9]$'),
  isIso8601: date,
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
  isMacAddress: string,
  isMagnetURI: matching('^magnet:\\?'),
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
  isStrongPassword: metadata => {
    const minLength = finite(optionsOf(metadata).minLength) ?? 8;
    return { type: 'string', minLength };
  },
  // A surrogate pair is one character in Unicode mode, and two code units otherwise: either way it matches.
  isSurrogatePair: matching('(?:[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[^\\u0000-\\uFFFF])'),
  isTaxId: string,
  isTimeZone: string,
  isUppercase: string,
  isUrl: formatted('uri'),
  isUuid: formatted('uuid'),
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
    const pattern = constraintOf(metadata, 0);
    if (!(pattern instanceof RegExp) && typeof pattern !== 'string') return string();
    const source = pattern instanceof RegExp ? pattern.source : pattern;
    const modifiers = constraintOf(metadata, 1);
    const flags = `${pattern instanceof RegExp ? pattern.flags : ''}${typeof modifiers === 'string' ? modifiers : ''}`;
    // Case-insensitive, multiline and dotAll patterns accept what the same pattern in a schema rejects.
    if (/[ims]/.test(flags) || !isUnicodePattern(source)) return string();
    return { type: 'string', pattern: source };
  },

  // Objects
  isNotEmptyObject: () => ({ type: 'object', minProperties: 1 }),
  isInstance: (metadata, _options, context) => context.schemaOf(constraintOf(metadata, 0)),

  // Arrays
  arrayContains: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    if (values.length === 0) return { type: 'array' };
    if (values.length === 1) return { type: 'array', contains: { const: values[0] } };
    return { type: 'array', allOf: values.map(value => ({ contains: { const: value } })) };
  },
  arrayNotContains: metadata => {
    const values = jsonPrimitives(listOf(metadata, 0));
    return values.length > 0 ? { type: 'array', items: { not: { enum: values } } } : { type: 'array' };
  },
  arrayNotEmpty: () => ({ type: 'array', minItems: 1 }),
  arrayMinSize: metadata => {
    const minItems = finite(constraintOf(metadata, 0));
    return minItems === undefined ? { type: 'array' } : { type: 'array', minItems };
  },
  arrayMaxSize: metadata => {
    const maxItems = finite(constraintOf(metadata, 0));
    return maxItems === undefined ? { type: 'array' } : { type: 'array', maxItems };
  },
  arrayUnique: () => ({ type: 'array', uniqueItems: true }),
};

/**
 * The converters of the built-in decorators and of the validation types, keyed by name. They are read-only: a
 * converter given in `additionalConverters` can call one of them and change what it returns.
 */
export const defaultConverters: Readonly<SchemaConverters> = Object.freeze(converters);
