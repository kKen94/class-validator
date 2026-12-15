import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isBase32ValidatorModule from 'validator/lib/isBase32.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBase32Validator = /* @__PURE__ */ fromModule(isBase32ValidatorModule);

export const IS_BASE32 = 'isBase32';

/**
 * Checks if a string is base32 encoded.
 * If given value is not a string, then it returns false.
 */
export function isBase32(value: unknown): boolean {
  return typeof value === 'string' && isBase32Validator(value);
}

/**
 * Check if a string is base32 encoded.
 * If given value is not a string, then it returns false.
 */
export function IsBase32(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBase32()',
    {
      name: IS_BASE32,
      validator: {
        validate: (value): boolean => isBase32(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be base32 encoded', validationOptions),
      },
    },
    validationOptions
  );
}
