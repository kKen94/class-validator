import { IsEnum, IsInstance, isEnum, isInstance, validate, validateSync } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';

// TypeScript refuses most of these values: they come from JavaScript, or from a cycle of imports, which leaves
// undefined what the types say is there.
const enumHint = 'If a cycle of imports leaves it undefined, give a function: @IsEnum(() => TheEnum).';
const wrongEnums: [name: string, value: unknown, message: string][] = [
  ['undefined', undefined, `@IsEnum() takes an enum, not undefined. ${enumHint}`],
  ['null', null, `@IsEnum() takes an enum, not null. ${enumHint}`],
  ['a string', 'admin', `@IsEnum() takes an enum, not a string. ${enumHint}`],
  ['a number', 1, `@IsEnum() takes an enum, not a number. ${enumHint}`],
  ['an array', ['admin', 'user'], '@IsEnum() takes an enum, not an array: use @IsIn().'],
];

const classHint = 'If a cycle of imports leaves it undefined, give a function: @IsInstance(() => TheClass).';
const wrongClasses: [name: string, value: unknown, message: string][] = [
  ['undefined', undefined, `@IsInstance() takes a class, not undefined. ${classHint}`],
  ['null', null, `@IsInstance() takes a class, not null. ${classHint}`],
  ['an object', {}, `@IsInstance() takes a class, not an object. ${classHint}`],
  ['a string', 'Date', `@IsInstance() takes a class, not a string. ${classHint}`],
];

describe('@IsEnum()', () => {
  it.each(wrongEnums)('throws when the class is defined for %s', (_name, value, message) => {
    expect(() => IsEnum(value as object)).toThrow(new TypeError(message));
  });

  it.each(wrongEnums)('throws where its rule first runs for a function that returns %s', async (...row) => {
    const [kind, value, ofValue] = row;
    const isArray = Array.isArray(value);
    const message = isArray
      ? ofValue
      : `The function of @IsEnum() on User.role returned ${kind}: it must return an enum.`;
    class User {
      @IsEnum(() => value as object) role: unknown = 'admin';
    }

    expect(() => validateSync(new User())).toThrow(new TypeError(message));
    await expect(validate(new User())).rejects.toThrow(new TypeError(message));
    // The generator says which rule of which property failed, and why as the cause.
    let failure: unknown;
    try {
      targetConstructorToSchema(User);
    } catch (error) {
      failure = error;
    }
    expect(failure).toEqual(new Error('The isEnum converter failed on User.role.'));
    expect(failure).toHaveProperty('cause', new TypeError(message.replace(' on User.role', '')));
  });

  it('takes any other object, such as one declared as const', () => {
    const Role = { Admin: 'admin', User: 'user' } as const;
    class User {
      @IsEnum(Role) role: unknown = 'user';
    }

    expect(validateSync(new User())).toEqual([]);
    expect(validateSync(Object.assign(new User(), { role: 'Admin' }))).toHaveLength(1);
    // The check function has the enum at hand: it takes no function.
    expect(isEnum('admin', Role)).toBe(true);
    expect(isEnum('Admin', Role)).toBe(false);
  });
});

describe('@IsInstance()', () => {
  it.each(wrongClasses)('throws when the class is defined for %s', (_name, value, message) => {
    expect(() => IsInstance(value as DateConstructor)).toThrow(new TypeError(message));
  });

  it.each(wrongClasses)('throws where its rule first runs for a function that returns %s', async (...row) => {
    const [kind, value] = row;
    const message = `The function of @IsInstance() on Event.date returned ${kind}: it must return a class.`;
    class Event {
      @IsInstance(() => value as DateConstructor) date: unknown = new Date();
    }

    expect(() => validateSync(new Event())).toThrow(new TypeError(message));
    await expect(validate(new Event())).rejects.toThrow(new TypeError(message));
  });

  it('has a check function that throws for no class, instead of an answer', () => {
    expect(isInstance(new Date(), Date)).toBe(true);
    expect(isInstance('2023-09-25', Date)).toBe(false);
    expect(() => isInstance(new Date(), undefined as unknown as DateConstructor)).toThrow(
      new TypeError('isInstance() takes a class, not undefined.'),
    );
  });
});
