import { ValidationArguments } from '../../src/interfaces/validation-arguments.interface';
import { ValidationOptions } from '../../src/interfaces/validation-options.interface';
import { ValidateBy, ValidatorConstraint } from '../../src/decorators/index';
import { ValidatorConstraintInterface } from '../../src/interfaces/validator-constraint.interface';
import { validate } from '../../src';
import { errorsOf, failuresOf, messagesOf } from '../fixtures/failures';

// Custom decorators built on ValidateBy work with standard decorators and with experimentalDecorators.

describe('decorator with inline validation', () => {
  function IsLongerThan(property: string, validationOptions?: ValidationOptions) {
    return ValidateBy(
      {
        constraints: [property],
        name: 'isLongerThan',
        validator: {
          validate(value: any, args: ValidationArguments): Promise<boolean> | boolean {
            const [relatedPropertyName] = args.constraints as [string];
            const relatedValue = (args.object as any)[relatedPropertyName];
            if (relatedValue === undefined || relatedValue === null) {
              return true;
            }

            const result =
              typeof value === 'string' && typeof relatedValue === 'string' && value.length > relatedValue.length;

            const asPromise = (validationOptions?.context as { promise?: boolean } | undefined)?.promise;

            return asPromise ? Promise.resolve(result) : result;
          },
        },
      },
      validationOptions,
    );
  }

  class MyClass {
    @IsLongerThan('lastName', {
      context: { foo: 'bar' },
      message: '$property must be longer then $constraint1. Given value: $value',
    })
    firstName: string;
    lastName: string;
  }

  class MyClassWithAsyncValidator {
    @IsLongerThan('lastName', {
      context: { foo: 'bar', promise: true },
      message: '$property must be longer then $constraint1. Given value: $value',
    })
    firstName: string;
    lastName: string;
  }

  it('if firstName is not empty and lastLame is empty then it should succeed', () => {
    expect.assertions(1);
    const model = new MyClass();
    model.firstName = 'hell no world';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it('if firstName is empty and lastLame is not empty then it should fail', () => {
    expect.assertions(2);
    const model = new MyClass();
    model.firstName = '';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({ isLongerThan: 'firstName must be longer then lastName. Given value: ' });
    });
  });

  it('if firstName is shorter then lastLame then it should fail', () => {
    expect.assertions(2);
    const model = new MyClass();
    model.firstName = 'Li';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({
        isLongerThan: 'firstName must be longer then lastName. Given value: Li',
      });
    });
  });

  it('should include context', () => {
    expect.assertions(4);
    const model = new MyClass();
    const asyncModel = new MyClassWithAsyncValidator();
    model.firstName = asyncModel.firstName = 'Paul';
    model.lastName = asyncModel.lastName = 'Walker';

    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.contexts).toEqual({ isLongerThan: { foo: 'bar' } });
      return validate(asyncModel).then(errors => {
        expect(errors.length).toEqual(1);
        expect(errors[0]?.contexts).toHaveProperty('isLongerThan.foo', 'bar');
      });
    });
  });
});

describe('decorator with default message', () => {
  function IsLonger(property: string, validationOptions?: ValidationOptions) {
    return ValidateBy(
      {
        constraints: [property],
        name: 'isLonger',
        validator: {
          validate(value: any, args: ValidationArguments): boolean {
            const [relatedPropertyName] = args.constraints as [string];
            const relatedValue = (args.object as any)[relatedPropertyName];
            if (relatedValue === undefined || relatedValue === null) return true;

            return typeof value === 'string' && typeof relatedValue === 'string' && value.length > relatedValue.length;
          },
          defaultMessage(args: ValidationArguments): string {
            return args.property + ' must be longer then ' + String(args.constraints[0]);
          },
        },
      },
      validationOptions,
    );
  }

  class SecondClass {
    @IsLonger('lastName')
    firstName: string;
    lastName: string;
  }

  it('if firstName is not empty and lastLame is empty then it should succeed', () => {
    expect.assertions(1);
    const model = new SecondClass();
    model.firstName = 'hell no world';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it('if firstName is empty and lastLame is not empty then it should fail', () => {
    expect.assertions(2);
    const model = new SecondClass();
    model.firstName = '';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({ isLonger: 'firstName must be longer then lastName' });
    });
  });

  it('if firstName is shorter then lastLame then it should fail', () => {
    expect.assertions(2);
    const model = new SecondClass();
    model.firstName = 'Li';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({ isLonger: 'firstName must be longer then lastName' });
    });
  });
});

