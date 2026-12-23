import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isAbaRoutingValidatorModule from 'validator/lib/isAbaRouting.js';
import { fromModule } from '../../utils/from-module.util.js';

const isAbaRoutingValidator = /* @__PURE__ */ fromModule(isAbaRoutingValidatorModule);

/**
 * The name of the rule of `@IsAbaRouting()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ABA_ROUTING = 'isAbaRouting';

/**
 * Checks if the string is an ABA routing number, which identifies a bank of the United States: 9 digits, with a valid
 * check digit.
 * If given value is not a string, then it returns false.
 */
export function isAbaRouting(value: unknown): boolean {
  return typeof value === 'string' && isAbaRoutingValidator(value);
}

/**
 * Checks if the string is an ABA routing number, which identifies a bank of the United States: 9 digits, with a valid
 * check digit.
 * If given value is not a string, then it returns false.
 */
export function IsAbaRouting(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsAbaRouting()',
    {
      name: IS_ABA_ROUTING,
      validator: {
        validate: (value): boolean => isAbaRouting(value),
        defaultMessage: () => '$property must be an ABA routing number',
      },
    },
    validationOptions,
  );
}
