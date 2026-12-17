import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isIsbnValidatorModule from 'validator/lib/isISBN.js';
import { fromModule } from '../../utils/from-module.util.js';

const isIsbnValidator = /* @__PURE__ */ fromModule(isIsbnValidatorModule);

/**
 * The ISBN versions that `isISBN` and `@IsISBN()` accept as their version: without one, both versions pass.
 */
export type IsISBNVersion = '10' | '13' | 10 | 13;

/**
 * The name of the rule of `@IsISBN()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISBN = 'isIsbn';

/**
 * Checks if the string is an ISBN (version 10 or 13).
 * If given value is not a string, then it returns false.
 */
export function isISBN(value: unknown, version?: IsISBNVersion): boolean {
  const versionStr = version ? (String(version) as '10' | '13') : undefined;
  return typeof value === 'string' && isIsbnValidator(value, versionStr);
}

/**
 * Checks if the string is an ISBN (version 10 or 13).
 * If given value is not a string, then it returns false.
 */
export function IsISBN(version?: IsISBNVersion, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISBN()',
    {
      name: IS_ISBN,
      constraints: [version],
      validator: {
        validate: (value): boolean => isISBN(value, version),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be an ISBN', validationOptions),
      },
    },
    validationOptions,
  );
}
