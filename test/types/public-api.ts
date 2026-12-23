// The types of the public API.
import {
  IsString,
  ValidateObject,
  IsMACAddress,
  Validate,
  ValidationDepthExceededError,
  ValidationError,
  ValidationFailedError,
  ValidationTypes,
  getMetadataStorage,
  nestedClassesOf,
  registerDecorator,
  validate,
  validateOrReject,
  validateSync,
} from '../../src/index.js';
import type {
  AnyClass,
  ClassConstructor,
  ConstraintMetadata,
  MessageArguments,
  MetadataStorage,
  ValidationArguments,
  ValidationMetadata,
  ValidatorConstraintInterface,
  ValidatorOptions,
} from '../../src/index.js';
import type { Equal } from './equal.js';

declare function expectType<T>(value: T): void;

// Custom decorators written for experimentalDecorators pass object.constructor, which TypeScript types as Function.
declare const object: object;
registerDecorator({
  target: object.constructor,
  propertyName: 'name',
  validator: { validate: (value: unknown) => typeof value === 'string' },
});

// A constraint class may take services in its constructor, for a container to inject.
declare class IsFreeName implements ValidatorConstraintInterface {
  constructor(repository: { has(name: string): Promise<boolean> });
  validate(value: unknown): Promise<boolean>;
}
Validate(IsFreeName);
Validate(IsFreeName, ['admin'], { each: true });
registerDecorator({ target: object.constructor, propertyName: 'name', validator: IsFreeName });
expectType<ClassConstructor<ValidatorConstraintInterface>>(IsFreeName);

// @ts-expect-error: a function is not a constraint class.
Validate(() => true);
// @ts-expect-error: a function is neither a validator object nor a constraint class.
registerDecorator({ target: object.constructor, propertyName: 'name', validator: () => true });

// @ts-expect-error: the validation types are read-only.
ValidationTypes.WHITELIST = 'whitelist';
expectType<'whitelistValidation'>(ValidationTypes.WHITELIST);

// @ts-expect-error: the validation options come second, after the options of validator.js.
IsMACAddress({ message: 'not a MAC address' });
IsMACAddress(undefined, { message: 'not a MAC address' });

// @ts-expect-error: validation schemas are gone.
void validate('PostSchema', {});

// The metadata storage, for tools that read the rules.
const storage = getMetadataStorage();
expectType<MetadataStorage>(storage);
expectType<ValidationMetadata[]>(storage.getTargetValidationMetadatas(class Post {}, false, false, ['create']));
expectType<ConstraintMetadata[]>(storage.getTargetValidatorConstraints(IsFreeName));
expectType<AnyClass>(class Post {});
export const constructorTakesAnyArguments: Equal<ClassConstructor<Booking>, new (...args: never[]) => Booking> = true;

// The rules are plain objects, such as a tool may write, with the values of the user typed unknown.
export const rule: ValidationMetadata = {
  type: ValidationTypes.CUSTOM_VALIDATION,
  name: 'isText',
  target: class Post {},
  propertyName: 'title',
  validator: { validate: (value: unknown) => typeof value === 'string' },
  async: false,
  constraints: [],
  groups: [],
  each: 'record',
};
expectType<readonly (AnyClass | undefined)[]>(nestedClassesOf(rule));
expectType<readonly (readonly ValidationMetadata[])[] | undefined>(rule.rules);
export const ruleConstraintsAreUnknown: Equal<typeof rule.constraints, unknown[]> = true;
export const ruleContextIsUnknown: Equal<typeof rule.context, unknown> = true;
export const constraintMetadataIsData: Equal<
  ConstraintMetadata,
  { target: ClassConstructor<ValidatorConstraintInterface>; name?: string; async: boolean }
> = true;

// The validation functions.
expectType<Promise<ValidationError[]>>(validate({}));
expectType<Promise<void>>(validateOrReject({}, { whitelist: true }));
expectType<ValidationError[]>(validateSync({}, { validationError: { target: true, value: false } }));
// @ts-expect-error: the option is gone; nothing is written to the console.
validateSync({}, { enableDebugMessages: true });

// The nesting that validation walks, and the error past it.
expectType<ValidationError[]>(validateSync({}, { maxDepth: 32 }));
expectType<Promise<ValidationError[]>>(validate({}, { maxDepth: Infinity }));
// @ts-expect-error: the limit is a number.
validateSync({}, { maxDepth: '32' });

// What the application knows, and which rules run.
expectType<ValidationError[]>(validateSync({}, { context: { tenant: 'acme' }, properties: ['email'], maxErrors: 10 }));
expectType<ValidationError[]>(
  validateSync({}, { properties: (property: string, target: AnyClass, value: object) => value instanceof target }),
);
expectType<ValidationError[]>(
  validateSync(
    {},
    {
      propertyPath: (property: string, target: AnyClass, value: object) => (value instanceof target ? [property] : []),
    },
  ),
);
// @ts-expect-error: the keys that lead to a property are a list.
validateSync({}, { propertyPath: (property: string) => property });
// @ts-expect-error: the limit is a number.
validateSync({}, { maxErrors: '10' });

