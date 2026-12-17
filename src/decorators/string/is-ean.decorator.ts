import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isEANValidatorModule from 'validator/lib/isEAN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isEANValidator = /* @__PURE__ */ fromModule(isEANValidatorModule);

/**
 * The name of the rule of `@IsEAN()`: the key of its failures in `ValidationError.constraints`.
 */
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
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
