import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isHexColorValidatorModule from 'validator/lib/isHexColor.js';
import { fromModule } from '../../utils/from-module.util.js';

/**
 * The options of `isHexColor` and `@IsHexColor()`.
 */
export interface IsHexColorOptions {
  /**
   * Whether the `#` is required. False by default.
   */
  require_hashtag?: boolean;
}

// @types/validator declares no options for this check.
const isHexColorValidator: (value: string, options?: IsHexColorOptions) => boolean =
  /* @__PURE__ */ fromModule(isHexColorValidatorModule);

/**
 * The name of the rule of `@IsHexColor()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HEX_COLOR = 'isHexColor';

/**
 * Checks if the string is a hexadecimal color of 3, 4, 6 or 8 digits, with or without the `#`, which the
 * `require_hashtag` option requires.
 * If given value is not a string, then it returns false.
 */
export function isHexColor(value: unknown, options?: IsHexColorOptions): boolean {
  return typeof value === 'string' && isHexColorValidator(value, options);
}

/**
 * Checks if the string is a hexadecimal color of 3, 4, 6 or 8 digits, with or without the `#`, which the
 * `require_hashtag` option requires.
 * If given value is not a string, then it returns false.
 */
export function IsHexColor(options?: IsHexColorOptions, validationOptions?: ValidationOptions): MemberDecorator {
  checkOptions('@IsHexColor()', options);
  return namedValidateBy(
    '@IsHexColor()',
    {
      name: IS_HEX_COLOR,
      constraints: [options],
      validator: {
        validate: (value): boolean => isHexColor(value, options),
        defaultMessage: () =>
          options?.require_hashtag
            ? '$property must be a hexadecimal color that starts with #'
            : '$property must be a hexadecimal color',
      },
    },
    validationOptions,
  );
}
