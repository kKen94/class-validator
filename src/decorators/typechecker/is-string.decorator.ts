import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsString()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_STRING = 'isString';

/**
 * Checks if a given value is a string primitive. A String object, as new String('a') makes, is an object: JSON never
 * produces one.
 */
export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/**
 * Checks if a given value is a real string.
 */
export function IsString(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsString()',
    {
      name: IS_STRING,
      validator: {
        validate: (value): boolean => isString(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a string', validationOptions),
      },
    },
    validationOptions,
  );
}
