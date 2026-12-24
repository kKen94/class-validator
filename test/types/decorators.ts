// The types of the decorators, with the strict settings of the library and either implementation of decorators.
import {
  Allow,
  AllowIf,
  AnyOf,
  ArrayUnique,
  EqualsProperty,
  IsAlpha,
  IsArray,
  IsBigInt,
  IsDate,
  IsDivisibleBy,
  IsEnum,
  IsHexColor,
  IsIn,
  IsInstance,
  IsInt,
  IsMobilePhone,
  IsNullable,
  IsOptional,
  IsRgbColor,
  IsString,
  IsTuple,
  IsUndefinable,
  Matches,
  Max,
  Min,
  NotMatches,
  Validate,
  ValidateBy,
  ValidateEach,
  ValidateIf,
  ValidateNested,
  ValidateObject,
  ValidatePromise,
  ValidatorConstraint,
} from '../../src/index.js';
import type {
  ArrayUniqueIdentifier,
  ConstraintClassDecorator,
  MemberDecorator,
  ObjectDecorator,
  ObjectValidator,
  RuleDecorator,
  RuleList,
  ValidateEachOptions,
  ValidationArguments,
  ValidationCondition,
  ValidationOptions,
  ValidatorConstraintInterface,
} from '../../src/index.js';
import { JSONSchema } from '../../src/json-schema/index.js';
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

// A class with a private constructor, as the DateTime of luxon, is a class for @IsInstance().
class Money {
  readonly cents: number;

  private constructor(cents: number) {
    this.cents = cents;
  }

  static of(cents: number): Money {
    return new Money(cents);
  }
}

class Invoice {
  @IsInstance(Money)
  @IsInstance(() => Money)
  @IsInstance(Money, { each: true })
  total = Money.of(1000);

  // @ts-expect-error: an instance is no class.
  @IsInstance(Money.of(1000))
  // @ts-expect-error: the function returns nothing.
  @IsInstance(() => undefined)
  paid: unknown;
}

// An arrow function gives a class or an enum that a cycle of imports leaves undefined while the decorators run.
const Role = { Admin: 'admin', User: 'user' } as const;
@ValidateObject(() => IsShort)
class Account {
  @IsEnum(() => Role)
  role = '';

  @IsInstance(() => Post)
  @Validate(() => IsShort, [5], { each: true })
  @ValidateBy({ validator: () => IsShort })
  post: unknown;

  // @ts-expect-error: the function returns a constraint class.
  @Validate(() => NotAConstraint)
  // @ts-expect-error: the function returns a class.
  @IsInstance(() => Role)
  name = '';

  // @ts-expect-error: a cycle of imports leaves no list and no number undefined: these rules take no function.
  @IsIn(() => ['a', 'b'])
  // @ts-expect-error: the same for a number.
  @Min(() => 5)
  level = 0;
}

// A limit is a number or a bigint, whatever the type of the value.
class Savings {
  @IsBigInt()
  @Min(0n)
  @Max(1_000)
  @IsDivisibleBy(5n)
  balance = 0n;

  @Max(10n)
  // @ts-expect-error: the text of a number is no limit.
  @Min('0')
  level = 0;
}

// The options of a check come before the options of its rule, and share no name with them.
class Palette {
  @IsHexColor({ require_hashtag: true }, { each: true })
  @IsHexColor(undefined, { each: true })
  colors: string[] = [];

  // @ts-expect-error: the validation options come second.
  @IsHexColor({ each: true })
  borders: string[] = [];

  // @ts-expect-error: the options are an object.
  @IsRgbColor(false)
  background = '';

  @IsAlpha('it-IT', { ignore: ' ' }, { message: '$property is no name' })
  @IsMobilePhone(['it-IT', 'fr-FR'], { strictMode: true }, { groups: ['call'] })
  @IsMobilePhone('any')
  owner = '';

  // @ts-expect-error: validator.js does not know the locale.
  @IsMobilePhone('xx-XX')
  // @ts-expect-error: nor in a list, where it would be skipped.
  @IsMobilePhone(['it-IT', 'xx-XX'])
  phone = '';

  @Matches(/a/, { each: true })
  @NotMatches(/b/, { each: true })
  @NotMatches('c', 'i', { each: true })
  codes: string[] = [];

  // @ts-expect-error: an expression has its own flags.
  @NotMatches(/b/, 'i')
  code = '';
}

// A rule may type the object that holds the property, and the context of the validation.
interface RequestContext {
  readonly tenant: string;
}
class IsOfTenant implements ValidatorConstraintInterface {
  validate(value: unknown, { object, context }: ValidationArguments<Document, RequestContext>): boolean {
    return value === `${context.tenant}/${object.title}`;
  }

  defaultMessage({ context }: ValidationArguments<Document, RequestContext>): string {
    return `$property must be a path of ${context.tenant}`;
  }
}
class Document {
  title = '';

  @Validate(IsOfTenant)
  @ValidateBy({
    validator: {
      validate: (value, args: ValidationArguments<Document, RequestContext>) => value !== args.context.tenant,
    },
  })
  path = '';
}

