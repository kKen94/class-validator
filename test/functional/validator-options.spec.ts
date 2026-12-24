import { IsDefined, IsInt, IsNotEmpty, IsString, MinLength, ValidateNested } from '../../src/decorators/index';
import { getMetadataStorage, validate, validateSync } from '../../src';
import type { ValidationError, ValidatorOptions } from '../../src';

const UNKNOWN_VALUE = { unknownValue: 'an unknown value was passed to the validate function' };

function constraintsByProperty(errors: ValidationError[]): [string, unknown][] {
  return errors.map(error => [error.property, error.constraints]);
}

describe('validator options', () => {
  it('should not return target in validation error if validationError: { target: false } is set', () => {
    class MyClass {
      @IsNotEmpty()
      title: string = '';
      isActive: boolean;
    }

    const model = new MyClass();
    model.title = '';
    return validate(model, { skipMissingProperties: true, validationError: { target: false } }).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('title');
      expect(errors[0]?.constraints).toEqual({ isNotEmpty: 'title should not be empty' });
      expect(errors[0]?.value).toEqual('');
    });
  });

  it('should returns error on unknown objects if forbidUnknownValues is true', function () {
    const anonymousObject = { badKey: 'This should not pass.' };

    return validate(anonymousObject, { forbidUnknownValues: true }).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('');
      expect(errors[0]?.value).toEqual(undefined);
      expect(errors[0]?.children).toBeInstanceOf(Array);
      expect(errors[0]?.constraints).toEqual({ unknownValue: 'an unknown value was passed to the validate function' });
    });
  });

  it('should return no error on unknown objects if forbidUnknownValues is false', function () {
    const anonymousObject = { badKey: 'This should not pass.' };

    return validate(anonymousObject, { forbidUnknownValues: false }).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it(`should return error on unknown objects if no options object argument is passed`, () => {
    const anonymousObject = { badKey: 'This should not pass.' };

    return validate(anonymousObject, undefined).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('');
      expect(errors[0]?.value).toEqual(undefined);
      expect(errors[0]?.children).toBeInstanceOf(Array);
      expect(errors[0]?.constraints).toEqual({ unknownValue: 'an unknown value was passed to the validate function' });
    });
  });

  it(`should return error on unknown objects if empty options object argument passed`, () => {
    const anonymousObject = { badKey: 'This should not pass.' };

    return validate(anonymousObject, {}).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('');
      expect(errors[0]?.value).toEqual(undefined);
      expect(errors[0]?.children).toBeInstanceOf(Array);
      expect(errors[0]?.constraints).toEqual({ unknownValue: 'an unknown value was passed to the validate function' });
    });
  });

  it(`should return error on unknown objects if options object argument passed with forbidUnknownValues undefined`, () => {
    const anonymousObject = { badKey: 'This should not pass.' };

    return validate(anonymousObject, { forbidUnknownValues: undefined }).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('');
      expect(errors[0]?.value).toEqual(undefined);
      expect(errors[0]?.children).toBeInstanceOf(Array);
      expect(errors[0]?.constraints).toEqual({ unknownValue: 'an unknown value was passed to the validate function' });
    });
  });
});

