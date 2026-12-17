import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@ArrayNotContains()`: the key of its failures in `ValidationError.constraints`.
 */
export const ARRAY_NOT_CONTAINS = 'arrayNotContains';

/**
 * Checks if array does not contain any of the given values. NaN is found like any other value.
 * If null or undefined is given then this function returns false.
 */
export function arrayNotContains(array: unknown, values: readonly unknown[]): boolean {
  if (!Array.isArray(array)) return false;

  return values.every(value => !array.includes(value));
}

/**
 * Checks if array does not contain any of the given values.
 * If null or undefined is given then this function returns false.
 */
export function ArrayNotContains(values: readonly unknown[], validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@ArrayNotContains()',
    {
      name: ARRAY_NOT_CONTAINS,
      constraints: [values],
      validator: {
        validate: (value): boolean => arrayNotContains(value, values),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property should not contain $constraint1 values',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
