import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isUuidValidatorModule from 'validator/lib/isUUID.js';
import type * as ValidatorJS from 'validator';
import { fromModule } from '../../utils/from-module.util.js';

const isUuidValidator = /* @__PURE__ */ fromModule(isUuidValidatorModule);

export const IS_UUID = 'isUuid';

export type IsUUIDVersion = ValidatorJS.UUIDVersion | ValidatorJS.UUIDVersion[];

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
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a UUID', validationOptions),
      },
    },
    validationOptions
  );
}
