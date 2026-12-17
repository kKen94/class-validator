/**
 * Tells whether a value is a record: a plain object, whose prototype is `Object.prototype` or null, such as one that
 * `JSON.parse` made. A rule with `each` checks its values as those of a Map; an instance of a class is one value.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const prototype = Object.getPrototypeOf(value) as object | null;
  return prototype === Object.prototype || prototype === null;
}

/**
 * The items that a rule with `each` checks in a value: those of an array or a Set, the values of a Map, and the values
 * of the own enumerable string keys of a record. Undefined for any other value, which the rule checks as one.
 */
export function itemsOf(value: unknown): unknown[] | undefined {
  if (Array.isArray(value)) return value as unknown[];
  if (value instanceof Set) return [...(value as Set<unknown>)];
  if (value instanceof Map) return [...(value as Map<unknown, unknown>).values()];
  return isRecord(value) ? Object.keys(value).map(key => value[key]) : undefined;
}

/**
 * The keys and items of a collection, which name the errors of the items: the positions of an array or a Set, and the
 * keys of a Map. With `records`, also the own enumerable string keys of a record and their values. Undefined for any
 * other value.
 */
export function entriesOf(value: object, records: boolean): Iterable<readonly [unknown, unknown]> | undefined {
  if (Array.isArray(value)) return (value as unknown[]).entries();
  if (value instanceof Set) return [...(value as Set<unknown>)].entries();
  if (value instanceof Map) return (value as Map<unknown, unknown>).entries();
  if (!records || !isRecord(value)) return undefined;
  return Object.keys(value).map(key => [key, value[key]] as const);
}
