import { escapeControlCharacters, placeInside, quoteName } from '../../src/utils/printable-text.util';

/** The character of a code point, written by its number so that this file holds no invisible character. */
const char = (code: number): string => String.fromCodePoint(code);

describe('escapeControlCharacters', () => {
  it('writes line breaks and tabs as their short escapes', () => {
    expect(escapeControlCharacters(`a${char(0x0a)}b${char(0x0d)}c${char(0x09)}d`)).toBe('a\\nb\\rc\\td');
  });

  it('writes the other control characters as Unicode escapes, the escape of ANSI codes among them', () => {
    expect(escapeControlCharacters(`${char(0x1b)}[31mred`)).toBe('\\u001b[31mred');
    expect(escapeControlCharacters(char(0x00) + char(0x7f) + char(0x85) + char(0x9f))).toBe(
      '\\u0000\\u007f\\u0085\\u009f',
    );
  });

  it('escapes the line and paragraph separators and the characters that reorder text', () => {
    const codes = [0x2028, 0x2029, 0x061c, 0x200e, 0x200f, 0x202a, 0x202e, 0x2066, 0x2069];

    expect(escapeControlCharacters(codes.map(char).join(''))).toBe(
      codes.map(code => `\\u${code.toString(16).padStart(4, '0')}`).join(''),
    );
  });

  it('keeps every other character, letters of any script and emoji included', () => {
    const text = `caf${char(0xe9)} ${char(0x540d)}${char(0x524d)} ${char(0x1f600)} "quoted" \\ back`;

    expect(escapeControlCharacters(text)).toBe(text);
  });
});

describe('quoteName', () => {
  it('keeps the names that are identifiers', () => {
    for (const name of ['name', '$id', '_private', '__proto__', `caf${char(0xe9)}`, `${char(0x540d)}${char(0x524d)}`]) {
      expect(quoteName(name)).toBe(name);
    }
  });

  it('quotes the other names as JSON strings', () => {
    expect(quoteName('first name')).toBe('"first name"');
    expect(quoteName('a-b')).toBe('"a-b"');
    expect(quoteName('0')).toBe('"0"');
    expect(quoteName('')).toBe('""');
    expect(quoteName('say "hi"')).toBe('"say \\"hi\\""');
  });

  it('escapes the control characters of a quoted name, so that it stays on one line', () => {
    expect(quoteName(`a${char(0x0a)}b`)).toBe('"a\\nb"');
    expect(quoteName(`${char(0x1b)}[2J`)).toBe('"\\u001b[2J"');
    expect(quoteName(`x${char(0x2028)}y`)).toBe('"x\\u2028y"');
    expect(quoteName(`${char(0x202e)}gpj.exe`)).toBe('"\\u202egpj.exe"');
  });

  it('cuts a name longer than 100 characters', () => {
    expect(quoteName('k'.repeat(100))).toBe('k'.repeat(100));
    expect(quoteName('k'.repeat(101))).toBe(`"${'k'.repeat(100)}..."`);
  });
});

describe('placeInside', () => {
  it('writes a position in brackets, an identifier after a dot and any other key quoted in brackets', () => {
    expect(placeInside('tags', 1)).toBe('tags[1]');
    expect(placeInside('notes', 'en')).toBe('notes.en');
    expect(placeInside('notes', 'a b')).toBe('notes["a b"]');
    expect(placeInside('notes', '1')).toBe('notes["1"]');
    expect(placeInside('notes', '')).toBe('notes[""]');
  });

  it('writes the other keys of a Map as text', () => {
    expect(placeInside('prices', new Date(0))).toBe(`prices["${String(new Date(0))}"]`);
    expect(placeInside('prices', null)).toBe('prices.null');
    expect(placeInside('prices', Symbol('net'))).toBe('prices["Symbol(net)"]');
  });
});
