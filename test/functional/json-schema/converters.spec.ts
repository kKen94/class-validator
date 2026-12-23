import * as api from '../../../src';
import {
  Allow,
  ArrayContains,
  ArrayMaxSize,
  ArrayMinSize,
  ArrayNotContains,
  ArrayNotEmpty,
  ArrayUnique,
  Contains,
  Equals,
  IsAbaRouting,
  IsAlpha,
  IsAlphanumeric,
  IsArray,
  IsAscii,
  IsBase32,
  IsBase58,
  IsBase64,
  IsBIC,
  IsBigInt,
  IsBoolean,
  IsBooleanString,
  IsBtcAddress,
  IsByteLength,
  IsCreditCard,
  IsCurrency,
  IsDataURI,
  IsDate,
  IsDateString,
  IsDecimal,
  IsDefined,
  IsDivisibleBy,
  IsEAN,
  IsEmail,
  IsEmpty,
  IsEnum,
  IsEthereumAddress,
  IsFirebasePushId,
  IsFQDN,
  IsFullWidth,
  IsHalfWidth,
  IsHash,
  IsHexadecimal,
  IsHexColor,
  IsHSL,
  IsIBAN,
  IsIdentityCard,
  IsIMEI,
  IsIn,
  IsInstance,
  IsInt,
  IsIP,
  IsIPRange,
  IsISBN,
  IsISIN,
  IsISO15924,
  IsISO31661Alpha2,
  IsISO31661Alpha3,
  IsISO31661Numeric,
  IsISO4217CurrencyCode,
  IsISO6391,
  IsISO8601,
  IsISRC,
  IsISSN,
  IsJSON,
  IsJWT,
  IsLatitude,
  IsLatLong,
  IsLocale,
  IsLongitude,
  IsLowercase,
  IsLuhnNumber,
  IsMACAddress,
  IsMagnetURI,
  IsMailtoURI,
  IsMilitaryTime,
  IsMimeType,
  IsMobilePhone,
  IsMongoId,
  IsMultibyte,
  IsNegative,
  IsNotEmpty,
  IsNotEmptyObject,
  IsNotIn,
  IsNumber,
  IsNumberString,
  IsObject,
  IsOctal,
  IsOptional,
  IsNullable,
  IsUndefinable,
  IsPassportNumber,
  IsPort,
  IsPositive,
  IsPostalCode,
  IsRFC3339,
  IsRgbColor,
  IsSemVer,
  IsSlug,
  IsString,
  IsStrongPassword,
  IsSurrogatePair,
  IsTaxId,
  IsTime,
  IsTimeZone,
  IsULID,
  IsUppercase,
  IsUrl,
  IsUUID,
  IsVariableWidth,
  IsVAT,
  Length,
  Matches,
  Max,
  MaxDate,
  MaxLength,
  Min,
  MinDate,
  MinLength,
  NotContains,
  NotEquals,
  NotMatches,
  ValidateIf,
  ValidatePromise,
  ValidationTypes,
  contains,
  isAbaRouting,
  isAlpha,
  isAlphanumeric,
  isAscii,
  isBase32,
  isBase58,
  isBIC,
  isBooleanString,
  isDecimal,
  isEAN,
  isEthereumAddress,
  isFirebasePushId,
  isFullWidth,
  isHalfWidth,
  isHash,
  isHexadecimal,
  isHexColor,
  isIMEI,
  isISIN,
  isISO15924,
  isISO31661Alpha2,
  isISO31661Alpha3,
  isISO31661Numeric,
  isISO4217CurrencyCode,
  isISO6391,
  isISRC,
  isISSN,
  isMagnetURI,
  isMailtoURI,
  isMilitaryTime,
  isMongoId,
  isMultibyte,
  isNumberString,
  isOctal,
  isPort,
  isSemVer,
  isSlug,
  isSurrogatePair,
  isTime,
  isULID,
  notMatches,
} from '../../../src';
import type { MemberDecorator } from '../../../src';
import { defaultConverters, targetConstructorToSchema } from '../../../src/json-schema';
import type { JsonSchema } from '../../../src/json-schema';
import { IS_PHONE_NUMBER, IsPhoneNumber } from '../../../src/phone';

class Post {}
class Comment {}

enum PostType {
  Public,
  Private,
}
enum Role {
  Anonymous = 'anonymous',
  User = 'user',
}

// A Date comes from an RFC 3339 date-time, which class-transformer converts; a date string may also be a date only.
const DATE_TIME = { type: 'string', format: 'date-time' };
const DATE = { type: 'string', anyOf: [{ format: 'date' }, { format: 'date-time' }] };

