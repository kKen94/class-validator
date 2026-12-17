/**
 * The kinds of validation rules. The executor treats each kind its own way; every decorator built on `ValidateBy` or
 * `registerDecorator` is a custom validation, and every `@ValidateObject()` an object validation.
 */
export const ValidationTypes = {
  /** A rule that checks the value with a validator: those of `@Validate()`, `ValidateBy` and `registerDecorator`. */
  CUSTOM_VALIDATION: 'customValidation',
  /** `@ValidateNested()`, and the key of the failure of a nested value that is not an object. */
  NESTED_VALIDATION: 'nestedValidation',
  /** `@ValidatePromise()`: the other rules of the property check the value that the promise resolves to. */
  PROMISE_VALIDATION: 'promiseValidation',
  /** A condition of the other rules of the property, such as `@IsOptional()` or `@ValidateIf()`. */
  CONDITIONAL_VALIDATION: 'conditionalValidation',
  /** The key of the failure of a property without rules that `forbidNonWhitelisted` reports. */
  WHITELIST: 'whitelistValidation',
  /** `@IsDefined()`, which applies even when `skipMissingProperties` skips the other rules. */
  IS_DEFINED: 'isDefined',
  /** `@ValidateObject()`: a rule of the whole object. */
  OBJECT_VALIDATION: 'objectValidation',
} as const;

export type ValidationTypes = (typeof ValidationTypes)[keyof typeof ValidationTypes];

/**
 * The key of the failures of a rule of `@ValidateObject()` that has no name of its own, neither from its `name` option
 * nor from its constraint class.
 */
export const VALIDATE_OBJECT = 'validateObject';
