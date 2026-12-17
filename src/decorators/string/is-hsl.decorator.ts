import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isHSLValidatorModule from 'validator/lib/isHSL.js';
import { fromModule } from '../../utils/from-module.util.js';

const isHSLValidator = /* @__PURE__ */ fromModule(isHSLValidatorModule);

/**
 * The name of the rule of `@IsHSL()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HSL = 'isHSL';

/**
 * Check if the string is an HSL (hue, saturation, lightness, optional alpha) color based on CSS Colors Level 4 specification.
 * Comma-separated format supported. Space-separated format supported with the exception of a few edge cases (ex: hsl(200grad+.1%62%/1)).
 * If given value is not a string, then it returns false.
 */
export function isHSL(value: unknown): boolean {
  return typeof value === 'string' && isHSLValidator(value);
}

/**
 * Check if the string is an HSL (hue, saturation, lightness, optional alpha) color based on CSS Colors Level 4 specification.
 * Comma-separated format supported. Space-separated format supported with the exception of a few edge cases (ex: hsl(200grad+.1%62%/1)).
 * If given value is not a string, then it returns false.
 */
export function IsHSL(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsHSL()',
    {
      name: IS_HSL,
      validator: {
        validate: (value): boolean => isHSL(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a HSL color', validationOptions),
      },
    },
    validationOptions,
  );
}