class User {
  // Common validation decorators:
  @IsDefined() isDefined: string;
  @Equals('x') equalsString: string;
  @Equals(123.23) equalsNumber: number;
  @Equals({ someKey: 'x' }) equalsComplex: object;
  @NotEquals('x') notEqualsString: string;
  @NotEquals(123.23) notEqualsNumber: number;
  @NotEquals({ someKey: 'x' }) notEqualsComplex: object;
  @IsEmpty() isEmpty?: string;
  @IsNotEmpty() isNotEmpty: string;
  @IsIn([]) isInEmpty: string;
  @IsIn(['x', 'y']) isInString: string;
  @IsIn([1, 2]) isInNumber: number;
  @IsIn([Post, Comment]) isInClass: Post | Comment;
  @IsNotIn(['x', 'y']) isNotIn: string;

  // Type validation decorators:
  @IsBoolean() isBoolean: boolean;
  @IsDate() isDate: Date;
  @IsString() isString: string;
  @IsNumber() isNumber: number;
  @IsInt() isInt: number;
  @IsBigInt() isBigInt: bigint;
  @IsArray() isArray: unknown[];
  @IsEnum(PostType) isEnum: PostType;
  @IsEnum(Role) isEnumWithValue: Role;

  // Number validation decorators:
  @IsDivisibleBy(4) isDivisibleBy: number;
  @IsDivisibleBy(-3) isDivisibleByNegative: number;
  @IsPositive() isPositive: number;
  @IsNegative() isNegative: number;
  @Max(10) max: number;
  @Min(1) min: number;

  // Date validation decorators:
  @MinDate(new Date('2017')) minDate: Date;
  @MaxDate(new Date('2017')) maxDate: Date;

  // String-type validation decorators:
  @IsBooleanString() isBooleanString: string;
  @IsDateString() isDateString: string;
  @IsNumberString() isNumberString: string;

  // String validation decorators:
  @Contains('seed') contains: string;
  @NotContains('seed') notContains: string;
  @IsAlpha() isAlpha: string;
  @IsAlphanumeric() isAlphanumeric: string;
  @IsAscii() isAscii: string;
  @IsBase64() isBase64: string;
  @IsByteLength(1, 10) isByteLength: string;
  @IsCreditCard() isCreditCard: string;
  @IsCurrency() isCurrency: string;
  @IsEmail() isEmail: string;
  @IsFQDN() isFQDN: string;
  @IsFullWidth() isFullWidth: string;
  @IsHalfWidth() isHalfWidth: string;
  @IsVariableWidth() isVariableWidth: string;
  @IsHexColor() isHexColor: string;
  @IsHexadecimal() isHexadecimal: string;
  @IsIP() isIP: string;
  @IsIP(4) isIPv4: string;
  @IsIP('6') isIPv6: string;
  @IsISBN() isISBN: string;
  @IsISIN() isISIN: string;
  @IsISO8601() isISO8601: string;
  @IsJSON() isJSON: string;
  @IsLowercase() isLowerCase: string;
  @IsMobilePhone('en-GB') isMobilePhone: string;
  @IsMongoId() isMongoId: string;
  @IsMultibyte() isMultibyte: string;
  @IsSurrogatePair() isSurrogatePair: string;
  @IsUrl() isUrl: string;
  @IsUUID() isUUID: string;
  @IsUppercase() isUpperCase: string;
  @Length(1) length: string;
  @Length(1, 10) lengthWithMax: string;
  @MinLength(1) minLength: string;
  @MaxLength(10) maxLength: string;
  @Matches(/\d[a-zA-Z]+/) matches: string;
  @IsMilitaryTime() isMilitaryTime: string;

  // Array validation decorators:
  @ArrayContains(['x', 'y']) arrayContainsString: string[];
  @ArrayContains([true, 1]) arrayContainsVarious: unknown[];
  @ArrayContains(['x', { someKey: 'y' }]) arrayContainsComplex: unknown[];
  @ArrayNotContains(['x', 'y']) arrayNotContains: string[];
  @ArrayNotContains([{ someKey: 'x' }, 3]) arrayNotContainsComplex: unknown[];
  @ArrayNotEmpty() arrayNotEmpty: unknown[];
  @ArrayMinSize(1) arrayMinSize: unknown[];
  @ArrayMaxSize(10) arrayMaxSize: unknown[];
  @ArrayUnique() arrayUnique: unknown[];
}

