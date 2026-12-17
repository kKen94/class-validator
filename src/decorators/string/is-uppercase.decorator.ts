import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isUppercaseValidatorModule from 'validator/lib/isUppercase.js';
import { fromModule } from '../../utils/from-module.util.js';

const isUppercaseValidator = /* @__PURE__ */ fromModule(isUppercaseValidatorModule);

/**
 * The name of the rule of `@IsUppercase()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_UPPERCASE = 'isUppercase';

/**
 * Checks if the string is uppercase.
 * If given value is not a string, then it returns false.
 */
export function isUppercase(value: unknown): boolean {
  return typeof value === 'string' && isUppercaseValidator(value);
}

/**
 * Checks if the string is uppercase.
 * If given value is not a string, then it returns false.
 */
export function IsUppercase(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsUppercase()',
    {
      name: IS_UPPERCASE,
      validator: {
        validate: (value): boolean => isUppercase(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be uppercase', validationOptions),
      },
    },
    validationOptions,
  );
}
