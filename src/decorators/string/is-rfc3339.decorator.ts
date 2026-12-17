import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isRFC3339ValidatorModule from 'validator/lib/isRFC3339.js';
import { fromModule } from '../../utils/from-module.util.js';

const isRFC3339Validator = /* @__PURE__ */ fromModule(isRFC3339ValidatorModule);

/**
 * The name of the rule of `@IsRFC3339()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_RFC_3339 = 'isRFC3339';

/**
 * Check if the string is a valid RFC 3339 date.
 * If given value is not a string, then it returns false.
 */
export function isRFC3339(value: unknown): boolean {
  return typeof value === 'string' && isRFC3339Validator(value);
}

/**
 * Check if the string is a valid RFC 3339 date.
 * If given value is not a string, then it returns false.
 */
export function IsRFC3339(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsRFC3339()',
    {
      name: IS_RFC_3339,
      validator: {
        validate: (value): boolean => isRFC3339(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be RFC 3339 date', validationOptions),
      },
    },
    validationOptions,
  );
}
