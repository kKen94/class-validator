import { validate, validateSync } from '../../src';
import type { ValidationError, ValidatorOptions } from '../../src';

/** The failures of a list of errors, as `path: key` lines, each error before those nested in it. */
export function failuresOf(errors: readonly ValidationError[], parent = ''): string[] {
  return errors.flatMap(error => {
    const path = parent && error.property ? `${parent}.${error.property}` : parent || error.property;
    const own = Object.keys(error.constraints ?? {}).map(key => `${path}: ${key}`);
    return [...own, ...failuresOf(error.children ?? [], path)];
  });
}

/** The messages of a list of errors, each error before those nested in it. */
export function messagesOf(errors: readonly ValidationError[]): string[] {
  return errors.flatMap(error => [...Object.values(error.constraints ?? {}), ...messagesOf(error.children ?? [])]);
}

/**
 * The errors of an object, after a check that validate and validateSync give the same ones, in the same order. It takes
 * a function that makes the object, since the whitelist changes the object that it validates.
 */
export async function errorsOf(make: () => object, options?: ValidatorOptions): Promise<ValidationError[]> {
  const errors = validateSync(make(), options);
  expect(await validate(make(), options)).toEqual(errors);
  return errors;
}
