/**
 * A class that a mapped type helper made, such as `PartialType(User)`: its instances have the properties of T, and its
 * constructor takes no arguments. Extend it to declare a class of your own.
 */
export interface MappedType<T> {
  new (): T;

  /** The prototype of the instances, typed as T so that `instanceof` narrows to it. */
  readonly prototype: T;
}

/**
 * The properties of T that are not methods: the data properties that a mapped type copies from its classes.
 */
export type FieldsOf<T> = { [K in keyof T as T[K] extends (...args: never[]) => unknown ? never : K]: T[K] };

/**
 * The options of `PartialType`.
 */
export interface PartialTypeOptions {
  /**
   * Whether null skips the rules of a property as undefined does: true by default, which gives every property
   * `@IsOptional()`. False gives them `@IsUndefinable()` instead, so that null is validated by their rules.
   */
  skipNullProperties?: boolean;
}
