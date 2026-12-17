import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIBANValidatorModule from 'validator/lib/isIBAN.js';
import type { IsIBANOptions } from 'validator/lib/isIBAN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIBANValidator = /* @__PURE__ */ fromModule(isIBANValidatorModule);

/**
 * The name of the rule of `@IsIBAN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_IBAN = 'isIBAN';

/**
 * Check if a string is a IBAN (International Bank Account Number).
 * If given value is not a string, then it returns false.
 */
export function isIBAN(value: unknown, options?: IsIBANOptions): boolean {
  return typeof value === 'string' && isIBANValidator(value, options);
}

/**
 * Check if a string is a IBAN (International Bank Account Number).
 * If given value is not a string, then it returns false.
 */
export function IsIBAN(options?: IsIBANOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsIBAN()',
    {
      name: IS_IBAN,
      validator: {
        validate: (value): boolean => isIBAN(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an IBAN', validationOptions),
      },
    },
    validationOptions,
  );
}
