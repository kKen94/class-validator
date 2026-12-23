import {
  AllowIf,
  IsOptional,
  IsString,
  IsUndefinable,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  validate,
} from '../../src';
import type { ValidatorOptions } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';
import { PartialType } from '../../src/mapped-types';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

class Address {
  @IsString() city: unknown;
}

describe('a missing value under @ValidateNested()', () => {
  it('fails as any value that is no object, no collection or no record', async () => {
    class Order {
      @ValidateNested() address: unknown;
      @ValidateNested({ each: true }) others: unknown;
      @ValidateNested({ each: 'record' }) byName: unknown;
    }

    expect(messagesOf(await errorsOf(() => new Order()))).toEqual([
      'address must be an object',
      'others must be an array',
      'byName must be an object',
    ]);
    expect(failuresOf(await errorsOf(() => new Order()))).toEqual([
      'address: nestedValidation',
      'others: isArray',
      'byName: isObject',
    ]);
  });

  it('fails when a promise resolves to it', async () => {
    class Order {
      @ValidatePromise() @ValidateNested() address: unknown = Promise.resolve(undefined);
    }

    expect(failuresOf(await validate(new Order()))).toEqual(['address: nestedValidation']);
  });

  it('is let through by the conditions of the property and by the options that skip it', async () => {
    class Order {
      @IsOptional() @ValidateNested() first: unknown;
      @IsUndefinable() @ValidateNested({ each: true }) second: unknown;
      @ValidateIf(() => false) @ValidateNested({ each: 'record' }) third: unknown;
      @AllowIf(() => false) @ValidateNested() fourth: unknown;
    }
    class Strict {
      @ValidateNested() address: unknown;
      @ValidateNested({ each: true }) others: unknown;
    }

    expect(await errorsOf(() => new Order())).toEqual([]);
    expect(await errorsOf(() => new Strict(), { skipUndefinedProperties: true })).toEqual([]);
    expect(await errorsOf(() => new Strict(), { skipMissingProperties: true })).toEqual([]);
    expect(failuresOf(await errorsOf(() => new Strict(), { skipNullProperties: true }))).toEqual([
      'address: nestedValidation',
      'others: isArray',
    ]);
  });

  it('is let through in a class made with PartialType()', async () => {
    class Order {
      @ValidateNested() address: unknown;
      @ValidateNested({ each: true }) others: unknown;
    }

    expect(await errorsOf(() => new (PartialType(Order))())).toEqual([]);
  });
});

describe('the groups of @ValidateNested()', () => {
  class Order {
    @ValidateNested() plain: unknown;
    @ValidateNested({ each: true }) plainList: unknown;
    @ValidateNested({ groups: ['create'] }) created: unknown;
    @ValidateNested({ groups: ['create'], each: true }) createdList: unknown;
    @ValidateNested({ always: true }) always: unknown;
    @ValidateNested({ always: true, each: 'record' }) alwaysRecord: unknown;
    @ValidateNested({ always: false }) never: unknown;
  }

  /** The properties of an empty order that fail. */
  const required = async (options: ValidatorOptions): Promise<string[]> =>
    (await errorsOf(() => new Order(), options)).map(error => error.property);

  it('require the object when they match, and with always, but not when the rule has none and the validation some', async () => {
    const all = ['plain', 'plainList', 'created', 'createdList', 'always', 'alwaysRecord', 'never'];

    expect(await required({})).toEqual(all);
    expect(await required({ groups: [] })).toEqual(all);
    expect(await required({ groups: ['create'] })).toEqual(['created', 'createdList', 'always', 'alwaysRecord']);
    expect(await required({ groups: ['edit'] })).toEqual(['always', 'alwaysRecord']);
    expect(await required({ groups: ['edit'], always: true })).toEqual([
      'plain',
      'plainList',
      'always',
      'alwaysRecord',
    ]);
  });

  it('never let null or a value of another shape through', async () => {
    const make = (value: unknown) => (): Order =>
      Object.assign(new Order(), { plain: value, plainList: value, always: {}, alwaysRecord: {} });

    for (const value of [null, 'Rome', 5]) {
      expect(failuresOf(await errorsOf(make(value), { groups: ['edit'], forbidUnknownValues: false }))).toEqual([
        'plain: nestedValidation',
        'plainList: isArray',
      ]);
    }
  });

  it('do not change what is validated in an object that is there', async () => {
    const make = (): Order =>
      Object.assign(new Order(), {
        plain: new Address(),
        plainList: [new Address()],
        always: Object.assign(new Address(), { city: 'Rome' }),
        alwaysRecord: {},
      });

    expect(failuresOf(await errorsOf(make, { groups: ['edit'], always: true }))).toEqual([
      'plain.city: isString',
      'plainList.0.city: isString',
    ]);
  });

  it('list the property among the required ones of the schema by the same rule', () => {
    const requiredIn = (options: object): string[] | undefined => targetConstructorToSchema(Order, options).required;

    expect(requiredIn({})).toHaveLength(7);
    expect(requiredIn({ groups: ['create'] })).toEqual(['created', 'createdList', 'always', 'alwaysRecord']);
    expect(requiredIn({ groups: ['edit'] })).toEqual(['always', 'alwaysRecord']);
    expect(requiredIn({ groups: ['edit'], always: true })).toEqual(['plain', 'plainList', 'always', 'alwaysRecord']);
  });
});
