import {
  AllowIf,
  IsEmail,
  IsInt,
  IsString,
  MinLength,
  ValidateBy,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  toStandardSchema,
  validate,
  validateSync,
} from '../../src';
import type { AnyClass, ValidatorOptions } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { errorsOf, failuresOf } from '../fixtures/failures';

class Address {
  @IsString() street: unknown = 1;
  @IsString() city: unknown = 1;
}

class Signup {
  @IsEmail() email: unknown = 'x';
  @MinLength(8) password: unknown = 'short';
  @ValidateNested() address: unknown = new Address();
}

/** What fails in an empty sign-up with a value of the properties option. */
const failuresWith = async (properties: ValidatorOptions['properties']): Promise<string[]> =>
  failuresOf(await errorsOf(() => new Signup(), { properties }));

describe('the properties option with a list of names', () => {
  it('runs the rules of these properties of the object only, and validates their nested objects whole', async () => {
    expect(await failuresWith(['email'])).toEqual(['email: isEmail']);
    expect(await failuresWith(['address', 'password'])).toEqual([
      'password: minLength',
      'address.street: isString',
      'address.city: isString',
    ]);
    // The names are those of the object given to the validation, never of the ones nested in it.
    expect(await failuresWith(['street'])).toEqual([]);
  });

  it('runs no rule, condition or promise of a property that is not asked for', async () => {
    const ran: string[] = [];
    const runs = (name: string) => (): boolean => {
      ran.push(name);
      return true;
    };
    class Form {
      @ValidateIf(runs('condition')) @ValidateBy({ validator: { validate: runs('rule') } }) first = 'a';
      @AllowIf(runs('permission')) second = 'a';
      @ValidatePromise() @IsString() third = Promise.reject(new Error('not awaited'));
      @IsString() asked: unknown = 1;
    }
    const make = (): Form => {
      const form = new Form();
      form.third.catch(() => undefined);
      return form;
    };

    for (const whitelist of [false, true]) {
      expect(failuresOf(await validate(make(), { properties: ['asked'], whitelist }))).toEqual(['asked: isString']);
    }
    expect(ran).toEqual([]);
  });

  it('checks nothing for a name without rules, whatever the name is', async () => {
    expect(await failuresWith(['nickname', '__proto__', 'constructor', 'toString', ''])).toEqual([]);
    expect(await failuresWith(['nickname', 'email'])).toEqual(['email: isEmail']);
  });

  it('validates nothing when it is empty, but an object without rules still fails', async () => {
    expect(await failuresWith([])).toEqual([]);
    expect(failuresOf(await errorsOf(() => ({ email: 'x' }), { properties: [] }))).toEqual([': unknownValue']);
  });

  it('takes the names of the class: the keys of the body miss a property that has another name there', async () => {
    const body = { mail: 'x', password: 'short' };

    expect(await failuresWith(Object.keys(body))).toEqual(['password: minLength']);
  });

  it('works in a Standard Schema validator, through its options', () => {
    const schema = toStandardSchema(Signup, { validator: { properties: ['email'] } });

    expect(schema['~standard'].validate(new Signup())).toEqual({
      issues: [{ message: 'email must be an email', path: ['email'] }],
    });
  });
});

describe('the properties option with a function', () => {
  it('is asked about the properties of every object, nested ones and items included', () => {
    class Line {
      @IsInt() quantity: unknown = 'x';
      @IsString() code: unknown = 1;
    }
    class SpecialLine extends Line {}
    class Order {
      @ValidateNested({ each: true }) lines = [new SpecialLine(), new Line()];
      @ValidateNested() main = new Line();
      @IsString() note: unknown = 1;
      unruled = 1;
    }
    const asked: [string, AnyClass, object][] = [];
    const order = new Order();
    const properties = (property: string, target: AnyClass, object: object): boolean => {
      asked.push([property, target, object]);
      return property !== 'note' && property !== 'code';
    };

    expect(failuresOf(validateSync(order, { properties }))).toEqual([
      'lines.0.quantity: isInt',
      'lines.1.quantity: isInt',
      'main.quantity: isInt',
    ]);
    expect(asked).toEqual([
      ['lines', Order, order],
      ['quantity', SpecialLine, order.lines[0]],
      ['code', SpecialLine, order.lines[0]],
      ['quantity', Line, order.lines[1]],
      ['code', Line, order.lines[1]],
      ['main', Order, order],
      ['quantity', Line, order.main],
      ['code', Line, order.main],
      ['note', Order, order],
    ]);
  });

  it('is not asked about an object without a class', () => {
    const properties = jest.fn(() => true);
    const bare = Object.assign(Object.create(null) as object, { name: 'a' });
    const options = { properties, forbidUnknownValues: false, whitelist: true };

    expect(validateSync(bare, options)).toEqual([]);
    expect(properties).not.toHaveBeenCalled();
    expect(Object.keys(bare)).toEqual([]);
  });
});

