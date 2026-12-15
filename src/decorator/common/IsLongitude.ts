import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from './ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import { isLatLong } from './IsLatLong.js';

export const IS_LONGITUDE = 'isLongitude';

/**
 * Checks if a given value is a longitude.
 */
export function isLongitude(value: unknown): boolean {
  return (typeof value === 'number' || typeof value === 'string') && isLatLong(`0,${String(value)}`);
}

/**
 * Checks if a given value is a longitude.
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
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
