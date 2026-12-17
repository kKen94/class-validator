import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from '../common/validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isISO31661Alpha2ValidatorModule from 'validator/lib/isISO31661Alpha2.js';
import { fromModule } from '../../utils/from-module.util.js';

const isISO31661Alpha2Validator = /* @__PURE__ */ fromModule(isISO31661Alpha2ValidatorModule);

/**
 * The name of the rule of `@IsISO31661Alpha2()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_ISO31661_ALPHA_2 = 'isISO31661Alpha2';

/**
 * Check if the string is a valid [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2) officially assigned country code.
 */
export function isISO31661Alpha2(value: unknown): boolean {
  return typeof value === 'string' && isISO31661Alpha2Validator(value);
}

/**
 * Check if the string is a valid [ISO 3166-1 alpha-2](https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2) officially assigned country code.
 */
export function IsISO31661Alpha2(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsISO31661Alpha2()',
    {
      name: IS_ISO31661_ALPHA_2,
      validator: {
        validate: (value): boolean => isISO31661Alpha2(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a valid ISO31661 Alpha2 code',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