// validateOrReject rejects with an Error that carries the errors.
declare const failure: ValidationFailedError;
expectType<AggregateError>(failure);
expectType<ValidationError[]>(failure.errors);

// instanceof narrows to the class, and to a subclass, as the plain instanceof does.
declare const caught: unknown;
if (caught instanceof ValidationFailedError) expectType<ValidationError[]>(caught.errors);
if (caught instanceof ValidationDepthExceededError) {
  expectType<RangeError>(caught);
  expectType<number>(caught.maxDepth);
}
class CodedError extends ValidationError {
  code = 400;
}
if (caught instanceof CodedError) expectType<number>(caught.code);
if (caught instanceof ValidationError) {
  // @ts-expect-error: a ValidationError has no code.
  expectType<number>(caught.code);
}

// toString takes its options as an object.
declare const error: ValidationError;
// The value and the contexts of an error come from the validated object and the options of the rules.
export const errorValueIsUnknown: Equal<typeof error.value, unknown> = true;
export const errorContextsAreUnknown: Equal<typeof error.contexts, Record<string, unknown> | undefined> = true;
// The constraints of the failed rules are theirs, and come with the errors on request.
expectType<ValidationError[]>(validateSync({}, { validationError: { constraintValues: true } }));
export const constraintValuesAreUnknown: Equal<typeof error.constraintValues, Record<string, unknown[]> | undefined> =
  true;
expectType<string>(error.toString({ decorate: true, showConstraintMessages: true }));
// @ts-expect-error: the positional parameters are gone.
error.toString(true);
expectType<string>(error.property);

// The executor always passes the validation arguments, so a validator reads them without a check.
const startsWithPrefix: ValidatorConstraintInterface = {
  validate: (value, args) => typeof value === 'string' && value.startsWith(String(args.constraints[0])),
  defaultMessage: args => `${args.property} must start with ${String(args.constraints[0])}`,
};
registerDecorator({ target: object.constructor, propertyName: 'name', validator: startsWithPrefix });

// The arguments may type the validated object, and the context of the validation.
interface Booking {
  start: Date;
  end: Date;
}
declare const bookingArgs: ValidationArguments<Booking, { language: string }>;
expectType<Date>(bookingArgs.object.start);
expectType<string>(bookingArgs.context.language);
declare const anyArgs: ValidationArguments;
expectType<object>(anyArgs.object);
export const contextIsUnknown: Equal<ValidationArguments['context'], unknown> = true;
export const keyIsUnknown: Equal<ValidationArguments['key'], unknown> = true;

// The value and the constraints a validator receives are unknown, as are the properties of the object: the examples of
// the guides check their types, or state them with a cast.
export const valueIsUnknown: Equal<ValidationArguments['value'], unknown> = true;
export const constraintsAreUnknown: Equal<ValidationArguments['constraints'], unknown[]> = true;
export const objectIsObject: Equal<ValidationArguments['object'], object> = true;
// @ts-expect-error: a constraint is unknown until it is checked or cast.
export const doubled: number = anyArgs.constraints[0] * 2;
const [min, max] = anyArgs.constraints as [number, number];
expectType<number>(max - min);
// @ts-expect-error: an object has no properties by name until it is cast.
export const titleOf: unknown = anyArgs.object['title'];
expectType<unknown>((anyArgs.object as Record<string, unknown>)['title']);

// A constraint class may declare the type of the value it expects, and checks it, since it receives whatever the
// property holds.
class IsShortText implements ValidatorConstraintInterface {
  validate(text: string): boolean {
    return typeof text === 'string' && text.length < 10;
  }
}
Validate(IsShortText);

// The messages option receives the failure, with the key of its rule, and gives a template or the default.
expectType<MessageArguments>({} as Parameters<NonNullable<ValidatorOptions['messages']>>[0]);
export const messagesResult: Equal<ReturnType<NonNullable<ValidatorOptions['messages']>>, string | undefined> = true;
export const ruleOfFailure: Equal<MessageArguments['rule'], string> = true;
declare const failedBooking: MessageArguments<Booking, { language: string }>;
expectType<ValidationArguments<Booking, { language: string }>>(failedBooking);

// A message function may declare the types of the object and of the context, as a condition may.
type Request = { language: string };
IsString({ message: (args: ValidationArguments<Booking, Request>) => args.context.language });
IsString({ message: args => expectType<unknown>(args.context) ?? args.property });
ValidateObject(
  { validate: () => true },
  { message: (args: ValidationArguments<Booking, Request>) => args.context.language },
);
export const typedMessages: ValidatorOptions = {
  messages: (failure: MessageArguments<Booking, Request>) => `${failure.context.language}: ${failure.rule}`,
};
// @ts-expect-error: a message is a string.
IsString({ message: () => 5 });
// @ts-expect-error: whether the value is an item shows in the key.
export const eachOfFailure: unknown = failedBooking.each;
// The arguments of a rule carry the object given to the validation.
export const rootArgument: Equal<ValidationArguments['root'], object> = true;
