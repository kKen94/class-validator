import { registerDecorator } from '../../src/metadata/register-decorator';
import { ValidationOptions } from '../../src/interfaces/validation-options.interface';
import {
  ValidatorConstraint,
  Validate,
  IsNotEmpty,
  MinLength,
  ValidateBy,
  ValidatePromise,
} from '../../src/decorators/index';
import { ValidatorConstraintInterface } from '../../src/interfaces/validator-constraint.interface';
import { validate, validateSync } from '../../src';

describe('sync validation should ignore async validation constraints', () => {
  @ValidatorConstraint({ name: 'isShortenThan', async: true })
  class IsShortenThanConstraint implements ValidatorConstraintInterface {
    validate(): Promise<boolean> {
      return Promise.resolve(false);
    }
  }

  function IsLonger(property: string, validationOptions?: ValidationOptions) {
    return ValidateBy(
      {
        constraints: [property],
        async: true,
        name: 'isLonger',
        validator: {
          validate(): Promise<boolean> {
            return Promise.resolve(false);
          },
        },
      },
      validationOptions,
    );
  }

  class SecondClass {
    @IsLonger('lastName')
    firstName: string;

    @Validate(IsShortenThanConstraint)
    lastName: string;

    @IsNotEmpty({ message: 'name should not be empty' })
    name: string;

    @IsNotEmpty()
    alwaysWithValue: string = 'this field always has a value';
  }

  it('should ignore async validations and validate only sync validation types', () => {
    expect.assertions(1);
    const model = new SecondClass();
    model.firstName = 'such validation may lead';
    model.firstName = 'to recursion';
    model.name = 'Umed';
    const errors = validateSync(model);
    expect(errors.length).toEqual(0);
  });

  it('should ignore async validations and report the sync validations that fail', () => {
    expect.assertions(2);
    const model = new SecondClass();
    model.firstName = 'such validation may lead';
    model.firstName = 'to recursion';
    model.name = '';
    const errors = validateSync(model);
    expect(errors.length).toEqual(1);
    expect(errors[0]?.constraints).toEqual({ isNotEmpty: 'name should not be empty' });
  });
});

// validateSync cannot wait for a promise, so a validator that returns one must be declared async to be skipped.
describe('validateSync with validators that return promises', () => {
  // An unhandled rejection fails the running test once the event loop turns.
  const nextTurn = (): Promise<void> => new Promise(resolve => setImmediate(resolve));

  it('skips the validator of ValidateBy declared async, which validate runs', async () => {
    let calls = 0;
    class Account {
      @ValidateBy({
        name: 'isFreeHandle',
        async: true,
        validator: {
          validate: (): Promise<boolean> => {
            calls++;
            return Promise.resolve(false);
          },
        },
      })
      handle = 'taken';
    }

    expect(validateSync(new Account())).toEqual([]);
    expect(calls).toBe(0);

    const errors = await validate(new Account());
    expect(errors.map(error => error.constraints)).toEqual([{ isFreeHandle: '' }]);
    expect(calls).toBe(1);
  });

  it('throws for a constraint class that returns a promise without being declared async', async () => {
    @ValidatorConstraint({ name: 'lookup' })
    class Lookup implements ValidatorConstraintInterface {
      validate(): Promise<boolean> {
        return Promise.reject(new Error('db down'));
      }
    }

    class Account {
      @Validate(Lookup)
      name = 'root';
    }

    expect(() => validateSync(new Account())).toThrow(
      new Error(
        'The lookup validator of Account.name returned a promise in validateSync. ' +
          'Declare it with async: true, so that validateSync skips it, or use validate().',
      ),
    );
    // The rejection of the dropped promise must not surface as an unhandled rejection.
    await nextTurn();
  });

  it('throws for a validator object that returns a promise without being declared async', () => {
    class Account {
      name = 'root';
    }
    registerDecorator({
      name: 'isFreeName',
      target: Account,
      propertyName: 'name',
      validator: { validate: () => Promise.resolve(false) },
    });

    expect(() => validateSync(new Account())).toThrow(/^The isFreeName validator of Account\.name returned a promise/);
  });

  it('throws for a validator that returns promises for the items of a collection', async () => {
    class Account {
      names = ['root', 'admin'];
    }
    registerDecorator({
      name: 'isFreeName',
      target: Account,
      propertyName: 'names',
      options: { each: true },
      validator: { validate: (name: string) => (name === 'root' ? Promise.reject(new Error('db down')) : true) },
    });

    expect(() => validateSync(new Account())).toThrow(/^The isFreeName validator of Account\.names returned a promise/);
    await nextTurn();
  });

  it('leaves the value of a @ValidatePromise property alone, so that its rejection stays with its owner', async () => {
    const title = Promise.reject(new Error('not found'));
    // The owner of the promise handles its rejection; a promise derived from it by the library would not be handled.
    title.catch(() => undefined);

    class Post {
      @ValidatePromise()
      @MinLength(5)
      title = title;
    }

    expect(validateSync(new Post())).toEqual([]);
    await nextTurn();
  });
});
