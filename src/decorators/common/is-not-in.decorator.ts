import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsNotIn()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_NOT_IN = 'isNotIn';

/**
 * Checks if given value not in a array of allowed values.
 */
export function isNotIn(value: unknown, possibleValues: readonly unknown[]): boolean {
  return !Array.isArray(possibleValues) || !possibleValues.some(possibleValue => possibleValue === value);
}

/**
 * Checks if given value not in a array of allowed values.
 */
export function IsNotIn(values: readonly unknown[], validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsNotIn()',
    {
      name: IS_NOT_IN,
      constraints: [values],
      validator: {
        validate: (value): boolean => isNotIn(value, values),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property should not be one of the following values: $constraint1',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