describe('unknown values', () => {
  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a number', 42],
    ['a string', 'abc'],
    ['an object without a prototype', Object.create(null)],
  ])('reports %s as an unknown value, or nothing with forbidUnknownValues false', async (_, value) => {
    expect(constraintsByProperty(validateSync(value as object))).toEqual([['', UNKNOWN_VALUE]]);
    expect(constraintsByProperty(await validate(value as object))).toEqual([['', UNKNOWN_VALUE]]);
    expect(validateSync(value as object, { forbidUnknownValues: false })).toEqual([]);
  });

  it('skips the rules of a missing value by the skip options, each for its own kind, but for @IsDefined()', () => {
    class Post {
      @IsString() title: unknown = null;
      @IsString() text: unknown = undefined;
      @IsDefined() @IsString() author: unknown = null;
    }
    const failing = (options: ValidatorOptions): string[] => validateSync(new Post(), options).map(e => e.property);

    expect(failing({})).toEqual(['title', 'text', 'author']);
    expect(failing({ skipNullProperties: true })).toEqual(['text', 'author']);
    expect(failing({ skipUndefinedProperties: true })).toEqual(['title', 'author']);
    expect(failing({ skipMissingProperties: true })).toEqual(['author']);
    expect(failing({ skipNullProperties: false, skipMissingProperties: false })).toEqual(['title', 'text', 'author']);
  });

  it('knows a class whose rules all belong to other groups, and finds nothing to check', () => {
    class Article {
      @IsString({ groups: ['create'] })
      title = 1;

      @IsInt({ groups: ['create'] })
      views = 'many';
    }

    expect(validateSync(new Article(), { groups: ['update'] })).toEqual([]);
    expect(validateSync(new Article(), { strictGroups: true })).toEqual([]);
    expect(constraintsByProperty(validateSync(new Article(), { groups: ['create'] }))).toEqual([
      ['title', { isString: 'title must be a string' }],
      ['views', { isInt: 'views must be an integer number' }],
    ]);
  });

  it('knows a class whose ancestors have rules in other groups', () => {
    class Article {
      @IsString({ groups: ['create'] })
      title = 1;
    }
    class News extends Article {}

    expect(validateSync(new News(), { groups: ['update'] })).toEqual([]);
  });

  it('reports an instance of a class without rules, whatever the groups', () => {
    class Plain {
      title = 1;
    }

    expect(constraintsByProperty(validateSync(new Plain(), { groups: ['update'] }))).toEqual([['', UNKNOWN_VALUE]]);
  });

  it('validates an instance by its class when the input gave it an own constructor key', () => {
    class Profile {
      @IsString()
      name = 'ok';
    }
    const profile = Object.assign(new Profile(), JSON.parse('{ "name": 1, "constructor": 1 }'));

    expect(constraintsByProperty(validateSync(profile, { forbidUnknownValues: false }))).toEqual([
      ['name', { isString: 'name must be a string' }],
    ]);
  });

  it('writes nothing to the console when no class has rules', () => {
    // A storage without rules, as when validation runs before any decorated class is loaded.
    const key = Symbol.for('@kken94/class-validator.metadata-storage.v2');
    const scope = globalThis as unknown as Record<symbol, unknown>;
    const storage = scope[key];
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      scope[key] = undefined;
      expect(getMetadataStorage().getTargetValidationMetadatas(Object, false, false)).toEqual([]);

      // The option is gone from the types; the test passes it as old code would.
      expect(constraintsByProperty(validateSync({}, { enableDebugMessages: true } as object))).toEqual([
        ['', UNKNOWN_VALUE],
      ]);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      scope[key] = storage;
      warn.mockRestore();
    }
  });
});

describe('validationError options', () => {
  class Address {
    @MinLength(3)
    city = 'X';
  }

  class Order {
    @MinLength(3)
    code = 'A';

    @ValidateNested()
    address = new Address();

    @ValidateNested()
    customer: object = {};
  }

  it('leaves the validated objects out of the errors by default, and keeps the values', () => {
    const [code, address, customer] = validateSync(new Order());

    expect(code).not.toHaveProperty('target');
    expect(code?.value).toBe('A');
    expect(address).not.toHaveProperty('target');
    expect(address?.children?.[0]).not.toHaveProperty('target');
    expect(address?.children?.[0]?.value).toBe('X');
    expect(customer?.children?.[0]).not.toHaveProperty('target');
    expect(customer?.children?.[0]?.constraints).toEqual(UNKNOWN_VALUE);
  });

  it('puts the validated objects in the errors with target: true', () => {
    const order = new Order();
    const [code, address, customer] = validateSync(order, { validationError: { target: true } });

    expect(code?.target).toBe(order);
    expect(address?.target).toBe(order);
    expect(address?.children?.[0]?.target).toBe(order.address);
    expect(customer?.children?.[0]?.target).toBe(order.customer);
  });

  it('puts no target in the error of an unknown value that is no object', () => {
    for (const value of [null, undefined, 'text', 7] as unknown as object[]) {
      const [error] = validateSync(value, { validationError: { target: true } });

      expect(error?.constraints).toEqual(UNKNOWN_VALUE);
      expect(error).not.toHaveProperty('target');
      expect(error).not.toHaveProperty('value');
    }
  });

  it('leaves the values out of the errors with value: false', () => {
    const [code, address] = validateSync(new Order(), { validationError: { value: false } });

    expect(code).not.toHaveProperty('value');
    expect(address?.children?.[0]).not.toHaveProperty('value');
  });
});
