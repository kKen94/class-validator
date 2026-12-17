import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISSNValidatorModule from 'validator/lib/isISSN.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isISSNValidator = /* @__PURE__ */ fromModule(isISSNValidatorModule);

/**
 * The name of the rule of `@IsISSN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISSN = 'isISSN';

/**
 * Checks if the string is a ISSN.
 * If given value is not a string, then it returns false.
 */
export function isISSN(value: unknown, options?: ValidatorJS.IsISSNOptions): boolean {
  return typeof value === 'string' && isISSNValidator(value, options);
}

/**
 * Checks if the string is a ISSN.
 * If given value is not a string, then it returns false.
 */
export function IsISSN(options?: ValidatorJS.IsISSNOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISSN()',
    {
      name: IS_ISSN,
      constraints: [options],
      validator: {
        validate: (value): boolean => isISSN(value, options),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a ISSN', validationOptions),
      },
    },
    validationOptions,
  );
}
