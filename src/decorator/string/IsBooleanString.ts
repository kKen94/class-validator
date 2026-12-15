import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isBooleanValidatorModule from 'validator/lib/isBoolean.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBooleanValidator = /* @__PURE__ */ fromModule(isBooleanValidatorModule);

export const IS_BOOLEAN_STRING = 'isBooleanString';

/**
 * Checks if a string is a boolean.
 * If given value is not a string, then it returns false.
 */
export function isBooleanString(value: unknown): boolean {
  return typeof value === 'string' && isBooleanValidator(value);
}

/**
 * Checks if a string is a boolean.
 * If given value is not a string, then it returns false.
 */
export function IsBooleanString(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBooleanString()',
    {
      name: IS_BOOLEAN_STRING,
      validator: {
        validate: (value): boolean => isBooleanString(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a boolean string',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
