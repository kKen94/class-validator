import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isSemVerValidatorModule from 'validator/lib/isSemVer.js';
import { fromModule } from '../../utils/from-module.util.js';

const isSemVerValidator = /* @__PURE__ */ fromModule(isSemVerValidatorModule);

/**
 * The name of the rule of `@IsSemVer()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_SEM_VER = 'isSemVer';

/**
 * Check if the string is a Semantic Versioning Specification (SemVer).
 * If given value is not a string, then it returns false.
 */
export function isSemVer(value: unknown): boolean {
  return typeof value === 'string' && isSemVerValidator(value);
}

/**
 * Check if the string is a Semantic Versioning Specification (SemVer).
 * If given value is not a string, then it returns false.
 */
export function IsSemVer(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsSemVer()',
    {
      name: IS_SEM_VER,
      validator: {
        validate: (value): boolean => isSemVer(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a Semantic Versioning Specification',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
