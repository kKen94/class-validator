import {
  Allow,
  Contains,
  IsDefined,
  IsString,
  MinLength,
  Validate,
  ValidateBy,
  ValidateNested,
  ValidatePromise,
  ValidatorConstraint,
} from '../../src/decorators/index';
import { ValidationTypes } from '../../src/constants/validation-types.constant';
import { validate, validateOrReject, validateSync } from '../../src';
import type { ValidatorConstraintInterface } from '../../src';

// The errors expose the validated objects only on request; these tests check which object each error points to.
const withTarget = { validationError: { target: true } };

describe('promise validation', () => {
  it('should report a missing nested object, next to @IsDefined() too', () => {
    expect.assertions(4);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidatePromise()
      @ValidateNested()
      @IsDefined()
      mySubClass: Promise<MySubClass>;
    }

    const model: any = new MyClass();
    model.title = 'helo';

    return validate(model, withTarget).then(errors => {
      expect(errors[1]?.target).toEqual(model);
      expect(errors[1]?.value).toBeUndefined();
      expect(errors[1]?.property).toEqual('mySubClass');
      expect(errors[1]?.constraints).toEqual({
        isDefined: 'mySubClass should not be null or undefined',
        nestedValidation: 'mySubClass must be an object',
      });
    });
  });

  it('should validate nested objects', () => {
    expect.assertions(24);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @Contains('hello')
      title: string;

      @ValidatePromise()
      @ValidateNested()
      mySubClass: Promise<MySubClass>;

      @ValidatePromise()
      @ValidateNested({ each: true })
      mySubClasses: Promise<MySubClass[]>;
    }

    const model = new MyClass();
    model.title = 'helo world';
    const mySubClass = new MySubClass();
    mySubClass.name = 'my';
    model.mySubClass = Promise.resolve(mySubClass);
    const mySubClasses = [
      Object.assign(new MySubClass(), { name: 'my' }),
      Object.assign(new MySubClass(), { name: 'not-short' }),
    ];
    model.mySubClasses = Promise.resolve(mySubClasses);
    return validate(model, withTarget).then(errors => {
      return Promise.all([model.mySubClass, model.mySubClasses]).then(([modelMySubClass, modelMySubClasses]) => {
        expect(errors.length).toEqual(3);

        expect(errors[0]?.target).toEqual(model);
        expect(errors[0]?.property).toEqual('title');
        expect(errors[0]?.constraints).toEqual({ contains: 'title must contain a hello string' });
        expect(errors[0]?.value).toEqual('helo world');

        expect(errors[1]?.target).toEqual(model);
        expect(errors[1]?.property).toEqual('mySubClass');
        expect(errors[1]?.value).toEqual(modelMySubClass);
        expect(errors[1]?.constraints).toBeUndefined();
        const subError1 = errors[1]?.children?.[0];
        expect(subError1?.target).toEqual(modelMySubClass);
        expect(subError1?.property).toEqual('name');
        expect(subError1?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
        expect(subError1?.value).toEqual('my');

        expect(errors[2]?.target).toEqual(model);
        expect(errors[2]?.property).toEqual('mySubClasses');
        expect(errors[2]?.value).toEqual(modelMySubClasses);
        expect(errors[2]?.constraints).toBeUndefined();
        const subError2 = errors[2]?.children?.[0];
        expect(subError2?.target).toEqual(modelMySubClasses);
        expect(subError2?.value).toEqual(modelMySubClasses[0]);
        expect(subError2?.property).toEqual('0');
        const subSubError = subError2?.children?.[0];
        expect(subSubError?.target).toEqual(modelMySubClasses[0]);
        expect(subSubError?.property).toEqual('name');
        expect(subSubError?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
        expect(subSubError?.value).toEqual('my');
      });
    });
  });

  it('should validate when nested is not object', () => {
    expect.assertions(4);

    class MySubClass {
      @MinLength(5)
      name: string;
    }

    class MyClass {
      @ValidatePromise()
      @ValidateNested()
      mySubClass: MySubClass;
    }

    const model = new MyClass();
    model.mySubClass = 'invalidnested object' as any;

    return validate(model, withTarget).then(errors => {
      expect(errors[0]?.target).toEqual(model);
      expect(errors[0]?.property).toEqual('mySubClass');
      expect(errors[0]?.children?.length).toEqual(0);
      expect(errors[0]?.constraints).toEqual({
        [ValidationTypes.NESTED_VALIDATION]: 'mySubClass must be an object',
      });
    });
  });

  it('should validate array promise', () => {
    expect.assertions(5);

    class MyClass {
      @ValidatePromise()
      @MinLength(2)
      arrProperty: Promise<string[]>;
    }

    const model = new MyClass();
    model.arrProperty = Promise.resolve(['one']);

    return validate(model, withTarget).then(errors => {
      return Promise.all([model.arrProperty]).then(([modelArrProperty]) => {
        expect(errors.length).toEqual(1);

        expect(errors[0]?.target).toEqual(model);
        expect(errors[0]?.property).toEqual('arrProperty');
        expect(errors[0]?.constraints).toEqual({
          minLength: 'arrProperty must be longer than or equal to 2 characters',
        });
        expect(errors[0]?.value).toEqual(modelArrProperty);
      });
    });
  });

  it('should wait for each item of a collection of promises with each', async () => {
    class MyClass {
      @ValidatePromise({ each: true })
      @MinLength(2, { each: true })
      names: unknown = [Promise.resolve('a'), 'one', Promise.resolve('b')];
    }

    const [names] = await validate(new MyClass());

    expect(names?.constraints).toBeUndefined();
    expect(names?.children?.map(error => [error.property, error.value, error.constraints])).toEqual([
      ['0', 'a', { minLength: 'names[0] must be longer than or equal to 2 characters' }],
      ['2', 'b', { minLength: 'names[2] must be longer than or equal to 2 characters' }],
    ]);
  });

  it('should give the errors in the order of the properties, whatever resolves first', async () => {
    class Report {
      @ValidatePromise() @IsString() title: unknown = new Promise(resolve => setTimeout(resolve, 10, 1));
      @ValidatePromise() @IsString() author: unknown = Promise.resolve(1);
      @IsString() note: unknown = 1;
    }

    expect((await validate(new Report())).map(error => error.property)).toEqual(['title', 'author', 'note']);
  });

  it('leaves a promise to the other rules without @ValidatePromise(), next to @Allow() too', () => {
    class Task {
      @Allow() @IsString() result: unknown = Promise.resolve('done');
    }

    expect(validateSync(new Task())[0]?.constraints).toEqual({ isString: 'result must be a string' });
  });

  it('runs no rule on the value of a promise after validateSync has returned', async () => {
    const validator = { validate: jest.fn(() => false) };
    class Task {
      @ValidatePromise() @ValidateBy({ validator }) result: unknown = Promise.resolve('done');
    }

    expect(validateSync(new Task())).toEqual([]);
    await new Promise(setImmediate);
    expect(validator.validate).not.toHaveBeenCalled();
  });

  it('should wait for a value with a then method that is not a Promise of this realm', async () => {
    class MyClass {
      @ValidatePromise()
      @MinLength(2)
      name: unknown = {
        then: (resolve: (value: string) => void): void => {
          resolve('a');
        },
      };
    }

    const [name] = await validate(new MyClass());

    expect(name?.value).toBe('a');
    expect(name?.constraints).toEqual({ minLength: 'name must be longer than or equal to 2 characters' });
  });
});

