import type { AnyClass, ClassConstructor } from '../../interfaces/class-constructor.type.js';

/** A class that a mapped type takes properties from, and which of its properties it takes. */
export interface MappedSource {
  readonly cls: AnyClass;
  /** Whether the mapped type takes a property: one that the helper selects, and that has a value to copy. */
  readonly takes: (property: string) => boolean;
}

/**
 * Gives an instance of a mapped type the initial values of a new instance of each of its classes, in turn, so that a
 * later class wins: the own enumerable keys that the mapped type takes, whose value is not undefined. Each instance
 * gets values of its own, so that an array is never shared. A class that cannot be built without arguments gives
 * none. The keys are defined rather than assigned, so that a key such as `__proto__` stays a property.
 *
 * @param target - The new instance of the mapped type.
 * @param sources - The classes of the mapped type.
 */
export function copyInitialValues(target: object, sources: readonly MappedSource[]): void {
  for (const { cls, takes } of sources) {
    let source: object;
    try {
      source = new (cls as ClassConstructor<object>)();
    } catch {
      continue;
    }
    for (const key of Object.keys(source)) {
      const value: unknown = Reflect.get(source, key);
      if (value === undefined || !takes(key)) continue;
      Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
    }
  }
}
