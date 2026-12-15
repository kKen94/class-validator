import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';

export const IS_EMPTY = 'isEmpty';

/**
 * Checks if given value is empty (=== '', === null, === undefined).
 */
export function isEmpty(value: unknown): boolean {
  return value === '' || value === null || value === undefined;
}

/**
 * Checks if given value is empty (=== '', === null, === undefined).
 */
export function IsEmpty(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsEmpty()',
    {
      name: IS_EMPTY,
      validator: {
        validate: (value): boolean => isEmpty(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be empty', validationOptions),
      },
    },
    validationOptions
  );
}