describe('validate with async work', () => {
  const fail = (message: string): never => {
    throw new Error(message);
  };
  const later = <T>(value: T, ms = 10): Promise<T> => new Promise(resolve => setTimeout(() => resolve(value), ms));

  it('rejects, instead of throwing, when a validator throws', async () => {
    @ValidatorConstraint({ name: 'broken' })
    class Broken implements ValidatorConstraintInterface {
      validate(): boolean {
        throw new Error('boom');
      }
    }

    class Post {
      @Validate(Broken)
      title = 'x';
    }

    let validation: Promise<unknown> | undefined;
    expect(() => (validation = validate(new Post()))).not.toThrow();
    await expect(validation).rejects.toThrow(new Error('boom'));

    let rejection: Promise<unknown> | undefined;
    expect(() => (rejection = validateOrReject(new Post()))).not.toThrow();
    await expect(rejection).rejects.toThrow(new Error('boom'));
  });

  it('settles every async validator before it rejects with the error of a validator that throws', async () => {
    let slowDone = false;

    @ValidatorConstraint({ name: 'slow', async: true })
    class Slow implements ValidatorConstraintInterface {
      async validate(): Promise<boolean> {
        await later(true);
        slowDone = true;
        return true;
      }
    }

    @ValidatorConstraint({ name: 'broken' })
    class Broken implements ValidatorConstraintInterface {
      validate(): boolean {
        throw new Error('boom');
      }
    }

    class Post {
      @Validate(Slow)
      slug = 'x';

      @Validate(Broken)
      title = 'x';
    }

    await expect(validate(new Post())).rejects.toThrow(new Error('boom'));
    expect(slowDone).toBe(true);
  });

  it('rejects with the error thrown first, when a pending validator rejects after it', async () => {
    @ValidatorConstraint({ name: 'failsLater', async: true })
    class FailsLater implements ValidatorConstraintInterface {
      async validate(): Promise<boolean> {
        await later(true);
        throw new Error('later');
      }
    }

    @ValidatorConstraint({ name: 'broken' })
    class Broken implements ValidatorConstraintInterface {
      validate(): boolean {
        throw new Error('boom');
      }
    }

    class Post {
      @Validate(FailsLater)
      slug = 'x';

      @Validate(Broken)
      title = 'x';
    }

    await expect(validate(new Post())).rejects.toThrow(new Error('boom'));
  });

  it.each([
    ['at once', (): boolean => fail('boom')],
    ['later', (): Promise<boolean> => Promise.reject(new Error('boom'))],
  ])('runs no rule on the value of a promise once a validator has thrown %s', async (_when, answer) => {
    const validator = { validate: jest.fn(() => true) };
    class Task {
      @ValidateBy({ name: 'broken', async: true, validator: { validate: answer } }) title = 'x';
      @ValidatePromise() @ValidateBy({ validator }) result: unknown = later('done');
    }

    await expect(validate(new Task())).rejects.toThrow(new Error('boom'));
    expect(validator.validate).not.toHaveBeenCalled();
  });

  it('waits then for the promises that the value holds already, loads no other, and removes nothing', async () => {
    const load = jest.fn(() => later([]));
    class Author {
      @ValidatePromise() @ValidateNested() biography: unknown = Promise.reject(new Error('no text'));
      @ValidatePromise() @ValidateNested({ each: true }) get posts(): unknown {
        return load();
      }
    }
    class Post {
      @ValidateBy({ name: 'broken', async: true, validator: { validate: () => Promise.reject(new Error('boom')) } })
      title = 'x';
      @ValidatePromise() @ValidateNested({ each: true }) authors: unknown = undefined;
    }
    const post = new Post();
    const author = Object.assign(new Author(), { extra: 1 });
    post.authors = new Promise(resolve => setImmediate(() => resolve([author])));

    await expect(validate(post, { whitelist: true })).rejects.toThrow(new Error('boom'));
    // An unhandled rejection fails the running test once the event loop turns.
    await new Promise(setImmediate);
    expect(load).not.toHaveBeenCalled();
    expect(author).toHaveProperty('extra', 1);
  });

  it('goes on with the values of promises once the many rules before them have answered', async () => {
    class Photo {
      @ValidateBy({ name: 'isStored', async: true, validator: { validate: () => later(true) } }) url = 'x.jpg';
    }
    class Album {
      @ValidateNested({ each: true }) photos = Array.from({ length: 1_500 }, () => new Photo());
      @ValidatePromise() @IsString() title: unknown = Promise.resolve(1);
    }

    expect(await validate(new Album())).toMatchObject([{ property: 'title' }]);
  });

  it('runs the rules on the values of promises in the order of the properties', async () => {
    const seen: unknown[] = [];
    const validator = { validate: (value: unknown): boolean => seen.push(value) > 0 };
    class Task {
      @ValidatePromise() @ValidateBy({ validator }) first: unknown = Promise.resolve(1);
      @ValidatePromise() @ValidateBy({ validator }) second: unknown = Promise.resolve(2);
      @ValidatePromise() @ValidateBy({ validator }) third: unknown = Promise.resolve(3);
    }

    expect(await validate(new Task())).toEqual([]);
    expect(seen).toEqual([1, 2, 3]);
  });

  it('waits for the async validators of the values that @ValidatePromise resolves', async () => {
    @ValidatorConstraint({ name: 'slowFalse', async: true })
    class SlowFalse implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return later(false);
      }
    }

    class Child {
      @Validate(SlowFalse)
      code = 'x';
    }

    class Parent {
      @ValidatePromise()
      @ValidateNested()
      child = Promise.resolve(new Child());
    }

    const errors = await validate(new Parent());

    expect(errors.map(error => error.property)).toEqual(['child']);
    expect(errors[0]?.children?.map(error => [error.property, error.constraints])).toEqual([
      ['code', { slowFalse: '' }],
    ]);
  });

  it('settles every async validator before it rejects with the error of the first one that failed', async () => {
    let slowDone = false;

    @ValidatorConstraint({ name: 'failsAtOnce', async: true })
    class FailsAtOnce implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return Promise.reject(new Error('lookup failed'));
      }
    }

    @ValidatorConstraint({ name: 'slow', async: true })
    class Slow implements ValidatorConstraintInterface {
      async validate(): Promise<boolean> {
        await later(true);
        slowDone = true;
        return true;
      }
    }

    class Post {
      @Validate(FailsAtOnce)
      title = 'x';

      @Validate(Slow)
      slug = 'x';
    }

    await expect(validate(new Post())).rejects.toThrow(new Error('lookup failed'));
    // No validator of this validation runs on after it settles, where it could add to errors already returned.
    expect(slowDone).toBe(true);
  });
});