// A rule is about the value, about the items of a collection or about the values of a record.
class Listing {
  @IsString({ each: true })
  tags: string[] = [];

  @IsInt({ each: 'record' })
  votes: Record<string, number> = {};

  // @ts-expect-error: there is no other kind of collection.
  @IsInt({ each: 'map' })
  scores = new Map<string, number>();

  @ValidateNested({ each: true, whitelist: false, message: '$property is not a document' })
  documents: Document[] = [];

  // @ts-expect-error: only @ValidateNested() has a whitelist.
  @IsString({ whitelist: false })
  title = '';
}

// A list of rules is a decorator or several, custom ones included. A list may be read-only, as one that is shared is.
const words: RuleList = [IsArray(), IsString({ each: true })];
const pair = [IsInt(), [IsOptional(), IsMultipleOf(5)]] as const;
expectType<RuleDecorator>(IsAnything());
expectType<RuleDecorator>((target: object, propertyKey: string) => {
  IsString()(target, propertyKey);
});
class Search {
  @AnyOf([IsString(), words], { message: ({ constraints }) => constraints.join(), context: { code: 1 } })
  @IsTuple(pair, { each: 'record' })
  @ValidateEach(words, { groups: ['search'], validateIf: (search: Search) => search.filter !== null })
  @ValidateEach(IsAnything(), { each: 'record' })
  filter: unknown;

  // @ts-expect-error: the alternatives are a list.
  @AnyOf(IsString())
  // @ts-expect-error: a list of rules holds decorators.
  @IsTuple([5])
  // @ts-expect-error: the failures are those of the rules, which have the messages.
  @ValidateEach(IsString(), { message: 'no word' })
  // @ts-expect-error: the items of a collection are the default.
  @ValidateEach(IsString(), { each: true })
  sort: unknown;
}
export const eachOfValidateEach: Equal<ValidateEachOptions['each'], 'record' | undefined> = true;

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
// guides do. The arguments of its rule come third.
export const conditionParameters: Equal<
  Parameters<ValidationCondition>,
  [object: object, value: unknown, args: ValidationArguments]
> = true;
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

  @ValidateIf((_range: Range, _value, args) => args.root === args.object && args.key === undefined)
  @AllowIf((_range: Range, _value, args: ValidationArguments<Range, RequestContext>) => args.context.tenant !== '')
  @AllowIf((range: Range) => range.mode === 'min', { groups: ['update'], always: true })
  step = 0;

  // @ts-expect-error: a condition answers at once.
  @ValidateIf(() => Promise.resolve(true))
  origin = 0;

  // @ts-expect-error: @AllowIf() is about the property, never about its items.
  @AllowIf(() => true, { each: true })
  // @ts-expect-error: and so is @Allow().
  @Allow({ each: true })
  marks: number[] = [];
}

// What checks nothing never fails: it has no message nor context, and no condition of its own.
class Unfailing {
  // @ts-expect-error: a missing value is no failure.
  @IsOptional({ message: 'missing' })
  // @ts-expect-error: nor is a null one.
  @IsNullable({ context: { code: 1 } })
  // @ts-expect-error: @ValidateIf() is the condition.
  @IsUndefinable({ validateIf: () => true })
  // @ts-expect-error: a false condition is no failure.
  @ValidateIf(() => true, { message: 'not now' })
  // @ts-expect-error: the rules of the value that a promise resolves to have the messages.
  @ValidatePromise({ message: 'no promise' })
  // @ts-expect-error: a property is allowed without a check.
  @Allow({ message: 'not allowed' })
  value: unknown;

  @IsOptional({ each: true, groups: ['update'], always: false })
  @ValidatePromise({ each: 'record' })
  @Allow({ groups: ['update'] })
  values: unknown;
}
expectType<object>(new Unfailing());
expectType<MemberDecorator>(AllowIf(() => true));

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
void [
  Profile,
  Order,
  Post,
  NotAConstraint,
  Account,
  Savings,
  Palette,
  Document,
  Listing,
  Search,
  Contact,
  Range,
  Gallery,
  Booking,
  Ledger,
  Invoice,
];

// A list is no enum. A class with static members can be one, and so can an object whose type says no more.
class Color {
  static readonly Red = 'red';
}
IsEnum(Color);
IsEnum({ Low: 1 } as object);
// @ts-expect-error: @IsIn() takes a list.
IsEnum(['draft', 'published']);

// The decorators of classes take those whose constructor is private or protected too.
@ValidateObject({ validate: () => true })
@JSONSchema({ title: 'Coin' })
class Coin {
  @IsInt()
  readonly cents: number;

  private constructor(cents: number) {
    this.cents = cents;
  }

  static of(cents: number): Coin {
    return new Coin(cents);
  }
}

@ValidateObject({ validate: () => true })
@JSONSchema({ title: 'Payment' })
abstract class Payment {
  @IsInstance(Coin)
  amount: Coin;

  protected constructor(amount: Coin) {
    this.amount = amount;
  }
}
void [Coin, Payment];
