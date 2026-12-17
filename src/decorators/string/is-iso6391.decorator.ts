import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO6391ValidatorModule from 'validator/lib/isISO6391.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO6391Validator = /* @__PURE__ */ fromModule(isISO6391ValidatorModule);

/**
 * The name of the rule of `@IsISO6391()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO6391 = 'isISO6391';

/**
 * Check if the string is a valid [ISO 639-1](https://en.wikipedia.org/wiki/ISO_639-1) officially assigned language code.
 */
export function isISO6391(value: unknown): boolean {
  return typeof value === 'string' && isISO6391Validator(value);
}

/**
 * Check if the string is a valid [ISO 639-1](https://en.wikipedia.org/wiki/ISO_639-1) officially assigned language code.
 */
export function IsISO6391(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO6391()',
    {
      name: IS_ISO6391,
      validator: {
        validate: (value): boolean => isISO6391(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid ISO 639-1 language code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
