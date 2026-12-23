import ts from 'typescript';
import validator from 'validator';
import * as api from '../../src';
import { readSource, typeScriptFilesUnder } from '../source-files';

// The options and the locales of validator.js have types of this package, whose comments say what each option does and
// its default. These tests hold them to the code of validator.js, and test/types/validator-types.ts to the types of
// @types/validator, so that an update of either says what it changes.

const FOLDER = 'src/decorators/string';

/** The members of a union that the file of a decorator declares, such as the locales in the one of `is-alpha`. */
function unionIn(file: string, name: string): unknown[] {
  const alias = readSource(`${FOLDER}/${file}.decorator.ts`).statements.find(
    (statement): statement is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(statement) && statement.name.text === name,
  );
  if (alias === undefined || !ts.isUnionTypeNode(alias.type)) throw new Error(`${file} declares no union ${name}.`);
  return alias.type.types.map(member => JSON.parse(member.getText().replaceAll("'", '"')) as unknown);
}

/** The names that `isIdentityCard` knows: validator.js exports no list of them, and asks for each one with `any`. */
function identityCardLocales(): unknown[] {
  const asked = jest.spyOn(Object.prototype, 'hasOwnProperty');
  validator.isIdentityCard('', 'any');
  const names = asked.mock.calls.map(([name]) => name);
  asked.mockRestore();
  return names;
}

describe('the locales of validator.js', () => {
  const { vatMatchers } = jest.requireActual<{ vatMatchers: object }>('validator/lib/isVAT.js');

  it.each<[string, string, unknown[]]>([
    ['is-alpha', 'AlphaLocale', validator.isAlphaLocales],
    // AlphanumericLocale is another name of AlphaLocale.
    ['is-alpha', 'AlphaLocale', validator.isAlphanumericLocales],
    ['is-decimal', 'DecimalLocale', validator.isFloatLocales],
    ['is-iban', 'IBANLocale', validator.ibanLocales],
    ['is-identity-card', 'IdentityCardLocale', identityCardLocales()],
    ['is-mobile-phone', 'MobilePhoneLocale', validator.isMobilePhoneLocales],
    ['is-postal-code', 'PostalCodeLocale', validator.isPostalCodeLocales],
    ['is-vat', 'VATCountryCode', Object.keys(vatMatchers)],
  ])('are those of the type in %s: %s', (file, name, locales) => {
    expect(locales.length).toBeGreaterThan(10);
    expect(unionIn(file, name)).toEqual([...locales].sort());
  });
});

describe('the types that are more exact than those of @types/validator', () => {
  it('leave out the locales without an alphabet, for which isAlpha and isAlphanumeric throw', () => {
    expect(() => api.isAlpha('a', 'es-AR' as api.AlphaLocale)).toThrow("Invalid locale 'es-AR'");
    expect(() => api.isAlphanumeric('a', 'es-AR' as api.AlphanumericLocale)).toThrow("Invalid locale 'es-AR'");
  });

  it('leave out the locales without a decimal separator, with which 1n5 is a number', () => {
    const accepted = ['es-AR', 'he', 'sk-SK'].map(locale =>
      ['1.5', '1,5', '1n5'].filter(value => api.isNumberString(value, { locale: locale as api.DecimalLocale })),
    );

    expect(accepted).toEqual([['1n5'], ['1n5'], ['1n5']]);
  });

  it('leave out the length of false, which no URL has', () => {
    expect(api.isURL('http://example.com', { max_allowed_length: false as unknown as number })).toBe(false);
    expect(api.isURL('http://example.com', { validate_length: false })).toBe(true);
  });
});

