import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isBICValidatorModule from 'validator/lib/isBIC.js';
import { fromModule } from '../../utils/from-module.util.js';

const isBICValidator = /* @__PURE__ */ fromModule(isBICValidatorModule);

/**
 * The name of the rule of `@IsBIC()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_BIC = 'isBIC';

/**
 * Check if a string is a BIC (Bank Identification Code) or SWIFT code.
 * If given value is not a string, then it returns false.
 */
export function isBIC(value: unknown): boolean {
  return typeof value === 'string' && isBICValidator(value);
}

/**
 * Check if a string is a BIC (Bank Identification Code) or SWIFT code.
 * If given value is not a string, then it returns false.
 */
export function IsBIC(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsBIC()',
    {
      name: IS_BIC,
      validator: {
        validate: (value): boolean => isBIC(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a BIC or SWIFT code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
