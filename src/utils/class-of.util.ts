import type { AnyClass } from '../interfaces/class-constructor.type.js';

/**
 * The class of a value, which holds its rules. Null, undefined, primitives and objects without a class, such as those
 * made by Object.create(null), have none. The class comes from the prototype: an own `constructor` key, which input
 * copied onto an instance can carry, must not turn the instance into a value without rules.
 */
export function classOf(value: unknown): AnyClass | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const prototype = Object.getPrototypeOf(value) as { constructor?: unknown } | null;
  const constructor = prototype?.constructor;
  return typeof constructor === 'function' ? (constructor as AnyClass) : undefined;
}
