// validator.js publishes CommonJS files whose module.exports is the function itself. Imported from ESM, the function is
// the default export of the module; through the interop of TypeScript's CommonJS output it sits one default deeper.
// fromModule unwraps either shape, so that one source serves both builds.
type Unwrap<T> = T extends (...args: never[]) => unknown ? T : T extends { default: infer D } ? Unwrap<D> : never;

export function fromModule<T>(module: T): Unwrap<T> {
  let value: unknown = module;
  while (typeof value !== 'function') value = (value as { default: unknown }).default;
  return value as Unwrap<T>;
}
