import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isCreditCardValidatorModule from 'validator/lib/isCreditCard.js';
import { fromModule } from '../../utils/from-module.util.js';

const isCreditCardValidator = /* @__PURE__ */ fromModule(isCreditCardValidatorModule);

/**
 * The name of the rule of `@IsCreditCard()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_CREDIT_CARD = 'isCreditCard';

/**
 * Checks if the string is a credit card.
 * If given value is not a string, then it returns false.
 */
export function isCreditCard(value: unknown): boolean {
  return typeof value === 'string' && isCreditCardValidator(value);
}

/**
 * Checks if the string is a credit card.
 * If given value is not a string, then it returns false.
 */
export function IsCreditCard(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsCreditCard()',
    {
      name: IS_CREDIT_CARD,
      validator: {
        validate: (value): boolean => isCreditCard(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a credit card', validationOptions),
      },
    },
    validationOptions,
  );
}
