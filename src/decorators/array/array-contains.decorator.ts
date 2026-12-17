import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@ArrayContains()`: the key of its failures in `ValidationError.constraints`.
 */
export const ARRAY_CONTAINS = 'arrayContains';

/**
 * Checks if array contains all values from the given array of values. NaN is found like any other value.
 * If null or undefined is given then this function returns false.
 */
export function arrayContains(array: unknown, values: readonly unknown[]): boolean {
  if (!Array.isArray(array)) return false;

  return values.every(value => array.includes(value));
}

/**
 * Checks if array contains all values from the given array of values.
 * If null or undefined is given then this function returns false.
 */
export function ArrayContains(values: readonly unknown[], validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@ArrayContains()',
    {
      name: ARRAY_CONTAINS,
      constraints: [values],
      validator: {
        validate: (value): boolean => arrayContains(value, values),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain $constraint1 values',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
