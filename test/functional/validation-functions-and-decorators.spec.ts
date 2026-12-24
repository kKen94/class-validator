import {
  IsBooleanString,
  IsPositive,
  IsLatLong,
  IsLongitude,
  IsLatitude,
  IsNegative,
  Contains,
  Equals,
  MinDate,
  MaxDate,
  IsAlpha,
  IsAlphanumeric,
  IsAscii,
  IsDecimal,
  IsBase64,
  IsBoolean,
  IsByteLength,
  IsCreditCard,
  IsCurrency,
  IsDate,
  IsDivisibleBy,
  IsEmail,
  IsEnum,
  IsFQDN,
  IsFullWidth,
  IsHalfWidth,
  IsVariableWidth,
  IsHexColor,
  IsHexadecimal,
  IsIP,
  IsISBN,
  IsISO8601,
  IsIn,
  IsInt,
  IsJSON,
  IsJWT,
  IsObject,
  IsNotEmptyObject,
  Length,
  IsLowercase,
  IsMongoId,
  IsMultibyte,
  IsNumberString,
  IsSurrogatePair,
  IsUrl,
  IsUUID,
  IsUppercase,
  Matches,
  MinLength,
  MaxLength,
  Min,
  Max,
  IsNotEmpty,
  IsMilitaryTime,
  ArrayNotEmpty,
  ArrayMinSize,
  ArrayMaxSize,
  NotEquals,
  IsEmpty,
  IsDefined,
  IsNotIn,
  IsNumber,
  IsString,
  NotContains,
  ArrayContains,
  ArrayNotContains,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsInstance,
  IsISO31661Alpha2,
  IsISO31661Alpha3,
  IsISO31661Numeric,
  IsHash,
  IsMACAddress,
  IsISSN,
  IsFirebasePushId,
  isDefined,
  isLatLong,
  isLatitude,
  isLongitude,
  isNumber,
  isURL,
  isBoolean,
  isString,
  isInt,
  isArray,
  isEnum,
  contains,
  isObject,
  isNotEmptyObject,
  isInstance,
  notContains,
  isAlpha,
  isAlphanumeric,
  isAscii,
  isDecimal,
  isBase64,
  isByteLength,
  isCreditCard,
  isCurrency,
  isEmail,
  isFQDN,
  isFullWidth,
  isHalfWidth,
  isVariableWidth,
  isHexColor,
  isHexadecimal,
  isMACAddress,
  isISBN,
  isISO8601,
  isIP,
  isJSON,
  isJWT,
  isLowercase,
  isMongoId,
  isMultibyte,
  isSurrogatePair,
  isUUID,
  isUppercase,
  length,
  minLength,
  maxLength,
  isFirebasePushId,
  equals,
  notEquals,
  isEmpty,
  isNotEmpty,
  isIn,
  isNotIn,
  isDateString,
  isDivisibleBy,
  isPositive,
  isNegative,
  min,
  max,
  isBooleanString,
  isNumberString,
  matches,
  isHash,
  isISSN,
  arrayContains,
  arrayNotContains,
  arrayMinSize,
  arrayMaxSize,
  arrayUnique,
  arrayNotEmpty,
  minDate,
  maxDate,
  isDate,
  IsEAN,
  isEAN,
  IsEthereumAddress,
  isEthereumAddress,
  IsBtcAddress,
  isBtcAddress,
  IsDataURI,
  isDataURI,
  IsHSL,
  isHSL,
  IsRgbColor,
  isRgbColor,
  isIdentityCard,
  IsIdentityCard,
  IsBase32,
  isBase32,
  IsIBAN,
  isIBAN,
  IsBIC,
  isBIC,
  IsISRC,
  isISRC,
  IsRFC3339,
  isRFC3339,
  IsLocale,
  isLocale,
  IsMagnetURI,
  isMagnetURI,
  IsMimeType,
  isMimeType,
  isOctal,
  IsOctal,
  IsPassportNumber,
  isPassportNumber,
  IsPostalCode,
  isPostalCode,
  IsSemVer,
  isSemVer,
  IsStrongPassword,
  isStrongPassword,
  IsStrongPasswordOptions,
  IsTimeZone,
  isTimeZone,
  IsBase58,
  isBase58,
  isTaxId,
  IsTaxId,
  IsISO4217CurrencyCode,
  IsISO6391,
  IsISIN,
  isISIN,
  IsMobilePhone,
  isMobilePhone,
  IsPort,
  isPort,
  IsAbaRouting,
  isAbaRouting,
  IsIMEI,
  isIMEI,
  IsIPRange,
  isIPRange,
  IsISO15924,
  isISO15924,
  IsLuhnNumber,
  isLuhnNumber,
  IsMailtoURI,
  isMailtoURI,
  IsSlug,
  isSlug,
  IsTime,
  isTime,
  IsULID,
  isULID,
  IsVAT,
  isVAT,
  NotMatches,
  notMatches,
} from '../../src/decorators/index';
import { IsPhoneNumber } from '../../src/phone';
import { ValidatorOptions } from '../../src/interfaces/validator-options.interface';
import { constraintToString } from '../../src/utils/validation.util';
import * as ValidatorJS from 'validator';
import * as api from '../../src';
import { AllowIf, getMetadataStorage, validate, validateSync, ValidateIf } from '../../src';
import type { MemberDecorator } from '../../src';

/** The character of a code point, written by its number so that this file holds no invisible character. */
const char = (code: number): string => String.fromCodePoint(code);

function checkValidValues(
  object: { someProperty: any },
  values: any[],
  validatorOptions?: ValidatorOptions,
): Promise<any> {
  const promises = values.map(value => {
    object.someProperty = value;
    return validate(object, validatorOptions).then(errors => {
      expect(errors).toEqual([]);
    });
  });

  return Promise.all(promises);
}

function checkInvalidValues(
  object: { someProperty: any },
  values: any[],
  validatorOptions?: ValidatorOptions,
): Promise<any> {
  const promises = values.map(value => {
    object.someProperty = value;
    return validate(object, validatorOptions).then(errors => {
      expect(errors.length).toEqual(1);
    });
  });

  return Promise.all(promises);
}

function checkReturnedError(
  object: { someProperty: any },
  values: any[],
  validationType: string,
  message: string,
  validatorOptions?: ValidatorOptions,
): Promise<any> {
  const promises = values.map(value => {
    object.someProperty = value;
    return validate(object, validatorOptions).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('someProperty');
      expect(errors[0]?.constraints).toEqual({ [validationType]: message });
      expect(errors[0]?.value).toEqual(value);
    });
  });

  return Promise.all(promises);
}

