import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsArray()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ARRAY = 'isArray';

/**
 * Checks if a given value is an array. It narrows the value to `unknown[]`, since nothing checks its items.
 */
export function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/**
 * Checks if a given value is an array
 */
export function IsArray(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsArray()',
    {
      name: IS_ARRAY,
      validator: {
        validate: (value): boolean => isArray(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an array', validationOptions),
      },
    },
    validationOptions,
  );
}
