import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLengthValidatorModule from 'validator/lib/isLength.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLengthValidator = /* @__PURE__ */ fromModule(isLengthValidatorModule);

/**
 * The name of the rule of `@MinLength()`: the key of its failures in `ValidationError.constraints`.
 */
export const MIN_LENGTH = 'minLength';

/**
 * Checks if the string's length is not less than given number. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function minLength(value: unknown, min: number): boolean {
  return typeof value === 'string' && isLengthValidator(value, { min });
}

/**
 * Checks if the string's length is not less than given number. Note: this function takes into account surrogate pairs.
 * If given value is not a string, then it returns false.
 */
export function MinLength(min: number, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@MinLength()',
    {
      name: MIN_LENGTH,
      constraints: [min],
      validator: {
        validate: (value): boolean => minLength(value, min),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be longer than or equal to $constraint1 characters',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
