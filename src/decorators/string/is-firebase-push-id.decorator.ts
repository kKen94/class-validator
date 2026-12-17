import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsFirebasePushId()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_FIREBASE_PUSH_ID = 'IsFirebasePushId';

/**
 * Checks if the string is a Firebase Push Id
 * If given value is not a Firebase Push Id, it returns false
 */
export function isFirebasePushId(value: unknown): boolean {
  const webSafeRegex = /^[a-zA-Z0-9_-]*$/;
  return typeof value === 'string' && value.length === 20 && webSafeRegex.test(value);
}

/**
 * Checks if the string is a Firebase Push Id
 * If given value is not a Firebase Push Id, it returns false
 */
export function IsFirebasePushId(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsFirebasePushId()',
    {
      name: IS_FIREBASE_PUSH_ID,
      validator: {
        validate: (value): boolean => isFirebasePushId(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a Firebase Push Id',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
