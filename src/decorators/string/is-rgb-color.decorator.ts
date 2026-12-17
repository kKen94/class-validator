import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isRgbColorValidatorModule from 'validator/lib/isRgbColor.js';
import { fromModule } from '../../utils/from-module.util.js';

const isRgbColorValidator = /* @__PURE__ */ fromModule(isRgbColorValidatorModule);

/**
 * The name of the rule of `@IsRgbColor()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_RGB_COLOR = 'isRgbColor';

/**
 * Check if the string is a rgb or rgba color.
 * `includePercentValues` defaults to true. If you don't want to allow to set rgb or rgba values with percents, like rgb(5%,5%,5%), or rgba(90%,90%,90%,.3), then set it to false.
 * If given value is not a string, then it returns false.
 */
export function isRgbColor(value: unknown, includePercentValues?: boolean): boolean {
  return (
    typeof value === 'string' &&
    isRgbColorValidator(value, {
      includePercentValues,
    })
  );
}

/**
 * Check if the string is a rgb or rgba color.
 * `includePercentValues` defaults to true. If you don't want to allow to set rgb or rgba values with percents, like rgb(5%,5%,5%), or rgba(90%,90%,90%,.3), then set it to false.
 * If given value is not a string, then it returns false.
 */
export function IsRgbColor(includePercentValues?: boolean, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsRgbColor()',
    {
      name: IS_RGB_COLOR,
      constraints: [includePercentValues],
      validator: {
        validate: (value): boolean => isRgbColor(value, includePercentValues),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be RGB color', validationOptions),
      },
    },
    validationOptions,
  );
}
