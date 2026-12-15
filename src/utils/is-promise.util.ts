/**
 * Tells whether a value is a promise or another thenable, which await and Promise.resolve treat alike.
 */
export function isPromise<T = unknown>(value: unknown): value is PromiseLike<T> {
  return typeof value === 'object' && value !== null && typeof (value as { then?: unknown }).then === 'function';
}
