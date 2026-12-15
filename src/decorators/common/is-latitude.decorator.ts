import type { ValidationOptions } from '../../interfaces/validation-options.interface.js';
import type { MemberDecorator } from '../../interfaces/decorator-signatures.interface.js';
import { buildMessage } from './validate-by.decorator.js';
import { namedValidateBy } from '../../utils/decorator.util.js';
import { isLatLong } from './is-lat-long.decorator.js';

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
