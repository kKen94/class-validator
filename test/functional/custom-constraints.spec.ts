import { runInNewContext } from 'node:vm';
import {
  IsString,
  Validate,
  ValidateBy,
  ValidateObject,
  ValidatorConstraint,
  registerDecorator,
  validateSync,
} from '../../src';
import type { ValidatorConstraintInterface } from '../../src';

class NotDecorated implements ValidatorConstraintInterface {
  validate(): boolean {
    return false;
  }
}

describe('constraint classes', () => {
  it('@Validate throws a TypeError that names a class without @ValidatorConstraint', () => {
    expect(() => Validate(NotDecorated)).toThrow(
      new TypeError('NotDecorated is used as a constraint, but has no @ValidatorConstraint decorator.'),
    );
  });

  it('registerDecorator throws a TypeError that names a class without @ValidatorConstraint', () => {
    class Target {}

    expect(() => registerDecorator({ target: Target, propertyName: 'value', validator: NotDecorated })).toThrow(
      new TypeError('NotDecorated is used as a constraint, but has no @ValidatorConstraint decorator.'),
    );
  });

  // Undefined on purpose, which the types of the parameters do not allow.
  const undefinedClass = undefined as any;
  it.each([
    ['@Validate(() => IsUnique)', () => Validate(undefinedClass)],
    ['@ValidateObject(() => IsUnique)', () => ValidateObject(undefinedClass)],
    [
      '{ validator: () => IsUnique }',
      () => {
        class Target {
          @ValidateBy({ validator: undefinedClass }) value: unknown;
        }
        return Target;
      },
    ],
    [
      '{ validator: () => IsUnique }',
      () => registerDecorator({ target: class Target {}, propertyName: 'value', validator: undefinedClass }),
    ],
  ])('a circular import that leaves the class undefined throws a TypeError that says to write %s', (example, make) => {
    expect(make).toThrow(
      new TypeError(
        'A class decorated with @ValidatorConstraint was expected, got undefined. ' +
          `If a cycle of imports leaves it undefined, give a function: ${example}.`,
      ),
    );
  });

  it('says that a class without @ValidatorConstraint is anonymous when it has no name', () => {
    const Anonymous = (() =>
      class implements ValidatorConstraintInterface {
        validate(): boolean {
          return false;
        }
      })();

    expect(Anonymous.name).toBe('');
    expect(() => Validate(Anonymous)).toThrow(
      new TypeError('An anonymous class is used as a constraint, but has no @ValidatorConstraint decorator.'),
    );
  });

  it('gives its own name to the failures, rather than that of a rule of registerDecorator()', () => {
    @ValidatorConstraint({ name: 'isShort' })
    class IsShort implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }
    class Post {
      title = 'x';
    }
    registerDecorator({ name: 'mine', target: Post, propertyName: 'title', validator: IsShort });

    expect(validateSync(new Post())[0]?.constraints).toEqual({ isShort: '' });
  });

  it('names the failures of a constraint class without a name by the default key of its rule', () => {
    const Anonymous = (() =>
      class implements ValidatorConstraintInterface {
        validate(): boolean {
          return false;
        }
      })();
    ValidatorConstraint()(Anonymous);

    class Target {
      @Validate(Anonymous)
      value = 1;
    }

    expect(validateSync(new Target()).map(error => error.constraints)).toEqual([{ customValidation: '' }]);
  });

  it('takes the class name as the name of a constraint without one', () => {
    @ValidatorConstraint()
    class IsNever implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }

    class Target {
      @Validate(IsNever)
      value = 1;
    }

    expect(validateSync(new Target()).map(error => error.constraints)).toEqual([{ IsNever: '' }]);
  });
});

describe('validator objects', () => {
  it('keeps a rule named like a validation type a custom validation', () => {
    class Target {
      value = 1;
    }
    registerDecorator({
      name: 'conditionalValidation',
      target: Target,
      propertyName: 'value',
      validator: { validate: () => false, defaultMessage: () => 'never valid' },
    });

    expect(validateSync(new Target()).map(error => error.constraints)).toEqual([
      { conditionalValidation: 'never valid' },
    ]);
  });

  it('gives an empty array of constraints to a validator whose decorator has none', () => {
    let constraints: unknown;
    class Target {
      value = 1;
    }
    registerDecorator({
      target: Target,
      propertyName: 'value',
      validator: {
        validate: (value, args) => {
          constraints = args?.constraints;
          return true;
        },
      },
    });

    validateSync(new Target());

    expect(constraints).toEqual([]);
  });

  it('runs the unnamed validators of a class and of its parent on the same property, those of the parent first', () => {
    const calls: string[] = [];
    class Parent {
      value = 1;
    }
    class Child extends Parent {}
    for (const [target, label] of [
      [Parent, 'parent'],
      [Child, 'child'],
    ] as const) {
      registerDecorator({
        target,
        propertyName: 'value',
        validator: {
          validate: () => {
            calls.push(label);
            return true;
          },
        },
      });
    }

    validateSync(new Child());

    expect(calls).toEqual(['parent', 'child']);
  });
});

// Functions made in another realm, such as a vm context or an iframe, fail instanceof Function in this one.
describe('message functions made in another realm', () => {
  it('builds the message of a decorator from a function of another realm', () => {
    class Target {
      @IsString({ message: runInNewContext('(args) => args.property + " from another realm"') })
      value = 1;
    }

    expect(validateSync(new Target()).map(error => error.constraints)).toEqual([
      { isString: 'value from another realm' },
    ]);
  });

  it('takes the default message of a constraint class from a function of another realm', () => {
    @ValidatorConstraint({ name: 'isNever' })
    class IsNever implements ValidatorConstraintInterface {
      validate(): boolean {
        return false;
      }
    }
    Object.assign(IsNever.prototype, { defaultMessage: runInNewContext('() => "never valid"') });

    class Target {
      @Validate(IsNever)
      value = 1;
    }

    expect(validateSync(new Target()).map(error => error.constraints)).toEqual([{ isNever: 'never valid' }]);
  });
});
