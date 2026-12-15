// The types of the decorators, with the standard decorators of TypeScript and the strict settings of the library.
import { IsInt, IsString, Validate, ValidateBy, ValidatorConstraint } from '../../src/index.js';
import type {
  ConstraintClassDecorator,
  MemberDecorator,
  ValidationOptions,
  ValidatorConstraintInterface,
} from '../../src/index.js';

declare function expectType<T>(value: T): void;

// The decorators apply to fields, accessor fields, getters and setters.
class Profile {
  @IsString()
  name = '';

  @IsInt()
  accessor age = 0;

  @IsString()
  get label(): string {
    return this.name;
  }

  @IsString()
  set nickname(value: string) {
    this.name = value;
  }

  // @ts-expect-error: a method has no value to validate.
  @IsString()
  greet(): string {
    return this.name;
  }
}

// Custom decorators built on ValidateBy, with a name or without one.
function IsMultipleOf(divisor: number, validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name: 'isMultipleOf',
      constraints: [divisor],
      validator: { validate: (value, args) => typeof value === 'number' && value % Number(args.constraints[0]) === 0 },
    },
    validationOptions
  );
}
const IsAnything = (): MemberDecorator => ValidateBy({ validator: { validate: () => true } });

class Order {
  @IsMultipleOf(5)
  @IsAnything()
  quantity = 5;
}

// Constraint classes.
@ValidatorConstraint({ name: 'isShort' })
class IsShort implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && value.length < 5;
  }
}
expectType<ConstraintClassDecorator>(ValidatorConstraint());

class Post {
  @Validate(IsShort)
  @ValidateBy({ validator: IsShort })
  title = '';
}

// @ts-expect-error: a constraint class validates values.
@ValidatorConstraint()
class NotAConstraint {}

// The classes only need to compile.
void [Profile, Order, Post, NotAConstraint];
