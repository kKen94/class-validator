/**
 * The items of an array, a Set or a Map; those of a Map are its values.
 */
export function convertToArray<T>(value: T[] | Set<T> | Map<unknown, T>): T[] {
  if (value instanceof Map) return [...value.values()];
  return Array.isArray(value) ? value : [...value];
}
