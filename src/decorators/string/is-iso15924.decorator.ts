import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO15924ValidatorModule from 'validator/lib/isISO15924.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO15924Validator = /* @__PURE__ */ fromModule(isISO15924ValidatorModule);

/**
 * The name of the rule of `@IsISO15924()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO15924 = 'isISO15924';

/**
 * Checks if the string is the ISO 15924 code of a script, such as `Latn`, with a capital first letter only.
 * If given value is not a string, then it returns false.
 */
export function isISO15924(value: unknown): boolean {
  return typeof value === 'string' && isISO15924Validator(value);
}

/**
 * Checks if the string is the ISO 15924 code of a script, such as `Latn`, with a capital first letter only.
 * If given value is not a string, then it returns false.
 */
export function IsISO15924(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO15924()',
    {
      name: IS_ISO15924,
      validator: {
        validate: (value): boolean => isISO15924(value),
        defaultMessage: () => '$property must be an ISO 15924 script code',
      },
    },
    validationOptions,
  );
}
