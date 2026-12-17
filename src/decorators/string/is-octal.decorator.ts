import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isOctalValidatorModule from 'validator/lib/isOctal.js';
import { fromModule } from '../../utils/from-module.util.js';

const isOctalValidator = /* @__PURE__ */ fromModule(isOctalValidatorModule);

/**
 * The name of the rule of `@IsOctal()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
