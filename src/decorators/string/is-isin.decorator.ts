import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIsinValidatorModule from 'validator/lib/isISIN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIsinValidator = /* @__PURE__ */ fromModule(isIsinValidatorModule);

/**
 * The name of the rule of `@IsISIN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISIN = 'isIsin';

/**
 * Checks if the string is an ISIN (stock/security identifier).
 * If given value is not a string, then it returns false.
 */
export function isISIN(value: unknown): boolean {
  return typeof value === 'string' && isIsinValidator(value);
}

/**
 * Checks if the string is an ISIN (stock/security identifier).
 * If given value is not a string, then it returns false.
 */
export function IsISIN(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISIN()',
    {
      name: IS_ISIN,
      validator: {
        validate: (value): boolean => isISIN(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be an ISIN (stock/security identifier)',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
