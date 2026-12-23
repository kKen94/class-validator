import { Discriminator, plainToInstance, TransformationError, Type } from '@kken94/class-transformer';
import {
  IsNumber,
  IsString,
  min,
  ValidateBy,
  ValidateNested,
  validate,
  validateSync,
  ValidationDepthExceededError,
} from '../../src';
import type { MemberDecorator, ValidationArguments, ValidationError, ValidatorOptions } from '../../src';
import { messagesOf } from '../fixtures/failures';

// The examples of docs/nestjs.md and docs/custom-rules.md that no other test holds. Those for NestJS are written here
// without it.

class Address {
  @IsString() city: unknown;
}

describe('the list of the issues of a request', () => {
  function issuesOf(errors: ValidationError[], parents: string[] = []): { path: string; message: string }[] {
    return errors.flatMap(({ property, constraints = {}, children = [] }) => {
      const path = property === '' ? parents : [...parents, property];
      const own = Object.values(constraints).map(message => ({ path: path.join('.'), message }));
      return [...own, ...issuesOf(children, path)];
    });
  }

  it('tells which of two nested objects is wrong, and which item', () => {
    class Order {
      @ValidateNested() billing = Object.assign(new Address(), { city: 'Rome' });
      @ValidateNested() shipping = new Address();
      @IsString({ each: true }) tags: unknown = ['a', 1];
    }

    expect(issuesOf(validateSync(new Order()))).toEqual([
      { path: 'shipping.city', message: 'city must be a string' },
      { path: 'tags.1', message: 'tags[1] must be a string' },
    ]);
  });

  it('gives a value that is no object the path of the value itself', () => {
    expect(issuesOf(validateSync({}))).toEqual([
      { path: '', message: 'an unknown value was passed to the validate function' },
    ]);
  });
});

describe('the errors that a wrong body throws', () => {
  @Discriminator({ property: 'kind', subTypes: () => [{ name: 'circle', value: Circle }] })
  abstract class Shape {}
  class Circle extends Shape {
    @IsNumber() radius: unknown;
  }
  class Drawing {
    @ValidateNested() @Type(() => Shape) shape?: Shape;
    @ValidateNested() inner?: Drawing;
  }

  it('are of two classes', () => {
    expect(() => plainToInstance(Drawing, { shape: { kind: 'x' } })).toThrow(TransformationError);
    expect(() => plainToInstance(Drawing, 'x' as unknown as object)).toThrow(TransformationError);
    const deep = JSON.parse(`{"inner":${'['.repeat(100)}${']'.repeat(100)}}`) as object;
    expect(() => plainToInstance(Drawing, deep)).toThrow(TransformationError);
    let drawing = new Drawing();
    for (let level = 0; level < 100; level++) drawing = Object.assign(new Drawing(), { inner: drawing });
    expect(() => validateSync(drawing)).toThrow(ValidationDepthExceededError);
  });
});

describe('a rule that reads the context', () => {
  it('has a limit that changes with each call', () => {
    const IsLegalWage = (): MemberDecorator =>
      ValidateBy({
        name: 'isLegalWage',
        validator: {
          validate: (value, args) => min(value, (args.context as { minimumWage: number }).minimumWage),
          defaultMessage: ({ context }: ValidationArguments<object, { minimumWage: number }>) =>
            `$property must not be less than ${String(context.minimumWage)}`,
        },
      });
    class Job {
      @IsLegalWage() wage = 10;
    }

    expect(validateSync(new Job(), { context: { minimumWage: 9 } })).toEqual([]);
    expect(messagesOf(validateSync(new Job(), { context: { minimumWage: 12 } }))).toEqual([
      'wage must not be less than 12',
    ]);
  });

  it('validates the items of a collection of the application with the options of the call', async () => {
    class Addresses {
      readonly #items = [Object.assign(new Address(), { city: 'Rome', evil: 1 })];
      [Symbol.iterator](): Iterator<Address> {
        return this.#items[Symbol.iterator]();
      }
    }
    const ValidateItems = (): MemberDecorator =>
      ValidateBy({
        name: 'validateItems',
        async: true,
        validator: {
          validate: async (items, { context }: ValidationArguments<object, ValidatorOptions>) => {
            const errors = await Promise.all([...(items as Iterable<object>)].map(item => validate(item, context)));
            return errors.flat().length === 0;
          },
          defaultMessage: () => '$property has wrong items',
        },
      });
    class Person {
      @ValidateItems() addresses = new Addresses();
    }
    const validateWith = (object: object, options: ValidatorOptions): Promise<ValidationError[]> =>
      validate(object, { ...options, context: options });

    expect(await validateWith(new Person(), {})).toEqual([]);
    expect(messagesOf(await validateWith(new Person(), { whitelist: true, forbidNonWhitelisted: true }))).toEqual([
      'addresses has wrong items',
    ]);
  });
});
