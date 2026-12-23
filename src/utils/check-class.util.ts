import type { AnyClass } from '../interfaces/class-constructor.type.js';

/**
 * The class that a function received, checked: a function that `new` can call.
 *
 * @param name - The name of the function, which the error names.
 */
export function checkClass(name: string, value: unknown): AnyClass {
  if (typeof value === 'function' && (value as { prototype?: unknown }).prototype !== undefined) {
    return value as AnyClass;
  }
  const kind = value === null ? 'null' : typeof value === 'function' ? 'a function that is not a class' : typeof value;
  throw new TypeError(`${name}() takes a class, not ${kind}.`);
}
