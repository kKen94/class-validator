import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isPortValidatorModule from 'validator/lib/isPort.js';
import { fromModule } from '../../utils/from-module.util.js';

const isPortValidator = /* @__PURE__ */ fromModule(isPortValidatorModule);

/**
 * The name of the rule of `@IsPort()`: the key of its failures in `ValidationError.constraints`.
 */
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
    validationOptions,
  );
}
