import {
  AllowIf,
  IsNotEmpty,
  IsNumber,
  ValidateIf,
  IsOptional,
  Equals,
  IsNullable,
  IsUndefinable,
  IsString,
  IsUrl,
  MinLength,
  ValidateNested,
  ValidatePromise,
} from '../../src/decorators/index';
import { validate, validateSync } from '../../src';
import type { ValidationArguments } from '../../src';
import { errorsOf, failuresOf } from '../fixtures/failures';

describe('conditional validation', () => {
  it("shouldn't validate a property when the condition is false", () => {
    expect.assertions(1);

    class MyClass {
      @ValidateIf(() => false)
      @IsNotEmpty()
      title: string;
    }

    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it('should validate a property when the condition is true', () => {
    expect.assertions(5);

    class MyClass {
      @ValidateIf(() => true)
      @IsNotEmpty()
      title: string = '';
    }

    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ isNotEmpty: 'title should not be empty' });
      expect(errors[0]?.value).toEqual('');
    });
  });

  it('should pass the object being validated to the condition function', () => {
    expect.assertions(3);

    class MyClass {
      @ValidateIf((o: MyClass) => {
        expect(o).toBeInstanceOf(MyClass);
        expect(o.title).toEqual('title');
        return true;
      })
      @IsNotEmpty()
      title: string = 'title';
    }

    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it('should validate a property when value is empty', () => {
    expect.assertions(5);

    class MyClass {
      @IsOptional()
      @Equals('test')
      title: string = '';
    }

    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ equals: 'title must be equal to test' });
      expect(errors[0]?.value).toEqual('');
    });
  });

  it('should validate a property when value is supplied', () => {
    class MyClass {
      @IsOptional()
      @Equals('test')
      title: string = 'bad_value';
    }

    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ equals: 'title must be equal to test' });
      expect(errors[0]?.value).toEqual('bad_value');
    });
  });

  it('should let an empty string pass, which an HTML form sends for a field left empty, and @IsOptional not', async () => {
    class Profile {
      @ValidateIf((_profile, value) => value !== '')
      @IsUrl()
      website: unknown = '';

      @IsOptional()
      @IsUrl()
      picture: unknown = '';
    }
    const failuresWith = async (website: unknown) =>
      failuresOf(await errorsOf(() => Object.assign(new Profile(), { website, picture: null })));

    expect(failuresOf(await errorsOf(() => new Profile()))).toEqual(['picture: isUrl']);
    expect(await failuresWith('https://example.com')).toEqual([]);
    expect(await failuresWith(' ')).toEqual(['website: isUrl']);
    expect(await failuresWith(undefined)).toEqual(['website: isUrl']);
  });

  it('should skip the rules of @IsOptional for a promise of null or undefined with @ValidatePromise', async () => {
    class Pending {
      @ValidatePromise()
      @IsOptional()
      @IsString()
      phone: unknown = Promise.resolve(null);

      @ValidatePromise()
      @IsOptional()
      @IsString()
      email: unknown = Promise.resolve(undefined);

      // The condition of @ValidateIf receives the resolved value too, as its second argument.
      @ValidatePromise()
      @ValidateIf((_object: object, value: unknown) => value !== null)
      @IsString()
      fax: unknown = Promise.resolve(null);
    }

    expect(await validate(new Pending())).toEqual([]);
    // A resolved value that is neither null nor undefined still gets the rules.
    const resolved = Object.assign(new Pending(), { phone: Promise.resolve(1), email: Promise.resolve(2) });
    expect((await validate(resolved)).map(error => error.property)).toEqual(['phone', 'email']);
  });
});

