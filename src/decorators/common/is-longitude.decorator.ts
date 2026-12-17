import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';

/**
 * The name of the rule of `@IsLongitude()`: the key of its failures in `ValidationError.constraints`.
 */
export const IS_LONGITUDE = 'isLongitude';

/** A longitude in decimal degrees, as the second half of the pairs of `isLatLong`, without blank or parenthesis. */
const LONGITUDE = /^[+-]?(?:180(?:\.0+)?|1[0-7]\d(?:\.\d+)?|\d{1,2}(?:\.\d+)?)$/;

/**
 * Checks if a given value is a longitude: a finite number from -180 to 180, or a string of one in decimal degrees,
 * such as '-120.25'.
 */
export function isLongitude(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value) && value >= -180 && value <= 180;
  return typeof value === 'string' && LONGITUDE.test(value);
}

/**
 * Checks if a given value is a longitude: a finite number from -180 to 180, or a string of one in decimal degrees,
 * such as '-120.25'.
 */
export function IsLongitude(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLongitude()',
    {
      name: IS_LONGITUDE,
      validator: {
        validate: (value): boolean => isLongitude(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a longitude string or number',
          validationOptions,
        ),
      },
    },
    validationOptions,
  );
}
