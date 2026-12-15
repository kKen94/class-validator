import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isJSONValidatorModule from 'validator/lib/isJSON.js';
import { fromModule } from '../../utils/from-module.util.js';

const isJSONValidator = /* @__PURE__ */ fromModule(isJSONValidatorModule);

export const IS_JSON = 'isJson';

/**
 * Checks if the string is valid JSON (note: uses JSON.parse).
 * If given value is not a string, then it returns false.
 */
export function isJSON(value: unknown): boolean {
  return typeof value === 'string' && isJSONValidator(value);
}

/**
 * Checks if the string is valid JSON (note: uses JSON.parse).
 * If given value is not a string, then it returns false.
 */
export function IsJSON(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsJSON()',
    {
      name: IS_JSON,
      validator: {
        validate: (value): boolean => isJSON(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a json string', validationOptions),
      },
    },
    validationOptions
  );
}
