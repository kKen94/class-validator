import { constraintToString, replaceMessageSpecialTokens } from '../../src/utils/validation.util';
import type { ValidationArguments } from '../../src';

/** The character of a code point, written by its number so that this file holds no invisible character. */
const char = (code: number): string => String.fromCodePoint(code);

describe('constraintToString', () => {
  it('writes a date in a list as it writes a single one: in ISO 8601 and UTC, whatever the time zone', () => {
    expect(constraintToString(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
    expect(constraintToString([new Date(0), 'draft', 1])).toBe('1970-01-01T00:00:00.000Z, draft, 1');
  });

  it('writes every item of a list, symbols and null included', () => {
    expect(constraintToString([Symbol('draft'), null, ['a', 'b']])).toBe('draft, null, a, b');
  });
});

describe('replaceMessageSpecialTokens', () => {
  const args = (property: string, value: unknown): ValidationArguments => ({
    property,
    value,
    targetName: 'Post',
    object: {},
    constraints: [3],
    root: {},
  });

  it('writes a property name that is an identifier as it is, and quotes any other', () => {
    expect(replaceMessageSpecialTokens('$property must be a string', args('title', 1))).toBe('title must be a string');
    expect(replaceMessageSpecialTokens('$property must be a string', args('first name', 1))).toBe(
      '"first name" must be a string',
    );
    expect(replaceMessageSpecialTokens('$property is wrong', args(`a${char(0x0a)}b`, 1))).toBe('"a\\nb" is wrong');
  });

  it('escapes the control characters of the message, whether they come from the value or from the template', () => {
    expect(replaceMessageSpecialTokens('$value is taken', args('name', `${char(0x1b)}[31mroot`))).toBe(
      '\\u001b[31mroot is taken',
    );
    expect(
      replaceMessageSpecialTokens(({ value }) => `${String(value)} is taken`, args('name', `a${char(0x0d)}b`)),
    ).toBe('a\\rb is taken');
    expect(replaceMessageSpecialTokens(`two${char(0x0a)}lines of $constraint1`, args('name', 1))).toBe(
      'two\\nlines of 3',
    );
  });
});
