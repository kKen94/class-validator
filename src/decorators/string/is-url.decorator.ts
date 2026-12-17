import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isUrlValidatorModule from 'validator/lib/isURL.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isUrlValidator = /* @__PURE__ */ fromModule(isUrlValidatorModule);

/**
 * The name of the rule of `@IsUrl()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_URL = 'isUrl';

/**
 * Checks if the string is a url.
 * If given value is not a string, then it returns false.
 */
export function isURL(value: unknown, options?: ValidatorJS.IsURLOptions): boolean {
  return typeof value === 'string' && isUrlValidator(value, options);
}

/**
 * Checks if the string is a url.
 * If given value is not a string, then it returns false.
 */
export function IsUrl(options?: ValidatorJS.IsURLOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsUrl()',
    {
      name: IS_URL,
      constraints: [options],
      validator: {
        validate: (value): boolean => isURL(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a URL address', validationOptions),
      },
    },
    validationOptions,
  );
}
