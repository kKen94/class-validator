import { createValidationMetadata } from '../../../src/metadata/validation-metadata';
import { ValidationTypes } from '../../../src/constants/validation-types.constant';
import { isPort } from '../../../src';
import { defaultConverters } from '../../../src/json-schema';
import type { JsonSchema, SchemaConverterContext } from '../../../src/json-schema';

// The converters are looked up by the name of a rule, so a decorator of the user's that takes the name of a built-in
// one, through registerDecorator or ValidateBy, gets its converter with constraints of its own.

class Target {}
const context: SchemaConverterContext = { target: Target, schemaOf: () => ({}), listsOf: () => [] };

function convert(name: string, constraints: unknown[] = []): JsonSchema | undefined {
  const converter = defaultConverters[name];
  const rule = createValidationMetadata({
    type: ValidationTypes.CUSTOM_VALIDATION,
    name,
    target: Target,
    propertyName: 'value',
    constraints,
  });
  return typeof converter === 'function' ? converter(rule, {}, context) : converter;
}

describe('the default converters', () => {
  it.each(Object.keys(defaultConverters))('%s gives a JSON schema for a rule without constraints', name => {
    const schema = convert(name);
    const json = JSON.stringify(schema);
    // JSON keeps no NaN, Infinity or undefined, and the text of a missing constraint names none.
    expect(JSON.parse(json)).toEqual(schema);
    expect(json).not.toMatch(/undefined/);
  });

  it('write JSON Schema 2020-12, with its standard formats only', () => {
    const standardFormats = new Set(['date-time', 'date', 'time', 'duration', 'email', 'idn-email', 'hostname']);
    for (const format of ['idn-hostname', 'ipv4', 'ipv6', 'uri', 'uri-reference', 'iri', 'iri-reference', 'uuid']) {
      standardFormats.add(format);
    }
    const keywords = new Map<string, unknown[]>();
    const collect = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(collect);
      else if (typeof value === 'object' && value !== null) {
        for (const [key, item] of Object.entries(value)) {
          keywords.set(key, [...(keywords.get(key) ?? []), item]);
          collect(item);
        }
      }
    };
    for (const name of Object.keys(defaultConverters)) collect(convert(name, name === 'isIp' ? ['4'] : []));
    collect(convert('isIp', ['6']));

    expect(keywords.get('format')?.filter(format => !standardFormats.has(format as string))).toEqual([]);
    // OpenAPI 3.0 wrote these; JSON Schema 2020-12 has type 'null' and numeric exclusive bounds.
    expect(keywords.has('nullable')).toBe(false);
    expect(keywords.has('definitions')).toBe(false);
    expect([...(keywords.get('exclusiveMinimum') ?? []), ...(keywords.get('exclusiveMaximum') ?? [])]).toEqual([0, 0]);
  });

  it('describe no constraint that a rule without constraints does not state', () => {
    expect(convert('min')).toEqual({ type: 'number' });
    expect(convert('max')).toEqual({ type: 'number' });
    expect(convert('isDivisibleBy')).toEqual({ type: 'number' });
    expect(convert('minLength')).toEqual({ type: 'string' });
    expect(convert('maxLength')).toEqual({ type: 'string' });
    expect(convert('isLength')).toEqual({ type: 'string' });
    expect(convert('isByteLength')).toEqual({ type: 'string' });
    expect(convert('contains')).toEqual({ type: 'string' });
    expect(convert('notContains')).toEqual({ type: 'string' });
    expect(convert('matches')).toEqual({ type: 'string' });
    expect(convert('notMatches')).toEqual({ type: 'string' });
    expect(convert('isHash')).toEqual({ type: 'string' });
    expect(convert('isIn')).toEqual({});
    expect(convert('isNotIn')).toEqual({});
    expect(convert('isEnum')).toEqual({});
    expect(convert('equals')).toEqual({});
    expect(convert('notEquals')).toEqual({});
    expect(convert('arrayContains')).toEqual({ type: 'array' });
    expect(convert('arrayNotContains')).toEqual({ type: 'array' });
    expect(convert('arrayMinSize')).toEqual({ type: 'array' });
    expect(convert('arrayMaxSize')).toEqual({ type: 'array' });
    expect(convert('minDate')).toEqual({ type: 'string', format: 'date-time' });
    expect(convert('maxDate')).toEqual({ type: 'string', format: 'date-time' });
  });

  it('describe the bounds that are finite numbers only', () => {
    expect(convert('min', [Number.NaN])).toEqual({ type: 'number' });
    expect(convert('max', [Infinity])).toEqual({ type: 'number' });
    expect(convert('isDivisibleBy', [0])).toEqual({ type: 'number' });
    expect(convert('maxLength', [Infinity])).toEqual({ type: 'string' });
    expect(convert('isLength', [Number.NaN, 5])).toEqual({ type: 'string', maxLength: 5 });
    expect(convert('isLength', [2])).toEqual({ type: 'string', minLength: 2 });
    expect(convert('isByteLength', [0, 8])).toEqual({ type: 'string', maxLength: 8 });
    expect(convert('isByteLength', [5])).toEqual({ type: 'string', minLength: 2 });
    expect(convert('arrayMaxSize', [Infinity])).toEqual({ type: 'array' });
    expect(convert('maxDate', [new Date(Number.NaN)])).not.toHaveProperty('description');
    expect(convert('maxDate', [new Date('2030-01-01T00:00:00Z')])).toHaveProperty(
      'description',
      'On or before 2030-01-01T00:00:00.000Z.',
    );
  });

  it('describe the values that JSON carries, and leave out the others', () => {
    expect(convert('isIn', [[{}, Symbol('s'), Number.NaN]])).toEqual({});
    expect(convert('isNotIn', [[{}]])).toEqual({});
    expect(convert('isEnum', [{}, []])).toEqual({});
    expect(convert('equals', [{}])).toEqual({});
    expect(convert('notEquals', [[1]])).toEqual({});
    expect(convert('arrayContains', [[{}]])).toEqual({ type: 'array' });
    expect(convert('arrayNotContains', [[{}]])).toEqual({ type: 'array' });
    expect(convert('isIn', ['not a list'])).toEqual({});
  });

  it('give the pattern of the locales and options whose syntax they know', () => {
    expect(convert('isAlphanumeric', ['en-US'])).toEqual({ type: 'string', pattern: '^[0-9A-Za-z]+$' });
    expect(convert('isAlphanumeric', ['de-DE'])).toEqual({ type: 'string' });
    expect(convert('isAlpha', ['en-US'])).toEqual({ type: 'string', pattern: '^[A-Za-z]+$' });
    expect(convert('isAlpha', ['en-US', {}])).toEqual({ type: 'string', pattern: '^[A-Za-z]+$' });
    expect(convert('isAlpha', ['en-US', { ignore: /\s/g }])).toEqual({ type: 'string' });
    expect(convert('isAlphanumeric', [undefined, { ignore: '-' }])).toEqual({ type: 'string' });
    expect(convert('isBase32', [{ crockford: false }])).toEqual({ type: 'string', contentEncoding: 'base32' });
    expect(convert('isBase32', [{ crockford: true }])).toEqual({ type: 'string', pattern: '^[A-HJKMNP-TV-Z0-9]+$' });
    expect(convert('isHexColor', [{ require_hashtag: false }])).toEqual(convert('isHexColor'));
    expect(convert('isIMEI', [{ allow_hyphens: false }])).toEqual({ type: 'string', pattern: '^\\d{15}$' });
    expect(convert('isTime', [{ hourFormat: 'hour24', mode: 'default' }])).toEqual(convert('isTime'));
    expect(convert('isDecimal', [{ locale: 'en-US', decimal_digits: '1,' }])).toHaveProperty('pattern');
    expect(convert('isDecimal', [{ locale: 'de-DE' }])).toEqual({ type: 'string' });
    expect(convert('isDecimal', [{ force_decimal: true }])).toEqual({ type: 'string' });
    expect(convert('isHash', ['md5'])).toEqual({ type: 'string', pattern: '^[a-fA-F0-9]{32}$' });
    expect(convert('isHash', ['toString'])).toEqual({ type: 'string' });
  });

  it('forbid the pattern of @NotMatches() when a schema reads it as the rule does', () => {
    expect(convert('notMatches', [/^a/])).toEqual({ type: 'string', not: { pattern: '^a' } });
    expect(convert('notMatches', [/^a/g])).toEqual({ type: 'string', not: { pattern: '^a' } });
    expect(convert('notMatches', ['^a', 'u'])).toEqual({ type: 'string', not: { pattern: '^a' } });
    // The pattern without one of these flags matches other texts, some of which the rule accepts.
    for (const flag of 'imsvy') {
      expect(convert('notMatches', [new RegExp('^a', flag)])).toEqual({ type: 'string' });
      expect(convert('notMatches', ['^a', flag])).toEqual({ type: 'string' });
    }
    // An escaped dash is an identity escape, which the Unicode mode rejects.
    expect(convert('notMatches', ['\\-'])).toEqual({ type: 'string' });
  });

  it('leave out the format when the options accept values that it rejects', () => {
    expect(convert('isEmail', [{ allow_display_name: true }])).toEqual({ type: 'string' });
    expect(convert('isEmail', [{ require_display_name: true }])).toEqual({ type: 'string' });
    expect(convert('isEmail', [{ require_tld: false }])).toEqual({ type: 'string' });
    expect(convert('isEmail', [{ allow_ip_domain: true }])).toEqual({ type: 'string' });
    expect(convert('isEmail', [{ allow_underscores: true }])).toEqual({ type: 'string' });
    expect(convert('isEmail', [{ allow_utf8_local_part: false }])).toEqual({ type: 'string', format: 'email' });
    expect(convert('isFqdn', [{ allow_underscores: true }])).toEqual({ type: 'string' });
    expect(convert('isFqdn', [{ allow_wildcard: true }])).toEqual({ type: 'string' });
    expect(convert('isFqdn', [{ allow_trailing_dot: true }])).toEqual({ type: 'string' });
    expect(convert('isFqdn', [{ ignore_max_length: true }])).toEqual({ type: 'string' });
    expect(convert('isFqdn', [{ require_tld: false }])).toEqual({ type: 'string', format: 'hostname' });
  });

  it('give the ports that isPort accepts, and no others', () => {
    const pattern = new RegExp(String(convert('isPort')?.pattern), 'u');
    const values = ['', '-0', '+0', '00', '-1', '+1', '01', '+65535', '65536', '+65536', '1e3', ' 80'];
    for (let port = 0; port <= 70000; port++) values.push(String(port));

    expect(values.filter(value => pattern.test(value) !== isPort(value))).toEqual([]);
  });
});
