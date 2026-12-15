import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isEANValidatorModule from 'validator/lib/isEAN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isEANValidator = /* @__PURE__ */ fromModule(isEANValidatorModule);

export const IS_EAN = 'isEAN';

/**
 * Check if the string is an EAN (European Article Number).
 * If given value is not a string, then it returns false.
 */
export function isEAN(value: unknown): boolean {
  return typeof value === 'string' && isEANValidator(value);
}

/**
 * Check if the string is an EAN (European Article Number).
 * If given value is not a string, then it returns false.
 */
export function IsEAN(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsEAN()',
    {
      name: IS_EAN,
      validator: {
        validate: (value): boolean => isEAN(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be an EAN (European Article Number)',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
