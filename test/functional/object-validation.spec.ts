import {
  Allow,
  IsDate,
  IsInt,
  IsString,
  MinLength,
  ValidateBy,
  ValidateNested,
  Validate,
  ValidatePromise,
  ValidatorConstraint,
  ValidateObject,
  VALIDATE_OBJECT,
  ValidationError,
  getMetadataStorage,
  useContainer,
  validate,
  validateSync,
} from '../../src';
import type { MemberDecorator, ValidationArguments, ValidatorConstraintInterface } from '../../src';
import { targetConstructorToSchema } from '../../src/json-schema';

/** The errors as plain data: property, constraints and children, without the values. */
function summary(errors: ValidationError[]): unknown[] {
  return errors.map(error => ({
    property: error.property,
    ...(error.constraints ? { constraints: error.constraints } : {}),
    ...(error.children?.length ? { children: summary(error.children) } : {}),
  }));
}

const inOrder = { validate: (booking: Booking): boolean => booking.start < booking.end };

@ValidateObject(inOrder)
class Booking {
  @IsDate() start: Date;
  @IsDate() end: Date;
}

function booking(start: unknown, end: unknown): Booking {
  return Object.assign(new Booking(), { start, end });
}

describe('@ValidateObject()', () => {
  it('passes an object that its validator accepts, and reports a failure on the object itself', () => {
    expect(validateSync(booking(new Date(1), new Date(2)))).toEqual([]);
    const errors = validateSync(booking(new Date(2), new Date(1)));

    expect(summary(errors)).toEqual([
      { property: '', constraints: { [VALIDATE_OBJECT]: 'Booking does not satisfy validateObject' } },
    ]);
    expect(errors[0]?.value).toBeInstanceOf(Booking);
    expect(errors[0]).not.toHaveProperty('target');
  });

  it('gives the validator the object as its value, the arguments of the rule and the root of the validation', () => {
    const received: ValidationArguments[] = [];
    @ValidateObject(
      {
        validate: (object: Pair, args): boolean => {
          received.push(args);
          return object.first === args.constraints[0];
        },
      },
      { constraints: ['a'] },
    )
    class Pair {
      @IsString() first = 'a';
    }
    const pair = new Pair();

    expect(validateSync(pair)).toEqual([]);
    expect(received).toEqual([
      { value: pair, object: pair, property: '', targetName: 'Pair', constraints: ['a'], root: pair },
    ]);
    expect(received[0]?.root).toBe(pair);
  });

  it('names its failure and builds its message from the name, the class and the constraints', () => {
    @ValidateObject(
      { validate: () => false, defaultMessage: () => '$target needs $constraint1' },
      { name: 'needsCode', constraints: ['a code'] },
    )
    @ValidateObject({ validate: () => false }, { name: 'second', message: args => `${args.targetName} fails twice` })
    class Order {}

    expect(summary(validateSync(new Order()))).toEqual([
      { property: '', constraints: { needsCode: 'Order needs a code', second: 'Order fails twice' } },
    ]);
  });

  it('reports on the property that the property option names, whether or not it has rules', () => {
    @ValidateObject({ validate: (object: Range) => object.low < object.high }, { name: 'ordered', property: 'high' })
    @ValidateObject({ validate: () => false }, { name: 'unchecked', property: 'note', message: '$property is wrong' })
    class Range {
      @IsInt() low = 2;
      @IsInt() high = 1;
      note = 'free text';
    }
    const errors = validateSync(new Range());

    expect(summary(errors)).toEqual([
      { property: 'high', constraints: { ordered: 'Range does not satisfy ordered' } },
      { property: 'note', constraints: { unchecked: 'note is wrong' } },
    ]);
    expect(errors[1]?.value).toBe('free text');
  });

  it('keeps the place of the property that it reports on, and comes last for the object or another property', async () => {
    const passesLater: MemberDecorator = ValidateBy({
      name: 'passesLater',
      async: true,
      validator: { validate: () => Promise.resolve(true) },
    });
    @ValidateObject({ validate: () => false }, { name: 'unchecked', properties: [], property: 'comment' })
    @ValidateObject({ validate: () => false }, { name: 'whole', properties: [] })
    @ValidateObject({ validate: () => false }, { name: 'ordered', properties: ['low', 'high'], property: 'high' })
    @ValidateObject({ validate: () => false }, { name: 'later', properties: ['low'], property: 'low' })
    class Range {
      @IsInt() low = 2;
      @passesLater high = 1;
      @IsInt() note = 'free text';
    }
    const places = ['low', 'high', 'note', '', 'comment'];

    expect(validateSync(new Range()).map(error => error.property)).toEqual(places);
    expect((await validate(new Range())).map(error => error.property)).toEqual(places);
  });

  it('reports on the object when the property option is empty', () => {
    @ValidateObject({ validate: () => false }, { name: 'never', property: '' })
    class Anything {
      @IsInt() count = 1;
    }
    const anything = new Anything();
    const errors = validateSync(anything);

    expect(summary(errors)).toEqual([{ property: '', constraints: { never: 'Anything does not satisfy never' } }]);
    expect(errors[0]?.value).toBe(anything);
    expect(getMetadataStorage().getTargetObjectValidationMetadatas(Anything, false, false)[0]?.errorProperty).toBe(
      undefined,
    );
  });

  it('runs once the properties it reads passed: all of them by default, or those of the properties option', () => {
    @ValidateObject({ validate: () => false }, { name: 'all' })
    @ValidateObject({ validate: () => false }, { name: 'datesOnly', properties: ['start', 'end'] })
    class Trip {
      @IsDate() start = new Date(1);
      @IsDate() end = new Date(2);
      @MinLength(3) title = 'ok';
    }

    expect(summary(validateSync(new Trip()))).toEqual([
      { property: 'title', constraints: { minLength: 'title must be longer than or equal to 3 characters' } },
      { property: '', constraints: { datesOnly: 'Trip does not satisfy datesOnly' } },
    ]);
    expect(summary(validateSync(Object.assign(new Trip(), { start: 'never', title: 'long enough' })))).toEqual([
      { property: 'start', constraints: { isDate: 'start must be a Date instance' } },
    ]);
  });

  it('reports the failure of a nested object under the property that holds it, and skips the rules of its parent', () => {
    @ValidateObject({ validate: (address: Address) => address.city !== address.street }, { name: 'distinct' })
    class Address {
      @IsString() city = 'Rome';
      @IsString() street = 'Rome';
    }
    const parentRule = jest.fn(() => true);
    @ValidateObject({ validate: parentRule })
    class Customer {
      @ValidateNested() address = new Address();
    }
    const errors = validateSync(new Customer());

    expect(summary(errors)).toEqual([
      {
        property: 'address',
        children: [{ property: '', constraints: { distinct: 'Address does not satisfy distinct' } }],
      },
    ]);
    expect(parentRule).not.toHaveBeenCalled();
    expect(errors[0]?.toString()).toBe(
      'An instance of an object has failed the validation:\n' +
        ' - property address has failed the following constraints: distinct \n',
    );
  });

  it('checks each item of a collection with the rules of its class', () => {
    class Shelf {
      @ValidateNested({ each: true }) bookings = [booking(new Date(1), new Date(2)), booking(new Date(3), new Date(2))];
    }

    expect(summary(validateSync(new Shelf()))).toEqual([
      {
        property: 'bookings',
        children: [
          { property: '1', children: [{ property: '', constraints: { validateObject: expect.any(String) } }] },
        ],
      },
    ]);
  });

  it('waits for the async rules of the properties and of the nested objects before it runs', async () => {
    const order: string[] = [];
    const slow = (name: string, valid: boolean) => ({
      validate: async (): Promise<boolean> => {
        await new Promise(resolve => setTimeout(resolve, 5));
        order.push(name);
        return valid;
      },
    });
    @ValidateObject(slow('inner', true), { async: true })
    class Inner {
      @IsString() name = 'inner';
    }
    @ValidateObject({
      validate: (): boolean => {
        order.push('outer');
        return false;
      },
    })
    class Outer {
      @ValidateNested() inner = new Inner();
      @ValidatePromise() @IsInt() count = Promise.resolve(3);
    }

    expect(summary(await validate(new Outer()))).toEqual([
      { property: '', constraints: { validateObject: 'Outer does not satisfy validateObject' } },
    ]);
    expect(order).toEqual(['inner', 'outer']);
  });

  it('waits for the async rules of the value that a promise property resolves to, which start late', async () => {
    @ValidatorConstraint({ name: 'slowFalse', async: true })
    class SlowFalse implements ValidatorConstraintInterface {
      async validate(): Promise<boolean> {
        await new Promise(resolve => setTimeout(resolve, 10));
        return false;
      }
    }
    class Child {
      @IsString() @Validate(SlowFalse) name = 'x';
    }
    const rule = jest.fn(() => true);
    @ValidateObject({ validate: rule })
    class Parent {
      // The rules of the child start once the promise resolved, after the object rule began to wait.
      @ValidatePromise() @ValidateNested() child = Promise.resolve(new Child());
    }

    expect(summary(await validate(new Parent()))).toEqual([
      { property: 'child', children: [{ property: 'name', constraints: { slowFalse: '' } }] },
    ]);
    expect(rule).not.toHaveBeenCalled();
  });

  it('is skipped when an async rule of a property fails', async () => {
    const rule = jest.fn(() => true);
    @ValidatorConstraint({ name: 'taken', async: true })
    class Taken implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return Promise.resolve(false);
      }
    }
    @ValidateObject({ validate: rule })
    class Signup {
      @IsString() @Validate(Taken) name = 'ada';
    }

    expect(summary(await validate(new Signup()))).toEqual([{ property: 'name', constraints: { taken: '' } }]);
    expect(rule).not.toHaveBeenCalled();
  });

  it('answers with a promise for validate, is skipped by validateSync when async, and fails when it is not', async () => {
    @ValidateObject({ validate: () => Promise.resolve(false) }, { async: true, name: 'remote' })
    class Remote {}
    @ValidateObject({ validate: () => Promise.resolve(false) }, { name: 'undeclared' })
    class Undeclared {}

    expect(summary(await validate(new Remote()))).toEqual([
      { property: '', constraints: { remote: 'Remote does not satisfy remote' } },
    ]);
    expect(validateSync(new Remote())).toEqual([]);
    expect(() => validateSync(new Undeclared())).toThrow(
      'The undeclared validator of Undeclared returned a promise in validateSync. Declare it with async: true, so ' +
        'that validateSync skips it, or use validate().',
    );
  });

  it('rejects the validation with what its validator throws', async () => {
    const failure = new Error('database down');
    @ValidateObject({
      validate: (): boolean => {
        throw failure;
      },
    })
    class Broken {}
    @ValidateObject({ validate: () => Promise.reject(failure) }, { async: true })
    class BrokenLater {
      @ValidateNested() inner = new Broken();
    }

    await expect(validate(new Broken())).rejects.toBe(failure);
    expect(() => validateSync(new Broken())).toThrow(failure);
    await expect(validate(new BrokenLater())).rejects.toBe(failure);
  });

  it('skips the object rules of an object once a validator under it has thrown', async () => {
    const failure = new Error('lookup failed');
    const rule = jest.fn(() => true);
    @ValidateObject({ validate: rule })
    class Holder {
      @ValidatePromise() @IsInt() count: Promise<number> = Promise.reject(failure);
    }

    await expect(validate(new Holder())).rejects.toBe(failure);
    expect(rule).not.toHaveBeenCalled();
  });

  it('takes a constraint class from the container, which can give it the services it queries', async () => {
    const lookups: object[] = [];
    @ValidatorConstraint({ name: 'uniqueAddress', async: true })
    class UniqueAddress implements ValidatorConstraintInterface {
      constructor(private readonly taken: string[]) {}

      validate(value: unknown): Promise<boolean> {
        lookups.push(value as object);
        return Promise.resolve(!this.taken.includes((value as Home).street));
      }
    }
    @ValidateObject(UniqueAddress)
    class Home {
      @IsString() street = 'Main Street';
    }
    useContainer({
      get: <T>(cls: unknown): T | undefined =>
        cls === UniqueAddress ? (new UniqueAddress(['Main Street']) as T) : undefined,
    });
    try {
      const homes = [new Home(), new Home()];
      const errors = await Promise.all(homes.map(home => validate(home)));

      expect(errors.map(summary)).toEqual([
        [{ property: '', constraints: { uniqueAddress: 'Home does not satisfy uniqueAddress' } }],
        [{ property: '', constraints: { uniqueAddress: 'Home does not satisfy uniqueAddress' } }],
      ]);
      expect(lookups).toEqual(homes);
    } finally {
      useContainer(undefined);
    }
  });

  it('runs the rules of the ancestors first, and a rule of a subclass replaces an inherited one of the same name', () => {
    const calls: string[] = [];
    const rule = (name: string) => ({
      validate: (): boolean => {
        calls.push(name);
        return false;
      },
    });
    @ValidateObject(rule('base'), { name: 'kept' })
    @ValidateObject(rule('replaced'), { name: 'shared' })
    class Base {}
    @ValidateObject(rule('own'), { name: 'shared' })
    class Child extends Base {}

    expect(Object.keys(validateSync(new Child())[0]?.constraints ?? {})).toEqual(['kept', 'shared']);
    expect(calls).toEqual(['base', 'own']);
    expect(
      getMetadataStorage()
        .getTargetObjectValidationMetadatas(Child, false, false)
        .map(rule => rule.name),
    ).toEqual(['kept', 'shared']);
    expect(getMetadataStorage().getTargetValidationMetadatas(Child, false, false)).toEqual([]);
  });

  it('keeps an inherited rule of another constraint class, which the name of its class names', () => {
    @ValidatorConstraint({ name: 'datesInOrder' })
    class DatesInOrder implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }
    @ValidatorConstraint({ name: 'withinBudget' })
    class WithinBudget implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }
    @ValidateObject(DatesInOrder)
    class Trip {}
    @ValidateObject(WithinBudget)
    class BusinessTrip extends Trip {}

    expect(validateSync(new BusinessTrip())[0]?.constraints).toEqual({
      datesInOrder: 'BusinessTrip does not satisfy datesInOrder',
      withinBudget: 'BusinessTrip does not satisfy withinBudget',
    });
  });

  it('names a rule without a name, and one whose constraint class has none, by the same default', () => {
    const Anonymous = (() =>
      class implements ValidatorConstraintInterface {
        validate(): boolean {
          return false;
        }
      })();
    ValidatorConstraint()(Anonymous);
    @ValidateObject({ validate: () => false })
    class Trip {}
    @ValidateObject(Anonymous)
    class BusinessTrip extends Trip {}

    expect(Object.keys(validateSync(new BusinessTrip())[0]?.constraints ?? {})).toEqual(['validateObject']);
    expect(getMetadataStorage().getTargetObjectValidationMetadatas(BusinessTrip, false, false)).toMatchObject([
      { target: BusinessTrip, constraintCls: Anonymous },
    ]);
  });

  it('applies by the groups of the validation, as the rules of properties do', () => {
    @ValidateObject({ validate: () => false }, { name: 'creating', groups: ['create'] })
    @ValidateObject({ validate: () => false }, { name: 'everywhere', always: true })
    @ValidateObject({ validate: () => false }, { name: 'ungrouped' })
    class Draft {}
    const keys = (options: Parameters<typeof validateSync>[1]): string[] =>
      Object.keys(validateSync(new Draft(), options)[0]?.constraints ?? {});

    expect(keys({ groups: ['create'] })).toEqual(['creating', 'everywhere']);
    expect(keys({ groups: ['update'] })).toEqual(['everywhere']);
    expect(keys({})).toEqual(['creating', 'everywhere', 'ungrouped']);
    expect(keys({ strictGroups: true })).toEqual(['everywhere', 'ungrouped']);
  });

  it('makes a class with no other rules a known class, and leaves the whitelist alone', () => {
    @ValidateObject({ validate: () => true }, { property: 'note' })
    class Memo {
      note = 'kept';
      @Allow() id = 1;
    }
    @ValidateObject({ validate: () => true }, { groups: ['other'] })
    class Grouped {}
    const memo = new Memo();

    expect(validateSync(memo, { forbidUnknownValues: true })).toEqual([]);
    expect(validateSync(new Grouped(), { forbidUnknownValues: true, groups: ['mine'] })).toEqual([]);
    expect(summary(validateSync(memo, { whitelist: true, forbidNonWhitelisted: true }))).toEqual([
      { property: 'note', constraints: { whitelistValidation: 'property note should not exist' } },
    ]);
  });

  it('with stopAtFirstError, skips a rule whose error already failed, and holds the next ones behind a pending one', async () => {
    const calls: string[] = [];
    const rule = (name: string, valid: boolean | Promise<boolean>) => ({
      validate: (): boolean | Promise<boolean> => {
        calls.push(name);
        return valid;
      },
    });
    @ValidateObject(rule('first', false), { name: 'first' })
    @ValidateObject(rule('second', false), { name: 'second' })
    @ValidateObject(rule('elsewhere', false), { name: 'elsewhere', property: 'note' })
    @ValidateObject(rule('again', false), { name: 'again', property: 'note' })
    class Strict {
      note = '';
    }
    @ValidateObject(rule('pending', Promise.resolve(false)), { name: 'pending', async: true })
    @ValidateObject(rule('after', false), { name: 'after' })
    class Held {}

    expect(summary(validateSync(new Strict(), { stopAtFirstError: true }))).toEqual([
      { property: '', constraints: { first: 'Strict does not satisfy first' } },
      { property: 'note', constraints: { elsewhere: 'Strict does not satisfy elsewhere' } },
    ]);
    expect(calls).toEqual(['first', 'elsewhere']);
    calls.length = 0;
    expect(summary(await validate(new Held(), { stopAtFirstError: true }))).toEqual([
      { property: '', constraints: { pending: 'Held does not satisfy pending' } },
    ]);
    expect(calls).toEqual(['pending']);
  });

  it('with stopAtFirstError, runs the rules after a pending one that passes, and waits for them', async () => {
    const answers = (valid: boolean): { validate: () => Promise<boolean> } => ({
      validate: () => new Promise(resolve => setTimeout(resolve, 1, valid)),
    });
    @ValidateObject(answers(true), { name: 'first', async: true })
    @ValidateObject(answers(true), { name: 'second', async: true })
    @ValidateObject(answers(false), { name: 'third', async: true })
    class Slow {}

    expect(summary(await validate(new Slow(), { stopAtFirstError: true }))).toEqual([
      { property: '', constraints: { third: 'Slow does not satisfy third' } },
    ]);
  });

  it('names its failure by its own name, not by that of its constraint class', () => {
    @ValidatorConstraint({ name: 'ofTheClass' })
    class IsConsistent implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }
    @ValidateObject(IsConsistent, { name: 'consistent' })
    class Form {}

    expect(Object.keys(validateSync(new Form())[0]?.constraints ?? {})).toEqual(['consistent']);
  });

  it('describes a failure of the object itself in toString, at the root and under a path', () => {
    const errors = validateSync(booking(new Date(2), new Date(1)));

    expect(errors[0]?.toString()).toBe(
      'An instance of an object has failed the validation:\n' +
        ' - the object has failed the following constraints: validateObject \n',
    );
  });

  it('adds nothing to the JSON Schema of the class', () => {
    class Plain {
      @IsDate() start: Date;
      @IsDate() end: Date;
    }

    expect(targetConstructorToSchema(Booking)).toEqual(targetConstructorToSchema(Plain));
  });

  it('decorates classes only, with a validator object or a constraint class', () => {
    class Unregistered {
      validate(): boolean {
        return true;
      }
    }

    expect(() => {
      class Member {
        // @ts-expect-error: a class decorator cannot decorate a property.
        @ValidateObject({ validate: () => true }) name = '';
      }
      return Member;
    }).toThrow(new TypeError('@ValidateObject() decorates a class.'));
    // What experimentalDecorators pass for a static member: the class, and then the key of the member.
    expect(() => {
      Reflect.apply(ValidateObject({ validate: () => true }), undefined, [class Holder {}, 'member']);
    }).toThrow(new TypeError('@ValidateObject() decorates a class.'));
    expect(() => ValidateObject({} as never)).toThrow(
      new TypeError(
        '@ValidateObject() takes an object with a validate method, or a class decorated with @ValidatorConstraint.',
      ),
    );
    expect(() => ValidateObject(Unregistered)).toThrow(
      new TypeError('Unregistered is used as a constraint, but has no @ValidatorConstraint decorator.'),
    );
  });
});
