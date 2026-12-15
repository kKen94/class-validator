import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isJwtValidatorModule from 'validator/lib/isJWT.js';
import { fromModule } from '../../utils/from-module.util.js';

const isJwtValidator = /* @__PURE__ */ fromModule(isJwtValidatorModule);

export const IS_JWT = 'isJwt';

/**
 * Checks if the string is valid JWT token.
 * If given value is not a string, then it returns false.
 */
export function isJWT(value: unknown): boolean {
  return typeof value === 'string' && isJwtValidator(value);
}

/**
 * Checks if the string is valid JWT token.
 * If given value is not a string, then it returns false.
 */
export function IsJWT(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsJWT()',
    {
      name: IS_JWT,
      validator: {
        validate: (value): boolean => isJWT(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a jwt string', validationOptions),
      },
    },
    validationOptions
  );
}
