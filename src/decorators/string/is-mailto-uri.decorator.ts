import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isMailtoURIValidatorModule from 'validator/lib/isMailtoURI.js';
import { fromModule } from '../../utils/from-module.util.js';
import { toWellFormed } from '../../utils/surrogates.util.js';
import type { IsEmailOptions } from './is-email.decorator.js';

const isMailtoURIValidator = /* @__PURE__ */ fromModule(isMailtoURIValidatorModule);

/**
 * The name of the rule of `@IsMailtoURI()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_MAILTO_URI = 'isMailtoURI';

/**
 * Checks if the string is a mailto URI, such as `mailto:ada@example.com?subject=Hello`. Its addresses, those of `cc`
 * and `bcc` included, must be emails by the options, which are those of `@IsEmail()`. `mailto:` alone passes.
 * If given value is not a string, then it returns false.
 */
export function isMailtoURI(value: unknown, options?: IsEmailOptions): boolean {
  return typeof value === 'string' && isMailtoURIValidator(toWellFormed(value), options);
}

/**
 * Checks if the string is a mailto URI, such as `mailto:ada@example.com?subject=Hello`. Its addresses, those of `cc`
 * and `bcc` included, must be emails by the options, which are those of `@IsEmail()`. `mailto:` alone passes.
 * If given value is not a string, then it returns false.
 */
export function IsMailtoURI(options?: IsEmailOptions, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsMailtoURI()',
    {
      name: IS_MAILTO_URI,
      constraints: [options],
      validator: {
        validate: (value): boolean => isMailtoURI(value, options),
        defaultMessage: () => '$property must be a mailto URI',
      },
    },
    validationOptions,
  );
}
