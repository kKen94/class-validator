import * as fc from 'fast-check';
import validator from 'validator';
import {
  IsEmail,
  IsSlug,
  IsTime,
  IsULID,
  IsUUID,
  isAbaRouting,
  isAlpha,
  isAlphanumeric,
  isAscii,
  isBase32,
  isBase64,
  isBIC,
  isBooleanString,
  isBtcAddress,
  isCreditCard,
  isDataURI,
  isDecimal,
  isEAN,
  isEmail,
  isEthereumAddress,
  isFQDN,
  isFullWidth,
  isHSL,
  isHalfWidth,
  isHash,
  isHexColor,
  isHexadecimal,
  isIBAN,
  isIMEI,
  isIP,
  isIPRange,
  isISBN,
  isISIN,
  isISO15924,
  isISRC,
  isISSN,
  isJSON,
  isJWT,
  isLocale,
  isLowercase,
  isLuhnNumber,
  isMACAddress,
  isMagnetURI,
  isMailtoURI,
  isMimeType,
  isMobilePhone,
  isMongoId,
  isMultibyte,
  isNumberString,
  isOctal,
  isPort,
  isRgbColor,
  isSemVer,
  isSlug,
  isSurrogatePair,
  isTime,
  isULID,
  isURL,
  isUUID,
  isUppercase,
  isVAT,
  isVariableWidth,
  validateSync,
} from '../../src';
import type { MemberDecorator } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';

// Most string checks of this library hand the value to validator.js once they know it is a string. Whatever string
// they get, they must answer as validator.js does, and for any other value they answer false, where validator.js
// throws. fast-check draws the strings: printable ones, any code units, and the shapes each check looks for, which
// random text would almost never hit. A failure prints the seed and the smallest value that fails.

/** Strings of any kind, and strings built to look like the values of the checks, valid or nearly. */
const strings: fc.Arbitrary<string> = fc.oneof(
  fc.string(),
  fc.string({ unit: 'binary' }),
  fc.string({ unit: fc.constantFrom(...'0123456789abcdefABCDEF.:-_/@+=x ') }),
  fc.emailAddress(),
  fc.webUrl({ withQueryParameters: true, withFragments: true }),
  fc.uuid(),
  fc.ipV4(),
  fc.ipV6(),
  fc.domain(),
  fc.json(),
  fc.integer().map(String),
  fc.double().map(String),
  fc.mixedCase(fc.string({ unit: fc.constantFrom(...'abcdefxyz') })),
);

/** Strings built to look like slugs, valid or nearly. */
const slugs: fc.Arbitrary<string> = fc.string({ unit: fc.constantFrom(...'ab1-_A'), maxLength: 8 });

/** Strings built to look like ULIDs, valid or nearly. */
const ulids: fc.Arbitrary<string> = fc
  .tuple(
    fc.constantFrom(...'0178Ia'),
    fc.string({ unit: fc.constantFrom(...'0189ABCHJKMNPQTVXYZabchjkmnpqtvxyz'), minLength: 24, maxLength: 26 }),
  )
  .map(parts => parts.join(''));

/** Strings built to look like times, valid or nearly: hours, minutes and seconds with one digit or two. */
const times: fc.Arbitrary<string> = fc
  .tuple(
    fc.array(
      fc
        .tuple(fc.integer({ min: 0, max: 62 }), fc.integer({ min: 1, max: 2 }))
        .map(([value, width]) => String(value).padStart(width, '0')),
      { minLength: 1, maxLength: 4 },
    ),
    fc.constantFrom('', ' AM', ' PM', 'AM', ' am'),
  )
  .map(([numbers, suffix]) => numbers.join(':') + suffix);

