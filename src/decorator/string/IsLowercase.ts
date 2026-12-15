import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isLowercaseValidatorModule from 'validator/lib/isLowercase.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLowercaseValidator = /* @__PURE__ */ fromModule(isLowercaseValidatorModule);

export const IS_LOWERCASE = 'isLowercase';

/**
 * Checks if the string is lowercase.
 * If given value is not a string, then it returns false.
 */
export function isLowercase(value: unknown): boolean {
  return typeof value === 'string' && isLowercaseValidator(value);
}

/**
 * Checks if the string is lowercase.
 * If given value is not a string, then it returns false.
 */
export function IsLowercase(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLowercase()',
    {
      name: IS_LOWERCASE,
      validator: {
        validate: (value): boolean => isLowercase(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a lowercase string',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
