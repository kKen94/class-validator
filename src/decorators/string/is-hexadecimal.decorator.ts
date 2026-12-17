import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isHexadecimalValidatorModule from 'validator/lib/isHexadecimal.js';
import { fromModule } from '../../utils/from-module.util.js';

const isHexadecimalValidator = /* @__PURE__ */ fromModule(isHexadecimalValidatorModule);

/**
 * The name of the rule of `@IsHexadecimal()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HEXADECIMAL = 'isHexadecimal';

/**
 * Checks if the string is a hexadecimal number.
 * If given value is not a string, then it returns false.
 */
export function isHexadecimal(value: unknown): boolean {
  return typeof value === 'string' && isHexadecimalValidator(value);
}

/**
 * Checks if the string is a hexadecimal number.
 * If given value is not a string, then it returns false.
 */
export function IsHexadecimal(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsHexadecimal()',
    {
      name: IS_HEXADECIMAL,
      validator: {
        validate: (value): boolean => isHexadecimal(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a hexadecimal number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
