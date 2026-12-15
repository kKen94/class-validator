import { constraintToString } from '../../src/validation/ValidationUtils';

describe('constraintToString', () => {
  it('writes a date in a list as it writes a single one: in ISO 8601 and UTC, whatever the time zone', () => {
    expect(constraintToString(new Date(0))).toBe('1970-01-01T00:00:00.000Z');
    expect(constraintToString([new Date(0), 'draft', 1])).toBe('1970-01-01T00:00:00.000Z, draft, 1');
  });

  it('writes every item of a list, symbols and null included', () => {
    expect(constraintToString([Symbol('draft'), null, ['a', 'b']])).toBe('draft, null, a, b');
  });
});
