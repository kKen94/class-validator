import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isOctalValidatorModule from 'validator/lib/isOctal.js';
import { fromModule } from '../../utils/from-module.util.js';

const isOctalValidator = /* @__PURE__ */ fromModule(isOctalValidatorModule);

export const IS_OCTAL = 'isOctal';

/**
 * Check if the string is a valid octal number.
 * If given value is not a string, then it returns false.
 */
export function isOctal(value: unknown): boolean {
  return typeof value === 'string' && isOctalValidator(value);
}

/**
 * Check if the string is a valid octal number.
 * If given value is not a string, then it returns false.
 */
export function IsOctal(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsOctal()',
    {
      name: IS_OCTAL,
      validator: {
        validate: (value): boolean => isOctal(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be valid octal number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
