/* eslint-disable @typescript-eslint/no-explicit-any -- any[] accepts constructors of every signature, as InstanceType does. */

/**
 * A class that can be instantiated with `new`, such as a constraint class.
 */
export type ClassConstructor<T> = new (...args: any[]) => T;

/**
 * Any class, abstract classes and built-in constructors such as `Date` included.
 */
export type AnyClass = abstract new (...args: any[]) => unknown;