describe('the arguments of a condition', () => {
  it('are those of the rule that it is on, for the object and the value that it receives', () => {
    const received: [source: string, object: object, value: unknown, args: ValidationArguments][] = [];
    const receive =
      (source: string, answer: boolean) =>
      (object: object, value: unknown, args: ValidationArguments): boolean => {
        received.push([source, object, value, args]);
        return answer;
      };
    const holds = receive('@ValidateIf()', true);
    class Line {
      @ValidateIf(holds)
      @MinLength(5, { validateIf: receive('validateIf', false) })
      code = 'abc';

      @AllowIf(receive('@AllowIf()', true)) note = 'x';
    }
    class Order {
      @ValidateNested() line = new Line();
    }
    const order = new Order();
    const context = { tenant: 'acme' };

    expect(validateSync(order, { context })).toEqual([]);
    const place = { targetName: 'Line', object: order.line, key: undefined, root: order, context };
    expect(received).toEqual([
      ['@ValidateIf()', order.line, 'abc', { ...place, property: 'code', value: 'abc', constraints: [holds] }],
      ['validateIf', order.line, 'abc', { ...place, property: 'code', value: 'abc', constraints: [5] }],
      ['@AllowIf()', order.line, 'x', { ...place, property: 'note', value: 'x', constraints: [expect.any(Function)] }],
    ]);
  });

  it('let a condition read the object above its own', () => {
    class Line {
      @ValidateIf((_line, _value, { root }) => (root as Order).kind === 'physical')
      @IsNumber()
      weight: unknown;
    }
    class Order {
      @ValidateNested({ each: true }) lines = [new Line()];
      constructor(readonly kind: string) {}
    }

    expect(validateSync(new Order('digital'))).toEqual([]);
    expect(validateSync(new Order('physical')).map(error => error.property)).toEqual(['lines']);
  });
});

describe('a condition that returns a promise', () => {
  // The types refuse it, and JavaScript does not: a promise is true whatever it resolves to.
  const promising = (() => Promise.reject(new Error('never awaited'))) as unknown as () => boolean;

  class WithValidateIf {
    @ValidateIf(promising) @IsString() name: unknown = 'x';
  }
  class WithOption {
    @IsString({ validateIf: promising }) name: unknown = 'x';
  }
  class WithOptionOfItems {
    @IsString({ each: true, validateIf: promising }) name: unknown = ['x'];
  }
  class WithItems {
    @ValidateIf(promising, { each: true }) @IsString({ each: true }) name: unknown = ['x'];
  }
  class WithAllowIf {
    @AllowIf(promising) @IsString() name: unknown = 'x';
  }

  it.each([
    ['@ValidateIf()', WithValidateIf],
    ['the validateIf option', WithOption],
    ['the validateIf option', WithOptionOfItems],
    ['@ValidateIf()', WithItems],
    ['@AllowIf()', WithAllowIf],
  ])('is a mistake that names %s and the property', async (source, Dto) => {
    const error = new TypeError(
      `The condition of ${source} on ${Dto.name}.name returned a promise: it must return a boolean.`,
    );

    expect(() => validateSync(new Dto())).toThrow(error);
    await expect(validate(new Dto())).rejects.toThrow(error);
    expect(() => validateSync(new Dto(), { whitelist: true })).toThrow(error);
  });

  it('is a mistake for any object with a then method, whose rejection is not left unhandled', async () => {
    const then = jest.fn();
    class Post {
      @ValidateIf((() => ({ then })) as unknown as () => boolean) @IsString() name: unknown = 'x';
    }

    expect(() => validateSync(new Post())).toThrow(TypeError);
    await new Promise(setImmediate);
    expect(then).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
  });
});

it('a condition that throws makes the validation throw, or reject', async () => {
  const failure = new Error('no user');
  class Post {
    @ValidateIf(() => {
      throw failure;
    })
    @IsString()
    title: unknown = 'x';
  }

  expect(() => validateSync(new Post())).toThrow(failure);
  await expect(validate(new Post())).rejects.toBe(failure);
});

describe('@IsNullable and @IsUndefinable', () => {
  class Contact {
    @IsNullable()
    @IsString()
    phone: unknown;

    @IsUndefinable()
    @IsString()
    email: unknown;
  }

  const failuresOf = (values: Partial<Record<'phone' | 'email', unknown>>): string[] =>
    validateSync(Object.assign(new Contact(), { phone: 'x', email: 'x' }, values)).map(error => error.property);

  it('skip the other rules of their property for null, or for undefined, only', () => {
    expect(failuresOf({ phone: null, email: undefined })).toEqual([]);
    expect(failuresOf({ phone: undefined })).toEqual(['phone']);
    expect(failuresOf({ email: null })).toEqual(['email']);
    expect(failuresOf({ phone: 1, email: 1 })).toEqual(['phone', 'email']);
  });

  it('look at the value of a promise with @ValidatePromise', async () => {
    class Pending {
      @ValidatePromise()
      @IsNullable()
      @IsString()
      phone: unknown = Promise.resolve(null);

      @ValidatePromise()
      @IsUndefinable()
      @IsString()
      email: unknown = Promise.resolve(undefined);
    }

    expect(await validate(new Pending())).toEqual([]);
    expect(
      (await validate(Object.assign(new Pending(), { phone: Promise.resolve(undefined) }))).map(
        error => error.property,
      ),
    ).toEqual(['phone']);
  });
});
