import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISRCValidatorModule from 'validator/lib/isISRC.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISRCValidator = /* @__PURE__ */ fromModule(isISRCValidatorModule);

/**
 * The name of the rule of `@IsISRC()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISRC = 'isISRC';

/**
 * Check if the string is a ISRC.
 * If given value is not a string, then it returns false.
 */
export function isISRC(value: unknown): boolean {
  return typeof value === 'string' && isISRCValidator(value);
}

/**
 * Check if the string is a ISRC.
 * If given value is not a string, then it returns false.
 */
export function IsISRC(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISRC()',
    {
      name: IS_ISRC,
      validator: {
        validate: (value): boolean => isISRC(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an ISRC', validationOptions),
      },
    },
    validationOptions,
  );
}
