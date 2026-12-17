import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMagnetURIValidatorModule from 'validator/lib/isMagnetURI.js';
import { fromModule } from '../../utils/from-module.util.js';

const isMagnetURIValidator = /* @__PURE__ */ fromModule(isMagnetURIValidatorModule);

/**
 * The name of the rule of `@IsMagnetURI()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_MAGNET_URI = 'isMagnetURI';

/**
 * Check if the string is a magnet uri format.
 * If given value is not a string, then it returns false.
 */
export function isMagnetURI(value: unknown): boolean {
  return typeof value === 'string' && isMagnetURIValidator(value);
}

/**
 * Check if the string is a magnet uri format.
 * If given value is not a string, then it returns false.
 */
export function IsMagnetURI(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMagnetURI()',
    {
      name: IS_MAGNET_URI,
      validator: {
        validate: (value): boolean => isMagnetURI(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be magnet uri format',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
