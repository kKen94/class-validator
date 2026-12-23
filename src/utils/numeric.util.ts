/**
 * Whether a value is a number or a bigint. JavaScript compares one with the other by their values, exactly, where
 * converting the bigint to a number would round a large one.
 */
export function isNumeric(value: unknown): value is number | bigint {
  return typeof value === 'number' || typeof value === 'bigint';
}
