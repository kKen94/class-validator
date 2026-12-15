import type { ValidationOptions } from '../ValidationOptions.js';
import type { MemberDecorator } from '../decorator-signatures.js';
import { buildMessage } from './ValidateBy.js';
import { namedValidateBy } from '../decorator-helpers.js';
import { isLatLong } from './IsLatLong.js';

export const IS_LATITUDE = 'isLatitude';

/**
 * Checks if a given value is a latitude.
 */
export function isLatitude(value: unknown): boolean {
  return (typeof value === 'number' || typeof value === 'string') && isLatLong(`${String(value)},0`);
}

/**
 * Checks if a given value is a latitude.
 */
export function IsLatitude(validationOptions?: ValidationOptions): MemberDecorator {
  return namedValidateBy(
    '@IsLatitude()',
    {
      name: IS_LATITUDE,
      validator: {
        validate: (value): boolean => isLatitude(value),
        defaultMessage: buildMessage(
          eachPrefix => eachPrefix + '$property must be a latitude string or number',
          validationOptions
        ),
      },
    },
    validationOptions
  );
}
