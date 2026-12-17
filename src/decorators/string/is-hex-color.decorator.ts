import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isHexColorValidatorModule from 'validator/lib/isHexColor.js';
import { fromModule } from '../../utils/from-module.util.js';

const isHexColorValidator = /* @__PURE__ */ fromModule(isHexColorValidatorModule);

/**
 * The name of the rule of `@IsHexColor()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_HEX_COLOR = 'isHexColor';

/**
 * Checks if the string is a hexadecimal color.
 * If given value is not a string, then it returns false.
 */
export function isHexColor(value: unknown): boolean {
  return typeof value === 'string' && isHexColorValidator(value);
}

/**
 * Checks if the string is a hexadecimal color.
 * If given value is not a string, then it returns false.
 */
export function IsHexColor(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsHexColor()',
    {
      name: IS_HEX_COLOR,
      validator: {
        validate: (value): boolean => isHexColor(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a hexadecimal color',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
