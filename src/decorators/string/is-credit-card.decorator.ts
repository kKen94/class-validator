import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isCreditCardValidatorModule from 'validator/lib/isCreditCard.js';
import { fromModule } from '../../utils/from-module.util.js';

const isCreditCardValidator = /* @__PURE__ */ fromModule(isCreditCardValidatorModule);

/**
 * The options of `isCreditCard` and `@IsCreditCard()`.
 */
export interface IsCreditCardOptions {
  /**
   * The only provider whose numbers pass. Any of them by default.
   */
  provider?: 'amex' | 'dinersclub' | 'discover' | 'jcb' | 'mastercard' | 'unionpay' | 'visa';
}

/**
 * The name of the rule of `@IsCreditCard()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_CREDIT_CARD = 'isCreditCard';

/**
 * Checks if the string is a credit card number, of the provider that the `provider` option names, such as `visa`, or
 * of any that validator.js knows. Spaces and hyphens in the number are ignored.
 * If given value is not a string, then it returns false.
 */
export function isCreditCard(value: unknown, options?: IsCreditCardOptions): boolean {
  return typeof value === 'string' && isCreditCardValidator(value, options);
}

/**
 * Checks if the string is a credit card number, of the provider that the `provider` option names, such as `visa`, or
 * of any that validator.js knows. Spaces and hyphens in the number are ignored.
 * If given value is not a string, then it returns false.
 */
export function IsCreditCard(options?: IsCreditCardOptions, validationOptions?: ValidationOptions): MemberDecorator {
  checkOptions('@IsCreditCard()', options);
  return namedValidateBy(
    '@IsCreditCard()',
    {
      name: IS_CREDIT_CARD,
      constraints: [options],
      validator: {
        validate: (value): boolean => isCreditCard(value, options),
        defaultMessage: () => '$property must be a credit card',
      },
    },
    validationOptions,
  );
}
