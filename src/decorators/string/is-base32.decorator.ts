import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBase32ValidatorModule from 'validator/lib/isBase32.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBase32Validator = /* @__PURE__ */ fromModule(isBase32ValidatorModule);

/**
 * The name of the rule of `@IsBase32()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
