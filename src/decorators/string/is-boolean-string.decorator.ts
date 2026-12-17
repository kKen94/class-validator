import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBooleanValidatorModule from 'validator/lib/isBoolean.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBooleanValidator = /* @__PURE__ */ fromModule(isBooleanValidatorModule);

/**
 * The name of the rule of `@IsBooleanString()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