describe('the names that validator.js keeps to itself', () => {
  it('has a length for each algorithm of HashAlgorithm', () => {
    const lengths = [8, 32, 40, 48, 64, 96, 128];
    const known = (algorithm: unknown): boolean =>
      lengths.some(length => api.isHash('0'.repeat(length), algorithm as api.HashAlgorithm));

    expect(unionIn('is-hash', 'HashAlgorithm').filter(algorithm => !known(algorithm))).toEqual([]);
    expect(known('sha3')).toBe(false);
  });

  it('has a pattern for each version of UUIDVersion', () => {
    const samples: Record<string, string> = {
      nil: '00000000-0000-0000-0000-000000000000',
      max: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
      loose: 'ffffffff-aaaa-0000-0000-ffffffffffff',
      all: 'ffffffff-ffff-ffff-ffff-ffffffffffff',
    };
    const known = (version: unknown): boolean =>
      api.isUUID(samples[String(version)] ?? `00000000-0000-${String(version)}000-8000-000000000000`, version as 1);

    expect(unionIn('is-uuid', 'UUIDVersion').filter(version => !known(version))).toEqual([]);
    expect(known(9)).toBe(false);
    // Without a version any of them passes, but the one that is loose.
    expect(api.isUUID(samples['nil'])).toBe(true);
    expect(api.isUUID(samples['max'])).toBe(true);
    expect(api.isUUID(samples['loose'])).toBe(false);
  });

  it('knows each provider of IsCreditCardOptions, and throws for another one', () => {
    const numbers: Record<NonNullable<api.IsCreditCardOptions['provider']>, string> = {
      amex: '378282246310005',
      dinersclub: '30569309025904',
      discover: '6011111111111117',
      jcb: '3530111333300000',
      mastercard: '5555555555554444',
      unionpay: '6200000000000005',
      visa: '4111111111111111',
    };

    for (const [provider, number] of Object.entries(numbers)) {
      const answers = Object.values(numbers).map(other => api.isCreditCard(other, { provider: provider as 'visa' }));
      expect(answers.filter(Boolean)).toHaveLength(1);
      expect(api.isCreditCard(number, { provider: provider as 'visa' })).toBe(true);
    }
    expect(() => api.isCreditCard(numbers.visa, { provider: 'maestro' as 'visa' })).toThrow('maestro');
  });
});

/** The check that takes each type of options. */
const CHECKS: Readonly<Record<string, (value: string, options: object) => boolean>> = {
  IsAlphaOptions: (value, options) => api.isAlpha(value, undefined, options),
  IsAlphanumericOptions: (value, options) => api.isAlphanumeric(value, undefined, options),
  IsBase32Options: api.isBase32,
  IsBase64Options: api.isBase64,
  IsCreditCardOptions: api.isCreditCard,
  IsCurrencyOptions: api.isCurrency,
  IsDecimalOptions: api.isDecimal,
  IsEmailOptions: api.isEmail,
  IsFQDNOptions: api.isFQDN,
  IsHexColorOptions: api.isHexColor,
  IsIBANOptions: api.isIBAN,
  IsIMEIOptions: api.isIMEI,
  IsISO8601Options: api.isISO8601,
  IsISSNOptions: api.isISSN,
  IsJSONOptions: api.isJSON,
  IsMACAddressOptions: api.isMACAddress,
  IsMobilePhoneOptions: (value, options) => api.isMobilePhone(value, 'it-IT', options),
  IsNumberStringOptions: api.isNumberString,
  IsRgbColorOptions: api.isRgbColor,
  IsStrongPasswordOptions: api.isStrongPassword,
  IsTimeOptions: api.isTime,
  IsURLOptions: api.isURL,
};

/** A value whose answer an option changes: the answer with the option, next to other options that both need. */
type Case = readonly [option: string, value: string, setting: unknown, passes: boolean, others?: object];

const LONG_URL = `http://example.com/${'a'.repeat(2084)}`;

