import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isJwtValidatorModule from 'validator/lib/isJWT.js';
import { fromModule } from '../../utils/from-module.util.js';

const isJwtValidator = /* @__PURE__ */ fromModule(isJwtValidatorModule);

/**
 * The name of the rule of `@IsJWT()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
