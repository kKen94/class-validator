import { isNumber } from '../../src/decorators/typechecker/is-number.decorator';

describe('isNumber', () => {
  // String(value) writes the numbers below 1e-6 and from 1e21 up in exponent notation.
  it('counts the decimal places of a number written in exponent notation', () => {
    expect(isNumber(1e-7, { maxDecimalPlaces: 7 })).toBe(true);
    expect(isNumber(1e-7, { maxDecimalPlaces: 6 })).toBe(false);
    expect(isNumber(1.5e-7, { maxDecimalPlaces: 8 })).toBe(true);
    expect(isNumber(1.5e-7, { maxDecimalPlaces: 5 })).toBe(false);
    expect(isNumber(1.25e21, { maxDecimalPlaces: 0 })).toBe(true);
  });

  it('counts the decimal places of a number written in plain notation', () => {
    expect(isNumber(0.125, { maxDecimalPlaces: 3 })).toBe(true);
    expect(isNumber(0.125, { maxDecimalPlaces: 2 })).toBe(false);
    expect(isNumber(-10, { maxDecimalPlaces: 0 })).toBe(true);
  });
});