const CASES: Readonly<Record<string, readonly Case[]>> = {
  IsAlphaOptions: [
    ['ignore', 'a-b c', ' -', true],
    ['ignore', 'a-b-c', /-/g, true],
  ],
  IsAlphanumericOptions: [
    ['ignore', 'a-1 c', ' -', true],
    ['ignore', 'a-1-c', /-/g, true],
  ],
  IsBase32Options: [
    ['crockford', '91JPRV3F', true, true],
    ['crockford', 'LLLLUUUU', true, false],
  ],
  IsBase64Options: [
    ['urlSafe', '_-_-', true, true],
    ['urlSafe', '+/+/', true, false],
    ['padding', 'YQ', false, true],
    ['padding', 'YQ==', false, false],
    ['padding', 'YQ', true, false, { urlSafe: true }],
    ['padding', 'YQ==', true, true, { urlSafe: true }],
  ],
  IsCreditCardOptions: [['provider', '378282246310005', 'visa', false]],
  IsCurrencyOptions: [
    ['symbol', '€1', '€', true],
    ['require_symbol', '1', true, false],
    ['symbol_after_digits', '1$', true, true],
    ['allow_space_after_symbol', '$ 1', true, true],
    ['allow_space_after_digits', '1 $', true, true, { symbol_after_digits: true }],
    ['allow_space_after_symbol', '1 $', true, false, { symbol_after_digits: true, allow_space_after_digits: true }],
    ['allow_negatives', '-$1', false, false],
    ['parens_for_negatives', '($1)', true, true],
    ['parens_for_negatives', '-$1', true, false],
    ['negative_sign_before_digits', '$-1', true, true],
    ['negative_sign_after_digits', '$1-', true, true, { negative_sign_before_digits: true }],
    ['allow_negative_sign_placeholder', '$ 1', true, true, { negative_sign_before_digits: true }],
    ['thousands_separator', '$1.000,00', '.', true, { decimal_separator: ',' }],
    ['decimal_separator', '$1,00', ',', true],
    ['allow_decimal', '$1.00', false, false],
    ['require_decimal', '$1', true, false, { allow_decimal: false }],
    ['digits_after_decimal', '$1.5', [1, 2], true],
    ['digits_after_decimal', '$1.50', [1, 3], false],
  ],
  IsDecimalOptions: [
    ['force_decimal', '1', true, false],
    ['decimal_digits', '1.234', '1,2', false],
    ['locale', '1,5', 'it-IT', true],
  ],
  IsEmailOptions: [
    ['allow_display_name', 'Ada <ada@example.com>', true, true],
    ['require_display_name', 'ada@example.com', true, false],
    ['allow_utf8_local_part', 'zoë@example.com', false, false],
    ['require_tld', 'ada@localhost', false, true],
    ['allow_ip_domain', 'ada@127.0.0.1', true, true],
    ['allow_ip_domain', 'ada@[127.0.0.1]', true, true],
    ['allow_underscores', 'ada_l@my_site.com', true, true],
    ['ignore_max_length', `${'a'.repeat(65)}@example.com`, true, true],
    ['ignore_max_length', `ada@${'a'.repeat(64)}.com`, true, true],
    ['ignore_max_length', `ada@${'example.'.repeat(32)}com`, true, true],
    ['domain_specific_validation', 'ada@gmail.com', true, false],
    ['domain_specific_validation', 'ada_lovelace@googlemail.com', true, false],
    ['host_blacklist', 'ada@Example.com', ['example.com'], false],
    ['host_blacklist', 'ada@mail.example.com', [/\.example\.com$/], false],
    ['host_whitelist', 'ada@example.com', ['example.org'], false],
    ['blacklisted_chars', 'ada@example.com', 'b-d', false],
  ],
  IsFQDNOptions: [
    ['require_tld', 'localhost', false, true],
    ['allow_numeric_tld', 'example.1', true, true],
    ['allow_underscores', 'my_site.com', true, true],
    ['allow_trailing_dot', 'example.com.', true, true],
    ['allow_wildcard', '*.example.com', true, true],
    ['ignore_max_length', `${'a'.repeat(64)}.com`, true, true],
  ],
  IsHexColorOptions: [['require_hashtag', '6633ff', true, false]],
  IsIBANOptions: [
    ['whitelist', 'IT60X0542811101000000123456', ['FR'], false],
    ['blacklist', 'IT60X0542811101000000123456', ['IT'], false],
  ],
  IsIMEIOptions: [
    ['allow_hyphens', '49-015420-323751-8', true, true],
    ['allow_hyphens', '490154203237518', true, false],
  ],
  IsISO8601Options: [
    ['strict', '2009-02-29', true, false],
    ['strictSeparator', '2009-02-28 10:00', true, false],
  ],
  IsISSNOptions: [
    ['case_sensitive', '2434-561x', true, false],
    ['require_hyphen', '2434561X', true, false],
  ],
  IsJSONOptions: [
    ['allow_primitives', 'true', true, true],
    ['allow_any_value', '1', true, true],
  ],
  IsMACAddressOptions: [
    ['eui', '01:23:45:67:89:ab', '64', false],
    ['eui', '01:23:45:67:89:ab:cd:ef', '48', false],
    ['no_separators', '0123456789ab', true, true],
    ['no_separators', '0123.4567.89ab', true, false],
    ['no_colons', '0123456789ab', true, true],
  ],
  IsMobilePhoneOptions: [['strictMode', '3331234567', true, false]],
  IsNumberStringOptions: [
    ['no_symbols', '+1.5', true, false],
    ['locale', '1,5', 'it-IT', true],
  ],
  IsRgbColorOptions: [
    ['includePercentValues', 'rgb(5%,5%,5%)', false, false],
    ['allowSpaces', 'rgb(5, 5, 5)', true, true],
  ],
  IsStrongPasswordOptions: [
    ['minLength', 'Aa1!567', 7, true],
    ['minLength', 'Aa1!5678', 9, false],
    ['minLowercase', 'AB1!5678', 0, true],
    ['minLowercase', 'Aa1!5678', 2, false],
    ['minUppercase', 'ab1!5678', 0, true],
    ['minUppercase', 'Aa1!5678', 2, false],
    ['minNumbers', 'Aa!!bcde', 0, true],
    ['minNumbers', 'Aa1!bcde', 2, false],
    ['minSymbols', 'Aa125678', 0, true],
    ['minSymbols', 'Aa1£5678', 2, false],
  ],
  IsTimeOptions: [
    ['hourFormat', '9:05 PM', 'hour12', true],
    ['hourFormat', '21:05', 'hour12', false],
    ['mode', '21:05:00', 'withSeconds', true],
    ['mode', '21:05', 'withSeconds', false],
    ['mode', '21:05:00', 'withOptionalSeconds', true],
  ],
  IsURLOptions: [
    ['protocols', 'ws://example.com', ['ws'], true],
    ['require_valid_protocol', 'ws://example.com', false, true],
    ['require_protocol', 'example.com', true, false],
    ['allow_protocol_relative_urls', '//example.com', true, true],
    ['require_host', 'file:///notes.txt', false, true, { protocols: ['file'] }],
    ['require_tld', 'http://localhost', false, true],
    ['require_port', 'http://example.com', true, false],
    ['allow_underscores', 'http://my_site.com', true, true],
    ['allow_trailing_dot', 'http://example.com.', true, true],
    ['host_whitelist', 'http://example.com', ['example.org'], false],
    ['host_whitelist', 'http://Example.com', ['example.com'], false],
    ['host_whitelist', 'http://example.com', ['example.com'], true, { host_blacklist: ['example.com'] }],
    ['host_blacklist', 'http://example.com', [/^EXAMPLE\./i], false],
    ['disallow_auth', 'http://ada@example.com', true, false],
    ['allow_fragments', 'http://example.com#top', false, false],
    ['allow_query_components', 'http://example.com?page=2', false, false],
    ['validate_length', LONG_URL, false, true],
    ['max_allowed_length', LONG_URL, LONG_URL.length, true],
    ['max_allowed_length', LONG_URL.slice(0, 2084), 2083, false],
  ],
};

