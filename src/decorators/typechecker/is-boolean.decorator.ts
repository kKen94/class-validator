import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsBoolean()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BOOLEAN = 'isBoolean';

/**
 * Checks if a given value is a boolean primitive. A Boolean object, as new Boolean(false) makes, is an object, and a
 * truthy one: JSON never produces one.
 */
export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

/**
 * Checks if a value is a boolean.
 */
export function IsBoolean(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBoolean()',
    {
      name: IS_BOOLEAN,
      validator: {
        validate: (value): boolean => isBoolean(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a boolean value', validationOptions),
      },
    },
    validationOptions,
  );
}
