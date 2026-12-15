import type { AnyClass } from '../interfaces/class-constructor.type.js';

/**
 * The key that names a public class on its prototype. It is the same in every copy of this major version loaded in one
 * process, such as its ESM and its CommonJS build, whose classes are otherwise distinct.
 */
const CLASS_NAME = Symbol.for('@kken94/class-validator.class-name.v1');

/**
 * Names a class on its prototype, so that the copies of the class in other copies of the library recognize its
 * instances.
 */
export function nameSharedClass(cls: AnyClass, name: string): void {
  Object.defineProperty(cls.prototype, CLASS_NAME, { value: name });
}

/**
 * The instanceof of a class named with nameSharedClass: true for its own instances and for the instances of the class
 * of the same name in another copy of the library. A subclass, which no other copy has, gets the plain check.
 */
export function isSharedInstance(cls: AnyClass, named: AnyClass, name: string, value: unknown): boolean {
  if (Function.prototype[Symbol.hasInstance].call(cls, value)) return true;
  return (
    cls === named &&
    typeof value === 'object' &&
    value !== null &&
    (value as Record<symbol, unknown>)[CLASS_NAME] === name
  );
}
