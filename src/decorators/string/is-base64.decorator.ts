import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBase64ValidatorModule from 'validator/lib/isBase64.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBase64Validator = /* @__PURE__ */ fromModule(isBase64ValidatorModule);

/**
 * The options of `isBase64` and `@IsBase64()`.
 */
export interface IsBase64Options {
  /**
   * Whether the string uses `-` and `_` where base64 uses `+` and `/`, as in a URL. False by default.
   */
  urlSafe?: boolean;

  /**
   * Whether the string must be filled with `=` up to a multiple of 4 characters: without padding, `=` fails. By default
   * true, or false with `urlSafe`.
   */
  padding?: boolean;
}

/**
 * The name of the rule of `@IsBase64()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BASE64 = 'isBase64';

/**
 * Checks if a string is base64 encoded.
 * If given value is not a string, then it returns false.
 */
export function isBase64(value: unknown, options?: IsBase64Options): boolean {
  return typeof value === 'string' && isBase64Validator(value, options);
}

/**
 * Checks if a string is base64 encoded.
 * If given value is not a string, then it returns false.
 */
export function IsBase64(options?: IsBase64Options, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBase64()',
    {
      name: IS_BASE64,
      constraints: [options],
      validator: {
        validate: (value): boolean => isBase64(value, options),
        defaultMessage: () => '$property must be base64 encoded',
      },
    },
    validationOptions,
  );
}