describe('the whitelist with the properties option', () => {
  const body = (): object => Object.assign(new Signup(), { isAdmin: true, email: 'a@example.com' });

  it.each([
    ['a list', ['email']],
    ['a function', (property: string): boolean => property === 'email'],
    ['an empty list', []],
  ])(
    'treats the properties without rules as always, and leaves alone the ones not asked for with %s',
    async (_name, properties) => {
      const stripped = body();

      expect(validateSync(stripped, { properties, whitelist: true })).toEqual([]);
      expect(Object.keys(stripped).sort()).toEqual(['address', 'email', 'password']);
      expect(failuresOf(await errorsOf(body, { properties, whitelist: true, forbidNonWhitelisted: true }))).toEqual([
        'isAdmin: whitelistValidation',
      ]);
    },
  );

  it('is not about the properties without rules for the function', () => {
    const asked: string[] = [];
    const properties = (property: string): boolean => {
      asked.push(property);
      return false;
    };
    validateSync(body(), { properties, whitelist: true });

    expect(new Set(asked)).toEqual(new Set(['email', 'password', 'address']));
  });

  it('reads the names once, however many properties the class has', () => {
    let reads = 0;
    const names = new Proxy(['password', 'email', 'other'], {
      get: (list, key, receiver): unknown => {
        if (key === '0') reads++;
        return Reflect.get(list, key, receiver);
      },
    });

    expect(failuresOf(validateSync(new Signup(), { properties: names }))).toEqual([
      'email: isEmail',
      'password: minLength',
    ]);
    expect(reads).toBe(1);
  });

  it('takes the keys that a client sent as the names, however many they are', () => {
    const keys = Array.from({ length: 200_000 }, (_, index) => `key${String(index)}`);
    const large = Object.assign(body(), Object.fromEntries(keys.map(key => [key, 1])));

    expect(
      validateSync(large, { properties: Object.keys(large), whitelist: true }).map(error => error.property),
    ).toEqual(['password', 'address']);
    expect(Object.keys(large).sort()).toEqual(['address', 'email', 'password']);
  });
});

describe('the rules of the object with the properties option', () => {
  @ValidateObject({ validate: () => false }, { name: 'whole' })
  @ValidateObject({ validate: () => false }, { name: 'dates', properties: ['start', 'end'] })
  @ValidateObject({ validate: () => false }, { name: 'nothing', properties: [] })
  class Booking {
    @IsInt() start: unknown = 1;
    @IsInt() end: unknown = 2;
    @IsInt() guests: unknown = 3;
    notes = '';
  }
  @ValidateObject({ validate: () => false }, { name: 'unruled', properties: ['start', 'notes'] })
  class Event extends Booking {}

  const rulesOf = async (make: () => object, properties: ValidatorOptions['properties']): Promise<string[]> =>
    Object.keys((await errorsOf(make, { properties }))[0]?.constraints ?? {});

  it('run with a list when they list properties that are all asked for', async () => {
    const make = (): Booking => new Booking();

    expect(await rulesOf(make, undefined)).toEqual(['whole', 'dates', 'nothing']);
    expect(await rulesOf(make, ['start', 'end'])).toEqual(['dates', 'nothing']);
    expect(await rulesOf(make, ['start', 'guests'])).toEqual(['nothing']);
    expect(await rulesOf(make, [])).toEqual(['nothing']);
    expect(await rulesOf(make, ['start', 'end', 'guests', 'notes'])).toEqual(['dates', 'nothing']);
  });

  it('run with a function too when they list none, since it says what the object has', async () => {
    const make = (): Booking => new Booking();

    expect(await rulesOf(make, () => true)).toEqual(['whole', 'dates', 'nothing']);
    expect(await rulesOf(make, property => property !== 'end')).toEqual(['whole', 'nothing']);
    expect(await rulesOf(make, () => false)).toEqual(['whole', 'nothing']);
  });

  it('are asked about the properties that they list, with rules or without', async () => {
    const asked: string[] = [];
    const properties = (property: string): boolean => {
      asked.push(property);
      return property !== 'notes';
    };

    expect(await rulesOf(() => new Event(), properties)).toEqual(['whole', 'dates', 'nothing']);
    expect(asked).toContain('notes');
  });

  it('of an object nested in a property of the list all run', async () => {
    class Trip {
      @ValidateNested() booking = new Booking();
      @IsString() name: unknown = 1;
    }
    const errors = await errorsOf(() => new Trip(), { properties: ['booking'] });

    expect(errors.map(error => error.property)).toEqual(['booking']);
    expect(Object.keys(errors[0]?.children?.[0]?.constraints ?? {})).toEqual(['whole', 'dates', 'nothing']);
  });
});

it('the schemas do not know the properties option: a schema describes the class', () => {
  const options = { properties: ['email'] } as object;

  expect(targetConstructorToSchema(Signup, options)).toEqual(targetConstructorToSchema(Signup));
});
