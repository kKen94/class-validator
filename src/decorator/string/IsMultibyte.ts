import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isMultibyteValidatorModule from 'validator/lib/isMultibyte.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMultibyteValidator = /* @__PURE__ */ fromModule(isMultibyteValidatorModule);

export const IS_MULTIBYTE = 'isMultibyte';

/**
 * Checks if the string contains one or more multibyte chars.
 * If given value is not a string, then it returns false.
 */
export function isMultibyte(value: unknown): boolean {
  return typeof value === 'string' && isMultibyteValidator(value);
}

/**
 * Checks if the string contains one or more multibyte chars.
 * If given value is not a string, then it returns false.
 */
export function IsMultibyte(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMultibyte()',
    {
      name: IS_MULTIBYTE,
      validator: {
        validate: (value): boolean => isMultibyte(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain one or more multibyte chars',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