describe('IsDefined', () => {
  const validValues = [0, 1, true, false, '', '0', '1234', -1];
  const invalidValues: any[] = [null, undefined];

  class MyClass {
    @IsDefined()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if validator.validate said that its valid with skipUndefinedProperties set to true', () => {
    return checkValidValues(new MyClass(), validValues, { skipUndefinedProperties: true });
  });

  it('should fail if validator.validate said that its invalid with skipUndefinedProperties set to true', () => {
    return checkInvalidValues(new MyClass(), invalidValues, { skipUndefinedProperties: true });
  });

  it('should not fail if validator.validate said that its valid with skipNullProperties set to true', () => {
    return checkValidValues(new MyClass(), validValues, { skipNullProperties: true });
  });

  it('should fail if validator.validate said that its invalid with skipNullProperties set to true', () => {
    return checkInvalidValues(new MyClass(), invalidValues, { skipNullProperties: true });
  });

  it('should not fail if validator.validate said that its valid with skipMissingProperties set to true', () => {
    return checkValidValues(new MyClass(), validValues, { skipMissingProperties: true });
  });

  it('should fail if validator.validate said that its invalid with skipMissingProperties set to true', () => {
    return checkInvalidValues(new MyClass(), invalidValues, { skipMissingProperties: true });
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDefined(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDefined(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDefined';
    const message = 'someProperty should not be null or undefined';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Equals', () => {
  const constraint = 'Alex';
  const validValues = ['Alex'];
  const invalidValues = ['Alexxx'];

  class MyClass {
    @Equals(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(equals(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(equals(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'equals';
    const message = 'someProperty must be equal to ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('NotEquals', () => {
  const constraint = 'Alex';
  const validValues = ['Alexxx'];
  const invalidValues = ['Alex'];

  class MyClass {
    @NotEquals(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(notEquals(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(notEquals(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'notEquals';
    const message = 'someProperty should not be equal to ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsEmpty', () => {
  const validValues = [null, undefined, ''];
  const invalidValues = ['0', 0, 1, false, true];

  class MyClass {
    @IsEmpty()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isEmpty(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isEmpty(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isEmpty';
    const message = 'someProperty must be empty';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsNotEmpty', () => {
  const validValues = ['a', 'abc'];
  const invalidValues = ['', undefined, null];

  class MyClass {
    @IsNotEmpty()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNotEmpty(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNotEmpty(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNotEmpty';
    const message = 'someProperty should not be empty';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsIn', () => {
  const constraint = ['foo', 'bar'] as const;
  const validValues = ['foo', 'bar'];
  const invalidValues = ['foobar', 'barfoo', ''];

  class MyClass {
    @IsIn(constraint)
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isIn(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isIn(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIn';
    const message = 'someProperty must be one of the following values: ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsNotIn', () => {
  const constraint = ['foo', 'bar'] as const;
  const validValues = ['foobar', 'barfoo', ''];
  const invalidValues = ['foo', 'bar'];

  class MyClass {
    @IsNotIn(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNotIn(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNotIn(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNotIn';
    const message = 'someProperty should not be one of the following values: ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

// -------------------------------------------------------------------------
// Specifications: type check
// -------------------------------------------------------------------------

describe('IsBoolean', () => {
  const validValues = [true, false];
  const invalidValues = [0, 1, 'true', null, undefined];

  class MyClass {
    @IsBoolean()
    someProperty: any;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBoolean(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBoolean(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBoolean';
    const message = 'someProperty must be a boolean value';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('rejects Boolean objects, which are objects, and truthy even when they wrap false', async () => {
    const wrapped = new Boolean(false);
    expect(isBoolean(wrapped)).toBe(false);
    await checkInvalidValues(new MyClass(), [wrapped]);
  });
});

describe('IsLatLong', () => {
  const validValues = ['27.6945311,85.3446311', '27.675509,85.2100893'];
  const invalidValues = ['276945311,853446311', 'asas,as.as12'];

  class MyClass {
    @IsLatLong()
    someProperty: any;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('takes any value, and accepts only strings', () => {
    expect(isLatLong('27.6945311,85.3446311')).toBe(true);
    expect(isLatLong(27.6945311)).toBe(false);
  });
});

describe('IsLatitude', () => {
  const validValues = ['27.6945311', '27.675509', 27.675509];
  const invalidValues = ['276945311', 'asas', 1234222, 5678921];

  class MyClass {
    @IsLatitude()
    someProperty: any;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('takes a number as well as a string', () => {
    expect(isLatitude(27.675509)).toBe(true);
    expect(isLatitude(91)).toBe(false);
  });

  it('takes any finite number from -90 to 90, written with an exponent too', () => {
    for (const value of [1e-7, -1e-7, 90, -90, 0, -0, 89.999999999]) expect(isLatitude(value)).toBe(true);
    for (const value of [90.000001, -91, Infinity, -Infinity, Number.NaN]) expect(isLatitude(value)).toBe(false);
  });

  it('takes a string of decimal degrees alone, without the blanks and parentheses of a pair', () => {
    for (const value of ['90', '-90.0', '90.000', '+45.5', '0']) expect(isLatitude(value)).toBe(true);
    for (const value of ['(45', '45)', ' 45', '45 ', '1e-7', '45,0', '']) expect(isLatitude(value)).toBe(false);
  });
});

describe('IsLongitude', () => {
  const validValues = ['85.3446311', '85.2100893', 85.2100893];
  const invalidValues = ['853446311', 'as.as12', 12345, 737399];

  class MyClass {
    @IsLongitude()
    someProperty: any;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('takes a number as well as a string', () => {
    expect(isLongitude(85.2100893)).toBe(true);
    expect(isLongitude(181)).toBe(false);
  });

  it('takes any finite number from -180 to 180, written with an exponent too', () => {
    for (const value of [1e-7, -1e-7, 180, -180, 0, 179.999999999]) expect(isLongitude(value)).toBe(true);
    for (const value of [180.000001, -181, Infinity, Number.NaN]) expect(isLongitude(value)).toBe(false);
  });

  it('takes a string of decimal degrees alone, without the blanks and parentheses of a pair', () => {
    for (const value of ['180', '-180.0', '180.000', '175.25', '120', '+45.5', '0']) {
      expect(isLongitude(value)).toBe(true);
    }
    for (const value of ['190', ' 45', '45)', '(45', '45 ', '1e-7', '0,45', '']) expect(isLongitude(value)).toBe(false);
  });
});

describe('IsDate', () => {
  const validValues = [new Date()];
  const invalidValues = [1, true, false, 'Mon Aug 17 2015 00:24:56 GMT-0500 (CDT)', '2009-05-19 14:39:22-06:00'];

  class MyClass {
    @IsDate()
    someProperty: Date;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDate(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDate(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDate';
    const message = 'someProperty must be a Date instance';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsNumber', () => {
  const validValues = [0, 1, 2, 3, 4, 5.4, -10];
  const invalidValues = ['1', '0', true, false, '-100', 'abc', undefined, null];

  class MyClass {
    @IsNumber()
    someProperty: number;
  }

  class NaNTestClass {
    @IsNumber({ allowNaN: true })
    someProperty: number;
  }

  class InfinityTestClass {
    @IsNumber({ allowInfinity: true })
    someProperty: number;
  }

  class MaxDecimalPlacesTest {
    @IsNumber({ maxDecimalPlaces: 3 })
    someProperty: number;
  }

  class ZeroDecimalPlacesTest {
    @IsNumber({ maxDecimalPlaces: 0 })
    someProperty: number;
  }

  it('should fail if NaN passed without allowing NaN values', () => {
    return checkInvalidValues(new MyClass(), [NaN]);
  });

  it('should fail if Infinity passed without allowing NaN values', () => {
    return checkInvalidValues(new MyClass(), [Infinity, -Infinity]);
  });

  it('should not fail if NaN passed and NaN as value is allowed', () => {
    return checkValidValues(new NaNTestClass(), [NaN]);
  });

  it('should not fail if Infinity passed and Infinity as value is allowed', () => {
    return checkValidValues(new InfinityTestClass(), [Infinity, -Infinity]);
  });

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNumber(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNumber(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNumber';
    const message = 'someProperty must be a number conforming to the specified constraints';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('should pass if number of decimal places within maxDecimalPlaces', () => {
    return checkValidValues(new MaxDecimalPlacesTest(), [1.123]);
  });

  it('should fail if number of decimal places exceeds maxDecimalPlaces', () => {
    return checkInvalidValues(new MaxDecimalPlacesTest(), [1.1234]);
  });

  it('should pass if number of decimal places is zero', () => {
    return checkValidValues(new ZeroDecimalPlacesTest(), [-10, -1, 0, 1, 10]);
  });

  it('should fail if number of decimal places is not zero', () => {
    return checkInvalidValues(new ZeroDecimalPlacesTest(), [-11.1, -2.2, -0.1, 0.1, 2.2, 11.1]);
  });

  it('counts the decimal places of numbers that String() writes in exponent notation', async () => {
    class TwoDecimalPlaces {
      @IsNumber({ maxDecimalPlaces: 2 })
      someProperty: number;
    }

    expect(isNumber(1e-7, { maxDecimalPlaces: 2 })).toBe(false);
    await checkInvalidValues(new TwoDecimalPlaces(), [1e-7, 1.5e-7, -2.5e-9]);
    await checkValidValues(new TwoDecimalPlaces(), [1e21, -1.25e21]);
  });
});

describe('IsInt', () => {
  const validValues = [2, 4, 100, 1000];
  const invalidValues = ['01', '-01', '000', '100e10', '123.123', '   ', '', 2.5, -0.1];

  class MyClass {
    @IsInt()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isInt(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isInt(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isInt';
    const message = 'someProperty must be an integer number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('narrows the value to a number primitive', () => {
    const value: unknown = 41;
    expect(isInt(value) ? value + 1 : undefined).toBe(42);
  });
});

describe('IsString', () => {
  const validValues = ['true', 'false', 'hello', '0', '', '1'];
  const invalidValues = [true, false, 1, 2, null, undefined];

  class MyClass {
    @IsString()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isString(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isString(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isString';
    const message = 'someProperty must be a string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('rejects String objects, which are objects', async () => {
    const wrapped = new String('hello');
    expect(isString(wrapped)).toBe(false);
    await checkInvalidValues(new MyClass(), [wrapped]);
  });
});

describe('IsDateString', () => {
  const validValues = [
    '2017-06-06T17:04:42.081Z',
    '2017-06-06T17:04:42.081',
    '2018-01-04T08:15:30',
    '2018-01-04T08:15:30Z',
    '2018-01-04T08:15:30+04:00',
    '2018-01-04T08:15:30+04',
    '2020-03-26T11:00:01-03:00',
    '2020-03-26T11:00:01-03',
    '2019-09-03T20:16:24.12Z',
  ];
  const invalidValues = [
    true,
    false,
    1,
    2,
    null,
    undefined,
    'text',
    'text2018-01-04T08:15:30+04',
    '2018-01-04T08:15:30Ztext',
    '2009-02-29', // non-existent-day
    '2019-18-13T22:14:14.761Z', // month greater than 12
    '2019-12-39T22:14:14.761Z', // day greater than 31
    '2019-12-31T29:14:14.761Z', // hour greater than 24
    '2019-00-31T29:14:14.761Z', // month of 0
    '2019-01-00T29:14:14.761Z', // day of 0
    '2019-09-03T20:16:24.12-5:00', // single digit hour in timezone offset
    '2019-09-03T20:16:24.12+5:00',
    '2019-09-03T20:16:24.12-05:0', // single digit minute in timezone offset
    '2019-09-03T20:16:24.12+05:0',
  ];

  class MyClass {
    @IsDateString({ strict: true })
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDateString(value, { strict: true })).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDateString(value, { strict: true })).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDateString';
    const message = 'someProperty must be a valid ISO 8601 date string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsArray', () => {
  const validValues = [[], [1, 2, 3], [0, 0, 0], [''], [0], [undefined], [{}], []];
  const invalidValues = [true, false, 1, {}, null, undefined];

  class MyClass {
    @IsArray()
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isArray(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isArray(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isArray';
    const message = 'someProperty must be an array';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsEnum', () => {
  enum MyDefaultIndexedEnum {
    First,
    Second,
  }

  enum MyCustomIndexedEnum {
    First = 1,
    Second = 999,
  }

  enum MyStringEnum {
    First = 'first',
    Second = 'second',
  }

  const validValues = [MyCustomIndexedEnum.First, MyCustomIndexedEnum.Second];
  const validStringValues = [MyStringEnum.First, MyStringEnum.Second];
  const invalidValues = [true, false, 42, {}, null, undefined, 'F2irst'];

  class MyClassOne {
    @IsEnum(MyDefaultIndexedEnum)
    someProperty: MyDefaultIndexedEnum;
  }

  class MyClassTwo {
    @IsEnum(MyCustomIndexedEnum)
    someProperty: MyCustomIndexedEnum;
  }

  class MyClassThree {
    @IsEnum(MyStringEnum)
    someProperty: MyStringEnum;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClassTwo(), validValues);
  });

  it('should not fail if validator.validate said that its valid (string enum)', () => {
    return checkValidValues(new MyClassThree(), validStringValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClassTwo(), invalidValues);
  });

  it('should fail if validator.validate said that its invalid (string enum)', () => {
    return checkInvalidValues(new MyClassThree(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isEnum(value, MyCustomIndexedEnum)).toBeTruthy());
  });

  it('should not fail if method in validator said that its valid (string enum)', () => {
    validStringValues.forEach(value => expect(isEnum(value, MyStringEnum)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isEnum(value, MyCustomIndexedEnum)).toBeFalsy());
  });

  it('should fail if method in validator said that its invalid (string enum)', () => {
    invalidValues.forEach(value => expect(isEnum(value, MyStringEnum)).toBeFalsy());
  });

  it('should return error with proper message for default indexed enum', () => {
    const validationType = 'isEnum';
    const message = 'someProperty must be one of the following values: 0, 1';
    return checkReturnedError(new MyClassOne(), invalidValues, validationType, message);
  });

  it('should return error with proper message for custom indexed enum', () => {
    const validationType = 'isEnum';
    const message = 'someProperty must be one of the following values: 1, 999';
    return checkReturnedError(new MyClassTwo(), invalidValues, validationType, message);
  });

  it('should return error with proper message for string enum', () => {
    const validationType = 'isEnum';
    const message = 'someProperty must be one of the following values: first, second';
    return checkReturnedError(new MyClassThree(), invalidValues, validationType, message);
  });

  it('rejects the names of numeric enum members, which TypeScript maps back from their values', async () => {
    await checkInvalidValues(new MyClassOne(), ['First', 'Second']);
    await checkInvalidValues(new MyClassTwo(), ['First', 'Second']);
    expect(isEnum('First', MyDefaultIndexedEnum)).toBe(false);
    expect(isEnum('Second', MyCustomIndexedEnum)).toBe(false);
  });

  it('checks a heterogeneous enum against its values only', async () => {
    enum Mixed {
      One = 1,
      Text = 'text',
      'Two words' = 2,
    }

    class MixedClass {
      @IsEnum(Mixed)
      someProperty: Mixed;
    }

    await checkValidValues(new MixedClass(), [1, 2, 'text']);
    await checkInvalidValues(new MixedClass(), ['One', 'Text', 'Two words', '1']);
    const message = 'someProperty must be one of the following values: 1, text, 2';
    await checkReturnedError(new MixedClass(), ['One'], 'isEnum', message);
    expect(isEnum('Two words', Mixed)).toBe(false);
    expect(isEnum(2, Mixed)).toBe(true);
  });

  it('takes the values of an enum whose names are values too', () => {
    enum Direction {
      Up = 'Up',
      Down = 'Down',
    }
    enum Swapped {
      Left = 'Right',
      Right = 'Left',
    }

    enum Level {
      Low = 1,
      Default = 'Low',
    }

    for (const value of ['Up', 'Down']) expect(isEnum(value, Direction)).toBe(true);
    for (const value of ['Left', 'Right']) expect(isEnum(value, Swapped)).toBe(true);
    for (const value of [1, 'Low']) expect(isEnum(value, Level)).toBe(true);
  });
});

describe('IsDivisibleBy', () => {
  const constraint = 2;
  const validValues = [2, 4, 100, 1000];
  const invalidValues = ['', undefined, null];

  class MyClass {
    @IsDivisibleBy(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDivisibleBy(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDivisibleBy(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDivisibleBy';
    const message = 'someProperty must be divisible by ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('divides by the divisor as given, without truncating it to an integer', () => {
    expect(isDivisibleBy(4, 2.5)).toBe(false);
    expect(isDivisibleBy(5, 2.5)).toBe(true);
    expect(isDivisibleBy(1, 0.5)).toBe(true);
    expect(isDivisibleBy(1, 0)).toBe(false);
  });

  it('fails when the class is defined if the divisor is not an integer other than zero', () => {
    const defineWith = (divisor: number) => () => {
      class InvalidDivisor {
        @IsDivisibleBy(divisor)
        someProperty: number;
      }
      return InvalidDivisor;
    };

    for (const divisor of [2.5, 0, Number.NaN, Infinity]) {
      expect(defineWith(divisor)).toThrow(RangeError);
      expect(defineWith(divisor)).toThrow(`@IsDivisibleBy needs an integer divisor other than zero, got ${divisor}.`);
    }
  });
});

describe('IsPositive', () => {
  const validValues = [3, 5000];
  const invalidValues = [
    '-1',
    '-2',
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '100000',
    -500,
    -123,
    -1,
    '   ',
    '',
  ];

  class MyClass {
    @IsPositive()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isPositive(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isPositive(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isPositive';
    const message = 'someProperty must be a positive number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('refuses zero, which is neither positive nor negative', () => {
    for (const zero of [0, -0, 0n]) {
      expect(isPositive(zero)).toBe(false);
      expect(isNegative(zero)).toBe(false);
    }
  });
});

describe('IsNegative', () => {
  const validValues = [-3, -5000, -0.1];
  const invalidValues = [
    '-1',
    '-2',
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '100000',
    500,
    123,
    1,
    '   ',
    '',
  ];

  class MyClass {
    @IsNegative()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNegative(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNegative(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNegative';
    const message = 'someProperty must be a negative number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Min', () => {
  const constraint = 10;
  const validValues = [10, 11, 20, 30, 40];
  const invalidValues = [2, 3, 4, 5, 6, 7, 8, 9, -10];

  class MyClass {
    @Min(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(min(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(min(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'min';
    const message = 'someProperty must not be less than ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Max', () => {
  const constraint = 10;
  const validValues = [1, 2, 3, 4, 5, 6, 7, 8, 9, -10, 10];
  const invalidValues = [11, 20, 30, 40];

  class MyClass {
    @Max(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(max(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(max(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'max';
    const message = 'someProperty must not be greater than ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('MinDate', () => {
  const constraint = new Date(1995, 11, 17);
  const validValues = [new Date()];
  const invalidValues = [new Date(1994, 11, 17)];

  class MyClass {
    @MinDate(constraint)
    someProperty: Date;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(minDate(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(minDate(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'minDate';
    const message = 'minimal allowed date for someProperty is ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('takes the date of the limit, as @MaxDate() does', () => {
    expect(minDate(new Date(constraint), constraint)).toBe(true);
    expect(maxDate(new Date(constraint), constraint)).toBe(true);
  });
});

describe('MaxDate', () => {
  const constraint = new Date(1995, 11, 17);
  const validValues = [new Date(1994, 11, 17)];
  const invalidValues = [new Date()];

  class MyClass {
    @MaxDate(constraint)
    someProperty: Date;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(maxDate(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(maxDate(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'maxDate';
    const message = 'maximal allowed date for someProperty is ' + constraintToString(constraint);
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('MinDate function constraint', () => {
  const constraint = () => new Date(1995, 11, 17);
  const validValues = [new Date()];
  const invalidValues = [new Date(1994, 11, 17)];

  class MyClass {
    @MinDate(constraint)
    someProperty: Date;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(minDate(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(minDate(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'minDate';
    const message = 'minimal allowed date for someProperty is ' + constraintToString(constraint());
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('MaxDate function constraint', () => {
  const constraint = () => new Date(1995, 11, 17);
  const validValues = [new Date(1994, 11, 17)];
  const invalidValues = [new Date()];

  class MyClass {
    @MaxDate(constraint)
    someProperty: Date;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(maxDate(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(maxDate(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'maxDate';
    const message = 'maximal allowed date for someProperty is ' + constraintToString(constraint());
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('MinDate and MaxDate messages', () => {
  const limit = new Date('2030-01-01T00:00:00Z');

  it('write the date in ISO 8601 and in UTC, and the date that a function returns rather than its source', async () => {
    class Dates {
      @MinDate(limit)
      fixedMin = new Date('2029-12-31T00:00:00Z');

      @MinDate(() => limit)
      lazyMin = new Date('2029-12-31T00:00:00Z');

      @MaxDate(limit)
      fixedMax = new Date('2030-01-02T00:00:00Z');

      @MaxDate(() => limit)
      lazyMax = new Date('2030-01-02T00:00:00Z');
    }

    const errors = await validate(new Dates());
    expect(Object.fromEntries(errors.map(error => [error.property, error.constraints]))).toEqual({
      fixedMin: { minDate: 'minimal allowed date for fixedMin is 2030-01-01T00:00:00.000Z' },
      lazyMin: { minDate: 'minimal allowed date for lazyMin is 2030-01-01T00:00:00.000Z' },
      fixedMax: { maxDate: 'maximal allowed date for fixedMax is 2030-01-01T00:00:00.000Z' },
      lazyMax: { maxDate: 'maximal allowed date for lazyMax is 2030-01-01T00:00:00.000Z' },
    });
  });

  it('write a date constraint of a custom message in ISO 8601 too', async () => {
    class Booking {
      @MinDate(limit, { message: '$property must not come before $constraint1' })
      start = new Date('2029-12-31T00:00:00Z');
    }

    const [error] = await validate(new Booking());
    expect(error?.constraints).toEqual({ minDate: 'start must not come before 2030-01-01T00:00:00.000Z' });
  });

  it('write an invalid date as Invalid Date', () => {
    expect(constraintToString(new Date(Number.NaN))).toBe('Invalid Date');
  });
});

describe('IsBooleanString', () => {
  const validValues = ['1', '0', 'true', 'false'];
  const invalidValues = ['2', '3', 'falze'];

  class MyClass {
    @IsBooleanString()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBooleanString(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBooleanString(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBooleanString';
    const message = 'someProperty must be a boolean string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsNumberString', () => {
  const validValues = ['123', '123.123', '00123', '-00123', '0', '-0', '+123'];
  const invalidValues = [' ', '.'];

  class MyClass {
    @IsNumberString()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNumberString(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNumberString(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNumberString';
    const message = 'someProperty must be a number string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Contains', () => {
  const constraint = 'hello';
  const validValues = ['hello world'];
  const invalidValues = [null, undefined, 'bye world'];

  class MyClass {
    @Contains(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(contains(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(contains(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'contains';
    const message = 'someProperty must contain a ' + constraintToString(constraint) + ' string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('NotContains', () => {
  const constraint = 'hello';
  const validValues = ['bye world'];
  const invalidValues = [null, undefined, 'hello world'];

  class MyClass {
    @NotContains(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(notContains(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(notContains(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'notContains';
    const message = 'someProperty should not contain a ' + constraintToString(constraint) + ' string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsAlpha', () => {
  const constraint = 'en-GB';
  const validValues = ['hellomynameisalex'];
  const invalidValues = [null, undefined, 'hello1mynameisalex'];

  class MyClass {
    @IsAlpha()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isAlpha(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isAlpha(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isAlpha';
    const message = 'someProperty must contain only letters (a-zA-Z)';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsAlphanumeric', () => {
  const validValues = ['hellomyname1salex'];
  const invalidValues = [null, undefined, 'hell*mynameisalex'];

  class MyClass {
    @IsAlphanumeric()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isAlphanumeric(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isAlphanumeric(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isAlphanumeric';
    const message = 'someProperty must contain only letters and numbers';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsAscii', () => {
  const validValues = ['hellomyname1salex'];
  const invalidValues = [null, undefined, 'hell*mynameisлеха'];

  class MyClass {
    @IsAscii()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isAscii(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isAscii(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isAscii';
    const message = 'someProperty must contain only ASCII characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsDecimal', () => {
  const validValues = [
    '100.0',
    '100.1',
    '100.3',
    '100.4',
    '100.5',
    '100.6',
    '100.7',
    '100.8',
    '100.9',
    '1.9',
    '-1.9',
    '-124.1',
  ];

  const invalidValues = [
    null,
    undefined,
    'hello',
    '',
    '1',
    '1.',
    '1,',
    '-1',
    '100',
    '100,100',
    '100.23',
    '100.214141',
    '100,23',
    '100,2143192',
  ];

  const isDecimalOptions: ValidatorJS.IsDecimalOptions = {
    force_decimal: true,
    decimal_digits: '1',
    locale: 'en-US',
  };

  class MyClass {
    @IsDecimal(isDecimalOptions)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDecimal(value, isDecimalOptions)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDecimal(value, isDecimalOptions)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDecimal';
    const message = 'someProperty is not a valid decimal number.';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsBase32', () => {
  const validValues = [
    'ZG======',
    'JBSQ====',
    'JBSWY===',
    'JBSWY3A=',
    'JBSWY3DP',
    'JBSWY3DPEA======',
    'K5SWYY3PNVSSA5DPEBXG6ZA=',
    'K5SWYY3PNVSSA5DPEBXG6===',
  ];
  const invalidValues = [
    null,
    undefined,
    '12345',
    '',
    'JBSWY3DPtesting123',
    'ZG=====',
    'Z======',
    'Zm=8JBSWY3DP',
    '=m9vYg==',
    'Zm9vYm/y====',
  ];

  class MyClass {
    @IsBase32()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBase32(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBase32(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBase32';
    const message = 'someProperty must be base32 encoded';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsBase64', () => {
  const validValues = ['aGVsbG8='];
  const invalidValues = [null, undefined, 'hell*mynameisalex'];

  const validBase64UrlValues = ['dGVzdA', 'dGV_zdA'];
  const invalidBase64UrlValues = [null, undefined, 'dGVzdA=', 'MTIzNDU2Nzg5!!', 'SGVsbG8+V29ybGQ='];

  class MyClass {
    @IsBase64()
    someProperty: string;
  }

  class MyClassWithConstraint {
    @IsBase64({ urlSafe: true })
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', async () => {
    await checkValidValues(new MyClass(), validValues);
    await checkValidValues(new MyClassWithConstraint(), validBase64UrlValues);
  });

  it('should fail if validator.validate said that its invalid', async () => {
    await checkInvalidValues(new MyClass(), invalidValues);
    await checkInvalidValues(new MyClassWithConstraint(), invalidBase64UrlValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBase64(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBase64(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBase64';
    const message = 'someProperty must be base64 encoded';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsIBAN', () => {
  const validValues = ['GR96 0810 0010 0000 0123 4567 890'];
  const invalidValues = [null, undefined, 'XX22YYY1234567890123'];

  class MyClass {
    @IsIBAN()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isIBAN(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isIBAN(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIBAN';
    const message = 'someProperty must be an IBAN';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsBIC', () => {
  const validValues = ['SBICKEN1345'];
  const invalidValues = [null, undefined, 'SBIC23NXXX'];

  class MyClass {
    @IsBIC()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBIC(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBIC(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBIC';
    const message = 'someProperty must be a BIC or SWIFT code';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsEthereumAddress', () => {
  const validValues = ['0x683E07492fBDfDA84457C16546ac3f433BFaa128'];
  const invalidValues = [null, undefined, '0xFCb5AFB808b5679b4911230Aa41FfCD0cd335b422222'];

  class MyClass {
    @IsEthereumAddress()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isEthereumAddress(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isEthereumAddress(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isEthereumAddress';
    const message = 'someProperty must be an Ethereum address';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsBtcAddress', () => {
  const validValues = ['bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq'];
  const invalidValues = [null, undefined, 'pp8skudq3x5hzw8ew7vzsw8tn4k8wxsqsv0lt0mf3g'];

  class MyClass {
    @IsBtcAddress()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBtcAddress(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBtcAddress(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBtcAddress';
    const message = 'someProperty must be a BTC address';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsDataURI', () => {
  const validValues = ['data:text/html;charset=US-ASCII,%3Ch1%3EHello!%3C%2Fh1%3E'];
  const invalidValues = [null, undefined, 'data:HelloWorld'];

  class MyClass {
    @IsDataURI()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isDataURI(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isDataURI(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isDataURI';
    const message = 'someProperty must be a data uri format';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsHSL', () => {
  const validValues = ['hsl(-540, 03%, 4%)'];
  const invalidValues = [null, undefined, 'hsl(-0160, 100%, 100a)'];

  class MyClass {
    @IsHSL()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isHSL(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isHSL(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isHSL';
    const message = 'someProperty must be a HSL color';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsRgbColor', () => {
  const validValues = ['rgba(255,255,255,0.1)'];
  const invalidValues = [null, undefined, 'rgba(0,0,0)'];

  class MyClass {
    @IsRgbColor()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isRgbColor(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isRgbColor(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isRgbColor';
    const message = 'someProperty must be RGB color';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsIdentityCard', () => {
  const constraint = 'he-IL';
  const validValues = ['335240479'];
  const invalidValues = [null, undefined, 'A1234567L'];

  class MyClass {
    @IsIdentityCard(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isIdentityCard(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isIdentityCard(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIdentityCard';
    const message = 'someProperty must be a identity card number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('should check every locale when none is given', () => {
    class AnyLocale {
      @IsIdentityCard()
      someProperty: string;
    }

    // The first number is valid only in he-IL, the second only in ES.
    return Promise.all([
      checkValidValues(new AnyLocale(), ['335240479', '99999999R']),
      checkInvalidValues(new AnyLocale(), ['A1234567L']),
    ]);
  });

  it('should check every locale in the method when none is given', () => {
    expect(isIdentityCard('335240479')).toBe(true);
    expect(isIdentityCard('99999999R', 'any')).toBe(true);
    expect(isIdentityCard('A1234567L')).toBe(false);
  });
});

describe('IsEAN', () => {
  const validValues = ['9771234567003'];
  const invalidValues = [null, undefined, '079777681629'];

  class MyClass {
    @IsEAN()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isEAN(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isEAN(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isEAN';
    const message = 'someProperty must be an EAN (European Article Number)';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISRC', () => {
  const validValues = ['GBAYE6800011'];
  const invalidValues = [null, undefined, 'SRC15705223'];

  class MyClass {
    @IsISRC()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISRC(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISRC(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isISRC';
    const message = 'someProperty must be an ISRC';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsRFC3339', () => {
  const validValues = ['2010-02-18t00:23:23.33+06:00'];
  const invalidValues = [null, undefined, '2009-05-31 14:60:55Z'];

  class MyClass {
    @IsRFC3339()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isRFC3339(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isRFC3339(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isRFC3339';
    const message = 'someProperty must be RFC 3339 date';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsLocale', () => {
  const validValues = ['en_US_POSIX'];
  const invalidValues = [null, undefined, 'lo_POP'];

  class MyClass {
    @IsLocale()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isLocale(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isLocale(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isLocale';
    const message = 'someProperty must be locale';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsMagnetURI', () => {
  const validValues = ['magnet:?xt=urn:btih:1GSHJVBDVDVJFYEHKFHEFIO8573898434JBFEGHD&dn=foo&tr=udp://foo.com:1337'];
  const invalidValues = [
    null,
    undefined,
    'magnet:?xt=uarn:btih:MCJDCYUFHEUD6E2752T7UJNEKHSUGEJFGTFHVBJS&dn=bar&tr=udp://bar.com:1337',
  ];

  class MyClass {
    @IsMagnetURI()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isMagnetURI(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isMagnetURI(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isMagnetURI';
    const message = 'someProperty must be magnet uri format';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsMimeType', () => {
  const validValues = ['multipart/form-data; boundary=something; charset=utf-8'];
  const invalidValues = [null, undefined, 'font/woff2; charset=utf-8'];

  class MyClass {
    @IsMimeType()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isMimeType(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isMimeType(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isMimeType';
    const message = 'someProperty must be MIME type format';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsOctal', () => {
  const validValues = ['0o01234567'];
  const invalidValues = [null, undefined, '00c12345670c'];

  class MyClass {
    @IsOctal()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isOctal(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isOctal(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isOctal';
    const message = 'someProperty must be valid octal number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsPassportNumber', () => {
  const constraint = 'DE';
  const validValues = ['C26VMVVC3'];
  const invalidValues = [null, undefined, 'AS0123456'];

  class MyClass {
    @IsPassportNumber(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isPassportNumber(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isPassportNumber(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isPassportNumber';
    const message = 'someProperty must be valid passport number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsPostalCode', () => {
  const constraint = 'BR';
  const validValues = ['39100-000'];
  const invalidValues = [null, undefined, '13165-00'];

  class MyClass {
    @IsPostalCode(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isPostalCode(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isPostalCode(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isPostalCode';
    const message = 'someProperty must be a postal code';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('should check every locale when none is given', () => {
    class AnyLocale {
      @IsPostalCode()
      someProperty: string;
    }

    // Postal codes of Brazil, Germany and the United Kingdom.
    return Promise.all([
      checkValidValues(new AnyLocale(), ['39100-000', '10115', 'SW1A 1AA']),
      checkInvalidValues(new AnyLocale(), ['13165-00']),
    ]);
  });

  it('should check every locale in the method when none is given', () => {
    expect(isPostalCode('10115')).toBe(true);
    expect(isPostalCode('13165-00')).toBe(false);
  });
});

describe('IsSemVer', () => {
  const validValues = ['1.1.2+meta-valid'];
  const invalidValues = [null, undefined, '1.0.0-alpha_beta'];

  class MyClass {
    @IsSemVer()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isSemVer(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isSemVer(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isSemVer';
    const message = 'someProperty must be a Semantic Versioning Specification';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsByteLength', () => {
  const constraint1 = 2;
  const constraint2 = 20;
  const validValues = ['hellostring'];
  const invalidValues = [null, undefined, 'helloveryveryveryverylongstring'];

  class MyClass {
    @IsByteLength(constraint1, constraint2)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isByteLength(value, constraint1, constraint2)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isByteLength(value, constraint1, constraint2)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isByteLength';
    const message =
      "someProperty's byte length must fall into (" +
      constraintToString(constraint1) +
      ', ' +
      constraintToString(constraint2) +
      ') range';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsTaxId', () => {
  const constraint = 'bg-BG';
  const validValues = ['7501010010', '0101010012', '0111010010', '7521010014', '7541010019'];
  const invalidValues = [null, undefined, '750101001', '75010100101', '75-01010/01 0', '7521320010', '7501010019'];

  class MyClass {
    @IsTaxId(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isTaxId(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isTaxId(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isTaxId';
    const message = 'someProperty must be a Tax Identification Number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('takes en-US as the locale when none is given, or an empty one', () => {
    expect(isTaxId('01-1234567')).toBe(true);
    expect(isTaxId('01-1234567', '')).toBe(true);
    expect(isTaxId('00-1234567')).toBe(false);
    expect(isTaxId('7501010010')).toBe(false);
  });
});

describe('IsISIN', () => {
  const validValues = ['US0378331005', 'AU0000XVGZA3', 'GB0002634946'];
  const invalidValues = [null, undefined, 378331005, 'US0378331004', 'US037833100', 'us0378331005'];

  class MyClass {
    @IsISIN()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should answer as the decorator in the function', () => {
    validValues.forEach(value => expect(isISIN(value)).toBe(true));
    invalidValues.forEach(value => expect(isISIN(value)).toBe(false));
  });

  it('should return error object with proper data', () => {
    const message = 'someProperty must be an ISIN (stock/security identifier)';
    return checkReturnedError(new MyClass(), invalidValues, 'isIsin', message);
  });
});

describe('IsMobilePhone', () => {
  const validValues = ['3471234567', '+39 3471234567'];
  const invalidValues = [null, undefined, 3471234567, '12345', '+1 415 555 2671'];

  class MyClass {
    @IsMobilePhone('it-IT')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should answer as the decorator in the function, and pass its options to validator.js', () => {
    validValues.forEach(value => expect(isMobilePhone(value, 'it-IT')).toBe(true));
    invalidValues.forEach(value => expect(isMobilePhone(value, 'it-IT')).toBe(false));
    expect(isMobilePhone('+393471234567', undefined, { strictMode: true })).toBe(true);
    expect(isMobilePhone('3471234567', undefined, { strictMode: true })).toBe(false);
  });

  it('should return error object with proper data', () => {
    return checkReturnedError(new MyClass(), invalidValues, 'isMobilePhone', 'someProperty must be a phone number');
  });
});

describe('IsPort', () => {
  const validValues = ['0', '80', '8080', '65535'];
  const invalidValues = [null, undefined, 8080, '65536', '-1', 'abc', '80.5'];

  class MyClass {
    @IsPort()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should answer as the decorator in the function', () => {
    validValues.forEach(value => expect(isPort(value)).toBe(true));
    invalidValues.forEach(value => expect(isPort(value)).toBe(false));
  });

  it('should return error object with proper data', () => {
    return checkReturnedError(new MyClass(), invalidValues, 'isPort', 'someProperty must be a port');
  });
});

describe('IsCreditCard', () => {
  const validValues = [
    '375556917985515',
    '36050234196908',
    '4716461583322103',
    '4716-2210-5188-5662',
    '4929 7226 5379 7141',
    '5398228707871527',
  ];
  const invalidValues = [null, undefined, 'foo', 'foo', '5398228707871528'];

  class MyClass {
    @IsCreditCard()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isCreditCard(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isCreditCard(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isCreditCard';
    const message = 'someProperty must be a credit card';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsCurrency', () => {
  const validValues = [
    '-$10,123.45',
    '$10,123.45',
    '$10123.45',
    '10,123.45',
    '10123.45',
    '10,123',
    '1,123,456',
    '1123456',
    '1.39',
    '.03',
    '0.10',
    '$0.10',
    '-$0.01',
    '-$.99',
    '$100,234,567.89',
    '$10,123',
    '10,123',
    '-10123',
  ];
  const invalidValues = [
    null,
    undefined,
    '1.234',
    '$1.1',
    '$ 32.50',
    '500$',
    '.0001',
    '$.001',
    '$0.001',
    '12,34.56',
    '123456,123,123456',
    '123,4',
    ',123',
    '$-,123',
    '$',
    '.',
    ',',
    '00',
    '$-',
    '$-,.',
    '-',
    '-$',
    '',
    '- $',
  ];

  class MyClass {
    @IsCurrency()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isCurrency(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isCurrency(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isCurrency';
    const message = 'someProperty must be a currency';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsEmail', () => {
  const validValues = [
    'foo@bar.com',
    'x@x.au',
    'foo@bar.com.au',
    'foo+bar@bar.com',
    'hans.m端ller@test.com',
    'hans@m端ller.com',
    'test|123@m端ller.com',
    '"foobar"@example.com',
    '"  foo  m端ller "@example.com',
    '"foo\\@bar"@example.com',
  ];
  const invalidValues = [
    null,
    undefined,
    'invalidemail@',
    'invalid.com',
    '@invalid.com',
    'foo@bar.com.',
    'somename@ｇｍａｉｌ.com',
    'foo@bar.co.uk.',
    'z@co.c',
    'gmail...ignores...dots...@gmail.com',
    'ｇｍａｉｌｇｍａｉｌｇｍａｉｌｇｍａｉｌｇｍａｉｌ@gmail.com',
  ];

  class MyClass {
    @IsEmail()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => {
      expect(isEmail(value)).toBeTruthy();
    });
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isEmail(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isEmail';
    const message = 'someProperty must be an email';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsFQDN', () => {
  const validValues = [
    'domain.com',
    'dom.plato',
    'a.domain.co',
    'foo--bar.com',
    'xn--froschgrn-x9a.com',
    'rebecca.blackfriday',
  ];
  const invalidValues = [
    null,
    undefined,
    'abc',
    '256.0.0.0',
    '_.com',
    '*.some.com',
    's!ome.com',
    'domain.com/',
    '/more.com',
  ];

  class MyClass {
    @IsFQDN()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isFQDN(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isFQDN(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isFqdn';
    const message = 'someProperty must be a valid domain name';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsFullWidth', () => {
  const validValues = ['ひらがな・カタカナ、．漢字', '３ー０　ａ＠ｃｏｍ', 'Ｆｶﾀｶﾅﾞﾬ', 'Good＝Parts'];
  const invalidValues = [null, undefined, 'abc', 'abc123'];

  class MyClass {
    @IsFullWidth()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isFullWidth(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isFullWidth(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isFullWidth';
    const message = 'someProperty must contain a full-width characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsHalfWidth', () => {
  const validValues = ['l-btn_02--active', 'abc123い', 'ｶﾀｶﾅﾞﾬ￩'];
  const invalidValues = [null, undefined, 'あいうえお', '００１１'];

  class MyClass {
    @IsHalfWidth()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isHalfWidth(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isHalfWidth(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isHalfWidth';
    const message = 'someProperty must contain a half-width characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsVariableWidth', () => {
  const validValues = ['ひらがなカタカナ漢字ABCDE', '３ー０123', 'Ｆｶﾀｶﾅﾞﾬ', 'Good＝Parts'];
  const invalidValues = [
    null,
    undefined,
    'abc',
    'abc123',
    '!"#$%&()<>/+=-_? ~^|.,@`{}[]',
    'ひらがな・カタカナ、．漢字',
    '１２３４５６',
    'ｶﾀｶﾅﾞﾬ',
  ];

  class MyClass {
    @IsVariableWidth()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isVariableWidth(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isVariableWidth(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isVariableWidth';
    const message = 'someProperty must contain a full-width and half-width characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsHexColor', () => {
  const validValues = ['#ff0034', '#CCCCCC', 'fff', '#f00'];
  const invalidValues = [null, undefined, '#ff', '#xxxx', '#ff12FG'];

  class MyClass {
    @IsHexColor()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    invalidValues.forEach(value => expect(isHexColor(value)).toBeFalsy());
  });

  it('should fail if method in validator said that its invalid', () => {
    validValues.forEach(value => expect(isHexColor(value)).toBeTruthy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isHexColor';
    const message = 'someProperty must be a hexadecimal color';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsHexadecimal', () => {
  const validValues = ['deadBEEF', 'ff0044'];
  const invalidValues = [null, undefined, 'abcdefg', '', '..'];

  class MyClass {
    @IsHexadecimal()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isHexadecimal(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isHexadecimal(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isHexadecimal';
    const message = 'someProperty must be a hexadecimal number';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsMACAddress', () => {
  const validValues = ['ab:ab:ab:ab:ab:ab', 'FF:FF:FF:FF:FF:FF', '01:02:03:04:05:ab', '01:AB:03:04:05:06'];
  const invalidValues = [
    null,
    undefined,
    'abc',
    '01:02:03:04:05',
    '01:02:03:04::ab',
    '1:2:3:4:5:6',
    'AB:CD:EF:GH:01:02',
    'A9C5 D4 9F EB D3',
    '01-02 03:04 05 ab',
  ];

  class MyClass {
    @IsMACAddress()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isMACAddress(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isMACAddress(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isMacAddress';
    const message = 'someProperty must be a MAC Address';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsIP', () => {
  const validValues = [
    '127.0.0.1',
    '0.0.0.0',
    '255.255.255.255',
    '1.2.3.4',
    '::1',
    '2001:db8:0000:1:1:1:1:1',
    '2001:41d0:2:a141::1',
    '::ffff:127.0.0.1',
    '::0000',
    '0000::',
    '1::',
    '1111:1:1:1:1:1:1:1',
    'fe80::a6db:30ff:fe98:e946',
    '::',
    '::ffff:127.0.0.1',
    '0:0:0:0:0:ffff:127.0.0.1',
  ];
  const invalidValues = [
    null,
    undefined,
    'abc',
    '256.0.0.0',
    '0.0.0.256',
    '26.0.0.256',
    '::banana',
    'banana::',
    '::1banana',
    '::1::',
    '1:',
    ':1',
    ':1:1:1::2',
    '1:1:1:1:1:1:1:1:1:1:1:1:1:1:1:1',
    '::11111',
    '11111:1:1:1:1:1:1:1',
    '2001:db8:0000:1:1:1:1::1',
    '0:0:0:0:0:0:ffff:127.0.0.1',
    '0:0:0:0:ffff:127.0.0.1',
  ];

  class MyClass {
    @IsIP()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isIP(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isIP(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIp';
    const message = 'someProperty must be an ip address';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISBN version 10', () => {
  const validValues = [
    '3836221195',
    '3-8362-2119-5',
    '3 8362 2119 5',
    '1617290858',
    '1-61729-085-8',
    '1 61729 085-8',
    '0007269706',
    '0-00-726970-6',
    '0 00 726970 6',
    '3423214120',
    '3-423-21412-0',
    '3 423 21412 0',
    '340101319X',
    '3-401-01319-X',
    '3 401 01319 X',
  ];
  const invalidValues = [
    null,
    undefined,
    '3423214121',
    '3-423-21412-1',
    '3 423 21412 1',
    '978-3836221191',
    '9783836221191',
    '123456789a',
    'foo',
  ];

  class MyClass {
    @IsISBN(10)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISBN(value, '10')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISBN(value, '10')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIsbn';
    const message = 'someProperty must be an ISBN';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISBN version 13', () => {
  const validValues = [
    '9783836221191',
    '978-3-8362-2119-1',
    '978 3 8362 2119 1',
    '9783401013190',
    '978-3401013190',
    '978 3401013190',
    '9784873113685',
    '978-4-87311-368-5',
    '978 4 87311 368 5',
  ];
  const invalidValues = [
    null,
    undefined,
    '9783836221190',
    '978-3-8362-2119-0',
    '978 3 8362 2119 0',
    '3836221195',
    '3-8362-2119-5',
    '3 8362 2119 5',
    '01234567890ab',
    'foo',
    '',
  ];

  class MyClass {
    @IsISBN(13)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISBN(value, '13')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISBN(value, '13')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIsbn';
    const message = 'someProperty must be an ISBN';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISO8601', () => {
  const validValues = [
    '2009-12T12:34',
    '2009',
    '2009-05-19',
    '2009-05-19',
    '20090519',
    '2009123',
    '2009-05',
    '2009-123',
    '2009-222',
    '2009-001',
    '2009-W01-1',
    '2009-W51-1',
    '2009-W511',
    '2009-W33',
    '2009W511',
    '2009-05-19',
    '2009-05-19 00:00',
    '2009-05-19 14',
    '2009-05-19 14:31',
    '2009-05-19 14:39:22',
    '2009-05-19T14:39Z',
    '2009-W21-2',
    '2009-W21-2T01:22',
    '2009-139',
    '2009-05-19 14:39:22-06:00',
    '2009-05-19 14:39:22+0600',
    '2009-05-19 14:39:22-01',
    '20090621T0545Z',
    '2007-04-06T00:00',
    '2007-04-05T24:00',
    '2010-02-18T16:23:48.5',
    '2010-02-18T16:23:48,444',
    '2010-02-18T16:23:48,3-06:00',
    '2010-02-18T16:23.4',
    '2010-02-18T16:23,25',
    '2010-02-18T16:23.33+0600',
    '2010-02-18T16.23334444',
    '2010-02-18T16,2283',
    '2009-05-19 143922.500',
    '2009-05-19 1439,55',
  ];
  const invalidValues = [
    null,
    undefined,
    '200905',
    '2009367',
    '2009-',
    '2007-04-05T24:50',
    '2009-000',
    '2009-M511',
    '2009M511',
    '2009-05-19T14a39r',
    '2009-05-19T14:3924',
    '2009-0519',
    '2009-05-1914:39',
    '2009-05-19 14:',
    '2009-05-19r14:39',
    '2009-05-19 14a39a22',
    '200912-01',
    '2009-05-19 14:39:22+06a00',
    '2009-05-19 146922.500',
    '2010-02-18T16.5:23.35:48',
    '2010-02-18T16:23.35:48',
    '2010-02-18T16:23.35:48.45',
    '2009-05-19 14.5.44',
    '2010-02-18T16:23.33.600',
    '2010-02-18T16,25:23:48,444',
    '2009-02-29',
  ];

  class MyClass {
    @IsISO8601({ strict: true })
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISO8601(value, { strict: true })).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISO8601(value, { strict: true })).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isIso8601';
    const message = 'someProperty must be a valid ISO 8601 date string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsJSON', () => {
  const validValues = ['{ "key": "value" }', '{}'];
  const invalidValues = [null, undefined, '{ key: "value" }', "{ 'key': 'value' }", 'null', '1234', 'false', '"nope"'];

  class MyClass {
    @IsJSON()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isJSON(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isJSON(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isJson';
    const message = 'someProperty must be a json string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsJWT', () => {
  const validValues = [
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJsb2dnZWRJbkFzIjoiYWRtaW4iLCJpYXQiOjE0MjI3Nzk2Mzh9.gzSraSYS8EXBxLN_oWnFSRgCzcmJmMjLiuyu5CSpyHI',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJsb3JlbSI6Imlwc3VtIn0.ymiJSsMJXR6tMSr8G9usjQ15_8hKPDv_CArLhxw28MI',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJkb2xvciI6InNpdCIsImFtZXQiOlsibG9yZW0iLCJpcHN1bSJdfQ.rRpe04zbWbbJjwM43VnHzAboDzszJtGrNsUxaqQ-GQ8',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqb2huIjp7ImFnZSI6MjUsImhlaWdodCI6MTg1fSwiamFrZSI6eyJhZ2UiOjMwLCJoZWlnaHQiOjI3MH19.YRLPARDmhGMC3BBk_OhtwwK21PIkVCqQe8ncIRPKo-E',
  ];
  const invalidValues = [
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9',
    '$Zs.ewu.su84',
    'ks64$S/9.dy$§kz.3sd73b',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ', // No signature
  ];

  class MyClass {
    @IsJWT()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isJWT(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isJWT(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isJwt';
    const message = 'someProperty must be a jwt string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsObject', () => {
  const validValues = [{ key: 'value' }, { key: 'value' }, {}];
  const invalidValues: any[] = [
    null,
    undefined,
    '{ key: "value" }',
    "{ 'key': 'value' }",
    'string',
    1234,
    false,
    '[]',
    [],
    [{ key: 'value' }],
    // No body of a request holds a function: a function in its place comes from the application.
    (): null => null,
    class {},
  ];

  class MyClass {
    @IsObject()
    someProperty: object;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isObject(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isObject(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isObject';
    const message = 'someProperty must be an object';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsNotEmptyObject', () => {
  const validValues = [{ key: 'value' }, { key: 'value' }, { key: undefined }, { key: null }];
  const invalidValues = [
    null,
    undefined,
    '{ key: "value" }',
    "{ 'key': 'value' }",
    'string',
    1234,
    false,
    {},
    [],
    [{ key: 'value' }],
    Object.assign((): null => null, { key: 'value' }),
  ];

  class MyClass {
    @IsNotEmptyObject()
    someProperty: object;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isNotEmptyObject(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isNotEmptyObject(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isNotEmptyObject';
    const message = 'someProperty must be a non-empty object';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  describe('with `nullable` option', () => {
    const nullableValidValues = validValues;
    const nullableInvalidValues = invalidValues;
    const nonNullableValidValues = [{ key: 'value' }, { key: 'value' }];
    const nonNullableInvalidValues = [
      null,
      undefined,
      '{ key: "value" }',
      "{ 'key': 'value' }",
      'string',
      1234,
      false,
      {},
      { key: undefined },
      { key: null },
      [],
      [{ key: 'value' }],
    ];
    class NullableMyClass {
      @IsNotEmptyObject({ nullable: true })
      someProperty: object;
    }
    class NonNullableMyClass {
      @IsNotEmptyObject({ nullable: false })
      someProperty: object;
    }

    it('should not fail if validator.validate said that its valid', async () => {
      await checkValidValues(new NullableMyClass(), nullableValidValues);
      await checkValidValues(new NonNullableMyClass(), nonNullableValidValues);
    });

    it('should fail if validator.validate said that its valid', async () => {
      await checkInvalidValues(new NullableMyClass(), nullableInvalidValues);
      await checkInvalidValues(new NonNullableMyClass(), nonNullableInvalidValues);
    });

    it('should not fail if method in validator said that its valid', () => {
      nullableValidValues.forEach(value => expect(isNotEmptyObject(value, { nullable: true })).toBeTruthy());
      nonNullableValidValues.forEach(value => expect(isNotEmptyObject(value, { nullable: false })).toBeTruthy());
    });

    it('should fail if method in validator said that its invalid', () => {
      nullableInvalidValues.forEach(value => expect(isNotEmptyObject(value, { nullable: true })).toBeFalsy());
      nonNullableInvalidValues.forEach(value => expect(isNotEmptyObject(value, { nullable: false })).toBeFalsy());
    });
  });

  it('reads objects without a prototype', async () => {
    const filled = Object.assign(Object.create(null), { key: 'value' });
    const empty = Object.create(null);
    expect(isNotEmptyObject(filled)).toBe(true);
    expect(isNotEmptyObject(empty)).toBe(false);
    await checkValidValues(new MyClass(), [filled]);
    await checkInvalidValues(new MyClass(), [empty]);
  });
});

describe('IsLowercase', () => {
  const validValues = ['abc', 'abc123', 'this is lowercase.', 'tr竪s 端ber'];
  const invalidValues = [null, undefined, 'fooBar', '123A'];

  class MyClass {
    @IsLowercase()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isLowercase(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isLowercase(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isLowercase';
    const message = 'someProperty must be a lowercase string';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsMongoId', () => {
  const validValues = ['507f1f77bcf86cd799439011'];
  const invalidValues = [
    null,
    undefined,
    '507f1f77bcf86cd7994390',
    '507f1f77bcf86cd79943901z',
    '',
    '507f1f77bcf86cd799439011 ',
  ];

  class MyClass {
    @IsMongoId()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isMongoId(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isMongoId(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isMongoId';
    const message = 'someProperty must be a mongodb id';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsMultibyte', () => {
  const validValues = [
    'ひらがな・カタカナ、．漢字',
    'あいうえお foobar',
    'test＠example.com',
    '1234abcDEｘｙｚ',
    'ｶﾀｶﾅ',
    '中文',
  ];
  const invalidValues = [null, undefined, 'abc', 'abc123', '<>@" *.'];

  class MyClass {
    @IsMultibyte()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isMultibyte(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isMultibyte(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isMultibyte';
    const message = 'someProperty must contain one or more multibyte chars';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsSurrogatePair', () => {
  const validValues = ['𠮷野𠮷', '𩸽', 'ABC千𥧄1-2-3'];
  const invalidValues = [null, undefined, '吉野竈', '鮪', 'ABC1-2-3'];

  class MyClass {
    @IsSurrogatePair()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isSurrogatePair(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isSurrogatePair(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isSurrogatePair';
    const message = 'someProperty must contain any surrogate pairs chars';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUrl', () => {
  const validValues = [
    'foobar.com',
    'www.foobar.com',
    'foobar.com/',
    'valid.au',
    'http://www.foobar.com/',
    'http://www.foobar.com:23/',
    'http://www.foobar.com:65535/',
    'http://www.foobar.com:5/',
    'https://www.foobar.com/',
    'ftp://www.foobar.com/',
    'http://www.foobar.com/~foobar',
    'http://user:pass@www.foobar.com/', // secretlint-disable-line -- a sample URL with credentials, not a secret
    'http://user:@www.foobar.com/',
    'http://127.0.0.1/',
    'http://10.0.0.0/',
    'http://189.123.14.13/',
    'http://duckduckgo.com/?q=%2F',
    'http://foobar.com/t$-_.+!*"(),',
    'http://foobar.com/?foo=bar#baz=qux',
    'http://foobar.com?foo=bar',
    'http://foobar.com#baz=qux',
    'http://www.xn--froschgrn-x9a.net/',
    'http://xn--froschgrn-x9a.com/',
    'http://foo--bar.com',
    'http://høyfjellet.no',
    'http://xn--j1aac5a4g.xn--j1amh',
  ];
  const invalidValues = [
    null,
    undefined,
    'xyz://foobar.com',
    'invalid/',
    'invalid.x',
    'invalid.',
    '.com',
    'http://com/',
    'http://300.0.0.1/',
    'mailto:foo@bar.com',
    'rtmp://foobar.com',
    'http://www.xn--.com/',
    'http://xn--.com/',
    'http://www.foobar.com:0/',
    'http://www.foobar.com:70000/',
    'http://www.foobar.com:99999/',
    'http://www.-foobar.com/',
    'http://www.foobar-.com/',
    'http://foobar/# lol',
    'http://foobar/? lol',
    'http://foobar/ lol/',
    'http://lol @foobar.com/',
    'http://lol:lol @foobar.com/',
    'http://lol:lol:lol@foobar.com/',
    'http://lol: @foobar.com/',
    'http://www.foo_bar.com/',
    'http://www.foobar.com/\t',
    'http://\n@www.foobar.com/',
    '',
    'http://localhost:61500this is an invalid url!!!!',
    'http://foobar.com/' + new Array(2083).join('f'),
    'http://*.foo.com',
    '*.foo.com',
    '!.foo.com',
    'http://example.com.',
    '////foobar.com',
    'http:////foobar.com',
  ];

  class MyClass {
    @IsUrl()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isURL(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isURL(value)).toBeFalsy());
  });

  it('should fail on localhost without require_tld option', () => {
    expect(isURL('http://localhost:3000/')).toBeFalsy();
  });

  it('should pass on localhost with require_tld option', () => {
    expect(isURL('http://localhost:3000/', { require_tld: false })).toBeTruthy();
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUrl';
    const message = 'someProperty must be a URL address';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('rejects the URLs whose scheme hides before an at sign (GHSA-9965-vmph-33xx)', () => {
    // validator.js before 13.15.20 found the scheme by '://' where browsers stop at ':', so it read these as the user
    // of a URL of example.com, while a browser runs them as scripts.
    const payloads = [
      "javascript:alert(1);a=';@example.com/alert(1)'",
      'JaVaScRiPt:alert(1)@example.com',
      'javascript:alert(1)@example.com?q=safe',
      'vbscript:msgbox("XSS")@example.com',
    ];
    return checkInvalidValues(new MyClass(), payloads);
  });

  it('rejects a scheme hidden before an at sign in percent-encoded form', () => {
    // validator.js 13.15.22, the version that class-validator 0.15 required, still read it as a user name.
    return checkInvalidValues(new MyClass(), ['javascript:%61%6c%65%72%74%28%31%29@example.com']);
  });
});

describe('IsUUID', () => {
  const validValues = [
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    'A987FBC9-4BED-4078-8F07-9141BA07C9F3', // v4
    'A987FBC9-4BED-5078-AF07-9141BA07C9F3', // v5
    'e32c8312-5012-11e8-a3b3-069326100140', // v1
    '00000000-0000-2000-8000-000000000000', // v2
    '1ec9414c-232a-6b00-b3c8-9e6bdec7bc00', // v6
    '017f22e2-79b0-7cc3-98c4-dc0c0c07398f', // v7
    'a0eebc99-9c0b-8ef8-bb6d-6bb9bd380a11', // v8
    '00000000-0000-0000-0000-000000000000', // nil
    'ffffffff-ffff-ffff-ffff-ffffffffffff', // max
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3xxx',
    'A987FBC94BED3078CF079141BA07C9F3',
    '934859',
    '987FBC9-4BED-3078-CF07A-9141BA07C9F3',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3', // does not conform to RFC9562 UUID
  ];

  class MyClass {
    @IsUUID()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v3', () => {
  const validValues = [
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3',
    'A987FBC9-4BED-3078-9F07-9141BA07C9F3',
    'A987FBC9-4BED-3078-AF07-9141BA07C9F3',
    'A987FBC9-4BED-3078-BF07-9141BA07C9F3',
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-4078-8F07-9141BA07C9F3',
    'A987FBC9-4BED-5078-AF07-9141BA07C9F3',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3', // does not conform to RFC9562 UUID
  ];

  class MyClass {
    @IsUUID('3')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '3')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '3')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v4', () => {
  const validValues = [
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1',
    '625e63f3-58f5-40b7-83a1-a72ad31acffb',
    '57b73598-8764-4ad0-a76a-679bb6640eb1',
    '9c858901-8a57-4791-81fe-4c455b099bc9',
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-5078-AF07-9141BA07C9F3',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3',
  ];

  class MyClass {
    @IsUUID('4')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '4')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '4')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v5', () => {
  const validValues = [
    '987FBC97-4BED-5078-AF07-9141BA07C9F3',
    '987FBC97-4BED-5078-BF07-9141BA07C9F3',
    '987FBC97-4BED-5078-8F07-9141BA07C9F3',
    '987FBC97-4BED-5078-9F07-9141BA07C9F3',
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    '9c858901-8a57-4791-81fe-4c455b099bc9',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3',
  ];

  class MyClass {
    @IsUUID('5')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '5')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '5')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v1', () => {
  const validValues = ['e32c8312-5012-11e8-a3b3-069326100140', 'd9428888-122b-11e1-b85c-61cd3cbb3210'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('1')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '1')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '1')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v2', () => {
  const validValues = ['00000000-0000-2000-8000-000000000000'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('2')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '2')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '2')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v6', () => {
  const validValues = ['1ec9414c-232a-6b00-b3c8-9e6bdec7bc00'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('6')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '6')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '6')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v7', () => {
  const validValues = ['017f22e2-79b0-7cc3-98c4-dc0c0c07398f'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('7')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '7')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '7')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID v8', () => {
  const validValues = ['a0eebc99-9c0b-8ef8-bb6d-6bb9bd380a11'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('8')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, '8')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, '8')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID nil', () => {
  const validValues = ['00000000-0000-0000-0000-000000000000'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('nil')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, 'nil')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, 'nil')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID max', () => {
  const validValues = ['ffffffff-ffff-ffff-ffff-ffffffffffff'];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
  ];

  class MyClass {
    @IsUUID('max')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, 'max')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, 'max')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID all', () => {
  const validValues = [
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3', // v3
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1', // v4
    '987FBC97-4BED-5078-AF07-9141BA07C9F3', // v5
    'e32c8312-5012-11e8-a3b3-069326100140', // v1
    '00000000-0000-2000-8000-000000000000', // v2
    '1ec9414c-232a-6b00-b3c8-9e6bdec7bc00', // v6
    '017f22e2-79b0-7cc3-98c4-dc0c0c07398f', // v7
    'a0eebc99-9c0b-8ef8-bb6d-6bb9bd380a11', // v8
    '00000000-0000-0000-0000-000000000000', // nil
    'ffffffff-ffff-ffff-ffff-ffffffffffff', // max
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
  ];

  class MyClass {
    @IsUUID('all')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, 'all')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, 'all')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID loose', () => {
  const validValues = [
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3',
    'A987FBC9-4BED-3078-CF07-9141BA07C9F3',
    'A987FBC9-4BED-0078-0F07-9141BA07C9F3',
    'a987fbc9-4bed-3078-1234-9141ba07c9f3',
  ];
  const invalidValues = [
    null,
    undefined,
    '',
    'xxxA987FBC9-4BED-3078-CF07-9141BA07C9F3',
    '934859',
    'AAAAAAAA-1111-1111-AAAG-111111111111',
    '{A987FBC9-4BED-3078-8F07-9141BA07C9F3}',
    'A987FBC94BED30788F079141BA07C9F3',
  ];

  class MyClass {
    @IsUUID('loose')
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, 'loose')).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, 'loose')).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUUID with version array', () => {
  const validValues = ['017f22e2-79b0-7cc3-98c4-dc0c0c07398f', '00000000-0000-0000-0000-000000000000'];
  const invalidValues = [
    null,
    undefined,
    '',
    'A987FBC9-4BED-3078-8F07-9141BA07C9F3',
    '713ae7e3-cb32-45f9-adcb-7c4fa86b90c1',
  ];

  class MyClass {
    @IsUUID(['7', 'nil'])
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUUID(value, ['7', 'nil'])).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUUID(value, ['7', 'nil'])).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUuid';
    const message = 'someProperty must be a UUID';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsFirebasePushId', () => {
  const validValues = [
    '-M-Jh_1KAH5rYJF_7-kY',
    '-M1yvu7FKe87rR_62NH7',
    '-M1jVySxQQPktYyXA2qE',
    '-JhLeOlGIEjaIOFHR0xd',
    '-JhQ76OEK_848CkIFhAq',
    '-JhQ7APk0UtyRTFO9-TS',
  ];
  const invalidValues = [
    null,
    undefined,
    true,
    false,
    '',
    '5584fa9e-6146-497a-85c9-dbb459ef7b74',
    'Steve',
    'dbfa63ea-2c1f-4cf8-b6b9-192b070b558c',
  ];

  class MyClass {
    @IsFirebasePushId()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isFirebasePushId(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isFirebasePushId(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'IsFirebasePushId';
    const message = 'someProperty must be a Firebase Push Id';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsUppercase', () => {
  const validValues = ['ABC', 'ABC123', 'ALL CAPS IS FUN.', '   .'];
  const invalidValues = [null, undefined, 'fooBar', '123abc'];

  class MyClass {
    @IsUppercase()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isUppercase(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isUppercase(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isUppercase';
    const message = 'someProperty must be uppercase';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Length', () => {
  const constraint1 = 2;
  const constraint2 = 3;
  const validValues = ['abc', 'de'];
  const invalidValues = [null, undefined, '', 'a', 'abcd'];

  class MyClass {
    @Length(constraint1, constraint2)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(length(value, constraint1, constraint2)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(length(value, constraint1, constraint2)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isLength';
    const message = 'someProperty must be longer than or equal to ' + constraintToString(constraint1) + ' characters';
    return checkReturnedError(new MyClass(), ['', 'a'], validationType, message);
  });

  it('should return error object with proper data for a value that is too long', () => {
    const validationType = 'isLength';
    const message = 'someProperty must be shorter than or equal to ' + constraintToString(constraint2) + ' characters';
    return checkReturnedError(new MyClass(), ['aaaa', 'azzazza'], validationType, message);
  });

  it('should give a message, not a TypeError, for a missing value when the lower bound is null', () => {
    // A project without strict null checks can pass null as the lower bound: the test does it on purpose, which the
    // type of the parameter does not allow.
    class NoLowerBound {
      @Length(null as any, constraint2)
      someProperty: string;
    }

    const message =
      'someProperty must be longer than or equal to ' +
      constraintToString(null) +
      ' and shorter than or equal to ' +
      constraintToString(constraint2) +
      ' characters';
    return checkReturnedError(new NoLowerBound(), [undefined, null], 'isLength', message);
  });

  it('names the bound that each failing item breaks with each, whatever the size of the collection', () => {
    class Tags {
      @Length(2, 3, { each: true })
      tags: unknown;
    }
    const messagesOf = (tags: unknown): unknown =>
      validateSync(Object.assign(new Tags(), { tags }))[0]?.children?.map(item => item.constraints?.isLength);

    expect(messagesOf(['ab', 'abcdef', 'a'])).toEqual([
      'tags[1] must be shorter than or equal to 3 characters',
      'tags[2] must be longer than or equal to 2 characters',
    ]);
    expect(messagesOf(['abc', 'abc', 'abc', 'abc', 'a'])).toEqual([
      'tags[4] must be longer than or equal to 2 characters',
    ]);
    expect(messagesOf(new Set(['abcd']))).toEqual(['tags[0] must be shorter than or equal to 3 characters']);
    expect(messagesOf(new Map([['long', 'a']]))).toEqual(['tags.long must be longer than or equal to 2 characters']);
  });

  it('names both bounds for a value that is not a string, whatever its size', () => {
    class Tags {
      @Length(2, 3)
      tags: unknown;
    }
    const constraintsOf = (tags: unknown): unknown => validateSync(Object.assign(new Tags(), { tags }))[0]?.constraints;
    const both = { isLength: 'tags must be longer than or equal to 2 and shorter than or equal to 3 characters' };

    expect(constraintsOf(['a'])).toEqual(both);
    expect(constraintsOf(['a', 'b', 'c', 'd'])).toEqual(both);
    expect(constraintsOf(42)).toEqual(both);
    expect(constraintsOf(0)).toEqual(both);
    expect(constraintsOf(false)).toEqual(both);
    expect(constraintsOf(Number.NaN)).toEqual(both);
  });

  it('names the lower bound for a missing value', () => {
    class Tags {
      @Length(2, 3)
      tags: unknown;
    }
    const constraintsOf = (tags: unknown): unknown => validateSync(Object.assign(new Tags(), { tags }))[0]?.constraints;
    const tooShort = { isLength: 'tags must be longer than or equal to 2 characters' };

    expect(constraintsOf(undefined)).toEqual(tooShort);
    expect(constraintsOf(null)).toEqual(tooShort);
  });

  it('counts the characters of the message as the check does, a surrogate pair as one', () => {
    class Reaction {
      @Length(4, 6)
      emoji: string;
    }
    const smile = char(0x1f600);
    const constraintsOf = (emoji: string): unknown =>
      validateSync(Object.assign(new Reaction(), { emoji }))[0]?.constraints;

    // Three characters in six code units: too short, not out of the range.
    expect(constraintsOf(smile.repeat(3))).toEqual({ isLength: 'emoji must be longer than or equal to 4 characters' });
    expect(constraintsOf(smile.repeat(7))).toEqual({ isLength: 'emoji must be shorter than or equal to 6 characters' });
  });

  it('counts the variation selectors that follow another one (GHSA-vghf-hv5q-vc2g)', () => {
    // validator.js before 13.15.22 left every variation selector out of the length, so that this string of 101
    // characters had a length of 1.
    const padded = 'a' + char(0xfe0f).repeat(100);
    class Comment {
      @Length(1, 5)
      text: string;
    }

    expect(length(padded, 1, 5)).toBe(false);
    expect(validateSync(Object.assign(new Comment(), { text: padded }))[0]?.constraints).toEqual({
      isLength: 'text must be shorter than or equal to 5 characters',
    });
    // A character presented as an emoji by one selector still counts once.
    expect(length(char(0x2764) + char(0xfe0f), 1, 1)).toBe(true);
  });
});

describe('MinLength', () => {
  const constraint1 = 10;
  const validValues = ['helloworld', 'hello how are you'];
  const invalidValues = [null, undefined, 'hellowar', 'howareyou'];

  class MyClass {
    @MinLength(constraint1)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(minLength(value, constraint1)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(minLength(value, constraint1)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'minLength';
    const message = 'someProperty must be longer than or equal to ' + constraintToString(constraint1) + ' characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('MaxLength', () => {
  const constraint1 = 10;
  const validValues = ['hellowar', 'howareyou', 'helloworld'];
  const invalidValues = [null, undefined, 'helloworld!', 'hello how are you'];

  class MyClass {
    @MaxLength(constraint1)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(maxLength(value, constraint1)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(maxLength(value, constraint1)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'maxLength';
    const message = 'someProperty must be shorter than or equal to ' + constraintToString(constraint1) + ' characters';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('counts the variation selectors that follow another one (GHSA-vghf-hv5q-vc2g)', () => {
    const padded = 'a' + char(0xfe0f).repeat(100);

    expect(maxLength(padded, 5)).toBe(false);
    return checkInvalidValues(new MyClass(), [padded]);
  });
});

describe('Matches pattern RegExp', () => {
  const constraint = /abc/;
  const validValues = ['abc', 'abcdef', '123abc'];
  const invalidValues = [null, undefined, 'acb', 'Abc'];

  class MyClass {
    @Matches(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(matches(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(matches(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'matches';
    const message = 'someProperty must match ' + constraintToString(constraint) + ' regular expression';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('takes a frozen expression, as one of a frozen configuration is', () => {
    expect(matches('abc', Object.freeze(/b/))).toBe(true);
  });
});

describe('Matches pattern string with modifier', () => {
  const constraint = 'abc';
  const modifier = 'i';
  const validValues = ['abc', 'abcdef', '123abc', 'AbC'];
  const invalidValues = [null, undefined, 'acb'];

  class MyClass {
    @Matches(constraint, modifier)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(matches(value, constraint, modifier)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(matches(value, constraint, modifier)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'matches';
    const message = 'someProperty must match ' + constraintToString(constraint) + ' regular expression';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('Matches and NotMatches with a global, sticky or invalid pattern', () => {
  it('give the same answer on every check of a global or sticky pattern', async () => {
    class Patterns {
      @Matches('b', 'g')
      @NotMatches('d', 'g')
      global = 'abc';

      @Matches(/a/y)
      @NotMatches(/b/y)
      sticky = 'abc';
    }
    class Refused {
      @NotMatches('b', 'g')
      global = 'abc';

      @NotMatches(/a/y)
      sticky = 'abc';
    }

    for (let check = 0; check < 3; check++) {
      expect(await validate(new Patterns())).toEqual([]);
      expect(await validate(new Refused())).toHaveLength(2);
    }
    const sticky = /a/y;
    expect([matches('abc', sticky), matches('abc', sticky)]).toEqual([true, true]);
    expect([notMatches('abc', sticky), notMatches('abc', sticky)]).toEqual([false, false]);
  });

  it('use the expression that they are given, such as one of a library with an engine of its own', async () => {
    class Reversed extends RegExp {
      override exec(text: string): RegExpExecArray | null {
        return super.exec([...text].reverse().join(''));
      }
    }
    class Word {
      @Matches(new Reversed('^cba$')) text = 'abc';
    }

    expect(await validate(new Word())).toEqual([]);
  });

  it('fail when the class is defined if the pattern is invalid', () => {
    expect(() => {
      class InvalidPattern {
        @Matches('(')
        someProperty: string;
      }
      return InvalidPattern;
    }).toThrow(SyntaxError);
    expect(() => {
      class InvalidPattern {
        @NotMatches('(')
        someProperty: string;
      }
      return InvalidPattern;
    }).toThrow(SyntaxError);
  });

  it('take the validation options after the pattern, or after its modifiers', async () => {
    const message = 'no admin here';
    class Names {
      @NotMatches(/^admin/, { message }) first = 'admin';
      @NotMatches('^admin', 'i', { message }) second = 'Admin';
      @NotMatches('^admin', undefined, { message }) third = 'admin';
    }

    const errors = await validate(new Names());
    expect(errors.map(error => error.constraints)).toEqual([
      { notMatches: message },
      { notMatches: message },
      { notMatches: message },
    ]);
  });
});

describe('IsMilitaryTime', () => {
  class MyClass {
    @IsMilitaryTime()
    someProperty: string;
  }

  it('should not fail for a valid time in the format HH:MM or HHMM', () => {
    const validValues = ['10:22', '12:03', '16:32', '23:59', '00:00', '0730', '2359'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid time format', () => {
    const invalidValues = ['23:61', '25:00', '08:08 pm', '04:00am', '7:30', '730', '07:3'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '23:00 and invalid counterpart', 'at 23:00', '123:00'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should return an error message that names both formats', () => {
    return checkReturnedError(
      new MyClass(),
      ['7:30'],
      'isMilitaryTime',
      'someProperty must be a valid representation of military time in the format HH:MM or HHMM',
    );
  });
});

describe('IsTimeZone', () => {
  class MyClass {
    @IsTimeZone()
    someProperty: string;
  }

  it('should not fail for a valid IANA timezones', () => {
    const validValues = ['Asia/Kathmandu', 'America/New_York', 'Europe/Paris', 'Europe/Berlin'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid timezone format', () => {
    const invalidValues = ['Asia/Pokhara', 'America', 'New_York', '/Paris'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, 'Asia-Kathmandu'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should fail for offsets from UTC, which Node.js 22 and later take as time zones without rules', () => {
    const invalidValues = ['+01:00', '-0530', '+01', '-14:00', '+14', '+00:00', '-00:00', '0100', '01', '1', ''];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should fail for offsets written with U+2212 MINUS SIGN, which the runtime takes as offsets too', () => {
    const invalidValues = ['\u221201:00', '\u22120530', '\u221214', '\u221200:00'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('matches the names whatever their case, and takes the aliases of the IANA database', () => {
    for (const value of ['UTC', 'utc', 'europe/rome', 'EUROPE/ROME', 'Asia/Calcutta', 'Etc/GMT+1']) {
      expect(isTimeZone(value)).toBe(true);
    }
  });
});

describe('isPhoneNumber', () => {
  describe('with region', () => {
    const validValues = [
      '+41 311111111',
      '+41 31 633 60 01',
      '+41 79 4 666 666',
      '+41 75 416 20 30',
      '+41 (0)311111111',
      '+41 (0)31 633 60 01',
      '+41 (0)79 4 666 666',
      '+41 (0)75 416 20 30',
    ];
    const invalidValues = [undefined, null, 'asdf', '1'];

    class MyClass {
      @IsPhoneNumber('CH')
      someProperty: string;
    }

    it('should not fail if validator.validate said that its valid', () => {
      return checkValidValues(new MyClass(), validValues);
    });

    it('should fail if validator.validate said that its invalid', () => {
      return checkInvalidValues(new MyClass(), invalidValues);
    });
  });

  describe('no region', () => {
    const validValues = [
      '+41 311111111',
      '+41 31 633 60 01',
      '+41 79 4 666 666',
      '+41 75 416 20 30',
      '+41 (0)311111111',
      '+41 (0)31 633 60 01',
      '+41 (0)79 4 666 666',
      '+41 (0)75 416 20 30',
      '+49 9072 1111',
    ];
    const invalidValues = [
      '0311111111',
      '031 633 60 01',
      '079 4 666 666',
      '075 416 20 30',
      undefined,
      null,
      'asdf',
      '1',
    ];

    class MyClass {
      // A project without strict null checks can pass null for the region: the test does it on purpose, which the type
      // of the parameter does not allow.
      @IsPhoneNumber(null as any)
      someProperty: string;
    }

    it('should not fail if validator.validate said that its valid', () => {
      return checkValidValues(new MyClass(), validValues);
    });

    it('should fail if validator.validate said that its invalid', () => {
      return checkInvalidValues(new MyClass(), invalidValues);
    });
  });

  describe('a list of regions', () => {
    class MyClass {
      @IsPhoneNumber(['US', 'PR'])
      someProperty: string;
    }

    it('should pass the numbers of any of them, with or without the calling code', () => {
      return checkValidValues(new MyClass(), ['+1 213 373 4253', '+1 787 234 5678', '(787) 234-5678', '213 373 4253']);
    });

    it('should fail for the numbers of other regions, and for values that are no number', () => {
      const invalidValues = ['+1 416 234 5678', '416 234 5678', '+39 347 123 4567', 'asdf', undefined, null];
      const message = 'someProperty must be a valid phone number';
      return checkReturnedError(new MyClass(), invalidValues, 'isPhoneNumber', message);
    });

    it('should fail when the class is defined if the list is empty, which no number could match', () => {
      expect(() => IsPhoneNumber([])).toThrow(
        new TypeError('@IsPhoneNumber() takes a region, or a list of at least one.'),
      );
    });
  });
});

describe('IsISO31661Alpha2', () => {
  class MyClass {
    @IsISO31661Alpha2()
    someProperty: string;
  }

  it('should not fail for a valid ISO31661 Alpha2 code', () => {
    const validValues = ['AD', 'AE', 'AF', 'AG'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '', 'AFR'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });
});

describe('IsISO31661Alpha3', () => {
  class MyClass {
    @IsISO31661Alpha3()
    someProperty: string;
  }

  it('should not fail for a valid ISO31661 Alpha3 code', () => {
    const validValues = ['ABW', 'HND', 'KHM', 'RWA'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '', 'FR', 'fR', 'GB', 'PT', 'CM', 'JP', 'PM', 'ZW'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });
});

describe('IsISO31661Numeric', () => {
  class MyClass {
    @IsISO31661Numeric()
    someProperty: string;
  }

  it('should not fail for a valid ISO 3166-1 numeric country code', () => {
    const validValues = ['056', '208', '276', '528', '804'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '', 'NL', 'NLD', '42', '000', '999'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });
});

describe('isHash', () => {
  function testHash(algorithm: ValidatorJS.HashAlgorithm, validValues: any[], invalidValues: any[]): void {
    class MyClass {
      @IsHash(algorithm)
      someProperty: string;
    }

    it('should not fail if validator.validate said that its valid', () => {
      return checkValidValues(new MyClass(), validValues);
    });

    it('should fail if validator.validate said that its invalid', () => {
      return checkInvalidValues(new MyClass(), invalidValues);
    });

    it('should not fail if method in validator said that its valid', () => {
      validValues.forEach(value => expect(isHash(value, algorithm)).toBeTruthy());
    });

    it('should fail if method in validator said that its invalid', () => {
      invalidValues.forEach(value => expect(isHash(value, algorithm)).toBeFalsy());
    });

    it('should return error object with proper data', () => {
      const validationType = 'isHash';
      const message = `someProperty must be a hash of type ${algorithm}`;
      return checkReturnedError(new MyClass(), invalidValues, validationType, message);
    });
  }

  for (const algorithm of ['md5', 'md4', 'ripemd128', 'tiger128']) {
    const validValues = [
      'd94f3f016ae679c3008de268209132f2',
      '751adbc511ccbe8edf23d486fa4581cd',
      '88dae00e614d8f24cfd5a8b3f8002e93',
      '0bf1c35032a71a14c2f719e5a14c1e96',
    ];
    const invalidValues = [
      undefined,
      null,
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
      'KYT0bf1c35032a71a14c2f719e5a1',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['crc32', 'crc32b']) {
    const validValues = ['d94f3f01', '751adbc5', '88dae00e', '0bf1c350'];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'q94375dj93458w34',
      'q943',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['sha1', 'tiger160', 'ripemd160']) {
    const validValues = [
      '3ca25ae354e192b26879f651a51d92aa8a34d8d3',
      'aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d',
      'beb8c3f30da46be179b8df5f5ecb5e4b10508230',
      'efd5d3b190e893ed317f38da2420d63b7ae0d5ed',
    ];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'KYT0bf1c35032a71a14c2f719e5a14c1dsjkjkjkjkkjk',
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['sha256']) {
    const validValues = [
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
      '1d996e033d612d9af2b44b70061ee0e868bfd14c2dd90b129e1edeb7953e7985',
      '80f70bfeaed5886e33536bcfa8c05c60afef5a0e48f699a7912d5e399cdcc441',
      '579282cfb65ca1f109b78536effaf621b853c9f7079664a3fbe2b519f435898c',
    ];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'KYT0bf1c35032a71a14c2f719e5a14c1dsjkjkjkjkkjk',
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['sha384']) {
    const validValues = [
      '3fed1f814d28dc5d63e313f8a601ecc4836d1662a19365cbdcf6870f6b56388850b58043f7ebf2418abb8f39c3a42e31',
      'b330f4e575db6e73500bd3b805db1a84b5a034e5d21f0041d91eec85af1dfcb13e40bb1c4d36a72487e048ac6af74b58',
      'bf547c3fc5841a377eb1519c2890344dbab15c40ae4150b4b34443d2212e5b04aa9d58865bf03d8ae27840fef430b891',
      'fc09a3d11368386530f985dacddd026ae1e44e0e297c805c3429d50744e6237eb4417c20ffca8807b071823af13a3f65',
    ];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'KYT0bf1c35032a71a14c2f719e5a14c1dsjkjkjkjkkjk',
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['sha512']) {
    const validValues = [
      '9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca72323c3d99ba5c11d7c7acc6e14b8c5da0c4663475c2e5c3adef46f73bcdec043',
      '83c586381bf5ba94c8d9ba8b6b92beb0997d76c257708742a6c26d1b7cbb9269af92d527419d5b8475f2bb6686d2f92a6649b7f174c1d8306eb335e585ab5049',
      '45bc5fa8cb45ee408c04b6269e9f1e1c17090c5ce26ffeeda2af097735b29953ce547e40ff3ad0d120e5361cc5f9cee35ea91ecd4077f3f589b4d439168f91b9',
      '432ac3d29e4f18c7f604f7c3c96369a6c5c61fc09bf77880548239baffd61636d42ed374f41c261e424d20d98e320e812a6d52865be059745fdb2cb20acff0ab',
    ];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'KYT0bf1c35032a71a14c2f719e5a14c1dsjkjkjkjkkjk',
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }

  for (const algorithm of ['tiger192']) {
    const validValues = [
      '6281a1f098c5e7290927ed09150d43ff3990a0fe1a48267c',
      '56268f7bc269cf1bc83d3ce42e07a85632394737918f4760',
      '46fc0125a148788a3ac1d649566fc04eb84a746f1a6e4fa7',
      '7731ea1621ae99ea3197b94583d034fdbaa4dce31a67404a',
    ];
    const invalidValues = [
      undefined,
      null,
      'KYT0bf1c35032a71a14c2f719e5a14c1',
      'KYT0bf1c35032a71a14c2f719e5a14c1dsjkjkjkjkkjk',
      'q94375dj93458w34',
      '39485729348',
      '%&FHKJFvk',
    ];

    testHash(algorithm as ValidatorJS.HashAlgorithm, validValues, invalidValues);
  }
});

describe('IsISSN', () => {
  const validValues = ['0378-5955', '0000-0000', '2434-561X', '2434-561x', '01896016', '20905076'];
  const invalidValues = [
    null,
    undefined,
    '0378-5954',
    '0000-0001',
    '0378-123',
    '037-1234',
    '0',
    '2434-561c',
    '1684-5370',
    '19960791',
    '',
  ];

  class MyClass {
    @IsISSN()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISSN(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISSN(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isISSN';
    const message = 'someProperty must be a ISSN';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISSN with options', () => {
  const options = { case_sensitive: true, require_hyphen: true };
  const validValues = ['2434-561X', '0378-5955'];
  const invalidValues = [null, undefined, '2434-561x', '2434561X', '2434561x', '03785955'];

  class MyClass {
    @IsISSN(options)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isISSN(value, options)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isISSN(value, options)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isISSN';
    const message = 'someProperty must be a ISSN';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('ArrayContains', () => {
  const constraint = ['superman'];
  const validValues = [
    ['world', 'hello', 'superman'],
    ['world', 'superman', 'hello'],
    ['superman', 'world', 'hello'],
  ];
  const invalidValues = [null, undefined, ['world', 'hello']];

  class MyClass {
    @ArrayContains(constraint)
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayContains(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayContains(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayContains';
    const message = 'someProperty must contain ' + constraintToString(constraint) + ' values';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('finds NaN in the array', async () => {
    class ContainsNaN {
      @ArrayContains([NaN])
      someProperty: number[];
    }

    expect(arrayContains([1, NaN], [NaN])).toBe(true);
    await checkValidValues(new ContainsNaN(), [[1, NaN]]);
  });

  it('asks for all the values, not for some of them', () => {
    expect(arrayContains([1, 3], [1, 2])).toBe(false);
  });
});

describe('ArrayNotContains', () => {
  const constraint = ['superman'];
  const validValues = [['world', 'hello']];
  const invalidValues = [
    null,
    undefined,
    ['world', 'hello', 'superman'],
    ['world', 'superman', 'hello'],
    ['superman', 'world', 'hello'],
  ];

  class MyClass {
    @ArrayNotContains(constraint)
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayNotContains(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayNotContains(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayNotContains';
    const message = 'someProperty should not contain ' + constraintToString(constraint) + ' values';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('finds NaN in the array', async () => {
    class WithoutNaN {
      @ArrayNotContains([NaN])
      someProperty: number[];
    }

    expect(arrayNotContains([1, NaN], [NaN])).toBe(false);
    await checkInvalidValues(new WithoutNaN(), [[1, NaN]]);
  });

  it('refuses an array with one of the values', () => {
    expect(arrayNotContains([1, 3], [1, 2])).toBe(false);
  });
});

describe('ArrayNotEmpty', () => {
  const validValues = [
    [0],
    [''],
    [null],
    [undefined],
    [false],
    ['world', 'hello', 'superman'],
    ['world', 'superman', 'hello'],
    ['superman', 'world', 'hello'],
  ];
  const invalidValues: any[] = [null, undefined, []];

  class MyClass {
    @ArrayNotEmpty()
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayNotEmpty(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayNotEmpty(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayNotEmpty';
    const message = 'someProperty should not be empty';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('ArrayMinSize', () => {
  const constraint = 2;
  const validValues = [['world', 'hello']];
  const invalidValues = [null, undefined, ['hi']];

  class MyClass {
    @ArrayMinSize(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayMinSize(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayMinSize(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayMinSize';
    const message = 'someProperty must contain at least ' + constraintToString(constraint) + ' elements';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('ArrayMaxSize', () => {
  const constraint = 2;
  const validValues = [['world', 'hello']];
  const invalidValues = [null, undefined, ['hi', 'hello', 'javascript']];

  class MyClass {
    @ArrayMaxSize(constraint)
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayMaxSize(value, constraint)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayMaxSize(value, constraint)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayMaxSize';
    const message = 'someProperty must contain no more than ' + constraintToString(constraint) + ' elements';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('ArrayUnique', () => {
  const validValues = [
    ['world', 'hello', 'superman'],
    ['world', 'superman', 'hello'],
    ['superman', 'world', 'hello'],
    ['1', '2', null, undefined],
  ];
  const invalidValues: any[] = [
    null,
    undefined,
    ['world', 'hello', 'hello'],
    ['world', 'hello', 'world'],
    ['1', '1', '1'],
  ];

  class MyClass {
    @ArrayUnique()
    someProperty: string[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayUnique(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayUnique(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayUnique';
    const message = "All someProperty's elements must be unique";
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('counts NaN once, as it counts any other value', async () => {
    expect(arrayUnique([NaN])).toBe(true);
    expect(arrayUnique([1, NaN])).toBe(true);
    expect(arrayUnique([NaN, NaN])).toBe(false);
    await checkValidValues(new MyClass(), [[NaN], [1, NaN]]);
    await checkInvalidValues(new MyClass(), [[NaN, NaN]]);
  });
});

describe('ArrayUnique with identifier', () => {
  const identifier = (o: { name: unknown }) => o.name;
  const validValues = [
    ['world', 'hello', 'superman'],
    ['world', 'superman', 'hello'],
    ['superman', 'world', 'hello'],
    ['1', '2', null, undefined],
  ].map(list => list.map(name => ({ name })));
  const invalidValues: any[] = [
    null,
    undefined,
    ['world', 'hello', 'hello'],
    ['world', 'hello', 'world'],
    ['1', '1', '1'],
  ].map(list => list?.map(name => (name != null ? { name } : name)));

  class MyClass {
    @ArrayUnique(identifier)
    someProperty: { name: string }[];
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(arrayUnique(value, identifier)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(arrayUnique(value, identifier)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'arrayUnique';
    const message = "All someProperty's elements must be unique";
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });

  it('compares the null and undefined items themselves, without calling the identifier on them', () => {
    expect(arrayUnique([{ name: 'a' }, null, undefined], identifier)).toBe(true);
    expect(arrayUnique([{ name: 'a' }, null, null], identifier)).toBe(false);
  });
});

describe('isInstance', () => {
  class MySubClass {
    // Empty
  }

  class WrongSubClass {
    // Empty
  }

  class MyClass {
    @IsInstance(MySubClass)
    someProperty: MySubClass;
  }

  const validValues = [new MySubClass()];
  const invalidValues = [null, undefined, 15, 'something', new WrongSubClass(), (): null => null];

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isInstance(value, MySubClass)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isInstance(value, MySubClass)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isInstance';
    const message = 'someProperty must be an instance of MySubClass';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsStrongPassword', () => {
  class MyClass {
    @IsStrongPassword()
    someProperty: string;
  }

  const validValues = ['Abcdef1!'];
  const invalidValues = [null, undefined, 'Abcde1!', 'abcdef1!', 'ABCDEF1!', 'Abcdefg!', 'Abcdefg1'];

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isStrongPassword(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isStrongPassword(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isStrongPassword';
    const message = 'someProperty is not strong enough';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsStrongPassword with options', () => {
  const options: IsStrongPasswordOptions = {
    minLength: 12,
    minLowercase: 2,
    minUppercase: 2,
    minNumbers: 2,
    minSymbols: 2,
  };

  class MyClass {
    @IsStrongPassword(options)
    someProperty: string;
  }

  const validValues = ['ABcdefgh12!#'];
  const invalidValues = [
    null,
    undefined,
    'ABcdefg12!#',
    'Abcdefgh12!#',
    'ABcDEFGH12!#',
    'ABcdefghi1!#',
    'ABcdefghi12!',
  ];

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isStrongPassword(value, options)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isStrongPassword(value, options)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isStrongPassword';
    const message = 'someProperty is not strong enough';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsBase58', () => {
  const validValues = ['4Fcj4ooZqEQiyH68xykKJFnwZbePBCxgTjwQVtce1VyS'];
  const invalidValues = [null, undefined, 'my*name-isKinggodHoon'];

  class MyClass {
    @IsBase58()
    someProperty: string;
  }

  it('should not fail if validator.validate said that its valid', () => {
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail if validator.validate said that its invalid', () => {
    return checkInvalidValues(new MyClass(), invalidValues);
  });

  it('should not fail if method in validator said that its valid', () => {
    validValues.forEach(value => expect(isBase58(value)).toBeTruthy());
  });

  it('should fail if method in validator said that its invalid', () => {
    invalidValues.forEach(value => expect(isBase58(value)).toBeFalsy());
  });

  it('should return error object with proper data', () => {
    const validationType = 'isBase58';
    const message = 'someProperty must be base58 encoded';
    return checkReturnedError(new MyClass(), invalidValues, validationType, message);
  });
});

describe('IsISO4217', () => {
  class MyClass {
    @IsISO4217CurrencyCode()
    someProperty: string;
  }

  it('should not fail for a valid ISO4217 code', () => {
    const validValues = ['EUR', 'USD', 'BDT', 'LRD'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '', 'USS'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });
});

describe('IsISO6391', () => {
  class MyClass {
    @IsISO6391()
    someProperty: string;
  }

  it('should not fail for a valid ISO 639-1 language code', () => {
    const validValues = ['de', 'en', 'eo', 'fy', 'nl'];
    return checkValidValues(new MyClass(), validValues);
  });

  it('should fail for invalid values', () => {
    const invalidValues = [undefined, null, '', 'FR', 'xx', 'tok'];
    return checkInvalidValues(new MyClass(), invalidValues);
  });
});

/** A rule of a check of validator.js, and the values that its decorator and its function must tell apart. */
interface CheckCase {
  decorator: MemberDecorator;
  check: (value: unknown) => boolean;
  valid: string[];
  invalid: string[];
  /** The key and the message of its failures. */
  error: [key: string, message: string];
}

const checkCases: Record<string, CheckCase> = {
  // The options of the checks.
  '@IsHexColor({ require_hashtag: true })': {
    decorator: IsHexColor({ require_hashtag: true }),
    check: value => isHexColor(value, { require_hashtag: true }),
    valid: ['#ff0034', '#fff', '#FFFF', '#ff0034aa'],
    invalid: ['ff0034', 'fff', '#ff', '#xxxx'],
    error: ['isHexColor', 'someProperty must be a hexadecimal color that starts with #'],
  },
  '@IsHexColor({ require_hashtag: false })': {
    decorator: IsHexColor({ require_hashtag: false }),
    check: value => isHexColor(value, { require_hashtag: false }),
    valid: ['#ff0034', 'ff0034'],
    invalid: ['#ff'],
    error: ['isHexColor', 'someProperty must be a hexadecimal color'],
  },
  '@IsJSON({ allow_primitives: true })': {
    decorator: IsJSON({ allow_primitives: true }),
    check: value => isJSON(value, { allow_primitives: true }),
    valid: ['{"a":1}', '[]', 'true', 'false', 'null'],
    invalid: ['1', '"a"', 'a', ''],
    error: ['isJson', 'someProperty must be a json string'],
  },
  '@IsJSON({ allow_any_value: true })': {
    decorator: IsJSON({ allow_any_value: true }),
    check: value => isJSON(value, { allow_any_value: true }),
    valid: ['{"a":1}', '[]', 'true', 'null', '1', '"a"'],
    invalid: ['a', '{a:1}', ''],
    error: ['isJson', 'someProperty must be a json string'],
  },
  '@IsBase32({ crockford: true })': {
    decorator: IsBase32({ crockford: true }),
    check: value => isBase32(value, { crockford: true }),
    valid: ['91JPRV3F41BPYWKCCGGG', '0'],
    invalid: ['91JPRV3F41BPYWKCCGGI', 'L', 'O', 'U', 'abc', 'ZG======', ''],
    error: ['isBase32', 'someProperty must be base32 encoded'],
  },
  "@IsCreditCard({ provider: 'visa' })": {
    decorator: IsCreditCard({ provider: 'visa' }),
    check: value => isCreditCard(value, { provider: 'visa' }),
    valid: ['4716461583322103', '4716-2210-5188-5662'],
    invalid: ['375556917985515', '5398228707871527'],
    error: ['isCreditCard', 'someProperty must be a credit card'],
  },
  '@IsRgbColor()': {
    decorator: IsRgbColor(),
    check: isRgbColor,
    valid: ['rgb(5,5,5)', 'rgb(5%,5%,5%)', 'rgba(5%,5%,5%,.3)'],
    invalid: ['rgb(5, 5, 5)', 'rgb(5,5%,5)', '#fff'],
    error: ['isRgbColor', 'someProperty must be RGB color'],
  },
  '@IsRgbColor({ includePercentValues: false })': {
    decorator: IsRgbColor({ includePercentValues: false }),
    check: value => isRgbColor(value, { includePercentValues: false }),
    valid: ['rgb(5,5,5)', 'rgba(5,5,5,.3)'],
    invalid: ['rgb(5%,5%,5%)', 'rgb(5, 5, 5)'],
    error: ['isRgbColor', 'someProperty must be RGB color'],
  },
  '@IsRgbColor({ allowSpaces: true })': {
    decorator: IsRgbColor({ allowSpaces: true }),
    check: value => isRgbColor(value, { allowSpaces: true }),
    valid: ['rgb(5,5,5)', 'rgb(5, 5, 5)', 'rgb(5%, 5%, 5%)'],
    invalid: ['rgb(5 5 5)', 'rgb(5)'],
    error: ['isRgbColor', 'someProperty must be RGB color'],
  },
  "@IsAlpha('it-IT', { ignore: ' -' })": {
    decorator: IsAlpha('it-IT', { ignore: ' -' }),
    check: value => isAlpha(value, 'it-IT', { ignore: ' -' }),
    valid: ['caffè ristretto', 'a-b', 'ab'],
    invalid: ['a1', 'a_b', ' '],
    error: ['isAlpha', 'someProperty must contain only letters (a-zA-Z)'],
  },
  '@IsAlpha(undefined, { ignore: /[ -]/g })': {
    decorator: IsAlpha(undefined, { ignore: /[ -]/g }),
    check: value => isAlpha(value, undefined, { ignore: /[ -]/g }),
    valid: ['Ada King-Lovelace'],
    invalid: ['caffè', 'Ada1'],
    error: ['isAlpha', 'someProperty must contain only letters (a-zA-Z)'],
  },
  "@IsAlphanumeric('en-US', { ignore: ' -' })": {
    decorator: IsAlphanumeric('en-US', { ignore: ' -' }),
    check: value => isAlphanumeric(value, 'en-US', { ignore: ' -' }),
    valid: ['room 12-b', '12'],
    invalid: ['room_12', 'caffè 12'],
    error: ['isAlphanumeric', 'someProperty must contain only letters and numbers'],
  },
  "@IsMobilePhone(['it-IT', 'fr-FR'])": {
    decorator: IsMobilePhone(['it-IT', 'fr-FR']),
    check: value => isMobilePhone(value, ['it-IT', 'fr-FR']),
    valid: ['3471234567', '+39 3471234567', '0612345678', '+33612345678'],
    invalid: ['+14155552671', '12345'],
    error: ['isMobilePhone', 'someProperty must be a phone number'],
  },
  "@IsMobilePhone(['it-IT', 'fr-FR'], { strictMode: true })": {
    decorator: IsMobilePhone(['it-IT', 'fr-FR'], { strictMode: true }),
    check: value => isMobilePhone(value, ['it-IT', 'fr-FR'], { strictMode: true }),
    valid: ['+393471234567', '+33612345678'],
    invalid: ['3471234567', '0612345678', '+14155552671'],
    error: ['isMobilePhone', 'someProperty must be a phone number'],
  },
  "@IsMobilePhone('any')": {
    decorator: IsMobilePhone('any'),
    check: value => isMobilePhone(value, 'any'),
    valid: ['+14155552671', '+393471234567'],
    invalid: ['12345'],
    error: ['isMobilePhone', 'someProperty must be a phone number'],
  },

  // The opposite of @Matches().
  '@NotMatches(/^admin/i)': {
    decorator: NotMatches(/^admin/i),
    check: value => notMatches(value, /^admin/i),
    valid: ['ada', 'the admin', ''],
    invalid: ['admin', 'Administrator'],
    error: ['notMatches', 'someProperty must not match /^admin/i regular expression'],
  },
  "@NotMatches('^admin', 'i')": {
    decorator: NotMatches('^admin', 'i'),
    check: value => notMatches(value, '^admin', 'i'),
    valid: ['ada', 'the admin'],
    invalid: ['admin', 'Administrator'],
    error: ['notMatches', 'someProperty must not match ^admin regular expression'],
  },
  "@NotMatches('^admin')": {
    decorator: NotMatches('^admin'),
    check: value => notMatches(value, '^admin'),
    valid: ['ada', 'Administrator'],
    invalid: ['admin'],
    error: ['notMatches', 'someProperty must not match ^admin regular expression'],
  },

  // The other checks of validator.js.
  '@IsIPRange()': {
    decorator: IsIPRange(),
    check: isIPRange,
    valid: ['10.0.0.0/8', '192.168.1.1/32', '0.0.0.0/0', '2001:db8::/32', '::1/128'],
    invalid: ['10.0.0.0', '10.0.0.0/', '10.0.0.0/33', '10.0.0.0/08', '10.0.0.0/8/8', '10.0.0/8', '2001:db8::/129'],
    error: ['isIPRange', 'someProperty must be an ip range in CIDR notation'],
  },
  '@IsIPRange(4)': {
    decorator: IsIPRange(4),
    check: value => isIPRange(value, 4),
    valid: ['10.0.0.0/8'],
    invalid: ['2001:db8::/32', '10.0.0.0/33'],
    error: ['isIPRange', 'someProperty must be an ip range in CIDR notation'],
  },
  "@IsIPRange('6')": {
    decorator: IsIPRange('6'),
    check: value => isIPRange(value, '6'),
    valid: ['2001:db8::/32', '::/0'],
    invalid: ['10.0.0.0/8', '2001:db8::/129'],
    error: ['isIPRange', 'someProperty must be an ip range in CIDR notation'],
  },
  '@IsSlug()': {
    decorator: IsSlug(),
    check: isSlug,
    valid: ['my-first-post', 'post_2', 'a-b_c', 'a', '0'],
    invalid: ['My-post', '-post', 'post-', '_a', 'my--post', 'my-_post', 'my post', 'my.post', 'caffè', ''],
    error: ['isSlug', 'someProperty must be a slug, such as my-first-post'],
  },
  '@IsLuhnNumber()': {
    decorator: IsLuhnNumber(),
    check: isLuhnNumber,
    valid: ['79927398713', '4242 4242 4242 4242', '4242-4242-4242-4242', '0'],
    invalid: ['79927398710', '7992739871a', '7992_7398713', ''],
    error: ['isLuhnNumber', 'someProperty must be a number with a valid Luhn check digit'],
  },
  "@IsVAT('PT')": {
    decorator: IsVAT('PT'),
    check: value => isVAT(value, 'PT'),
    valid: ['PT501964843', '501964843'],
    // The check digit of the first is wrong, and the second is that of another country.
    invalid: ['PT501964842', 'DE136695976', '50196484'],
    error: ['isVAT', 'someProperty must be a VAT number of PT'],
  },
  "@IsVAT('FR')": {
    decorator: IsVAT('FR'),
    check: value => isVAT(value, 'FR'),
    valid: ['FRAA123456789'],
    invalid: ['AA123456789'],
    error: ['isVAT', 'someProperty must be a VAT number of FR'],
  },
  "@IsVAT('GB')": {
    decorator: IsVAT('GB'),
    check: value => isVAT(value, 'GB'),
    valid: ['GB980 7806 84'],
    invalid: ['980 7806 84'],
    error: ['isVAT', 'someProperty must be a VAT number of GB'],
  },
  '@IsIMEI()': {
    decorator: IsIMEI(),
    check: isIMEI,
    valid: ['490154203237518'],
    invalid: ['490154203237519', '49-015420-323751-8', '4901542032375181'],
    error: ['isIMEI', 'someProperty must be an IMEI'],
  },
  '@IsIMEI({ allow_hyphens: true })': {
    decorator: IsIMEI({ allow_hyphens: true }),
    check: value => isIMEI(value, { allow_hyphens: true }),
    valid: ['49-015420-323751-8'],
    invalid: ['490154203237518', '49-015420-323751-9'],
    error: ['isIMEI', 'someProperty must be an IMEI'],
  },
  '@IsULID()': {
    decorator: IsULID(),
    check: isULID,
    valid: ['01ARZ3NDEKTSV4RRFFQ69G5FAV', '01arz3ndektsv4rrffq69g5fav'],
    invalid: ['81ARZ3NDEKTSV4RRFFQ69G5FAV', '01ARZ3NDEKTSV4RRFFQ69G5FA', '01ARZ3NDEKTSV4RRFFQ69G5FAI'],
    error: ['isULID', 'someProperty must be a ULID'],
  },
  '@IsTime()': {
    decorator: IsTime(),
    check: isTime,
    valid: ['09:05', '9:05', '00:00', '23:59'],
    invalid: ['24:00', '9:5', '21:60', '21:05:30', '9:05 AM', '21.05'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM'],
  },
  "@IsTime({ mode: 'withSeconds' })": {
    decorator: IsTime({ mode: 'withSeconds' }),
    check: value => isTime(value, { mode: 'withSeconds' }),
    valid: ['21:05:30', '9:05:30'],
    invalid: ['21:05', '21:05:60'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM:SS'],
  },
  "@IsTime({ mode: 'withOptionalSeconds' })": {
    decorator: IsTime({ mode: 'withOptionalSeconds' }),
    check: value => isTime(value, { mode: 'withOptionalSeconds' }),
    valid: ['21:05', '21:05:30'],
    invalid: ['21:05:60', '21:05:'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM or HH:MM:SS'],
  },
  "@IsTime({ hourFormat: 'hour12' })": {
    decorator: IsTime({ hourFormat: 'hour12' }),
    check: value => isTime(value, { hourFormat: 'hour12' }),
    valid: ['9:05 AM', '09:05 PM', '12:00 AM'],
    invalid: ['9:05', '0:05 AM', '13:05 PM', '9:05am', '9:05:30 AM'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM AM/PM'],
  },
  "@IsTime({ hourFormat: 'hour12', mode: 'withSeconds' })": {
    decorator: IsTime({ hourFormat: 'hour12', mode: 'withSeconds' }),
    check: value => isTime(value, { hourFormat: 'hour12', mode: 'withSeconds' }),
    valid: ['9:05:30 AM'],
    invalid: ['9:05 AM', '21:05:30'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM:SS AM/PM'],
  },
  "@IsTime({ hourFormat: 'hour12', mode: 'withOptionalSeconds' })": {
    decorator: IsTime({ hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
    check: value => isTime(value, { hourFormat: 'hour12', mode: 'withOptionalSeconds' }),
    valid: ['9:05 AM', '9:05:30 PM'],
    invalid: ['9:05', '21:05:30'],
    error: ['isTime', 'someProperty must be a time in the format HH:MM AM/PM or HH:MM:SS AM/PM'],
  },
  '@IsISO15924()': {
    decorator: IsISO15924(),
    check: isISO15924,
    valid: ['Latn', 'Cyrl', 'Zxxx'],
    invalid: ['latn', 'LATN', 'Abcd', 'Lat'],
    error: ['isISO15924', 'someProperty must be an ISO 15924 script code'],
  },
  '@IsAbaRouting()': {
    decorator: IsAbaRouting(),
    check: isAbaRouting,
    valid: ['322070381', '011000015'],
    invalid: ['322070382', '32207038', '3220703811', '32207038a'],
    error: ['isAbaRouting', 'someProperty must be an ABA routing number'],
  },
  '@IsMailtoURI()': {
    decorator: IsMailtoURI(),
    check: isMailtoURI,
    valid: [
      'mailto:ada@example.com',
      'mailto:ada@example.com,grace@example.com',
      'mailto:ada@example.com?subject=Hello&cc=grace@example.com',
      'mailto:',
    ],
    invalid: ['ada@example.com', 'mailto:ada', 'mailto:ada@example.com?cc=grace', 'mailto:ada@example.com?color=red'],
    error: ['isMailtoURI', 'someProperty must be a mailto URI'],
  },
  "@IsMailtoURI({ host_whitelist: ['example.com'] })": {
    decorator: IsMailtoURI({ host_whitelist: ['example.com'] }),
    check: value => isMailtoURI(value, { host_whitelist: ['example.com'] }),
    valid: ['mailto:ada@example.com'],
    invalid: ['mailto:ada@example.org'],
    error: ['isMailtoURI', 'someProperty must be a mailto URI'],
  },
};

describe.each(Object.entries(checkCases))('%s', (_name, { decorator, check, valid, invalid, error }) => {
  const notStrings = [undefined, null, 5, true, {}, ['a'], new String(valid[0])];

  class MyClass {
    @decorator
    someProperty: unknown;
  }

  it('should pass the valid values, and no value that is not a string', async () => {
    await checkValidValues(new MyClass(), valid);
    await checkReturnedError(new MyClass(), [...invalid, ...notStrings], ...error);
  });

  it('should answer as the decorator in the function', () => {
    expect(valid.filter(value => !check(value))).toEqual([]);
    expect([...invalid, ...notStrings].filter(value => check(value))).toEqual([]);
  });
});

describe('the options of the decorators', () => {
  const hex = { require_hashtag: true };
  const json = { allow_any_value: true };
  const base32 = { crockford: true };
  const card = { provider: 'visa' } as const;
  const rgb = { allowSpaces: true };
  const ignore = { ignore: ' ' };
  const locales: ('it-IT' | 'fr-FR')[] = ['it-IT', 'fr-FR'];
  const strict = { strictMode: true };
  const iban: { whitelist: 'IT'[] } = { whitelist: ['IT'] };
  const imei = { allow_hyphens: true };
  const time = { mode: 'withSeconds' } as const;
  const email = { require_tld: false };
  const pattern = /^admin/;

  it.each<[name: string, decorator: MemberDecorator, constraints: unknown[]]>([
    ['IsHexColor', IsHexColor(hex), [hex]],
    ['IsJSON', IsJSON(json), [json]],
    ['IsBase32', IsBase32(base32), [base32]],
    ['IsCreditCard', IsCreditCard(card), [card]],
    ['IsRgbColor', IsRgbColor(rgb), [rgb]],
    ['IsAlpha', IsAlpha('it-IT', ignore), ['it-IT', ignore]],
    ['IsAlphanumeric', IsAlphanumeric('it-IT', ignore), ['it-IT', ignore]],
    ['IsMobilePhone', IsMobilePhone(locales, strict), [locales, strict]],
    ['IsIBAN', IsIBAN(iban), [iban]],
    ['IsIPRange', IsIPRange(4), [4]],
    ['IsVAT', IsVAT('IT'), ['IT']],
    ['IsIMEI', IsIMEI(imei), [imei]],
    ['IsTime', IsTime(time), [time]],
    ['IsMailtoURI', IsMailtoURI(email), [email]],
    ['NotMatches', NotMatches(pattern), [pattern, undefined]],
    ['NotMatches with modifiers', NotMatches('^admin', 'i'), ['^admin', 'i']],
  ])('are the constraints of the rule of %s, for its messages and the converters', (_name, decorator, constraints) => {
    class MyClass {
      @decorator
      someProperty: unknown;
    }

    const [rule] = getMetadataStorage().getTargetValidationMetadatas(MyClass, false, false);
    expect(rule?.constraints).toHaveLength(constraints.length);
    constraints.forEach((constraint, index) => {
      expect(rule?.constraints[index]).toBe(constraint);
    });
  });

  it('must be an object for IsRgbColor, where false would mean the default options', () => {
    // A boolean on purpose, which the type of the parameter does not allow.
    expect(() => IsRgbColor(false as any)).toThrow(
      new TypeError('@IsRgbColor() takes options, such as { includePercentValues: false }.'),
    );
    expect(() => isRgbColor('rgb(5,5,5)', false as any)).toThrow(
      new TypeError('isRgbColor() takes options, such as { includePercentValues: false }.'),
    );
  });

  it.each<[string, (options: any) => unknown]>([
    ['@IsHexColor()', options => IsHexColor(options)],
    ['@IsJSON()', options => IsJSON(options)],
    ['@IsBase32()', options => IsBase32(options)],
    ['@IsCreditCard()', options => IsCreditCard(options)],
    ['@IsRgbColor()', options => IsRgbColor(options)],
    ['@IsAlpha()', options => IsAlpha('it-IT', options)],
    ['@IsAlphanumeric()', options => IsAlphanumeric('it-IT', options)],
  ])('must not be the validation options for %s, which would lose them', (decorator, make) => {
    for (const option of ['message', 'each', 'groups', 'always', 'context', 'validateIf']) {
      expect(() => make({ [option]: undefined })).toThrow(
        new TypeError(`${decorator} takes the ${option} option in its last argument, after the options of the check.`),
      );
    }
    expect(() => make({})).not.toThrow();
  });

  it.each<[string, string | undefined, (locale: any) => unknown]>([
    ['@IsVAT()', 'XX', IsVAT],
    ['@IsVAT()', undefined, IsVAT],
    ['@IsTaxId()', 'zz', IsTaxId],
    ['@IsAlpha()', 'es-AR', IsAlpha],
    ['@IsAlphanumeric()', 'es-AR', IsAlphanumeric],
    ['@IsPostalCode()', 'ZZ', IsPostalCode],
    ['@IsIdentityCard()', 'ZZ', IsIdentityCard],
    ['@IsMobilePhone()', 'xx-XX', IsMobilePhone],
    ['@IsMobilePhone()', 'xx-XX', locale => IsMobilePhone(['it-IT', locale])],
    ['@IsDecimal()', 'xx-XX', locale => IsDecimal({ locale })],
    ['@IsNumberString()', 'es-AR', locale => IsNumberString({ locale })],
  ])('must be a locale or a country that validator.js knows for %s, not %s', (decorator, locale, make) => {
    const given = locale === undefined ? 'undefined' : `'${locale}'`;
    expect(() => make(locale)).toThrow(
      new TypeError(`${decorator} takes a locale or a country that validator.js knows, not ${given}.`),
    );
  });

  it.each<[string, unknown, string]>([
    ['undefined', undefined, 'undefined'],
    ['null', null, 'null'],
    ['a function', () => 5, 'function'],
  ])('must be a number or a bigint for the limits, not %s', (_name, limit, kind) => {
    for (const [name, decorator] of Object.entries({ Min, Max })) {
      expect(() => decorator(limit as number)).toThrow(
        new TypeError(`@${name}() takes a number or a bigint, not ${kind}.`),
      );
    }
  });

  it('must be a function for the conditions, which a cycle of imports can leave undefined', () => {
    for (const [name, decorator] of Object.entries({ ValidateIf, AllowIf })) {
      expect(() => decorator(undefined as any)).toThrow(
        new TypeError(`@${name}() takes a function that returns a boolean, not undefined.`),
      );
    }
  });

  it('may be in lower case for the country of isPassportNumber', () => {
    expect(isPassportNumber('YA1234567', 'it')).toBe(true);
    expect(isPassportNumber('1', 'it')).toBe(false);
  });

  it('must name a locale at least for IsMobilePhone, whose empty list no number could match', () => {
    expect(() => IsMobilePhone([])).toThrow(
      new TypeError('@IsMobilePhone() takes a locale, or a list of at least one.'),
    );
    expect(isMobilePhone('3471234567', [])).toBe(false);
  });
});

describe('a string with half a surrogate pair, which JSON can carry', () => {
  /** What the functions that need more than the value receive. */
  const others: Record<string, unknown[]> = {
    isByteLength: [1, 20],
    isDivisibleBy: [1],
    isEnum: [{}],
    isIn: [[]],
    isInstance: [Object],
    isLength: [1],
    isNotIn: [[]],
    isPassportNumber: ['IT'],
    isVAT: ['IT'],
  };
  const checks = Object.entries(api).filter(
    (entry): entry is [keyof typeof api, (...args: any[]) => boolean] =>
      /^is[A-Z]/.test(entry[0]) && typeof entry[1] === 'function',
  );

  it('gets an answer from every check, never an error', () => {
    expect(checks.length).toBeGreaterThan(80);
    for (const [name, check] of checks) {
      for (const value of ['\ud800', 'a\udc00', '\ud800@a.it', 'mailto:\ud800@a.it']) {
        expect([name, value, typeof check(value, ...(others[name] ?? []))]).toEqual([name, value, 'boolean']);
      }
    }
  });

  it('is no email, and has the 3 bytes of U+FFFD in place of the half', () => {
    expect(isEmail('\ud800@a.it')).toBe(false);
    expect(isMailtoURI('mailto:\ud800@a.it')).toBe(false);
    expect(isByteLength('a\ud800', 4, 4)).toBe(true);
    expect(isByteLength('\ud83d\ude00', 4, 4)).toBe(true);
  });
});

describe('a date without a time', () => {
  it('should pass IsDateString and IsISO8601, and fail IsRFC3339, which asks for a time and its offset', async () => {
    class Dates {
      @IsDateString() dateString: string;
      @IsISO8601() iso8601: string;
      @IsRFC3339() rfc3339: string;
    }
    const failedOf = async (date: string): Promise<string[]> =>
      (await validate(Object.assign(new Dates(), { dateString: date, iso8601: date, rfc3339: date }))).map(
        error => error.property,
      );

    expect(await failedOf('2023-09-25')).toEqual(['rfc3339']);
    expect(await failedOf('2023-09-25T10:00:00')).toEqual(['rfc3339']);
    expect(await failedOf('2023-09-25T10:00:00Z')).toEqual([]);
    expect(await failedOf('2023-09-25T10:00:00+02:00')).toEqual([]);
  });
});
