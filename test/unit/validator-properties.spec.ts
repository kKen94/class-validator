import * as fc from 'fast-check';
import validator from 'validator';
import {
  IsEmail,
  IsUUID,
  isAlpha,
  isAlphanumeric,
  isAscii,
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
  isIP,
  isISBN,
  isISIN,
  isISRC,
  isISSN,
  isJSON,
  isJWT,
  isLocale,
  isLowercase,
  isMACAddress,
  isMagnetURI,
  isMimeType,
  isMongoId,
  isMultibyte,
  isNumberString,
  isOctal,
  isPort,
  isSemVer,
  isSurrogatePair,
  isURL,
  isUUID,
  isUppercase,
  isVariableWidth,
  validateSync,
} from '../../src';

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

/** The checks that hand a string to validator.js, each with the function of validator.js it hands it to. */
const pairs: readonly [name: string, check: (value: unknown) => boolean, reference: (value: string) => boolean][] = [
  ['isAlpha', isAlpha, value => validator.isAlpha(value)],
  ['isAlphanumeric', isAlphanumeric, value => validator.isAlphanumeric(value)],
  ['isAscii', isAscii, value => validator.isAscii(value)],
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
  ['isIP', isIP, value => validator.isIP(value)],
  ['isIP 4', value => isIP(value, 4), value => validator.isIP(value, 4)],
  ['isIP 6', value => isIP(value, '6'), value => validator.isIP(value, 6)],
  ['isISBN', isISBN, value => validator.isISBN(value)],
  ['isISBN 10', value => isISBN(value, 10), value => validator.isISBN(value, 10)],
  ['isISBN 13', value => isISBN(value, '13'), value => validator.isISBN(value, 13)],
  ['isISIN', isISIN, value => validator.isISIN(value)],
  ['isISRC', isISRC, value => validator.isISRC(value)],
  ['isISSN', isISSN, value => validator.isISSN(value)],
  ['isJSON', isJSON, value => validator.isJSON(value)],
  ['isJWT', isJWT, value => validator.isJWT(value)],
  ['isLocale', isLocale, value => validator.isLocale(value)],
  ['isLowercase', isLowercase, value => validator.isLowercase(value)],
  ['isMACAddress', isMACAddress, value => validator.isMACAddress(value)],
  ['isMagnetURI', isMagnetURI, value => validator.isMagnetURI(value)],
  ['isMimeType', isMimeType, value => validator.isMimeType(value)],
  ['isMongoId', isMongoId, value => validator.isMongoId(value)],
  ['isMultibyte', isMultibyte, value => validator.isMultibyte(value)],
  ['isNumberString', isNumberString, value => validator.isNumeric(value)],
  ['isOctal', isOctal, value => validator.isOctal(value)],
  ['isPort', isPort, value => validator.isPort(value)],
  ['isSemVer', isSemVer, value => validator.isSemVer(value)],
  ['isSurrogatePair', isSurrogatePair, value => validator.isSurrogatePair(value)],
  ['isURL', isURL, value => validator.isURL(value)],
  ['isUUID', isUUID, value => validator.isUUID(value)],
  ['isUppercase', isUppercase, value => validator.isUppercase(value)],
  ['isVariableWidth', isVariableWidth, value => validator.isVariableWidth(value)],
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
