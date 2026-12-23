import { constraintToString, type MessageNames, replaceMessageSpecialTokens } from '../../src/utils/validation.util';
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

  it('writes an empty string in quotes, alone and in a list', () => {
    expect(constraintToString('')).toBe('""');
    expect(constraintToString(['', 'draft'])).toBe('"", draft');
  });
});

describe('replaceMessageSpecialTokens', () => {
  const args = (value: unknown): ValidationArguments => ({
    property: 'codes',
    key: 1,
    value,
    targetName: 'Post',
    object: {},
    constraints: [3],
    root: {},
    context: undefined,
  });
  const names: MessageNames = { own: () => 'codes[1]', of: property => `the ${property}` };

  it('writes the place of the value, and that of the other properties that the template names', () => {
    expect(replaceMessageSpecialTokens('$property must be a string', args(1), names)).toBe('codes[1] must be a string');
    expect(replaceMessageSpecialTokens('$property is not $property{first name}', args(1), names)).toBe(
      'codes[1] is not the first name',
    );
    expect(replaceMessageSpecialTokens('$property{} $property{a}} $property{', args(1), names)).toBe(
      'the  the a} codes[1]{',
    );
  });

  it('asks for a name only when the template shows it', () => {
    const unread: MessageNames = {
      own: () => {
        throw new Error('The template does not show the property.');
      },
      of: () => {
        throw new Error('The template does not show another property.');
      },
    };

    expect(replaceMessageSpecialTokens('$value is not a $target', args('x'), unread)).toBe('x is not a Post');
  });

  it('writes the value when it is a string, a number, a bigint or a boolean, and else the token', () => {
    const shown = ['x', 1.5, 5n, false, null, undefined, [1], {}].map(value =>
      replaceMessageSpecialTokens('$value', args(value), names),
    );

    expect(shown).toEqual(['x', '1.5', '5', 'false', '$value', '$value', '$value', '$value']);
  });

  it('escapes the control characters of the message, whether they come from the value or from the template', () => {
    expect(replaceMessageSpecialTokens('$value is taken', args(`${char(0x1b)}[31mroot`), names)).toBe(
      '\\u001b[31mroot is taken',
    );
    expect(replaceMessageSpecialTokens(`a${char(0x0d)}b is taken`, args(1), names)).toBe('a\\rb is taken');
    expect(replaceMessageSpecialTokens(`two${char(0x0a)}lines of $constraint1`, args(1), names)).toBe(
      'two\\nlines of 3',
    );
  });
});
