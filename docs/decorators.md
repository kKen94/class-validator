# Decorators

Every decorator of the package and what it accepts, the same checks as functions, and phone numbers. How they combine is
in [validation](validation.md) and [conditions](conditions.md).

Every decorator that checks a value takes [validation options](validation.md#options) as its last argument. A locale or
a country that validator.js does not know throws a `TypeError` when the class is defined. The functions of the same
checks are listed in [Validation functions](#validation-functions).

## Common

| Decorator                              | Checks that the value                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `@IsDefined()`                         | is not `undefined` or `null`, whatever the skip options say; see below.                                                                     |
| `@IsOptional()`                        | may be `undefined` or `null`, which skips the other rules of the property.                                                                  |
| `@IsNullable()`                        | may be `null`, which skips the other rules of the property; `undefined` is still checked.                                                   |
| `@IsUndefinable()`                     | may be `undefined`, which skips the other rules of the property; `null` is still checked.                                                   |
| `@Equals(comparison)`                  | is `===` to `comparison`.                                                                                                                   |
| `@NotEquals(comparison)`               | is `!==` to `comparison`.                                                                                                                   |
| `@EqualsProperty(property: string)`    | is `===` to the value of another property of the object, such as a password confirmation.                                                   |
| `@IsEmpty()`                           | is `''`, `null` or `undefined`.                                                                                                             |
| `@IsNotEmpty()`                        | is not `''`, `null` or `undefined`.                                                                                                         |
| `@IsIn(values: readonly unknown[])`    | is one of `values`.                                                                                                                         |
| `@IsNotIn(values: readonly unknown[])` | is none of `values`.                                                                                                                        |
| `@AnyOf(alternatives: RuleList[])`     | passes one of `alternatives`, each a decorator or a list of decorators; see [One of several rules](nested-objects.md#one-of-several-rules). |

`@IsOptional()` and the other conditions win over `@IsDefined()`: next to `@IsUndefinable()`, only `null` fails.

## Type

| Decorator                                   | Checks that the value                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `@IsBoolean()`                              | is a `boolean`; a `Boolean` object is not.                                                                                                 |
| `@IsDate()`                                 | is a `Date` that holds a time, not an invalid date and not a text: see [dates of a body](recipes.md#how-do-i-validate-a-date-from-a-body). |
| `@IsString()`                               | is a `string`; a `String` object is not.                                                                                                   |
| `@IsNumber(options?: IsNumberOptions)`      | is a `number`, and not `NaN` or infinite; see the options below.                                                                           |
| `@IsInt()`                                  | is an integer `number`.                                                                                                                    |
| `@IsBigInt()`                               | is a `bigint`, such as `10n`.                                                                                                              |
| `@IsArray()`                                | is an array.                                                                                                                               |
| `@IsEnum(entity: object \| (() => object))` | is one of the values of the enum or object; not one of the names of a numeric enum.                                                        |
| `@IsObject()`                               | is an object, and not `null`, an array or a function.                                                                                      |

- `@IsNumber()` takes `NaN` with `allowNaN`, infinities with `allowInfinity`, and at most `maxDecimalPlaces` decimals.
- `@IsEnum()` throws a `TypeError` for an array: use `@IsIn()`.
- JSON has no `bigint`: `@Type(() => BigInt)` of class-transformer makes one from a string of digits.

## Number

| Decorator                               | Checks that the value                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@IsDivisibleBy(num: number \| bigint)` | is a number or a `bigint` divisible by `num`, which must be an integer other than zero.         |
| `@IsPositive()`                         | is a number or a `bigint` greater than zero.                                                    |
| `@IsNegative()`                         | is a number or a `bigint` less than zero.                                                       |
| `@Min(minValue: number \| bigint)`      | is a number or a `bigint` greater than or equal to `minValue`; the two compare by their values. |
| `@Max(maxValue: number \| bigint)`      | is a number or a `bigint` less than or equal to `maxValue`; the two compare by their values.    |

## Date

| Decorator                              | Checks that the value                                                     |
| -------------------------------------- | ------------------------------------------------------------------------- |
| `@MinDate(date: Date \| (() => Date))` | is a `Date` on or after `date`. A function is called at each validation.  |
| `@MaxDate(date: Date \| (() => Date))` | is a `Date` on or before `date`. A function is called at each validation. |

## Numbers, dates and booleans as strings

| Decorator                   | Checks that the value                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `@IsBooleanString()`        | is `'true'`, `'false'`, `'1'` or `'0'`.                                                                       |
| `@IsDateString(options?)`   | is an ISO 8601 date, as with `@IsISO8601()`, also without a time or an offset, which `@IsRFC3339()` requires. |
| `@IsNumberString(options?)` | is a number written as a string.                                                                              |

## Strings

| Decorator                                          | Checks that the value                                                                                                 |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `@Contains(seed: string)`                          | contains `seed`.                                                                                                      |
| `@NotContains(seed: string)`                       | does not contain `seed`.                                                                                              |
| `@IsAlpha(locale?, options?)`                      | has only letters, of the locale or of `en-US`, and what the `ignore` option lets pass.                                |
| `@IsAlphanumeric(locale?, options?)`               | has only letters and digits, of the locale or of `en-US`, and what the `ignore` option lets pass.                     |
| `@IsDecimal(options?)`                             | is a decimal number. The options default to `force_decimal: false`, `decimal_digits: '1,'` and `locale: 'en-US'`.     |
| `@IsAscii()`                                       | has only ASCII characters.                                                                                            |
| `@IsBase32(options?)`                              | is base32 encoded, as RFC 4648 writes it, or, with `crockford: true`, in Crockford's alphabet.                        |
| `@IsBase58()`                                      | is base58 encoded.                                                                                                    |
| `@IsBase64(options?)`                              | is base64 encoded.                                                                                                    |
| `@IsIBAN(options?)`                                | is an IBAN (International Bank Account Number).                                                                       |
| `@IsBIC()`                                         | is a BIC (Bank Identification Code) or SWIFT code.                                                                    |
| `@IsAbaRouting()`                                  | is an ABA routing number, which identifies a bank of the United States.                                               |
| `@IsByteLength(min: number, max?: number)`         | has a length in bytes between `min` and `max`.                                                                        |
| `@IsCreditCard(options?)`                          | is a credit card number, of the `provider` when the options name one, such as `'visa'`.                               |
| `@IsLuhnNumber()`                                  | is a number with a valid check digit by the Luhn algorithm. Spaces and hyphens are ignored, and `0` passes.           |
| `@IsCurrency(options?)`                            | is an amount of money.                                                                                                |
| `@IsISO4217CurrencyCode()`                         | is an ISO 4217 currency code.                                                                                         |
| `@IsEthereumAddress()`                             | is an Ethereum address, without checking its checksum.                                                                |
| `@IsBtcAddress()`                                  | is a Bitcoin address.                                                                                                 |
| `@IsDataURI()`                                     | is a data URI.                                                                                                        |
| `@IsEmail(options?)`                               | is an email address.                                                                                                  |
| `@IsFQDN(options?)`                                | is a fully qualified domain name, such as `example.com`.                                                              |
| `@IsFullWidth()`                                   | contains full-width characters.                                                                                       |
| `@IsHalfWidth()`                                   | contains half-width characters.                                                                                       |
| `@IsVariableWidth()`                               | contains both full-width and half-width characters.                                                                   |
| `@IsHexColor(options?)`                            | is a hexadecimal color, with or without the `#`, which `require_hashtag: true` requires.                              |
| `@IsHSL()`                                         | is an HSL color, as in [CSS Colors Level 4](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value).            |
| `@IsRgbColor(options?)`                            | is an `rgb()` or `rgba()` color, also of percentages.                                                                 |
| `@IsIdentityCard(locale?)`                         | is an identity card number of the locale, or of any supported locale.                                                 |
| `@IsPassportNumber(countryCode: string)`           | is a passport number of the country.                                                                                  |
| `@IsPostalCode(locale?)`                           | is a postal code of the locale, or of any supported locale.                                                           |
| `@IsHexadecimal()`                                 | is a hexadecimal number.                                                                                              |
| `@IsOctal()`                                       | is an octal number.                                                                                                   |
| `@IsMACAddress(options?)`                          | is a MAC address.                                                                                                     |
| `@IsIP(version?: 4 \| 6 \| '4' \| '6')`            | is an IP address, of the version or of either.                                                                        |
| `@IsIPRange(version?: 4 \| 6 \| '4' \| '6')`       | is an IP range in CIDR notation, such as `10.0.0.0/8`, of the version or of either.                                   |
| `@IsPort()`                                        | is a port number.                                                                                                     |
| `@IsIMEI(options?)`                                | is an IMEI: 15 digits, such as `490154203237518`, or, with `allow_hyphens: true`, only the form `49-015420-323751-8`. |
| `@IsISBN(version?: 10 \| 13 \| '10' \| '13')`      | is an ISBN, of the version or of either.                                                                              |
| `@IsEAN()`                                         | is an EAN (European Article Number).                                                                                  |
| `@IsISIN()`                                        | is an ISIN (security identifier).                                                                                     |
| `@IsISO8601(options?)`                             | is an ISO 8601 date, also without a time or an offset, which `@IsRFC3339()` requires.                                 |
| `@IsJSON(options?)`                                | is the JSON of an object or an array.                                                                                 |
| `@IsJWT()`                                         | is a JSON Web Token.                                                                                                  |
| `@IsLowercase()`                                   | is lowercase.                                                                                                         |
| `@IsUppercase()`                                   | is uppercase.                                                                                                         |
| `@IsSlug()`                                        | is a slug, such as `my-first-post`: lowercase ASCII letters and digits, with single `-` or `_` between them.          |
| `@IsLatLong()`                                     | is a `'latitude,longitude'` pair.                                                                                     |
| `@IsLatitude()`                                    | is a latitude: a finite number from -90 to 90, or a string of one in decimal degrees, such as `'-45.5'`.              |
| `@IsLongitude()`                                   | is a longitude: a finite number from -180 to 180, or a string of one in decimal degrees, such as `'120.25'`.          |
| `@IsMobilePhone(locale?, options?)`                | is a mobile phone number of the locale, of one of a list, or of any.                                                  |
| `@IsISO31661Alpha2()`                              | is an ISO 3166-1 alpha-2 country code.                                                                                |
| `@IsISO31661Alpha3()`                              | is an ISO 3166-1 alpha-3 country code.                                                                                |
| `@IsISO31661Numeric()`                             | is an ISO 3166-1 numeric country code.                                                                                |
| `@IsISO6391()`                                     | is an ISO 639-1 language code.                                                                                        |
| `@IsISO15924()`                                    | is an ISO 15924 script code, such as `Latn`, with a capital first letter only.                                        |
| `@IsLocale()`                                      | is a locale, such as `en-US`.                                                                                         |
| `@IsMongoId()`                                     | is a MongoDB ObjectId in hexadecimal.                                                                                 |
| `@IsMultibyte()`                                   | contains multibyte characters.                                                                                        |
| `@IsSurrogatePair()`                               | contains surrogate pairs.                                                                                             |
| `@IsTaxId(locale?: string)`                        | is a tax ID of the locale, or of `en-US`.                                                                             |
| `@IsVAT(countryCode: VATCountryCode)`              | is a VAT number of the country, with or without the prefix of the country, which `FR` and `GB` require.               |
| `@IsUrl(options?)`                                 | is a URL.                                                                                                             |
| `@IsMagnetURI()`                                   | is a [magnet URI](https://en.wikipedia.org/wiki/Magnet_URI_scheme).                                                   |
| `@IsMailtoURI(options?)`                           | is a mailto URI, such as `mailto:ada@example.com?subject=Hello`.                                                      |
| `@IsUUID(version?)`                                | is a UUID, of the version or one of the versions: 1 to 8, `'nil'`, `'max'`, `'loose'` or `'all'`.                     |
| `@IsULID()`                                        | is a [ULID](https://github.com/ulid/spec), in any case.                                                               |
| `@IsFirebasePushId()`                              | is a Firebase push ID.                                                                                                |
| `@Length(min: number, max?: number)`               | has a length between `min` and `max`. The message names the bound that the value breaks.                              |
| `@MinLength(min: number)`                          | has a length of at least `min`.                                                                                       |
| `@MaxLength(max: number)`                          | has a length of at most `max`.                                                                                        |
| `@Matches(pattern: RegExp)`                        | matches the regular expression.                                                                                       |
| `@Matches(pattern: string, modifiers?: string)`    | matches the pattern, compiled with the flags in `modifiers`; an invalid pattern throws when the class is defined.     |
| `@NotMatches(pattern: RegExp)`                     | is a string that does not match the regular expression.                                                               |
| `@NotMatches(pattern: string, modifiers?: string)` | is a string that does not match the pattern, compiled as that of `@Matches()`.                                        |
| `@IsMilitaryTime()`                                | is a time of the day on 24 hours as `HH:MM` or `HHMM`, from `00:00` to `23:59`.                                       |
| `@IsTime(options?)`                                | is a time such as `21:05` or `9:05`.                                                                                  |
| `@IsTimeZone()`                                    | is the name of an IANA time zone, such as `'Europe/Rome'`, in any case, or an alias such as `'UTC'`.                  |
| `@IsHash(algorithm: string)`                       | is a hash of the algorithm, such as `sha256`.                                                                         |
| `@IsMimeType()`                                    | is a [MIME type](https://en.wikipedia.org/wiki/Media_type).                                                           |
| `@IsSemVer()`                                      | is a [semantic version](https://semver.org).                                                                          |
| `@IsISSN(options?)`                                | is an ISSN.                                                                                                           |
| `@IsISRC()`                                        | is an [ISRC](https://en.wikipedia.org/wiki/International_Standard_Recording_Code).                                    |
| `@IsRFC3339()`                                     | is an [RFC 3339](https://tools.ietf.org/html/rfc3339) date and time with its offset, such as `2023-09-25T10:00:00Z`.  |
| `@IsStrongPassword(options?)`                      | is a strong password: by default 8 characters, with a lowercase and an uppercase letter, a digit and a symbol.        |

- `@IsAlpha()`, `@IsAlphanumeric()`: `ignore` is a string of characters, such as `' -'`, or an expression with the flag
  `g`.
- `@IsRgbColor()`: `includePercentValues: false` refuses percentages, and `allowSpaces: true` takes `rgb(5, 5, 5)`.
- `@IsIPRange()`: the prefix length fits the version, without leading zeros.
- `@IsISO8601()`: with `strict: true` the date must exist.
- `@IsJSON()`: `allow_primitives: true` also takes `true`, `false` and `null`, and `allow_any_value: true` any JSON.
- `@IsMobilePhone()`: a list is `['it-IT', 'fr-FR']`. With `strictMode: true` the number starts with `+`.
- `@IsMailtoURI()`: the addresses are emails by the options of `@IsEmail()`.
- `@IsTime()`: `mode` can be `'withSeconds'` or `'withOptionalSeconds'`, and `hourFormat: 'hour12'` takes `9:05 PM`.
- `@IsTimeZone()` refuses an offset, such as `'+01:00'`.
- `@IsHash()`: the algorithms are `md4`, `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `ripemd128`, `ripemd160`,
  `tiger128`, `tiger160`, `tiger192`, `crc32` and `crc32b`.

## Arrays

| Decorator                                       | Checks that the value                                                                                                                              |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@ArrayContains(values: readonly unknown[])`    | is an array that contains every one of `values`.                                                                                                   |
| `@ArrayNotContains(values: readonly unknown[])` | is an array that contains none of `values`.                                                                                                        |
| `@ArrayNotEmpty()`                              | is an array with at least one element.                                                                                                             |
| `@ArrayMinSize(min: number)`                    | is an array with at least `min` elements.                                                                                                          |
| `@ArrayMaxSize(max: number)`                    | is an array with at most `max` elements.                                                                                                           |
| `@IsTuple(positions: RuleList[])`               | is an array whose items follow the rules of their positions; see [Tuples](nested-objects.md#tuples).                                               |
| `@ValidateEach(rules: RuleList)`                | is an array, a Set or a Map whose items follow `rules`, or a record with `each: 'record'`; see [Lists of lists](nested-objects.md#lists-of-lists). |
| `@ArrayUnique(identifier?: (item) => unknown)`  | is an array without repeated elements, compared as they are or by what `identifier` returns.                                                       |

## Objects

| Decorator                                               | Checks that the value                                                                                     |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `@IsNotEmptyObject(options?: { nullable?: boolean })`   | is an object with at least one key; with `nullable: false`, one whose value is not `null` or `undefined`. |
| `@IsInstance(targetType: AnyClass \| (() => AnyClass))` | is an instance of `targetType`, or of the class that the function returns.                                |

The constructor of the class that `@IsInstance()` takes may be private. The function is for
[cycles of imports](custom-rules.md#cycles-of-imports).

## Others

| Decorator                                                  | Checks that the value                                                                                                                                                                      |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@Allow()`                                                 | is anything: it keeps the property under [whitelisting](conditions.md#whitelisting).                                                                                                       |
| `@ValidateNested()`                                        | is an object, valid by the rules of its class; see [Nested objects](nested-objects.md#nested-objects).                                                                                     |
| `@ValidatePromise()`                                       | is a promise whose value the other rules check; see [Promises](validation.md#promises).                                                                                                    |
| `@ValidateIf(condition: (object, value, args) => boolean)` | is checked by the other rules of the property only when `condition` returns `true`; see [Conditional validation](conditions.md#conditional-validation).                                    |
| `@AllowIf(condition: (object, value, args) => boolean)`    | may be there only when `condition` returns `true`, or else [whitelisting](conditions.md#whitelisting) removes it; see [AllowIf](conditions.md#properties-that-only-some-objects-may-have). |
| `@Validate(constraintClass, constraints?: unknown[])`      | is valid by the constraint class; see [Custom validation classes](custom-rules.md#custom-validation-classes).                                                                              |
| `ValidateBy(options: ValidateByOptions)`                   | is valid by the validator of `options`; see [Custom decorators](custom-rules.md#custom-decorators).                                                                                        |
| `@ValidateObject(validator, options?)`                     | on a class: is an object valid by `validator`; see [Object rules](conditions.md#object-rules).                                                                                             |

`@IsPhoneNumber(region?)` is in [`@kken94/class-validator/phone`](#phone-numbers), and `@ValidatorConstraint` marks the
classes of [custom validation classes](custom-rules.md#custom-validation-classes).

## Keys of the errors

The key of a failed rule in `constraints` is the name of its function, except `isFqdn` for `@IsFQDN`, `IsFirebasePushId`
for `@IsFirebasePushId`, `isIp` for `@IsIP`, `isIsbn` for `@IsISBN`, `isIsin` for `@IsISIN`, `isIso8601` for
`@IsISO8601`, `isJson` for `@IsJSON`, `isJwt` for `@IsJWT`, `isMacAddress` for `@IsMACAddress`, `isUuid` for `@IsUUID`,
`isUrl` for `@IsUrl` and `isLength` for `@Length`. Three rules have no function, since they look at another property or
run other rules: `@EqualsProperty()`, `@AnyOf()` and `@IsTuple()`, whose keys are `equalsProperty`, `anyOf` and
`isTuple`. `@ValidateEach()` has no key either: the errors are those of the rules in its list.

## Validation functions

Every check of one value is also exported as a function, which takes the value first and the arguments of the decorator
after it:

```typescript
import { isEmail, isHexColor, isInstance, isInt, isUUID, maxLength, notMatches } from '@kken94/class-validator';

isEmail('user@example.com'); // true
isInt(3.5); // false
isUUID('a4e1e1a2-3a35-4c0b-9b4f-1d1f0d2b2c6a', 4); // true
maxLength('hello', 3); // false
isHexColor('6633FF', { require_hashtag: true }); // false
notMatches('ada', /^admin/); // true

export const yearOf = (value: unknown): number | undefined =>
  isInstance(value, Date) ? value.getFullYear() : undefined;
```

The functions return `false` for values of other types, such as `isEmail(42)`. `isInstance` tells TypeScript the class
of the value, as above, and `isString`, `isBoolean`, `isDate`, `isNumber`, `isInt`, `isBigInt`, `isArray` and `isObject`
its type. `isInstance` and `isEnum` take the class and the enum, not a function that returns them, and `isInstance`
throws a `TypeError` without a class. The names are those of the decorators in camel case, except `isURL`, the function
of `@IsUrl`.

## Phone numbers

`@IsPhoneNumber` lives in its own entry point, because it needs libphonenumber-js, which is not installed with this
package:

```bash
npm install libphonenumber-js
```

```typescript
import { IsPhoneNumber, isPhoneNumber } from '@kken94/class-validator/phone';

export class Contact {
  @IsPhoneNumber('CH')
  phone!: string;

  @IsPhoneNumber(['US', 'PR'])
  office!: string;
}

isPhoneNumber('+41 44 668 18 00'); // true: the number has its country code
isPhoneNumber('044 668 18 00', 'CH'); // true: the region gives the country
isPhoneNumber('044 668 18 00'); // false: without a region, the number needs its country code
isPhoneNumber('+41 44 668 18 00', 'DE'); // false: the number belongs to another region
isPhoneNumber('+1 787 234 5678', 'US'); // false: the number is one of Puerto Rico
isPhoneNumber('(787) 234-5678', ['US', 'PR']); // true: the number is valid in one of the regions
```

The region is the two-letter code of one country. The numbers of many countries start with +1, such as those of the
United States (`US`), Canada (`CA`) and Puerto Rico (`PR`), and `'US'` refuses those of the others. With a list of
regions, a number with its country code passes when its country is one of them, and a number without it when it is valid
in any of them. An empty list throws a `TypeError` when the class is defined. The check uses the full metadata of
libphonenumber-js, and its error key is `isPhoneNumber`.
