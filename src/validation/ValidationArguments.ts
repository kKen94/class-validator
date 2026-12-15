/**
 * What a validator and a message function receive about the value they check. The type parameter types the object
 * being validated, for constraint classes that read its other properties.
 */
export interface ValidationArguments<T extends object = object> {
  /**
   * Validating value.
   */
  value: any;

  /**
   * Constraints set by this validation type. Empty when the decorator has none.
   */
  constraints: any[];

  /**
   * Name of the class of the object being validated; empty for an object without a class.
   */
  targetName: string;

  /**
   * Object that is being validated.
   */
  object: T;

  /**
   * Name of the object's property being validated.
   */
  property: string;
}
