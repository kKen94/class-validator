import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isMimeTypeValidatorModule from 'validator/lib/isMimeType.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMimeTypeValidator = /* @__PURE__ */ fromModule(isMimeTypeValidatorModule);

export const IS_MIME_TYPE = 'isMimeType';

/**
 * Check if the string matches to a valid MIME type format
 * If given value is not a string, then it returns false.
 */
export function isMimeType(value: unknown): boolean {
  return typeof value === 'string' && isMimeTypeValidator(value);
}

/**
 * Check if the string matches to a valid MIME type format
 * If given value is not a string, then it returns false.
 */
export function IsMimeType(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMimeType()',
    {
      name: IS_MIME_TYPE,
      validator: {
        validate: (value): boolean => isMimeType(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be MIME type format',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
