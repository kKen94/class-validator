import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isJSONValidatorModule from 'validator/lib/isJSON.js';
import { fromModule } from '../../utils/from-module.util.js';

const isJSONValidator = /* @__PURE__ */ fromModule(isJSONValidatorModule);

/**
 * The name of the rule of `@IsJSON()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
