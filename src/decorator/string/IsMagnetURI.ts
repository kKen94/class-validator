import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isMagnetURIValidatorModule from 'validator/lib/isMagnetURI.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMagnetURIValidator = /* @__PURE__ */ fromModule(isMagnetURIValidatorModule);

export const IS_MAGNET_URI = 'isMagnetURI';

/**
 * Check if the string is a magnet uri format.
 * If given value is not a string, then it returns false.
 */
export function isMagnetURI(value: unknown): boolean {
  return typeof value === 'string' && isMagnetURIValidator(value);
}

/**
 * Check if the string is a magnet uri format.
 * If given value is not a string, then it returns false.
 */
export function IsMagnetURI(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMagnetURI()',
    {
      name: IS_MAGNET_URI,
      validator: {
        validate: (value): boolean => isMagnetURI(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be magnet uri format',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
