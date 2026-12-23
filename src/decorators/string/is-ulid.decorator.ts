import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isULIDValidatorModule from 'validator/lib/isULID.js';
import { fromModule } from '../../utils/from-module.util.js';

const isULIDValidator = /* @__PURE__ */ fromModule(isULIDValidatorModule);

/**
 * The name of the rule of `@IsULID()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ULID = 'isULID';

/**
 * Checks if the string is a ULID, such as `01ARZ3NDEKTSV4RRFFQ69G5FAV`, in any case.
 * If given value is not a string, then it returns false.
 */
export function isULID(value: unknown): boolean {
  return typeof value === 'string' && isULIDValidator(value);
}

/**
 * Checks if the string is a ULID, such as `01ARZ3NDEKTSV4RRFFQ69G5FAV`, in any case.
 * If given value is not a string, then it returns false.
 */
export function IsULID(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsULID()',
    {
      name: IS_ULID,
      validator: {
        validate: (value): boolean => isULID(value),
        defaultMessage: () => '$property must be a ULID',
      },
    },
    validationOptions,
  );
}
