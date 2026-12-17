import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLengthValidatorModule from 'validator/lib/isLength.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLengthValidator = /* @__PURE__ */ fromModule(isLengthValidatorModule);

/**
 * The name of the rule of `@MaxLength()`: the key of its failures in `ValidationError.constraints`.
 */
export const MAX_LENGTH = 'maxLength';

/**
 * Checks if the string's length is not more than given number. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function maxLength(value: unknown, max: number): boolean {
  return typeof value === 'string' && isLengthValidator(value, { min: 0, max });
}

/**
 * Checks if the string's length is not more than given number. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function MaxLength(max: number, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@MaxLength()',
    {
      name: MAX_LENGTH,
      constraints: [max],
      validator: {
        validate: (value): boolean => maxLength(value, max),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be shorter than or equal to $constraint1 characters',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
