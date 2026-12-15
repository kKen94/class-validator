import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isSurrogatePairValidatorModule from 'validator/lib/isSurrogatePair.js';
import { fromModule } from '../../utils/from-module.util.js';

const isSurrogatePairValidator = /* @__PURE__ */ fromModule(isSurrogatePairValidatorModule);

export const IS_SURROGATE_PAIR = 'isSurrogatePair';

/**
 * Checks if the string contains any surrogate pairs chars.
 * If given value is not a string, then it returns false.
 */
export function isSurrogatePair(value: unknown): boolean {
  return typeof value === 'string' && isSurrogatePairValidator(value);
}

/**
 * Checks if the string contains any surrogate pairs chars.
 * If given value is not a string, then it returns false.
 */
export function IsSurrogatePair(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsSurrogatePair()',
    {
      name: IS_SURROGATE_PAIR,
      validator: {
        validate: (value): boolean => isSurrogatePair(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must contain any surrogate pairs chars',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
