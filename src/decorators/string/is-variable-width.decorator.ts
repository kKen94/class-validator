import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isVariableWidthValidatorModule from 'validator/lib/isVariableWidth.js';
import { fromModule } from '../../utils/from-module.util.js';

const isVariableWidthValidator = /* @__PURE__ */ fromModule(isVariableWidthValidatorModule);

/**
 * The name of the rule of `@IsVariableWidth()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_VARIABLE_WIDTH = 'isVariableWidth';

/**
 * Checks if the string contains variable-width chars.
 * If given value is not a string, then it returns false.
 */
export function isVariableWidth(value: unknown): boolean {
  return typeof value === 'string' && isVariableWidthValidator(value);
}

/**
 * Checks if the string contains variable-width chars.
 * If given value is not a string, then it returns false.
 */
export function IsVariableWidth(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsVariableWidth()',
    {
      name: IS_VARIABLE_WIDTH,
      validator: {
        validate: (value): boolean => isVariableWidth(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain a full-width and half-width characters',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
