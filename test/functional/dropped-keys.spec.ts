import {
  type ClassTransformOptions,
  Exclude,
  Expose,
  instanceToPlain,
  plainToInstance,
  plainToInstanceAsync,
  Transform,
  Type,
} from '@kken94/class-transformer';
import {
  AnyOf,
  EqualsProperty,
  IsInt,
  IsOptional,
  IsString,
  Max,
  toStandardSchema,
  ValidateNested,
  type ValidatorOptions,
  validateSync,
} from '../../src';
import { PickType } from '../../src/mapped-types';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

const STRICT: ValidatorOptions = { whitelist: true, forbidNonWhitelisted: true };

class Item {
  @Expose({ name: 'max_items' })
  @Max(10)
  maxItems: number;
}

// plainToInstance drops the keys that a class excludes or names otherwise, and an instance does not show them: a client
// that sent one got no error (typestack/class-transformer#1862, typestack/class-validator#2709).
describe('the keys of a body that its instance did not take', () => {
  // The first test of the file, before anything has validated the class: the first body of a server is read so.
  it('are refused by forbidNonWhitelisted, at once', () => {
    const [error, ...others] = validateSync(plainToInstance(Item, { max_items: 1, maxItems: 2 }), STRICT);

    expect(others).toEqual([]);
    expect(error).toMatchObject({
      property: 'maxItems',
      constraints: { whitelistValidation: 'property maxItems should not exist' },
    });
  });

  it('have an error without a value, which the instance does not have, and without children', async () => {
    const [error] = await errorsOf(() => plainToInstance(Item, { max_items: 1, maxItems: 2 }), STRICT);

    expect(error).toHaveProperty('value', undefined);
    expect(error).toHaveProperty('children', undefined);
    expect(error).not.toHaveProperty('target');
  });

  it('are the excluded properties, the unused names, and those that excludeExtraneousValues leaves out', async () => {
    class User {
      @Expose()
      @IsString()
      name: string;

      @Exclude({ toClassOnly: true })
      @IsOptional()
      isAdmin?: boolean;

      @Expose({ name: 'code', groups: ['admin'] })
      @IsOptional()
      secret?: string;
    }
    const failuresWith = async (options?: ClassTransformOptions): Promise<string[]> =>
      failuresOf(
        await errorsOf(
          () => plainToInstance(User, { name: 'Ana', isAdmin: true, code: 'x', extra: 1 }, options),
          STRICT,
        ),
      );

    expect(await failuresWith()).toEqual([
      'extra: whitelistValidation',
      'isAdmin: whitelistValidation',
      'code: whitelistValidation',
    ]);
    expect(await failuresWith({ excludeExtraneousValues: true, groups: ['admin'] })).toEqual([
      'isAdmin: whitelistValidation',
      'extra: whitelistValidation',
    ]);
  });

  it('are named by their place, in the objects nested in others too', async () => {
    class Address {
      @Expose({ path: ['geo', 'lat'] })
      @IsInt()
      latitude: number;
    }
    class User {
      @ValidateNested({ each: true })
      @Type(() => Address)
      addresses: Address[];
    }
    const body = { addresses: [{ geo: { lat: 1 } }, { geo: { lat: 1, 'the lng': 2 }, latitude: 3 }] };

    const errors = await errorsOf(() => plainToInstance(User, body), STRICT);

    expect(failuresOf(errors)).toEqual([
      'addresses.1.geo.the lng: whitelistValidation',
      'addresses.1.latitude: whitelistValidation',
    ]);
    expect(messagesOf(errors)).toEqual([
      'property geo["the lng"] should not exist',
      'property latitude should not exist',
    ]);
  });

  it('keep the names of the client with propertyPath, which is asked for the properties of the class only', async () => {
    const propertyPath = jest.fn((property: string) => [property === 'maxItems' ? 'max_items' : property]);

    const errors = await errorsOf(() => plainToInstance(Item, { max_items: 11, maxItems: 2, toString: 3 }), {
      ...STRICT,
      propertyPath,
    });

    expect(failuresOf(errors)).toEqual([
      'maxItems: whitelistValidation',
      'toString: whitelistValidation',
      'max_items: max',
    ]);
    expect(new Set(propertyPath.mock.calls.map(([property]) => property))).toEqual(new Set(['maxItems']));
  });

  it('share the error of the property of that name, without propertyPath', async () => {
    const errors = await errorsOf(() => plainToInstance(Item, { max_items: 11, maxItems: 2 }), STRICT);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({
      property: 'maxItems',
      value: 11,
      constraints: {
        whitelistValidation: 'property maxItems should not exist',
        max: 'maxItems must not be greater than 10',
      },
    });
  });

  it('leave the rules that read the property of that name to run', async () => {
    class Account {
      @IsString()
      password: string;

      @Expose({ name: 'password_again' })
      @EqualsProperty('password')
      confirmation: string;
    }
    const body = { password: 'a', password_again: 'b', confirmation: 'a' };

    const errors = await errorsOf(() => plainToInstance(Account, body), STRICT);

    expect(failuresOf(errors)).toEqual(['confirmation: whitelistValidation', 'confirmation: equalsProperty']);
  });

  it('are counted by maxErrors', async () => {
    @Exclude()
    class Strict {
      @Expose()
      @IsString()
      name: string;
    }
    const body = { name: 1, a: 1, b: 2, c: 3 };

    const errors = await errorsOf(() => plainToInstance(Strict, body), { ...STRICT, maxErrors: 2 });

    // The properties of the class are always checked.
    expect(failuresOf(errors)).toEqual(['a: whitelistValidation', 'b: whitelistValidation', 'name: isString']);
  });

  it('are refused in an alternative of @AnyOf() too, which then fails', async () => {
    class Cash {
      @IsInt()
      amount: number;

      @Exclude()
      code?: string;
    }
    class Payment {
      @AnyOf([ValidateNested(), IsString()])
      @Type(() => Cash)
      with: Cash;
    }

    expect(await errorsOf(() => plainToInstance(Payment, { with: { amount: 1 } }), STRICT)).toEqual([]);
    expect(await errorsOf(() => plainToInstance(Payment, { with: { amount: 1, code: 'x' } }), STRICT)).toHaveLength(1);
  });

  it('are the issues of a Standard Schema, each at its path', async () => {
    class Order {
      @ValidateNested()
      @Type(() => Item)
      item: Item;
    }
    const schema = toStandardSchema(Order, {
      transform: value => plainToInstance(Order, value),
      validator: STRICT,
    });

    const result = await schema['~standard'].validate({ item: { max_items: 1, maxItems: 2 } });

    expect(result).toMatchObject({
      issues: [{ message: 'property maxItems should not exist', path: ['item', 'maxItems'] }],
    });
  });

  it('are those of the classes that the mapped types make', async () => {
    class User {
      @IsString()
      name: string;

      @Exclude()
      @IsOptional()
      password?: string;
    }
    class Named extends PickType(User, ['name', 'password']) {}

    const errors = await errorsOf(() => plainToInstance(Named, { name: 'Ana', password: 'x' }), STRICT);

    expect(failuresOf(errors)).toEqual(['password: whitelistValidation']);
  });

  it('are recorded by plainToInstanceAsync too', async () => {
    const item = await plainToInstanceAsync(Item, { max_items: 1, maxItems: 2 });

    expect(failuresOf(validateSync(item, STRICT))).toEqual(['maxItems: whitelistValidation']);
  });

  it('stay without an error in an object that may have unknown properties', async () => {
    class Order {
      @ValidateNested({ whitelist: false })
      @Type(() => Item)
      item: Item;
    }
    const body = { item: { max_items: 1, maxItems: 2, extra: 3 }, toString: 4 };

    const errors = await errorsOf(() => plainToInstance(Order, body), STRICT);

    expect(failuresOf(errors)).toEqual(['toString: whitelistValidation']);
  });

  it('are nothing for whitelist alone, and without it', async () => {
    const make = (): Item => plainToInstance(Item, { max_items: 1, maxItems: 2 });

    expect(await errorsOf(make, { whitelist: true })).toEqual([]);
    expect(await errorsOf(make)).toEqual([]);
    expect(await errorsOf(make, { forbidNonWhitelisted: true })).toEqual([]);
  });

  it('are none when a function takes the key and gives no value: the class accepts it, and ignores it', async () => {
    class User {
      @IsString()
      name: string;

      @Transform(() => undefined, { toClassOnly: true })
      id?: number;
    }

    const make = (): User => plainToInstance(User, { name: 'Ana', id: 1 });

    expect(await errorsOf(make, STRICT)).toEqual([]);
    expect(make().id).toBeUndefined();
  });

  it('are none for a null that a condition of @Exclude() leaves out, which stands for no value', async () => {
    class Search {
      @Exclude({ if: ({ value }) => value === null })
      @IsInt()
      page = 1;

      @Exclude({ if: ({ value }) => value === 'admin' })
      role?: string;
    }

    expect(await errorsOf(() => plainToInstance(Search, { page: null }), STRICT)).toEqual([]);
    expect(failuresOf(await errorsOf(() => plainToInstance(Search, { role: 'admin' }), STRICT))).toEqual([
      'role: whitelistValidation',
    ]);
  });

  it('are none for what instanceToPlain wrote, read back with its names', async () => {
    class User {
      @IsString()
      name = 'Ana';

      @Expose()
      get label(): string {
        return this.name;
      }
    }
    const written = instanceToPlain(new User());

    expect(written).toEqual({ name: 'Ana', label: 'Ana' });
    expect(await errorsOf(() => plainToInstance(User, written, { direction: 'output' }), STRICT)).toEqual([]);
    expect(failuresOf(await errorsOf(() => plainToInstance(User, written), STRICT))).toEqual([
      'label: whitelistValidation',
    ]);
  });
});
