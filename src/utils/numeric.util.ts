/**
 * Whether a value is a number or a bigint. JavaScript compares one with the other by their values, exactly, where
 * converting the bigint to a number would round a large one.
 */
export function isNumeric(value: unknown): value is number | bigint {
  return typeof value === 'number' || typeof value === 'bigint';
}

/** Throws unless a decorator was given a number or a bigint as its limit: no value would pass another one. */
export function checkLimit(decorator: string, limit: unknown): void {
  if (typeof limit === 'number' || typeof limit === 'bigint') return;
  throw new TypeError(`${decorator} takes a number or a bigint, not ${limit === null ? 'null' : typeof limit}.`);
}
