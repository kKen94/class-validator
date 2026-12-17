/**
 * What a validator and a message function receive about the value they check. The type parameter types the object
 * being validated, for constraint classes that read its other properties.
 */
export interface ValidationArguments<T extends object = object> {
  /**
   * The value being validated. It comes from the object, which may hold a value of any type, such as one parsed from a
   * request: check its type before using it.
   */
  value: unknown;

  /**
   * The constraints of the rule, as its decorator received them, such as `[10]` for `@MinLength(10)`. Empty when the
   * decorator has none.
   */
  constraints: unknown[];

  /**
   * Name of the class of the object being validated; empty for an object without a class.
   */
  targetName: string;

  /**
   * Object that is being validated.
   */
  object: T;

  /**
   * Name of the object's property being validated. Empty for the rules of `@ValidateObject()` that report on the
   * object itself.
   */
  property: string;

  /**
   * The object the validation started from: the one given to `validate`, `validateOrReject` or `validateSync`, or the
   * instance that a validator of `toStandardSchema()` built. The rules of the objects nested in it may need it, while
   * `object` is the object that holds the property.
   */
  root: object;
}
