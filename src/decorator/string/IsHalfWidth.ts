import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isHalfWidthValidatorModule from 'validator/lib/isHalfWidth.js';
import { fromModule } from '../../utils/from-module.util.js';

const isHalfWidthValidator = /* @__PURE__ */ fromModule(isHalfWidthValidatorModule);

export const IS_HALF_WIDTH = 'isHalfWidth';

/**
 * Checks if the string contains any half-width chars.
 * If given value is not a string, then it returns false.
 */
export function isHalfWidth(value: unknown): boolean {
  return typeof value === 'string' && isHalfWidthValidator(value);
}

/**
 * Checks if the string contains any half-width chars.
 * If given value is not a string, then it returns false.
 */
export function IsHalfWidth(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsHalfWidth()',
    {
      name: IS_HALF_WIDTH,
      validator: {
        validate: (value): boolean => isHalfWidth(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain a half-width characters',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
