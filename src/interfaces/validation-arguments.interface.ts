/**
 * What a validator, a condition and a message function receive about the value they look at. The type parameters type
 * the object being validated, for constraint classes that read its other properties, and the `context` option of the
 * validation. They are declarations, as a cast is: nothing checks them when the validation runs.
 */
export interface ValidationArguments<T extends object = object, C = unknown> {
  /**
   * The value being validated: for a rule with `each`, the item. It comes from the object, which may hold a value of
   * any type, such as one parsed from a request: check its type before using it.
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
   * Name of the object's property being validated, as its class declares it, whatever the `propertyPath` option says.
   * Empty for the rules of `@ValidateObject()` that report on the object itself.
   */
  property: string;

  /**
   * For an item of a collection, its position in an array or a Set, or its key in a Map or a record. Undefined for the
   * value of a property.
   */
  key?: unknown;

  /**
   * The object the validation started from: the one given to `validate`, `validateOrReject` or `validateSync`, or the
   * instance that a validator of `toStandardSchema()` built. The rules of the objects nested in it may need it, while
   * `object` is the object that holds the property.
   */
  root: object;

  /**
   * What the application knows about the validation: the `context` option of `validate`, as it was given. Not the
   * `context` option of a decorator, which the errors of its rule hold.
   */
  context: C;
}
