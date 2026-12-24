import { inherits } from 'node:util';
import {
  Allow,
  Contains,
  IsEmail,
  IsInt,
  IsString,
  MaxLength,
  MinLength,
  Validate,
  ValidateNested,
  ValidatorConstraint,
} from '../../src/decorators/index';
import { registerDecorator, validateSync, validate } from '../../src';
import type { ValidationArguments, ValidatorConstraintInterface } from '../../src';
import { failuresOf } from '../fixtures/failures';

describe('inherited validation', () => {
  it('should validate inherited properties', () => {
    expect.assertions(9);

    class MyClass {
      @Contains('hello')
      title: string;
    }

    class MySubClass extends MyClass {
      @MinLength(5)
      name: string;
    }

    const model = new MySubClass();
    model.title = 'helo world';
    model.name = 'my';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(2);
      // subclass own props are validated first
      expect(errors[0]?.target).toBeUndefined();
      expect(errors[0]?.property).toEqual('name');
      expect(errors[0]?.constraints).toEqual({ minLength: 'name must be longer than or equal to 5 characters' });
      expect(errors[0]?.value).toEqual('my');
      // parent props are validated afterwards
      expect(errors[1]?.target).toBeUndefined();
      expect(errors[1]?.property).toEqual('title');
      expect(errors[1]?.constraints).toEqual({ contains: 'title must contain a hello string' });
      expect(errors[1]?.value).toEqual('helo world');
    });
  });

  it('keeps the rules of a subclass out of its parent and of its other subclasses', () => {
    class Base {
      @IsString()
      name: unknown = 1;
    }

    class Child extends Base {
      @IsInt()
      age: unknown = 'x';
    }

    class Sibling extends Base {}

    expect(validateSync(new Base()).map(error => error.property)).toEqual(['name']);
    expect(validateSync(new Child()).map(error => error.property)).toEqual(['age', 'name']);
    expect(validateSync(new Sibling()).map(error => error.property)).toEqual(['name']);
  });
});

describe('inherited validation of a redefined property', () => {
  it('keeps the rules of the parent when the child adds other decorators', () => {
    class BaseContent {
      @IsEmail()
      email: string;
    }

    class User extends BaseContent {
      @MaxLength(50)
      override email = '';
    }

    const user = new User();
    user.email = 'not-an-email';

    expect(validateSync(user).map(error => error.constraints)).toEqual([{ isEmail: 'email must be an email' }]);
  });

  it('replaces a decorator of the parent with the same decorator of the child', () => {
    class Base {
      @MaxLength(10)
      name: string;
    }

    class Child extends Base {
      @MaxLength(3)
      override name = '';
    }

    const child = new Child();
    child.name = 'abcde';

    expect(validateSync(child).map(error => error.constraints)).toEqual([
      { maxLength: 'name must be shorter than or equal to 3 characters' },
    ]);
  });

  it('keeps the replacement of a decorator in the subclasses of the class that replaced it', () => {
    class Base {
      @MaxLength(5)
      name = '';
    }

    class Child extends Base {
      @MaxLength(50)
      override name = '';
    }

    class GrandChild extends Child {
      @IsString()
      nickname = 'x';
    }

    class GreatGrandChild extends GrandChild {
      @MaxLength(8)
      override name = '';
    }

    const named = <T extends Base>(instance: T, name: string): T => Object.assign(instance, { name });

    expect(validateSync(named(new GrandChild(), 'abcdefghij'))).toEqual([]);
    expect(validateSync(named(new GrandChild(), 'a'.repeat(51))).map(error => error.constraints)).toEqual([
      { maxLength: 'name must be shorter than or equal to 50 characters' },
    ]);
    expect(validateSync(named(new GreatGrandChild(), 'abcdefghij')).map(error => error.constraints)).toEqual([
      { maxLength: 'name must be shorter than or equal to 8 characters' },
    ]);
  });

  it('keeps @ValidateNested() of the parent when the child adds another decorator without a name, such as @Allow()', () => {
    class Address {
      @IsInt() number: unknown = 'x';
    }
    class Person {
      @ValidateNested() address: unknown = new Address();
    }
    class Customer extends Person {
      @Allow() override address: unknown = new Address();
    }

    expect(failuresOf(validateSync(new Customer()))).toEqual(['address.number: isInt']);
  });

  it('replaces a @Validate of the parent with a @Validate of the child with the same constraint class', () => {
    @ValidatorConstraint({ name: 'hasLength' })
    class HasLength implements ValidatorConstraintInterface {
      validate(value: unknown, args: ValidationArguments): boolean {
        return typeof value === 'string' && value.length === args.constraints[0];
      }
    }

    class Base {
      @Validate(HasLength, [2])
      code: string;
    }

    class Child extends Base {
      @Validate(HasLength, [3])
      override code = '';
    }

    const child = new Child();
    child.code = 'abc';

    expect(validateSync(child)).toEqual([]);
  });
});

describe('inherited validation through the prototype chain', () => {
  it('inherits the rules of a base linked with util.inherits', () => {
    class Base {
      @IsString()
      name: unknown;
    }

    function Child(): void {}
    inherits(Child, Base);

    const child = new (Child as unknown as new () => Base)();
    child.name = 42;

    expect(validateSync(child).map(error => error.constraints)).toEqual([{ isString: 'name must be a string' }]);
  });

  it('applies the rules of the class, then those of its ancestors from the root down, in any registration order', () => {
    class A {}
    class B extends A {}
    class C extends B {}
    for (const [target, propertyName] of [
      [B, 'b'],
      [A, 'a'],
      [C, 'c'],
    ] as const) {
      registerDecorator({ target, propertyName, name: propertyName, validator: { validate: () => false } });
    }

    expect(validateSync(new C()).map(error => error.property)).toEqual(['c', 'a', 'b']);
  });

  it('reports an unknown value for an object without prototype instead of throwing', () => {
    expect(validateSync(Object.create(null) as object).map(error => error.constraints)).toEqual([
      { unknownValue: 'an unknown value was passed to the validate function' },
    ]);
  });
});
