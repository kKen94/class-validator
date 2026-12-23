import {
  IsNumber,
  IsString,
  ValidateBy,
  ValidateIf,
  ValidateNested,
  ValidatePromise,
  toStandardSchema,
  validate,
  validateSync,
} from '../../src';
import type { MemberDecorator, ValidationArguments, ValidationOptions } from '../../src';
import { errorsOf, failuresOf } from '../fixtures/failures';

/** A rule that records the root and the object of each value it checks, and fails for the ones the root forbids. */
function NotForbiddenBy(seen: { root: object; object: object }[], options?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name: 'notForbidden',
      validator: {
        validate: (value, args: ValidationArguments): boolean => {
          seen.push({ root: args.root, object: args.object });
          return !(args.root as Order).forbidden.includes(value as string);
        },
        defaultMessage: (args: ValidationArguments) => `$property is forbidden by ${(args.root as Order).name}`,
      },
    },
    options,
  );
}

const seen: { root: object; object: object }[] = [];

class Line {
  @NotForbiddenBy(seen) code = 'x';
}

class Order {
  name = 'order 1';
  forbidden = ['x'];
  @ValidateNested() line = new Line();
  @ValidateNested({ each: true }) lines = [new Line()];
  @ValidateNested({ each: true }) byKey = new Map([['first', new Line()]]);
  @ValidatePromise() @ValidateNested() later = Promise.resolve(new Line());
  @NotForbiddenBy(seen, { each: true }) codes = ['y', 'x'];
}

describe('the root of a validation', () => {
  beforeEach(() => {
    seen.length = 0;
  });

  it('is the object given to validate, for the rules of every object nested in it, at any depth', async () => {
    const order = new Order();
    const errors = await validate(order);

    // One check for each Line, and one for each item of codes.
    expect(seen.length).toBe(6);
    expect(seen.every(({ root }) => root === order)).toBe(true);
    expect(seen.filter(({ object }) => object instanceof Line).length).toBe(4);
    expect(errors.find(error => error.property === 'line')?.children?.[0]?.constraints).toEqual({
      notForbidden: 'code is forbidden by order 1',
    });
  });

  it('is the object given to validateSync, which skips the promise', () => {
    const order = new Order();
    validateSync(order);

    expect(seen.length).toBe(5);
    expect(seen.every(({ root }) => root === order)).toBe(true);
  });

  it('is the instance that a Standard Schema validator builds', async () => {
    class Named {
      @IsString() name: unknown;
      @NotForbiddenBy(seen) code: unknown;
      forbidden: string[] = [];
    }
    const transform = (plain: object): Named => Object.assign(new Named(), plain);
    const result = await toStandardSchema(Named, { transform })['~standard'].validate({ name: 'a', code: 'z' });

    expect(result.issues).toBeUndefined();
    expect(seen[0]?.root).toBeInstanceOf(Named);
    expect(seen[0]?.root).toBe(seen[0]?.object);
  });
});

describe('the parent of a nested object', () => {
  class Item {
    @ValidateIf((item: Item, _value, { root }) => parentOf(item, root as Basket)?.kind === 'physical')
    @IsNumber()
    weight?: number;
  }
  class Parcel {
    @ValidateNested({ each: true }) items = [new Item()];
    constructor(readonly kind: string) {}
  }
  class Basket {
    @ValidateNested({ each: true }) parcels = [new Parcel('digital'), new Parcel('physical')];
  }
  const parentOf = (item: Item, basket: Basket): Parcel | undefined =>
    basket.parcels.find(parcel => parcel.items.includes(item));

  it('is found by identity from the root', async () => {
    expect(failuresOf(await errorsOf(() => new Basket()))).toEqual(['parcels.1.items.0.weight: isNumber']);
  });
});
