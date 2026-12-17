import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isDataURIValidatorModule from 'validator/lib/isDataURI.js';
import { fromModule } from '../../utils/from-module.util.js';

const isDataURIValidator = /* @__PURE__ */ fromModule(isDataURIValidatorModule);

/**
 * The name of the rule of `@IsDataURI()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_DATA_URI = 'isDataURI';

/**
 * Check if the string is a data uri format.
 * If given value is not a string, then it returns false.
 */
export function isDataURI(value: unknown): boolean {
  return typeof value === 'string' && isDataURIValidator(value);
}

/**
 * Check if the string is a data uri format.
 * If given value is not a string, then it returns false.
 */
export function IsDataURI(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsDataURI()',
    {
      name: IS_DATA_URI,
      validator: {
        validate: (value): boolean => isDataURI(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a data uri format',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
