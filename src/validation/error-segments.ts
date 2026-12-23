import type { ValidationError } from './validation-error.js';

/**
 * The keys that the property of an error, which is a string, cannot tell: the position of an item in an array or a Set,
 * the key of an item of a Map when it is a number or a symbol, and an empty key, since the error of an object as a whole
 * has an empty property too. They are kept beside the errors, whose shape stays that of a plain object.
 */
const segments = new WeakMap<ValidationError, PropertyKey>();

/** Keeps the key of the value of an error, when its property cannot tell it. */
export function setSegment(error: ValidationError, key: unknown): void {
  if (typeof key === 'number' || typeof key === 'symbol' || key === '') segments.set(error, key);
}

/**
 * The key that leads to the value of an error in the value that holds it, as a segment of a path. Undefined for the
 * error of an object as a whole, which is at the place of the object.
 */
export function segmentOf(error: ValidationError): PropertyKey | undefined {
  return segments.get(error) ?? (error.property === '' ? undefined : error.property);
}
