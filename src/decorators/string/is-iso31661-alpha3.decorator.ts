import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO31661Alpha3ValidatorModule from 'validator/lib/isISO31661Alpha3.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO31661Alpha3Validator = /* @__PURE__ */ fromModule(isISO31661Alpha3ValidatorModule);

/**
 * The name of the rule of `@IsISO31661Alpha3()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO31661_ALPHA_3 = 'isISO31661Alpha3';

/**
 * Check if the string is a valid [ISO 3166-1 alpha-3](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-3) officially assigned country code.
 */
export function isISO31661Alpha3(value: unknown): boolean {
  return typeof value === 'string' && isISO31661Alpha3Validator(value);
}

/**
 * Check if the string is a valid [ISO 3166-1 alpha-3](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-3) officially assigned country code.
 */
export function IsISO31661Alpha3(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO31661Alpha3()',
    {
      name: IS_ISO31661_ALPHA_3,
      validator: {
        validate: (value): boolean => isISO31661Alpha3(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid ISO31661 Alpha3 code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
