import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isUuidValidatorModule from 'validator/lib/isUUID.js';
import { fromModule } from '../../utils/from-module.util.js';

const isUuidValidator = /* @__PURE__ */ fromModule(isUuidValidatorModule);

/**
 * A version of UUIDs, as validator.js names it: 1 to 8; `nil`, all zeros; `max`, all ones; `all`, any of these, the
 * default; or `loose`, any hexadecimal digits in the form of a UUID.
 */
export type UUIDVersion =
  1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | 'nil' | 'max' | 'all' | 'loose';

/**
 * The name of the rule of `@IsUUID()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_UUID = 'isUuid';

/**
 * The UUID version that `isUUID` and `@IsUUID()` check, as validator.js names them, or a list of versions, any of
 * which passes.
 */
export type IsUUIDVersion = UUIDVersion | UUIDVersion[];

/**
 * Checks if the string is a UUID (version 1-8, nil, max, loose, all).
 * If given value is not a string, then it returns false.
 * Supports single version or array of versions.
 */
export function isUUID(value: unknown, version?: IsUUIDVersion): boolean {
  if (typeof value !== 'string') return false;
  if (Array.isArray(version)) {
    for (const v of version) {
      if (isUuidValidator(value, v)) return true;
    }
    return false;
  }
  return isUuidValidator(value, version);
}

/**
 * Checks if the string is a UUID (version 1-8, nil, max, loose, all).
 * If given value is not a string, then it returns false.
 * Supports single version or array of versions.
 */
export function IsUUID(version?: IsUUIDVersion, validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsUUID()',
    {
      name: IS_UUID,
      constraints: [version],
      validator: {
        validate: (value): boolean => isUUID(value, version),
        defaultMessage: () => '$property must be a UUID',
      },
    },
    validationOptions,
  );
}