/** The checks that hand a string to validator.js, each with the function of validator.js it hands it to. */
const pairs: readonly [name: string, check: (value: unknown) => boolean, reference: (value: string) => boolean][] = [
  ['isAbaRouting', isAbaRouting, value => validator.isAbaRouting(value)],
  ['isAlpha', isAlpha, value => validator.isAlpha(value)],
  [
    'isAlpha with ignore',
    value => isAlpha(value, 'it-IT', { ignore: ' -' }),
    value => validator.isAlpha(value, 'it-IT', { ignore: ' -' }),
  ],
  ['isAlphanumeric', isAlphanumeric, value => validator.isAlphanumeric(value)],
  [
    'isAlphanumeric with ignore',
    value => isAlphanumeric(value, undefined, { ignore: '.' }),
    value => validator.isAlphanumeric(value, 'en-US', { ignore: '.' }),
  ],
  ['isAscii', isAscii, value => validator.isAscii(value)],
  ['isBase32', isBase32, value => validator.isBase32(value)],
  [
    'isBase32 with crockford',
    value => isBase32(value, { crockford: true }),
    value => validator.isBase32(value, { crockford: true }),
  ],
  ['isBase64', isBase64, value => validator.isBase64(value)],
  ['isBIC', isBIC, value => validator.isBIC(value)],
  ['isBooleanString', isBooleanString, value => validator.isBoolean(value)],
  ['isBtcAddress', isBtcAddress, value => validator.isBtcAddress(value)],
  ['isCreditCard', isCreditCard, value => validator.isCreditCard(value)],
  ['isDataURI', isDataURI, value => validator.isDataURI(value)],
  ['isDecimal', isDecimal, value => validator.isDecimal(value)],
  ['isEAN', isEAN, value => validator.isEAN(value)],
  ['isEmail', isEmail, value => validator.isEmail(value)],
  ['isEthereumAddress', isEthereumAddress, value => validator.isEthereumAddress(value)],
  ['isFQDN', isFQDN, value => validator.isFQDN(value)],
  ['isFullWidth', isFullWidth, value => validator.isFullWidth(value)],
  ['isHalfWidth', isHalfWidth, value => validator.isHalfWidth(value)],
  ['isHash', value => isHash(value, 'sha256'), value => validator.isHash(value, 'sha256')],
  ['isHexColor', isHexColor, value => validator.isHexColor(value)],
  ['isHexadecimal', isHexadecimal, value => validator.isHexadecimal(value)],
  ['isHSL', isHSL, value => validator.isHSL(value)],
  ['isIBAN', isIBAN, value => validator.isIBAN(value)],
  ['isIMEI', isIMEI, value => validator.isIMEI(value)],
  ['isIP', isIP, value => validator.isIP(value)],
  ['isIP 4', value => isIP(value, 4), value => validator.isIP(value, 4)],
  ['isIP 6', value => isIP(value, '6'), value => validator.isIP(value, 6)],
  ['isIPRange', isIPRange, value => validator.isIPRange(value)],
  ['isIPRange 4', value => isIPRange(value, 4), value => validator.isIPRange(value, 4)],
  ['isISBN', isISBN, value => validator.isISBN(value)],
  ['isISBN 10', value => isISBN(value, 10), value => validator.isISBN(value, 10)],
  ['isISBN 13', value => isISBN(value, '13'), value => validator.isISBN(value, 13)],
  ['isISIN', isISIN, value => validator.isISIN(value)],
  ['isISO15924', isISO15924, value => validator.isISO15924(value)],
  ['isISRC', isISRC, value => validator.isISRC(value)],
  ['isISSN', isISSN, value => validator.isISSN(value)],
  ['isJSON', isJSON, value => validator.isJSON(value)],
  [
    'isJSON with allow_primitives',
    value => isJSON(value, { allow_primitives: true }),
    value => validator.isJSON(value, { allow_primitives: true }),
  ],
  ['isJWT', isJWT, value => validator.isJWT(value)],
  ['isLocale', isLocale, value => validator.isLocale(value)],
  ['isLowercase', isLowercase, value => validator.isLowercase(value)],
  ['isLuhnNumber', isLuhnNumber, value => validator.isLuhnNumber(value)],
  ['isMACAddress', isMACAddress, value => validator.isMACAddress(value)],
  ['isMagnetURI', isMagnetURI, value => validator.isMagnetURI(value)],
  ['isMailtoURI', isMailtoURI, value => validator.isMailtoURI(value)],
  ['isMimeType', isMimeType, value => validator.isMimeType(value)],
  ['isMobilePhone', isMobilePhone, value => validator.isMobilePhone(value)],
  [
    'isMobilePhone with a list of locales',
    value => isMobilePhone(value, ['it-IT', 'fr-FR'], { strictMode: true }),
    value => validator.isMobilePhone(value, ['it-IT', 'fr-FR'], { strictMode: true }),
  ],
  ['isMongoId', isMongoId, value => validator.isMongoId(value)],
  ['isMultibyte', isMultibyte, value => validator.isMultibyte(value)],
  ['isNumberString', isNumberString, value => validator.isNumeric(value)],
  ['isOctal', isOctal, value => validator.isOctal(value)],
  ['isPort', isPort, value => validator.isPort(value)],
  ['isRgbColor', isRgbColor, value => validator.isRgbColor(value)],
  ['isSemVer', isSemVer, value => validator.isSemVer(value)],
  ['isSlug', isSlug, value => validator.isSlug(value)],
  ['isSurrogatePair', isSurrogatePair, value => validator.isSurrogatePair(value)],
  ['isTime', isTime, value => validator.isTime(value)],
  ['isULID', isULID, value => validator.isULID(value)],
  ['isURL', isURL, value => validator.isURL(value)],
  ['isUUID', isUUID, value => validator.isUUID(value)],
  ['isUppercase', isUppercase, value => validator.isUppercase(value)],
  ['isVariableWidth', isVariableWidth, value => validator.isVariableWidth(value)],
  ['isVAT', value => isVAT(value, 'IT'), value => validator.isVAT(value, 'IT')],
];

