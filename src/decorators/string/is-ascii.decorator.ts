import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isAsciiValidatorModule from 'validator/lib/isAscii.js';
import { fromModule } from '../../utils/from-module.util.js';

const isAsciiValidator = /* @__PURE__ */ fromModule(isAsciiValidatorModule);

/**
 * The name of the rule of `@IsAscii()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ASCII = 'isAscii';

/**
 * Checks if the string contains ASCII chars only.
 * If given value is not a string, then it returns false.
 */
export function isAscii(value: unknown): boolean {
  return typeof value === 'string' && isAsciiValidator(value);
}

/**
 * Checks if the string contains ASCII chars only.
 * If given value is not a string, then it returns false.
 */
export function IsAscii(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsAscii()',
    {
      name: IS_ASCII,
      validator: {
        validate: (value): boolean => isAscii(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain only ASCII characters',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
