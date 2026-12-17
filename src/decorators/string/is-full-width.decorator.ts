import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isFullWidthValidatorModule from 'validator/lib/isFullWidth.js';
import { fromModule } from '../../utils/from-module.util.js';

const isFullWidthValidator = /* @__PURE__ */ fromModule(isFullWidthValidatorModule);

/**
 * The name of the rule of `@IsFullWidth()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
