import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isCreditCardValidatorModule from 'validator/lib/isCreditCard.js';
import { fromModule } from '../../utils/from-module.util.js';

const isCreditCardValidator = /* @__PURE__ */ fromModule(isCreditCardValidatorModule);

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
    validationOptions
  );
}
