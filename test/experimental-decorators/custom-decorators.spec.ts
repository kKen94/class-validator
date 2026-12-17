import { IsString, MaxLength, registerDecorator, ValidatorConstraint, validate, validateSync } from '../../src';
import type { ValidationArguments, ValidationOptions, ValidatorConstraintInterface } from '../../src';

// The custom decorators of 0.x receive the prototype of the class and pass its constructor to registerDecorator.
// Standard decorators receive no prototype, so these decorators work with experimentalDecorators only; decorators built
// on ValidateBy work with both.
describe('custom decorators of experimentalDecorators', () => {
  it('add their rules through registerDecorator', () => {
    function IsLongerThan(property: string, validationOptions?: ValidationOptions) {
      return function (object: object, propertyName: string): void {
        registerDecorator({
          name: 'isLongerThan',
          target: object.constructor,
          propertyName,
          options: validationOptions,
          constraints: [property],
          validator: {
            validate: (value: unknown, args: ValidationArguments) =>
              typeof value === 'string' &&
              value.length > String((args.object as any)[args.constraints[0] as string]).length,
          },
        });
      };
    }

    class User {
      @IsLongerThan('lastName', { message: '$property must be longer than $constraint1' })
      firstName = 'Li';

      lastName = 'Kim';
    }

    expect(validateSync(new User()).map(error => error.constraints)).toEqual([
      { isLongerThan: 'firstName must be longer than lastName' },
    ]);
  });

  it('run after the built-in decorators of their property, which take their place when they are made', () => {
    function IsNotRoot() {
      return function (object: object, propertyName: string): void {
        registerDecorator({
          name: 'isNotRoot',
          target: object.constructor,
          propertyName,
          validator: { validate: (value: unknown) => value !== 'root' },
        });
      };
    }

    class User {
      @IsNotRoot()
      @IsString()
      @MaxLength(3)
      name: unknown = 'root';
    }

    class Admin {
      @MaxLength(3)
      @IsString()
      @IsNotRoot()
      name: unknown = 'root';
    }

    expect(validateSync(new User()).map(error => Object.keys(error.constraints ?? {}))).toEqual([
      ['maxLength', 'isNotRoot'],
    ]);
    expect(validateSync(new Admin()).map(error => Object.keys(error.constraints ?? {}))).toEqual([
      ['maxLength', 'isNotRoot'],
    ]);
  });

  it('keep the async flag of their validator object, and their constraint class', async () => {
    @ValidatorConstraint({ name: 'isFreeName', async: true })
    class IsFreeName implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return Promise.resolve(false);
      }
    }

    function IsFree() {
      return function (object: object, propertyName: string): void {
        registerDecorator({
          name: 'isFree',
          async: true,
          target: object.constructor,
          propertyName,
          validator: { validate: () => Promise.resolve(false) },
        });
        registerDecorator({ target: object.constructor, propertyName, validator: IsFreeName });
      };
    }

    class User {
      @IsFree()
      name = 'root';
    }

    expect(validateSync(new User())).toEqual([]);
    expect((await validate(new User())).map(error => error.constraints)).toEqual([{ isFree: '', isFreeName: '' }]);
  });

  it('may keep the type PropertyDecorator, to which the decorators of this library are assignable', () => {
    const IsName = (): PropertyDecorator => IsString();

    class User {
      @IsName()
      name: unknown = 1;
    }

    expect(validateSync(new User()).map(error => error.constraints)).toEqual([{ isString: 'name must be a string' }]);
  });
});
