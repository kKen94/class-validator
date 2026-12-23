import validator from 'validator';
import * as api from '../../src';

// validator.js gains checks over the years. The first test fails for one that has neither a decorator nor a reason
// here, so that an update of the dependency says what it brings.

/** The checks of validator.js without a decorator of the same name: the decorator to use instead, or why none. */
const WITHOUT_DECORATOR: Readonly<Record<string, string>> = {
  isAfter: '@MinDate(): this one compares strings',
  isBefore: '@MaxDate(): this one compares strings',
  isFloat: '@IsNumberString() or @IsNumber()',
  isFreightContainerID: 'another name of isISO6346',
  isISO4217: '@IsISO4217CurrencyCode()',
  isISO6346: 'it accepts any text after a valid code',
  isLength: '@Length()',
  isLicensePlate: 'it accepts any text after a valid plate of some countries',
  isMD5: "@IsHash('md5')",
  isNumeric: '@IsNumberString()',
  isWhitelisted: '@Matches()',
};

describe('the checks of validator.js', () => {
  it('have a decorator of the same name, or a reason to have none', () => {
    // The lists of locales, such as isAlphaLocales, are arrays.
    const checks = Object.entries(validator)
      .filter(([name, value]) => /^is[A-Z]/.test(name) && typeof value === 'function')
      .map(([name]) => name);
    // The names differ in case only, as isURL and IsUrl do.
    const decorators = new Set(Object.keys(api).map(name => (/^Is[A-Z]/.test(name) ? name.toLowerCase() : '')));

    expect(checks.length).toBeGreaterThan(80);
    expect(checks.filter(name => !decorators.has(name.toLowerCase())).sort()).toEqual(Object.keys(WITHOUT_DECORATOR));
  });

  it('that accept any text after a valid value still do, which is why they have no decorator', () => {
    expect(validator.isISO6346('HLXU2008419 and more')).toBe(true);
    expect(validator.isFreightContainerID('HLXU2008419 and more')).toBe(true);
    expect(validator.isLicensePlate('ABC1D23 <script>', 'pt-BR')).toBe(true);
  });
});
