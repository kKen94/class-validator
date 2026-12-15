// The types of the public API.
import {
  IsMACAddress,
  Validate,
  ValidationError,
  ValidationFailedError,
  ValidationTypes,
  getMetadataStorage,
  registerDecorator,
  validate,
  validateOrReject,
  validateSync,
} from '../../src/index.js';
import type {
  AnyClass,
  ClassConstructor,
  ConstraintMetadata,
  MetadataStorage,
  ValidationArguments,
  ValidationMetadata,
  ValidatorConstraintInterface,
} from '../../src/index.js';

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

// The validation functions.
expectType<Promise<ValidationError[]>>(validate({}));
expectType<Promise<void>>(validateOrReject({}, { whitelist: true }));
expectType<ValidationError[]>(validateSync({}, { validationError: { target: true, value: false } }));
// @ts-expect-error: the option is gone; nothing is written to the console.
validateSync({}, { enableDebugMessages: true });

// validateOrReject rejects with an Error that carries the errors.
declare const failure: ValidationFailedError;
expectType<AggregateError>(failure);
expectType<ValidationError[]>(failure.errors);

// instanceof narrows to the class, and to a subclass, as the plain instanceof does.
declare const caught: unknown;
if (caught instanceof ValidationFailedError) expectType<ValidationError[]>(caught.errors);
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

// The arguments may type the validated object.
interface Booking {
  start: Date;
  end: Date;
}
declare const bookingArgs: ValidationArguments<Booking>;
expectType<Date>(bookingArgs.object.start);
declare const anyArgs: ValidationArguments;
expectType<object>(anyArgs.object);
