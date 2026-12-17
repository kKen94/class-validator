import {
  IsNotEmpty,
  ValidateIf,
  IsOptional,
  Equals,
  IsNullable,
  IsUndefinable,
  IsString,
  ValidatePromise,
} from '../../src/decorators/index';
import { validate, validateSync } from '../../src';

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
