import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from '../common/ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import * as isPortValidatorModule from 'validator/lib/isPort.js';
import { fromModule } from '../../utils/from-module.util.js';

const isPortValidator = /* @__PURE__ */ fromModule(isPortValidatorModule);

export const IS_PORT = 'isPort';

/**
 * Check if the string is a valid port number.
 */
export function isPort(value: unknown): boolean {
  return typeof value === 'string' && isPortValidator(value);
}

/**
 * Check if the string is a valid port number.
 */
export function IsPort(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsPort()',
    {
      name: IS_PORT,
      validator: {
        validate: (value): boolean => isPort(value),
        defaultMessage: buildMessage(eachPrefix => eachPrefix + '$property must be a port', validationOptions),
      },
    },
    validationOptions
  );
}
