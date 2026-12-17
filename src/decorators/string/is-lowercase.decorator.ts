import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLowercaseValidatorModule from 'validator/lib/isLowercase.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLowercaseValidator = /* @__PURE__ */ fromModule(isLowercaseValidatorModule);

/**
 * The name of the rule of `@IsLowercase()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LOWERCASE = 'isLowercase';

/**
 * Checks if the string is lowercase.
 * If given value is not a string, then it returns false.
 */
export function isLowercase(value: unknown): boolean {
  return typeof value === 'string' && isLowercaseValidator(value);
}

/**
 * Checks if the string is lowercase.
 * If given value is not a string, then it returns false.
 */
export function IsLowercase(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLowercase()',
    {
      name: IS_LOWERCASE,
      validator: {
        validate: (value): boolean => isLowercase(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a lowercase string',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
