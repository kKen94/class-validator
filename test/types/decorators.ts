// The types of the decorators, with the strict settings of the library and either implementation of decorators.
import {
  ArrayUnique,
  EqualsProperty,
  IsDate,
  IsInt,
  IsNullable,
  IsString,
  IsUndefinable,
  Max,
  Min,
  Validate,
  ValidateBy,
  ValidateIf,
  ValidateObject,
  ValidatorConstraint,
} from '../../src/index.js';
import type {
  ArrayUniqueIdentifier,
  ConstraintClassDecorator,
  MemberDecorator,
  ObjectDecorator,
  ObjectValidator,
  ValidationArguments,
  ValidationCondition,
  ValidationOptions,
  ValidatorConstraintInterface,
} from '../../src/index.js';
import type { Equal } from './equal.js';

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
}

// Custom decorators built on ValidateBy, with a name or without one.
function IsMultipleOf(divisor: number, validationOptions?: ValidationOptions): MemberDecorator {
  return ValidateBy(
    {
      name: 'isMultipleOf',
      constraints: [divisor],
      validator: { validate: (value, args) => typeof value === 'number' && value % Number(args.constraints[0]) === 0 },
    },
    validationOptions,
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

// A property that takes null, or undefined, besides the values its other rules accept.
class Contact {
  @IsNullable()
  @IsString()
  phone: string | null = null;

  @IsUndefinable({ groups: ['update'] })
  @IsString()
  email?: string;
}
expectType<MemberDecorator>(IsNullable());
expectType<MemberDecorator>(IsUndefinable());

// A condition receives the object and the value as an object and an unknown value, and may declare their types, as the
// README does.
export const conditionParameters: Equal<Parameters<ValidationCondition>, [object: object, value: unknown]> = true;
class Range {
  mode: 'min' | 'max' = 'min';

  @ValidateIf((range: Range, value: number) => range.mode === 'min' && value > 0)
  @Min(5, { validateIf: (range: Range) => range.mode === 'min' })
  @Max(3, { validateIf: (range: Range) => range.mode === 'max' })
  limit = 0;

  // @ts-expect-error: without a type of its own, the object has no properties by name.
  @ValidateIf(range => range.mode === 'min')
  floor = 0;

  // @ts-expect-error: the object being validated is an object.
  @ValidateIf((mode: string) => mode === 'min')
  ceiling = 0;
}

// The identifier of @ArrayUnique() receives each item, and may declare its type.
export const identifierParameters: Equal<Parameters<ArrayUniqueIdentifier>, [item: unknown]> = true;
class Gallery {
  @ArrayUnique((photo: { id: number }) => photo.id)
  photos: { id: number }[] = [];

  // @ts-expect-error: ArrayUnique takes no type parameter: the identifier declares the type of the items.
  @ArrayUnique<{ id: number }>(photo => photo.id)
  covers: { id: number }[] = [];
}

// A rule of the whole object decorates a class, and its validator may declare the class it receives.
@ValidateObject(
  { validate: (booking: Booking) => booking.start < booking.end },
  { name: 'startBeforeEnd', properties: ['start', 'end'], property: 'end' },
)
@ValidateObject(IsShort)
class Booking {
  @IsDate() start: Date = new Date();
  @IsDate() end: Date = new Date();

  @EqualsProperty('end')
  confirmedEnd: Date = new Date();
}
expectType<ObjectDecorator>(ValidateObject({ validate: () => true }));
export const objectValidatorParameters: Equal<
  Parameters<ObjectValidator<Booking>['validate']>,
  [object: Booking, args: ValidationArguments<Booking>]
> = true;

class Ledger {
  // @ts-expect-error: a rule of the whole object decorates a class, not a member.
  @ValidateObject({ validate: () => true })
  total = 0;
}

// The classes only need to compile.
void [Profile, Order, Post, NotAConstraint, Contact, Range, Gallery, Booking, Ledger];
