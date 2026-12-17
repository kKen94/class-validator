import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBase64ValidatorModule from 'validator/lib/isBase64.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isBase64Validator = /* @__PURE__ */ fromModule(isBase64ValidatorModule);

/**
 * The name of the rule of `@IsBase64()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BASE64 = 'isBase64';

/**
 * Checks if a string is base64 encoded.
 * If given value is not a string, then it returns false.
 */
export function isBase64(value: unknown, options?: ValidatorJS.IsBase64Options): boolean {
  return typeof value === 'string' && isBase64Validator(value, options);
}

/**
 * Checks if a string is base64 encoded.
 * If given value is not a string, then it returns false.
 */
export function IsBase64(
  options?: ValidatorJS.IsBase64Options,
  validationOptions?: ValidationOptions,
): MemberDecorator {
  return namedValidateBy(
    '@IsBase64()',
    {
      name: IS_BASE64,
      constraints: [options],
      validator: {
        validate: (value): boolean => isBase64(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be base64 encoded', validationOptions),
      },
    },
    validationOptions,
  );
}
