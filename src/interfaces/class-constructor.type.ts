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
