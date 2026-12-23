/*! Derived from class-validator-jsonschema 5.2.0, Copyright (c) 2017 Aleksi Pekkala, MIT License: see LICENSE. */

import type { AnyClass } from '../../interfaces/class-constructor.type.js';
import type { JsonSchema } from '../interfaces/json-schema.interface.js';

function isSubclassOf(type: AnyClass, base: AnyClass): boolean {
  return type === base || (type.prototype as unknown) instanceof base;
}

/**
 * The schema of a type that has none under a name of its own: a built-in type, whose values have a JSON shape or none,
 * or a value that is no class. Undefined for a class of the application.
 */
export function builtInSchema(type: unknown): JsonSchema | undefined {
  if (typeof type !== 'function') return {};
  if (type === String) return { type: 'string' };
  if (type === Number) return { type: 'number' };
  if (type === Boolean) return { type: 'boolean' };
  if (type === Object) return { type: 'object' };
  const cls = type as AnyClass;
  if (isSubclassOf(cls, Array)) return { type: 'array' };
  if (isSubclassOf(cls, Set)) return { type: 'array', uniqueItems: true };
  if (isSubclassOf(cls, Map)) return { type: 'object' };
  if (isSubclassOf(cls, Date)) return { type: 'string', format: 'date-time' };
  // Promise, RegExp, the typed arrays and the other globals: a promise is described by the rules of its value.
  if (Reflect.get(globalThis, cls.name) === cls) return {};
  return undefined;
}
