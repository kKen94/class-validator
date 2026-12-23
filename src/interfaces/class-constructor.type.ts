/**
 * A class that can be instantiated with `new`, whatever the parameters of its constructor, such as a constraint class.
 */
export type ClassConstructor<T> = new (...args: never[]) => T;

/**
 * Any class, abstract classes and built-in constructors such as `Date` included.
 */
export type AnyClass = abstract new (...args: never[]) => unknown;

/**
 * A class whose instances are of type T, abstract classes included, whatever the parameters of its constructor, such
 * as the classes that mapped types derive from.
 */
export type AbstractClass<T> = abstract new (...args: never[]) => T;

/**
 * A class with a private or protected constructor, such as the `DateTime` of luxon: TypeScript takes it for no type that
 * has `new`.
 */
export interface ClosedClass {
  /** What its instances inherit from: the only member that says their type. */
  readonly prototype: object;
}

/**
 * C, unless it can be called: a function has a `prototype` for TypeScript as a class does, so that a `ClosedClass` alone
 * would let functions in.
 */
export type NotCallable<C> = C extends (...args: never[]) => unknown ? never : C;
