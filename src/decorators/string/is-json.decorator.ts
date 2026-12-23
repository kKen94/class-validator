import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { checkOptions, namedValidateBy } from '../../utils/decorator.util.js';
import * as isJSONValidatorModule from 'validator/lib/isJSON.js';
import { fromModule } from '../../utils/from-module.util.js';

const isJSONValidator = /* @__PURE__ */ fromModule(isJSONValidatorModule);

/**
 * The options of `isJSON` and `@IsJSON()`.
 */
export interface IsJSONOptions {
  /**
   * Whether `true`, `false` and `null` pass, besides objects and arrays. False by default.
   */
  allow_primitives?: boolean;

  /**
   * Whether any JSON value passes, numbers and strings included. False by default.
   */
  allow_any_value?: boolean;
}

/**
 * The name of the rule of `@IsJSON()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_JSON = 'isJson';

/**
 * Checks if the string is the JSON of an object or of an array, as JSON.parse reads it. The options let the other JSON
 * values pass.
 * If given value is not a string, then it returns false.
 */
export function isJSON(value: unknown, options?: IsJSONOptions): boolean {
  return typeof value === 'string' && isJSONValidator(value, options);
}

/**
 * Checks if the string is the JSON of an object or of an array, as JSON.parse reads it. The options let the other JSON
 * values pass.
 * If given value is not a string, then it returns false.
 */
export function IsJSON(options?: IsJSONOptions, validationOptions?: ValidationOptions): MemberDecorator {
  checkOptions('@IsJSON()', options);
  return namedValidateBy(
    '@IsJSON()',
    {
      name: IS_JSON,
      constraints: [options],
      validator: {
        validate: (value): boolean => isJSON(value, options),
        defaultMessage: () => '$property must be a json string',
      },
    },
    validationOptions,
  );
}