describe('the options of the checks of validator.js', () => {
  it('each have a case below', () => {
    const declared = typeScriptFilesUnder(FOLDER)
      .flatMap(path => [...readSource(path).statements])
      .filter(ts.isInterfaceDeclaration)
      .flatMap(({ name, members }) => members.map(member => `${name.text}.${member.name?.getText() ?? ''}`));
    const covered = Object.entries(CASES).flatMap(([name, cases]) => cases.map(([option]) => `${name}.${option}`));

    expect([...new Set(covered)].sort()).toEqual(declared.sort());
  });

  it.each(Object.keys(CASES))('do what the comments of %s say, by default and when they are set', name => {
    const check = CHECKS[name];
    const answers = CASES[name]?.map(([option, value, setting, , others]) => [
      option,
      value,
      check?.(value, { ...others }),
      check?.(value, { ...others, [option]: setting }),
    ]);

    expect(answers).toEqual(CASES[name]?.map(([option, value, , passes]) => [option, value, !passes, passes]));
  });

  it('keep no memory of the last value in a list of hosts of strings, as an expression with the flag g does', () => {
    const answers = (host: string | RegExp): boolean[] =>
      [1, 2].map(() => api.isEmail('ada@example.com', { host_whitelist: [host] }));

    expect(answers('example.com')).toEqual([true, true]);
    expect(answers(/^example\.com$/)).toEqual([true, true]);
    expect(answers(/^example\.com$/g)).toEqual([true, false]);
  });
});
