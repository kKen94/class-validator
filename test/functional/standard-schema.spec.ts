import {
  Discriminator,
  DiscriminatorError,
  MaxDepthExceededError,
  Transform,
  TransformationError,
  Type,
  plainToInstance,
} from '@kken94/class-transformer';
import {
  ArrayMaxSize,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MinLength,
  Validate,
  ValidateBy,
  ValidateNested,
  ValidatePromise,
  ValidatorConstraint,
  toStandardSchema,
} from '../../src';
import type { StandardSchemaV1, ValidationArguments, ValidatorConstraintInterface } from '../../src';

class Address {
  @MinLength(3)
  city: string;

  constructor(city: string) {
    this.city = city;
  }
}

class User {
  @IsString()
  name: unknown;

  @Max(120)
  age = 30;

  @IsOptional()
  @ValidateNested()
  address?: Address;
}

/** Builds a user from an input object, as plainToInstance of class-transformer does. */
function toUser(plain: object): User {
  return Object.assign(new User(), plain);
}

type Result = StandardSchemaV1.Result<unknown>;

/** The result of a validation that answers at once. */
function resultOf(answer: Result | Promise<Result>): Result {
  if (answer instanceof Promise) throw new Error('The validator answered with a promise.');
  return answer;
}

/** The issues of a validation that answers at once. */
function issuesOf(answer: Result | Promise<Result>): readonly StandardSchemaV1.Issue[] | undefined {
  return resultOf(answer).issues;
}

@ValidatorConstraint({ name: 'isFree', async: true })
class IsFree implements ValidatorConstraintInterface {
  async validate(value: unknown): Promise<boolean> {
    await Promise.resolve();
    return value !== 'admin';
  }
}

@ValidatorConstraint({ name: 'breaks' })
class Breaks implements ValidatorConstraintInterface {
  validate(): boolean {
    throw new Error('The check broke.');
  }
}

// Clears the lines of an order and replaces its buyer, as a validator that changes the object would.
@ValidatorConstraint({ name: 'rewrites' })
class Rewrites implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    const order = args.object as { lines: Map<unknown, unknown>; buyer: unknown };
    order.lines.clear();
    order.buyer = [];
    return true;
  }
}

