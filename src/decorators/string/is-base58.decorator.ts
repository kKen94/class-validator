import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBase58ValidatorModule from 'validator/lib/isBase58.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBase58Validator = /* @__PURE__ */ fromModule(isBase58ValidatorModule);

/**
 * The name of the rule of `@IsBase58()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BASE58 = 'isBase58';

/**
 * Checks if a string is base58 encoded.
 * If given value is not a string, then it returns false.
 */
export function isBase58(value: unknown): boolean {
  return typeof value === 'string' && isBase58Validator(value);
}

/**
 * Checks if a string is base58 encoded.
 * If given value is not a string, then it returns false.
 */
export function IsBase58(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBase58()',
    {
      name: IS_BASE58,
      validator: {
        validate: (value): boolean => isBase58(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be base58 encoded', validationOptions),
      },
    },
    validationOptions,
  );
}