describe('default converters', () => {
  it('give the JSON Schema 2020-12 of the values each built-in decorator accepts', () => {
    const schema = targetConstructorToSchema(User);
    expect(schema.properties).toEqual({
      isDefined: { not: { type: 'null' } },
      equalsString: { type: 'string', const: 'x' },
      equalsNumber: { type: 'number', const: 123.23 },
      equalsComplex: {},
      notEqualsString: { not: { const: 'x' } },
      notEqualsNumber: { not: { const: 123.23 } },
      notEqualsComplex: {},
      isEmpty: { type: ['string', 'null'], enum: ['', null] },
      isNotEmpty: { minLength: 1, not: { type: 'null' } },
      isInEmpty: {},
      isInString: { type: 'string', enum: ['x', 'y'] },
      isInNumber: { type: 'integer', enum: [1, 2] },
      isInClass: {},
      isNotIn: { not: { enum: ['x', 'y'] } },

      isBoolean: { type: 'boolean' },
      isDate: DATE_TIME,
      isString: { type: 'string' },
      isNumber: { type: 'number' },
      isInt: { type: 'integer' },
      isBigInt: { type: 'string', pattern: '^[+-]?\\d+$' },
      isArray: { type: 'array' },
      isEnum: { type: 'integer', enum: [0, 1] },
      isEnumWithValue: { type: 'string', enum: ['anonymous', 'user'] },

      isDivisibleBy: { type: 'number', multipleOf: 4 },
      isDivisibleByNegative: { type: 'number', multipleOf: 3 },
      isPositive: { type: 'number', exclusiveMinimum: 0 },
      isNegative: { type: 'number', exclusiveMaximum: 0 },
      max: { type: 'number', maximum: 10 },
      min: { type: 'number', minimum: 1 },

      minDate: { ...DATE_TIME, description: `On or after ${new Date('2017').toISOString()}.` },
      maxDate: { ...DATE_TIME, description: `On or before ${new Date('2017').toISOString()}.` },

      isBooleanString: { type: 'string', enum: ['true', 'false', '1', '0'] },
      isDateString: DATE,
      isNumberString: { type: 'string', pattern: '^[+-]?([0-9]*[.])?[0-9]+$' },

      contains: { type: 'string', pattern: 'seed' },
      notContains: { type: 'string', not: { pattern: 'seed' } },
      isAlpha: { type: 'string', pattern: '^[A-Za-z]+$' },
      isAlphanumeric: { type: 'string', pattern: '^[0-9A-Za-z]+$' },
      isAscii: { type: 'string', pattern: '^[\\x00-\\x7F]+$' },
      isBase64: { type: 'string', contentEncoding: 'base64' },
      isByteLength: { type: 'string', minLength: 1, maxLength: 10 },
      isCreditCard: { type: 'string' },
      isCurrency: { type: 'string' },
      isEmail: { type: 'string', format: 'email' },
      isFQDN: { type: 'string', format: 'hostname' },
      isFullWidth: {
        type: 'string',
        pattern: '[^\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]',
      },
      isHalfWidth: {
        type: 'string',
        pattern: '[\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]',
      },
      isVariableWidth: {
        type: 'string',
        allOf: [
          { pattern: '[^\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]' },
          { pattern: '[\\u0020-\\u007E\\uFF61-\\uFF9F\\uFFA0-\\uFFDC\\uFFE8-\\uFFEE0-9a-zA-Z]' },
        ],
      },
      isHexColor: {
        type: 'string',
        pattern: '^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$',
      },
      isHexadecimal: { type: 'string', pattern: '^(0[xXhH])?[0-9a-fA-F]+$' },
      isIP: { type: 'string', anyOf: [{ format: 'ipv4' }, { format: 'ipv6' }] },
      isIPv4: { type: 'string', format: 'ipv4' },
      isIPv6: { type: 'string', format: 'ipv6' },
      isISBN: { type: 'string' },
      isISIN: { type: 'string', pattern: '^[A-Z]{2}[0-9A-Z]{9}[0-9]$' },
      isISO8601: DATE,
      isJSON: { type: 'string', contentMediaType: 'application/json' },
      isLowerCase: { type: 'string' },
      isMobilePhone: { type: 'string' },
      isMongoId: { type: 'string', minLength: 24, maxLength: 24, pattern: '^(0[xXhH])?[0-9a-fA-F]+$' },
      isMultibyte: { type: 'string', pattern: '[^\\x00-\\x7F]' },
      isSurrogatePair: { type: 'string', pattern: '(?:[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[^\\u0000-\\uFFFF])' },
      isUrl: { type: 'string', format: 'uri' },
      isUUID: { type: 'string', format: 'uuid' },
      isUpperCase: { type: 'string' },
      length: { type: 'string', minLength: 1 },
      lengthWithMax: { type: 'string', minLength: 1, maxLength: 10 },
      minLength: { type: 'string', minLength: 1 },
      maxLength: { type: 'string', maxLength: 10 },
      matches: { type: 'string', pattern: '\\d[a-zA-Z]+' },
      isMilitaryTime: { type: 'string', pattern: '^([01]\\d|2[0-3]):?([0-5]\\d)$' },

      arrayContainsString: { type: 'array', allOf: [{ contains: { const: 'x' } }, { contains: { const: 'y' } }] },
      arrayContainsVarious: { type: 'array', allOf: [{ contains: { const: true } }, { contains: { const: 1 } }] },
      arrayContainsComplex: { type: 'array', contains: { const: 'x' } },
      arrayNotContains: { type: 'array', items: { not: { enum: ['x', 'y'] } } },
      arrayNotContainsComplex: { type: 'array', items: { not: { enum: [3] } } },
      arrayNotEmpty: { type: 'array', minItems: 1 },
      arrayMinSize: { type: 'array', minItems: 1 },
      arrayMaxSize: { type: 'array', maxItems: 10 },
      arrayUnique: { type: 'array', uniqueItems: true },
    });
    // A property is required when its rules reject a missing value: IsEmpty, NotEquals and IsNotIn accept it.
    const optional = ['isEmpty', 'notEqualsString', 'notEqualsNumber', 'notEqualsComplex', 'isNotIn'];
    expect(schema.required).toEqual(Object.keys(schema.properties ?? {}).filter(name => !optional.includes(name)));
  });

  it('give every other built-in decorator at least the type it accepts', () => {
    class Target {
      @IsString() name: string;
    }
    class Others {
      @Allow() allow: unknown;
      @IsOptional() isOptional: unknown;
      @IsNullable() isNullable: unknown;
      @IsUndefinable() isUndefinable: unknown;
      @ValidateIf(() => true) validateIf: unknown;
      @ValidatePromise() validatePromise: unknown;
      @IsLatitude() isLatitude: number | string;
      @IsLongitude() isLongitude: number | string;
      @IsLatLong() isLatLong: string;
      @IsObject() isObject: object;
      @IsNotEmptyObject() isNotEmptyObject: object;
      @IsInstance(Target) isInstance: Target;
      @IsRFC3339() isRFC3339: string;
      @IsBase32() isBase32: string;
      @IsBase58() isBase58: string;
      @IsBase64({ urlSafe: true }) isBase64Url: string;
      @IsBIC() isBIC: string;
      @IsBtcAddress() isBtcAddress: string;
      @IsDataURI() isDataURI: string;
      @IsDecimal() isDecimal: string;
      @IsDecimal({ decimal_digits: '2' }) isDecimalWithOptions: string;
      @IsEAN() isEAN: string;
      @IsEthereumAddress() isEthereumAddress: string;
      @IsFirebasePushId() isFirebasePushId: string;
      @IsHash('sha256') isHash: string;
      @IsHSL() isHSL: string;
      @IsIBAN() isIBAN: string;
      @IsIdentityCard('IT') isIdentityCard: string;
      @IsISO31661Alpha2() isISO31661Alpha2: string;
      @IsISO31661Alpha3() isISO31661Alpha3: string;
      @IsISO31661Numeric() isISO31661Numeric: string;
      @IsISO4217CurrencyCode() isISO4217CurrencyCode: string;
      @IsISO6391() isISO6391: string;
      @IsISRC() isISRC: string;
      @IsISSN() isISSN: string;
      @IsISSN({ require_hyphen: true, case_sensitive: true }) isISSNStrict: string;
      @IsJWT() isJWT: string;
      @IsLocale() isLocale: string;
      @IsMACAddress() isMACAddress: string;
      @IsMagnetURI() isMagnetURI: string;
      @IsMimeType() isMimeType: string;
      @IsOctal() isOctal: string;
      @IsPassportNumber('IT') isPassportNumber: string;
      @IsPhoneNumber() isPhoneNumber: string;
      @IsPort() isPort: string;
      @IsPostalCode('IT') isPostalCode: string;
      @IsRgbColor() isRgbColor: string;
      @IsSemVer() isSemVer: string;
      @IsStrongPassword() isStrongPassword: string;
      @IsStrongPassword({ minLength: 12 }) isLongPassword: string;
      @IsTaxId('it-IT') isTaxId: string;
      @IsTimeZone() isTimeZone: string;
      @IsAlpha('de-DE') isAlphaGerman: string;
      @IsAlpha('en-US', { ignore: ' ' }) isAlphaIgnoring: string;
      @IsAlphanumeric(undefined, { ignore: ' ' }) isAlphanumericIgnoring: string;
      @IsBase32({ crockford: true }) isBase32Crockford: string;
      @IsHexColor({ require_hashtag: true }) isHexColorWithHashtag: string;
      @IsMobilePhone(['it-IT', 'fr-FR']) isMobilePhoneOfList: string;
      @IsPhoneNumber(['US', 'PR']) isPhoneNumberOfList: string;
      @IsRgbColor({ allowSpaces: true }) isRgbColorWithSpaces: string;
      @IsAbaRouting() isAbaRouting: string;
      @IsIMEI() isIMEI: string;
      @IsIMEI({ allow_hyphens: true }) isIMEIWithHyphens: string;
      @IsIPRange() isIPRange: string;
      @IsISO15924() isISO15924: string;
      @IsLuhnNumber() isLuhnNumber: string;
      @IsMailtoURI() isMailtoURI: string;
      @IsSlug() isSlug: string;
      @IsTime() isTime: string;
      @IsTime({ mode: 'withSeconds' }) isTimeWithSeconds: string;
      @IsTime({ mode: 'withOptionalSeconds' }) isTimeWithOptionalSeconds: string;
      @IsTime({ hourFormat: 'hour12' }) isTimeOf12Hours: string;
      @IsTime({ hourFormat: 'hour12', mode: 'withSeconds' }) isTimeOf12HoursWithSeconds: string;
      @IsULID() isULID: string;
      @IsVAT('IT') isVAT: string;
      @NotMatches(/^admin/) notMatches: string;
      @IsNumberString({ no_symbols: true }) isNumberStringNoSymbols: string;
      @IsNumberString({ locale: 'de-DE' }) isNumberStringGerman: string;
      @Matches('^a+$') matchesString: string;
    }

    const { properties } = targetConstructorToSchema(Others, { refPointerPrefix: '#/components/schemas/' });
    expect(properties).toEqual({
      allow: {},
      isOptional: {},
      isNullable: {},
      isUndefinable: {},
      validateIf: {},
      validatePromise: {},
      isLatitude: { type: ['number', 'string'], minimum: -90, maximum: 90 },
      isLongitude: { type: ['number', 'string'], minimum: -180, maximum: 180 },
      isLatLong: { type: 'string' },
      isObject: { type: 'object' },
      isNotEmptyObject: { type: 'object', minProperties: 1 },
      isInstance: { $ref: '#/components/schemas/Target' },
      isRFC3339: { type: 'string', format: 'date-time' },
      isBase32: { type: 'string', contentEncoding: 'base32' },
      isBase58: { type: 'string', pattern: '^[A-HJ-NP-Za-km-z1-9]*$' },
      isBase64Url: { type: 'string', contentEncoding: 'base64url' },
      isBIC: { type: 'string', pattern: '^[A-Za-z]{6}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$' },
      isBtcAddress: { type: 'string' },
      isDataURI: { type: 'string' },
      isDecimal: { type: 'string', pattern: '^[-+]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)$' },
      isDecimalWithOptions: { type: 'string' },
      isEAN: { type: 'string', pattern: '^(\\d{8}|\\d{13}|\\d{14})$' },
      isEthereumAddress: { type: 'string', pattern: '^0[xX][0-9a-fA-F]{40}$' },
      isFirebasePushId: { type: 'string', pattern: '^[a-zA-Z0-9_-]{20}$' },
      isHash: { type: 'string', pattern: '^[a-fA-F0-9]{64}$' },
      isHSL: { type: 'string' },
      isIBAN: { type: 'string' },
      isIdentityCard: { type: 'string' },
      isISO31661Alpha2: { type: 'string', pattern: '^[A-Za-z]{2}$' },
      isISO31661Alpha3: { type: 'string', pattern: '^[A-Za-z]{3}$' },
      isISO31661Numeric: { type: 'string', pattern: '^[0-9]{3}$' },
      isISO4217CurrencyCode: { type: 'string', pattern: '^[A-Za-z]{3}$' },
      isISO6391: { type: 'string', pattern: '^[a-z]{2}$' },
      isISRC: { type: 'string', pattern: '^[A-Z]{2}[0-9A-Z]{3}\\d{2}\\d{5}$' },
      isISSN: { type: 'string', pattern: '^\\d{4}-?\\d{3}[\\dXx]$' },
      isISSNStrict: { type: 'string', pattern: '^\\d{4}-\\d{3}[\\dX]$' },
      isJWT: { type: 'string' },
      isLocale: { type: 'string' },
      isMACAddress: { type: 'string' },
      isMagnetURI: { type: 'string', pattern: '^magnet:\\?' },
      isMimeType: { type: 'string' },
      isOctal: { type: 'string', pattern: '^(0[oO])?[0-7]+$' },
      isPassportNumber: { type: 'string' },
      isPhoneNumber: { type: 'string' },
      isPort: {
        type: 'string',
        pattern:
          '^(?:[-+]?0|\\+?(?:[1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))$',
      },
      isPostalCode: { type: 'string' },
      isRgbColor: { type: 'string' },
      isSemVer: {
        type: 'string',
        pattern:
          '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)' +
          '(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?' +
          '(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$',
      },
      isStrongPassword: { type: 'string', minLength: 8 },
      isLongPassword: { type: 'string', minLength: 12 },
      isTaxId: { type: 'string' },
      isTimeZone: { type: 'string' },
      isAlphaGerman: { type: 'string' },
      isAlphaIgnoring: { type: 'string' },
      isAlphanumericIgnoring: { type: 'string' },
      isBase32Crockford: { type: 'string', pattern: '^[A-HJKMNP-TV-Z0-9]+$' },
      isHexColorWithHashtag: {
        type: 'string',
        pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$',
      },
      isMobilePhoneOfList: { type: 'string' },
      isPhoneNumberOfList: { type: 'string' },
      isRgbColorWithSpaces: { type: 'string' },
      isAbaRouting: { type: 'string', pattern: '^\\d{9}$' },
      isIMEI: { type: 'string', pattern: '^\\d{15}$' },
      isIMEIWithHyphens: { type: 'string', pattern: '^\\d{2}-\\d{6}-\\d{6}-\\d$' },
      isIPRange: { type: 'string' },
      isISO15924: { type: 'string', pattern: '^[A-Z][a-z]{3}$' },
      isLuhnNumber: { type: 'string' },
      isMailtoURI: { type: 'string', pattern: '^mailto:' },
      isSlug: { type: 'string', pattern: '^[a-z0-9](?!.*[-_]{2,})(?:[a-z0-9_-]*[a-z0-9])?$' },
      isTime: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):([0-5][0-9])$' },
      isTimeWithSeconds: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):([0-5][0-9]):([0-5][0-9])$' },
      isTimeWithOptionalSeconds: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):([0-5][0-9])(?::([0-5][0-9]))?$' },
      isTimeOf12Hours: { type: 'string', pattern: '^(0?[1-9]|1[0-2]):([0-5][0-9]) (A|P)M$' },
      isTimeOf12HoursWithSeconds: {
        type: 'string',
        pattern: '^(0?[1-9]|1[0-2]):([0-5][0-9]):([0-5][0-9]) (A|P)M$',
      },
      isULID: { type: 'string', pattern: '^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$' },
      isVAT: { type: 'string' },
      notMatches: { type: 'string', not: { pattern: '^admin' } },
      isNumberStringNoSymbols: { type: 'string', pattern: '^[0-9]+$' },
      isNumberStringGerman: { type: 'string' },
      matchesString: { type: 'string', pattern: '^a+$' },
    });
  });

  it('have a converter for every decorator of the package and for every validation type', () => {
    const names = Object.entries(api)
      // VALIDATE_OBJECT is the key of the failures of object rules, which never reach the generator.
      .filter(([key, value]) => /^[A-Z][A-Z0-9_]*$/.test(key) && typeof value === 'string' && key !== 'VALIDATE_OBJECT')
      .map(([, value]) => value as string);
    expect(names.length).toBeGreaterThan(100);
    expect([...names, IS_PHONE_NUMBER].filter(name => !(name in defaultConverters))).toEqual([]);
    expect(Object.values(ValidationTypes).filter(type => !(type in defaultConverters))).toEqual([]);
  });

  it('are read-only, and give a new schema at each call', () => {
    expect(Object.isFrozen(defaultConverters)).toBe(true);
    class Frozen {
      @IsString() a: string;
      @IsString() b: string;
    }
    const { properties } = targetConstructorToSchema(Frozen);
    expect(properties?.a).not.toBe(properties?.b);
  });
});

