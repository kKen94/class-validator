import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import * as isLatLongValidatorModule from 'validator/lib/isLatLong.js';
import { fromModule } from '../../utils/from-module.util.js';

const isLatLongValidator = /* @__PURE__ */ fromModule(isLatLongValidatorModule);

/**
 * The name of the rule of `@IsLatLong()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LATLONG = 'isLatLong';

/**
 * Checks if a value is string in format a "latitude,longitude".
 */
export function isLatLong(value: unknown): boolean {
  return typeof value === 'string' && isLatLongValidator(value);
}

/**
 * Checks if a value is string in format a "latitude,longitude".
 */
export function IsLatLong(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLatLong()',
    {
      name: IS_LATLONG,
      validator: {
        validate: (value): boolean => isLatLong(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a latitude,longitude string',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
