import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsObject()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_OBJECT = 'isObject';

/**
 * Checks if the value is an object: a function counts, while null and arrays do not. It narrows the value to `object`.
 */
export function isObject(value: unknown): value is object {
  return value != null && (typeof value === 'object' || typeof value === 'function') && !Array.isArray(value);
}

/**
 * Checks if the value is an object: a function counts, while null and arrays do not.
 */
export function IsObject(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsObject()',
    {
      name: IS_OBJECT,
      validator: {
        validate: (value): boolean => isObject(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an object', validationOptions),
      },
    },
    validationOptions,
  );
}
