import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMultibyteValidatorModule from 'validator/lib/isMultibyte.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMultibyteValidator = /* @__PURE__ */ fromModule(isMultibyteValidatorModule);

/**
 * The name of the rule of `@IsMultibyte()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