describe('the checks that hand strings to validator.js', () => {
  it.each(pairs)('%s answers as validator.js for any string', (_name, check, reference) => {
    fc.assert(fc.property(strings, value => check(value) === reference(value)));
  });

  it.each(pairs)('%s answers false for any value that is not a string, which validator.js refuses', (_name, check) => {
    fc.assert(fc.property(fc.anything(), value => typeof value === 'string' || !check(value)));
  });

  it('isUUID with several versions passes a value that one of them passes', () => {
    const versions = fc.subarray([1, 3, 4, 5, 7] as const, { minLength: 1 });
    fc.assert(
      fc.property(fc.oneof(fc.uuid(), strings), versions, (value, list) => {
        return isUUID(value, list) === list.some(version => validator.isUUID(value, version));
      }),
    );
  });
});

describe('the pattern that a schema states for a check', () => {
  it.each<[string, MemberDecorator, fc.Arbitrary<string>, (value: string) => boolean]>([
    ['isSlug', IsSlug(), slugs, value => validator.isSlug(value)],
    ['isULID', IsULID(), ulids, value => validator.isULID(value)],
    ['isTime', IsTime(), times, value => validator.isTime(value)],
    [
      'isTime with seconds',
      IsTime({ mode: 'withSeconds' }),
      times,
      value => validator.isTime(value, { mode: 'withSeconds' }),
    ],
    [
      'isTime with optional seconds',
      IsTime({ mode: 'withOptionalSeconds' }),
      times,
      value => validator.isTime(value, { mode: 'withOptionalSeconds' }),
    ],
    [
      'isTime of 12 hours',
      IsTime({ hourFormat: 'hour12' }),
      times,
      value => validator.isTime(value, { hourFormat: 'hour12' }),
    ],
    [
      'isTime of 12 hours with seconds',
      IsTime({ hourFormat: 'hour12', mode: 'withSeconds' }),
      times,
      value => validator.isTime(value, { hourFormat: 'hour12', mode: 'withSeconds' }),
    ],
    [
      'isTime of 12 hours with optional seconds',
      IsTime({ hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
      times,
      value => validator.isTime(value, { hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
    ],
  ])('%s matches the strings that validator.js accepts, and no others', (_name, decorator, likely, reference) => {
    class Sample {
      @decorator value: unknown;
    }
    const { pattern } = targetConstructorToSchema(Sample).properties?.value as { pattern: string };
    const regex = new RegExp(pattern, 'u');
    fc.assert(
      fc.property(fc.oneof(strings, likely), value => regex.test(value) === reference(value)),
      { numRuns: 1000 },
    );
  });
});

describe('a decorator of a check', () => {
  it('passes a value exactly when its check function does', () => {
    class Contact {
      @IsEmail() email: unknown;
      @IsUUID(4, { each: true }) ids: unknown;
    }
    fc.assert(
      fc.property(
        fc.oneof(strings, fc.anything()),
        fc.array(fc.oneof(fc.uuid({ version: 4 }), strings)),
        (email, ids) => {
          const failed = validateSync(Object.assign(new Contact(), { email, ids })).map(error => error.property);
          return (
            failed.includes('email') === !isEmail(email) && failed.includes('ids') === !ids.every(id => isUUID(id, 4))
          );
        },
      ),
    );
  });
});
