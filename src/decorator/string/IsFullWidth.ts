import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isFullWidthValidatorModule from 'validator/lib/isFullWidth.js';
import { fromModule } from '../../utils/from-module.util.js';

const isFullWidthValidator = /* @__PURE__ */ fromModule(isFullWidthValidatorModule);

export const IS_FULL_WIDTH = 'isFullWidth';

/**
 * Checks if the string contains any full-width chars.
 * If given value is not a string, then it returns false.
 */
export function isFullWidth(value: unknown): boolean {
  return typeof value === 'string' && isFullWidthValidator(value);
}

/**
 * Checks if the string contains any full-width chars.
 * If given value is not a string, then it returns false.
 */
export function IsFullWidth(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsFullWidth()',
    {
      name: IS_FULL_WIDTH,
      validator: {
        validate: (value): boolean => isFullWidth(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain a full-width characters',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
