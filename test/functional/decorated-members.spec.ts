import { IsOptional, IsString, Validate, ValidateBy, ValidatorConstraint, validateSync } from '../../src';
import type { ValidatorConstraintInterface } from '../../src';

@ValidatorConstraint({ name: 'isShort' })
class IsShort implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && value.length < 5;
  }
}

describe('decorated members', () => {
  it('validates the value that a getter returns', () => {
    class Order {
      quantity = 3;

      @IsString()
      get label(): unknown {
        return this.quantity;
      }
    }

    expect(validateSync(new Order()).map(error => [error.property, error.constraints])).toEqual([
      ['label', { isString: 'label must be a string' }],
    ]);
  });

  // The validation reads and reports the public instance properties of an object: a rule on a static member or on a
  // member named with a symbol would never run, so the decorator refuses it when the class is defined.
  it('rejects static members', () => {
    expect(() => {
      class Config {
        @IsString()
        static version = '1.0';
      }
      return Config;
    }).toThrow(
      new TypeError(
        '@IsString() cannot decorate the static member version: only public instance properties are validated.',
      ),
    );
  });

  it('rejects members named with a symbol', () => {
    const key = Symbol('key');

    expect(() => {
      class Config {
        @IsOptional()
        [key] = 1;
      }
      return Config;
    }).toThrow(
      new TypeError(
        '@IsOptional() cannot decorate the symbol-named member Symbol(key): only public instance properties are validated.',
      ),
    );
  });

  it('names the decorator that a rejected member has', () => {
    expect(() => {
      class Config {
        @Validate(IsShort)
        static label = '';
      }
      return Config;
    }).toThrow('@Validate(IsShort) cannot decorate the static member label');

    expect(() => {
      class Config {
        @ValidateBy({ validator: { validate: () => true } })
        static label = '';
      }
      return Config;
    }).toThrow('@ValidateBy() cannot decorate the static member label');
  });
});

describe('@ValidatorConstraint', () => {
  // The arguments that experimentalDecorators pass to a member decorator: the prototype, or the class for a static
  // member, and the key; and those that standard decorators pass: the value of the member and its context.
  const decorate = (...args: unknown[]): unknown => Reflect.apply(ValidatorConstraint(), undefined, args);
  const memberContext = (kind: string): unknown => ({ kind, name: 'validate', static: false, private: false });

  it('rejects members', () => {
    for (const args of [
      [IsShort.prototype, 'validate', Object.getOwnPropertyDescriptor(IsShort.prototype, 'validate')],
      [IsShort, 'create'],
      [(): boolean => true, memberContext('method')],
      [undefined, memberContext('field')],
    ]) {
      expect(() => decorate(...args)).toThrow(new TypeError('@ValidatorConstraint() can decorate classes only.'));
    }
  });

  it('rejects a class left undefined, as by a circular import', () => {
    expect(() => decorate(undefined)).toThrow(new TypeError('@ValidatorConstraint() can decorate classes only.'));
  });
});