/**
 * Whether a string satisfies the string keywords of a schema, as a JSON Schema validator checks them: patterns in
 * Unicode mode and lengths in characters.
 */
function acceptsString(schema: JsonSchema, value: string): boolean {
  const length = [...value].length;
  if (schema.pattern !== undefined && !new RegExp(schema.pattern, 'u').test(value)) return false;
  if (schema.minLength !== undefined && length < schema.minLength) return false;
  if (schema.maxLength !== undefined && length > schema.maxLength) return false;
  if (schema.enum !== undefined && !schema.enum.includes(value)) return false;
  if (typeof schema.not === 'object' && acceptsString(schema.not, value)) return false;
  return (schema.allOf ?? []).every(part => typeof part === 'boolean' || acceptsString(part, value));
}

interface Agreement {
  decorator: MemberDecorator;
  check: (value: string) => boolean;
  /** Values the validator accepts, which the schema must accept too. */
  valid: string[];
  /** Values the validator rejects, which the schema rejects as well. */
  invalid: string[];
}

const agreements: Record<string, Agreement> = {
  isAbaRouting: {
    decorator: IsAbaRouting(),
    check: isAbaRouting,
    valid: ['322070381'],
    invalid: ['32207038', '3220703811', '32207038a'],
  },
  isAlpha: { decorator: IsAlpha(), check: v => isAlpha(v), valid: ['abc', 'ABC'], invalid: ['ab1', 'äb', ''] },
  isAlphanumeric: {
    decorator: IsAlphanumeric(),
    check: v => isAlphanumeric(v),
    valid: ['abc1', 'A9'],
    invalid: ['a_b', ''],
  },
  isAscii: { decorator: IsAscii(), check: isAscii, valid: ['abc', '~ \t'], invalid: ['ü', ''] },
  'isBase32 with crockford': {
    decorator: IsBase32({ crockford: true }),
    check: v => isBase32(v, { crockford: true }),
    valid: ['91JPRV3F41BPYWKCCGGG', '0'],
    invalid: ['91JPRV3F41BPYWKCCGGI', 'U', 'abc', 'ZG======', ''],
  },
  isBase58: { decorator: IsBase58(), check: isBase58, valid: ['', '3mJr7AoUXx2Wqd'], invalid: ['0OIl'] },
  isBIC: {
    decorator: IsBIC(),
    check: isBIC,
    valid: ['DEUTDEFF', 'DEUTDEFF500', 'deutdeff'],
    invalid: ['DEUT1EFF', 'DEUTDEF'],
  },
  isBooleanString: {
    decorator: IsBooleanString(),
    check: isBooleanString,
    valid: ['true', 'false', '1', '0'],
    invalid: ['TRUE', 'yes'],
  },
  contains: { decorator: Contains('a+b'), check: v => contains(v, 'a+b'), valid: ['xa+by'], invalid: ['aab'] },
  isDecimal: {
    decorator: IsDecimal(),
    check: v => isDecimal(v),
    valid: ['1', '-1.5', '.5', '+.5', '0.25'],
    invalid: ['1.', '-', '+', '', '1e5', ' '],
  },
  isEAN: {
    decorator: IsEAN(),
    check: isEAN,
    valid: ['4006381333931', '96385074', '73513537'],
    invalid: ['400638133393', 'abcdefgh'],
  },
  isEthereumAddress: {
    decorator: IsEthereumAddress(),
    check: isEthereumAddress,
    valid: [`0x${'a'.repeat(40)}`, `0X${'A'.repeat(40)}`],
    invalid: ['a'.repeat(40), `0x${'g'.repeat(40)}`],
  },
  isFirebasePushId: {
    decorator: IsFirebasePushId(),
    check: isFirebasePushId,
    valid: [`-${'a'.repeat(19)}`, 'a'.repeat(20), `${'_'.repeat(10)}${'Z'.repeat(10)}`],
    invalid: ['a'.repeat(19), `${'a'.repeat(19)}!`],
  },
  isFullWidth: { decorator: IsFullWidth(), check: isFullWidth, valid: ['ｆｕｌｌ', 'ａbc', 'あ'], invalid: ['abc'] },
  isHalfWidth: { decorator: IsHalfWidth(), check: isHalfWidth, valid: ['abc', 'ｱ', 'あa'], invalid: ['あ'] },
  isHash: {
    decorator: IsHash('md5'),
    check: v => isHash(v, 'md5'),
    valid: ['a'.repeat(32), 'A'.repeat(32)],
    invalid: ['a'.repeat(31), 'g'.repeat(32)],
  },
  isHexColor: {
    decorator: IsHexColor(),
    check: isHexColor,
    valid: ['#fff', '#ffff', '#ffffff', '#ffffffff', 'FFF', 'abcdefab'],
    invalid: ['#ggg', '#ff', '#fffff'],
  },
  'isHexColor with require_hashtag': {
    decorator: IsHexColor({ require_hashtag: true }),
    check: v => isHexColor(v, { require_hashtag: true }),
    valid: ['#fff', '#ffff', '#ffffff', '#ffffffff'],
    invalid: ['fff', '#ff', 'abcdefab'],
  },
  isHexadecimal: {
    decorator: IsHexadecimal(),
    check: isHexadecimal,
    valid: ['0x1F', '0h1f', 'deadBEEF', '0X1F'],
    invalid: ['xyz', '0x', ''],
  },
  isIMEI: {
    decorator: IsIMEI(),
    check: v => isIMEI(v),
    valid: ['490154203237518'],
    invalid: ['49015420323751', '49-015420-323751-8'],
  },
  'isIMEI with allow_hyphens': {
    decorator: IsIMEI({ allow_hyphens: true }),
    check: v => isIMEI(v, { allow_hyphens: true }),
    valid: ['49-015420-323751-8'],
    invalid: ['490154203237518', '49-0154203-23751-8'],
  },
  isISIN: {
    decorator: IsISIN(),
    check: isISIN,
    valid: ['US0378331005', 'AU0000XVGZA3'],
    invalid: ['us0378331005', 'US037833100'],
  },
  isISO15924: { decorator: IsISO15924(), check: isISO15924, valid: ['Latn'], invalid: ['latn', 'LATN', 'Lat'] },
  isISO31661Alpha2: {
    decorator: IsISO31661Alpha2(),
    check: isISO31661Alpha2,
    valid: ['US', 'us', 'It'],
    invalid: ['USA', 'U1'],
  },
  isISO31661Alpha3: {
    decorator: IsISO31661Alpha3(),
    check: isISO31661Alpha3,
    valid: ['USA', 'usa'],
    invalid: ['US', 'US1'],
  },
  isISO31661Numeric: {
    decorator: IsISO31661Numeric(),
    check: isISO31661Numeric,
    valid: ['840', '380'],
    invalid: ['84', '8400'],
  },
  isISO4217CurrencyCode: {
    decorator: IsISO4217CurrencyCode(),
    check: isISO4217CurrencyCode,
    valid: ['EUR', 'eur'],
    invalid: ['EU', 'EURO'],
  },
  isISO6391: { decorator: IsISO6391(), check: isISO6391, valid: ['en', 'it'], invalid: ['EN', 'eng'] },
  isISRC: {
    decorator: IsISRC(),
    check: isISRC,
    valid: ['USAT29900609', 'GBAYE6800011'],
    invalid: ['usat29900609', 'USAT2990060'],
  },
  isISSN: {
    decorator: IsISSN(),
    check: v => isISSN(v),
    valid: ['0378-5955', '03785955', '2434-561X', '2434-561x'],
    invalid: ['0378-595', '0378_5955'],
  },
  isMagnetURI: {
    decorator: IsMagnetURI(),
    check: isMagnetURI,
    valid: [`magnet:?xt=urn:btih:${'a'.repeat(40)}`],
    invalid: [`MAGNET:?xt=urn:btih:${'a'.repeat(40)}`, 'http://example.com'],
  },
  isMailtoURI: {
    decorator: IsMailtoURI(),
    check: v => isMailtoURI(v),
    valid: ['mailto:ada@example.com?subject=Hello', 'mailto:'],
    invalid: ['ada@example.com', 'MAILTO:ada@example.com'],
  },
  isMilitaryTime: {
    decorator: IsMilitaryTime(),
    check: isMilitaryTime,
    valid: ['13:00', '1300', '00:59'],
    invalid: ['24:00', '9:00'],
  },
  isMongoId: {
    decorator: IsMongoId(),
    check: isMongoId,
    valid: ['507f1f77bcf86cd799439011', `0x${'a'.repeat(22)}`],
    invalid: ['507f1f77bcf86cd79943901', 'z'.repeat(24)],
  },
  isMultibyte: { decorator: IsMultibyte(), check: isMultibyte, valid: ['ü', 'aあ'], invalid: ['abc'] },
  isNumberString: {
    decorator: IsNumberString(),
    check: v => isNumberString(v),
    valid: ['1', '-1', '+1.5', '.5'],
    invalid: ['1.', '1e5', 'abc'],
  },
  isOctal: { decorator: IsOctal(), check: isOctal, valid: ['0o17', '0O17', '17'], invalid: ['8', '0o'] },
  isPort: {
    decorator: IsPort(),
    check: isPort,
    valid: ['0', '80', '65535', '-0', '+80'],
    invalid: ['080', 'a', '1.5', '-1', '65536'],
  },
  isSemVer: {
    decorator: IsSemVer(),
    check: isSemVer,
    valid: ['1.0.0', '1.0.0-alpha.1', '1.0.0+build.1', '1.0.0-RC.1', '2.0.0-X-Y.Z+META'],
    invalid: ['01.0.0', '1.0'],
  },
  isSlug: {
    decorator: IsSlug(),
    check: isSlug,
    valid: ['my-first-post', 'post_2', 'a', '0'],
    invalid: ['My-post', '-post', 'post-', 'my--post', 'my-_post', 'my post', ''],
  },
  isSurrogatePair: { decorator: IsSurrogatePair(), check: isSurrogatePair, valid: ['😀', 'a😀b'], invalid: ['abc'] },
  isTime: {
    decorator: IsTime(),
    check: v => isTime(v),
    valid: ['09:05', '9:05', '23:59'],
    invalid: ['24:00', '9:5', '21:05:30', '9:05 AM'],
  },
  'isTime of 12 hours with optional seconds': {
    decorator: IsTime({ hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
    check: v => isTime(v, { hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
    valid: ['9:05 AM', '12:05:30 PM'],
    invalid: ['9:05', '13:05 PM', '0:05 AM', '9:05:60 AM', '9:05am'],
  },
  isULID: {
    decorator: IsULID(),
    check: isULID,
    valid: ['01ARZ3NDEKTSV4RRFFQ69G5FAV', '01arz3ndektsv4rrffq69g5fav'],
    invalid: ['81ARZ3NDEKTSV4RRFFQ69G5FAV', '01ARZ3NDEKTSV4RRFFQ69G5FA', '01ARZ3NDEKTSV4RRFFQ69G5FAI'],
  },
  notMatches: {
    decorator: NotMatches(/^admin/g),
    check: v => notMatches(v, /^admin/g),
    valid: ['ada', 'the admin', ''],
    invalid: ['admin', 'administrator'],
  },
};

describe('the patterns of the default converters', () => {
  it.each(Object.entries(agreements))('accept what %s accepts', (_name, { decorator, check, valid, invalid }) => {
    class Sample {
      @decorator value: string;
    }
    const schema = targetConstructorToSchema(Sample).properties?.value as JsonSchema;
    for (const value of valid) {
      expect([value, check(value)]).toEqual([value, true]);
      expect([value, acceptsString(schema, value)]).toEqual([value, true]);
    }
    for (const value of invalid) {
      expect([value, check(value)]).toEqual([value, false]);
      expect([value, acceptsString(schema, value)]).toEqual([value, false]);
    }
  });

  it('match a surrogate pair also outside the Unicode mode', () => {
    class Sample {
      @IsSurrogatePair() value: string;
    }
    const { pattern } = targetConstructorToSchema(Sample).properties?.value as { pattern: string };
    expect(new RegExp(pattern).test('😀')).toBe(true);
    expect(new RegExp(pattern).test('abc')).toBe(false);
  });
});
