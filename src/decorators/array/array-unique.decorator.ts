import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

export const ARRAY_UNIQUE = 'arrayUnique';
export type ArrayUniqueIdentifier<T = any> = (o: T) => unknown;

/**
 * Checks if all array's values are unique. Comparison for objects is reference-based, and NaN equals NaN.
 * If null or undefined is given then this function returns false.
 */
export function arrayUnique(array: unknown, identifier?: ArrayUniqueIdentifier): boolean {
  if (!Array.isArray(array)) return false;

  const items: unknown[] = identifier ? array.map((o: unknown) => (o != null ? identifier(o) : o)) : array;
  // A Set, unlike indexOf, finds NaN, so a lone NaN counts once; and it takes one pass instead of a search per item.
  return new Set(items).size === items.length;
}

/**
 * Checks if all array's values are unique. Comparison for objects is reference-based, and NaN equals NaN.
 * If null or undefined is given then this function returns false.
 */
export function ArrayUnique<T = any>(
  identifierOrOptions?: ArrayUniqueIdentifier<T> | ValidationOptions,
  validationOptions?: ValidationOptions
): MemberDecorator {
  const identifier = typeof identifierOrOptions === 'function' ? identifierOrOptions : undefined;
  const options = typeof identifierOrOptions !== 'function' ? identifierOrOptions : validationOptions;

  return namedValidateBy(
    '@ArrayUnique()',
    {
      name: ARRAY_UNIQUE,
      validator: {
        validate: (value): boolean => arrayUnique(value, identifier),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + "All $property's elements must be unique", options),
      },
    },
    options
  );
}