describe('decorator with separate validation constraint class', () => {
  @ValidatorConstraint({ name: 'isShortenThan' })
  class IsShortenThanConstraint implements ValidatorConstraintInterface {
    validate(value: any, args: ValidationArguments): boolean {
      const [relatedPropertyName] = args.constraints as [string];
      const relatedValue = (args.object as any)[relatedPropertyName];
      if (value === null || value === undefined) return true;

      return typeof value === 'string' && typeof relatedValue === 'string' && value.length < relatedValue.length;
    }
  }

  // The constraint class names the errors, so the rule needs no name of its own.
  function IsShorterThan(property: string, validationOptions?: ValidationOptions) {
    return ValidateBy({ constraints: [property], validator: IsShortenThanConstraint }, validationOptions);
  }

  class MyClass {
    firstName: string;

    @IsShorterThan('firstName', {
      message: '$property must be shorter then $constraint1. Given value: $value',
    })
    lastName: string;
  }

  it('if firstName is not empty and lastLame is empty then it should succeed', () => {
    expect.assertions(1);
    const model = new MyClass();
    model.firstName = 'hell no world';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(0);
    });
  });

  it('if firstName is empty and lastLame is not empty then it should fail', () => {
    expect.assertions(2);
    const model = new MyClass();
    model.firstName = '';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({
        isShortenThan: 'lastName must be shorter then firstName. Given value: Kim',
      });
    });
  });

  it('if firstName is shorter then lastLame then it should fail', () => {
    expect.assertions(2);
    const model = new MyClass();
    model.firstName = 'Li';
    model.lastName = 'Kim';
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints).toEqual({
        isShortenThan: 'lastName must be shorter then firstName. Given value: Kim',
      });
    });
  });
});

describe('a decorator made of one function', () => {
  const isUnixTime = (value: unknown): boolean =>
    Number.isInteger(value) && !Number.isNaN(new Date(Number(value) * 1000).getTime());

  const IsUnixTime = (validationOptions?: ValidationOptions) =>
    ValidateBy(
      {
        name: 'isUnixTime',
        validator: { validate: isUnixTime, defaultMessage: () => '$property must be a Unix time' },
      },
      validationOptions,
    );

  class Session {
    @IsUnixTime()
    expires: unknown;

    @IsUnixTime({ each: true })
    visits: unknown;
  }

  it('checks a value and the items of a list, each with its place in the message', async () => {
    const errorsWith = (expires: unknown, visits: unknown) =>
      errorsOf(() => Object.assign(new Session(), { expires, visits }));

    expect(await errorsWith(1798761600, [0, -1])).toEqual([]);
    const errors = await errorsWith(9e15, [0, 1.5, '1798761600']);
    expect(failuresOf(errors)).toEqual(['expires: isUnixTime', 'visits.1: isUnixTime', 'visits.2: isUnixTime']);
    expect(messagesOf(errors)).toEqual([
      'expires must be a Unix time',
      'visits[1] must be a Unix time',
      'visits[2] must be a Unix time',
    ]);
  });
});

describe('decorator with symbol constraint', () => {
  const mySymbol = Symbol('mySymbol');

  // Without a name, the errors of a validator object take the key of the custom validation type.
  function IsSameType(property: unknown, validationOptions?: ValidationOptions) {
    return ValidateBy(
      {
        constraints: [property],
        validator: {
          validate(value: any, args: ValidationArguments) {
            return typeof value === typeof args.constraints[0];
          },
          defaultMessage: () => '$property must be of type ' + typeof property,
        },
      },
      validationOptions,
    );
  }

  class MyClass {
    @IsSameType(mySymbol)
    property: symbol;
  }

  it('if property is not a symbol then it should fail', () => {
    expect.assertions(2);
    const model = new MyClass();
    return validate(model).then(errors => {
      expect(errors.length).toEqual(1);
      expect(errors[0]?.constraints?.customValidation).toEqual('property must be of type symbol');
    });
  });
});
