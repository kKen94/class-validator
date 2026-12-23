import { EQUALS_PROPERTY, EqualsProperty, IsString, validate, validateSync } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';

class Signup {
  @IsString() password: unknown = 'secret';
  @EqualsProperty('password') confirmation: unknown = 'secret';
}

function signup(password: unknown, confirmation: unknown): Signup {
  return Object.assign(new Signup(), { password, confirmation });
}

describe('@EqualsProperty()', () => {
  it('passes a value equal to the other property, and names the other property, never its value', async () => {
    expect(validateSync(signup('secret', 'secret'))).toEqual([]);
    const [error] = await validate(signup('secret', 'Secret'));

    expect(error?.property).toBe('confirmation');
    expect(error?.constraints).toEqual({ [EQUALS_PROPERTY]: 'confirmation must match password' });
    expect(JSON.stringify(error?.constraints)).not.toContain('secret');
  });

  it('compares with ===: two undefined values match, two dates or NaN never do', () => {
    expect(validateSync(signup(undefined, undefined)).map(error => error.property)).toEqual(['password']);
    expect(validateSync(signup(new Date(0), new Date(0))).map(error => error.property)).toEqual([
      'password',
      'confirmation',
    ]);
    expect(validateSync(signup(Number.NaN, Number.NaN)).map(error => error.property)).toEqual([
      'password',
      'confirmation',
    ]);
    // Values of different types never match, even when == would equate them.
    expect(validateSync(signup(1, '1')).map(error => error.property)).toEqual(['password', 'confirmation']);
    expect(validateSync(signup(null, undefined)).map(error => error.property)).toEqual(['password', 'confirmation']);
  });

  it('with each, compares each item with the other property', () => {
    class Copies {
      original = 'a';
      @EqualsProperty('original', { each: true }) copies = ['a', 'b'];
    }

    const [copies] = validateSync(new Copies());

    expect(copies?.constraints).toBeUndefined();
    expect(copies?.children?.map(item => [item.property, item.constraints])).toEqual([
      ['1', { equalsProperty: 'copies[1] must match original' }],
    ]);
    expect(validateSync(Object.assign(new Copies(), { copies: ['a', 'a'] }))).toEqual([]);
  });

  it('describes the declared type only in JSON Schema', () => {
    expect(targetConstructorToSchema(Signup).properties?.confirmation).toEqual({});
  });
});
