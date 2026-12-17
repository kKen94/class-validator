import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as containsValidatorModule from 'validator/lib/contains.js';
import { fromModule } from '../../utils/from-module.util.js';

const containsValidator = /* @__PURE__ */ fromModule(containsValidatorModule);

/**
 * The name of the rule of `@NotContains()`: the key of its failures in `ValidationError.constraints`.
 */
export const NOT_CONTAINS = 'notContains';

/**
 * Checks if the string does not contain the seed.
 * If given value is not a string, then it returns false.
 */
export function notContains(value: unknown, seed: string): boolean {
  return typeof value === 'string' && !containsValidator(value, seed);
}

/**
 * Checks if the string does not contain the seed.
 * If given value is not a string, then it returns false.
 */
export function NotContains(seed: string, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@NotContains()',
    {
      name: NOT_CONTAINS,
      constraints: [seed],
      validator: {
        validate: (value): boolean => notContains(value, seed),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property should not contain a $constraint1 string',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
