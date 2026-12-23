/**
 * The value that every copy of this major version loaded in one process, such as its ESM and its CommonJS build,
 * shares under a registered symbol of the global object. `isUsable` checks the value found there by its shape, never
 * with `instanceof` of a class of this library, since each copy has classes of its own. Without a value, the one
 * `create` makes is stored. A value of another shape throws a `TypeError`: replacing it would split the state between
 * the copies.
 *
 * @param key - The registered symbol, such as `Symbol.for('@kken94/class-validator.metadata-storage.v2')`.
 * @param isUsable - Tells whether the value found under the key has the shape that this copy reads.
 * @param create - Makes the value when the global object has none.
 * @returns The value under the key.
 */
export function getGlobalSlot<T>(key: symbol, isUsable: (value: unknown) => value is T, create: () => T): T {
  const found: unknown = Reflect.get(globalThis, key);
  if (found === undefined) {
    const value = create();
    Reflect.set(globalThis, key, value);
    return value;
  }
  if (isUsable(found)) return found;
  throw new TypeError(
    `The global object holds a value under ${String(key)} that this copy of class-validator cannot read: ` +
      'load copies of one major version only.',
  );
}