describe('toStandardSchema', () => {
  it('takes a class, which a cycle of imports can leave undefined', () => {
    expect(() => toStandardSchema(undefined as unknown as typeof User)).toThrow(
      new TypeError('toStandardSchema() takes a class, not undefined.'),
    );
  });

  it('makes a frozen Standard Schema validator of version 1', () => {
    const schema = toStandardSchema(User);

    expect(schema['~standard']).toEqual({
      version: 1,
      vendor: '@kken94/class-validator',
      validate: expect.any(Function),
    });
    expect(Object.isFrozen(schema)).toBe(true);
    expect(Object.isFrozen(schema['~standard'])).toBe(true);
  });

  it('answers at once, with the instance that the transform built, for synchronous rules and transform', () => {
    let built: User | undefined;
    const schema = toStandardSchema(User, {
      transform: plain => {
        built = toUser(plain);
        return built;
      },
    });

    const result = resultOf(schema['~standard'].validate({ name: 'Ann' }));

    expect(result).toEqual({ value: expect.any(User) });
    expect(result.issues).toBeUndefined();
    expect((result as StandardSchemaV1.SuccessResult<User>).value).toBe(built);
  });

  it('answers with a promise for an async rule, the value of a @ValidatePromise() property and an async transform', async () => {
    class Account {
      @Validate(IsFree)
      name = 'admin';
    }
    class Draft {
      @ValidatePromise()
      @IsString()
      title: Promise<unknown> = Promise.resolve(1);
    }

    const asyncRule = toStandardSchema(Account)['~standard'].validate(new Account());
    const promisedValue = toStandardSchema(Draft)['~standard'].validate(new Draft());
    const asyncTransform = toStandardSchema(User, { transform: plain => Promise.resolve(toUser(plain)) })[
      '~standard'
    ].validate({ name: 'Ann' });

    expect(asyncRule).toBeInstanceOf(Promise);
    expect(promisedValue).toBeInstanceOf(Promise);
    expect(asyncTransform).toBeInstanceOf(Promise);
    await expect(asyncRule).resolves.toEqual({ issues: [{ message: 'isFree', path: ['name'] }] });
    await expect(promisedValue).resolves.toEqual({ issues: [{ message: 'title must be a string', path: ['title'] }] });
    await expect(asyncTransform).resolves.toEqual({ value: expect.any(User) });
  });

  it.each([null, undefined, 'Ann', 7, true, [], [{ name: 'Ann' }], () => ({ name: 'Ann' })])(
    'fails %p with one issue without a path, and never transforms it',
    value => {
      const transform = jest.fn(toUser);
      const schema = toStandardSchema(User, { transform });

      expect(schema['~standard'].validate(value)).toEqual({ issues: [{ message: 'value must be an object' }] });
      expect(transform).not.toHaveBeenCalled();
    },
  );

  it('passes only the instances of the class without a transform', () => {
    class Admin extends User {}
    const validate = toStandardSchema(User)['~standard'].validate;
    const admin = Object.assign(new Admin(), { name: 'Ann' });

    expect(validate({ name: 'Ann' })).toEqual({ issues: [{ message: 'value must be an instance of User' }] });
    expect(resultOf(validate(admin))).toEqual({ value: admin });
    expect(issuesOf(validate(new User()))).toEqual([{ message: 'name must be a string', path: ['name'] }]);
  });

  it('throws when the transform returns anything but an instance of the class, and rejects when it is async', async () => {
    const error = new TypeError(
      'The transform of toStandardSchema(User) returned a value that is not an instance of User.',
    );
    const plain = toStandardSchema(User, { transform: plain => plain as User })['~standard'];
    const promised = toStandardSchema(User, { transform: plain => Promise.resolve(plain as User) })['~standard'];

    expect(() => plain.validate({ name: 'Ann' })).toThrow(error);
    await expect(promised.validate({ name: 'Ann' })).rejects.toThrow(error);
  });

  it('names the class without a name in its messages', () => {
    const Anonymous = (() => class {})();

    expect(toStandardSchema(Anonymous)['~standard'].validate({})).toEqual({
      issues: [{ message: 'value must be an instance of the class' }],
    });
  });

  describe('issues', () => {
    class Member {
      @IsNotEmpty()
      name: string;

      constructor(name: string) {
        this.name = name;
      }
    }

    it('give the path of each failed property, nested ones included', () => {
      const user = toUser({ name: 1, age: 150, address: new Address('Ry') });

      expect(issuesOf(toStandardSchema(User)['~standard'].validate(user))).toEqual([
        { message: 'name must be a string', path: ['name'] },
        { message: 'age must not be greater than 120', path: ['age'] },
        { message: 'city must be longer than or equal to 3 characters', path: ['address', 'city'] },
      ]);
    });

    it('name the items of arrays and Sets by their position, and the entries of Maps by their key', () => {
      const key = { id: 1 };
      class Club {
        @ValidateNested({ each: true })
        members = [new Member('Ann'), new Member('')];

        @ValidateNested({ each: true })
        guests = new Set([new Member(''), new Member('Bob')]);

        @ValidateNested({ each: true })
        roles = new Map<unknown, Member>([
          ['chair', new Member('')],
          [2, new Member('')],
          [key, new Member('')],
          ['2', new Member('')],
        ]);

        @IsString({ each: true })
        tags = ['a', 1];

        @IsString({ each: 'record' })
        notes: Record<string, unknown> = { en: 'a', 2: 1, '': 2 };
      }

      expect(issuesOf(toStandardSchema(Club)['~standard'].validate(new Club()))).toEqual([
        { message: 'name should not be empty', path: ['members', 1, 'name'] },
        { message: 'name should not be empty', path: ['guests', 0, 'name'] },
        { message: 'name should not be empty', path: ['roles', 'chair', 'name'] },
        { message: 'name should not be empty', path: ['roles', 2, 'name'] },
        { message: 'name should not be empty', path: ['roles', '[object Object]', 'name'] },
        { message: 'name should not be empty', path: ['roles', '2', 'name'] },
        { message: 'tags[1] must be a string', path: ['tags', 1] },
        { message: 'notes["2"] must be a string', path: ['notes', '2'] },
        { message: 'notes[""] must be a string', path: ['notes', ''] },
      ]);
    });

    it('come from the constraints of a property, then from its nested values', () => {
      class Team {
        @ArrayMaxSize(1)
        @ValidateNested({ each: true })
        members = [new Member('Ann'), new Member('')];
      }

      expect(issuesOf(toStandardSchema(Team)['~standard'].validate(new Team()))).toEqual([
        { message: 'members must contain no more than 1 elements', path: ['members'] },
        { message: 'name should not be empty', path: ['members', 1, 'name'] },
      ]);
    });

    it('give the unknown value no path of its own', () => {
      class Plain {}
      class Holder {
        @ValidateNested()
        meta: object = { note: 'no class' };
      }
      const unknownValue = 'an unknown value was passed to the validate function';

      expect(issuesOf(toStandardSchema(Plain)['~standard'].validate(new Plain()))).toEqual([{ message: unknownValue }]);
      expect(issuesOf(toStandardSchema(Holder)['~standard'].validate(new Holder()))).toEqual([
        { message: unknownValue, path: ['meta'] },
      ]);
    });

    it('take the key of a constraint whose message is empty, as with dismissDefaultMessages', () => {
      const schema = toStandardSchema(User, { validator: { dismissDefaultMessages: true } });

      expect(issuesOf(schema['~standard'].validate(toUser({ age: 150 })))).toEqual([
        { message: 'isString', path: ['name'] },
        { message: 'max', path: ['age'] },
      ]);
    });

    it('keep the positions and the keys of the items, whatever a validator changes after them', () => {
      class Order {
        @ValidateNested({ each: true })
        lines = new Map([[2, new Member('')]]);

        @ValidateNested()
        buyer: Member | Member[] = new Member('');

        @ValidatePromise()
        @ValidateNested({ each: true })
        gifts = Promise.resolve([new Member('')]);

        // Its rule runs after those of the properties above.
        @Validate(Rewrites)
        stamp = 1;
      }

      return expect(toStandardSchema(Order)['~standard'].validate(new Order())).resolves.toEqual({
        issues: [
          { message: 'name should not be empty', path: ['lines', 2, 'name'] },
          { message: 'name should not be empty', path: ['buyer', 'name'] },
          { message: 'name should not be empty', path: ['gifts', 0, 'name'] },
        ],
      });
    });
  });

  it('applies the options of the validation', () => {
    class Signup {
      @MinLength(8, { groups: ['create'] })
      @IsString({ groups: ['update'] })
      password: unknown = 'short';
    }
    const signup = Object.assign(new Signup(), { extra: true });
    const schema = toStandardSchema(Signup, {
      validator: { groups: ['create'], whitelist: true, forbidNonWhitelisted: true },
    });

    expect(issuesOf(schema['~standard'].validate(signup))).toEqual([
      { message: 'property extra should not exist', path: ['extra'] },
      { message: 'password must be longer than or equal to 8 characters', path: ['password'] },
    ]);
  });

  describe('the errors of class-transformer', () => {
    @Discriminator({
      property: 'kind',
      subTypes: () => [
        { name: 'circle', value: Circle },
        { name: 'square', value: Square },
      ],
    })
    abstract class Shape {
      @IsString()
      label: string;
    }
    class Circle extends Shape {
      @Max(10)
      radius: number;
    }
    class Square extends Shape {
      @Max(10)
      side: number;
    }
    class Drawing {
      @ValidateNested({ each: true })
      @Type(() => Shape)
      shapes: Shape[];
    }
    class Folder {
      @IsOptional()
      @ValidateNested()
      @Type(() => Folder)
      inner?: unknown;
    }
    class Trip {
      @Transform(({ value }) => {
        const stops = value as string[][];
        stops.forEach((day, index) => {
          const wrong = day.indexOf('x');
          if (wrong !== -1) throw new TransformationError('must be a town', { path: [index, wrong] });
        });
        return stops;
      })
      stops: string[][];
    }
    const fail = (error: Error): never => {
      throw error;
    };
    const wrongKind = {
      shapes: [
        { kind: 'circle', label: 'a', radius: 1 },
        { kind: 'star', label: 'b' },
      ],
    };
    const tooDeep = { inner: { inner: { inner: {} } } };

    it('validate the instance of the subclass that an abstract class with a discriminator gives', () => {
      const schema = toStandardSchema(Shape, { transform: plain => plainToInstance(Shape, plain) });

      const valid = schema['~standard'].validate({ kind: 'square', label: 'a', side: 2 });
      expect(valid).toEqual({ value: { label: 'a', side: 2 } });
      expect((valid as StandardSchemaV1.SuccessResult<Shape>).value).toBeInstanceOf(Square);
      expect(schema['~standard'].validate({ kind: 'square', label: 'a', side: 20 })).toEqual({
        issues: [{ message: 'side must not be greater than 10', path: ['side'] }],
      });
    });

    it('become an issue for a name that the discriminator does not know, with the path of the name', () => {
      expect(() => plainToInstance(Drawing, wrongKind)).toThrow(DiscriminatorError);

      const schema = toStandardSchema(Drawing, { transform: plain => plainToInstance(Drawing, plain) });
      expect(schema['~standard'].validate(wrongKind)).toEqual({
        issues: [{ message: 'kind must be one of the following values: circle, square', path: ['shapes', 1, 'kind'] }],
      });
      const shape = toStandardSchema(Shape, { transform: plain => plainToInstance(Shape, plain) });
      expect(shape['~standard'].validate({ label: 'a' })).toEqual({
        issues: [{ message: 'kind must be one of the following values: circle, square', path: ['kind'] }],
      });
    });

    it.each<[string, () => unknown, StandardSchemaV1.Issue]>([
      [
        'a text given in place of an object, without a path',
        () => plainToInstance(Shape, 'circle' as unknown as object),
        { message: 'The value must be an object, not a string, to become an instance of Shape' },
      ],
      [
        'a value that a function of @Transform() refuses',
        () => plainToInstance(Trip, { stops: [['Rome'], ['Rome', 'x']] }),
        { message: 'stops[1][1] must be a town', path: ['stops', 1, 1] },
      ],
      [
        'a key that is no identifier',
        () => fail(new TransformationError('is wrong', { path: ['a', 'b c', 'd e', 0] })),
        { message: '"d e"[0] is wrong', path: ['a', 'b c', 'd e', 0] },
      ],
      [
        'a list that the function transforms by itself',
        () => fail(new TransformationError('is wrong', { path: [0, 1] })),
        { message: '[0][1] is wrong', path: [0, 1] },
      ],
    ])('become an issue for %s', (_name, transform, issue) => {
      const schema = toStandardSchema(Trip, { transform: transform as () => Trip });

      expect(schema['~standard'].validate({})).toEqual({ issues: [issue] });
    });

    it('become an issue without a path for a value nested too deep', () => {
      const transform = (plain: object): Folder => plainToInstance(Folder, plain, { maxDepth: 2 });
      expect(() => transform(tooDeep)).toThrow(MaxDepthExceededError);

      expect(toStandardSchema(Folder, { transform })['~standard'].validate(tooDeep)).toEqual({
        issues: [{ message: 'The value is nested more than 2 levels deep, the limit of the maxDepth option.' }],
      });
    });

    it('become the same issues when the transform rejects with them', async () => {
      const drawing = toStandardSchema(Drawing, {
        transform: async plain => Promise.resolve(plainToInstance(Drawing, plain)),
      });
      const folder = toStandardSchema(Folder, {
        transform: async plain => Promise.resolve(plainToInstance(Folder, plain, { maxDepth: 2 })),
      });

      await expect(drawing['~standard'].validate(wrongKind)).resolves.toEqual({
        issues: [{ message: 'kind must be one of the following values: circle, square', path: ['shapes', 1, 'kind'] }],
      });
      await expect(folder['~standard'].validate(tooDeep)).resolves.toEqual({
        issues: [{ message: 'The value is nested more than 2 levels deep, the limit of the maxDepth option.' }],
      });
    });

    it('leave validate() when a validator throws them, for a value of its own', () => {
      class Settings {
        @ValidateBy({
          name: 'holdsShape',
          validator: { validate: value => plainToInstance(Shape, JSON.parse(String(value)) as object) !== undefined },
        })
        shape = '{ "kind": "star" }';
      }

      expect(() => toStandardSchema(Settings)['~standard'].validate(new Settings())).toThrow(DiscriminatorError);
    });

    it('leave validate() when they are any other, whatever is thrown', async () => {
      for (const thrown of [new TypeError('A wrong declaration.'), 'a text', undefined, null]) {
        const throws = toStandardSchema(Drawing, {
          transform: () => {
            // eslint-disable-next-line @typescript-eslint/only-throw-error -- an application may throw any value.
            throw thrown;
          },
        });
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- and reject with any value.
        const rejects = toStandardSchema(Drawing, { transform: () => Promise.reject(thrown) });

        let caught: unknown = 'nothing';
        try {
          void throws['~standard'].validate({});
        } catch (error) {
          caught = error;
        }
        expect(caught).toBe(thrown);
        await expect(rejects['~standard'].validate({})).rejects.toBe(thrown);
      }
    });
  });

  it('gives an issue without a path to a value nested deeper than the validation walks, at once or later', async () => {
    class Folder {
      @IsOptional()
      @ValidateNested()
      inner?: Folder;

      @IsOptional()
      @ValidatePromise()
      @ValidateNested()
      later?: Promise<Folder>;
    }
    const chain = (levels: number): Folder =>
      Object.assign(new Folder(), levels > 1 ? { inner: chain(levels - 1) } : {});
    const schema = toStandardSchema(Folder, { validator: { maxDepth: 2 } });
    const tooDeep = {
      issues: [{ message: 'The value is nested more than 2 levels deep, the limit of the maxDepth option.' }],
    };

    expect(schema['~standard'].validate(chain(2))).toEqual({ value: chain(2) });
    expect(schema['~standard'].validate(chain(3))).toEqual(tooDeep);
    const later = Object.assign(new Folder(), { later: Promise.resolve(chain(2)) });
    await expect(schema['~standard'].validate(later)).resolves.toEqual(tooDeep);
  });

  it('throws the error of a validator, and rejects with it once the pending validators have settled', async () => {
    class Broken {
      @Validate(Breaks)
      name = 'Ann';
    }
    class BrokenLater {
      @Validate(IsFree)
      name = 'Ann';

      @Validate(Breaks)
      title = 'Hello';
    }

    expect(() => toStandardSchema(Broken)['~standard'].validate(new Broken())).toThrow('The check broke.');
    await expect(toStandardSchema(BrokenLater)['~standard'].validate(new BrokenLater())).rejects.toThrow(
      'The check broke.',
    );
  });

  it('serves a consumer that knows the types of the specification only', async () => {
    async function standardValidate<S extends StandardSchemaV1>(
      schema: S,
      input: StandardSchemaV1.InferInput<S>,
    ): Promise<StandardSchemaV1.InferOutput<S>> {
      const result = await schema['~standard'].validate(input);
      if (result.issues) throw new Error(result.issues.map(issue => issue.message).join('; '));
      return result.value;
    }
    const schema = toStandardSchema(User, { transform: toUser });

    await expect(standardValidate(schema, { name: 'Ann' })).resolves.toMatchObject({ name: 'Ann' });
    await expect(standardValidate(schema, { name: 1 })).rejects.toThrow('name must be a string');
  });
});
