import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isByteLengthValidatorModule from 'validator/lib/isByteLength.js';
import { fromModule } from '../../utils/from-module.util.js';

const isByteLengthValidator = /* @__PURE__ */ fromModule(isByteLengthValidatorModule);

/**
 * The name of the rule of `@IsByteLength()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BYTE_LENGTH = 'isByteLength';

/**
 * Checks if the string's length (in bytes) falls in a range.
 * If given value is not a string, then it returns false.
 */
export function isByteLength(value: unknown, min: number, max?: number): boolean {
  return typeof value === 'string' && isByteLengthValidator(value, { min, max });
}

/**
 * Checks if the string's length (in bytes) falls in a range.
 * If given value is not a string, then it returns false.
 */
export function IsByteLength(min: number, max?: number, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsByteLength()',
    {
      name: IS_BYTE_LENGTH,
      constraints: [min, max],
      validator: {
        validate: (value): boolean => isByteLength(value, min, max),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + "$property's byte length must fall into ($constraint1, $constraint2) range",
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
